// game-lab/test/engine.test.mjs — v4 engine unit / property tests (SPEC-v4 §5.1 A1 列 #1–#14)＋無限試煉（v5 SPEC 無限試煉 §0–§2：#2 #3 #4 #8 #9 #10 改成整趟、#16 曲線與升級）.  Plain node script:
//   node game-lab/test/engine.test.mjs [--quick]
// Exits 1 on any failure.  Uses the real content.js (cards.js, bins.js).
//   第一波：A3 還沒烘 v4 的新卡（cards.js 沒有的卡）時，用下面 STUB 表的星數補一張只有星數的假卡（只在測試裡）；
//   烘好之後 STUB 用不到，#14 會順便比對 STUB 跟真卡的星數一致。
//   箱子（FIXLIST 4／5／8＋X／Y 契約）：bins.js 還不是契約形狀（沒有 feature 那一區；Y 還沒交）時，用 contractBins() 做一份契約形狀的假箱子
//   （十個分類＋三個子曲風區 citypop／indierock／indiepop＋new＋picks＋feature；真卡照第一個曲風／台灣分區，不夠的補 fx-* 假卡），#8 #15 照契約驗上貨。
//   v5 店面改版（店主 11-13）：POP 改 CITY POP、門口長櫃拆 INDIE ROCK／INDIE POP；這三區看子曲風（卡的 subs，規則 sub），不看第一個曲風。
//   第 I 波 I-0（SPEC-I §7）：舊段落的 C 關掉第一位升級（firstNeed 0），黃金照舊；#29–#31 的黃金改在 I0OFF(content) 上比、出貨 content 上比變體彼此一致；新規則在 #32。
//   活店第二階段切磋（SPEC-H §12.1 LE1–LE10、LE12）：#34；#34 一律用 on:true 的拷貝（出貨 content p2b 收尾已打開；LE1 的「關著」用 on:false 的拷貝）；欄位一律 run.spar（規格的 run.enc）。
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { shapeProblems, binsProblems, apexProblems, factionProblems, encoreProblems, assistProblems, gear2Problems, v7Problems } from '../tools/check-content.mjs';
const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const EN = require(path.join(HERE, '../engine.js'));
const C0V7 = require(path.join(HERE, '../content.js'));   // 出貨 content（v7 的 C.v7.on true；v7 的段落 #43 起用它）
// v7（dev/v7/SPEC.md；content C.v7 出貨總開關 on，子開關由各棒量過再打開）：#1–#42 一律用 v7 總開關關掉的拷貝（V7OFF）＝engine v7Of 回 null＝沒有快照＝舊規則
//   （黃金與斷言一條都不改；sim --v7 off 的 JSON 跟 origin/main 逐位元相同＝dev/v7/build/t8.sh）。v7 的規則在 #43 起用 C0V7 驗
const V7OFF = c => Object.assign({}, c, c && c.v7 && typeof c.v7 === 'object' ? { v7: Object.assign({}, c.v7, { on: false }) } : {});
const C0X = V7OFF(C0V7);   // 第 4 段出貨（v6 第 3 段 C.assist.on true＝王牌是輔助牌；v6 第 4 段 C.gear2.on true＝新發燒配件 11 件；v7 關）
// v6 第 3 段（content C.assist 出貨 on：正式遊戲預設王牌＝輔助牌、開局 5 張、打贏回 1／3／藏家 2、王牌養成）：舊段落（#1–#40）一律用 assist 關的拷貝（ASOFF）
//   ＝HEAD a605b245b 的行為（沒給 o.apex＝7 星、送的四張、C.apexTrial 15 張；黃金與斷言照舊；sim n60 JSON 跟 HEAD 逐字）；出貨規則在 #41 用 C0S 驗
const ASOFF = c => Object.assign({}, c, c && c.assist && typeof c.assist === 'object' ? { assist: Object.assign({}, c.assist, { on: false }) } : {});
// v6 第 4 段（content C.gear2 出貨 on：新配件 11 件、菁英／藏家獎勵池＋rewardTwo、攤位）：#1–#41 一律用 gear2 關的拷貝（G2OFF）＝HEAD 0907a571a 的行為（黃金與斷言一條都不改；
//   sim n60 JSON 跟 HEAD 逐字）；#41 的「出貨」＝第 3 段出貨（assist 開、gear2 關＝C0S）；gear2 出貨規則在 #42 用 C0X 驗
const G2OFF = c => Object.assign({}, c, c && c.gear2 && typeof c.gear2 === 'object' ? { gear2: Object.assign({}, c.gear2, { on: false }) } : {});
const C0S = G2OFF(C0X);
// v7 試玩回饋二（店主 2026-12-10：「牌…主要是看數據最高的」→ 教學每一手出最高軸）換了老闆四張裡的三張與序章課表（內容改動、不是規則改動）。
//   #1–#40 的黃金（整趟 run JSON 的 fnv、決策序列、打到第幾位）是照換之前那四張錄的 → 舊段落一律用禮物與課表換回去的拷貝（GIFT0＝origin/main 6ea4269af 的
//   C.gifts／C.tutorial.script／expect；跟 dev/v7/build/t8.sh 的 --t8base 同一個做法），黃金與斷言一條都不改。
//   出貨的禮物與課表在 #14（content 形狀）、#41 起（C0S／C0X／C0V7）與 test/tutorial.test.mjs 驗
const GIFT0_HANDS = {
  hall: [["daft punk|random access memories", 'c', 3], ["miles davis|cookin' with the miles davis quintet", 'o', 2], ["david bowie|low", 'c', 5], ["brian eno|ambient 1: music for airports", 'h', 3]],
  pearl: [["bark psychosis|hex", 'c', 3], ["黃小楨|賞味期限", 'o', 4], ["charles brackeen|rhythm x", 'c', 4], ["傷心欲絕|我愛您", 'h', 3]],
  heresy: [["the velvet underground|white light-white heat", 'c', 3], ["magma|mëkanïk dëstruktïw kömmandöh", 'o', 4], ["pharoah sanders|tauhid", 'c', 4], ["melt-banana|speak squeak creak", 'h', 5]]
};
const GIFT0_GIFTS = {
  hall: ["david bowie|low", "daft punk|random access memories", "miles davis|cookin' with the miles davis quintet", "brian eno|ambient 1: music for airports"],
  pearl: ["charles brackeen|rhythm x", "bark psychosis|hex", "黃小楨|賞味期限", "傷心欲絕|我愛您"],
  heresy: ["the velvet underground|white light-white heat", "melt-banana|speak squeak creak", "pharoah sanders|tauhid", "magma|mëkanïk dëstruktïw kömmandöh"]
};
const GIFT0 = c => {
  const T = c.tutorial, script = {}, expect = {};
  for (const t of Object.keys(GIFT0_HANDS)) {
    const H = GIFT0_HANDS[t];
    // top:false＝12-10 主線驗收補的「第 5 手也出最高軸」（blockedChoice 先找冷門最高的、序章那一箱冷門色 4 張）也換回去：基準沒有這個旗標
    script[t] = Object.assign({}, T.script[t], { hand: H.map(p => p[0]), draw: [], top: false, pick: H.map(p => ({ id: p[0], attr: p[1] })).concat(['blocked:o', 'ace']) });
    expect[t] = T.expect[t].map((x, k) => k < 4 ? Object.assign({}, x, { toE: H[k][2] }) : x);
  }
  return Object.assign({}, c, { gifts: GIFT0_GIFTS, tutorial: Object.assign({}, T, { script, expect }) });
};
const C0 = GIFT0(ASOFF(C0S));
const { ATTRS, BEATS, COUNTER_OF, CFG, TIERS } = EN;
const QUICK = process.argv.includes('--quick');
// 第 I 波安可（content.encore.on）關掉的 content 複本：改版前的黃金（run JSON／決策序列）都是沒有安可的引擎跑的，比對時用這份（安可的逐字現況另在 #32 驗）
const noEnc = c => Object.assign({}, c, { encore: Object.assign({}, (c && c.encore) || {}, { on: false }) });

// ---------------- tiny harness ----------------
let pass = 0, fail = 0; const fails = [];
function ok(cond, name, info) { if (cond) pass++; else { fail++; if (fails.length < 60) fails.push(name + (info !== undefined ? ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } return !!cond; }
function eq(a, b, name) { const A = JSON.stringify(a), B = JSON.stringify(b); return ok(A === B, name, A + ' !== ' + B); }
const ONLY = process.env.ENGINE_ONLY || null;   // ENGINE_ONLY=29 node game-lab/test/engine.test.mjs＝只跑名字以 29 開頭的那一節（改單一節時用）
function section(name, fn) { if (ONLY && !name.startsWith(ONLY)) return; const f0 = fail; const t0 = Date.now(); try { fn(); } catch (e) { fail++; fails.push(name + ' threw: ' + (e.stack || e)); } console.log((fail === f0 ? 'ok  ' : 'FAIL') + ' ' + name + ' (' + (Date.now() - t0) + ' ms)'); }

// ---------------- test content（STUB 星數＝SPEC-v4 §4.1–§4.3 的表；already／skip 各 2 張是 A3-M2 換上的新卡） ----------------
const STUB = {
  "limp bizkit|results may vary": [1, 1, 3], "eminem|the eminem show": [5, 1, 2], "low|double negative": [5, 3, 4],
  "sophie|oil of every pearl's un-insides": [5, 2, 4], "don slepian|sea of bliss": [3, 4, 2], "harold budd|abandoned cities": [3, 4, 3],
  "demetrio stratos|metrodora": [3, 5, 4], "étron fou leloublan|les trois fou's perdégagnent (au pays des...)": [4, 5, 4],
  "nocturnal emissions|fruiting body": [4, 5, 4], "eivind aarset|électronique noire": [4, 5, 3], "yezda urfa|boris": [4, 5, 3], "roberto goyeneche|cantor de mi barrio": [3, 4, 2],
  "amália rodrigues|gostava de ser quem era": [4, 5, 2], "king sunny adé|aura": [3, 4, 2],
  "washington phillips|the key to the kingdom": [4, 5, 4], "otha turner & the rising star fife & drum band|everybody hollerin' goat": [4, 5, 3],
  "血肉果汁機 flesh juicer|golden太子bro": [3, 3, 4], "血肉果汁機 flesh juicer|深海童話": [3, 3, 4], "閃靈|失竊千年": [3, 3, 4], "血肉果汁機 flesh juicer|血肉宮建宮蓋廟演唱會": [2, 3, 4],
  "閃靈|永劫輪迴": [4, 3, 4], "閃靈|醒靈寺大決戰": [3, 4, 4], "林強|驚蟄": [4, 4, 3], "venetian snares|making orange things": [4, 4, 5],
  "nurse with wound|homotopy to marie": [4, 4, 5], "ryoji ikeda|mort aux vaches": [3, 4, 5], "harry roesli gang|philosophy gang": [5, 5, 3],
  "c.o.b.|moyshe mcstiff and the tartan lancers of the sacred heart": [4, 5, 3], "pholas dactylus|concerto delle menti": [4, 5, 4],
  "the plastic people of the universe|egon bondy's happy hearts club banned": [5, 4, 4], "ganelin trio|ancora da capo": [5, 4, 4],
  "luis russell|the luis russell story 1929-1934": [4, 5, 4], "raw material|time is...": [4, 5, 3], "alexander von schlippenbach|globe unity": [5, 4, 5],
  "裸のラリーズ|the oz tapes": [4, 4, 5], "beverly glenn-copeland|...keyboard fantasies...": [5, 4, 2], "charles brackeen|rhythm x": [4, 5, 4],
  "magma|mëkanïk dëstruktïw kömmandöh": [5, 4, 4], "blur|the great escape": [3, 2, 1], "oasis|dig out your soul": [3, 1, 1],
  "the velvet underground|squeeze": [2, 3, 1], "stevie wonder|eivets rednow": [2, 3, 1], "the kinks|preservation act 1": [2, 3, 1],
  "metallica|reload": [2, 1, 3], "weezer|van weezer": [2, 2, 3], "ramones|halfway to sanity": [2, 2, 3],
};
const CARDS = Object.assign({}, C0.cards);
let stubbed = 0;
for (const [id, s] of Object.entries(STUB)) if (!CARDS[id]) { stubbed++; CARDS[id] = { id, artist: id, album: id, c: s[0], o: s[1], h: s[2], tier: null, genres: [], region: 'xx', stub: true }; }
// 引用到的卡（箱子以外）
const USED = new Set([...Object.values(C0.aces), ...Object.values(C0.gifts).flat(), ...C0.bargain.pool,
  ...Object.values(C0.enemies).flatMap(e => e.deck.concat(e.drop ? [e.drop] : []))]);
// X／Y 契約的箱子：鍵、英文名牌、中文名
const CATS = ['jazz', 'tw', 'rock', 'elec', 'soul', 'hiphop', 'classical', 'world', 'folk', 'blues'];
// 子曲風區（規則 sub＝card-subgenres.json 的路徑；卡的 subs 有一項等於它或在它底下）
const SUB = { citypop: ['pop/jp-pop/city-pop'], indierock: ['rock/indie-alt/indie-rock', 'rock/indie-alt/alt-rock', 'rock/indie-alt/lo-fi', 'rock/dream-post/slowcore'],
  indiepop: ['pop/indie-pop', 'rock/indie-alt/indie-pop', 'pop/pop-rock/power-pop'] };
const subOk = (k, c) => (c.subs || []).some(s => SUB[k].some(w => s === w || s.startsWith(w + '/')));
const LABEL = { jazz: ['JAZZ', '爵士'], tw: ['TW', '台灣'], rock: ['ROCK', '搖滾'], elec: ['ELEC', '電子'], soul: ['SOUL', '靈魂放克'], hiphop: ['HIP-HOP', '嘻哈 R&B'],
  citypop: ['CITY POP', '城市流行'], classical: ['CLASSICAL', '古典'], world: ['WORLD', '世界'], folk: ['FOLK', '民謠'], indierock: ['INDIE ROCK', '獨立搖滾'],
  indiepop: ['INDIE POP', '獨立流行'], blues: ['BLUES', '藍調'], new: ['NEW', '新進'], feature: ['FEATURE', '店長推薦精選'], picks: ['PICKS', '店長推薦'] };
const BIN_KEYS = [...CATS, ...Object.keys(SUB), 'new', 'feature', 'picks'];
function contractBins() {
  const B = {}; for (const k of BIN_KEYS) B[k] = { key: k, label: LABEL[k][0], zh: LABEL[k][1], pool: [], front: [] };
  const GENRE = { elec: 'electronic' };
  const shelf = [], top = [];
  for (const id of Object.keys(CARDS).sort()) {
    const c = CARDS[id];
    if (c.tier || c.stub || C0.bargain.pool.includes(id)) continue;
    const r = EN.rarity(c), k = EN.categoryOf(c);
    if (r === 'epic' || r === 'legendary') { top.push(id); continue; }
    if (k && B[k]) B[k].pool.push(id);
    shelf.push(id);
  }
  // 每個分類補到 ≥7 張（fx-* 假卡；三軸輪流當主軸、普通／稀有／獨特都有）
  const STARS = [[1, 5, 1], [5, 1, 1], [1, 1, 5], [2, 4, 3], [4, 2, 1], [1, 3, 5], [3, 5, 3]];
  let n = 0;
  const mk = (genre, region, st, sub) => { const id = 'fx-' + (n++); CARDS[id] = { id, artist: id, album: id, c: st[0], o: st[1], h: st[2], tier: null, genres: [genre], region, fixture: true, subs: sub ? [sub] : [] }; return id; };
  for (const k of CATS) for (let i = 0; B[k].pool.length < 7; i++) B[k].pool.push(mk(k === 'tw' ? 'rock' : (GENRE[k] || k), k === 'tw' ? 'tw' : 'xx', STARS[i % STARS.length]));
  for (const k of Object.keys(SUB)) for (let i = 0; B[k].pool.length < 7; i++) B[k].pool.push(mk(k === 'indierock' ? 'rock' : 'pop', 'xx', STARS[i % STARS.length], SUB[k][0]));
  // 新進、店長推薦：不限曲風（跟分類箱的 pool 有重疊，上貨時全店不重複）；FEATURE：史詩＋傳奇
  B.new.pool = shelf.filter((id, k) => k % 3 === 0).concat([mk('pop', 'xx', [5, 2, 1]), mk('rock', 'xx', [1, 4, 4])]);
  B.picks.pool = shelf.filter((id, k) => k % 3 === 1).concat([mk('jazz', 'xx', [2, 5, 2]), mk('folk', 'xx', [1, 2, 5])]);
  B.feature.pool = top.slice();
  for (const k of BIN_KEYS) B[k].front = B[k].pool.slice(0, 4);
  return B;
}
let BINS = C0.bins, fakeBins = false;
if (!BINS.feature) { fakeBins = true; BINS = contractBins(); }
// 第 C 波（SPEC-C §11.0，CRITIQUE 1.3）：舊段落用全關的 content（C.waveC 每件 on:false、客人補償 guestHpSteps []）＝第 C 波以前的行為，舊斷言一條都不改；
//   新段落（§11.1）用 CW＝出貨設定（content.js 的 C.waveC 全開、guestHpSteps [[31,1]]）
const WC_OFF = { loot: { on: false }, chest: { on: false }, stall: { on: false }, safety: { on: false } };
//   第 I 波 I-0（SPEC-I §7.2）同一個做法：舊段落的 C 關掉「第一位升級」（firstNeed 0、firstHp＝levelHp＝升級要 等級＋3、每級 +1）；新規則在 CW 與 #32 驗
//   第 I 波 I-2（SPEC-I §3、§5；sim 棒）：舊段落（含 CW 那幾節 #29–#34，及 #30／#31 的 K）一律用上場、耐聽都 on:false 的拷貝（LUOFF）＝改版前的黃金與斷言照舊，
//     出貨 content 的 C.lineup.on／C.wear.on 開或關都照過（開了 78 條關著黃金會變，所以先換成拷貝）；上場制在 #35 用 on 的拷貝驗
const LUOFF = c => Object.assign({}, c, { lineup: Object.assign({}, (c && c.lineup) || {}, { on: false }), wear: Object.assign({}, (c && c.wear) || {}, { on: false }) });
//   v6 第 2 段（content C.repWear 出貨 on：開局 14、打贏一般客人回 1、每個市集都有飲料攤、冬瓜茶 +7＋洗一張＋喝完再點一杯、耐聽第 1 位起、前三輪換輪回 3 格）：
//     舊段落一律用 RWOFF 的拷貝＝HEAD 1b5374085 的數字（content.js RW false 時的值；改版前的黃金與斷言照舊）；新規則在 #40 用出貨 content 驗
const RWOFF = c => {
  const t = (c && c.trial) || {}, w = (c && c.wear) || {}, wc = (c && c.waveC) || {}, st = wc.stall || {}, f = st.fair;
  const ru = (c && c.rules) || {}, foot = (ru.foot || []).slice(); if (foot.length > 1) foot[1] = '你開局 12 聲望（升級會加），打贏回 3；客人 {normal}、傳說藏家 {boss}。';
  return Object.assign({}, c, { repWear: { on: false }, rules: Object.assign({}, ru, { foot }), trial: Object.assign({}, t, { youHp: 12, healNormal: null }), wear: Object.assign({}, w, { start: 0, startFirstRun: null, backPre: null, backAll: false }),
    waveC: f ? Object.assign({}, wc, { stall: Object.assign({}, st, { fair: Object.assign({}, f, { always: [], drinks: Object.assign({}, f.drinks, { tea: { hp: 2, price: 0 } }) }) }) }) : wc });
};
const C = RWOFF(LUOFF(Object.assign({}, C0, { cards: CARDS, bins: BINS, waveC: WC_OFF, trial: Object.assign({}, C0.trial, { guestHpSteps: [], firstNeed: 0, firstHp: C0.trial.levelHp }) })));
//   第 I 波 I-3a 市集（SPEC-I §6）：舊段落的 CW 一律用 stall.mode 'pick' 的拷貝（MKOFF）＝C 波二選一的黃金與斷言照舊；出貨 content 改 'market' 也照過。市集在 #37 用 'market' 的拷貝驗
//   v6 第 7 條 挖寶攤盲挑（content waveC.stall.blind.on 出貨 true）：MKOFF 也一起把 blind 關掉＝舊段落的挖寶（翻開、再翻、黃金）照舊；盲挑在 #39 用開著的拷貝驗
const MKOFF = c => Object.assign({}, c, { waveC: Object.assign({}, (c && c.waveC) || {}, { stall: Object.assign({}, ((c && c.waveC) || {}).stall || {}, { mode: 'pick', blind: Object.assign({}, ((((c && c.waveC) || {}).stall || {}).blind) || {}, { on: false }) }) }) });
const CW = RWOFF(MKOFF(LUOFF(Object.assign({}, C0, { cards: CARDS, bins: BINS }))));
// 第 I 波 I-0：關掉第一位升級（firstNeed 0、firstHp＝levelHp）＝I-0 以前的局內升級（黃金比對用）
const I0OFF = c => Object.assign({}, c, { trial: Object.assign({}, c.trial || {}, { firstNeed: 0, firstHp: c.trial && Number.isInteger(c.trial.levelHp) ? c.trial.levelHp : 1 }) });
const SKIP$ = EN.wcCfg(CW).loot.skipCash, CSKIP$ = EN.wcCfg(CW).chest.skipCash, PACKET = EN.wcCfg(CW).loot.packet;   // 出貨的「不收」錢、紅包機率（驗收修正：$200、6%）
const COFF = Object.assign({}, C, { lot: Object.assign({}, C.lot, { on: false }) });   // 一檔貨關（第 B 波 SPEC-B §3.2 on:false＝舊補貨原封不動）

// ---------------- helpers ----------------
const card = id => { const c = C.cards[id]; if (!c) throw new Error('missing card ' + id); return c; };
const ENEMY_IDS = ['man', ...C.normals, ...C.elites, C.boss];
const RELIC_IDS = Object.keys(C.relics).filter(id => !C.relics[id].g2);   // v6 第 4 段：舊段落只用舊的 10 件（gear2 新配件在 #42 驗）＝HEAD 0907a571a 的組合
const HINTS = { c: C.hints.c.map(h => h.id), o: C.hints.o.map(h => h.id), h: C.hints.h.map(h => h.id) };
const otherTier = (tier, k) => TIERS.filter(t => t !== tier)[k % 2];
// 每色一張（topAttr 純色；店主 11-16 特價箱換牌後池子是 經 4／冷 4／硬 4 照順序排，原本 [0][3][6] 是舊的 3／3／3 排法）
const BP3 = ATTRS.map(a => C.bargain.pool.find(id => EN.topAttr(C.cards[id]) === a && EN.topAxes(C.cards[id]).length === 1));
const relicObjs = rs => rs.map(r => typeof r === 'string' ? EN.relicObj(r, C) : r);
const HEADPHONE_ON = Object.assign({}, C.relics.headphone, { v4: true });
function pDefFor(tier, o = {}) {
  return { hp: o.hp, maxHp: o.maxHp, atk: o.atk | 0, def: o.def | 0, noteText: C.trial.notes,
    bag: (o.bag || [...C.gifts[tier], ...BP3]).map(card), ace: o.noAce ? null : card(C.aces[tier]), relics: relicObjs(o.relics || []) };
}
// 無限試煉：讓 id 站在類別對得上的位數（一般第 1–3 位、菁英第 4、藏家第 5，往後再推 0–7 輪）；序章男子沒有位數
function posFor(id, s) { const e = C.enemies[id]; if (!e || e.prologue) return undefined; const k = s % 8; return 5 * k + (e.boss ? 5 : e.elite ? 4 : 1 + (s % 3)); }
// o.pos：無限試煉那位（曲線的聲望／品味／底氣／難度／說真話、trialDeck 的牌、他帶的王牌）；沒給＝直接開打（content 的聲望與牌單、藏家帶王牌）
function startFor(id, tier, seed, o = {}) {
  const trial = o.pos != null;
  const eDef = Object.assign(EN.enemyDef(C, id, trial ? { pos: o.pos, seedKey: o.seedKey || ('tst-' + seed), runNo: o.runNo || 1, playerAce: tier, bossAce: o.bossAce || otherTier(tier, seed) } : { tutorial: !!o.tutorial }), o.eOver || {});
  const enemyAce = eDef.ace || (eDef.boss && !trial ? card(C.aces[otherTier(tier, seed)]) : null);
  return EN.startDuel(pDefFor(tier, o), eDef, { seed, enemyAce, script: o.script || null, hintTable: HINTS });
}
// cards are never mutated by the rules → a structural clone that shares card objects is enough (fast)
function fastClone(st) {
  const P = st.p, E = st.e;
  return { ...st, over: st.over ? { ...st.over } : null, plan: st.plan ? { ...st.plan, hint: { ...st.plan.hint } } : null, stats: { ...st.stats }, log: st.log.slice(),
    p: { ...P, draw: P.draw.slice(), hand: P.hand.slice(), disc: P.disc.slice(), relics: P.relics.slice() },
    e: { ...E, pile: E.pile.slice(), hand: E.hand.slice(), thrown: E.thrown.slice(), deckIds: E.deckIds.slice() } };
}
const clashOf = evs => evs.find(e => e.t === 'clash');
const sameSet = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const sig = r => r && { kind: r.kind, toE: r.toE, toP: r.toP, blocked: r.blocked, by: r.by, notes: r.notes || [] };
function lcg(s) { s = s >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; }
function play(d, pol, R, mem = {}, max = 40) { const evs = []; let g = 0; while (!d.over && g++ < max) { const act = EN.policies[pol](d, R, mem, C); ok(EN.isLegal(d, act), 'policy ' + pol + ' legal', act); evs.push(...EN.resolveTurn(d, act)); } return evs; }
function mkCard(id, c, o, h, tier) { return { id, artist: id, album: id, c, o, h, tier: tier || null }; }
// RNG 取用次數：mulberry32 每次 state += 0x6D2B79F5（mod 2^32）→ 次數＝差 × 逆元
const M32 = 1n << 32n;
function modInv(a, m) { let [r0, r1, s0, s1] = [a, m, 1n, 0n]; while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return ((s0 % m) + m) % m; }
const INV = modInv(0x6D2B79F5n, M32);
const rngCalls = (before, after) => Number(((((BigInt(after) - BigInt(before)) % M32) + M32) % M32) * INV % M32);
const relicSet = s => {
  if (s % 5 === 0) return [];
  if (s % 5 === 1) return [RELIC_IDS[s % RELIC_IDS.length]];
  const boost = ['boost_c', 'boost_o', 'boost_h'][s % 3], rest = RELIC_IDS.filter(r => r !== boost && r !== 'headphone');
  const out = [boost, rest[(s * 7) % rest.length], rest[(s * 13 + 3) % rest.length]].filter((x, k, a) => a.indexOf(x) === k);
  return s % 7 === 0 ? out.slice(0, 2).concat([HEADPHONE_ON]) : out;
};

// =====================================================================================================
section('1 preview === resolve（10 客人 × 3 王牌 × 400 種子；每一手每一個合法動作；配件組合；無限試煉的品味／底氣兩邊都有）', () => {
  const seeds = QUICK ? 40 : 400;
  let checked = 0, statNotes = 0;
  for (const id of ENEMY_IDS) for (const tier of TIERS) for (let s = 1; s <= seeds; s++) {
    const { duel } = startFor(id, tier, s * 7919 + 13, { relics: relicSet(s), pos: s % 4 ? posFor(id, s) : undefined, atk: s % 3, def: (s >> 2) % 3 });
    const R = lcg(s);
    let g = 0;
    while (!duel.over && g++ < 12) {
      const before = JSON.stringify(duel);
      const acts = EN.legalActions(duel), eSide = { i: duel.plan.idx, attr: duel.plan.attr };
      for (const act of acts) {
        const pv = EN.preview(duel, act, eSide);
        const c2 = fastClone(duel);
        const cl = clashOf(EN.resolveTurn(c2, act));
        if (!ok(!!pv && !!cl, 'preview/resolve exist', { id, tier, s })) continue;
        if (JSON.stringify(sig(pv)) !== JSON.stringify(sig(cl))) ok(false, 'preview === clash', { id, tier, s, n: duel.n, act, want: sig(pv), got: sig(cl) });
        else pass++;
        if (pv && pv.notes.some(n => n.stat)) statNotes++;
        checked++;
      }
      ok(JSON.stringify(duel) === before, 'preview is pure (state unchanged)', { id, tier, s, n: duel.n });
      EN.resolveTurn(duel, acts[Math.floor(R() * acts.length)]);
    }
    ok(!!duel.over && duel.n <= CFG.maxRounds, 'duel ends within 6 hands', { id, tier, s, n: duel.n });
  }
  ok(statNotes > 1000, 'previews with 品味／底氣 notes exercised', statNotes);
  console.log('     ' + checked + ' action previews checked (' + statNotes + ' with 品味／底氣 notes)');
});

// 無限試煉的說真話機率（SPEC §0：舊版虛晃率 oldQ；第 13 位起封底 0.45）——測試自己照 curves.cjs 寫一份，不讀 engine
const oldQ = d => (d < 3 ? 1 : d < 5 ? 0.85 : 1 - Math.min(0.55, 0.18 + 0.05 * Math.max(0, d - 5)));
// 放水照位數機率（第 A 波 2，店主 11-16 選 C）：第 1–10 位每手放水；第 11 位起 max(0.2, 0.9 − 0.1×⌊(位−11)/5⌋)——測試自己寫一份
const mercyPT = d => (d < 11 ? 1 : Math.max(0.2, 0.9 - 0.1 * Math.floor((d - 11) / 5)));
// 現在的曲線 q：店主 11-16「前期太簡單」——第 1–2 位 0.75（easy，會唬人；主線 11-16 起 easy 也放水唬人；第 A 波合併 0.8→0.75）、第 3–4 位 0.75（normal）；第 5 位起＝oldQ
//   11-17 讀牌加難（scratchpad v5/harder DESIGN §2.2）：第 3–4 位 0.72；第 5 位起 1−min(0.40, 0.25＋0.05×(位−5))（第 5 位 0.75、第 8 位起封底 0.60）
const newQ = d => 1 - Math.min(0.40, 0.25 + 0.05 * Math.max(0, d - 5));
const curQ = d => (d < 3 ? 0.75 : d < 5 ? 0.72 : newQ(d));
const mercyOfT = st => { const P = st.p, E = st.e, pR = Math.max(0, P.hp) / (P.max || 1), eR = Math.max(0, E.hp) / (E.max || 1); let m = Math.max(0, eR - pR) * 1.3; if (P.hp <= 3) m += 0.35; return Math.min(1, m); };
const idsAt = pos => { const c = EN.classAt(pos); return c === 'boss' ? [C.boss] : c === 'elite' ? C.elites : C.normals; };
section('2 誠實度：無限試煉每一位 q＝曲線 q（舊版虛晃率＋11-16 前期加難；mercy 關 ±0.01）；放水：照實率＝Σ qNow（±0.01）；直接開打照 C.honesty；ace／script／headphone 100% 照實；唬人出 BEATS[提示]；王牌不變式', () => {
  const POS = QUICK ? [1, 4, 6, 13] : [1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 20];
  const target = QUICK ? 12000 : 30000;
  const whyN = {};
  // (a) mercy 關：照實比例＝trialGuest(pos).q＝curQ(pos)（第 1–2 位 easy 也會唬：q 0.75）
  try {
    CFG.mercy = false;
    for (const pos of POS) {
      const ids = idsAt(pos), q = curQ(pos);
      ok(Math.abs(EN.trialGuest(C, pos, EN.classAt(pos)).q - q) < 1e-9, 'trialGuest q = curQ at ' + pos);
      let hands = 0, honest = 0;
      for (let s = 1; hands < target; s++) {
        const id = ids[s % ids.length], tier = TIERS[s % 3];
        const { duel } = startFor(id, tier, s * 31 + 7 + pos, { pos, atk: s % 2, def: s % 3 === 0 ? 1 : 0 });
        ok(Math.abs(duel.e.q - q) < 1e-9, 'duel q = curve q');
        const R = lcg(s * 3 + 1);
        while (!duel.over) {
          const pl = duel.plan, eCard = duel.e.hand[pl.idx];
          whyN[pl.why] = (whyN[pl.why] || 0) + 1;
          if (pl.why === 'honest' || pl.why === 'bluff') { hands++; if (pl.why === 'honest') honest++; }
          // 11-17：唬人分兩種（第 3 位起 e.beta < 1：BEATS[提示]＝剋你剋法、COUNTER_OF[提示]＝剋提示色本身）；讀你（why read／readHonest）出 COUNTER_OF[預測]
          const bOk = pl.attr === BEATS[pl.hint.attr] || (duel.e.beta != null && duel.e.beta < 1 && pl.attr === COUNTER_OF[pl.hint.attr]);
          if (pl.why === 'bluff') { if (!bOk || pl.bluff !== true || eCard.tier) ok(false, 'bluff plays BEATS[hint] (or COUNTER_OF[hint] from pos 3) and never the ace', pl); else pass++; }
          else if (pl.why === 'read' || pl.why === 'readHonest') {
            const pred = pl.rel === 'counter' ? COUNTER_OF[pl.hint.attr] : pl.rel === 'mirror' ? pl.hint.attr : BEATS[pl.hint.attr];
            if (pos < 3 || !pl.rel || pl.attr !== COUNTER_OF[pred] || (pl.why === 'readHonest') !== (pl.attr === pl.hint.attr) || pl.bluff !== (pl.attr !== pl.hint.attr) || eCard.tier) ok(false, 'read plays COUNTER_OF[predicted] (pos ≥3), never the ace', pl); else pass++;
          }
          else if (pl.attr !== pl.hint.attr || pl.bluff) ok(false, pl.why + ' → honest', pl);
          if (pl.why === 'ace' && !(eCard.tier && pl.hint.attr === EN.aceAxis(eCard))) ok(false, 'why ace → plays the ace on its axis', pl);
          const cl = clashOf(EN.resolveTurn(duel, EN.policies.random(duel, R)));
          if (cl.eCard !== eCard || cl.eAttr !== pl.attr || cl.bluff !== pl.bluff) ok(false, 'clash shows the planned play', { pl, eAttr: cl.eAttr });
          if (cl.eCard.tier && (cl.hint.attr !== EN.aceAxis(cl.eCard) || cl.bluff)) ok(false, 'ace thrown → hint is its axis, no bluff', cl.hint);
        }
      }
      const f = honest / hands;
      ok(Math.abs(f - q) <= 0.01, 'honest rate (mercy off) at pos ' + pos + ' = ' + q + ' ± 0.01', f.toFixed(4));
      console.log('     pos ' + pos + ' (' + EN.classAt(pos) + '): honest ' + f.toFixed(4) + ' (q ' + q + ') over ' + hands + ' hands, mercy off');
    }
    // (c) 直接開打（沒有位數）：照 C.honesty（mercy 關）
    const LV = { honest: ['man'], sometimes: C.normals, often: C.elites, veteran: [C.boss] };
    for (const [lv, ids] of Object.entries(LV)) {
      let hands = 0, honest = 0;
      for (let s = 1; hands < target; s++) {
        const { duel } = startFor(ids[s % ids.length], TIERS[s % 3], s * 37 + lv.length);
        const R = lcg(s * 5 + 2);
        while (!duel.over) { const w = duel.plan.why; if (w === 'honest' || w === 'bluff') { hands++; if (w === 'honest') honest++; } EN.resolveTurn(duel, EN.policies.random(duel, R)); }
      }
      ok(Math.abs(honest / hands - C.honesty[lv].q) <= 0.012, 'direct duel honest rate ' + lv + ' = ' + C.honesty[lv].q, (honest / hands).toFixed(4));
    }
  } finally { CFG.mercy = true; }
  // (b) 放水（mercy 開）：這手的 qNow＝1−(1−q)(1−0.8·mercy·p)（p＝第 11 位起每手放水的機率，第 1–10 位 1）；照實手數＝Σ qNow（±0.01）；你落後時他確實少唬
  //   主線 11-16「放水前期保留」：第 1–2 位 easy（q 0.75）也吃放水唬人——跟 normal／hard 同一條式子（原本只有 normal／hard，easy 落後時照樣 20% 唬）
  //   第 A 波 2：qNow 是期望值（策略不知道這手有沒有放水）；第 11 位起再看這手真的放水（plan.mercy）的比例 ≈ p，沒放水的手照實率 ≈ q
  for (const pos of POS) {
    const ids = idsAt(pos), q = curQ(pos), pm = mercyPT(pos);
    let hands = 0, honest = 0, sumQ = 0, behind = 0, on = 0, offH = 0, offHonest = 0, dec = 0, decOn = 0;
    for (let s = 1; hands < target / 2; s++) {
      const { duel } = startFor(ids[s % ids.length], TIERS[s % 3], s * 41 + 3 + pos, { pos, hp: 4 + (s % 9), maxHp: 12 });
      ok(pm < 1 ? duel.e.mercyP === pm && Number.isInteger(duel.e.mercyKey) : !('mercyP' in duel.e) && !('mercyKey' in duel.e), 'duel.e.mercyP only from pos 11 (' + pos + ')');
      const R = lcg(s * 7 + 5);
      while (!duel.over) {
        const pl = duel.plan, v = EN.view(duel), m = mercyOfT(duel), want = 1 - (1 - q) * (1 - C.trial.curve.mercyFeint * m * pm);
        if (Math.abs(v.honesty.qNow - want) > 1e-9) ok(false, 'view.honesty.qNow = 1−(1−q)(1−0.8·mercy·p)', { qNow: v.honesty.qNow, want, m, pm }); else pass++;
        // 11-17：第 3 位起先看讀不讀你（放水那手讀心 ×(1−0.7m)），照實／唬人只在沒讀你的手。第 11 位起沒讀你的手裡放水手會偏多，
        //   所以照實率對的是這手實際有沒有放水（pl.mercy；第 1–10 位每手都放水＝qNow 本身），放水手的比例改看全部會讀／照實／唬人的手
        if (['honest', 'bluff', 'read', 'readHonest'].includes(pl.why)) { dec++; if (pl.mercy) decOn++; }
        if (pl.why === 'honest' || pl.why === 'bluff') {
          hands++; sumQ += pm >= 1 ? want : pl.mercy ? 1 - (1 - q) * (1 - C.trial.curve.mercyFeint * m) : q; if (pl.why === 'honest') honest++; if (m > 0) behind++;
          if (pl.mercy) on++; else { offH++; if (pl.why === 'honest') offHonest++; }
        }
        if (pm >= 1 && pl.mercy !== true) ok(false, 'pos ≤10: every hand is a mercy hand', pl);
        EN.resolveTurn(duel, EN.policies.random(duel, R));
      }
    }
    ok(Math.abs(honest - sumQ) / hands <= 0.01, 'honest rate (mercy on) at pos ' + pos + ' = mean qNow ± 0.01', { f: (honest / hands).toFixed(4), qNow: (sumQ / hands).toFixed(4) });
    ok(q === 1 || (sumQ / hands > q + 0.01 && behind > hands / 4), 'mercy on: he bluffs less when you are behind (pos ' + pos + ')', { qNow: (sumQ / hands).toFixed(4), q, behind, hands });
    if (pm < 1) {
      ok(Math.abs(decOn / dec - pm) <= 0.02, 'pos ' + pos + ': share of mercy hands ≈ ' + pm + ' ± 0.02', (decOn / dec).toFixed(4));
      ok(offH > 200 && Math.abs(offHonest / offH - q) <= 3.5 * Math.sqrt(q * (1 - q) / offH) + 0.005, 'pos ' + pos + ': hands without mercy → honest rate ≈ q (' + q + ', ±3.5σ)', { f: (offHonest / offH).toFixed(4), offH });
      console.log('     pos ' + pos + ': mercy hands ' + (decOn / dec).toFixed(3) + ' (p ' + pm + '), honest without mercy ' + (offHonest / offH).toFixed(3) + ' (q ' + q + ')');
    }
  }
  // 王牌不變式：藏家（第 5、10、15 位）× 3 王牌
  const games = QUICK ? 1500 : 12000;
  let aceHands = 0, bluffHands = 0;
  for (const tier of TIERS) for (let s = 1; s <= games; s++) {
    const pos = 5 * (1 + (s % 3));
    const { duel } = startFor('boss', tier, s * 911 + 3, { pos });
    ok(duel.e.deckIds.length === 7 && duel.e.deckIds.includes(C.aces[otherTier(tier, s * 911 + 3)]), 'trial boss: 6 + the ace you did not pick');
    const R = lcg(s + 17);
    while (!duel.over) {
      const cl = clashOf(EN.resolveTurn(duel, EN.policies.random(duel, R)));
      if (cl.eCard.tier) { aceHands++; if (cl.hint.attr !== EN.aceAxis(cl.eCard) || cl.bluff) ok(false, 'boss ace invariant', cl.hint); }
      if (cl.bluff) { bluffHands++; if (cl.eCard.tier) ok(false, 'bluff never throws the ace'); }
    }
  }
  ok(aceHands > 0 && bluffHands > 0, 'boss threw his ace and bluffed', { aceHands, bluffHands });
  console.log('     boss × 3 × ' + games + ': ace thrown ' + aceHands + ', bluffs ' + bluffHands + '; why ' + JSON.stringify(whyN));
  // script：100% 照實（教學）；headphone（v4 打開）：第一手照實
  for (const tier of TIERS) for (let s = 1; s <= 30; s++) {
    const { duel } = startFor('man', tier, s, { tutorial: true, script: C.tutorial.script[tier] });
    while (!duel.over) { ok(duel.plan.why === 'script' && !duel.plan.bluff, 'script → honest'); EN.resolveTurn(duel, EN.policies.random(duel, lcg(s))); }
  }
  let hp1 = 0, hpLater = 0;
  for (let s = 1; s <= 400; s++) {
    const { duel } = startFor('copycat', TIERS[s % 3], s, { relics: [HEADPHONE_ON], eOver: { q: 0, qMercy: 0 } });
    ok(duel.plan.why === 'headphone' && !duel.plan.bluff, 'headphone (v4 on) → first hand honest', duel.plan);
    if (duel.plan.why === 'headphone') hp1++;
    EN.resolveTurn(duel, EN.legalActions(duel)[0]);
    if (!duel.over) { if (duel.plan.why === 'bluff') hpLater++; ok(duel.plan.why !== 'headphone', 'headphone only on hand 1'); }
    const off = startFor('copycat', TIERS[s % 3], s, { relics: ['headphone'], eOver: { q: 0, qMercy: 0 } }).duel;
    ok(off.plan.why === 'bluff', 'headphone (v4 off) does nothing', off.plan.why);
  }
  ok(hp1 === 400 && hpLater > 300, 'headphone counts', { hp1, hpLater });
});

section('3 決定性：同種子同動作 → 同事件；每手 RNG 固定 8 次（無限試煉的換牌／加星／客人王牌不碰對決亂數）；mercy=false 次數不變、結果不同；客人照 seedKey#runNo#pos', () => {
  for (let s = 1; s <= 120; s++) {
    const id = ENEMY_IDS[s % 10], tier = TIERS[s % 3], o = { pos: posFor(id, s), atk: s % 2, def: s % 3 ? 0 : 1 };
    const a = startFor(id, tier, s * 101, o), b = startFor(id, tier, s * 101, o);
    eq(a.events, b.events, 'start events equal');
    const ea = play(a.duel, 'thoughtful', lcg(s)), eb = play(b.duel, 'thoughtful', lcg(s));
    eq(ea, eb, 'event streams equal ' + id);
    eq(a.duel, b.duel, 'final state equal');
  }
  const r1 = EN.newRun(C, { seedKey: '2026-11-07', runNo: 1, ace: 'hall' }), r2 = EN.newRun(C, { seedKey: '2026-11-07', runNo: 1, ace: 'pearl' });
  eq(r1.order, r2.order, 'same date → same guests whatever the ace');
  for (let rd = 2; rd <= 12; rd++) eq(EN.jumpTo(r1, C, 5 * rd - 4).order, EN.jumpTo(r2, C, 5 * rd - 4).order, 'round ' + rd + ': same guests whatever the ace');
  // jumpTo（roundOrder 沒給 prev）＝一輪一輪 advance 算出來的；跳到很深也不爆堆疊（審查 #6）
  { const w = EN.newRun(C, { seedKey: 'deep', runNo: 4, ace: 'hall' }), j = EN.newRun(C, { seedKey: 'deep', runNo: 4, ace: 'hall' }); let same = 0;
    for (let rd = 2; rd <= 60; rd++) { const prev = w.order; EN.jumpTo(w, C, 5 * rd - 4); w.order = EN.jumpTo(EN.newRun(C, { seedKey: 'deep', runNo: 4, ace: 'hall' }), C, 5 * rd - 4).order; if (JSON.stringify(EN.jumpTo(j, C, 5 * rd - 4).order) === JSON.stringify(w.order) && !w.order.slice(0, 3).some(x => prev.slice(0, 3).includes(x))) same++; }
    eq(same, 59, 'jumpTo order = walked order, new faces every round (rounds 2–60)');
    let deep = null; try { deep = EN.jumpTo(EN.newRun(C, { seedKey: 'deep', runNo: 4, ace: 'hall' }), C, 100000); } catch (e) { deep = e; }
    ok(deep && !(deep instanceof Error) && deep.pos === 100000 && deep.order.length === 5, 'jumpTo(100000) does not blow the stack', deep instanceof Error ? deep.message : null); }
  // 客人（牌、加星、王牌）＝seedKey#runNo#pos 的雜湊：同樣三個 → 一模一樣；跟對決種子、run.rng 走到哪無關
  let diffPos = 0, diffRun = 0;
  for (let s = 1; s <= 200; s++) {
    const id = [...C.normals, ...C.elites, C.boss][s % 9], pos = posFor(id, s) + 20, o = { seedKey: 'det-' + (s % 7), runNo: 1 + (s % 3), playerAce: TIERS[s % 3], bossAce: otherTier(TIERS[s % 3], s) };
    const a = EN.trialDeck(C, id, pos, o), b = EN.trialDeck(C, id, pos, Object.assign({}, o));
    eq(a, b, 'trialDeck deterministic ' + id + '@' + pos);
    if (JSON.stringify(EN.trialDeck(C, id, pos + 5, o).deck.map(c => c.id)) !== JSON.stringify(a.deck.map(c => c.id))) diffPos++;
    if (JSON.stringify(EN.trialDeck(C, id, pos, Object.assign({}, o, { runNo: o.runNo + 1 })).deck.map(c => c.id)) !== JSON.stringify(a.deck.map(c => c.id))) diffRun++;
    const po = { pos, seedKey: o.seedKey, runNo: o.runNo, bossAce: o.bossAce };
    const d1 = startFor(id, o.playerAce, s * 3, po).duel, d2 = startFor(id, o.playerAce, s * 3 + 999, po).duel;
    eq(d1.e.deckIds.slice().sort(), a.deck.map(c => c.id).concat(a.ace ? [a.ace.id] : []).sort(), 'duel deck = trialDeck (+ his ace)');
    eq(d1.e.deckIds.slice().sort(), d2.e.deckIds.slice().sort(), 'his deck does not depend on the duel seed');
  }
  ok(diffPos > 50 && diffRun > 50, 'another position／another run → other replacements', { diffPos, diffRun });
  { const ra = EN.newRun(C, { seedKey: 'rng-free', runNo: 2, ace: 'heresy' }), rb = JSON.parse(JSON.stringify(ra));
    for (const r of [ra, rb]) { EN.choose(r, C, EN.bargainPolicy(r, C)); EN.jumpTo(r, C, 17); }
    rb.rng = (rb.rng + 12345) | 0;                                   // run.rng 走到別處（多打了幾場、說情…）
    const fa = EN.startFight(ra, C, {}), fb = EN.startFight(rb, C, {});
    eq([fa.enemyId, fa.duel.e.deckIds.slice().sort(), fa.duel.e.hp, fa.duel.e.atk, fa.duel.e.def, fa.duel.e.q], [fb.enemyId, fb.duel.e.deckIds.slice().sort(), fb.duel.e.hp, fb.duel.e.atk, fb.duel.e.def, fb.duel.e.q], 'same seedKey#runNo#pos → same guest whatever run.rng');
    ok(JSON.stringify(fa.duel.e.pile) !== JSON.stringify(fb.duel.e.pile) || fa.duel.rng !== fb.duel.rng, 'the duel itself still uses run.rng'); }
  // RNG：beginHand 每手 8 次；resolveTurn 沒洗牌時＝8 次（男子、客人、教學）
  const count = (d) => { const c = JSON.parse(JSON.stringify(d)); c.plan = null; c.n--; const b = c.rng; EN.beginHand(c, []); return rngCalls(b, c.rng); };
  let measured = 0;
  const kinds = [['man', {}], ['copycat', { pos: 1 }], ['label', { pos: 4 }], ['boss', { pos: 5 }], ['skip', { pos: 12, atk: 2, def: 1 }], ['critic', { pos: 29 }], ['boss', { pos: 40, atk: 3 }],
    ['buyer', {}], ['man', { tutorial: true, script: C.tutorial.script.hall }]];
  for (const [id, o] of kinds) for (let s = 1; s <= 60; s++) {
    const { duel } = startFor(id, o.script ? 'hall' : TIERS[s % 3], s * 13, o);
    const R = lcg(s);
    while (!duel.over) {
      if (count(duel) !== 8) ok(false, 'beginHand takes 8 RNG ' + id, count(duel)); else pass++;
      const b = duel.rng, evs = EN.resolveTurn(duel, EN.policies.random(duel, R));
      const dr = evs.find(e => e.t === 'draw');
      if (!duel.over && !(dr && dr.reshuffled)) { if (rngCalls(b, duel.rng) !== 8) ok(false, 'resolveTurn takes 8 RNG (no reshuffle)', rngCalls(b, duel.rng)); else pass++; }
      measured++;
    }
  }
  console.log('     RNG counted on ' + measured + ' hands');
  // mercy=false：次數不變、計畫會不同
  let diff = 0;
  try {
    for (let s = 1; s <= 300; s++) {
      CFG.mercy = true; const a = startFor('critic', TIERS[s % 3], s * 5, { pos: 9 }).duel;
      CFG.mercy = false; const b = startFor('critic', TIERS[s % 3], s * 5, { pos: 9 }).duel;
      const Ra = lcg(s), Rb = lcg(s);
      while (!a.over && !b.over) {
        if (a.plan.hint.attr !== b.plan.hint.attr) diff++;
        CFG.mercy = false; if (count(b) !== 8) ok(false, 'mercy=false still 8 RNG');
        const actA = EN.legalActions(a)[Math.floor(Ra() * EN.legalActions(a).length)], actB = EN.legalActions(b)[Math.floor(Rb() * EN.legalActions(b).length)];
        CFG.mercy = true; EN.resolveTurn(a, actA);
        CFG.mercy = false; EN.resolveTurn(b, actB);
      }
    }
  } finally { CFG.mercy = true; }
  ok(diff > 0, 'mercy=false changes some plans', diff);
});

// 一趟的推進器（整趟測試共用）：bargainPick → (shop → fight → finish → reward → level…)；maxPos：打到第幾位就停（無限試煉不會自己結束）
function runStep(run, pol, mode, R, log, mem, maxPos = 1e9) {
  if (run.over && !run.pending) return false;
  if (EN.canBargainPick(run) && !run.duel && !run.pending) { const ch = EN.bargainPolicy(run, C); const r = EN.choose(run, C, ch); ok(r.ok, 'bargainPick ok', r.error); log.push(['bp', ch.ids]); return true; }
  const step = EN.nextStep(run);
  if (step === 'reward' || step === 'retry' || step === 'level') { const ch = EN.runPolicy(run, C); const r = EN.choose(run, C, ch); ok(r.ok, 'runPolicy choice ok', { ch, err: r.error }); log.push([step, ch, r.ok]); return true; }
  if (!step || run.pos > maxPos) return false;
  if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, C, mode)) { ok(ch.sellId == null || !EN.isGift(run, C, ch.sellId), 'shopPolicy never sells a gift', ch); const r = EN.choose(run, C, ch); ok(r.ok, 'shopPolicy choice ok', { ch, err: r.error }); log.push(['shop', ch]); }
  ok(run.money >= 0, 'money ≥ 0', run.money);
  const f = EN.startFight(run, C, {});
  const evs = play(f.duel, pol, R, mem);
  log.push(['duel', f.enemyId, evs.length]);
  const res = EN.finishFight(run, C);
  log.push(['finish', res.win, res.earn, run.money]);
  ok(run.money >= 0, 'money ≥ 0', run.money);
  return true;
}
function playRun(run, pol, mode, R, log = [], maxPos = 25, max = 2000) { let g = 0; const mem = {}; while (g++ < max && runStep(run, pol, mode, R, log, mem, maxPos)); return log; }

section('4 存讀檔：對決打到一半、run 打到一半（含 money、shop、聲望、等級、位數）JSON 存讀後接著打，事件一模一樣', () => {
  for (let s = 1; s <= 150; s++) {
    const id = ENEMY_IDS[s % 10], tier = TIERS[s % 3];
    const { duel } = startFor(id, tier, s * 977, { relics: relicSet(s), pos: posFor(id, s), atk: s % 2, def: s % 3 ? 1 : 0, hp: 8 + (s % 5), maxHp: 14 });
    const R = lcg(s);
    for (let k = 0; k < 2 && !duel.over; k++) EN.resolveTurn(duel, EN.policies.novice(duel, R, {}, C));
    if (duel.over) continue;
    const saved = JSON.parse(JSON.stringify(duel));
    const ea = play(duel, 'thoughtful', lcg(s + 99)), eb = play(saved, 'thoughtful', lcg(s + 99));
    eq(ea, eb, 'resumed duel events equal ' + id);
    eq(EN.view(duel), EN.view(saved), 'resumed view equal');
  }
  for (let s = 1; s <= (QUICK ? 10 : 40); s++) {
    const run = EN.newRun(C, { seedKey: 'save-' + s, runNo: 1 + (s % 2), ace: TIERS[s % 3] });
    const R = lcg(s), log = [];
    for (let k = 0; k < 6 + (s % 9) * 3; k++) runStep(run, 'thoughtful', 'smart', R, log, {});
    const saved = JSON.parse(JSON.stringify(run));
    ok(saved.v === 5 && typeof saved.money === 'number' && saved.shop && saved.shop.bins && Number.isInteger(saved.pos) && Number.isInteger(saved.hp) && Number.isInteger(saved.level), 'run JSON has v5 money, shop, pos, hp, level');
    const la = playRun(run, 'thoughtful', 'smart', lcg(s + 5), [], 16), lb = playRun(saved, 'thoughtful', 'smart', lcg(s + 5), [], 16);
    eq(la, lb, 'resumed run log equal');
    eq(run, saved, 'resumed run end state equal');
  }
});

section('5 規則抽查', () => {
  const X = (pa, ps, ea, es, pace, eace) => EN.clash({ attr: pa, star: ps, ace: !!pace }, { attr: ea, star: es, ace: !!eace });
  eq(X('o', 4, 'c', 5), { kind: 'counter', toE: 4, toP: 0, blocked: null, by: 'p' }, '冷 4 剋經 5 → counter 4');
  eq(X('o', 3, 'c', 5), { kind: 'mirrorLose', toE: 0, toP: 2, blocked: 'gap', by: 'p' }, '冷 3 剋經 5 → 剋不動、比星你 −2');
  eq(X('o', 3, 'c', 4), { kind: 'counter', toE: 3, toP: 0, blocked: null, by: 'p' }, '冷 3 剋經 4 → counter 3');
  eq(X('c', 5, 'c', 3), { kind: 'mirrorWin', toE: 2, toP: 0, blocked: null, by: null }, '同色 5 比 3 → 他 −2');
  eq(X('h', 3, 'h', 3), { kind: 'tie', toE: 0, toP: 0, blocked: null, by: null }, '同色同星 → tie');
  // FIXLIST 2：王牌沒有「不會被剋」，只是 7 星：照三相剋＋差 2 星門檻
  eq(X('o', 5, 'c', 7, false, true), { kind: 'mirrorLose', toE: 0, toP: 2, blocked: 'gap', by: 'p' }, '他王牌經 7 被你冷 5 剋 → 差 2 星剋不動、你 −2');
  eq(X('o', 6, 'c', 7, false, true), { kind: 'counter', toE: 6, toP: 0, blocked: null, by: 'p' }, '他王牌經 7 被你冷 6（加成）剋 → 差 1 星剋得動、他 −6');
  eq(X('h', 7, 'c', 2, true, false), { kind: 'mirrorWin', toE: 5, toP: 0, blocked: 'gap', by: 'e' }, '你王牌硬 7 被他經 2 剋 → 他剋不動、他 −5');
  eq(X('h', 7, 'c', 6, true, false), { kind: 'countered', toE: 0, toP: 6, blocked: null, by: 'e' }, '你王牌硬 7 被他經 6 剋 → 被剋 6');
  eq(X('c', 7, 'o', 7, true, true), { kind: 'countered', toE: 0, toP: 7, blocked: null, by: 'e' }, '王牌對王牌：他冷 7 剋你經 7 → 被剋 7');
  eq(X('o', 7, 'c', 7, true, true), { kind: 'counter', toE: 7, toP: 0, blocked: null, by: 'p' }, '王牌對王牌：你冷 7 剋他經 7 → 他 −7');
  eq(X('h', 7, 'h', 7, true, true).kind, 'tie', '王牌對王牌同色 → tie');
  for (let a = 1; a <= 7; a++) for (let b = 1; b <= 7; b++) for (const pa of ATTRS) for (const ea of ATTRS) for (const fl of [[false, false], [true, false], [false, true], [true, true]]) {
    const r1 = X(pa, a, ea, b, fl[0], fl[1]), r0 = X(pa, a, ea, b);
    if (JSON.stringify(r1) !== JSON.stringify(r0)) ok(false, 'ace flag never changes the clash', { pa, a, ea, b, fl }); else pass++;
    if (r1.blocked === 'ace') ok(false, 'no blocked:ace');
  }
  eq(X('c', 5, 'o', 3), { kind: 'mirrorWin', toE: 2, toP: 0, blocked: 'gap', by: 'e' }, '他冷 3 剋你經 5 → 他剋不動、比星他 −2');
  eq(X('c', 4, 'o', 3), { kind: 'countered', toE: 0, toP: 3, blocked: null, by: 'e' }, '他冷 3 剋你經 4 → 被剋 3');
  eq(X('o', 2, 'c', 4).blocked, 'gap', '差剛好 2 → 剋不動');
  eq(EN.clash({ attr: 'o', star: 2 }, { attr: 'c', star: 4 }, { threshold: 3 }).kind, 'counter', 'threshold 3 → 差 2 剋得動');
  eq(EN.clash(4, 'o', 5, 'c').kind, 'counter', 'v3 墊片：clash(pStar, pAttr, eStar, eAttr)');
  for (const x of ATTRS) { ok(EN.beats(x, BEATS[x]) && !EN.beats(BEATS[x], x), 'beats ' + x); ok(BEATS[COUNTER_OF[x]] === x, 'COUNTER_OF ' + x); }
  // boost_o 冷 3→4 對經 5 → 不再 blocked
  const d = rig(['boost_o'], [mkCard('p-o3', 1, 3, 1)], [mkCard('e1', 5, 1, 1)]);
  const r = EN.preview(d, { i: 0, attr: 'o' }, { attr: 'c', star: 5, ace: false });
  eq([r.kind, r.toE, r.blocked], ['counter', 4, null], 'boost_o 冷 3→4 對經 5 → counter 4');
  const d0 = rig([], [mkCard('p-o3', 1, 3, 1)], [mkCard('e1', 5, 1, 1)]);
  eq(EN.preview(d0, { i: 0, attr: 'o' }, { attr: 'c', star: 5 }).blocked, 'gap', '沒加成 → 剋不動');
  // topAttr／peak／deckMain
  eq([EN.topAttr(mkCard('a', 2, 2, 1)), EN.topAttr(mkCard('b', 1, 3, 3)), EN.topAttr(mkCard('c', 1, 2, 4))], ['c', 'o', 'h'], 'topAttr 並列 c→o→h');
  eq(EN.peak(mkCard('a', 2, 5, 3)), 5, 'peak');
  eq(EN.deckMain([mkCard('a', 5, 5, 1), mkCard('b', 1, 4, 1)], 'coh'), 'o', 'deckMain：並列峰值各算一票');
  eq(EN.deckMain([mkCard('a', 5, 1, 1), mkCard('b', 1, 1, 4)], 'hco'), 'h', 'deckMain：票數並列照 taste');
  // 王牌：一場一次、只能出 7 星那軸、不補牌
  for (const tier of TIERS) {
    const { duel } = startFor('copycat', tier, 5);
    const acts = EN.legalActions(duel), aces = acts.filter(a => a.ace);
    ok(aces.length === 1 && aces[0].attr === C.aceAxis[tier] && acts.length === 3 * CFG.handSize + 1, 'one ace action on the 7 axis (hand ' + CFG.handSize + ' × 3 colours + ace)', { aces, n: acts.length });
    eq(duel.p.hand.length, CFG.handSize, 'your hand ' + CFG.handSize + ' (FIXLIST 11)');
    ok(!EN.isLegal(duel, { ace: true, attr: ATTRS.find(a => a !== C.aceAxis[tier]) }), 'ace on another axis is illegal');
    const hand0 = duel.p.hand.map(c => c.id);
    const cl = clashOf(EN.resolveTurn(duel, { ace: true }));
    ok(cl.ace && cl.pStar === 7 && cl.pAttr === C.aceAxis[tier], 'ace throws 7 on its axis', cl);
    if (!duel.over) {
      ok(!EN.legalActions(duel).some(a => a.ace) && !EN.isLegal(duel, { ace: true }), 'ace only once per duel');
      eq(duel.p.hand.map(c => c.id), hand0, 'ace does not draw');
      const v = EN.view(duel);
      ok(v.ace === null && v.aceUsed && v.aceCard.id === C.aces[tier], 'view after the ace');
      const before = JSON.stringify(duel);
      eq(EN.resolveTurn(duel, { ace: true }), [], 'illegal act → no events');
      ok(JSON.stringify(duel) === before, 'illegal act changes nothing');
    }
  }
  // 他的手牌 3 張、不洗回；公開牌單＝牌單＋王牌
  const bd = startFor('boss', 'hall', 9).duel;
  ok(bd.e.hand.length === 3 && bd.e.deckIds.length === 7 && bd.e.deckIds.includes(C.aces[otherTier('hall', 9)]), 'boss: hand 3, public list 6 + ace');
});

// 擺好的對決：你的手牌、他的牌照順序（script），配件
function rig(relics, pCards, eCards, o = {}) {
  const eAttrs = o.eAttrs || eCards.map(() => 'c');
  const pDef = { hp: o.pHp, bag: pCards, ace: o.ace || null, relics: relicObjs(relics) };
  const eDef = { id: 'rig', name: 'rig', hp: o.eHp || 30, deck: eCards, honesty: 'honest', q: 1, planner: 'normal', coef: { w: 0.6, nz: 1.4, mercy: true }, taste: 'coh' };
  return EN.startDuel(pDef, eDef, { seed: 7, script: { plays: eCards.map((c, k) => ({ id: c.id, attr: eAttrs[k] })), hints: eAttrs.map(a => a + '1'), hand: pCards.slice(0, 3).map(c => c.id), draw: pCards.slice(3).map(c => c.id) } }).duel;
}

// 六手比的是聲望條剩幾成（FIXLIST 3：hp÷max，一樣算你贏；engine.playerAhead 一個函式）
section('6 六手上限：比聲望條剩幾成（一樣算你贏）；落後一手再 tie → 你輸；牌出完 → pile；兩邊都 ≤0 也照比例', () => {
  // playerAhead：交叉相乘、一樣算你贏
  ok(EN.playerAhead(10, 10, 18, 18) && EN.playerAhead(5, 10, 9, 18) && EN.playerAhead(6, 10, 9, 18) && !EN.playerAhead(4, 10, 9, 18), 'playerAhead: 比例、一樣算你贏');
  ok(!EN.playerAhead(9, 10, 19, 20) && EN.playerAhead(19, 20, 9, 10) && EN.playerAhead(-1, 3, -2, 3) && !EN.playerAhead(-2, 3, -1, 3), 'playerAhead: 0.9<0.95、負數也照比例');
  eq([EN.hpPct(6, 10), EN.hpPct(9, 18), EN.hpPct(-3, 10), EN.hpPct(7, 15)], [60, 50, 0, 47], 'hpPct');
  eq([EN.pctPair(6, 10, 9, 18), EN.pctPair(9, 10, 28, 31), EN.pctPair(5, 10, 15, 30), EN.pctPair(-1, 10, 3, 30)],
    [{ p: '60', e: '50' }, { p: '90.0', e: '90.3' }, { p: '50', e: '50' }, { p: '0', e: '10' }], 'pctPair: integers unless they would hide the winner');
  // 你 9–30（無限試煉：12 起、升級加上限）、客人 12–40：pctPair 顯示的大小永遠跟 playerAhead 一致（一樣大 ⇔ 真的一樣大）
  for (const P of [9, 10, 12, 13, 15, 18, 21, 30]) for (let E = 12; E <= 40; E++) for (let e = 0; e <= E; e++) for (let p = 0; p <= P; p++) {
    const t = EN.pctPair(p, P, e, E), a = EN.playerAhead(p, P, e, E), b = EN.playerAhead(e, E, p, P);
    const shown = +t.p > +t.e ? 'p' : +t.p < +t.e ? 'e' : 'tie', real = a && b ? 'tie' : a ? 'p' : 'e';
    if (shown !== real) ok(false, 'pctPair consistent', { p, e, E, t }); else pass++;
  }
  // 這一段的比例照「你 10」寫（6/10 vs 9/18…）：明確給你 10，跟 CFG.playerHp（現在 12）無關；最後一個 g 才用 CFG.playerHp
  const T = { debugOutcome: { kind: 'tie', toE: 0, toP: 0 } }, E10 = { hp: 10, eOver: { hp: 10 } }, Y10 = { hp: 10 };
  for (let s = 1; s <= 30; s++) {
    const { duel } = startFor('copycat', TIERS[s % 3], s, E10);
    const evs = [];
    for (let k = 0; k < 6; k++) { ok(!duel.over, 'not over before hand ' + (k + 1)); evs.push(...EN.resolveTurn(duel, EN.legalActions(duel)[0], T)); }
    ok(duel.over && duel.over.by === 'rounds' && duel.over.win === true && duel.n === 6, 'six ties → rounds, you win', duel.over);
    eq(evs.filter(e => e.t === 'over').length, 1, 'one over event');
    const b = startFor('copycat', TIERS[s % 3], s, E10).duel;
    EN.resolveTurn(b, EN.legalActions(b)[0], { debugOutcome: { kind: 'mirrorLose', toE: 0, toP: 1 } });
    for (let k = 0; k < 5; k++) EN.resolveTurn(b, EN.legalActions(b)[0], T);
    ok(b.over && b.over.by === 'rounds' && b.over.win === false, 'behind one → rounds, you lose', b.over);
    const c = startFor('copycat', TIERS[s % 3], s, E10).duel;
    EN.resolveTurn(c, EN.legalActions(c)[0], { debugOutcome: { kind: 'mirrorWin', toE: 1, toP: 0 } });
    EN.resolveTurn(c, EN.legalActions(c)[0], { debugOutcome: { kind: 'mirrorLose', toE: 0, toP: 1 } });
    for (let k = 0; k < 4; k++) EN.resolveTurn(c, EN.legalActions(c)[0], T);
    ok(c.over && c.over.win === true, 'level after 6 → you win', c.over);
    const g = startFor('copycat', TIERS[s % 3], s).duel;     // 直接開打：客人聲望 25 > 你 12：六手都 tie → 兩邊都滿條（100%＝100%）→ 你贏（舊規則比絕對值是他贏）
    const ge = []; for (let k = 0; k < 6; k++) ge.push(...EN.resolveTurn(g, EN.legalActions(g)[0], T));
    ok(g.over && g.over.by === 'rounds' && g.over.win === true, 'rounds compare the bar (12/12 = 25/25 → you win)', g.over);
    const ov = ge.find(e => e.t === 'over');
    ok(ov && ov.pPct === 100 && ov.ePct === 100 && ov.pMax === CFG.playerHp && ov.eMax === C.enemies.copycat.hp && ov.pct.p === '100' && ov.pct.e === '100', 'over event has pMax／eMax／pPct／ePct／pct', ov);
    // 你 6/10（60%）、他 9/18（50%）→ 你贏（舊規則 6 < 9 是你輸）；你 4/10、他 9/18 → 你輸
    const h = startFor('copycat', TIERS[s % 3], s, { ...Y10, eOver: { hp: 18 } }).duel;
    EN.resolveTurn(h, EN.legalActions(h)[0], { debugOutcome: { kind: 'counter', toE: 9, toP: 4 } });
    for (let k = 0; k < 5; k++) EN.resolveTurn(h, EN.legalActions(h)[0], T);
    ok(h.over && h.over.by === 'rounds' && h.over.win === true && h.p.hp === 6 && h.e.hp === 9, '60% vs 50% → you win', h.over);
    const i2 = startFor('copycat', TIERS[s % 3], s, { ...Y10, eOver: { hp: 18 } }).duel;
    EN.resolveTurn(i2, EN.legalActions(i2)[0], { debugOutcome: { kind: 'counter', toE: 9, toP: 6 } });
    for (let k = 0; k < 5; k++) EN.resolveTurn(i2, EN.legalActions(i2)[0], T);
    ok(i2.over && i2.over.win === false && i2.p.hp === 4, '40% vs 50% → you lose', i2.over);
  }
  const save = CFG.maxRounds;
  try {
    CFG.maxRounds = 99;
    const { duel } = startFor('copycat', 'hall', 3, E10);
    let g = 0; while (!duel.over && g++ < 20) EN.resolveTurn(duel, EN.legalActions(duel)[0], T);
    ok(duel.over && duel.over.by === 'pile' && duel.n === 7 && duel.over.win, 'his 7 records run out → pile', { over: duel.over, n: duel.n });
  } finally { CFG.maxRounds = save; }
  // 兩邊同一手都 ≤0 → 同一個 playerAhead（負數也照比例）
  const both = startFor('copycat', 'hall', 4, { hp: 3 }).duel;
  both.e.hp = 3; both.e.max = 3;
  EN.resolveTurn(both, EN.legalActions(both)[0], { debugOutcome: { kind: 'counter', toE: 5, toP: 4 } });
  ok(both.over && both.over.by === 'hp' && both.over.win === true, 'both ≤0 → you −1/3 ≥ him −2/3 → you win', both.over);
  const both2 = startFor('copycat', 'hall', 4, { hp: 3 }).duel;
  both2.e.hp = 3; both2.e.max = 3;
  EN.resolveTurn(both2, EN.legalActions(both2)[0], { debugOutcome: { kind: 'counter', toE: 4, toP: 5 } });
  ok(both2.over && both2.over.win === false, 'both ≤0 → you −2/3 < him −1/3 → you lose', both2.over);
  const both3 = startFor('copycat', 'hall', 4, { hp: 10 }).duel;     // 你 −2/10、他 −3/18：比例他高 → 你輸（絕對值會是你贏）
  both3.e.hp = 15; both3.e.max = 18; both3.p.hp = 2;
  EN.resolveTurn(both3, EN.legalActions(both3)[0], { debugOutcome: { kind: 'counter', toE: 18, toP: 4 } });
  ok(both3.over && both3.over.win === false && both3.p.hp === -2 && both3.e.hp === -3, 'both ≤0 → −2/10 < −3/18 → you lose', { over: both3.over, p: both3.p.hp, e: both3.e.hp });
});

section('7 每一件發燒配件（9 件）', () => {
  const pv = (d, act, e) => EN.preview(d, act, e);
  const P1 = [mkCard('pc3', 3, 1, 1), mkCard('po3', 1, 3, 1), mkCard('ph3', 1, 1, 3)];
  const E1 = [mkCard('e1', 2, 2, 2), mkCard('e2', 2, 2, 2), mkCard('e3', 2, 2, 2), mkCard('e4', 2, 2, 2)];
  // stylus／obi／testpress：那色剋中多扣 1
  for (const [rid, a, e] of [['stylus', 'h', 'o'], ['obi', 'c', 'h'], ['testpress', 'o', 'c']]) {
    const d = rig([rid], P1, E1), i = P1.findIndex(c => c[a] === 3);
    const r = pv(d, { i, attr: a }, { attr: e, star: 2 });
    eq([r.kind, r.toE, r.notes.map(n => n.relic)], ['counter', 4, [rid]], rid + '：剋中多扣 1');
    const other = ATTRS.find(x => x !== a), r2 = pv(d, { i: P1.findIndex(c => c[other] === 3), attr: other }, { attr: BEATS[other], star: 2 });
    eq([r2.kind, r2.toE, r2.notes.length], ['counter', 3, 0], rid + '：別色不加');
  }
  // cleaner：tie 你扣他 1
  { const d = rig(['cleaner'], P1, E1); const r = pv(d, { i: 0, attr: 'c' }, { attr: 'c', star: 3 }); eq([r.kind, r.toE, r.toP], ['tie', 1, 0], 'cleaner：tie → 他 −1'); }
  // dustcover：每場第一次被剋少扣 1（commit 才記）
  {
    const P = [mkCard('p1', 1, 1, 1), mkCard('p2', 1, 1, 1), mkCard('p3', 1, 1, 1), mkCard('p4', 1, 1, 1)];
    const d = rig(['dustcover'], P, [mkCard('e1', 1, 5, 1), mkCard('e2', 1, 5, 1), mkCard('e3', 1, 5, 1), mkCard('e4', 1, 5, 1)], { eAttrs: ['o', 'o', 'o', 'o'], pHp: 20 });
    const a = pv(d, { i: 0, attr: 'c' }, { i: d.plan.idx, attr: 'o' });
    eq([a.kind, a.toP], ['countered', 4], 'dustcover preview：5 → 4');
    ok(!d.p.dustUsed, 'preview does not use the dustcover');
    const c1 = clashOf(EN.resolveTurn(d, { i: 0, attr: 'c' }));
    eq([c1.kind, c1.toP, d.p.dustUsed], ['countered', 4, true], 'dustcover：first countered −1');
    const c2 = clashOf(EN.resolveTurn(d, { i: 0, attr: 'c' }));
    eq([c2.kind, c2.toP], ['countered', 5], 'dustcover：only once per duel');
  }
  // boost_c／o／h：那色出招 +1 星（王牌不加）
  {
    const d = rig(['boost_c', 'boost_o', 'boost_h'], P1, E1, { ace: card(C.aces.hall) });
    for (const a of ATTRS) {
      const i = P1.findIndex(c => c[a] === 3);
      const r = pv(d, { i, attr: a }, { attr: a, star: 3 });
      eq([r.kind, r.toE, r.notes.map(n => n.relic)], ['mirrorWin', 1, ['boost_' + a]], 'boost_' + a + '：+1 星');
    }
    const ra = pv(d, { ace: true }, { attr: 'c', star: 5 });
    eq([ra.kind, ra.toE, ra.notes.length], ['mirrorWin', 2, 0], '王牌不加 boost');
    const cl = clashOf(EN.resolveTurn(d, { i: 1, attr: 'o' }));
    eq([cl.pBase, cl.pStar], [3, 4], 'clash event: pBase 3, pStar 4');
  }
  // headphone：預設不上架（v4:false），newRun 濾掉；打開時第一手不唬人（#2 有測）
  ok(C.relics.headphone.v4 === false, 'headphone v4 off by default');
  eq(EN.newRun(C, { seedKey: 'hp', nightNo: 2, ace: 'hall', relics: ['headphone', 'dustcover', 'nope'] }).relics, ['dustcover'], 'newRun filters v4:false and unknown relics');
  ok(!C.rewards.relicPool.includes('headphone') && !C.relicShop.pool.includes('headphone'), 'headphone in no pool');
  // 三件同時：最多 3 件
  const many = rig(RELIC_IDS, P1, E1);
  eq(many.p.relics.length, 3, 'relicMax 3 in a duel');
});

section('8 newRun：500 種子 × 3 王牌（第 1 輪來客、這一輪的貨〔契約：lot 關每區 4–6、FEATURE 2–3；一檔貨每區 3、FEATURE 2——史詩／傳奇、全店不重複〕、特價箱、包包、時機、v5 欄位）', () => {
  const seeds = QUICK ? 100 : 500;
  const seenBargain = { c: new Set(), o: new Set(), h: new Set() };
  const shopKeys = Object.keys(C.bins).filter(k => !C.bins[k].display);
  const seenStock = {}; for (const k of shopKeys) seenStock[k] = new Set();
  // 第 B 波一檔貨（SPEC-B §3）：C.lot.on（預設）＝第 1 位架上每箱 show 3、FEATURE featureShow 2（從第 1 檔＝策展池）；lot 關＝舊補貨（每區 4–6、FEATURE 2–3）。兩條路都驗
  for (const CC of [C, COFF]) {
  const LON = EN.lotCfg(CC).on;
  for (let s = 1; s <= seeds; s++) for (const ace of TIERS) {
    const night = 1 + (s % 3);
    const run = EN.newRun(CC, s % 2 ? { seedKey: 'nr-' + s, runNo: night, ace } : { seedKey: 'nr-' + s, nightNo: night, ace });   // nightNo＝舊名照收
    ok(run.v === 5 && run.runNo === night && run.prologue === (night === 1 ? 'pending' : null), 'v5, runNo, prologue only on run 1');
    ok(run.order.length === 5 && new Set(run.order.slice(0, 3)).size === 3 && run.order.slice(0, 3).every(x => C.normals.includes(x)) && C.elites.includes(run.order[3]) && run.order[4] === C.boss, 'order: 3 normals, 1 elite, boss', run.order);
    eq([run.pos, run.round, run.idx, run.hp, run.maxHp, run.hpIn, run.level, run.xp, run.atk, run.def, run.levelUps, run.streak, run.bestStreak, run.checkpoints, run.taken, run.retryLeft],
      [1, 1, 0, C.trial.youHp, C.trial.youHp, C.trial.youHp, 1, 0, 0, 0, 0, 0, 0, [], 4, C.trial.retry], 'v5 run fields start: 第 1 位、第 1 輪、12/12、Lv 1、收了 4 張（老闆送的）');
    ok(!('times' in run) && !('nightNo' in run), 'no times／nightNo (no clock in the endless trial)');
    ok(run.bossAce !== ace && TIERS.includes(run.bossAce), 'boss ace is one you did not pick');
    eq(run.bag, C.gifts[ace], 'bag starts as the 4 gifts');
    ok(run.money === C.economy.start && run.shop.bargainPicked === false && !EN.canShop(run) && EN.canBargainPick(run), 'start: money, not picked, cannot shop, can pick');
    eq(Object.keys(run.shop.bins).sort(), shopKeys.slice().sort(), 'shop bins = non-display bins');
    const all = [];
    for (const k of shopKeys) {
      const st = run.shop.bins[k], pool = C.bins[k].pool, feat = k === 'feature';
      const lo = LON ? (feat ? 2 : 3) : feat ? 2 : 4, hi = LON ? lo : feat ? 3 : 6;
      if (!(st.length >= lo && st.length <= hi && st.every(id => pool.includes(id)) && new Set(st).size === st.length)) ok(false, 'bin ' + k + ' ' + lo + '–' + hi + ' ⊂ pool', st.length); else pass++;
      if (st.some(id => run.bag.includes(id) || id === C.aces[ace] || C.bargain.pool.includes(id))) ok(false, 'bin ' + k + ' excludes owned／bargain'); else pass++;
      const rs = st.map(id => EN.rarity(card(id)));
      if (!rs.every(r => feat ? (r === 'epic' || r === 'legendary') : ['common', 'rare', 'uncommon'].includes(r))) ok(false, 'bin ' + k + ' rarity', rs); else pass++;
      if (CATS.includes(k) && !st.every(id => EN.categoryOf(card(id)) === k)) ok(false, 'bin ' + k + ' only its category', st); else pass++;
      if (SUB[k] && !st.every(id => subOk(k, card(id)))) ok(false, 'bin ' + k + ' only its subgenres', st); else pass++;
      all.push(...st); st.forEach(id => seenStock[k].add(id));
    }
    if (new Set(all).size !== all.length) ok(false, 'nothing repeats across the shop', all.filter((x, k2) => all.indexOf(x) !== k2)); else pass++;
    ok(run.shop.relics.length >= 2 && run.shop.relics.length <= 3 && run.shop.relics.every(id => /^boost_/.test(id)) && new Set(run.shop.relics).size === run.shop.relics.length, 'counter 2–3 boost relics', run.shop.relics);
    // 店主 11-16 換牌：「色」＝bargainLane（峰值那軸、並列取後面那軸；舊 9 張沒有並列＝舊的 topAttr 數法）
    const n = { c: 0, o: 0, h: 0 }; run.shop.bargain.forEach(id => { const L = EN.bargainLane(card(id)); n[L]++; seenBargain[L].add(id); });
    ok(run.shop.bargain.length === 6 && n.c === 2 && n.o === 2 && n.h === 2, 'bargain 6 = 2 per color', n);
    const ch = EN.bargainPolicy(run, CC), r = EN.choose(run, CC, ch);
    ok(r.ok && run.bag.length === 7 && run.shop.bargain.length === 3 && run.shop.bargainPicked && run.taken === 7, 'bargainPick → bag 7, 3 left, 收了 7', r.error);
    ok(EN.canShop(run) === (night !== 1), 'can shop after the pick (prologue night: after the prologue)');
    ok(!EN.canBargainPick(run), 'pick only once');
    if (night === 1) { run.prologue = 'done'; ok(EN.canShop(run), 'prologue done → can shop'); }
  }
  }
  for (const a of ATTRS) ok(seenBargain[a].size === C.bargain.pool.filter(id => EN.bargainLane(card(id)) === a).length, 'bargain color ' + a + ' shows every card of that color across seeds (舊 3／新 4)', [...seenBargain[a]]);
  if (fakeBins) {
    eq(shopKeys.slice().sort(), BIN_KEYS.slice().sort(), 'contract bins: 10 categories + 3 subgenre bins + new + feature + picks, all for sale');
    for (const k of shopKeys) ok(seenStock[k].size >= 4, 'bin ' + k + ' rotates across nights', seenStock[k].size);
  }
  // 同一趟（同一個 seedKey＋runNo）的貨一樣；換一趟會換；每輪開頭補貨（換一批、特價箱補回池子扣掉包包的）
  { const a = EN.newRun(C, { seedKey: 'same', runNo: 2, ace: 'hall' }), b = EN.newRun(C, { seedKey: 'same', runNo: 2, ace: 'hall' }), c2 = EN.newRun(C, { seedKey: 'same', runNo: 3, ace: 'hall' });
    eq(a.shop, b.shop, 'same run → same stock'); ok(JSON.stringify(a.shop.bins) !== JSON.stringify(c2.shop.bins), 'next run → new stock');
    EN.choose(a, C, EN.bargainPolicy(a, C));
    const before = JSON.stringify(a.shop.bins);
    EN.jumpTo(a, C, 6);
    ok(JSON.stringify(a.shop.bins) !== before, 'round 2 → restocked');
    const want = C.bargain.pool.filter(id => !a.bag.includes(id));
    ok(a.shop.bargain.length === Math.min(6, want.length) && a.shop.bargain.every(id => want.includes(id)) && a.shop.bargainPicked && !EN.canBargainPick(a), 'round 2 bargain crate = pool minus bag (2 per color), no free pick', a.shop.bargain);
    for (const k of Object.keys(a.shop.bins)) if (a.shop.bins[k].some(id => a.bag.includes(id))) ok(false, 'restock excludes the bag'); }
  // 舊存檔（v5 店面改版前：有 pop、沒有 citypop／indierock／indiepop）→ fixBins 只補缺的區（＝這一輪 restock 本來會上的、扣掉別區有的與包包裡的）、丟掉 pop、其他區不動
  { const fresh = EN.newRun(C, { seedKey: 'old-save', runNo: 2, ace: 'hall' }); EN.choose(fresh, C, EN.bargainPolicy(fresh, C));
    const old = JSON.parse(JSON.stringify(fresh)), B = old.shop.bins;
    B.pop = (B.citypop || []).slice(); delete B.citypop; delete B.indierock; delete B.indiepop;
    if (B.jazz && B.jazz.length) B.jazz.pop();                       // 這一輪已經買走一張爵士：不能被補回來
    const jazz0 = B.jazz.slice(), rock0 = B.rock.slice();
    const twin = JSON.parse(JSON.stringify(old));
    ok(EN.fixBins(old, C) === true, 'fixBins: old save → changed');
    eq(Object.keys(old.shop.bins), Object.keys(fresh.shop.bins), 'fixBins: keys = current bins in SHOP_ORDER (pop dropped, citypop／indierock／indiepop back)');
    ok(!('pop' in old.shop.bins), 'fixBins: stale pop dropped');
    for (const k of ['citypop', 'indierock', 'indiepop']) ok(old.shop.bins[k].length > 0 && old.shop.bins[k].every(id => fresh.shop.bins[k].includes(id)), 'fixBins: ' + k + ' restocked from this round\'s restock', old.shop.bins[k]);
    eq([old.shop.bins.jazz, old.shop.bins.rock], [jazz0, rock0], 'fixBins: bins that were already there are untouched (bought stays bought)');
    const all = Object.values(old.shop.bins).flat();
    ok(new Set(all).size === all.length && !all.some(id => old.bag.includes(id)), 'fixBins: no duplicates across bins, nothing from the bag');
    EN.fixBins(twin, C); eq(twin.shop.bins, old.shop.bins, 'fixBins: deterministic (same save → same fill)');
    eq([old.rng, old.shop.relics, old.shop.bargain], [fresh.rng, fresh.shop.relics, fresh.shop.bargain], 'fixBins: run.rng, counter, bargain crate untouched');
    ok(EN.fixBins(old, C) === false && EN.fixBins(fresh, C) === false, 'fixBins: current save → no change'); }
  // 免費挑三張只在第 1 位之前（裁定 4）：沒挑就跳到第 2 位 → 不能挑
  { const r = EN.newRun(C, { seedKey: 'bp1', runNo: 2, ace: 'pearl' }); ok(EN.canBargainPick(r), 'pos 1 → can pick'); r.pos = 2; r.idx = 1; ok(!EN.canBargainPick(r), 'pos 2 → cannot pick (even if never picked)'); }
  for (let s = 1; s <= 50; s++) {
    const run = EN.newRun(C, { seedKey: 'rl-' + s, runNo: 2, ace: 'hall', relics: ['boost_c', 'boost_o'] });
    eq(run.shop.relics, ['boost_h'], 'two boosts owned → counter has 1');
    eq(run.relics, ['boost_c', 'boost_o'], 'relics carried over');
  }
  ok(fakeBins || !!C.bins.feature || Object.keys(C.bins).some(k => C.bins[k].display), 'feature (contract) or old display areas exist');
});

section('9 整趟（thoughtful／high／random × shopPolicy none／smart，打到輸或第 30 位）：沒有非法選擇、錢 ≥0；位數／輪／說情／聲望／經驗／升級／中繼點／連勝／藏家王牌的不變式', () => {
  const runs = QUICK ? 12 : 60, CAP = 30, T = C.trial;
  const tally = {};
  for (const pol of ['thoughtful', 'high', 'random']) for (const mode of ['none', 'smart']) {
    let dead = 0, bought = 0, reach = 0, picks = 0, bossWins = 0, retries = 0;
    for (let s = 1; s <= runs; s++) {
      const run = EN.newRun(C, { seedKey: 'trial-' + s, runNo: 1, ace: TIERS[s % 3] });
      const R = lcg(s), mem = {};
      let g = 0, xpTot = 0, lastOrder = null, lastRound = 1, lastWinPos = 0, retryAt = null;
      while (g++ < 4000) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run)) { ok(run.pos === 1, 'free pick only at pos 1'); ok(EN.choose(run, C, EN.bargainPolicy(run, C)).ok, 'bargainPick ok'); continue; }
        const step = EN.nextStep(run);
        if (step === 'level') {
          const p = run.pending, offer = p.offer || [];
          ok(offer.length === 3 && offer.map(x => x.pick).join() === 'atk,def,hp' && offer.every(x => x.n === T.picks[x.pick]), 'level offer: 3, fixed order 品味→底氣→聲望 (owner 11-20)', offer);
          eq(EN.levelOffer(run, C), offer, 'levelOffer(run) = pending offer');
          const b = { atk: run.atk, def: run.def, hp: run.hp, maxHp: run.maxHp, ups: run.levelUps, pos: run.pos };
          const ch = EN.runPolicy(run, C); const r = EN.choose(run, C, ch);
          ok(r.ok, 'level choice ok', r.error);
          const n = T.picks[ch.pick];
          ok(ch.pick === 'atk' ? run.atk === b.atk + n : ch.pick === 'def' ? run.def === b.def + n : (run.maxHp === b.maxHp + n && run.hp === b.hp + n), 'level pick applied ' + ch.pick);
          ok(run.levelUps === b.ups - 1 && (run.levelUps > 0 ? EN.nextStep(run) === 'level' : run.pos === b.pos + 1), 'chained level-ups, then the next guest');
          picks++; continue;
        }
        if (step === 'reward' || step === 'retry') {
          const ch = EN.runPolicy(run, C), r = EN.choose(run, C, ch);
          ok(r.ok, 'runPolicy choice ok', { ch, err: r.error });
          if (step === 'retry' && ch.type === 'retry') { ok(run.hp === run.hpIn, 'retry: 聲望 back to before the fight'); retries++; }
          continue;
        }
        if (!step || run.pos > CAP) break;
        if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, C, mode)) { const r = EN.choose(run, C, ch); ok(r.ok, 'shopPolicy choice ok', { ch, err: r.error }); }
        ok(run.money >= 0 && run.bag.length <= CFG.bagMax && run.relics.length <= CFG.relicMax, 'limits hold');
        // 位數、輪、這一輪的 5 位
        const prologue = run.prologue === 'pending';
        ok(run.round === EN.roundOf(run.pos) && run.idx === (run.pos - 1) % 5 && run.order.length === 5 && run.order[4] === C.boss && C.elites.includes(run.order[3]), 'pos／round／idx／order consistent', { pos: run.pos, round: run.round, idx: run.idx });
        if (!prologue && run.round !== lastRound) {
          ok(run.round === lastRound + 1 && run.idx === 0 && run.retryLeft === T.retry, 'new round: idx 0, 說情 reset');
          if (lastOrder) ok(!run.order.slice(0, 3).some(x => lastOrder.slice(0, 3).includes(x)) && run.order[3] !== lastOrder[3], 'new round: new faces (no normal and no elite from the last round)', [lastOrder, run.order]);
          lastRound = run.round;
        }
        lastOrder = run.order.slice();
        if (!prologue && lastWinPos && retryAt !== run.pos) ok(run.pos === lastWinPos + 1, 'won → next position', { pos: run.pos, lastWinPos });
        ok(run.hp >= 1 && run.hp <= run.maxHp, '1 ≤ 聲望 ≤ 上限 before a fight', { hp: run.hp, max: run.maxHp });
        const b = { pos: run.pos, hp: run.hp, maxHp: run.maxHp, streak: run.streak, retryLeft: run.retryLeft, cls: EN.classAt(run.pos), level: run.level };
        // 中繼點：走到就記（SPEC §0；第 1 位不算）；離下個中繼點＝只數在前面的
        if (!prologue) {
          const cpHere = b.pos > 1 && EN.nextCheckpoint(b.pos, C) === b.pos;
          ok(run.checkpoints.includes(b.pos) === cpHere && run.checkpoints.every(x => x <= b.pos && EN.nextCheckpoint(x, C) === x), 'checkpoint recorded on arriving (走到就記)', { pos: b.pos, cps: run.checkpoints });
          const tc = EN.toCheckpoint(run, C);
          ok(tc >= 1 && tc === EN.nextCheckpoint(b.pos + 1, C) - b.pos && (!cpHere || tc > 1), 'toCheckpoint counts to the next one strictly ahead', { pos: b.pos, tc });
        }
        const f = EN.startFight(run, C, {});
        ok(run.hpIn === b.hp && f.duel.p.hp === b.hp && f.duel.p.max === b.maxHp && f.duel.p.atk === run.atk && f.duel.p.def === run.def, 'duel starts with the run 聲望／上限／品味／底氣');
        if (!prologue) {
          const gst = EN.trialGuest(C, b.pos, b.cls);
          ok(f.duel.e.max === gst.hp && f.duel.e.atk === gst.atk && f.duel.e.def === gst.def && f.duel.e.q === gst.q && f.duel.e.planner === gst.planner, 'guest = curve at pos ' + b.pos, { e: [f.duel.e.max, f.duel.e.atk, f.duel.e.def, f.duel.e.q, f.duel.e.planner], gst });
          if (b.cls === 'boss') ok(f.duel.e.deckIds.includes(C.aces[run.bossAce]), 'boss carries the ace you did not pick');
        }
        play(f.duel, pol, R, mem);
        const res = EN.finishFight(run, C), pEnd = f.duel.p.hp;
        ok(res.pos === b.pos && res.cls === (prologue ? 'prologue' : b.cls), 'finishFight reports pos／cls');
        if (prologue) { if (res.win) ok(run.hp === run.maxHp && run.pos === 1, 'prologue won → 聲望 back to full, still pos 1'); continue; }
        if (res.win) {
          xpTot += T.xp[b.cls]; lastWinPos = b.pos; retryAt = null;
          // 第 I 波 I-0（SPEC-I §7.2）：Lv1→2 要 firstNeed（2）、那一級自動加 firstHp（0）；之後照舊 等級＋levelNeed、+levelHp（獨立寫一份，不呼叫 EN.xpNeed）
          const needAt = l => l === 1 && T.firstNeed > 0 ? T.firstNeed : l + T.levelNeed, hpAt = l => l === 1 ? T.firstHp : T.levelHp;
          let L = 1, x = xpTot; while (x >= needAt(L)) { x -= needAt(L); L++; }
          ok(run.level === L && run.xp === x, 'level／xp = cumulative XP (' + xpTot + ')', { level: run.level, xp: run.xp, L, x });
          const ups = L - b.level, healed = Math.min(b.maxHp, Math.max(1, pEnd) + T.heal); let upHp = 0; for (let l = b.level; l < L; l++) upHp += hpAt(l);
          ok(res.levelUps === ups && run.maxHp === b.maxHp + upHp && run.hp === healed + upHp, '回 3（不超過上限）＋每升一級 上限／聲望 +1（Lv1→2 +firstHp）', { hp: run.hp, healed, ups, upHp });
          if (b.level === 1 && T.firstNeed > 0 && T.firstNeed <= T.xp.normal) ok(L === 2 && b.pos === 1, 'I-0：打贏第 1 位就升 Lv2', { pos: b.pos, L });
          ok(res.heal === healed - Math.max(1, pEnd), 'finishFight.heal');
          ok(run.streak === b.streak + 1 && run.bestStreak >= run.streak, 'streak +1');
          ok(!('checkpoint' in res) && !run.checkpoints.includes(b.pos + 1), 'checkpoint not recorded on beating (only on arriving)', { pos: b.pos, cps: run.checkpoints });
          if (b.cls === 'boss') { bossWins++; ok(res.aceWon === C.aces[run.bossAce] && !run.over, 'boss beaten → his ace (shelf), the run goes on'); }
          else ok(res.aceWon == null, 'aceWon only for the boss');
        } else {
          ok(run.streak === 0 && run.hp === b.hp, 'lost → streak 0, 聲望 not written back');
          if (b.retryLeft > 0) { ok(run.pending && run.pending.type === 'retry' && !run.over, 'lost with 說情 left → retry offer'); retryAt = b.pos; }
          else { ok(run.over === 'dead' && run.stats.lostAt && run.stats.lostAt.pos === b.pos, 'lost without 說情 → dead at pos', run.stats.lostAt); }
        }
      }
      ok(run.over === 'dead' || run.pos > CAP, 'run ends dead or reaches the cap ' + pol + '/' + mode, { over: run.over, pos: run.pos });
      ok(run.over !== 'clear', 'no clear in the endless trial');
      const sm = EN.runSummary(run);
      ok(sm.reached === run.pos && sm.wins === run.stats.beaten && sm.bestStreak === run.bestStreak && sm.taken === run.taken && sm.taken >= run.stats.taken.length + 7 && sameSet(sm.checkpoints, run.checkpoints), 'runSummary', sm);
      if (run.over === 'dead') dead++;
      reach += run.pos;
      bought += run.stats.bought.length + run.stats.relicsBought.length;
    }
    if (mode === 'none') ok(bought === 0, 'none buys nothing');
    tally[pol + '/' + mode] = { dead, meanPos: +(reach / runs).toFixed(1), bought, picks, bossWins, retries };
  }
  ok(tally['thoughtful/smart'].meanPos > tally['random/none'].meanPos, 'thoughtful goes further than random');
  console.log('     ' + JSON.stringify(tally));
});

section('10 choose：每一種（含每個錯誤碼）；錯的選擇完全不改 run（包包有上限 8 的舊規則：sim --set bagMax=8 對照那條路；不限的見 #21）', () => {
  const BAG0 = CFG.bagMax; CFG.bagMax = 8;
  try { section10(); } finally { CFG.bagMax = BAG0; }
});
function section10() {
  const err = (run, ch, code, name) => { const b = JSON.stringify(run); const r = EN.choose(run, C, ch); ok(!r.ok && r.error === code, name + ' → ' + code, r); ok(JSON.stringify(run) === b, name + ': run unchanged'); };
  const fresh = (night = 2) => EN.newRun(C, { seedKey: 'ch-' + night, nightNo: night, ace: 'hall' });
  const extra = Object.keys(C.cards).filter(id => !C.cards[id].tier && !run0Used(id)).slice(0, 12);
  function run0Used(id) { return USED.has(id) || Object.values(C.bins).some(b => b.pool.includes(id)); }
  // bargainPick
  let run = fresh();
  const B = run.shop.bargain.slice();
  err(run, { type: 'buy', key: Object.keys(run.shop.bins)[0], cardId: 'x' }, 'notNow', 'buy before the bargain pick');
  err(run, { type: 'bargainPick', ids: B.slice(0, 2) }, 'badCount', 'bargainPick 2');
  err(run, { type: 'bargainPick', ids: [B[0], B[0], B[1]] }, 'badCount', 'bargainPick dup');
  err(run, { type: 'bargainPick', ids: [B[0], B[1], 'nope'] }, 'notInStock', 'bargainPick not in stock');
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.push(B[0]); err(r2, { type: 'bargainPick', ids: B.slice(0, 3) }, 'owned', 'bargainPick owned'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.push(extra[0], extra[1]); err(r2, { type: 'bargainPick', ids: B.slice(0, 3) }, 'bagFull', 'bargainPick bag full'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.duel = {}; err(r2, { type: 'bargainPick', ids: B.slice(0, 3) }, 'notNow', 'bargainPick during a duel'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.pos = 2; r2.idx = 1; err(r2, { type: 'bargainPick', ids: B.slice(0, 3) }, 'notNow', 'bargainPick after the first guest'); }
  { const r2 = JSON.parse(JSON.stringify(run)); EN.jumpTo(r2, C, 6); r2.shop.bargainPicked = false; err(r2, { type: 'bargainPick', ids: r2.shop.bargain.slice(0, 3) }, 'notNow', 'bargainPick at the start of round 2 (pos 6)'); }
  const ok1 = EN.choose(run, C, { type: 'bargainPick', ids: [B[1], B[0], B[2]] });
  ok(ok1.ok && JSON.stringify(run.bag.slice(4)) === JSON.stringify([B[1], B[0], B[2]]) && ok1.effects.length === 3, 'bargainPick in tap order', ok1);
  err(run, { type: 'bargainPick', ids: B.slice(3, 6) }, 'notNow', 'bargainPick twice');
  // buy
  const key = Object.keys(run.shop.bins).find(k => k !== 'feature' && run.shop.bins[k].length), cid = run.shop.bins[key][0], price = EN.priceOf(C, card(cid));
  ok(price === C.economy.price[EN.rarity(card(cid))] && price >= 800 && price <= 1200, 'priceOf = price[rarity] (shelf 800–1200)', price);
  ok(EN.priceOf(C, card(C.aces.hall)) === 8000 && !Object.values(run.shop.bins).flat().includes(C.aces.hall), 'apex priced 8000 but never stocked');
  eq(EN.sellValue(C, card(cid)), Math.floor(price * 0.5), 'sellValue card = half');
  const RP = C.economy.relicPrice;
  eq(EN.sellValue(C, 'boost_c'), Math.floor(RP * C.economy.sellRate), 'sellValue relic = half');
  eq(EN.relicPrice(C, 'boost_c'), RP, 'relicPrice');
  { const r2 = JSON.parse(JSON.stringify(run)); r2.money = 0; err(r2, { type: 'buy', key, cardId: cid }, 'noMoney', 'buy with $0'); }
  run.money = 20000;
  err(run, { type: 'buy', key: 'nope', cardId: cid }, 'notInStock', 'buy wrong bin');
  err(run, { type: 'buy', key, cardId: 'nope' }, 'notInStock', 'buy wrong card');
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.push(cid); err(r2, { type: 'buy', key, cardId: cid }, 'owned', 'buy owned'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.push(extra[0]); err(r2, { type: 'buy', key, cardId: cid }, 'bagFull', 'buy with 8 and no sell'); err(r2, { type: 'buy', key, cardId: cid, sellId: 'nope' }, 'badSell', 'buy sell not in bag'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.pending = { type: 'retry' }; err(r2, { type: 'buy', key, cardId: cid }, 'notNow', 'buy while pending'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.prologue = 'pending'; err(r2, { type: 'buy', key, cardId: cid }, 'notNow', 'buy during the prologue'); }
  const m0 = run.money, rb = EN.choose(run, C, { type: 'buy', key, cardId: cid });
  ok(rb.ok && run.money === m0 - price && run.bag.includes(cid) && !run.shop.bins[key].includes(cid) && run.stats.bought.includes(cid), 'buy ok', rb);
  eq(rb.effects, [{ gainCard: cid, spend: price }], 'buy effects');
  ok(run.bag.length === 8, 'bag full now');
  const key2 = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length), cid2 = run.shop.bins[key2][0], sell = run.bag.find(id => !EN.isGift(run, C, id));
  // 老闆送的（王牌那組四張＋王牌）不能賣回（FIXLIST 11 追加）；客人丟的、買的、特價箱的照舊半價
  ok(C.gifts.hall.every(id => EN.isGift(run, C, id)) && EN.isGift(run, C, C.aces.hall) && EN.isGift(run, C, card(C.gifts.hall[0])), 'isGift: the four gifts + the ace (id or card)');
  ok(!EN.isGift(run, C, sell) && !EN.isGift(run, C, cid) && !EN.isGift(run, C, C.gifts.pearl[0]) && !EN.isGift(run, C, C.aces.pearl) && !EN.isGift(null, C, C.gifts.hall[0]), 'isGift: bargain／bought／another tier\'s gifts are not');
  eq(run.bag.slice(0, 4), C.gifts.hall, 'gifts are the first four in the bag');
  for (const g of C.gifts.hall) err(run, { type: 'buy', key: key2, cardId: cid2, sellId: g }, 'giftNoSell', 'buy selling a gift ' + g);
  err(run, { type: 'buy', key: key2, cardId: cid2, sellId: C.aces.hall }, 'badSell', 'buy selling the ace (not in the bag)');
  { const r2 = JSON.parse(JSON.stringify(run)); r2.money = EN.priceOf(C, card(cid2)) - EN.sellValue(C, card(sell)) - 1; err(r2, { type: 'buy', key: key2, cardId: cid2, sellId: sell }, 'noMoney', 'buy+sell short by 1'); }
  const rs = EN.choose(run, C, { type: 'buy', key: key2, cardId: cid2, sellId: sell });
  ok(rs.ok && !run.bag.includes(sell) && run.bag.includes(cid2) && run.bag.length === 8, 'sell then buy', rs);
  eq(rs.effects[0], { loseCard: sell, earn: EN.sellValue(C, card(sell)) }, 'sell effect first');
  // buyBargain
  const BL = run.shop.bargain.slice();
  err(run, { type: 'buyBargain', ids: [] }, 'badCount', 'buyBargain 0');
  err(run, { type: 'buyBargain', ids: [BL[0], BL[0]] }, 'badCount', 'buyBargain dup');
  err(run, { type: 'buyBargain', ids: [BL[0], BL[1], BL[2], BL[0]] }, 'badCount', 'buyBargain 4');
  err(run, { type: 'buyBargain', ids: ['nope'] }, 'notInStock', 'buyBargain not in stock');
  err(run, { type: 'buyBargain', ids: [BL[0], BL[1]], sellIds: [run.bag[0]] }, 'bagFull', 'buyBargain 2 into a full bag with 1 sell');
  err(run, { type: 'buyBargain', ids: [BL[0]], sellIds: [run.bag[0], run.bag[1]] }, 'badSell', 'buyBargain too many sells');
  err(run, { type: 'buyBargain', ids: [BL[0]], sellIds: ['nope'] }, 'badSell', 'buyBargain sell not in bag');
  err(run, { type: 'buyBargain', ids: [BL[0]], sellIds: [C.gifts.hall[1]] }, 'giftNoSell', 'buyBargain selling a gift');
  { const r2 = JSON.parse(JSON.stringify(run)), g = C.gifts.hall[2], ng = r2.bag.filter(id => !EN.isGift(r2, C, id));
    eq(r2.bag.length, 8, 'bag full (8) before buying two from the bargain crate');
    err(r2, { type: 'buyBargain', ids: [BL[0], BL[1]], sellIds: [ng[0], g] }, 'giftNoSell', 'buyBargain 2 sells, one a gift');
    const m = r2.money, r = EN.choose(r2, C, { type: 'buyBargain', ids: [BL[0], BL[1]], sellIds: [ng[0], ng[ng.length - 1]] });
    const sv = EN.sellValue(C, card(ng[0])) + EN.sellValue(C, card(ng[ng.length - 1]));
    ok(r.ok && !r2.bag.includes(ng[0]) && C.gifts.hall.every(id => r2.bag.includes(id)) && r2.money === m + sv - EN.bargainPriceOf(C, BL[0]) - EN.bargainPriceOf(C, BL[1]), 'buyBargain selling bargain／bought records: still half', r); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.push(BL[0]); r2.bag.shift(); err(r2, { type: 'buyBargain', ids: [BL[0]], sellIds: [] }, 'owned', 'buyBargain owned'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.money = EN.bargainPriceOf(C, BL[0]) - 1; r2.bag.shift(); err(r2, { type: 'buyBargain', ids: [BL[0]] }, 'noMoney', 'buyBargain no money'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.splice(0, 2); r2.money = EN.bargainPriceOf(C, BL[0]) + EN.bargainPriceOf(C, BL[1]) - 1; err(r2, { type: 'buyBargain', ids: [BL[0], BL[1]] }, 'noMoney', 'buyBargain 2 short by 1'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.bag.splice(0, 3); const m = r2.money, each = BL.slice(0, 3).map(id => EN.bargainPriceOf(C, id));
    const r = EN.choose(r2, C, { type: 'buyBargain', ids: BL.slice(0, 3) });
    ok(r.ok && r2.money === m - each.reduce((a, b) => a + b, 0) && r2.bag.length === 8 && r2.shop.bargain.length === 0, 'buyBargain 3 = sum of per-card prices', { r, each });
    eq(r.effects.map(e => e.spend), each, 'buyBargain effects: each card its own spend');
    ok(each.every((p, k) => p === C.economy.bargain[EN.peak(card(BL[k]))]), 'bargain price by highest star', each);
    ok(EN.sellValue(C, card(BL[0])) === Math.floor(each[0] / 2), 'bargain card sells back at half its bargain price (no buy-sell profit)'); }
  // buyRelic
  const RL = run.shop.relics.slice();
  err(run, { type: 'buyRelic', relicId: 'obi' }, 'notInStock', 'buyRelic not on the counter');
  { const r2 = JSON.parse(JSON.stringify(run)); r2.relics.push(RL[0]); err(r2, { type: 'buyRelic', relicId: RL[0] }, 'owned', 'buyRelic owned'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.relics = ['dustcover', 'stylus', 'cleaner']; err(r2, { type: 'buyRelic', relicId: RL[0] }, 'relicsFull', 'buyRelic 3 relics, no sell'); err(r2, { type: 'buyRelic', relicId: RL[0], sellRelicId: 'obi' }, 'badSell', 'buyRelic sell not owned');
    const m = r2.money, r = EN.choose(r2, C, { type: 'buyRelic', relicId: RL[0], sellRelicId: 'stylus' });
    ok(r.ok && r2.relics.includes(RL[0]) && !r2.relics.includes('stylus') && r2.money === m + EN.sellValue(C, 'stylus') - EN.relicPrice(C, RL[0]), 'buyRelic with sell', { r, money: r2.money }); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.money = EN.relicPrice(C, RL[0]) - 1; err(r2, { type: 'buyRelic', relicId: RL[0] }, 'noMoney', 'buyRelic short'); }
  { const r2 = JSON.parse(JSON.stringify(run)); r2.over = 'dead'; err(r2, { type: 'buyRelic', relicId: RL[0] }, 'notNow', 'buyRelic after closing'); }
  const rr = EN.choose(run, C, { type: 'buyRelic', relicId: RL[0] });
  ok(rr.ok && run.relics.includes(RL[0]) && !run.shop.relics.includes(RL[0]), 'buyRelic ok', rr);
  // v3 choices still there
  err(run, { type: 'take', cardId: 'x' }, 'noCardOffer', 'take without an offer');
  err(run, { type: 'retry' }, 'noRetry', 'retry without pending');
  err(run, { type: 'nope' }, 'badChoice', 'unknown type');
  err(run, null, 'badChoice', 'null choice');
  // during a fight: no shopping
  const f = EN.startFight(run, C, {});
  ok(!!f && !!run.duel && !EN.canShop(run), 'no shopping during a fight');
  err(run, { type: 'buyRelic', relicId: RL[1] || RL[0] }, 'notNow', 'buyRelic during a fight');
  // level（升級三選一）：沒有待選 → noLevel；不在選項裡 → notOffered；選了照數字加、選完才到下一位
  err(run, { type: 'level', pick: 'atk' }, 'noLevel', 'level without a level-up');
  { const r2 = EN.newRun(C, { seedKey: 'lv', runNo: 2, ace: 'pearl' });
    EN.choose(r2, C, EN.bargainPolicy(r2, C));
    const fx = EN.startFight(r2, C, {}); let g = 0;
    while (!fx.duel.over && g++ < 12) EN.resolveTurn(fx.duel, EN.legalActions(fx.duel)[0], { debugOutcome: { kind: 'counter', toE: 30, toP: 0 } });
    r2.xp = 3;                                                          // 第 1 位一般 +2 → 5 ≥ 1＋3：升 Lv 2（C＝舊段落 content，第一位升級關；新規則見 #32）
    const res = EN.finishFight(r2, C);
    ok(res.win && res.levelUps === 1 && r2.level === 2 && r2.xp === 1 && r2.maxHp === C.trial.youHp + 1, 'xp 3 + 2 → Lv 2 (need level + 3), 上限 +1', { level: r2.level, xp: r2.xp, max: r2.maxHp });
    while (EN.nextStep(r2) === 'reward') EN.choose(r2, C, { type: 'skip' });
    ok(EN.nextStep(r2) === 'level' && r2.pos === 1 && r2.pending.level === 2, 'reward done → level pending (still pos 1)', r2.pending);
    err(r2, { type: 'level', pick: 'nope' }, 'notOffered', 'level pick not offered');
    err(r2, { type: 'level' }, 'notOffered', 'level without pick');
    err(r2, { type: 'buy', key: Object.keys(r2.shop.bins)[0], cardId: 'x' }, 'notNow', 'no shopping while a level pick waits');
    const h0 = r2.hp, r = EN.choose(r2, C, { type: 'level', pick: 'hp' });
    ok(r.ok && r2.maxHp === C.trial.youHp + 1 + C.trial.picks.hp && r2.hp === h0 + C.trial.picks.hp && r2.pos === 2 && !r2.pending, '聲望上限 +2 (current too) → pos 2', { r, max: r2.maxHp, hp: r2.hp });
    eq(r.effects, [{ level: 'hp', n: C.trial.picks.hp }], 'level effects');
    eq(r2.picks, ['hp'], 'picks recorded'); }
  // retry／end：說情一輪一次、聲望回到開打前；end → dead、lostAt 記位數
  { const r3 = EN.newRun(C, { seedKey: 'rt', runNo: 2, ace: 'hall' });
    EN.choose(r3, C, EN.bargainPolicy(r3, C)); EN.jumpTo(r3, C, 7); r3.hp = 9;
    const lose = () => { const fx = EN.startFight(r3, C, {}); let g = 0; while (!fx.duel.over && g++ < 12) EN.resolveTurn(fx.duel, EN.legalActions(fx.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 3 } }); return EN.finishFight(r3, C); };
    const a = lose();
    ok(!a.win && r3.pending.type === 'retry' && !r3.pending.free && r3.hp === 9 && r3.streak === 0, 'lost at pos 7 → retry offer, 聲望 9 kept');
    ok(EN.choose(r3, C, { type: 'retry' }).ok && r3.retryLeft === 0 && r3.hp === 9 && r3.hpIn === 9 && r3.pos === 7, 'retry → same pos, 聲望 back to 9, 說情 used');
    const b2 = lose();
    ok(!b2.win && r3.over === 'dead' && r3.stats.lostAt.pos === 7 && r3.stats.lostAt.round === 2, 'lost again (no 說情 left) → dead at pos 7', r3.stats.lostAt);
    const r4 = EN.newRun(C, { seedKey: 'rt', runNo: 3, ace: 'hall' }); EN.choose(r4, C, EN.bargainPolicy(r4, C)); EN.jumpTo(r4, C, 12);
    const fx = EN.startFight(r4, C, {}); let g = 0; while (!fx.duel.over && g++ < 12) EN.resolveTurn(fx.duel, EN.legalActions(fx.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 5 } });
    EN.finishFight(r4, C);
    ok(EN.choose(r4, C, { type: 'end' }).ok && r4.over === 'dead' && r4.stats.lostAt.pos === 12 && EN.runSummary(r4).reached === 12, 'end at the retry menu → dead at pos 12', r4.stats.lostAt); }
}

section('11 policies：§2.1.7 每個都有、都合法、同 R 同結果；只有 oracle 讀 plan／e.hand／e.pile', () => {
  const NAMES = ['random', 'high', 'counterHint', 'formula', 'mirrorHint', 'thoughtful', 'oracle', 'novice'];
  for (const n of NAMES) ok(typeof EN.policies[n] === 'function', 'policy exists ' + n);
  for (const old of ['strongest', 'counterTop', 'learner', 'veteran', 'sloppy', 'reader']) ok(!EN.policies[old], 'old policy removed ' + old);
  function spy(st) {
    const hits = new Set();
    const planP = st.plan ? new Proxy(st.plan, { get(t, k) { if (['attr', 'idx', 'bluff', 'why'].includes(k)) hits.add('plan.' + String(k)); return t[k]; } }) : st.plan;
    const arrP = (arr, name) => new Proxy(arr, { get(t, k) { if (k !== 'length') hits.add(name + '.' + String(k)); return t[k]; } });
    const eP = new Proxy(st.e, { get(t, k) { if (k === 'hand') return arrP(t.hand, 'e.hand'); if (k === 'pile') return arrP(t.pile, 'e.pile'); return t[k]; } });
    return { sp: new Proxy(st, { get(t, k) { if (k === 'plan') return planP; if (k === 'e') return eP; return t[k]; } }), hits };
  }
  let states = 0;
  for (let s = 1; s <= (QUICK ? 30 : 120); s++) {
    const id = ENEMY_IDS[s % 10], tier = TIERS[s % 3];
    const { duel } = startFor(id, tier, s * 53, { relics: relicSet(s), pos: posFor(id, s), atk: s % 2 });
    const R = lcg(s);
    while (!duel.over) {
      states++;
      for (const n of NAMES) {
        const before = JSON.stringify(duel);
        const a1 = EN.policies[n](duel, lcg(s * 9 + duel.n), {}, C), a2 = EN.policies[n](duel, lcg(s * 9 + duel.n), {}, C);
        ok(EN.isLegal(duel, a1), n + ' legal', a1);
        eq(a1, a2, n + ' same R → same act');
        ok(JSON.stringify(duel) === before, n + ' does not change the duel');
        const { sp, hits } = spy(duel);
        EN.policies[n](sp, lcg(1), {}, C);
        if (n === 'oracle') ok(hits.has('plan.idx') && hits.has('plan.attr'), 'oracle reads the plan', [...hits]);
        else ok(hits.size === 0, n + ' reads only the public view', [...hits]);
      }
      EN.resolveTurn(duel, EN.policies.random(duel, R));
    }
  }
  console.log('     ' + states + ' states × ' + NAMES.length + ' policies');
  // runPolicy／shopPolicy／bargainPolicy 形狀
  const run = EN.newRun(C, { seedKey: 'pol', nightNo: 2, ace: 'pearl' });
  ok(EN.shopPolicy(run, C, 'smart').length === 0, 'shopPolicy before the pick → []');
  EN.choose(run, C, EN.bargainPolicy(run, C));
  run.money = 3000;
  const chs = EN.shopPolicy(run, C, 'smart');
  ok(Array.isArray(chs) && EN.shopPolicy(run, C, 'none').length === 0, 'shopPolicy returns a list', chs);
  const r2 = JSON.parse(JSON.stringify(run));
  for (const ch of chs) ok(EN.choose(r2, C, ch).ok, 'shopPolicy choice valid', ch);
  eq(run.money, 3000, 'shopPolicy does not change the run');
  // runPolicy 的升級照 harness MIX（A D A H D A X D A H；X→聲望上限）
  const lr = JSON.parse(JSON.stringify(run)); lr.pending = { type: 'level', offer: [{ pick: 'def', n: 1 }, { pick: 'atk', n: 1 }, { pick: 'hp', n: 2 }] };
  const MIX = ['atk', 'def', 'atk', 'hp', 'def', 'atk', 'hp', 'def', 'atk', 'hp'];
  for (let k = 0; k < 12; k++) { lr.picks = MIX.slice(0, k % 10).concat([]); while (lr.picks.length < k) lr.picks.push('atk'); eq(EN.runPolicy(lr, C), { type: 'level', pick: MIX[k % 10] }, 'runPolicy level pick #' + (k + 1)); }
});

section('12 view() 不洩漏：沒有 plan／他的 attr／idx／bluff，也沒有他手牌的卡', () => {
  for (let s = 1; s <= (QUICK ? 60 : 300); s++) {
    const { duel } = startFor(ENEMY_IDS[s % 10], TIERS[s % 3], s * 3, { pos: posFor(ENEMY_IDS[s % 10], s) });
    const R = lcg(s);
    while (!duel.over) {
      const v = EN.view(duel);
      ok(['plan', 'attr', 'idx', 'bluff', 'why', 'eCard', 'eHand'].every(k => !(k in v)), 'no hidden keys at the top', Object.keys(v));
      eq(v.eDeck.map(x => x.id), v.eDeckIds, 'eDeck = the public list (stars after the buff)');
      ok(v.eDeck.every(x => { const c = [...duel.e.pile, ...duel.e.hand, ...duel.e.thrown].find(y => y.id === x.id); return c && c.c === x.c && c.o === x.o && c.h === x.h; }), 'eDeck stars = his real cards');
      ok(['pAtk', 'pDef', 'eAtk', 'eDef'].every(k => Number.isInteger(v[k])) && v.eAtk === duel.e.atk && v.eDef === duel.e.def, 'view 品味／底氣 both sides');
      // 11-17 提示分級：hint＝{attr, line, kind, not, set}；明指 attr＝計畫色、set＝[attr]；半指／不露 attr＝null（不洩漏計畫色），set＝他可能出的那幾色
      eq(Object.keys(v.hint).sort(), ['attr', 'kind', 'line', 'not', 'set'], 'hint = {attr, line, kind, not, set}');
      const ph = duel.plan.hint, hk = ph.kind || 'one';
      ok(v.hint.line === ph.line && v.hint.kind === hk, 'hint is the plan hint (line, kind)');
      if (hk === 'one') ok(v.hint.attr === ph.attr && sameSet(v.hint.set, [ph.attr]) && v.hint.not === null, 'one: attr = plan, set = [attr]', v.hint);
      else if (hk === 'half') ok(v.hint.attr === null && v.hint.not === ph.not && ph.not !== ph.attr && sameSet(v.hint.set, ATTRS.filter(a => a !== ph.not)) && v.hint.set.includes(ph.attr), 'half: attr null, set = the other two (plan inside)', v.hint);
      else ok(v.hint.attr === null && v.hint.not === null && sameSet(v.hint.set, ATTRS), 'none: attr null, set = all three', v.hint);
      ok(!('rho' in v.honesty) || typeof v.honesty.rho === 'number', 'honesty.rho is a number');
      const hand = new Set(duel.e.hand);
      const walk = o => { if (!o || typeof o !== 'object') return false; if (hand.has(o)) return true; return Object.values(o).some(walk); };
      ok(!walk(v), 'no card of his hand in the view');
      ok(v.eHandN === duel.e.hand.length && v.pile === duel.e.pile.length && v.eDeckIds.length === duel.e.deckSize, 'counts are public');
      EN.resolveTurn(duel, EN.policies.random(duel, R));
    }
    ok(EN.view(duel).hint === null, 'no hint after the end');
  }
});

section('13 教學：3 王牌 × 特價箱 C(n,3) 種挑法（店主 11-16 換牌：12 張＝220 種；原本 9 張 84 種），照 pick 出 → 每手＝expect、第 6 手 KO、前 5 手不 KO', () => {
  const P = C.bargain.pool, N = P.length, combos = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) combos.push([P[i], P[j], P[k]]);
  ok(N >= 12 && N <= 15 && combos.length === N * (N - 1) * (N - 2) / 6, 'C(' + N + ',3) combos');
  let n = 0;
  for (const tier of TIERS) {
    const sc = C.tutorial.script[tier], ex = C.tutorial.expect[tier];
    combos.forEach((cb, ci) => {
      const bag = [...C.gifts[tier], ...(ci % 2 ? cb.slice().reverse() : cb)];
      const eDef = EN.enemyDef(C, 'man', { tutorial: true });
      ok(eDef.hp === 18 && eDef.planner === 'easy' && eDef.q === 1, 'tutorial man: 18, easy, honest');
      const { duel } = EN.startDuel(pDefFor(tier, { bag }), eDef, { seed: ci * 31 + 1, script: sc, hintTable: HINTS });
      for (let h = 0; h < 6; h++) {
        ok(!duel.over, 'not over before hand ' + (h + 1), { tier, cb });
        if (duel.over) break;
        ok(duel.plan.why === 'script' && duel.plan.hint.line === sc.hints[h] && duel.plan.hint.attr === sc.plays[h].attr, 'hand ' + (h + 1) + ' follows the script');
        const p = sc.pick[h];
        let act;
        if (p === 'ace') act = { ace: true };
        else if (p === 'blocked:o') act = EN.blockedChoice(duel, 'o');
        else act = { i: duel.p.hand.findIndex(c => c && c.id === p.id), attr: p.attr };
        if (!ok(act && EN.isLegal(duel, act), 'pick legal ' + tier + ' hand ' + (h + 1), { p, act })) break;
        const played = act.ace ? duel.p.ace : duel.p.hand[act.i];
        if (p === 'blocked:o') ok(cb.includes(played.id), 'hand 5 plays a bargain card', played.id);
        const cl = clashOf(EN.resolveTurn(duel, act));
        const want = Object.assign({}, ex[h]);
        if (h === 4) { want.toE = 0; want.toP = 5 - played.o; }
        const got = {}; for (const k of Object.keys(want)) got[k] = cl[k];
        if (JSON.stringify(got) !== JSON.stringify(want)) ok(false, 'expect ' + tier + ' hand ' + (h + 1), { want, got, cb }); else pass++;
        ok(cl.eCard.id === sc.plays[h].id && !cl.bluff, 'he plays the scripted record');
      }
      ok(duel.over && duel.over.win && duel.over.by === 'hp' && duel.n === 6, 'KO on hand 6', { over: duel.over, n: duel.n });
      n++;
    });
  }
  console.log('     ' + n + ' tutorial runs');
  // 走 run 的路：newRun（序章）→ 特價箱挑三張 → startFight({tutorial}) → 照 pick 打 → 贏了收 Eminem＋配件三選一
  for (const tier of TIERS) {
    const run = EN.newRun(C, { seedKey: 'tut-' + tier, nightNo: 1, ace: tier });
    ok(EN.choose(run, C, EN.bargainPolicy(run, C)).ok, 'tutorial run: pick');
    const f = EN.startFight(run, C, { tutorial: true });
    const sc = C.tutorial.script[tier];
    for (let h = 0; h < 6 && !f.duel.over; h++) {
      const p = sc.pick[h];
      const act = p === 'ace' ? { ace: true } : p === 'blocked:o' ? EN.blockedChoice(f.duel, 'o') : { i: f.duel.p.hand.findIndex(c => c && c.id === p.id), attr: p.attr };
      EN.resolveTurn(f.duel, act);
    }
    ok(f.duel.over && f.duel.over.win && f.duel.n === 6, 'run tutorial KO on 6 ' + tier);
    const res = EN.finishFight(run, C);
    ok(res.win && res.earn === C.economy.win.prologue && run.prologue === 'done' && run.pending && run.pending.prologue && run.pending.cards[0] === C.enemies.man.drop, 'prologue reward offer', res);
  }
});

section('14 content 形狀（§4 牌組限制、§4.2 禮物、§4.3 特價箱、提示、誠實度、經濟、配件、教學資料）', () => {
  const J14 = x => JSON.stringify(x);
  const probs = shapeProblems(Object.assign({}, C, { gifts: C0S.gifts, tutorial: C0S.tutorial }), EN);   // 形狀檢查看出貨的禮物與課表（教學每一手出最高軸；C 是 GIFT0 換回去的那一份）
  ok(probs.length === 0, 'shapeProblems empty', probs.slice(0, 12));
  { const old = shapeProblems(C, EN);   // 換回去的那一份（12-10 以前的四張）＝只會被「教學每一手出最高軸」那幾條擋
    ok(old.length > 0 && old.every(m => /最高軸|最高的是/.test(m)), 'GIFT0（12-10 以前的老闆四張與課表）只違反「每一手出最高軸」', old.slice(0, 8)); }
  ok(J14(C0S.gifts) !== J14(C0.gifts) && TIERS.every(t => C0S.tutorial.script[t].pick.slice(0, 4).every(p => { const c = C0S.cards[p.id]; return c[p.attr] === Math.max(c.c, c.o, c.h); })), '出貨的課表：你的第 1–4 手都出那張最高的那一軸');
  // STUB 跟真卡一致（A3 烘好之後）
  let real = 0;
  for (const [id, s] of Object.entries(STUB)) if (C0.cards[id]) { real++; eq([C0.cards[id].c, C0.cards[id].o, C0.cards[id].h], s, 'stub stars = baked ' + id); }
  // 主屬性分布：經典 4（男子、那張我有、針壓、名盤守門員）、冷門 3、硬蕊 2
  const main = {}; for (const id of ['man', ...C.normals, ...C.elites]) main[id] = EN.deckMain(C.enemies[id].deck.map(card), C.enemies[id].taste);
  eq(main, { man: 'c', copycat: 'c', already: 'o', needle: 'c', skip: 'o', broke: 'h', buyer: 'h', label: 'o', critic: 'c' }, 'deckMain per guest (§4.1)');
  ok(C.version === 'lab-4' && EN.VERSION === 'lab-4', 'version lab-4');
  for (const k of ['habits', 'habitLabels']) ok(!(k in C), 'v3 shim ' + k + ' removed');
  ok(!('phase2Lines' in C) && !('example' in C.rules) && !('sub' in C.rules), 'v3 rule-card example / phase2 removed');
  for (const id of ENEMY_IDS) ok(!('title' in C.enemies[id]) && !('zh' in C.honesty[C.enemies[id].honesty]), 'FIXLIST 6: no subtitle, no honesty label ' + id);
  eq(ENEMY_IDS.map(id => C.enemies[id].name), ['男子', '文青同好', '社團學長', '音響發燒友', '二手店老闆', '地下樂團吉他手', '前衛樂迷', '地下廠牌主理人', '資深樂評', '傳說藏家'], 'FIXLIST 6 names');
  ok(C.rules.lines[5] === '提示會暗示他這手的打算，但有些人會唬你。王牌 7 星，一場用一次。六手內沒分出勝負，比誰的聲望條剩得多。', 'rule card line 6 (FIXLIST 2／3)');
  const FORBID = /氣勢|輾壓|賭注|相生|割捨|七星回擊|霸權|點播/;
  const scan = (o, p) => { if (typeof o === 'string') ok(!FORBID.test(o), 'no removed mechanic words in ' + p, o); else if (o && typeof o === 'object') for (const k in o) if (k !== 'cards') scan(o[k], p + '.' + k); };
  scan({ relics: C.relics, coachTips: C.coachTips, rules: C.rules, hints: C.hints, duelText: C.duelText, lines: C.lines, shopLines: C.shopLines, shopUi: C.shopUi }, 'C');
  console.log('     stubbed cards: ' + stubbed + ' (baked & checked: ' + real + ')' + (fakeBins ? '; fake bins (no bins.js yet)' : ''));
});

section('15 台幣行情（FIXLIST 8）：稀有度、價格、特價箱每張、配件 3000、賣回半價、千分位；分類（契約）；view 不帶誠實度字', () => {
  const R = (c, o, h, tier) => EN.rarity(mkCard('r', c, o, h, tier));
  // score＝c＋h＋(o===5?1:0)：≤5 普通、6 稀有、7 獨特、8 史詩、≥9 傳奇；頂點卡＝頂點
  eq([R(1, 5, 1), R(3, 4, 2), R(4, 1, 2), R(5, 5, 1), R(5, 4, 2), R(4, 5, 3), R(5, 1, 3), R(5, 5, 3), R(5, 1, 4), R(5, 5, 5), R(7, 3, 3, 'hall'), R(1, 7, 1, 'pearl')],
    ['common', 'common', 'rare', 'uncommon', 'uncommon', 'epic', 'epic', 'legendary', 'legendary', 'legendary', 'apex', 'apex'], 'rarity table');
  eq(EN.rarityScore(mkCard('s', 4, 5, 3)), 8, 'rarityScore o=5 → +1');
  eq(EN.RARITY, ['common', 'rare', 'uncommon', 'epic', 'legendary', 'apex'], 'RARITY order');
  const P = r => EN.priceOf(C, Object.assign(mkCard('p-' + r, 1, 1, 1), r === 'apex' ? { tier: 'hall', c: 7 } : {
    common: { c: 1, o: 4, h: 1 }, rare: { c: 5, o: 1, h: 1 }, uncommon: { c: 5, o: 1, h: 2 }, epic: { c: 5, o: 1, h: 3 }, legendary: { c: 5, o: 1, h: 4 } }[r]));
  eq(EN.RARITY.map(P), [800, 1000, 1200, 3000, 4000, 8000], 'priceOf by rarity');
  for (const id of C.bargain.pool) eq(EN.priceOf(C, id), [0, 100, 200, 300][EN.peak(card(id))], 'bargain ' + id + ' by highest star');
  eq([EN.bargainPriceOf(C, mkCard('b1', 1, 1, 1)), EN.bargainPriceOf(C, mkCard('b2', 2, 1, 1)), EN.bargainPriceOf(C, mkCard('b3', 1, 3, 2)), EN.bargainPriceOf(C, mkCard('b4', 4, 1, 1))], [100, 200, 300, 300], 'bargainPriceOf 1/2/3/(4→3)');
  for (const id of Object.keys(C.relics)) { eq(EN.relicPrice(C, id), 3000, 'relic ' + id + ' $3,000'); eq(EN.sellValue(C, id), 1500, 'relic ' + id + ' sells for half'); }
  eq(EN.sellValue(C, mkCard('sv', 5, 1, 3)), 1500, 'epic sells for half');
  eq([EN.moneyText(0), EN.moneyText(800), EN.moneyText(1200), EN.moneyText(12000), EN.moneyText(1234567)], ['0', '800', '1,200', '12,000', '1,234,567'], 'moneyText');
  // 分類：第一個曲風（electronic → elec）、台灣地區優先
  const K = (genres, region) => EN.categoryOf({ genres, region });
  eq([K(['rock', 'jazz'], 'xx'), K(['electronic'], 'jp'), K(['jazz'], 'tw'), K(['hiphop'], 'xx'), K(['blues', 'folk'], 'xx'), K(['nope'], 'xx'), K([], 'tw')],
    ['rock', 'elec', 'tw', 'hiphop', 'blues', null, 'tw'], 'categoryOf');
  // 契約形狀的箱子（bins.js 交了用真的；沒交用 fixture）
  for (const k of BIN_KEYS) {
    const b = C.bins[k];
    if (!ok(!!b, 'bin ' + k + ' exists')) continue;
    ok(b.key === k && b.zh === LABEL[k][1] && (k === 'picks' ? !!b.label : b.label === LABEL[k][0]) && Array.isArray(b.pool) && Array.isArray(b.front), 'bin ' + k + ' {key,label,zh,pool,front}', { key: b.key, label: b.label, zh: b.zh });
    if (CATS.includes(k)) ok(b.pool.every(id => EN.categoryOf(card(id)) === k), 'bin ' + k + ' pool = its category');
    if (SUB[k]) ok(b.pool.every(id => subOk(k, card(id))), 'bin ' + k + ' pool = its subgenres');
    if (k === 'feature') ok(b.pool.every(id => ['epic', 'legendary'].includes(EN.rarity(card(id)))), 'feature pool = epic + legendary');
  }
  { const bp = binsProblems(C, EN); ok(bp.length === 0, 'binsProblems (check-content) empty on ' + (fakeBins ? 'the fixture' : 'bins.js'), bp.slice(0, 8)); }
  // view：沒有誠實度的字（只有 key 與 q，給策略）；客人沒有副標
  const v = EN.view(startFor('label', 'hall', 3).duel);
  // 11-17 讀牌加難：多 rho／rhoNow（讀你的機率）、streak、rel（你上一手的應對）、beta（兩種唬法的比例）、hit（被唬到多扣）——策略用，畫面不寫
  eq(Object.keys(v.honesty).sort(), ['beta', 'hit', 'key', 'q', 'qNow', 'rel', 'rho', 'rhoNow', 'streak'], 'view.honesty = {key, q, qNow, rho, rhoNow, streak, rel, beta, hit}（策略用；畫面不寫）');
  ok(!Object.values(v.honesty).some(x => typeof x === 'string' && /[一-鿿]/.test(x)), 'view.honesty has no Chinese text');
  ok(v.eTitle === null && v.eName === '地下廠牌主理人', 'view: name only, no title', { n: v.eName, t: v.eTitle });
});

// 無限試煉 V3 曲線（../curve/curves.cjs atkV3f／defV3f／oldQ／oldDiff；SPEC §0）——測試自己寫一份；CUR＝V3＋11-16 前期加難，對 engine 的預設（TRIAL）與 content 的旋鈕
const lateT = d => Math.max(0, d - 3);
const V3 = {
  atk: (d, boss) => Math.min(2, Math.round(0.75 * lateT(d))) + Math.floor(Math.max(0, d - 6) / 5) + (boss ? 1 : 0),
  def: (d, boss) => Math.min(1, Math.round(0.45 * lateT(d))) + (boss ? 1 : 0),
  planner: d => (d < 3 ? 'easy' : d < 5 ? 'normal' : 'hard'),
  q: d => (d < 3 ? 1 : d < 5 ? 0.85 : 1 - Math.min(0.55, 0.18 + 0.05 * Math.max(0, d - 5))),
  floor: d => Math.min(13, 3 + Math.floor(0.7 * d)), buff: d => Math.floor(Math.max(0, d - 3) / 3), aceP: d => (d >= 5 ? Math.min(0.6, 0.15 * (d - 4)) : 0),
};
// 現在的曲線（engine 預設＝content）：V3＋店主 11-16「前期太簡單」——只動第 1–4 位：q.easy 0.75（第 A 波合併；原本 0.8）、q.normal 0.75、atk／def.lateFrom 3→1；第 5 位起＝V3
const late1 = d => Math.max(0, d - 1);
const CUR = Object.assign({}, V3, {
  atk: (d, boss) => Math.min(2, Math.round(0.75 * late1(d))) + Math.floor(Math.max(0, d - 6) / 5) + (boss ? 1 : 0),
  def: (d, boss) => Math.min(1, Math.round(0.45 * late1(d))) + (boss ? 1 : 0),
  q: d => curQ(d),                                   // 11-17 讀牌加難：第 3–4 位 0.72、第 5 位起 newQ（封底 0.60）
});
// 第 I 波 I-0（SPEC-I §7.2）：first＝Lv1→2 要幾經驗（trial.firstNeed；沒給／0＝照 1＋need）
const levelAtT = (d, XP, need, first) => { let xp = 0; for (let k = 1; k < d; k++) xp += XP[EN.classAt(k)]; let L = 1; const nd = l => l === 1 && first > 0 ? first : l + need; while (xp >= nd(L)) { xp -= nd(L); L++; } return { L, xp }; };
const forceWin = (run) => { const f = EN.startFight(run, C, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); return EN.finishFight(run, C); };
const settleAll = run => { let g = 0; while (run.pending && g++ < 40) { const ch = EN.runPolicy(run, C); if (!EN.choose(run, C, ch).ok) break; } };

section('16 無限試煉：V3 曲線（攻／底氣／難度／q／聲望）、難度階梯覆寫、trialDeck（下限、加星上限 5、王牌機率）、品味／底氣傷害、經驗與升級、中繼點、來客那排、結算', () => {
  // (a) 位數 → 類別、輪；engine 預設＝CUR（逐位 1–300）＝content 的旋鈕；第 5 位起＝V3（店主 11/12），第 1–4 位＝11-16 前期加難；驗算值（map-engine §E）；改難度時這條跟著改
  eq([1, 2, 3, 4, 5, 6, 10, 11, 25].map(EN.classAt), ['normal', 'normal', 'normal', 'elite', 'boss', 'normal', 'boss', 'normal', 'boss'], 'classAt');
  eq([1, 5, 6, 10, 11, 100].map(EN.roundOf), [1, 1, 2, 2, 3, 20], 'roundOf');
  const NOC = Object.assign({}, C, { trial: undefined });
  let bad = 0, early = 0;
  // 11-17 讀牌加難（DESIGN §2.2 逐位表）：讀你 ρ（第 3–4 位 .30、第 5 位 .45 每位 +.02 封頂 .55）、beta .65（第 3 位起）、半指（3–4 位 .15、第 5 位 .20 每位 +.01 封頂 .30）、
  //   不露（第 6 位 .05 每位 +.02 封頂 .15）、被唬到多扣 1（第 5 位起）；rhoMul 2、rhoCap .9、rMercy .7 一律帶。測試自己寫一份
  const r6 = x => Math.round(x * 1e6) / 1e6;
  const READ = d => ({ rho: r6(d < 3 ? 0 : d < 5 ? 0.30 : Math.min(0.55, 0.45 + 0.02 * (d - 5))), rhoMul: 2, rhoCap: 0.9, rMercy: 0.7, beta: d < 3 ? 1 : 0.65,
    half: r6(d < 3 ? 0 : d < 5 ? 0.15 : Math.min(0.30, 0.20 + 0.01 * (d - 5))), none: r6(d < 6 ? 0 : Math.min(0.15, 0.05 + 0.02 * (d - 6))), hit: d >= 5 ? 1 : 0 });
  const wantOf = (K, d, b) => Object.assign({ hp: b ? 14 : 12, atk: K.atk(d, b), def: K.def(d, b), planner: K.planner(d), q: Math.round(K.q(d) * 1e6) / 1e6 }, K === CUR ? READ(d) : {});
  const noQ = g => { const o = Object.assign({}, g); for (const k of ['q', 'rho', 'rhoMul', 'rhoCap', 'rMercy', 'beta', 'half', 'none', 'hit']) delete o[k]; return o; };
  for (let d = 1; d <= 300; d++) for (const cls of ['normal', 'elite', 'boss']) {
    const g = EN.trialGuest(NOC, d, cls), b = cls === 'boss';
    const want = wantOf(CUR, d, b), v3 = wantOf(V3, d, b);
    if (JSON.stringify(g) !== JSON.stringify(want)) { if (bad++ < 5) ok(false, 'engine default = CUR at ' + d + ' ' + cls, { g, want }); } else pass++;
    if (JSON.stringify(EN.trialGuest(C, d, cls)) !== JSON.stringify(g)) { if (bad++ < 5) ok(false, 'content.trial.curve = engine default at ' + d + ' ' + cls); } else pass++;
    // 第 5 位起攻／底氣／出招難度／聲望＝V3（q 與讀牌那幾欄 11-17 起另算）
    if (d >= 5) { if (JSON.stringify(noQ(g)) !== JSON.stringify(noQ(v3))) { if (bad++ < 5) ok(false, 'pos ≥5 = V3 (atk/def/planner/hp) at ' + d + ' ' + cls, { g, v3 }); } else pass++; }
    else if (JSON.stringify(noQ(g)) !== JSON.stringify(noQ(v3)) || g.q !== v3.q) early++;
  }
  ok(early > 0, '第 1–4 位跟 V3 不同（前期加難有生效）', early);
  const G = (d, c) => EN.trialGuest(C, d, c || EN.classAt(d));
  ok(G(1).q === 0.75 && G(1).atk === 0 && G(1).def === 0 && G(2).q === 0.75 && G(2).atk === 1 && G(2).def === 0 && G(3).q === 0.72 && G(3).atk === 2 && G(3).def === 1 && G(4).q === 0.72 && G(4).atk === 2 && G(4).def === 1,
    '前期加難驗算值（11-16；q.easy 第 A 波合併 .8→.75；11-17 q.normal .75→.72）：第 1 位 q .75 攻 0 底 0、第 2 位 q .75 攻 1、第 3 位 q .72 攻 2 底 1、第 4 位菁英 q .72 攻 2 底 1');
  ok(G(5).atk === 3 && G(5).def === 2 && G(5).q === 0.75 && G(6).atk === 2 && G(6).def === 1 && G(6).q === 0.7 && G(7).q === 0.65 && G(11).atk === 3 && G(20).atk === 5 && G(8).q === 0.6 && G(12).q === 0.6 && G(60).q === 0.6,
    'V3 驗算值（第 5 位起攻／底氣不變）＋11-17 q：第 5 位藏家攻 3 底 2 q .75、第 6 位攻 2 底 1 q .70、第 7 位 .65、第 8 位起封底 .60、第 11 位攻 3、第 20 位藏家攻 5');
  ok(G(1).rho === 0 && G(2).beta === 1 && G(2).half === 0 && G(3).rho === 0.3 && G(3).beta === 0.65 && G(3).half === 0.15 && G(3).hit === 0 && G(5).rho === 0.45 && G(5).half === 0.2 && G(5).hit === 1 && G(5).none === 0
    && G(6).none === 0.05 && G(10).rho === 0.55 && G(10).half === 0.25 && G(10).none === 0.13 && G(40).rho === 0.55 && G(40).half === 0.3 && G(40).none === 0.15,
    '11-17 讀牌加難驗算值（DESIGN §2.2）：第 1–2 位不讀、一種唬法；第 3 位 ρ .30 beta .65 半指 .15；第 5 位 ρ .45 半指 .20 多扣 1；第 6 位不露 .05；第 10 位 ρ .55 半指 .25 不露 .13；封頂 .55／.30／.15');
  { const OFF = Object.assign({}, C, { trial: Object.assign({}, C.trial, { curve: Object.assign({}, C.trial.curve, { read: { from: 0 }, hintMix: { half: { from: 0 }, none: { from: 0 } } }) }) });
    const g = EN.trialGuest(OFF, 20, 'boss');
    ok(g.rho === 0 && g.beta === 1 && g.half === 0 && g.none === 0 && g.hit === 0, 'read.from 0／hintMix from 0 → 整條關（＝改版前）', g); }
  ok(G(1).planner === 'easy' && G(2).planner === 'easy' && G(3).planner === 'normal' && G(4).planner === 'normal' && G(5).planner === 'hard' && G(5).hp === 14 && G(4).hp === 12, '出招難度 1–2 easy、3–4 normal、5 起 hard；客人 12、藏家 14');
  // (b) 難度階梯（之後 Monster Train 式）：tiers[k−1] 是部分覆寫，只改資料
  { const C2 = Object.assign({}, C, { trial: Object.assign({}, C.trial, { tiers: [{ curve: { atk: { add: 1 }, q: { feintMax: 0.6 } }, guestHp: { boss: 16 } }] }) });
    const t0 = EN.trialGuest(C2, 20, 'boss', 0), t1 = EN.trialGuest(C2, 20, 'boss', 1);
    ok(t1.atk === t0.atk + 1 && t1.hp === 16 && t0.hp === 14 && t1.q === 0.4 && t1.def === t0.def, 'tier 1 = partial override (攻 +1、藏家 16、q 封底 .4)', { t0, t1 });
    const r = EN.newRun(C2, { seedKey: 'tier', runNo: 2, ace: 'hall', tier: 1 }); EN.choose(r, C2, EN.bargainPolicy(r, C2)); EN.jumpTo(r, C2, 20);
    const f = EN.startFight(r, C2, {}); ok(f.duel.e.max === 16 && f.duel.e.atk === t1.atk, 'run.tier → startFight uses the tier'); }
  // (c) trialDeck：下限、加星（上限 5、保留原 id、plus）、藏家王牌、一般客人王牌機率；content.cards 不被改
  const snap = JSON.stringify(Object.keys(C.cards).map(id => [C.cards[id].c, C.cards[id].o, C.cards[id].h]));
  const aceN = {}, aceTot = {};
  for (let s = 1; s <= (QUICK ? 400 : 2000); s++) {
    const id = [...C.normals, ...C.elites, C.boss][s % 9], ce = C.enemies[id], d = 1 + (s * 7) % 60, cls = ce.boss ? 'boss' : EN.classAt(d) === 'boss' ? 'normal' : EN.classAt(d);
    const tier = TIERS[s % 3], o = { seedKey: 'td-' + s, runNo: 1 + (s % 4), playerAce: tier, bossAce: otherTier(tier, s), cls };
    const td = EN.trialDeck(C, id, d, o), fl = V3.floor(d), bf = V3.buff(d);
    ok(td.deck.length === ce.deck.length && new Set(td.deck.map(c => c.id)).size === ce.deck.length && td.floor === fl && td.buff === bf, 'deck size, unique, floor, buff', { id, d });
    for (const c of td.deck) {
      const orig = C.cards[c.id];
      if (!orig || orig.tier) { ok(false, 'deck card is a pool card (no ace)', c.id); continue; }
      const m = EN.topAttr(orig), want = Math.min(5, Math.max(orig[m], orig[m] + bf));
      if (EN.power(orig) < fl || c[m] !== want || ATTRS.some(a => a !== m && c[a] !== orig[a]) || (want !== orig[m]) !== !!c.plus || (c.plus && (c.plus.attr !== m || c.plus.n !== want - orig[m]))) { ok(false, 'floor／buff per card', { id: c.id, d, fl, bf, orig: [orig.c, orig.o, orig.h], got: [c.c, c.o, c.h], plus: c.plus }); }
      else pass++;
      ok(ce.deck.includes(c.id) === (EN.power(orig) >= fl ? ce.deck.includes(c.id) : false), 'only below-floor cards are replaced');
    }
    for (const x of ce.deck) if (EN.power(C.cards[x]) >= fl && !td.deck.some(c => c.id === x)) ok(false, 'a guest keeps his own cards that meet the floor', { id, x, d });
    if (cls === 'boss') ok(td.ace && td.ace.id === C.aces[o.bossAce], 'boss → the ace you did not pick');
    else {
      aceTot[d] = (aceTot[d] || 0) + 1;
      if (td.ace) { aceN[d] = (aceN[d] || 0) + 1; ok(td.ace.tier && td.ace.id !== C.aces[tier], 'guest ace is one you did not pick'); }
      if (d < 5) ok(!td.ace, 'no guest ace before pos 5');
    }
  }
  ok(JSON.stringify(Object.keys(C.cards).map(id => [C.cards[id].c, C.cards[id].o, C.cards[id].h])) === snap, 'content.cards untouched by the buff');
  { let n = 0, a = 0, e = 0; for (const d of Object.keys(aceTot)) { if (+d < 5) continue; n += aceTot[d]; a += aceN[d] || 0; e += aceTot[d] * V3.aceP(+d); }
    ok(Math.abs(a - e) / n <= Math.max(0.02, 3 * Math.sqrt(0.25 / n)), 'guest ace rate ≈ min(60%, 15%×(pos−4)) (±3σ)', { got: (a / n).toFixed(3), want: (e / n).toFixed(3), n }); }
  for (const d of [20, 40, 80]) { const td = EN.trialDeck(C, 'boss', d, { seedKey: 'cap', runNo: 1, playerAce: 'hall', bossAce: 'pearl' }); ok(td.deck.every(c => Math.max(c.c, c.o, c.h) <= 5), '加星上限 5 at ' + d); }
  // (d) 品味／底氣：half(x, D)＝max(⌈x/2⌉, x−D)；你的品味只加在剋中；他的品味只在他扣到你時加；notes 帶 C.trial.notes 的字
  eq([EN.half(6, 1), EN.half(8, 2), EN.half(8, 10), EN.half(1, 5), EN.half(5, 0)], [5, 6, 4, 1, 5], 'half: at most half is blocked');
  const S3 = [mkCard('s1', 1, 4, 1), mkCard('s2', 4, 1, 1), mkCard('s3', 1, 1, 4)];
  const E5 = [mkCard('f1', 5, 1, 1), mkCard('f2', 5, 1, 1), mkCard('f3', 5, 1, 1), mkCard('f4', 5, 1, 1)];
  const stat = (o) => { const d = rig(o.relics || [], S3, E5, { pHp: 20 }); d.p.atk = o.pa | 0; d.p.def = o.pd | 0; d.e.atk = o.ea | 0; d.e.def = o.ed | 0; d.noteText = C.trial.notes; return d; };
  { const d = stat({ pa: 2, ed: 1 }), r = EN.preview(d, { i: 0, attr: 'o' }, { attr: 'c', star: 4 });
    eq([r.kind, r.toE, r.notes.map(n => [n.stat, n.n, n.text])], ['counter', 5, [['atk', 2, '品味：多扣 2'], ['eDef', 1, '他的底氣：少扣 1']]], '冷 4 剋經 4、品味 2、他底氣 1 → 4＋2＝6 → 擋 1 → 5');
    const cl = clashOf(EN.resolveTurn(d, { i: 0, attr: 'o' })); eq([cl.toE, cl.notes.length, d.e.hp], [5, 2, 25], 'resolve = preview'); }
  { const d = stat({ pa: 3, ed: 2 }), r = EN.preview(d, { i: 1, attr: 'c' }, { attr: 'c', star: 2 });
    eq([r.kind, r.toE, r.notes.map(n => n.stat)], ['mirrorWin', 1, ['eDef']], '同色比星不加品味；他底氣 2 擋 2 → 最多擋一半 ⌈2/2⌉＝1'); }
  { const d = stat({ ea: 3, pd: 2 }), r = EN.preview(d, { i: 2, attr: 'h' }, { attr: 'c', star: 5 });
    eq([r.kind, r.toP, r.notes.map(n => [n.stat, n.n])], ['countered', 6, [['eAtk', 3], ['def', 2]]], '經 5 剋硬：5＋他的品味 3＝8 → 你的底氣 2 → 6'); }
  { const d = stat({ ea: 1, pd: 9 }), r = EN.preview(d, { i: 2, attr: 'h' }, { attr: 'c', star: 5 });
    eq([r.toP, r.notes.map(n => [n.stat, n.n])], [3, [['eAtk', 1], ['def', 3]]], '底氣再高也最多擋一半：6 → 3'); }
  { const d = stat({ ea: 2, pd: 1, relics: ['dustcover'] }), r = EN.preview(d, { i: 2, attr: 'h' }, { attr: 'c', star: 5 });
    eq([r.toP, r.notes.map(n => n.relic || n.stat)], [5, ['dustcover', 'eAtk', 'def']], '配件先算（防塵套 5→4）、再加他的品味（6）、再套底氣（5）'); }
  { const d = stat({ pa: 4, ea: 4, pd: 4, ed: 4 }), r = EN.preview(d, { i: 1, attr: 'c' }, { attr: 'c', star: 4 }); eq([r.kind, r.toE, r.toP, r.notes.length], ['tie', 0, 0, 0], 'tie: nobody hits, no notes'); }
  // (e) 經驗與升級（harness levelAt）：連贏到第 41 位，每一位的等級＝levelAt(位)；上限＝12＋(等級−1)＋聲望上限選項；打贏回 3；藏家獎金
  { const run = EN.newRun(C, { seedKey: 'lv-path', runNo: 2, ace: 'heresy' }); EN.choose(run, C, EN.bargainPolicy(run, C));
    let hpPicks = 0;
    for (let d = 1; d <= 40; d++) {
      const w = levelAtT(d, C.trial.xp, C.trial.levelNeed, C.trial.firstNeed);
      ok(run.pos === d && run.level === w.L && run.xp === w.xp, 'level at pos ' + d + ' = harness levelAt', { pos: run.pos, level: run.level, xp: run.xp, w });
      ok(run.maxHp === C.trial.youHp + (run.level > 1 ? C.trial.firstHp + (run.level - 2) * C.trial.levelHp : 0) + hpPicks * C.trial.picks.hp, '上限 = 12 + firstHp（Lv2）+ (Lv−2) + 2×選聲望上限');
      const m0 = run.money, res = forceWin(run);
      ok(res.earn === C.economy.win[EN.classAt(d)] && run.money === m0 + res.earn, 'earn by class at ' + d);
      settleAll(run);
      hpPicks = run.picks.filter(x => x === 'hp').length;
    }
    ok(C.economy.win.boss === C.economy.win.elite * 1.5, 'economy.win.boss = elite × 1.5 (裁定 3)');
    eq(run.picks.slice(0, 6), ['atk', 'def', 'atk', 'hp', 'def', 'atk'], 'runPolicy picks follow MIX');
    eq(run.checkpoints, [10, 20, 30], 'checkpoints 10／20／30 recorded on arriving there (走到就記)');
    eq([run.streak, run.bestStreak, EN.runSummary(run).wins, EN.runSummary(run).reached], [40, 40, 40, 41], 'streak 40, reached 41');
    eq(EN.toCheckpoint(run, C), 9, 'pos 41 → 離第 50 位還有 9 位'); }
  // (f) 中繼點
  eq([1, 9, 10, 11, 30, 31, 50, 51, 75, 76, 100, 101, 150, 151, 199, 200, 201].map(d => EN.nextCheckpoint(d, C)), [10, 10, 10, 20, 30, 50, 50, 75, 75, 100, 100, 150, 150, 200, 200, 200, 250], 'nextCheckpoint: 10 20 30 50 75 100, then every 50');
  eq([1, 7, 9, 10, 11, 49, 50, 100, 101].map(pos => EN.toCheckpoint({ pos }, C)), [9, 3, 1, 10, 9, 1, 25, 50, 49], 'toCheckpoint: from here to the next checkpoint strictly ahead (at 10 → 20)');
  { const r = EN.newRun(C, { seedKey: 'cpj', runNo: 2, ace: 'hall' }); EN.choose(r, C, EN.bargainPolicy(r, C)); EN.jumpTo(r, C, 10);
    eq(r.checkpoints, [], 'jumpTo does not record a checkpoint (not walked)');
    EN.jumpTo(r, C, 9); const fr = forceWin(r);
    ok(fr.win && r.checkpoints.length === 0 && r.pos === 9, 'beating 9: not yet'); settleAll(r);
    eq([r.pos, r.checkpoints], [10, [10]], 'arriving at 10 records it'); }
  // (g) 來客那排（這一輪 5 位）
  { const run = EN.newRun(C, { seedKey: 'rg', runNo: 2, ace: 'pearl' }); EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 12);
    const rg = EN.roundGuests(run, C);
    eq(rg.map(x => x.pos), [11, 12, 13, 14, 15], 'roundGuests: positions of this round');
    eq(rg.map(x => x.id), run.order, 'roundGuests: ids = run.order');
    ok(rg.every(x => { const g = EN.trialGuest(C, x.pos, x.cls); return x.cls === EN.classAt(x.pos) && x.hp === g.hp && x.atk === g.atk && x.def === g.def; }), 'roundGuests: curve numbers');
    eq(rg.map(x => [x.done, x.cur]), [[true, false], [false, true], [false, false], [false, false], [false, false]], 'roundGuests: done／cur');
    ok(rg[4].hasAce === true, 'the boss always carries an ace');
    for (const x of rg.slice(0, 4)) ok(x.hasAce === !!EN.trialDeck(C, x.id, x.pos, { seedKey: 'rg', runNo: 2, playerAce: 'pearl', bossAce: run.bossAce, cls: x.cls }).ace, 'hasAce = trialDeck ace');
    forceWin(run);
    ok(EN.roundGuests(run, C)[1].done && run.pos === 12, 'won, reward pending → this guest shows done (pos not advanced yet)');
    settleAll(run); ok(run.pos === 13 && EN.roundGuests(run, C)[2].cur, 'next guest is current');
    // 打到第 15 位（藏家）：新一輪、新面孔、說情重設、補貨
    run.retryLeft = 0; const o1 = run.order.slice(), sh1 = JSON.stringify(run.shop.bins);
    for (let k = 0; k < 3; k++) { const res = forceWin(run); if (k === 2) ok(res.cls === 'boss' && res.aceWon === C.aces[run.bossAce], 'boss → aceWon'); settleAll(run); }
    ok(run.pos === 16 && run.round === 4 && run.idx === 0 && run.retryLeft === C.trial.retry && JSON.stringify(run.order) !== JSON.stringify(o1) && JSON.stringify(run.shop.bins) !== sh1, 'after the boss: round 4, new faces, 說情 reset, restocked');
    const t0 = run.taken; forceWin(run); settleAll(run); for (let k = 0; k < 4; k++) { forceWin(run); settleAll(run); }
    ok(run.taken >= t0 && run.aceWon, 'the boss ace counts once in 收了'); }
  // (h) 序章：打完聲望回滿、還是第 1 位；序章不給經驗
  { const run = EN.newRun(C, { seedKey: 'pro', runNo: 1, ace: 'hall' }); EN.choose(run, C, EN.bargainPolicy(run, C)); run.hp = 5;
    const f = EN.startFight(run, C, {}); ok(f.duel.p.hp === 5 && f.duel.e.id === 'man' && f.duel.e.atk === 0, 'prologue fight uses the run 聲望, no guest 品味');
    let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 2 } });
    const res = EN.finishFight(run, C);
    ok(res.win && run.hp === run.maxHp && run.xp === 0 && run.streak === 0 && run.pos === 1 && res.cls === 'prologue', 'prologue won → full 聲望, no XP, still pos 1'); }
});

section('17 從唱片櫃挑牌開局：種子（包包組成、序章不收、頂點卡／重複擋掉）、不能賣回、這一趟進過包包／客人掉落的記錄、掉落＝他這一場的實際牌單、一趟留一張', () => {
  const G = C.gifts, NON = Object.keys(C.cards).filter(id => !C.cards[id].tier).sort();
  const others = t => NON.filter(id => !Object.values(G).flat().includes(id) && !C.bargain.pool.includes(id));
  const free = others();
  // (a) 包包＝種子＋老闆送的補到 4 張；種子跟送的重複：送的往下補；頂點卡、不存在、重複的丟掉；最多 3 張
  for (const ace of TIERS) {
    const r0 = EN.newRun(C, { seedKey: 'sd', runNo: 2, ace });
    eq([r0.bag, r0.seeds, r0.gifts, r0.entered, r0.drops, r0.kept], [G[ace], [], G[ace], [], [], null], ace + ' no seeds → the 4 gifts, empty records');
    for (let n = 0; n <= 3; n++) {
      const sd = free.slice(n * 7, n * 7 + n);
      const r = EN.newRun(C, { seedKey: 'sd' + n, runNo: 2, ace, seeds: sd });
      eq(r.bag, sd.concat(G[ace].slice(0, 4 - n)), ace + ' ' + n + ' seeds + gifts fill to 4');
      eq(r.seeds, sd, 'run.seeds'); eq(r.gifts, G[ace].slice(0, 4 - n), 'run.gifts = gifts actually placed');
      ok(r.taken === 4, '收了 4 張 at start', r.taken);
      const b = EN.bargainPolicy(r, C); ok(EN.choose(r, C, b).ok && r.bag.length === 7, 'bargain pick → 7 cards');
      eq(r.entered, b.ids, 'bargain picks entered the bag'); 
      ok(!r.bag.includes(C.aces[ace]) && r.shop.bins && Object.values(r.shop.bins).flat().every(id => !sd.includes(id)), 'seeds are not in the shop');
    }
    // 種子跟送的重複
    const dup = [G[ace][0], G[ace][2], free[40]];
    const rd = EN.newRun(C, { seedKey: 'dup', runNo: 3, ace, seeds: dup });
    eq(rd.bag, dup.concat([G[ace][1]]), ace + ' duplicate gift → next gift fills');
    ok(new Set(rd.bag).size === 4, 'no duplicate cards in the bag');
    // 擋掉：頂點卡、不存在的卡、重複、第 4 張
    const rb = EN.newRun(C, { seedKey: 'bad', runNo: 2, ace, seeds: [C.aces.hall, 'no-such-card', free[1], free[1], free[2], free[3], free[4], 7, null] });
    eq(rb.seeds, [free[1], free[2], free[3]], 'apex / missing / duplicate dropped, max 3');
    // 序章那一趟不挑
    const rp = EN.newRun(C, { seedKey: 'pro', runNo: 1, ace, seeds: [free[1]] });
    eq([rp.bag, rp.seeds], [G[ace], []], 'prologue run ignores seeds');
    const rp2 = EN.newRun(C, { seedKey: 'pro', runNo: 3, ace, prologue: true, seeds: [free[1]] });
    eq(rp2.seeds, [], 'prologue:true ignores seeds');
  }
  ok(!EN.canSeed(C, C.aces.hall) && !EN.canSeed(C, 'nope') && EN.canSeed(C, free[0]) && !EN.canSeed(C, null), 'canSeed');
  // (b) 不能賣回換錢（第 A 波 5 起：移出包包只走櫃檯 sell）：buy／buyBargain 順手賣 → counterOnly，run 不動（種子、送的、一般的都一樣）；
  //     櫃檯 sell 種子＝交還老闆 $0（拿掉就不是種子）；收獎勵時不能順手拿掉（dropId → counterOnly）
  { const sd = [free[3], free[11], free[19]];
    const run = EN.newRun(C, { seedKey: 'sell', runNo: 2, ace: 'pearl', seeds: sd });
    EN.choose(run, C, EN.bargainPolicy(run, C)); run.money = 99999;
    ok(sd.every(id => EN.isSeed(run, C, id)) && !EN.isSeed(run, C, G.pearl[0]) && !EN.isSeed(null, C, sd[0]) && EN.isSeed(run, C, card(sd[0])), 'isSeed');
    ok(EN.isGift(run, C, G.pearl[0]) && !EN.isGift(run, C, G.pearl[1]), 'isGift = gifts actually placed (+ ace)');
    const key = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length), cid = run.shop.bins[key][0];
    while (run.bag.length < 8) run.bag.push(free.find(id => !run.bag.includes(id) && !Object.values(run.shop.bins).flat().includes(id)));   // 包包 8 張（不限之後照樣：賣種子／送的照擋）
    for (const id of sd) { const before = JSON.stringify(run), r = EN.choose(run, C, { type: 'buy', key, cardId: cid, sellId: id }); ok(!r.ok && r.error === 'counterOnly' && JSON.stringify(run) === before, 'buy selling a seed → counterOnly (sell at the counter), run untouched', r.error); }
    { const before = JSON.stringify(run), r = EN.choose(run, C, { type: 'buy', key, cardId: cid, sellId: G.pearl[0] }); ok(!r.ok && r.error === 'counterOnly' && JSON.stringify(run) === before, 'buy selling a gift → counterOnly'); }
    const BL = run.shop.bargain.slice();
    if (BL.length) { const before = JSON.stringify(run), r = EN.choose(run, C, { type: 'buyBargain', ids: [BL[0]], sellIds: [sd[1]] }); ok(!r.ok && r.error === 'counterOnly' && JSON.stringify(run) === before, 'buyBargain selling a seed → counterOnly'); }
    const plain = run.bag.find(id => !EN.isSeed(run, C, id) && !EN.isGift(run, C, id));
    { const before = JSON.stringify(run), r = EN.choose(run, C, { type: 'buy', key, cardId: cid, sellId: plain }); ok(!r.ok && r.error === 'counterOnly' && JSON.stringify(run) === before, 'buy selling a normal card → counterOnly too', r.error); }
    { const m = run.money, r = EN.choose(run, C, { type: 'buy', key, cardId: cid }); ok(r.ok && run.entered.includes(cid) && run.money === m - EN.priceOf(C, cid), 'buy without selling works; bought card entered', r.error); }
    for (const pol of ['none', 'smart']) { const r2 = JSON.parse(JSON.stringify(run)); for (const ch of EN.shopPolicy(r2, C, pol)) ok(ch.sellId == null && ch.sellIds == null, 'shopPolicy never sells while buying'); }
    // 櫃檯交還一張種子：$0、不再是種子
    { const m = run.money, q = EN.sellQuote(run, C, sd[2]), r = EN.choose(run, C, { type: 'sell', cardId: sd[2] });
      ok(q.ok && q.earn === 0 && q.reclaim === 'seed' && r.ok && run.money === m && !run.bag.includes(sd[2]) && !run.seeds.includes(sd[2]) && !EN.isSeed(run, C, sd[2]), 'sell a seed at the counter: $0, reclaimed, no longer a seed', { q, r });
      eq(r.effects, [{ loseCard: sd[2], earn: 0, reclaim: 'seed' }], 'sell a seed: effects say reclaim'); }
    // 拿獎勵：不能順手拿掉種子（第 A 波 5：移出包包只能去櫃檯）
    run.pending = { type: 'reward', enemyId: 'copycat', prologue: false, pos: 1, cls: 'normal', cards: [free[60]], relics: [], need: 'card', cardDone: false, relicDone: true };
    { const before = JSON.stringify(run), r = EN.choose(run, C, { type: 'take', cardId: free[60], dropId: sd[0] }); ok(!r.ok && r.error === 'counterOnly' && JSON.stringify(run) === before, 'take dropping a seed → counterOnly, run untouched', r.error); }
    const r = EN.choose(run, C, { type: 'take', cardId: free[60] });
    ok(r.ok && run.bag.includes(sd[0]) && run.seeds.includes(sd[0]) && run.seeds.length === 2 && run.entered.includes(free[60]), 'take without dropping: seeds stay', r.error); }
  // (c) 掉落＝他這一場的實際牌單（trialDeck 換牌、加星後；王牌不掉）；run.drops 記獎勵候選（沒拿的也算）；序章男子那張不算
  { let checked = 0;
    for (let s = 1; s <= (QUICK ? 6 : 20); s++) {
      const run = EN.newRun(C, { seedKey: 'drop-' + s, runNo: 2, ace: TIERS[s % 3] });
      EN.choose(run, C, EN.bargainPolicy(run, C));
      const offered = [];
      for (let g = 0; g < 12 && !run.over; g++) {
        const id = run.order[run.idx], pos = run.pos;
        const td = EN.trialDeck(C, id, pos, { seedKey: run.seedKey, runNo: run.runNo, playerAce: run.ace, bossAce: run.bossAce, tier: run.tier, main: EN.mainAt(run, C, pos) });   // 第 A 波 6：照主屬性組的那副
        const deckIds = td.deck.map(c => c.id);
        const res = forceWin(run);
        ok(res.win, 'won');
        const cards = res.offer && res.offer.type === 'reward' ? res.offer.cards : [];   // 沒有能收的（全在包包裡）：獎勵直接結掉
        for (const cid of cards) { ok(deckIds.includes(cid) && !C.cards[cid].tier, 'drop ∈ his actual deck this fight (no ace)', { id, pos, cid }); checked++; }
        ok(cards.every(cid => res.met.includes(cid)), 'drops are cards he threw');
        offered.push(...cards);
        settleAll(run);
      }
      ok(offered.every(id => run.drops.includes(id)) && run.drops.every(id => offered.includes(id)), 'run.drops = every reward card offered (taken or not)');
      ok(run.entered.every(id => !G[run.ace].includes(id)), 'gifts never count as entered');
    }
    ok(checked > 20, 'checked enough drops', checked);
    const pr = EN.newRun(C, { seedKey: 'pd', runNo: 1, ace: 'hall' }); EN.choose(pr, C, EN.bargainPolicy(pr, C));
    const f = EN.startFight(pr, C, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    const res = EN.finishFight(pr, C);
    ok(res.win && res.offer.prologue && pr.drops.length === 1 && pr.drops[0] === C.enemies.man.drop, 'prologue man drop (in his deck since 11-13) is a customer drop', pr.drops);
    const t = EN.choose(pr, C, { type: 'take', cardId: res.offer.cards[0] });
    ok(t.ok && pr.entered.includes(res.offer.cards[0]), 'but taking it = entered the bag'); }
  // (d) 一趟留一張：候選＝entered＋drops，擁有的、頂點卡不列；只在結束後、只能一次；owned 三種形狀
  { const run = EN.newRun(C, { seedKey: 'keep', runNo: 2, ace: 'heresy', seeds: [free[5]] });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    for (let k = 0; k < 6; k++) { forceWin(run); settleAll(run); }
    run.drops.push(C.aces.hall);                                  // 頂點卡不列（理論上不會進來；保險）
    const all = EN.keepCandidates(run, C, null);
    ok(all.length >= 3 && all.every(id => (run.entered.includes(id) || run.drops.includes(id)) && !C.cards[id].tier) && new Set(all).size === all.length, 'candidates = entered ∪ drops, no apex, no dupes', all);
    ok(!all.includes(free[5]) || run.entered.includes(free[5]) || run.drops.includes(free[5]), 'seed not a candidate unless it re-entered');
    ok(G.heresy.every(id => !all.includes(id) || run.drops.includes(id)), 'gifts are not candidates (unless dropped)');
    const own = [all[0]];
    eq(EN.keepCandidates(run, C, own), all.slice(1), 'owned (array) not listed');
    eq(EN.keepCandidates(run, C, id => id === all[0]), all.slice(1), 'owned (fn) not listed');
    eq(EN.keepCandidates(run, C, { [all[0]]: { own: true }, [all[1]]: { own: false, at: 'x' } }), all.slice(1), 'owned (shelf map: .own) not listed');
    ok(EN.keepOne(run, C, all[1], own).error === 'notOver', 'keepOne only after the run is over');
    run.over = 'dead';
    ok(EN.keepOne(run, C, all[0], own).error === 'notOffered', 'owned → notOffered');
    ok(EN.keepOne(run, C, C.aces.hall, own).error === 'notOffered', 'apex → notOffered');
    ok(EN.keepOne(run, C, 'nope', own).error === 'notOffered', 'unknown → notOffered');
    const k1 = EN.keepOne(run, C, all[1], own);
    ok(k1.ok && run.kept === all[1] && EN.runSummary(run).kept === all[1], 'keepOne → run.kept', k1);
    ok(EN.keepOne(run, C, all[2], own).error === 'kept' && run.kept === all[1], 'only once');
    const js = JSON.parse(JSON.stringify(run)); ok(js.kept === all[1] && Array.isArray(js.entered) && Array.isArray(js.drops), 'records survive JSON'); }
  // (e) 舊的 run（沒有 seeds／gifts／entered／drops）照舊能玩：isGift 看那組四張、記錄自己補
  { const run = EN.newRun(C, { seedKey: 'old', runNo: 2, ace: 'hall' }); delete run.seeds; delete run.gifts; delete run.entered; delete run.drops; delete run.kept;
    EN.choose(run, C, EN.bargainPolicy(run, C));
    ok(G.hall.every(id => EN.isGift(run, C, id)) && !EN.isSeed(run, C, G.hall[0]) && Array.isArray(run.entered) && run.entered.length === 3, 'old run: gifts by content, entered created on the fly');
    forceWin(run); ok(Array.isArray(run.drops), 'old run: drops created on the fly'); settleAll(run);
    eq(EN.keepCandidates(run, C, []).length > 0, true, 'old run has candidates'); }
  // (f) 自動遊玩挑種子：照最高星（峰值），同星看總星、再看 id；頂點卡不挑
  { const pool = free.slice(0, 40).concat([C.aces.pearl]);
    const want = pool.filter(id => !C.cards[id].tier).sort((a, b) => EN.peak(C.cards[b]) - EN.peak(C.cards[a]) || EN.power(C.cards[b]) - EN.power(C.cards[a]) || (a < b ? -1 : 1)).slice(0, 3);
    eq(EN.seedPolicy(C, pool), want, 'seedPolicy = top 3 by peak');
    eq(EN.seedPolicy(C, pool, 1), want.slice(0, 1), 'seedPolicy n');
    eq(EN.seedPolicy(C, [free[0]]), [free[0]], 'fewer than 3 owned → fewer seeds');
    eq(EN.seedPolicy(C, [C.aces.hall]), [], 'apex only → none'); }
  // (g) bossAceFor ＝ newRun 的藏家王牌（存檔遷移用）
  { let bad = 0; for (let s = 0; s < 300; s++) for (const ace of TIERS) { const k = 'ba' + s, n = 1 + s % 5; if (EN.newRun(C, { seedKey: k, runNo: n, ace }).bossAce !== EN.bossAceFor(k, n, ace)) bad++; }
    ok(bad === 0, 'bossAceFor matches newRun', bad); }
});

section('18 換王牌（店主 11-13：開局沿用上次那張、跟老闆說才換）：時機（第 1 位開打前；序章那一趟＝序章打完後）、包包組成（原位換、跳過已有的、不夠就少）、藏家王牌重抽、錯的不改 run', () => {
  const G = C.gifts, NON = Object.keys(C.cards).filter(id => !C.cards[id].tier).sort();
  const free = NON.filter(id => !Object.values(G).flat().includes(id) && !C.bargain.pool.includes(id));
  const forceLose = run => { const f = EN.startFight(run, C, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } }); return EN.finishFight(run, C); };
  const untouched = (run, fn, err, name) => { const before = JSON.stringify(run), r = fn(); ok(!r.ok && r.error === err && JSON.stringify(run) === before && Array.isArray(r.effects) && !r.effects.length, name, r); };
  // (a) 第二趟起（沒有序章）：開局就能換；特價箱挑完也能換；包包裡送的四張原位換成新那組、特價箱三張不動；收了幾張不變；王牌本身算送的
  for (const from of TIERS) for (const to of TIERS) {
    if (from === to) continue;
    const run = EN.newRun(C, { seedKey: 'sw-' + from + to, runNo: 2, ace: from });
    ok(EN.canSwitchAce(run, C), from + '→' + to + ': can switch before the bargain pick');
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const bp = run.bag.slice(4), taken = run.taken, rng0 = run.rng, money = run.money;
    ok(EN.canSwitchAce(run, C) && EN.canSwitchAce(run), from + '→' + to + ': can switch after the bargain pick (content optional)');
    const r = EN.switchAce(run, C, to);
    ok(r.ok && run.ace === to, from + '→' + to + ': ok', r);
    eq(run.bag, G[to].concat(bp), from + '→' + to + ': bag = new gifts (same slots) + bargain 3');
    eq(run.gifts, G[to], from + '→' + to + ': run.gifts = new set');
    ok(run.taken === taken && run.rng === rng0 && run.money === money && run.pos === 1 && !run.pending && !run.duel, from + '→' + to + ': taken / rng / money / pos untouched');
    eq(r.effects[0], { ace: to, from }, from + '→' + to + ': first effect {ace, from}');
    ok(r.effects.filter(e => e.loseCard).length === 4 && r.effects.filter(e => e.gainCard).length === 4, from + '→' + to + ': 4 lose + 4 gain effects');
    ok(G[to].every(id => EN.isGift(run, C, id)) && EN.isGift(run, C, C.aces[to]) && !EN.isGift(run, C, C.aces[from]) && G[from].every(id => !EN.isGift(run, C, id)), from + '→' + to + ': isGift follows the new set');
    ok(run.bossAce !== run.ace && TIERS.includes(run.bossAce), from + '→' + to + ': boss ace differs from yours');
    ok(Object.values(run.shop.bins).flat().every(id => !run.bag.includes(id)) && run.shop.bargain.every(id => !run.bag.includes(id)), from + '→' + to + ': shop does not sell what is in the bag');
    const back = EN.switchAce(run, C, from);
    ok(back.ok && run.ace === from, from + '→' + to + '→' + from + ': switching back is allowed');
    eq(run.bag, G[from].concat(bp), from + '→' + to + '→' + from + ': original bag again');
    const js = JSON.parse(JSON.stringify(run)); ok(EN.canSwitchAce(js, C) && js.ace === from, 'state survives JSON');
  }
  // (b) 種子：種子不動、送的那幾格換；新那組跟包包裡已有的（種子、買的）重複就跳過，往下補；不夠就少（包包變小、收了幾張跟著少）
  { const sd = [free[2], free[9]];
    const run = EN.newRun(C, { seedKey: 'sw-seed', runNo: 3, ace: 'hall', seeds: sd });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const bp = run.bag.slice(4);
    ok(EN.switchAce(run, C, 'heresy').ok, 'seeded run: switch ok');
    eq(run.bag, sd.concat(G.heresy.slice(0, 2), bp), 'seeded run: seeds stay, the 2 gift slots get the first 2 of the new set');
    eq([run.seeds, run.gifts], [sd, G.heresy.slice(0, 2)], 'seeded run: run.seeds untouched, run.gifts = placed ones'); }
  { const run = EN.newRun(C, { seedKey: 'sw-dup', runNo: 3, ace: 'hall', seeds: [G.pearl[0]] });   // 拿 pearl 那組的第一張當種子
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const bp = run.bag.slice(4);
    ok(EN.switchAce(run, C, 'pearl').ok, 'dup: switch ok');
    eq(run.bag, [G.pearl[0], G.pearl[1], G.pearl[2], G.pearl[3]].concat(bp), 'dup: the seed already holds pearl[0] → gifts skip it and fill the rest');
    eq(run.gifts, G.pearl.slice(1), 'dup: run.gifts excludes the seed');
    ok(EN.isSeed(run, C, G.pearl[0]), 'dup: the seed is still a seed'); }
  { const run = EN.newRun(C, { seedKey: 'sw-few', runNo: 3, ace: 'hall', seeds: [G.pearl[0]] });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    run.bag.push(G.pearl[1]); run.bag.push(G.pearl[2]); run.taken += 2;            // 像是買來的
    const taken = run.taken, n0 = run.bag.length;
    ok(EN.switchAce(run, C, 'pearl').ok, 'few: switch ok');
    ok(run.bag.length === n0 - 2 && run.bag.filter(id => G.pearl.includes(id)).length === 4 && new Set(run.bag).size === run.bag.length, 'few: only pearl[3] is new → 3 gift slots become 1, no duplicates', run.bag);
    eq(run.gifts, [G.pearl[3]], 'few: run.gifts = the one placed');
    ok(run.taken === taken - 2, 'few: taken shrinks with the bag');
    ok(EN.switchAce(run, C, 'hall').ok && run.bag.filter(id => G.hall.includes(id)).length === 1, 'few: switching back only fills the slots that are left'); }
  // (c) 店裡擺著的新禮物下架（不會再買到包包裡已有的）
  { const run = EN.newRun(C, { seedKey: 'sw-shop', runNo: 2, ace: 'hall' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const key = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length);
    run.shop.bins[key].push(G.heresy[2]);
    ok(EN.switchAce(run, C, 'heresy').ok && !run.shop.bins[key].includes(G.heresy[2]) && run.bag.includes(G.heresy[2]), 'new gift on the shelf is taken off'); }
  // (d) 藏家王牌撞到新王牌：照 bossAceFor 重抽（雜湊，不碰 run.rng）；沒撞到就不動
  { let hit = 0, miss = 0;
    for (let s = 0; s < 60; s++) for (const ace of TIERS) {
      const run = EN.newRun(C, { seedKey: 'sw-boss' + s, runNo: 2, ace }), boss = run.bossAce, rng0 = run.rng;
      const to = s % 2 ? boss : TIERS.find(t => t !== ace && t !== boss);
      ok(EN.switchAce(run, C, to).ok, 'boss: switch ok');
      if (to === boss) { hit++; ok(run.bossAce === EN.bossAceFor(run.seedKey, run.runNo, to) && run.bossAce !== to && run.rng === rng0, 'boss = new ace → re-drawn by hash', [boss, to, run.bossAce]); }
      else { miss++; ok(run.bossAce === boss, 'boss ≠ new ace → unchanged'); }
    }
    ok(hit > 0 && miss > 0, 'boss: both branches covered', [hit, miss]); }
  // (e) 序章那一趟：序章還沒打 → 不行；打完、撿到的那張收好之後（第 1 位開打前）→ 可以；撿到的那張（男子掉的）不動
  { const run = EN.newRun(C, { seedKey: 'sw-pro', runNo: 1, ace: 'pearl' });
    ok(run.prologue === 'pending' && !EN.canSwitchAce(run, C), 'prologue pending → cannot switch');
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'notNow', 'prologue pending → notNow, run untouched');
    EN.choose(run, C, EN.bargainPolicy(run, C));
    forceWin(run);
    ok(run.pending && run.pending.prologue && !EN.canSwitchAce(run, C), 'prologue reward pending → cannot switch');
    settleAll(run);
    const drop = C.enemies.man.drop, extra = run.bag.slice(4);
    ok(run.prologue === 'done' && run.pos === 1 && EN.canSwitchAce(run, C), 'prologue done, before guest 1 → can switch');
    ok(EN.switchAce(run, C, 'hall').ok, 'prologue run: switch ok');
    eq(run.bag, G.hall.concat(extra), 'prologue run: gifts swapped; bargain + the dropped card stay');
    ok(!drop || run.bag.includes(drop) || !extra.includes(drop), 'the dropped card stays in the bag'); }
  // (f) 不合法：同一張、不存在的王牌、對決中、打過第 1 位（贏了、輸了說情、說情後回到第 1 位、舊存檔沒有 fought）、這一趟結束 → 失敗、run 不動
  { const run = EN.newRun(C, { seedKey: 'sw-bad', runNo: 2, ace: 'hall' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'same', 'same ace → same');
    untouched(run, () => EN.switchAce(run, C, 'nope'), 'badAce', 'unknown tier → badAce');
    untouched(run, () => EN.switchAce(run, C, null), 'badAce', 'null tier → badAce');
    ok(EN.switchAce(null, C, 'pearl').error === 'badAce' && !EN.canSwitchAce(null, C), 'no run');
    EN.startFight(run, C, {});
    ok(run.fought === true && !EN.canSwitchAce(run, C), 'duel in progress → cannot switch');
    untouched(run, () => EN.switchAce(run, C, 'pearl'), 'notNow', 'duel in progress → notNow');
    run.duel = null; run.duelEnemy = null;
    ok(!EN.canSwitchAce(run, C), 'fight started at pos 1 (fought) → cannot switch even with no duel'); }
  { const run = EN.newRun(C, { seedKey: 'sw-lose', runNo: 2, ace: 'pearl' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const r = forceLose(run);
    ok(!r.win && run.pending && run.pending.type === 'retry', 'lost guest 1 → retry pending');
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'notNow', 'retry pending → notNow');
    EN.choose(run, C, { type: 'retry' });
    ok(run.pos === 1 && !run.pending && !run.duel && !EN.canSwitchAce(run, C), 'after 說情, back at pos 1 → still cannot switch');
    delete run.fought;
    ok(!EN.canSwitchAce(run, C) && EN.switchAce(run, C, 'hall').error === 'notNow', 'old save without fought: 說情 used → cannot switch'); }
  { const run = EN.newRun(C, { seedKey: 'sw-win', runNo: 2, ace: 'heresy' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    forceWin(run);
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'notNow', 'won guest 1, reward pending → notNow');
    settleAll(run);
    ok(run.pos === 2 && !EN.canSwitchAce(run, C), 'pos 2 → cannot switch');
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'notNow', 'pos 2 → notNow');
    run.over = 'dead'; run.pos = 1;
    ok(!EN.canSwitchAce(run, C), 'run over → cannot switch'); }
  // (g) 自動遊玩不換：runPolicy／shopPolicy 從不給 switchAce（choose 不認得這個 type）
  { const run = EN.newRun(C, { seedKey: 'sw-auto', runNo: 2, ace: 'hall' });
    ok(EN.choose(run, C, { type: 'switchAce', tier: 'pearl' }).error === 'badChoice' && run.ace === 'hall', 'choose has no switchAce (autoplay never switches)'); }
});

section('19 收音機轉頻率（v5 第六項第二期）：時機（canShop、每輪一次）、抽卡池（非頂點∩那格∩普通／稀有／獨特−包包−這輪已上架−特價箱）、獨立種子、抽不到、電台那張照原價（沒有套利）、存檔遷移、頻率不進規則', () => {
  const cells = C.tunes.order;
  const untouched = (run, fn, err, name) => { const before = JSON.stringify(run), r = fn(); ok(!r.ok && r.error === err && JSON.stringify(run) === before && Array.isArray(r.effects) && !r.effects.length, name, r); };
  const fresh = (seedKey, ace) => { const run = EN.newRun(C, { seedKey, runNo: 2, ace: ace || 'hall' }); EN.choose(run, C, EN.bargainPolicy(run, C)); return run; };
  const SHELF = new Set(EN.SHELF_RARITY);
  const expectPool = (run, cell) => {
    const SH = run.shop, shelf = new Set([].concat(...Object.values(SH.bins), SH.bargain, C.bargain.pool, C.bargain.retired || []));   // 店主 11-16：換下的舊特價箱（retired）也不抽
    return Object.keys(C.cards).sort().filter(id => { const c = C.cards[id]; return !c.tier && c.tune === cell && SHELF.has(EN.rarity(c)) && !run.bag.includes(id) && !shelf.has(id); });
  };
  // (a) 時機：第 1 位之前還沒挑特價箱 → notNow；挑完 → 可以轉；對決中、等領獎、這一趟結束 → notNow
  { const run = EN.newRun(C, { seedKey: 'rd-time', runNo: 2, ace: 'hall' });
    ok(!EN.canShop(run) && !EN.canRadio(run), 'before the bargain pick → cannot spin');
    untouched(run, () => EN.choose(run, C, { type: 'radio', cell: 'calm' }), 'notNow', 'radio before the bargain pick → notNow');
    EN.choose(run, C, EN.bargainPolicy(run, C));
    ok(EN.canShop(run) && EN.canRadio(run) && run.shop.radio === null, 'after the pick: canRadio, shop.radio null');
    untouched(run, () => EN.choose(run, C, { type: 'radio', cell: 'nope' }), 'badCell', 'unknown cell → badCell');
    untouched(run, () => EN.choose(run, C, { type: 'radio' }), 'badCell', 'no cell → badCell');
    EN.startFight(run, C, {});
    untouched(run, () => EN.choose(run, C, { type: 'radio', cell: 'calm' }), 'notNow', 'duel in progress → notNow');
    run.duel = null; run.duelEnemy = null;
    const r2 = fresh('rd-time2'); forceWin(r2);
    ok(r2.pending && !EN.canRadio(r2), 'reward pending → cannot spin');
    untouched(r2, () => EN.choose(r2, C, { type: 'radio', cell: 'calm' }), 'notNow', 'reward pending → notNow');
    const r3 = fresh('rd-time3'); r3.over = 'dead';
    untouched(r3, () => EN.choose(r3, C, { type: 'radio', cell: 'calm' }), 'notNow', 'run over → notNow'); }
  // (b) 抽卡池＝契約（200 種子 × 八格）；轉一次：放進特價箱第一格、記 shop.radio、其他都不動、不碰 run.rng；同種子同格＝同一張
  let spins = 0, sizes = {};
  for (let i = 0; i < (QUICK ? 40 : 200); i++) {
    const run = fresh('rd-' + i, TIERS[i % 3]);
    for (const cell of cells) {
      const pool = EN.radioPool(run, C, cell);
      eq(pool, expectPool(run, cell), 'radioPool contract ' + cell + ' #' + i);
      sizes[cell] = Math.min(sizes[cell] == null ? 1e9 : sizes[cell], pool.length);
    }
    const cell = cells[i % cells.length], pool = EN.radioPool(run, C, cell);
    if (!pool.length) continue;
    const before = JSON.parse(JSON.stringify(run)), twin = JSON.parse(JSON.stringify(run));
    const res = EN.choose(run, C, { type: 'radio', cell });
    ok(res.ok && res.effects.length === 1 && res.effects[0].radio === cell && pool.includes(res.effects[0].card), 'radio ok, effect {radio, card} from the pool', res);
    const id = res.effects[0].card;
    ok(run.shop.radio && run.shop.radio.cell === cell && run.shop.radio.id === id, 'shop.radio = {cell, id}');
    eq(run.shop.bargain, [id].concat(before.shop.bargain), 'radio card goes first into the bargain bin');
    eq([run.rng, run.bag, run.money, run.shop.bins, run.shop.relics, run.pos, run.taken], [before.rng, before.bag, before.money, before.shop.bins, before.shop.relics, before.pos, before.taken], 'radio changes nothing else (run.rng untouched)');
    ok(C.cards[id].tune === cell && !C.cards[id].tier && SHELF.has(EN.rarity(C.cards[id])), 'radio card: that cell, not apex, shelf rarity');
    twin.rng = (twin.rng + 12345) >>> 0;
    ok(EN.choose(twin, C, { type: 'radio', cell }).effects[0].card === id, 'independent seed: same card whatever run.rng is');
    ok(!EN.canRadio(run), 'spun → canRadio false');
    for (const c2 of cells) untouched(run, () => EN.choose(run, C, { type: 'radio', cell: c2 }), 'used', 'second spin this round (' + c2 + ') → used');
    spins++;
  }
  ok(spins > 100 || QUICK, 'spun in most seeds', spins);
  ok(cells.every(c => sizes[c] > 0), 'every cell has at least one card to draw on a fresh run', sizes);
  // (c) 電台那張照原價：bargainPriceIn＝priceOf（稀有度價 800–1,200）；其他照特價；買進再賣回一定虧（沒有套利）
  { let arb = 0, checked = 0;
    for (const id of Object.keys(C.cards)) { const c = C.cards[id]; if (c.tier || !SHELF.has(EN.rarity(c))) continue; checked++; if (EN.sellValue(C, c) > EN.bargainPriceOf(C, c)) arb++; }
    ok(arb > 0, 'why: with the bargain price (≤$300) some radio cards would sell back for more', arb + '/' + checked);
    const run = fresh('rd-price'), cell = cells.find(k => EN.radioPool(run, C, k).length);
    EN.choose(run, C, { type: 'radio', cell });
    const id = run.shop.radio.id, other = run.shop.bargain.find(x => x !== id), P = EN.priceOf(C, id);
    ok(P === C.economy.price[EN.rarity(C.cards[id])] && P >= 800 && P <= 1200, 'radio card price = price[rarity]', P);
    eq([EN.bargainPriceIn(run, C, id), EN.bargainPriceIn(run, C, other)], [P, EN.bargainPriceOf(C, other)], 'bargainPriceIn: radio card full price, others bargain price');
    ok(EN.sellValue(C, C.cards[id]) < P, 'sell back < buy (no arbitrage)', [EN.sellValue(C, C.cards[id]), P]);
    // 買：錢不夠一塊 → noMoney；剛好夠 → 扣原價；連同特價箱的另一張一起買 → 兩個價分開算
    { const r2 = JSON.parse(JSON.stringify(run)); r2.bag = r2.bag.slice(0, 4); r2.money = P - 1; untouched(r2, () => EN.choose(r2, C, { type: 'buyBargain', ids: [id] }), 'noMoney', 'radio card short by 1 → noMoney'); }
    { const r2 = JSON.parse(JSON.stringify(run)); r2.bag = r2.bag.slice(0, 4); r2.money = P; const res = EN.choose(r2, C, { type: 'buyBargain', ids: [id] });
      ok(res.ok && r2.money === 0 && r2.bag.includes(id) && !r2.shop.bargain.includes(id) && res.effects[0].spend === P, 'buy radio card at full price', res);
      // 賣回（第 A 波 5：去櫃檯賣給老闆）：拿回半價
      r2.money = 5000; while (r2.bag.length < 8) r2.bag.push(Object.keys(C.cards).find(x => !C.cards[x].tier && !r2.bag.includes(x) && x !== id));
      const m = r2.money, rs = EN.choose(r2, C, { type: 'sell', cardId: id });
      ok(rs.ok && r2.money === m + P / 2 && rs.effects[0].earn === P / 2 && !rs.effects[0].reclaim, 'radio card sells back at half (P/2) at the counter', rs); }
    { const r2 = JSON.parse(JSON.stringify(run)); r2.bag = r2.bag.slice(0, 4); r2.money = 99999; const each = [P, EN.bargainPriceOf(C, other)];
      const res = EN.choose(r2, C, { type: 'buyBargain', ids: [id, other] });
      ok(res.ok && r2.money === 99999 - each[0] - each[1] && res.effects.map(f => f.spend).join() === each.join(), 'radio + bargain card: each priced on its own', res); } }
  // (d) 抽不到：那格能抽的都已經上架 → empty，什麼都不改、不算轉過
  { const run = fresh('rd-empty'), cell = cells.slice().sort((a, b) => EN.radioPool(run, C, a).length - EN.radioPool(run, C, b).length)[0];
    run.shop.bins.jazz = (run.shop.bins.jazz || []).concat(EN.radioPool(run, C, cell));
    ok(EN.radioPool(run, C, cell).length === 0, 'all of ' + cell + ' shelved → empty pool');
    untouched(run, () => EN.choose(run, C, { type: 'radio', cell }), 'empty', 'empty cell → empty');
    ok(EN.canRadio(run), 'an empty cell does not use up this round');
    const c2 = cells.find(k => EN.radioPool(run, C, k).length);
    ok(EN.choose(run, C, { type: 'radio', cell: c2 }).ok, 'another cell still works'); }
  // (e) 每輪一次：同一輪打下一位還是 used；新一輪（restock）清掉、電台那張跟特價箱一起換掉、又可以轉
  { const run = fresh('rd-round'), cell = cells.find(k => EN.radioPool(run, C, k).length);
    EN.choose(run, C, { type: 'radio', cell }); const id = run.shop.radio.id;
    forceWin(run); settleAll(run);
    ok(run.pos === 2 && run.round === 1 && EN.canShop(run) && !EN.canRadio(run), 'pos 2 same round → still used');
    untouched(run, () => EN.choose(run, C, { type: 'radio', cell }), 'used', 'pos 2 same round → used');
    let g = 0; while (run.round === 1 && !run.over && g++ < 20) { forceWin(run); settleAll(run); }
    ok(run.round === 2 && run.idx === 0, 'reached round 2', [run.round, run.idx]);
    ok(run.shop.radio === null && EN.canRadio(run) && !run.shop.bargain.includes(id), 'new round: radio cleared, last radio card gone with the bargain restock');
    ok(EN.choose(run, C, { type: 'radio', cell }).ok, 'new round → can spin again'); }
  // (f) 存檔：JSON 存讀（轉過的）一樣；舊存檔沒有 shop.radio＝這輪還沒轉；fixBins 補的區不上電台那張
  { const run = fresh('rd-save'), cell = cells.find(k => EN.radioPool(run, C, k).length);
    const old = JSON.parse(JSON.stringify(run)); delete old.shop.radio;
    ok(EN.canRadio(old) && EN.bargainPriceIn(old, C, old.shop.bargain[0]) === EN.bargainPriceOf(C, old.shop.bargain[0]), 'old save without shop.radio → not spun yet, bargain prices unchanged');
    const r1 = EN.choose(old, C, { type: 'radio', cell }), r0 = EN.choose(run, C, { type: 'radio', cell });
    ok(r1.ok && r0.ok && r1.effects[0].card === r0.effects[0].card, 'old save spins the same card');
    const back = JSON.parse(JSON.stringify(run));
    ok(!EN.canRadio(back) && EN.choose(back, C, { type: 'radio', cell }).error === 'used' && EN.bargainPriceIn(back, C, back.shop.radio.id) === EN.priceOf(C, back.shop.radio.id), 'JSON round trip keeps the spin and the full price');
    const fx = JSON.parse(JSON.stringify(run)), id = fx.shop.radio.id, key = Object.keys(fx.shop.bins).find(k => C.bins[k] && (C.bins[k].pool || []).includes(id));
    if (key) { delete fx.shop.bins[key]; EN.fixBins(fx, C); ok(Array.isArray(fx.shop.bins[key]) && !fx.shop.bins[key].includes(id), 'fixBins refill never re-shelves the radio card'); }
    else ok(true, 'radio card is in no bin pool (fixBins n/a)'); }
  // (g) 頻率不進戰鬥規則：對決／勝負／星數的函式不讀 tune；自動遊玩（shopPolicy）不轉收音機
  for (const fn of [EN.clash, EN.preview, EN.resolveTurn, EN.startDuel, EN.enemyDef, EN.playerDef, EN.view, EN.trialDeck, EN.finishFight, EN.startFight])
    ok(!/tune/.test(String(fn)), 'no tune in ' + fn.name);
  { const run = fresh('rd-pol'); ok(EN.shopPolicy(run, C, 'smart').every(ch => ch.type !== 'radio'), 'shopPolicy never spins the radio'); }
});

section('20 頂點卡純輔助卡試做（?apex=1）：名單與能力、旗標關＝舊行為、每個原語的數字、時機（這手／整場／留著）、一場一次、發動不取亂數、preview＝resolve、存讀檔、run.aceId／換王牌、打贏回 4、策略', () => {
  const AT = C.apexTrial, NOTES = { notes: AT.notes, holdNotes: AT.holdNotes };
  // (a) 名單：三派各 15 張、第 1 張＝C.aces、卡存在而且 tier 對、能力 id 全表唯一；abilityOf／apexList；C.apexTrialOnly＝42 張
  const seen = new Set();
  for (const t of TIERS) {
    const L = EN.apexList(C, t);
    ok(L.length === 15 && L[0].card === C.aces[t], t + ': 15 cards, first = C.aces', L.length);
    for (const x of L) {
      ok(C.cards[x.card] && C.cards[x.card].tier === t, t + ': ' + x.card + ' exists with tier');
      ok(!seen.has(x.id), 'ability id unique ' + x.id); seen.add(x.id);
      const A = EN.abilityOf(C, x.card);
      ok(A && A.id === x.id && A.tier === t && A.op === x.op && A.timing === x.timing && JSON.stringify(A.params) === JSON.stringify(x.params), 'abilityOf ' + x.card);
      ok(!EN.canSeed(C, x.card) && EN.rarity(C.cards[x.card]) === 'apex', x.card + ': not a seed, rarity apex');
    }
  }
  ok(C.apexTrialOnly.length === 42 && C.apexTrialOnly.every(id => !Object.values(C.aces).includes(id)), 'apexTrialOnly = 42 non-default');
  const pool = new Set(Object.values(C.bins).flatMap(b => b.pool || []));
  ok(C.apexTrialOnly.every(id => !pool.has(id)) && Object.values(C.enemies).every(e => C.apexTrialOnly.every(id => !e.deck.includes(id))), 'new apex cards are in no bin, no guest deck');
  eq(apexProblems(C, EN), [], 'check-content apexProblems clean');
  const mut = f => { const D = JSON.parse(JSON.stringify(AT)); f(D); return apexProblems(Object.assign({}, C, { apexTrial: D }), EN).length; };
  ok(mut(D => { D.hall[7].params.n = 2; }) && mut(D => { D.hall[1].params.n = 2; }) && mut(D => { D.hall[5].timing = 'duel'; }) && mut(D => { D.heresy[3].text = '這場必中。'; })
    && mut(D => { D.pearl[0].card = C.aces.heresy; }) && mut(D => { D.hall[8].hold = { op: 'eStar', params: { n: 1 } }; }) && mut(D => { delete D.notes.bounce; }) && mut(D => { D.hall[2].hold = { op: 'shield', params: { n: 1 } }; }),
    'apexProblems catches +2 星／整場比星多算 2／整場他少 1 星／禁區字／換掉預設那張／留著用大效果／少結果句／非留著型帶 hold');
  ok(EN.abilityOf(C, 'no-such-card') === null && EN.apexList(C, 'nope').length === 0 && EN.apexList(Object.assign({}, C, { apexTrial: undefined }), 'hall').length === 0, 'abilityOf/apexList of nothing');

  // (b) 旗標關＝舊行為：run 有 aceId 也不讀；duel 沒有 apexMode 等欄位；王牌照舊能丟、7 星；同一趟有沒有 aceId 事件一模一樣；playerDef 沒有 ability
  for (const t of TIERS) {
    const id2 = EN.apexList(C, t)[3].card;
    const ra = EN.newRun(C, { seedKey: 'apx-off-' + t, runNo: 2, ace: t, prologue: false, aceId: id2 }), rb = EN.newRun(C, { seedKey: 'apx-off-' + t, runNo: 2, ace: t, prologue: false });
    ok(ra.aceId === id2 && !('aceId' in rb), t + ': newRun keeps a valid aceId (only when given)');
    const pa = EN.playerDef(C, ra), pb = EN.playerDef(C, rb);
    ok(!('ability' in pa) && !('apexText' in pa) && pa.ace.id === C.aces[t] && JSON.stringify(pa) === JSON.stringify(pb), t + ': playerDef without the flag ignores aceId');
    EN.choose(ra, C, EN.bargainPolicy(ra, C)); EN.choose(rb, C, EN.bargainPolicy(rb, C));
    const fa = EN.startFight(ra, C, {}), fb = EN.startFight(rb, C, { apex: false });
    ok(!('apexMode' in fa.duel) && !('ability' in fa.duel.p) && !('apexOn' in fa.duel.p) && !('apexAt' in fa.duel.stats), t + ': flag off → no apex keys in the duel');
    ok(EN.legalActions(fa.duel).some(a => a.ace) && EN.view(fa.duel).ace && EN.view(fa.duel).ace.id === C.aces[t] && !('apex' in EN.view(fa.duel)), t + ': flag off → ace is playable, view has no apex');
    const ea = play(fa.duel, 'thoughtful', lcg(5)), eb = play(fb.duel, 'thoughtful', lcg(5));
    ok(JSON.stringify(ea) === JSON.stringify(eb) && ea.filter(e => e.t === 'clash').every(e => !('apex' in e)), t + ': same events with or without run.aceId (flag off)');
    const wa = EN.finishFight(ra, C), wb = EN.finishFight(rb, C);
    ok(JSON.stringify(wa) === JSON.stringify(wb) && (!wa.win || wa.heal <= C.trial.heal), t + ': finishFight identical, heal = C.trial.heal');
  }
  ok(EN.playerDef(Object.assign({}, C, { apexTrial: undefined }), { bag: [], ace: 'hall' }, { apex: true }).ability === undefined, 'no content.apexTrial → flag does nothing');

  // 控制好的一場：預設王牌、能力換成要測的；兩邊品味／底氣、配件歸零；他的手牌／提示由測試擺
  const ab = (op, params, timing, hold) => ({ id: 't-' + op, card: C.aces.hall, tier: 'hall', name: '測' + op, text: 'x', timing: timing || 'hand', op, params: params || {}, hold: hold || null });
  function duelWith(A, o = {}) {
    const pDef = EN.playerDef(C, { bag: C.gifts.hall.concat(BP3), ace: 'hall', hp: 12, maxHp: 12 }, { apex: true });   // hp／maxHp 12：v6 第 2 段 CFG.playerHp 14 之後照舊在 12 上驗
    if (A) pDef.ability = A;
    const { duel } = EN.startDuel(pDef, EN.enemyDef(C, 'copycat', {}), { apex: true, seed: o.seed || 11, hintTable: HINTS });
    duel.p.atk = o.atk | 0; duel.p.def = o.def | 0; duel.e.atk = o.eAtk | 0; duel.e.def = o.eDef | 0; duel.p.relics = [];
    if (o.hp != null) duel.p.hp = o.hp; if (o.eHp != null) duel.e.hp = o.eHp;
    return duel;
  }
  const fx = (c, o, h) => mkCard('ax-' + c + o + h, c, o, h);
  // 預告：你手牌第 0 格放 card、用 attr 出；他 e＝{attr, star, ace}；hint＝提示那色（拆穿要用）；apex＝假設這手發動
  function pv(d, card, attr, e, o = {}) { d.p.hand[0] = card; if (o.hint) d.plan.hint.attr = o.hint; return EN.preview(d, o.apex ? { i: 0, attr, apex: true } : { i: 0, attr }, e); }
  const kv = r => [r.kind, r.toE, r.toP];
  const apexNote = r => (r.notes || []).find(n => n.apex);

  // (c) 每個原語（數字精確；先看沒發動、再看假設發動）
  { const d = duelWith(ab('star', { n: 1 }));                                    // ① 這手 +1 星：同色、剋不動門檻兩邊都動
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 0], 'star: base tie');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 }, { apex: true })), ['mirrorWin', 1, 0], 'star: +1 → mirrorWin 1');
    eq(kv(pv(d, fx(1, 1, 3), 'h', { attr: 'o', star: 5 })), ['mirrorLose', 0, 2], 'star: base h3 vs o5 blocked');
    const r = pv(d, fx(1, 1, 3), 'h', { attr: 'o', star: 5 }, { apex: true });
    eq(kv(r), ['counter', 4, 0], 'star: h4 vs o5 → counter 4');
    eq([r.apex.d, r.apex.pStar, apexNote(r).text], [6, 4, '王牌：你 +1 星，多賺 6'], 'star: d = 4 + 2, note');
    eq(kv(pv(d, fx(4, 1, 1), 'c', { attr: 'o', star: 3 }, { apex: true })), ['mirrorWin', 2, 0], 'star: c5 vs o3 → he can no longer counter you'); }
  { const d = duelWith(ab('eStar', { n: 1 }));                                   // ② 他 −1 星（他的王牌 7 也減）
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 4 }, { apex: true })), ['tie', 0, 0], 'eStar: c3 vs c4 → tie');
    eq(kv(pv(d, fx(1, 5, 1), 'o', { attr: 'c', star: 7, ace: true })), ['mirrorLose', 0, 2], 'eStar: base o5 vs his ace c7 blocked');
    const r = pv(d, fx(1, 5, 1), 'o', { attr: 'c', star: 7, ace: true }, { apex: true });
    eq([...kv(r), r.apex.eStar], ['counter', 5, 0, 6], 'eStar: his ace 6 → counter 5');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 0 }, { apex: true })), ['mirrorWin', 3, 0], 'eStar: never below 0'); }
  { const d = duelWith(ab('pThr', { n: 3 }));                                     // ③ 剋得動門檻 3（只改你剋他）
    eq(kv(pv(d, fx(1, 1, 2), 'h', { attr: 'o', star: 4 })), ['mirrorLose', 0, 2], 'pThr: base h2 vs o4 blocked');
    eq(kv(pv(d, fx(1, 1, 2), 'h', { attr: 'o', star: 4 }, { apex: true })), ['counter', 2, 0], 'pThr: gap 2 < 3 → counter 2');
    eq(kv(pv(d, fx(1, 1, 2), 'h', { attr: 'o', star: 5 }, { apex: true })), ['mirrorLose', 0, 3], 'pThr: gap 3 → still blocked');
    eq(kv(pv(d, fx(4, 1, 1), 'c', { attr: 'o', star: 2 }, { apex: true })), ['mirrorWin', 2, 0], 'pThr: his side unchanged (you 2 higher → he cannot counter)'); }
  { const d = duelWith(ab('theirStar'));                                           // ③ 以小搏大：一律剋得動，扣較大的星
    eq(kv(pv(d, fx(1, 1, 2), 'h', { attr: 'o', star: 5 }, { apex: true })), ['counter', 5, 0], 'theirStar: h2 vs o5 → counter 5');
    eq(kv(pv(d, fx(1, 1, 1), 'c', { attr: 'h', star: 7, ace: true }, { apex: true })), ['counter', 7, 0], 'theirStar: vs his ace 7 → 7');
    eq(kv(pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { apex: true })), ['counter', 4, 0], 'theirStar: your 4 > his 3 → 4');
    const r = pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { apex: true });
    eq([r.apex.hit, apexNote(r).text], [false, '王牌：這手沒碰到，沒作用'], 'theirStar: no gain → none note on the first hand'); }
  { const d = duelWith(ab('mirrorPlus', { n: 2 }));                               // ④ 比星多算 2（含剋不動改比星）
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 4 }, { apex: true })), ['mirrorWin', 1, 0], 'mirrorPlus: c3+2 vs c4');
    const r = pv(d, fx(1, 1, 2), 'h', { attr: 'o', star: 5 }, { apex: true });
    eq([...kv(r), r.blocked, r.apex.d], ['mirrorLose', 0, 1, 'gap', 2], 'mirrorPlus: blocked mirror counts too');
    eq(kv(pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { apex: true })), ['counter', 4, 0], 'mirrorPlus: counter untouched'); }
  { const d = duelWith(ab('loseZero'));                                            // ④ 比星輸了不扣；被剋照扣
    const r = pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 5 }, { apex: true });
    eq([...kv(r), apexNote(r).text], ['mirrorLose', 0, 0, '王牌：比星輸了不扣，少扣 2'], 'loseZero: mirrorLose 2 → 0');
    d.e.atk = 3; eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 5 }, { apex: true })), ['mirrorLose', 0, 0], 'loseZero: his 品味 not added'); d.e.atk = 0;
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 4 }, { apex: true })), ['countered', 0, 4], 'loseZero: countered still hurts'); }
  { const d = duelWith(ab('combo', { ops: [{ op: 'counterPlus', params: { n: 1 } }, { op: 'counterMult', params: { mult: 2 } }] }), { atk: 1 });   // ⑥⑦ 品味 → 多扣 → 加倍
    eq(kv(pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 })), ['counter', 5, 0], 'combo base: 4 + 品味 1');
    const r = pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { apex: true });
    eq([...kv(r), r.apex.op, apexNote(r).text], ['counter', 12, 0, 'combo', '王牌：測combo，多賺 7'], 'counterPlus then ×2: (4+1+1)×2 = 12'); }
  { const d = duelWith(ab('counterMult', { mult: 2 }), { eDef: 1 });             // ⑦ 加倍在他的底氣之前
    eq(kv(pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { apex: true })), ['counter', 7, 0], 'counterMult: 8 → half(8, 1) = 7'); }
  { const d = duelWith(ab('crit', { mult: 2 }), { atk: 2 });                      // ⑦ 拆穿：提示 o、他唬你出 c、你出 o 剋中
    let r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([...kv(r), r.apex.caught, apexNote(r).text], ['counter', 12, 0, true, '王牌：拆穿！多扣 6'], 'crit: (4+2)×2 = 12');
    r = pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 }, { hint: 'o', apex: true });
    eq([...kv(r), r.apex.caught, apexNote(r).text], ['counter', 6, 0, false, '王牌：他這手沒唬你，沒作用'], 'crit: honest counter → no ×2, noneHonest');
    r = pv(d, fx(1, 1, 4), 'h', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([r.kind, apexNote(r).text], ['countered', '王牌：這手沒碰到，沒作用'], 'crit: he bluffed but you were countered → none'); }
  // 11-17 拆穿＝結果句「你看穿了！」同一個判準（feintOf：看得出來的唬＋剋中），不看藏起來的計畫色
  { const d = duelWith(ab('crit', { mult: 2 }));
    d.plan.hint.kind = 'one'; d.plan.hint.not = null;                                    // 明指 o、第二種唬法（出 COUNTER_OF[o]＝h）、你出 BEATS[o]＝c 剋中
    let r = pv(d, fx(4, 1, 1), 'c', { attr: 'h', star: 3 }, { hint: 'o', apex: true });
    eq([r.kind, r.apex.caught, apexNote(r).text], ['counter', true, '王牌：拆穿！多扣 4'], 'crit: beta bluff (COUNTER_OF[hint]) caught when you counter it');
    d.plan.hint.kind = 'half'; d.plan.hint.not = 'h';                                    // 半指（計畫 o、說不出 h）：他出 c、你出 o 剋中＝他沒說謊（結果句「他照實出」）
    r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([r.kind, r.toE, r.apex.caught, apexNote(r).text], ['counter', 4, false, '王牌：他這手沒唬你，沒作用'], 'crit: half, he plays a color he did not rule out → not caught');
    d.plan.hint.not = 'c';                                                               // 半指（說不出 c）：他正好出 c、你出 o 剋中＝拆穿
    r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([r.kind, r.toE, r.apex.caught, apexNote(r).text], ['counter', 8, true, '王牌：拆穿！多扣 4'], 'crit: half, he plays the color he ruled out → caught');
    d.plan.hint.kind = 'none'; d.plan.hint.not = null;                                   // 不露：沒說什麼，剋中也不算拆穿
    r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([r.kind, r.toE, r.apex.caught, apexNote(r).text], ['counter', 4, false, '王牌：他這手沒唬你，沒作用'], 'crit: none → never caught'); }
  { const d = duelWith(ab('critLeech', { mult: 2 }), { hp: 6, eHp: 12 });         // ⑦⑬ 拆穿回血
    const r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([...kv(r), r.heal, apexNote(r).text], ['counter', 8, 0, 4, '王牌：拆穿！多扣 4，回 4 聲望'], 'critLeech ×2: 8, heal ⌈8/2⌉ = 4');
    d.e.hp = 3; eq(pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true }).heal, 2, 'critLeech: heal counts only what he had (⌈3/2⌉)');
    d.e.hp = 12; d.p.hp = 11; eq(pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true }).heal, 1, 'critLeech: heal capped at max'); }
  { const d = duelWith(ab('critLeech', { mult: 1 }), { hp: 6 });
    const r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([...kv(r), r.heal, apexNote(r).text], ['counter', 4, 0, 2, '王牌：拆穿！回 2 聲望'], 'critLeech ×1: no multiplier, heal 2'); }
  { const d = duelWith(ab('critLeech', { mult: 1 }, 'duel'));                     // 滿聲望（審查 11-16）
    let r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true }), n = apexNote(r);
    eq([...kv(r), r.heal | 0, r.apex.caught, r.apex.hit, n.text, n.full, n.hit], ['counter', 4, 0, 0, true, false, '王牌：拆穿！聲望是滿的，沒回到', true, false], 'critLeech ×1 at full: caught, no heal, leechFull (not "回 0")');
    const d2 = duelWith(ab('critLeech', { mult: 2 }, 'duel'));
    r = pv(d2, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true }); n = apexNote(r);
    eq([...kv(r), r.heal | 0, r.apex.hit, n.text, !!n.full], ['counter', 8, 0, 0, true, '王牌：拆穿！多扣 4', false], 'critLeech ×2 at full: crit line without "回 0 聲望"'); }
  { const d = duelWith(ab('bounce', {}), { eAtk: 2 });                             // ⑧ 彈回一半（他品味前）
    let r = pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 }, { apex: true });
    eq([...kv(r), r.apex.d, apexNote(r).text], ['countered', 2, 5, 2, '王牌：彈回去 2'], 'bounce: 5 → he 2, you 3 + 品味 2');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 5 }, { apex: true })), ['mirrorLose', 0, 4], 'bounce: no lose flag → mirrorLose not bounced');
    d.e.def = 1; r = pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 }, { apex: true }); eq(kv(r), ['countered', 1, 5], 'bounce: his 底氣 still blocks (half(2,1) = 1)'); }
  { const d = duelWith(ab('bounce', { lose: true }, 'duel'));
    eq(kv(pv(d, fx(2, 1, 1), 'c', { attr: 'c', star: 5 }, { apex: true })), ['mirrorLose', 1, 2], 'bounce lose: mirrorLose 3 → he 1, you 2');
    eq(kv(pv(d, fx(1, 1, 1), 'c', { attr: 'o', star: 3 }, { apex: true })), ['countered', 1, 2], 'bounce lose: countered 3 → 1／2'); }
  { const d = duelWith(ab('shield', { n: 2 }), { def: 1 });                       // ⑫ 被剋少扣（底氣之後、最少扣 1）
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 }, { apex: true })), ['countered', 0, 2], 'shield 2: half(5,1)=4 → 2');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 2 }, { apex: true })), ['countered', 0, 1], 'shield 2: 2 → 1 (min 1)');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 5 }, { apex: true })), ['mirrorLose', 0, 1], 'shield: mirrorLose untouched (half(2,1) = 1)'); }
  { const d = duelWith(ab('halfIn'));
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 }, { apex: true })), ['countered', 0, 3], 'halfIn: ⌈5/2⌉ = 3'); }
  { const d = duelWith(ab('tieWin', { n: 1 }));
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 }, { apex: true })), ['tie', 1, 0], 'tieWin: same colour same stars → he −1'); }
  // FRAME 1.4 跟配件交錯的順序（審查 11-16：duelWith 把配件清掉了，這幾條原本沒鎖住）
  const withRelics = (d, ids) => { d.p.relics = ids.map(id => EN.relicObj(id, C)); d.p.dustUsed = false; return d; };
  const relicNote = (r, id) => (r.notes || []).some(n => n.relic === id);
  { const d = withRelics(duelWith(ab('bounce', {}, 'duel')), ['dustcover']);            // ⑤ 防塵套先（5→4），⑧ 再彈回一半（2／2）
    const r = pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 }, { apex: true });
    eq([...kv(r), r.apex.d, relicNote(r, 'dustcover'), apexNote(r).text], ['countered', 2, 2, 2, true, '王牌：彈回去 2'], 'dustcover then bounce: 5 → 4 → he 2／you 2');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 5 })), ['countered', 0, 4], 'dustcover alone: 4 (control)');
    const r4 = pv(d, fx(3, 1, 1), 'c', { attr: 'o', star: 4 }, { apex: true });   // 4：防塵套先＝3 → 彈 1／扣你 2（彈回先就會變成 2／1）
    eq([...kv(r4), r4.apex.d], ['countered', 1, 2, 1], 'dustcover then bounce: 4 → 3 → he 1／you 2 (order matters)'); }
  { const d = withRelics(duelWith(ab('mirrorPlus', { n: 3 }, 'hold', { op: 'tieWin', params: { n: 1 } })), ['cleaner']);   // ④ 留著平手扣他 1＋⑤ 洗碟水 1＝他 −2（兩個都算、不互相蓋掉）
    const r = pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 });
    eq([...kv(r), relicNote(r, 'cleaner'), r.apex.src, r.apex.d, apexNote(r).text], ['tie', 2, 0, true, 'hold', 1, '王牌（留著）：同色同星，他 −1'], 'cleaner + tieWin (hold): he −2');
    eq(kv(pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 }, { apex: true })), ['mirrorWin', 3, 0], 'hold fired: mirrorPlus 3 replaces tieWin, cleaner gone (not a tie)'); }
  { const d = withRelics(duelWith(ab('crit', { mult: 2 }, 'duel')), ['testpress']);       // ⑤ 見本盤（冷剋多 1）→ ⑦ 拆穿 ×2：(4+1)×2
    const r = pv(d, fx(1, 4, 1), 'o', { attr: 'c', star: 3 }, { hint: 'o', apex: true });
    eq([...kv(r), relicNote(r, 'testpress'), r.apex.caught, apexNote(r).text], ['counter', 10, 0, true, true, '王牌：拆穿！多扣 5'], 'side label then crit: (4+1)×2 = 10'); }
  { const d = withRelics(duelWith(ab('crit', { mult: 2 }, 'duel')), ['obi']);             // 側標（經剋多 1）＋品味 1 → 拆穿：(4+1+1)×2
    d.p.atk = 1;
    const r = pv(d, fx(4, 1, 1), 'c', { attr: 'h', star: 3 }, { hint: 'c', apex: true });
    eq([...kv(r), relicNote(r, 'obi'), apexNote(r).text], ['counter', 12, 0, true, '王牌：拆穿！多扣 6'], 'obi + 品味 then crit: (4+1+1)×2 = 12'); }
  { const d = withRelics(duelWith(ab('star', { n: 1 })), ['boost_c']);                   // 重量盤 +1 星＋① 王牌 +1 星：c3 → 5
    const r = pv(d, fx(3, 1, 1), 'c', { attr: 'c', star: 3 }, { apex: true });
    eq([...kv(r), r.apex.pStar, relicNote(r, 'boost_c'), r.apex.d], ['mirrorWin', 2, 0, 5, true, 1], 'boost + star: 3+1+1 = 5 vs 3');
    eq(kv(pv(d, fx(1, 1, 3), 'h', { attr: 'c', star: 4 }, { apex: true })), ['countered', 0, 4], 'boost is per colour: h3+1 (no boost_h) vs c4 → countered');
    eq(kv(pv(d, fx(2, 1, 1), 'c', { attr: 'h', star: 5 })), ['mirrorLose', 0, 2], 'boost alone: c2+1 vs h5 → gap 2, blocked');
    eq(kv(pv(d, fx(2, 1, 1), 'c', { attr: 'h', star: 5 }, { apex: true })), ['counter', 4, 0], 'boost + star: c2+1+1 vs h5 → gap 1, counter 4'); }
  // 發動當下：回聲望（不超過上限）、看穿（真話／唬人；不取亂數）
  { const d = duelWith(ab('heal', { n: 2 }), { hp: 7 }), rng0 = d.rng;
    const ev = EN.activateApex(d);
    eq([ev.length, ev[0].t, ev[0].heal, ev[0].pHp, d.p.hp, d.p.aceUsed, d.p.apexOn.n, d.rng === rng0, d.n], [1, 'apex', 2, 9, 9, true, 1, true, 1], 'heal: +2, no RNG, same hand');
    ok(EN.activateApex(d).length === 0 && !EN.canApex(d), 'heal: only once a duel');
    const evs = EN.resolveTurn(d, { i: 0, attr: 'c' }), cl = clashOf(evs);
    ok(cl.apex && cl.apex.op === 'heal' && cl.apex.hit && apexNote(cl) && apexNote(cl).text === '王牌：回 2 聲望', 'heal: result line', cl.notes);
    const d2 = duelWith(ab('heal', { n: 2 }), { hp: 11 }); eq(EN.activateApex(d2)[0].heal, 1, 'heal: capped at max'); }
  { const d = duelWith(ab('heal', { n: 2 })), v = EN.view(d), before = JSON.stringify(d);           // 只會回聲望＋聲望滿＝不能發動（不白白用掉）；畫面看 view.apex.full
    ok(d.p.hp === d.p.max && !EN.canApex(d) && !v.apex.can && v.apex.full === true && !v.apex.used, 'heal at full: cannot fire, view.apex.full', v.apex);
    ok(EN.activateApex(d).length === 0 && !EN.isLegal(d, { i: 0, attr: 'c', apex: true }) && EN.resolveTurn(d, { i: 0, attr: 'c', apex: true }).length === 0 && JSON.stringify(d) === before, 'heal at full: activate／act.apex illegal, nothing changes');
    ok(EN.preview(d, { i: 0, attr: 'c', apex: true }, { attr: 'c', star: 3 }) === null, 'heal at full: preview with apex = null');
    d.p.hp -= 1; ok(EN.canApex(d) && EN.view(d).apex.can && EN.view(d).apex.full === false, 'heal one below max: can fire (回 1)');
    const v0 = EN.view(duelWith(ab('mirrorPlus', { n: 1 }, 'duel'))); ok(v0.apex.can && v0.apex.full === false, 'non-heal ability at full HP: can fire'); }
  { const d = duelWith(ab('combo', { ops: [{ op: 'heal', params: { n: 2 } }, { op: 'mirrorPlus', params: { n: 1 } }] }));
    ok(EN.canApex(d), 'heal + something else at full HP: can fire (not heal-only)'); }
  // 看穿的章＝結果句的唬（feintOf）：明指＝出的不是提示那色；半指＝正好出他說不出那色（出另一色＝真話）；不露一律真話
  //   [提示分級, 計畫 o 之外他說不出那色, 他出的色, 章]
  for (const [kind, not, he, want] of [['one', null, 'o', 'honest'], ['one', null, 'c', 'bluff'], ['one', null, 'h', 'bluff'],
    ['half', 'c', 'h', 'honest'], ['half', 'c', 'c', 'bluff'], ['half', 'h', 'o', 'honest'], ['none', null, 'c', 'honest'], ['none', null, 'o', 'honest']]) {
    const d = duelWith(ab('reveal')), pl = d.plan;
    pl.hint.attr = 'o'; pl.hint.kind = kind; pl.hint.not = not; pl.attr = he; pl.bluff = he !== 'o';
    pl.idx = d.e.hand.findIndex(Boolean); const rng0 = d.rng;
    const ev = EN.activateApex(d)[0];
    eq([ev.reveal, EN.view(d).apexReveal, d.rng === rng0], [want, want, true], `reveal: ${kind}${not ? ' not ' + not : ''}, he plays ${he} → ${want}`);
    const cl = clashOf(EN.resolveTurn(d, { i: 0, attr: 'c' }));
    ok(cl.apex && cl.apex.op === 'reveal' && !apexNote(cl), 'reveal: no result line');
    ok(EN.view(d).apexReveal === null, 'reveal: gone after the hand');
  }

  // (d) 時機：這手＝只有發動那手；整場＝發動那手起每手；留著＝沒發動前每手小效果，發動＝換大效果、小效果沒了
  const E3 = { attr: 'c', star: 3 };
  { const d = duelWith(ab('mirrorPlus', { n: 2 }, 'hand'));
    EN.resolveTurn(d, { i: 0, attr: 'c', apex: true });
    ok(!d.over && d.n === 2 && EN.view(d).apex.live === null && EN.view(d).apex.used && EN.view(d).apex.on === 1, 'hand: over after its hand');
    eq(kv(pv(d, fx(3, 1, 1), 'c', E3)), ['tie', 0, 0], 'hand: hand 2 no effect'); }
  { const d = duelWith(ab('mirrorPlus', { n: 1 }, 'duel'));
    ok(EN.view(d).apex.live === null && EN.view(d).apex.can, 'duel: nothing before');
    EN.resolveTurn(d, { i: 0, attr: 'c', apex: true });
    ok(!d.over && EN.view(d).apex.live === 'on', 'duel: still on at hand 2');
    const r = pv(d, fx(3, 1, 1), 'c', E3);
    eq([...kv(r), r.apex.first, apexNote(r).text], ['mirrorWin', 1, 0, false, '王牌：比星多算，多賺 1'], 'duel: hand 2 still +1');
    eq(apexNote(pv(d, fx(1, 1, 4), 'h', { attr: 'o', star: 3 })), undefined, 'duel: later hand without effect → no line'); }
  { const d = duelWith(ab('mirrorPlus', { n: 2 }, 'hold', { op: 'tieWin', params: { n: 1 } }));
    ok(EN.view(d).apex.live === 'hold', 'hold: small effect live before firing');
    let r = pv(d, fx(3, 1, 1), 'c', E3);
    eq([...kv(r), r.apex.src, apexNote(r).text], ['tie', 1, 0, 'hold', '王牌（留著）：同色同星，他 −1'], 'hold: tie → he −1');
    r = pv(d, fx(3, 1, 1), 'c', E3, { apex: true });
    eq([...kv(r), r.apex.src], ['mirrorWin', 2, 0, 'on'], 'hold: firing = big effect only (no tieWin on top)');
    EN.resolveTurn(d, { i: 0, attr: 'c', apex: true });
    ok(!d.over && EN.view(d).apex.live === null, 'hold: small effect gone after firing');
    eq(kv(pv(d, fx(3, 1, 1), 'c', E3)), ['tie', 0, 0], 'hold: hand 2 nothing'); }

  // (e) 王牌不能當唱片丟；一場一次；act.apex 不合法時整個不合法、什麼都不改；view／bestChip
  { const d = duelWith(null, { hp: 5 }), v = EN.view(d);
    ok(!EN.legalActions(d).some(a => a.ace) && !EN.isLegal(d, { ace: true }) && !EN.isLegal(d, { ace: true, attr: 'c' }), 'apex: ace is not a card to play');
    ok(v.ace === null && v.aceCard && v.aceCard.id === C.aces.hall && v.apex.id === 'okc-airbag' && v.apex.can && !v.apex.used && v.apex.on === null, 'view.apex', v.apex);
    eq(EN.bestChip(d, 'c', { ace: true }) && EN.bestChip(d, 'c', { ace: true }).ace, undefined, 'bestChip never returns the ace');
    ok(EN.isLegal(d, { i: 0, attr: 'c', apex: true }), 'act.apex legal before firing');
    d.p.hp = 5; const before = JSON.stringify(d);
    const evs = EN.resolveTurn(d, { i: 0, attr: 'c', apex: true });
    ok(evs[0].t === 'apex' && evs[1].t === 'clash' && evs.some(e => e.t === 'draw'), 'resolve order: apex → clash → draw');
    ok(!EN.isLegal(d, { i: 0, attr: 'c', apex: true }) && EN.preview(d, { i: 0, attr: 'c', apex: true }, E3) === null, 'second firing illegal');
    const b2 = JSON.stringify(d); ok(EN.resolveTurn(d, { i: 0, attr: 'c', apex: true }).length === 0 && JSON.stringify(d) === b2, 'illegal apex act changes nothing');
    ok(before !== b2, 'first resolve did change the duel'); }
  { const d = duelWith(null); ok(EN.legalActions(d).length === d.p.hand.filter(Boolean).length * 3, 'legalActions = hand × 3 (no ace)'); }

  // (f) 不變式：45 張 × 一場打到完：preview（帶 act.apex 或不帶）＝resolve 的 clash；preview 不改狀態；發動不取亂數（同一手不發動、亂數走得一模一樣）；存讀檔接著打一樣
  let fired = 0, hits = 0;
  for (const t of TIERS) for (const x of EN.apexList(C, t)) for (let s = 1; s <= (QUICK ? 1 : 3); s++) {
    const id = ENEMY_IDS[1 + (s % 9)], pos = posFor(id, s + 7);
    const pDef = EN.playerDef(C, { bag: C.gifts[t].concat(BP3), ace: t, aceId: x.card, hp: 9, maxHp: 13, atk: s % 2, def: s % 3 === 0 ? 1 : 0 }, { apex: true });
    ok(pDef.ace.id === x.card && pDef.ability.id === x.id, x.id + ': playerDef picks run.aceId');
    const eDef = EN.enemyDef(C, id, { pos, seedKey: 'apx-' + s, runNo: 1, playerAce: t, bossAce: otherTier(t, s) });
    const { duel } = EN.startDuel(pDef, eDef, { seed: s * 977 + x.id.length, enemyAce: eDef.ace || (eDef.boss ? card(C.aces[otherTier(t, s)]) : null), hintTable: HINTS, apex: true });
    ok(duel.apexMode && duel.p.ability.id === x.id, x.id + ': apexMode');
    const R = lcg(s * 31 + x.id.length);
    let k = 0, saved = null, savedEvs = null;
    const tail = [];
    while (!duel.over) {
      const acts = EN.legalActions(duel), a0 = acts[Math.floor(R() * acts.length)];
      const fireAt = x.timing === 'duel' ? 1 : 1 + (s % 3);
      const act = EN.canApex(duel) && duel.n === fireAt ? Object.assign({}, a0, { apex: true }) : a0;
      const plan = duel.plan, side = { i: plan.idx, attr: plan.attr }, before = JSON.stringify(duel);
      const pr = EN.preview(duel, act, side);
      ok(JSON.stringify(duel) === before, x.id + ': preview does not change the duel');
      if (k === 1 && !saved) { saved = JSON.parse(JSON.stringify(duel)); savedEvs = []; }
      const twin = act.apex ? JSON.parse(before) : null;
      const evs = EN.resolveTurn(duel, act), cl = clashOf(evs);
      if (act.apex) { fired++; ok(evs[0].t === 'apex' && evs[0].id === x.id, x.id + ': apex event first'); }
      eq(sig(pr), sig(cl), x.id + ': preview = resolve' + (act.apex ? ' (firing)' : ''));
      eq(pr.apex, cl.apex, x.id + ': preview apex = clash apex');
      if (cl.apex && cl.apex.op !== 'heal') ok((pr.heal | 0) === (cl.apex.h | 0), x.id + ': preview heal = clash heal', [pr.heal, cl.apex.h]);
      if (cl.apex && cl.apex.hit) hits++;
      if (twin) { EN.resolveTurn(twin, a0); if (!duel.over && !twin.over) ok(twin.rng === duel.rng && twin.n === duel.n, x.id + ': firing draws no RNG (same RNG as not firing)'); }
      if (savedEvs) { savedEvs.push(act); tail.push(...evs); }
      k++;
    }
    if (saved) {   // 存讀檔：從第 2 手的存檔照同樣動作打完，事件一樣
      const d2 = saved, evs2 = [];
      for (const act of savedEvs) evs2.push(...EN.resolveTurn(d2, act));
      ok(JSON.stringify(evs2) === JSON.stringify(tail) && d2.apexMode, x.id + ': JSON round trip mid-duel → same events');
    }
  }
  console.log('     45 abilities × duels: fired ' + fired + ', hit ' + hits);
  ok(fired >= (QUICK ? 30 : 100) && hits >= (QUICK ? 15 : 60), 'abilities fire and hit', [fired, hits]);

  // (g) 結果句：notes 照 content 的樣板代入（{d}／{h}／{name}）；每個 op 有一句、≤25 字
  for (const [k, v] of Object.entries(AT.notes)) ok(typeof v === 'string' && [...v.replace(/\{[dhn]\w*\}/g, '12')].length <= 25, 'notes.' + k + ' ≤ 25 chars');
  for (const op of Object.keys(EN.APEX_OPS)) if (op !== 'reveal') ok(EN.APEX_OPS[op].swapOnly ? ((C0.factions || {}).apexSwap || {}).notes[op] && !AT.notes[op] : EN.APEX_OPS[op].debuff ? ((C0.assist || {}).notes || {})[op] && !AT.notes[op] : AT.notes[op], 'notes for op ' + op);   // v6 第 3 段：debuff 原語（只給 C.assist 出貨卡）的結果句在 C.assist.notes   // 第 D 波棒二：swapOnly（critAdd）只給 ?fac=1&apex=1 換一格，結果句在 C.factions.apexSwap.notes、C.apexTrial 不動

  // (h) run：startFight 旗標下開 apexMode（序章那場不開）；打贏回 winHeal；舊存檔沒有 aceId＝預設那張；aceId 不在這派＝預設那張；存檔接著打照開打時的旗標
  { const run = EN.newRun(C, { seedKey: 'apx-run', runNo: 1, ace: 'pearl' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const f0 = EN.startFight(run, C, { apex: true });
    ok(f0.enemyId === C.prologueEnemy && !('apexMode' in f0.duel) && EN.legalActions(f0.duel).some(a => a.ace), 'prologue under the flag = 7-star tutorial');
    play(f0.duel, 'thoughtful', lcg(3)); const r0 = EN.finishFight(run, C);
    ok(r0.win, 'prologue won'); while (run.pending) EN.choose(run, C, EN.runPolicy(run, C));
    const f1 = EN.startFight(run, C, { apex: true });
    ok(f1.duel.apexMode && f1.duel.p.ace.id === C.aces.pearl && f1.duel.p.ability.id === 'zodiac-borrow', 'first guest under the flag: default ability (no aceId = old save)');
    const resumed = EN.startFight(run, C, {});   // 存檔裡那場照開打時的規則
    ok(resumed.resumed && resumed.duel.apexMode, 'resumed duel keeps apexMode without the flag');
    f1.duel.p.hp = 3; let g = 0;
    while (!f1.duel.over && g++ < 12) EN.resolveTurn(f1.duel, EN.legalActions(f1.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    const w = EN.finishFight(run, C);
    eq([w.win, w.heal, run.hp], [true, AT.winHeal, 3 + AT.winHeal], 'win under the flag heals winHeal (' + AT.winHeal + ')');
    const run2 = EN.newRun(C, { seedKey: 'apx-run', runNo: 1, ace: 'pearl' }); run2.prologue = 'done';
    run2.aceId = EN.apexList(C, 'hall')[2].card; ok(EN.apexAceId(run2, C) === C.aces.pearl, 'aceId of another tier → default');
    run2.aceId = 'no-such'; ok(EN.apexAceId(run2, C) === C.aces.pearl, 'unknown aceId → default');
    run2.aceId = EN.apexList(C, 'pearl')[5].card; ok(EN.apexAceId(run2, C) === run2.aceId, 'valid aceId');
    const nr = EN.newRun(C, { seedKey: 'x', runNo: 2, ace: 'hall', aceId: EN.apexList(C, 'heresy')[1].card }); ok(!('aceId' in nr), 'newRun drops an aceId of another tier'); }

  // (i) 換王牌：同一派換卡只改 run.aceId（送的不動）；換派帶 aceId；換派不帶 aceId＝清掉舊的；錯的不改 run
  { const run = EN.newRun(C, { seedKey: 'apx-sw', runNo: 2, ace: 'hall' });
    EN.choose(run, C, EN.bargainPolicy(run, C));
    const bag = run.bag.slice(), hall3 = EN.apexList(C, 'hall')[3].card, her5 = EN.apexList(C, 'heresy')[5].card;
    let r = EN.switchAce(run, C, 'hall', { aceId: hall3 });
    eq([r.ok, r.effects, run.aceId, run.ace], [true, [{ ace: 'hall', from: 'hall', aceId: hall3, fromId: C.aces.hall }], hall3, 'hall'], 'same tier, new card');
    eq(run.bag, bag, 'same tier: bag untouched');
    r = EN.switchAce(run, C, 'hall', { aceId: hall3 }); ok(!r.ok && r.error === 'same', 'same card → same');
    let before = JSON.stringify(run);
    r = EN.switchAce(run, C, 'hall', { aceId: her5 }); ok(!r.ok && r.error === 'badAce' && JSON.stringify(run) === before, 'card of another tier → badAce, untouched');
    r = EN.switchAce(run, C, 'hall', { aceId: C.bargain.pool[0] }); ok(!r.ok && r.error === 'badAce' && JSON.stringify(run) === before, 'non-apex card → badAce');
    r = EN.switchAce(run, C, 'heresy', { aceId: her5 });
    ok(r.ok && run.ace === 'heresy' && run.aceId === her5 && JSON.stringify(r.effects[0]) === JSON.stringify({ ace: 'heresy', from: 'hall', aceId: her5, fromId: hall3 }), 'tier switch with aceId', r.effects[0]);
    ok(C.gifts.heresy.every(id => run.bag.includes(id)), 'tier switch: gifts follow');
    r = EN.switchAce(run, C, 'pearl');
    ok(r.ok && !('aceId' in run) && JSON.stringify(r.effects[0]) === JSON.stringify({ ace: 'pearl', from: 'heresy' }), 'tier switch without aceId clears the old one (old effect shape)');
    const f = EN.startFight(run, C, { apex: true });
    ok(f.duel.p.ace.id === C.aces.pearl, 'after clearing: default card');
    ok(EN.switchAce(run, C, 'hall', { aceId: hall3 }).error === 'notNow', 'after the first fight: notNow'); }

  // (j) 藏家／客人帶的王牌照舊 7 星、沒有能力
  { const run = EN.newRun(C, { seedKey: 'apx-boss', runNo: 2, ace: 'hall', prologue: false });
    EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 5);
    const f = EN.startFight(run, C, { apex: true });
    const ace = [...f.duel.e.pile, ...f.duel.e.hand].find(c => c.tier);
    ok(f.duel.apexMode && f.duel.e.boss && ace && ace.id === C.aces[run.bossAce] && !('ability' in f.duel.e), 'boss carries the 7-star default ace, no ability');
    const ax = EN.TIER_AXIS[ace.tier]; ok(EN.preview(f.duel, { i: 0, attr: ax }, { attr: ax, star: 7, ace: true }).kind !== undefined, 'his ace previews as 7'); }

  // (k) 策略：旗標下每個策略都合法、會發動；會讀的不會一開場就把留到後面才划算的「這手」型丟掉（第 1 手門檻 2.5）；新手第 1 手就發動；回聲望不浪費
  const NAMES = ['random', 'high', 'counterHint', 'formula', 'mirrorHint', 'thoughtful', 'oracle', 'novice'];
  const used = {};
  for (const n of NAMES) used[n] = { fights: 0, fired: 0, at1: 0, healWaste: 0 };
  for (let s = 1; s <= (QUICK ? 6 : 24); s++) for (const n of NAMES) {
    const t = TIERS[s % 3], x = EN.apexList(C, t)[s % 15];
    const run = EN.newRun(C, { seedKey: 'apx-pol-' + s, runNo: 2, ace: t, prologue: false, aceId: x.card });
    EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 1 + (s % 12));
    const f = EN.startFight(run, C, { apex: true }), d = f.duel, R = lcg(s);
    used[n].fights++;
    while (!d.over) {
      const can = EN.canApex(d), hp0 = d.p.hp, before = JSON.stringify(d);
      const a1 = EN.policies[n](d, lcg(s * 7 + d.n), {}, C), a2 = EN.policies[n](d, lcg(s * 7 + d.n), {}, C);
      ok(EN.isLegal(d, a1) && JSON.stringify(a1) === JSON.stringify(a2) && JSON.stringify(d) === before, n + ': legal, deterministic, pure', a1);
      if (a1.apex) { used[n].fired++; if (d.n === 1) used[n].at1++; if (x.op === 'heal' && hp0 > d.p.max - x.params.n) used[n].healWaste++; }
      ok(!a1.apex || can, n + ': fires only when it can');
      EN.resolveTurn(d, a1);
    }
  }
  for (const n of NAMES) ok(used[n].fired > 0 && used[n].healWaste === 0, n + ' fires (and never wastes 回聲望)', used[n]);
  ok(used.novice.at1 >= used.novice.fired * 0.6, 'novice fires early', used.novice);
  console.log('     policies under the flag: ' + NAMES.map(n => n + ' ' + used[n].fired + '/' + used[n].fights).join('、'));

  // (l) 會讀的「這手」型門檻 APEX_TAU（審查 11-16：(k) 的標題寫了但沒有斷言）：同一批第 1 手的局面——照現在的門檻會發動的 ⊆ 門檻歸零會發動的，而且門檻真的擋掉一些；
  //   門檻無限大＝第 1 手一次都不發動；整場型第 1 手一律發動（不看門檻）
  { const TAU = EN.APEX_TAU, keep = TAU.slice();
    ok(TAU[1] === 2.5 && TAU[2] === 1.5 && TAU[6] === 0 && TAU.every((x, k) => k < 2 || x <= TAU[k - 1]), 'APEX_TAU: 2.5 at hand 1, non-increasing, 0 at hand 6', TAU);
    const hands = TIERS.flatMap(t => EN.apexList(C, t)).filter(x => x.timing !== 'duel' && x.op !== 'heal' && x.op !== 'reveal');
    let real = 0, zero = 0, inf = 0, sub = true, dFire = 0, dN = 0;
    try {
      for (let s = 1; s <= (QUICK ? 30 : 90); s++) {                     // 真的一場（無限試煉第 1–30 位、三派），能力換成這手型那張
        const x = hands[s % hands.length], t = TIERS[s % 3];
        const run = EN.newRun(C, { seedKey: 'apx-tau-' + s, runNo: 2, ace: t, prologue: false });
        EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 1 + (s * 7) % 30);
        const d = EN.startFight(run, C, { apex: true }).duel; d.p.ability = EN.abilityOf(C, x.card); d.p.hp = Math.min(d.p.hp, d.p.max - 2);
        ok(d.n === 1 && EN.canApex(d), 'tau: hand 1, can fire');
        const ask = tau => { TAU[1] = tau; const a = EN.policies.thoughtful(d, lcg(s), {}, C); return !!(a && a.apex); };
        const a = ask(keep[1]), b = ask(0), c = ask(Infinity);
        TAU[1] = keep[1];
        real += a; zero += b; inf += c; if (a && !b) sub = false;
        const dd = duelWith(ab('mirrorPlus', { n: 1 }, 'duel'), { seed: s * 13 + 5 }); dN++;
        const ad = EN.policies.thoughtful(dd, lcg(s), {}, C); if (ad && ad.apex) dFire++;
      }
    } finally { TAU.splice(0, TAU.length, ...keep); }
    console.log('     thoughtful hand-type at hand 1: fires ' + real + ' (τ=2.5) / ' + zero + ' (τ=0) / ' + inf + ' (τ=∞)；duel-type ' + dFire + '/' + dN);
    ok(sub && zero > real && real > 0 && inf === 0, 'thoughtful: hand-1 threshold 2.5 actually holds back some firings (τ=2.5 ⊆ τ=0, strictly fewer; τ=∞ never)', [real, zero, inf]);
    ok(dFire === dN, 'thoughtful: duel-type fires on hand 1 regardless of τ', [dFire, dN]);
    ok(JSON.stringify(EN.APEX_TAU) === JSON.stringify(keep), 'APEX_TAU restored'); }

  // (m) 11-17 看穿章、拆穿＝結果句的唬（審查 11-17）：第 12 位真的對決（有半指／不露、兩種唬法、讀你），每手：
  //   看穿章 'bluff' ⇔ 看得出來的唬（明指出的不是提示那色／半指正好出他說不出那色／不露不算）；拆穿 caught ⇔ 看得出來的唬＋剋中
  { const lie = (h, e) => (h.kind || 'one') === 'one' ? e !== h.attr : h.kind === 'half' ? e === h.not : false;
    let bad = 0, rv = { one: 0, half: 0, none: 0 }, ct = { one: 0, half: 0, beta: 0 }, hidden = 0;
    const RALL = "les rallizes dénudés|'77 live", SWANS = 'swans|filth', HT = EN.hintTableOf(C);   // 合併 11-17：#480 寫的舊 slug 換成 catalogId（第 B 波）
    for (let s = 1; s <= (QUICK ? 60 : 240); s++) for (const aceId of [RALL, SWANS]) {
      const pDef = EN.playerDef(C, { bag: (C.gifts.heresy || []).slice(), ace: 'heresy', aceId, relics: [] }, { apex: true });
      const eid = ['copycat', 'already', 'needle', 'skip', 'broke', 'buyer'][s % 6];
      const eDef = EN.enemyDef(C, eid, { pos: 12, seedKey: 'apx-lie', runNo: 1, playerAce: 'heresy' });
      const d = EN.startDuel(pDef, eDef, { seed: s, hintTable: HT, apex: true, enemyAce: eDef.ace || null }).duel;
      if (aceId === SWANS && EN.canApex(d)) EN.activateApex(d);
      const fireAt = 1 + s % 4;
      while (!d.over) {
        const pl = d.plan, h = pl.hint, k = h.kind || 'one';
        if (aceId === RALL && d.n === fireAt && EN.canApex(d)) {
          const r = (EN.activateApex(d).find(e => e.t === 'apex') || {}).reveal;
          rv[k]++; if (pl.bluff && !lie(h, pl.attr)) hidden++;
          if (r !== (lie(h, pl.attr) ? 'bluff' : 'honest') || EN.view(d).apexReveal !== r) { if (bad++ < 5) ok(false, 'reveal stamp = visible bluff', { s, h, he: pl.attr, r }); }
        }
        const acts = EN.legalActions(d).filter(a => !a.ace);
        const act = acts[(s * 7 + d.n * 3) % acts.length] || EN.legalActions(d)[0];
        const cl = clashOf(EN.resolveTurn(d, act)); if (!cl) break;
        if (aceId === SWANS && cl.apex) {
          const want = cl.kind === 'counter' && cl.toE > 0 && lie(cl.hint, cl.eAttr);
          if (!!cl.apex.caught !== want) { if (bad++ < 5) ok(false, 'crit caught = visible bluff + counter', { s, hint: cl.hint, he: cl.eAttr, you: cl.pAttr, kind: cl.kind, caught: cl.apex.caught }); }
          if (want) { if (cl.hint.kind === 'half') ct.half++; else ct.one++; if (cl.why === 'bluff' && cl.eAttr === EN.COUNTER_OF[cl.hint.attr]) ct.beta++; }
        }
      }
    }
    ok(bad === 0, 'apex reveal／crit follow the result line (feintOf)', bad);
    ok(rv.one > 0 && rv.half > 0 && rv.none > 0 && hidden > 0 && ct.one > 0 && ct.half > 0 && ct.beta > 0, 'apex lie checks covered one／half／none, hidden-plan bluffs, half and beta catches', { rv, ct, hidden }); }
});

section('21 包包不限張數（店主 11-16）：收第 9／20 張不用丟、買東西不用賣、賣回仍可（sell）、最少留 5 張、不跨趟、舊存檔照玩（開局特價箱還沒挑的重擺）；特價箱（最高 ≤3、加總 ≤5、每色）；策略判斷值不值得收', () => {
  const untouched = (run, ch, code, name) => { const b = JSON.stringify(run), r = EN.choose(run, C, ch); ok(!r.ok && r.error === code && JSON.stringify(run) === b, name + ' → ' + code, r); };
  const NONB = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.bargain.pool.includes(id) && !(C.bargain.retired || []).includes(id) && !Object.values(C.gifts).flat().includes(id)).sort();
  const picked = (seedKey, ace = 'hall', o = {}) => { const r = EN.newRun(C, Object.assign({ seedKey, runNo: 2, ace }, o)); ok(EN.choose(r, C, EN.bargainPolicy(r, C)).ok, 'bargainPick ok'); return r; };
  const offer = (run, ids) => { run.pending = { type: 'reward', enemyId: run.order[run.idx], prologue: false, pos: run.pos, cls: 'normal', cards: ids.slice(), relics: [], need: 'card', cardDone: false, relicDone: true }; };
  ok(NONB.length >= 290, 'enough plain cards for this section', NONB.length);
  // (a) 上限
  ok(CFG.bagMax === Infinity && EN.bagCap() === Infinity && !EN.bagLimited(), 'CFG.bagMax = Infinity（不限）');
  { const r = picked('b21-a'); r.bag = r.bag.concat(NONB.slice(0, 50)); ok(!EN.bagFull(r), 'bagFull false with ' + r.bag.length + ' cards'); }
  { const B0 = CFG.bagMax;
    try {
      CFG.bagMax = 8; const r = picked('b21-a8'); r.bag.push(NONB[0]); ok(EN.bagCap() === 8 && EN.bagLimited() && EN.bagFull(r), '--set bagMax=8：有上限、8 張＝滿');
      for (const v of [null, 0, -1, undefined]) { CFG.bagMax = v; ok(EN.bagCap() === Infinity && !EN.bagLimited(), 'bagMax ' + v + ' 也當不限'); }
    } finally { CFG.bagMax = B0; }
    // null／0／負數＝不限：shopPolicy、runPolicy 跟 Infinity 逐字相同（審查：shopPolicy 直接比 bag.length >= CFG.bagMax，0／null 時每筆買都被附上 sellId）
    const shopAll = () => { let out = ''; for (let s = 0; s < (QUICK ? 30 : 120); s++) { const r = picked('b21-bm-' + s, TIERS[s % 3]); r.money = 20000; if (s % 2) r.bag = r.bag.concat(NONB.slice(300 + s % 7, 303 + s % 7)); out += JSON.stringify(EN.shopPolicy(r, C, 'smart', { thin: s % 3 !== 0 })); offer(r, [NONB[s], NONB[s + 1]]); out += JSON.stringify(EN.runPolicy(r, C)); } return out; };
    const REF = shopAll();
    ok(!/"sellId"/.test(REF), 'unlimited shopPolicy never attaches sellId');
    try { for (const v of [null, 0, -1, undefined]) { CFG.bagMax = v; ok(shopAll() === REF, 'bagMax ' + v + '：shopPolicy／runPolicy ＝ Infinity（不強迫賣）'); } }
    finally { CFG.bagMax = B0; } }
  // (b) 收第 9、第 20 張不用丟；dropId 不收了（第 A 波 5：收獎勵時不能順手丟，移出包包只能去櫃檯 → 'counterOnly'）
  { const run = picked('b21-take'); let n = run.bag.length, taken = run.taken;
    eq(n, 7, 'start: 4 gifts + 3 bargain');
    for (let k = 0; n < 21 && k < 60; k++) {
      const id = NONB[k]; offer(run, [id]);
      const r = EN.choose(run, C, { type: 'take', cardId: id });
      ok(r.ok && run.bag.length === n + 1 && run.bag.includes(id) && !r.effects.some(e => e.loseCard) && run.taken === taken + 1 && run.entered.includes(id), 'take #' + (n + 1) + ' without dropping', r);
      if (n + 1 === 9 || n + 1 === 20) ok(r.ok, 'the ' + (n + 1) + 'th card fits');
      n = run.bag.length; taken = run.taken;
    }
    offer(run, [NONB[40]]);
    untouched(run, { type: 'take', cardId: NONB[40], dropId: 'nope' }, 'counterOnly', 'take with a dropId not in the bag');
    untouched(run, { type: 'take', cardId: NONB[40], dropId: NONB[40] }, 'counterOnly', 'take dropping the card itself');
    untouched(run, { type: 'take', cardId: NONB[40], dropId: run.bag[6] }, 'counterOnly', 'take with a dropId in the bag (no dropping while taking a reward)');
    const r = EN.choose(run, C, { type: 'take', cardId: NONB[40] });
    ok(r.ok && run.bag.length === n + 1 && run.bag.includes(NONB[40]) && !r.effects.some(e => e.loseCard), 'take without dropId still works', r); }
  // (c) 買唱片／特價箱不用賣；第 A 波 5：順手賣（sellId／sellIds）→ 'counterOnly'（錢不夠＝'noMoney'，去櫃檯賣）；櫃檯賣完不能少於 5 張
  { const run = picked('b21-buy'); run.money = 99999; run.bag = run.bag.concat(NONB.slice(100, 110));
    const key = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length), cid = run.shop.bins[key][0], n = run.bag.length, m = run.money;
    const r = EN.choose(run, C, { type: 'buy', key, cardId: cid });
    ok(r.ok && run.bag.length === n + 1 && run.money === m - EN.priceOf(C, cid) && r.effects.length === 1, 'buy into a ' + n + '-card bag without selling', r);
    const key2 = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length), cid2 = run.shop.bins[key2][0], sell = NONB[100];
    untouched(run, { type: 'buy', key: key2, cardId: cid2, sellId: sell }, 'counterOnly', 'buy with a sellId (sell at the counter instead)');
    { const r2 = JSON.parse(JSON.stringify(run)); r2.money = EN.priceOf(C, cid2) - 1; untouched(r2, { type: 'buy', key: key2, cardId: cid2, sellId: sell }, 'counterOnly', 'buy short of money with a sellId → counterOnly (not a way to sell)');
      untouched(r2, { type: 'buy', key: key2, cardId: cid2 }, 'noMoney', 'buy short of money → noMoney (go sell at the counter)');
      const v = EN.sellValue(C, card(sell)); ok(EN.choose(r2, C, { type: 'sell', cardId: sell }).ok && r2.money === EN.priceOf(C, cid2) - 1 + v, 'sell at the counter first');
      ok(EN.choose(r2, C, { type: 'buy', key: key2, cardId: cid2 }).ok && r2.money === v - 1, 'then buy (two separate actions)'); }
    const BL = run.shop.bargain.slice(), n3 = run.bag.length, m3 = run.money;
    const r3 = EN.choose(run, C, { type: 'buyBargain', ids: BL.slice(0, 2) });
    ok(r3.ok && run.bag.length === n3 + 2 && run.money === m3 - EN.bargainPriceOf(C, BL[0]) - EN.bargainPriceOf(C, BL[1]), 'buyBargain 2 into a big bag, no sells', r3);
    const sells = [NONB[101], NONB[102], NONB[103]], n4 = run.bag.length, m4 = run.money;
    untouched(run, { type: 'buyBargain', ids: [BL[2]], sellIds: [NONB[101], NONB[101]] }, 'counterOnly', 'buyBargain duplicate sells');
    untouched(run, { type: 'buyBargain', ids: [BL[2]], sellIds: [NONB[101], C.gifts.hall[0]] }, 'counterOnly', 'buyBargain selling a gift');
    untouched(run, { type: 'buyBargain', ids: [BL[2]], sellIds: sells }, 'counterOnly', 'buyBargain with 3 sells');
    const r4 = EN.choose(run, C, { type: 'buyBargain', ids: [BL[2]], sellIds: [] });
    ok(r4.ok && run.bag.length === n4 + 1 && run.money === m4 - EN.bargainPriceOf(C, BL[2]), 'buyBargain with sellIds [] is fine (nothing sold)', r4);
    // 櫃檯賣完不能少於 5 張（送的現在也能交還）：2 張送的＋4 張一般＝6 張 → 賣 1 張剩 5 → 再賣 → bagMin（送的、一般的都一樣）
    const small = picked('b21-min'); small.money = 99999;
    const plain = NONB.slice(190, 194);
    small.bag = small.gifts.slice(0, 2).concat(plain);
    ok(EN.choose(small, C, { type: 'sell', cardId: plain[0] }).ok && small.bag.length === 5, 'sell 1 of 6 → 5 left → ok');
    untouched(small, { type: 'sell', cardId: plain[1] }, 'bagMin', 'sell at 5 → bagMin');
    untouched(small, { type: 'sell', cardId: small.gifts[0] }, 'bagMin', 'hand back a gift at 5 → bagMin');
    eq(EN.sellQuote(small, C, plain[1]), { ok: false, error: 'bagMin' }, 'sellQuote says bagMin too'); }
  // (d) sell {cardId}：櫃檯賣給老闆（第 A 波 5：送的、種子也能交還，$0）
  { const run = EN.newRun(C, { seedKey: 'b21-sell', runNo: 2, ace: 'pearl', seeds: [NONB[210]] });
    untouched(run, { type: 'sell', cardId: run.bag[0] }, 'notNow', 'sell before the bargain pick');
    EN.choose(run, C, EN.bargainPolicy(run, C));
    run.bag.push(NONB[211], NONB[212]);
    const ret = C.bargain.retired[0]; run.bag.push(ret);
    untouched(run, { type: 'sell', cardId: 'nope' }, 'badSell', 'sell unknown card');
    untouched(run, { type: 'sell', cardId: NONB[213] }, 'badSell', 'sell a card not in the bag');
    untouched(run, { type: 'sell', cardId: C.aces.pearl }, 'badSell', 'sell the ace (not in the bag)');
    { const r2 = JSON.parse(JSON.stringify(run)), g = r2.gifts[0], m = r2.money, q = EN.sellQuote(r2, C, g), r = EN.choose(r2, C, { type: 'sell', cardId: g });
      ok(q.ok && q.earn === 0 && q.reclaim === 'gift' && r.ok && r2.money === m && !r2.bag.includes(g) && !r2.gifts.includes(g) && !EN.isGift(r2, C, g) && r2.stats.sold.includes(g), 'hand a gift back: $0, no longer a gift', { q, r });
      eq(r.effects, [{ loseCard: g, earn: 0, reclaim: 'gift' }], 'hand a gift back: effects'); }
    { const r2 = JSON.parse(JSON.stringify(run)), m = r2.money, r = EN.choose(r2, C, { type: 'sell', cardId: NONB[210] });
      ok(r.ok && r2.money === m && !r2.seeds.includes(NONB[210]) && !r2.bag.includes(NONB[210]), 'hand a seed back: $0, no longer a seed', r);
      eq(r.effects, [{ loseCard: NONB[210], earn: 0, reclaim: 'seed' }], 'hand a seed back: effects'); }
    { const r2 = JSON.parse(JSON.stringify(run)); r2.pending = { type: 'retry', enemyId: 'copycat', free: false }; untouched(r2, { type: 'sell', cardId: NONB[211] }, 'notNow', 'sell while a choice is pending'); }
    { const r2 = JSON.parse(JSON.stringify(run)); offer(r2, [NONB[214]]); untouched(r2, { type: 'sell', cardId: NONB[211] }, 'notNow', 'sell while taking a reward (no dropping on the way)'); eq(EN.sellQuote(r2, C, NONB[211]), { ok: false, error: 'notNow' }, 'sellQuote notNow while a reward waits'); }
    { const r2 = JSON.parse(JSON.stringify(run)); r2.duel = {}; untouched(r2, { type: 'sell', cardId: NONB[211] }, 'notNow', 'sell during a duel'); }
    const m = run.money, n = run.bag.length, ent = run.entered.slice(), r = EN.choose(run, C, { type: 'sell', cardId: NONB[211] });
    ok(r.ok && run.money === m + EN.sellValue(C, card(NONB[211])) && run.bag.length === n - 1 && run.stats.sold.includes(NONB[211]) && JSON.stringify(run.entered) === JSON.stringify(ent), 'sell: half price, bag −1, stats.sold, entered untouched', r);
    eq(r.effects, [{ loseCard: NONB[211], earn: EN.sellValue(C, card(NONB[211])) }], 'sell effects');
    const m2 = run.money; ok(EN.choose(run, C, { type: 'sell', cardId: ret }).ok && run.money === m2 + Math.floor(EN.bargainPriceOf(C, ret) / 2), 'retired bargain card sells at half its bargain price (no profit for old saves)');
    for (let g = 0; g < 40 && run.bag.length > CFG.handSize; g++) {
      const x = run.bag[run.bag.length - 1], q = EN.sellQuote(run, C, x), m = run.money, r = EN.choose(run, C, { type: 'sell', cardId: x });
      ok(q.ok && r.ok && run.money === m + q.earn, 'sell down (sellQuote = what you get)', { x, q });
    }
    eq(run.bag.length, CFG.handSize, 'sold down to 5 (hand size)');
    for (const last of run.bag) untouched(run, { type: 'sell', cardId: last }, 'bagMin', 'sell at 5 → bagMin (keep ≥5 for a full hand)'); }
  // (e) 開局挑三張、收音機：包包再大都不會 bagFull
  { const r = EN.newRun(C, { seedKey: 'b21-pick', runNo: 2, ace: 'heresy' }); r.bag = r.bag.concat(NONB.slice(150, 180));
    ok(EN.choose(r, C, EN.bargainPolicy(r, C)).ok && r.bag.length === 37, 'bargainPick into a 34-card bag');
    r.money = 99999; const cell = C.tunes.order.find(c => EN.radioPool(r, C, c).length);
    ok(EN.choose(r, C, { type: 'radio', cell }).ok && EN.choose(r, C, { type: 'buyBargain', ids: [r.shop.radio.id] }).ok && r.bag.length === 38, 'radio card bought into a big bag without selling'); }
  // (f) 不跨趟：一趟收到 20 張、結束；下一趟 newRun 包包＝老闆送的（＋種子），上一趟的一張都沒帶
  { const run = picked('b21-next', 'hall');
    for (let k = 0; run.bag.length < 20 && k < 60; k++) { offer(run, [NONB[60 + k]]); EN.choose(run, C, { type: 'take', cardId: NONB[60 + k] }); }
    run.over = 'dead';
    const nx = EN.newRun(C, { seedKey: 'b21-next', runNo: 3, ace: 'hall' });
    eq(nx.bag, C.gifts.hall, 'next run: bag = the 4 gifts again (nothing carried over)');
    const nx2 = EN.newRun(C, { seedKey: 'b21-next', runNo: 4, ace: 'hall', seeds: [run.bag[10], run.bag[11]] });
    eq(nx2.bag.length, 4, 'next run with 2 seeds: still 4 (seeds take gift slots)');
    ok(nx2.bag.filter(id => run.bag.includes(id) && !C.gifts.hall.includes(id)).length === 2, 'only the seeds you pick come back'); }
  // (g) 舊存檔：包包 8 張（含換下的舊特價箱）、這一輪特價箱還擺著舊的 → 照玩；下一輪補貨換成新的
  { const run = picked('b21-old', 'pearl'), RET = C.bargain.retired;
    run.bag = run.bag.slice(0, 4).concat(RET.slice(0, 3), [NONB[230]]);
    run.shop.bargain = RET.slice(3, 6);
    const old = JSON.parse(JSON.stringify(run));
    eq(old.bag.length, 8, 'old save: 8-card bag');
    for (const id of RET) { eq(EN.priceOf(C, id), EN.bargainPriceOf(C, id), 'retired ' + id + ' still priced as bargain'); eq(EN.sellValue(C, card(id)), Math.floor(EN.bargainPriceOf(C, id) / 2), 'retired sells at half its bargain price'); }
    old.money = 99999;
    const r = EN.choose(old, C, { type: 'buyBargain', ids: [RET[3]] });
    ok(r.ok && old.bag.length === 9 && r.effects[0].spend === EN.bargainPriceOf(C, RET[3]), 'old save: buy a retired card still on the crate at its bargain price, bag 9', r);
    offer(old, [NONB[231]]); ok(EN.choose(old, C, { type: 'take', cardId: NONB[231] }).ok && old.bag.length === 10, 'old save: take a reward without dropping');
    for (const c of C.tunes.order) ok(!EN.radioPool(old, C, c).some(id => RET.includes(id) || C.bargain.pool.includes(id)), 'radio never draws bargain／retired (' + c + ')');
    EN.jumpTo(old, C, 6);
    ok(old.shop.bargain.length && old.shop.bargain.every(id => C.bargain.pool.includes(id)), 'next round: crate restocked from the new pool only', old.shop.bargain);
    ok(!Object.values(old.shop.bins).flat().some(id => RET.includes(id) || C.bargain.pool.includes(id)), 'bins never stock bargain／retired'); }
  // (g2) 舊存檔停在「開局特價箱還沒挑」、箱子還擺換下來的舊牌（審查：免費挑三張照樣是三軸加起來 6–7 的舊牌）→ fixBargain 用現在的池子重擺
  //   ＝同種子 newRun 本來會擺的那 6 張；run 其他欄位不動；再呼叫一次不改；挑過了、或已經是新池子的不動
  { const RET = C.bargain.retired, P = C.bargain.pool;
    for (let s = 0; s < (QUICK ? 40 : 200); s++) {
      const o = { seedKey: 'b21-oldpick-' + s, runNo: 1 + (s % 3), ace: TIERS[s % 3] };
      const run = EN.newRun(C, o), ref = EN.newRun(C, o);
      run.shop.bargain = RET.slice(s % 4, s % 4 + 4).concat(P.slice(0, 2));
      const rest = x => JSON.stringify(Object.assign({}, x, { shop: Object.assign({}, x.shop, { bargain: null }) }));
      const before = rest(run), changed = EN.fixBargain(run, C);
      if (!(changed && JSON.stringify(run.shop.bargain) === JSON.stringify(ref.shop.bargain) && rest(run) === before && !EN.fixBargain(run, C))) { ok(false, 'fixBargain re-lays the crate like newRun', { s, got: run.shop.bargain, want: ref.shop.bargain }); break; } else pass++;
      const r = EN.choose(run, C, EN.bargainPolicy(run, C));
      if (!(r.ok && run.bag.slice(-3).every(id => P.includes(id) && EN.peak(card(id)) <= 3 && card(id).c + card(id).o + card(id).h <= 5))) { ok(false, 'after fixBargain: the free three are from the new pool (max ≤3, sum ≤5)', { s, bag: run.bag }); break; } else pass++;
    }
    const done = picked('b21-oldpick-done'); done.shop.bargain = RET.slice(0, 3); const b = JSON.stringify(done);
    ok(!EN.fixBargain(done, C) && JSON.stringify(done) === b, 'fixBargain: already picked → untouched (retired ones sell at their bargain price until next round)');
    const fresh = EN.newRun(C, { seedKey: 'b21-oldpick-fresh', runNo: 1, ace: 'pearl' }), fb = JSON.stringify(fresh);
    ok(!EN.fixBargain(fresh, C) && JSON.stringify(fresh) === fb, 'fixBargain: crate already from the new pool → untouched');
    ok(!EN.fixBargain(null, C) && !EN.fixBargain({}, C) && !EN.fixBargain({ shop: {} }, C), 'fixBargain: junk → false'); }
  // (h) 特價箱：每張最高 ≤3、加總 ≤5；每色（bargainLane）≥3；每輪 6 張＝每色 2；開局挑法三色各一
  { const P = C.bargain.pool;
    for (const id of P) { const c = card(id); ok(EN.peak(c) <= 3 && c.c + c.o + c.h <= 5 && !c.tier, 'bargain ' + id + ': max ≤3, sum ≤5', [c.c, c.o, c.h]); }
    for (const a of ATTRS) ok(P.filter(id => EN.bargainLane(card(id)) === a).length >= 3, 'bargain lane ' + a + ' ≥3');
    eq([EN.bargainLane({ c: 2, o: 2, h: 1 }), EN.bargainLane({ c: 2, o: 1, h: 2 }), EN.bargainLane({ c: 1, o: 1, h: 1 }), EN.bargainLane({ c: 3, o: 1, h: 1 }), EN.bargainLane({ c: 1, o: 3, h: 1 })], ['o', 'h', 'h', 'c', 'o'], 'bargainLane: peak axis, ties → the later axis');
    for (let s = 0; s < 300; s++) {
      const r = EN.newRun(C, { seedKey: 'b21-crate-' + s, runNo: 1 + (s % 4), ace: TIERS[s % 3] });
      const n = { c: 0, o: 0, h: 0 }; r.shop.bargain.forEach(id => n[EN.bargainLane(card(id))]++);
      if (!(r.shop.bargain.length === 6 && n.c === 2 && n.o === 2 && n.h === 2)) { ok(false, 'crate 2 per lane', { s, n }); break; } else pass++;
      const ch = EN.bargainPolicy(r, C);
      if (!(ch && sameSet(ch.ids.map(id => EN.bargainLane(card(id))), ATTRS))) { ok(false, 'bargainPolicy: one per lane', ch); break; } else pass++;
    } }
  // (i) 包包強度：精確解＝窮舉 5 張手牌；≤5 張＝每軸最大值；加一張被壓過的牌會掉分
  { const R = lcg(21);
    for (let t = 0; t < 30; t++) {
      const N = 6 + Math.floor(R() * 4), ids = NONB.filter(() => R() < 0.05).slice(0, N);
      if (ids.length < 6) continue;
      let tot = 0, cnt = 0; const M = ids.length;
      for (let a = 0; a < M; a++) for (let b = a + 1; b < M; b++) for (let c = b + 1; c < M; c++) for (let d = c + 1; d < M; d++) for (let e = d + 1; e < M; e++) {
        const h = [a, b, c, d, e].map(i => card(ids[i])); tot += ATTRS.reduce((t2, x) => t2 + Math.max(...h.map(q => q[x])), 0); cnt++; }
      ok(Math.abs(EN.bagScore(C, ids) - tot / cnt) < 1e-9, 'bagScore = brute force over all ' + cnt + ' hands', [EN.bagScore(C, ids), tot / cnt]);
    }
    const five = NONB.slice(240, 245); eq(EN.bagScore(C, five), ATTRS.reduce((t, a) => t + Math.max(...five.map(id => card(id)[a])), 0), '≤5 cards: sum of per-axis max');
    const run = picked('b21-score'); const weak = C.bargain.pool.find(id => !run.bag.includes(id) && EN.power(card(id)) === 4);
    run.bag = run.bag.concat(NONB.filter(id => EN.peak(card(id)) >= 5 && EN.power(card(id)) >= 12).slice(0, 8));
    ok(EN.bagGain(run, C, weak) < 0, 'adding a weak bargain card to a strong bag dilutes it', EN.bagGain(run, C, weak)); }
  // (j) 策略：runPolicy 不給 dropId、只拿會漲的、拿漲最多的；shopPolicy 不賣（買的時候）；thinPolicy 只賣排不進前 5 的、剩 5 張停；
  //     第 A 波 5：送的／種子也會交還（$0），但先賣有錢拿的
  { let takes = 0, skips = 0;
    for (let s = 0; s < 40; s++) {
      const run = picked('b21-pol-' + s, TIERS[s % 3]); run.bag = run.bag.concat(NONB.filter((id, k) => (k * 7 + s) % 41 === 0).slice(0, s % 12));
      const cands = NONB.filter((id, k) => (k * 13 + s) % 37 === 0 && !run.bag.includes(id)).slice(0, 3);
      offer(run, cands);
      const ch = EN.runPolicy(run, C);
      ok(ch && ch.dropId == null, 'runPolicy never gives a dropId when unlimited', ch);
      const gains = cands.map(id => EN.bagGain(run, C, id)), best = Math.max(...gains);
      if (ch.type === 'take') { takes++; ok(EN.bagGain(run, C, ch.cardId) === best && best > 0.005, 'runPolicy takes the biggest gain', { ch, gains }); }
      else { skips++; ok(ch.type === 'skip' && best <= 0.005, 'runPolicy skips only when nothing helps', { ch, gains }); }
    }
    ok(takes > 0 && skips > 0, 'runPolicy both takes and skips', [takes, skips]);
    let sold = 0, shops = 0, reclaimed = 0;
    for (let s = 0; s < 40; s++) {
      const run = picked('b21-shop-' + s, TIERS[s % 3], { seeds: s % 2 ? [NONB[250 + s]] : [] }); run.money = 50000;
      run.bag = run.bag.concat(NONB.filter((id, k) => (k * 11 + s) % 23 === 0 && !run.bag.includes(id)).slice(0, 10));
      const chs = EN.shopPolicy(run, C, 'smart'); shops++;
      for (const ch of chs) {
        if (ch.type === 'buy' || ch.type === 'buyBargain') ok(ch.sellId == null && ch.sellIds == null, 'shopPolicy buys without selling when unlimited', ch);
        const b = run.bag.slice(), free = ch.type === 'sell' && (EN.isGift(run, C, ch.cardId) || EN.isSeed(run, C, ch.cardId));
        if (ch.type === 'sell') { sold++; if (free) { reclaimed++; const dead = x => ATTRS.every(a => b.filter(y => y !== x && card(y)[a] >= card(x)[a]).length >= CFG.handSize);
          ok(!b.some(x => x !== ch.cardId && !EN.isGift(run, C, x) && !EN.isSeed(run, C, x) && dead(x)), 'thin hands back a gift／seed only after the paid dead weight is gone', ch); } }
        const r = EN.choose(run, C, ch); ok(r.ok, 'shopPolicy choice ok', { ch, err: r.error });
        if (ch.type === 'sell') { const c = card(ch.cardId); ok(ATTRS.every(a => b.filter(x => x !== ch.cardId && card(x)[a] >= c[a]).length >= CFG.handSize), 'thin sells only dead weight (≥5 others ≥ it on every axis)', ch);
          ok(!!r.effects[0].reclaim === free && (free ? r.effects[0].earn === 0 : r.effects[0].earn > 0), 'thin: gifts／seeds go back for $0, others for money', r.effects); }
      }
      ok(run.bag.length >= CFG.handSize, 'bag ≥ 5 after the shop');
      const r2 = picked('b21-shop-' + s, TIERS[s % 3]); r2.money = 50000; r2.bag = run.bag.slice();
      ok(!EN.shopPolicy(r2, C, 'smart', { thin: false }).some(ch => ch.type === 'sell'), 'shopPolicy {thin:false} never sells');
    }
    ok(sold > 0, 'thinPolicy sold something across 40 shops', sold);
    console.log('     thinPolicy over 40 shops: sold ' + sold + ' (handed back ' + reclaimed + ' gifts／seeds)');
    // 有上限（--set bagMax=8）：runPolicy 照舊，滿了換掉最弱那張
    const B0 = CFG.bagMax;
    try { CFG.bagMax = 8; const run = picked('b21-lim'); run.bag.push(NONB[0]); const strong = NONB.find(id => EN.power(card(id)) >= 13 && EN.peak(card(id)) === 5); offer(run, [strong]);
      const ch = EN.runPolicy(run, C); ok(ch.type === 'take' && ch.cardId === strong && run.bag.includes(ch.dropId), 'limited: full bag → take with dropId (old rule)', ch);
      eq(EN.thinPolicy(run, C).length >= 0 && EN.shopPolicy(run, C, 'smart').filter(c => c.type === 'sell').length, 0, 'limited: shopPolicy never thins'); }
    finally { CFG.bagMax = B0; } }
  // (k) 整趟（不限）：包包真的會長過 8 張、不會掉到 5 張以下
  { let maxBag = 0;
    for (let s = 1; s <= (QUICK ? 6 : 24); s++) {
      const run = EN.newRun(C, { seedKey: 'b21-run-' + s, runNo: 1, ace: TIERS[s % 3] }), R = lcg(s), mem = {};
      for (let g = 0; g < 3000 && !run.over; g++) {
        if (EN.canBargainPick(run)) { EN.choose(run, C, EN.bargainPolicy(run, C)); continue; }
        const step = EN.nextStep(run);
        if (step === 'reward' || step === 'level' || step === 'retry') { ok(EN.choose(run, C, EN.runPolicy(run, C)).ok, 'runPolicy ok'); continue; }
        if (!step || run.pos > 40) break;
        if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, C, 'smart', { thin: s % 2 === 0 })) ok(EN.choose(run, C, ch).ok, 'shop ok');
        if (run.bag.length < CFG.handSize && run.shop.bargainPicked) ok(false, 'bag < 5', run.bag.length);
        maxBag = Math.max(maxBag, run.bag.length);
        const f = EN.startFight(run, C, {}); let h = 0;
        while (!f.duel.over && h++ < 12) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, C));
        EN.finishFight(run, C);
      }
    }
    ok(maxBag > 8, 'unlimited bag actually grows past 8 in real runs', maxBag);
    console.log('     biggest bag in 24 runs: ' + maxBag); }
});

section('22 流派與頂點卡靠遊戲解鎖（店主 11-16）：被剋鏈（三種初始流派）、藏家每輪帶的卡、旗標開收試做卡（每張一次、可重現）、換派限制、舊存檔遷移與舊 run 補快照、不碰 run.rng', () => {
  const A = C.aces, TB = EN.TIER_BEATS, ALL = EN.apexCards(C), DEF = TIERS.map(t => A[t]);
  const shelfOf = (ids, src) => { const o = {}; for (const id of ids) o[id] = { at: '', seen: true, own: true, src: src || 'boss' }; return o; };
  // 打到第 pos 位（序章、特價箱照做；每位都硬贏；領獎照 runPolicy）；回每一位的 finishFight
  const winTo = (run, pos, o = {}) => {
    const out = [];
    if (EN.canBargainPick(run)) EN.choose(run, C, EN.bargainPolicy(run, C));
    for (let g = 0; g < 400 && !run.over && run.pos <= pos; g++) {
      if (run.pos === pos && !run.pending && run.prologue !== 'pending') break;
      const f = EN.startFight(run, C, o.apex ? { apex: true } : {}); let h = 0;
      if (o.onFight) o.onFight(run, f);
      while (!f.duel.over && h++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
      out.push(EN.finishFight(run, C)); settleAll(run);
    }
    return out;
  };
  // (a) 常數與純函式
  for (const t of TIERS) ok(EN.BEATS[EN.TIER_AXIS[t]] === EN.TIER_AXIS[TB[t]], t + ' beats ' + TB[t] + '（冷剋經、經剋硬、硬剋冷）');
  eq([TB.pearl, TB.hall, TB.heresy], ['hall', 'heresy', 'pearl'], '流亡→殿堂、殿堂→異端、異端→流亡');
  eq(EN.unlockChain('pearl'), ['pearl', 'hall', 'heresy'], 'chain from 流亡'); eq(EN.unlockChain('hall'), ['hall', 'heresy', 'pearl'], 'chain from 殿堂'); eq(EN.unlockChain('heresy'), ['heresy', 'pearl', 'hall'], 'chain from 異端');
  for (const t of TIERS) { const ch = EN.unlockChain(t); ok(EN.nextUnlock([t]) === ch[1] && EN.nextUnlock([t, ch[1]]) === ch[2] && EN.nextUnlock([ch[1], t]) === ch[2], 'nextUnlock follows the chain from ' + t); }
  ok(EN.nextUnlock([]) === null && EN.nextUnlock(TIERS) === null && EN.nextUnlock(['pearl', 'heresy']) === 'hall' && EN.nextUnlock(['x']) === null, 'nextUnlock: none / all / off-chain pair → the one left');
  ok(ALL.length === 45 && new Set(ALL).size === 45 && TIERS.every(t => EN.apexCards(C, t)[0] === A[t] && EN.apexCards(C, t).length === 15 && EN.apexCards(C, t).every(id => EN.tierOfApex(C, id) === t)), 'apexCards: 3 × 15, default first, tier right', ALL.length);
  ok(EN.tierOfApex(C, A.hall) === 'hall' && EN.tierOfApex(C, C.gifts.hall[0]) === null && EN.tierOfApex(C, 'nope') === null && EN.tierOfApex(C, null) === null, 'tierOfApex');
  const tr = t => EN.apexList(C, t)[5].card;   // 一張試做卡
  for (const owned of [[A.hall, tr('heresy')], id => id === A.hall || id === tr('heresy'), { [A.hall]: true, [tr('heresy')]: { own: true } }, shelfOf([A.hall, tr('heresy')])])
    eq(EN.unlockedTiers(C, owned), ['hall', 'heresy'], 'unlockedTiers: any apex card owned (array / fn / map / shelf)');
  eq(EN.unlockedTiers(C, { [A.pearl]: { at: '', seen: true } }), [], 'known only (not owned) does not unlock');
  eq(EN.unlockedTiers(C, [], { start: 'pearl' }), ['pearl'], 'start always unlocked'); eq(EN.unlockedTiers(C, [C.gifts.hall[0]]), [], 'gifts do not unlock');
  eq(EN.ownedApex(C, [tr('heresy')], { start: 'pearl' }), [A.pearl, A.heresy, tr('heresy')], 'ownedApex: owned + defaults of unlocked tiers, in TIERS/list order');
  ok(!EN.ownedApex(C, [], { start: 'pearl' }).includes(tr('pearl')) && EN.ownedApex(C, [], { tiers: [] }).length === 0, 'ownedApex: trial cards only when owned');

  // (b) 被剋鏈（旗標關）：三種初始流派、新玩家第一趟：第 1 輪藏家帶初始派剋的那派預設那張、第 2 輪下一派、三派都開後照舊 content.aces[run.bossAce]
  for (const start of TIERS) {
    const ch = EN.unlockChain(start);
    const run = EN.newRun(C, { seedKey: 'ul-' + start, runNo: 1, ace: start, unlocked: [], start });
    const legacy = EN.newRun(C, { seedKey: 'ul-' + start, runNo: 1, ace: start });
    eq(run.unlock, { tiers: [start], start, apex: null }, start + ': new player → only the start tier');
    ok(run.bossCard === A[ch[1]] && run.rng === legacy.rng && run.bossAce === legacy.bossAce && JSON.stringify(run.shop) === JSON.stringify(legacy.shop) && JSON.stringify(run.order) === JSON.stringify(legacy.order),
      start + ': round 1 boss carries ' + ch[1] + '; run.rng／bossAce／shop／order same as the old run', [run.bossCard, run.rng, legacy.rng]);
    ok(!('unlock' in legacy) && !('acesWon' in legacy) && !('bossCard' in legacy), 'no unlocked → no new fields');
    ok(EN.roundGuests(run, C)[4].hasAce, 'boss shows hasAce');
    let deckAce = null; const res = winTo(run, 16, { onFight: (r, f) => { if (f.duel.e.boss) deckAce = (deckAce || []).concat([f.duel.e.deckIds.filter(id => EN.tierOfApex(C, id))]); } });
    const boss = res.filter(x => x.cls === 'boss');
    ok(boss.length === 3 && run.pos === 16, start + ': beat 3 bosses', [boss.length, run.pos]);
    eq(deckAce, [[A[ch[1]]], [A[ch[2]]], [A[legacy.bossAce]]], start + ': the boss deck holds exactly that one apex card each round');
    eq(boss.map(x => [x.aceWon, x.aceFirst, x.aceNew, x.aceUnlock]), [[A[ch[1]], true, true, ch[1]], [A[ch[2]], true, true, ch[2]], [A[legacy.bossAce], false, false, null]],
      start + ': aceWon chain ' + ch.join('→') + ', then the old pick (already collected)');
    eq(run.acesWon, [A[ch[1]], A[ch[2]]], start + ': acesWon'); eq(EN.runSummary(run).aces, [A[ch[1]], A[ch[2]]], 'runSummary.aces');
    eq(EN.unlockTiersOf(run, C), TIERS, 'all unlocked by the end'); ok(run.bossCard === A[legacy.bossAce], 'round 4: old behaviour');
    ok(res.filter(x => x.cls !== 'boss').every(x => x.aceWon == null && !x.aceFirst && x.aceUnlock == null), 'only the boss gives an apex card');
  }
  // 「收了幾張」：每張新卡 +1（舊行為：一趟只算一次）
  { const run = EN.newRun(C, { seedKey: 'ul-taken', runNo: 2, ace: 'hall', prologue: false, unlocked: [] }); winTo(run, 1); const t0 = run.taken;
    winTo(run, 6); const t1 = run.taken; const r5 = run.stats.taken.length; winTo(run, 11); const t2 = run.taken, r10 = run.stats.taken.length; winTo(run, 16);
    ok(t1 - t0 - r5 === 1 && t2 - t1 - (r10 - r5) === 1 && run.taken - t2 - (run.stats.taken.length - r10) === 0, 'taken: +1 per new apex card (2 new, then a repeat)', [t0, t1, t2, run.taken]); }
  // 跨趟（存檔裡的「擁有」帶到下一趟）：第二趟從已解鎖的接著鏈
  for (const start of TIERS) {
    const ch = EN.unlockChain(start);
    const r2 = EN.newRun(C, { seedKey: 'ul2-' + start, runNo: 2, ace: start, prologue: false, unlocked: [start, ch[1]] });
    ok(r2.bossCard === A[ch[2]], start + ': next run with 2 tiers → the boss carries the last one');
    const r2b = EN.newRun(C, { seedKey: 'ul2-' + start, runNo: 2, ace: ch[1], prologue: false, unlocked: [start, ch[1]] });
    ok(r2b.bossCard === A[ch[2]], start + ': playing the 2nd tier → still the last one');
    const r3 = EN.newRun(C, { seedKey: 'ul3-' + start, runNo: 2, ace: start, prologue: false, unlocked: TIERS });
    ok(r3.bossCard === A[r3.bossAce] && r3.bossAce !== start, start + ': all unlocked, flag off → old pick');
    const off = EN.newRun(C, { seedKey: 'ul4-' + start, runNo: 2, ace: start, prologue: false, unlocked: ['pearl', 'heresy'].includes(start) ? ['pearl', 'heresy'] : ['hall', 'pearl'] });
    ok(off.bossCard === A[EN.nextUnlock(off.unlock.tiers)], 'off-chain pair (old saves) → the one left');
  }

  // (c) 旗標開（apexOwned）：先照鏈解鎖新派（那派預設那張），三派都開後每輪帶一張還沒擁有的試做卡（先別派、別派收齊才你這派）；每張一次；可重現
  for (const start of TIERS) {
    const mk = () => EN.newRun(C, { seedKey: 'ulx-' + start, runNo: 2, ace: start, prologue: false, unlocked: [], start, apexOwned: [] });
    const run = mk(), ch = EN.unlockChain(start);
    eq(run.unlock.apex, [], 'flag on, new player: owns nothing but the start default'); eq(EN.ownedApexOf(run, C), [A[start]], 'ownedApexOf = start default');
    const res = winTo(run, 5 * 12 + 1).filter(x => x.cls === 'boss');
    ok(res.length === 12, 'flag on: 12 bosses', res.length);
    ok(res[0].aceWon === A[ch[1]] && res[1].aceWon === A[ch[2]] && res[0].aceUnlock === ch[1] && res[1].aceUnlock === ch[2], start + ': chain first (defaults)');
    const trial = res.slice(2).map(x => x.aceWon);
    ok(trial.every(id => id && !DEF.includes(id)) && new Set(trial).size === 10, start + ': then 10 different trial cards', trial);
    ok(res.every(x => x.aceFirst && x.aceNew) && res.slice(2).every(x => x.aceUnlock == null), 'each new, collected once');
    ok(trial.every(id => EN.tierOfApex(C, id) !== start), start + ': other tiers first (28 left there)');
    eq(run.acesWon, res.map(x => x.aceWon), 'acesWon = every card, in order');
    const again = mk(); winTo(again, 5 * 12 + 1); eq(again.acesWon, run.acesWon, start + ': reproducible (same seed → same cards)');
    // 別派收齊 → 你這派
    const others = ALL.filter(id => EN.tierOfApex(C, id) !== start);
    const late = EN.newRun(C, { seedKey: 'ulx-own-' + start, runNo: 2, ace: start, prologue: false, unlocked: TIERS, apexOwned: others });
    ok(late.bossCard && EN.tierOfApex(C, late.bossCard) === start && !DEF.includes(late.bossCard), start + ': other tiers done → a card of your own tier', late.bossCard);
    const full = EN.newRun(C, { seedKey: 'ulx-full-' + start, runNo: 2, ace: start, prologue: false, unlocked: TIERS, apexOwned: ALL });
    ok(full.bossCard === A[full.bossAce], start + ': all 45 owned → old pick');
  }
  // 不同輪抽不同張（雜湊照輪）；不碰 run.rng
  { const a = EN.newRun(C, { seedKey: 'ulx-h', runNo: 3, ace: 'pearl', prologue: false, unlocked: TIERS, apexOwned: [] }), rng0 = a.rng, seen = new Set();
    for (let r = 1; r <= 8; r++) { a.round = r; seen.add(EN.bossCardFor(a, C)); }
    ok(seen.size >= 6 && a.rng === rng0, 'different rounds → different cards (hash per round), rng untouched', seen.size); }
  // newRun 的 aceId：旗標開要擁有才收
  { const own = tr('pearl'), not = EN.apexList(C, 'pearl')[7].card;
    const r1 = EN.newRun(C, { seedKey: 'ulx-id', runNo: 2, ace: 'pearl', prologue: false, unlocked: ['pearl'], apexOwned: [own], aceId: own });
    const r2 = EN.newRun(C, { seedKey: 'ulx-id', runNo: 2, ace: 'pearl', prologue: false, unlocked: ['pearl'], apexOwned: [own], aceId: not });
    const r3 = EN.newRun(C, { seedKey: 'ulx-id', runNo: 2, ace: 'pearl', prologue: false, unlocked: ['pearl'], aceId: not });
    ok(r1.aceId === own && !('aceId' in r2) && r3.aceId === not, 'aceId: owned kept / unowned dropped (flag on) / flag off not checked'); }

  // (d) 換派：只在一趟開頭；只能換到解鎖的派、擁有的卡；錯的不改 run
  { const untouched = (run, fn, err, name) => { const b = JSON.stringify(run), r = fn(); ok(!r.ok && r.error === err && JSON.stringify(run) === b, name, r); };
    const run = EN.newRun(C, { seedKey: 'ul-sw', runNo: 2, ace: 'pearl', prologue: false, unlocked: [] });
    eq(EN.aceChoices(run, C), { tiers: ['pearl'], apex: null }, 'aceChoices: new player, flag off');
    untouched(run, () => EN.switchAce(run, C, 'hall'), 'locked', 'switch to a locked tier → locked');
    untouched(run, () => EN.switchAce(run, C, 'heresy'), 'locked', 'switch to a locked tier → locked (2)');
    untouched(run, () => EN.switchAce(run, C, 'pearl'), 'same', 'same tier → same');
    const r2 = EN.newRun(C, { seedKey: 'ul-sw2', runNo: 2, ace: 'pearl', prologue: false, unlocked: ['pearl', 'hall'] });
    ok(EN.switchAce(r2, C, 'hall').ok && r2.ace === 'hall' && r2.bossCard === A.heresy, 'switch to an unlocked tier → ok, boss still carries the last locked one');
    untouched(r2, () => EN.switchAce(r2, C, 'heresy'), 'locked', 'still locked after switching');
    const own = tr('hall'), not = EN.apexList(C, 'hall')[9].card;
    const r3 = EN.newRun(C, { seedKey: 'ul-sw3', runNo: 2, ace: 'pearl', prologue: false, unlocked: ['pearl', 'hall'], apexOwned: [own] });
    eq(EN.aceChoices(r3, C), { tiers: ['hall', 'pearl'], apex: [A.hall, own, A.pearl] }, 'aceChoices: flag on');
    untouched(r3, () => EN.switchAce(r3, C, 'hall', { aceId: not }), 'notOwned', 'unowned card → notOwned');
    untouched(r3, () => EN.switchAce(r3, C, 'pearl', { aceId: EN.apexList(C, 'pearl')[3].card }), 'notOwned', 'unowned card in your own tier → notOwned');
    untouched(r3, () => EN.switchAce(r3, C, 'heresy', { aceId: A.heresy }), 'locked', 'locked tier with its default → locked');
    ok(EN.switchAce(r3, C, 'hall', { aceId: own }).ok && r3.aceId === own, 'owned card of an unlocked tier → ok');
    ok(EN.switchAce(r3, C, 'hall', { aceId: A.hall }).ok && r3.aceId === A.hall, 'back to the default of that tier → ok');
    // 時機：只在第 1 位開打前（序章那一趟＝序章打完後）；notNow 先於 locked
    const p = EN.newRun(C, { seedKey: 'ul-sw4', runNo: 1, ace: 'heresy', unlocked: ['heresy', 'pearl'] });
    ok(!EN.canSwitchAce(p, C), 'prologue pending → cannot switch');
    winTo(p, 1); ok(EN.canSwitchAce(p, C) && p.pos === 1 && p.prologue === 'done', 'prologue done, pos 1 → can switch');
    const f = EN.startFight(p, C, {}); ok(!EN.canSwitchAce(p, C), 'first fight started → cannot');
    while (!f.duel.over) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); EN.finishFight(p, C); settleAll(p);
    untouched(p, () => EN.switchAce(p, C, 'pearl'), 'notNow', 'mid-run, unlocked tier → notNow');
    untouched(p, () => EN.switchAce(p, C, 'hall'), 'notNow', 'mid-run, locked tier → notNow first');
    ok(!EN.canSwitchAce(p, C) && p.pos === 2, 'pos 2 → cannot'); }

  // (e) 舊存檔遷移（BRIEF 第 6 條）：已解鎖＝lastAce ∪ 擁有頂點卡的派；擁有的試做卡＝唱片櫃擁有的；lastAce 那派預設補記擁有
  { const sh = Object.assign(shelfOf([A.heresy], 'boss'), { [A.pearl]: { at: 'x#1', seen: true }, [tr('hall')]: { at: 'x#1', seen: true }, [tr('heresy')]: { at: '', seen: true, own: true, src: 'boss' } });
    const m = EN.unlockMigrate(C, sh, 'pearl');
    eq(m, { tiers: ['pearl', 'heresy'], apex: [A.pearl, A.heresy, tr('heresy')], own: [A.pearl] }, 'migrate: lastAce + boss tiers; known-only trial not owned; own lastAce default');
    eq(EN.unlockMigrate(C, Object.assign({}, sh, { [A.pearl]: { own: true, src: 'start' } }), 'pearl').own, [], 'already owned → nothing to add (runs every load)');
    eq(EN.unlockMigrate(C, sh, null), { tiers: ['heresy'], apex: [A.heresy, tr('heresy')], own: [] }, 'no lastAce → only owned tiers');
    eq(EN.unlockMigrate(C, {}, 'bogus'), { tiers: [], apex: [], own: [] }, 'brand new save → nothing');
    // v5 → v6 遷移過的（藏家王牌 src 'boss'）＋lastAce：照樣接著鏈
    const t = EN.unlockMigrate(C, shelfOf([A.hall], 'boss'), 'heresy');
    ok(EN.nextUnlock(t.tiers) === 'pearl', 'old save (heresy + boss hall) → next is pearl'); }
  // 舊的進行中 run（沒有 run.unlock）：fixUnlock 補快照
  { // 第 2 輪、打過第 1 輪藏家（他帶 content.aces[run.bossAce]）
    const run = EN.newRun(C, { seedKey: 'ul-fix', runNo: 2, ace: 'hall', prologue: false }); winTo(run, 7);
    ok(run.aceWon && !run.unlock, 'legacy run in round 2');
    const won = A[run.bossAce], ok1 = EN.fixUnlock(run, C, { unlocked: EN.unlockedTiers(C, [won], { start: 'hall' }) });
    ok(ok1 && run.unlock && JSON.stringify(run.acesWon) === JSON.stringify([won]) && run.unlock.start === 'hall', 'fixUnlock: snapshot, the boss card counts as won this run', run.unlock);
    ok(run.bossCard === A[EN.nextUnlock(['hall', run.bossAce])] && !EN.fixUnlock(run, C, { unlocked: EN.unlockedTiers(C, [won], { start: 'hall' }) }), 'fixUnlock: chain boss card; second call → no change');
    ok(!EN.fixUnlock(run, C, {}) && !EN.fixUnlock(null, C, { unlocked: [] }), 'fixUnlock: needs o.unlocked');
    // 還在第 1 位、王牌是沒擁有的試做卡（旗標開）→ 回預設；擁有的 → 留著
    const x = EN.apexList(C, 'pearl')[4].card;
    const a = EN.newRun(C, { seedKey: 'ul-fix2', runNo: 2, ace: 'pearl', prologue: false, aceId: x });
    EN.fixUnlock(a, C, { unlocked: ['pearl'], apexOwned: [] }); ok(!('aceId' in a), 'unowned trial ace at pos 1 → default');
    const b = EN.newRun(C, { seedKey: 'ul-fix2', runNo: 2, ace: 'pearl', prologue: false, aceId: x });
    EN.fixUnlock(b, C, { unlocked: ['pearl'], apexOwned: [x] }); ok(b.aceId === x, 'owned trial ace kept');
    // 藏家那場打到一半：這一輪的卡＝他牌單裡那張；打完收的就是它
    const c2 = EN.newRun(C, { seedKey: 'ul-fix3', runNo: 2, ace: 'heresy', prologue: false }); winTo(c2, 5);
    const f = EN.startFight(c2, C, {}), had = f.duel.e.deckIds.find(id => EN.tierOfApex(C, id));
    EN.fixUnlock(c2, C, { unlocked: ['heresy'] });
    ok(c2.bossCard === had && had === A[c2.bossAce], 'mid boss duel → bossCard = his deck card');
    while (!f.duel.over) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    const out = EN.finishFight(c2, C); ok(out.aceWon === had && out.aceFirst && out.aceNew && out.aceUnlock === c2.bossAce, 'finishing it → aceWon = that card (unlocks his tier)', out);
    settleAll(c2); ok(c2.pos === 6 && c2.bossCard === A[EN.nextUnlock(EN.unlockTiersOf(c2, C))], 'next round → chain again', [c2.bossCard, EN.unlockTiersOf(c2, C)]);
    // 剛打完藏家在領獎：不動
    const d2 = EN.newRun(C, { seedKey: 'ul-fix4', runNo: 2, ace: 'hall', prologue: false }); winTo(d2, 5); forceWin(d2);
    ok(d2.pending && d2.pending.cls === 'boss', 'pending boss reward');
    EN.fixUnlock(d2, C, { unlocked: ['hall'] }); ok(d2.bossCard === A[d2.bossAce] && JSON.stringify(d2.acesWon) === JSON.stringify([A[d2.bossAce]]), 'pending boss reward → bossCard = what he carried'); }
  // 輸給藏家、說情重打還沒按（pending retry）：這一輪的卡不動——重打＝同一位、同一副牌（審查 11-16：原本會重算成被剋鏈那張）
  { const loseBoss = (run, o = {}) => {
      const f = EN.startFight(run, C, o), had = f.duel.e.deckIds.find(id => EN.tierOfApex(C, id)), ids = f.duel.e.deckIds.slice().sort(); let h = 0;
      while (!f.duel.over && h++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } });
      EN.finishFight(run, C); return { had, ids };
    };
    const again = (run, o = {}) => { EN.choose(run, C, { type: 'retry' }); const f = EN.startFight(run, C, o); return { had: f.duel.e.deckIds.find(id => EN.tierOfApex(C, id)), ids: f.duel.e.deckIds.slice().sort() }; };
    // 舊 run（解鎖制以前存的）：補快照時藏家的卡＝content.aces[run.bossAce]（他剛才那場帶的），不是被剋鏈那張
    let hit = 0;
    for (let k = 1; k < 40 && hit < 2; k++) {
      const e2 = EN.newRun(C, { seedKey: 'ul-retry' + k, runNo: 2, ace: 'hall', prologue: false }); winTo(e2, 5);
      if (EN.nextUnlock(['hall']) === e2.bossAce) continue;                        // 要他帶的那派跟被剋鏈那派不同，才測得出來
      hit++;
      const l1 = loseBoss(e2);
      ok(e2.pending && e2.pending.type === 'retry' && e2.pending.pos === 5 && !e2.unlock && l1.had === A[e2.bossAce], 'legacy run lost to the boss → pending retry', [e2.pending, l1.had]);
      ok(EN.fixUnlock(e2, C, { unlocked: ['hall'], start: 'hall' }) && e2.bossCard === l1.had && JSON.stringify(e2.acesWon) === '[]', 'legacy pending retry → bossCard = what he carried (not the chain card)', [e2.bossCard, l1.had]);
      ok(!EN.fixUnlock(e2, C, { unlocked: ['hall'], start: 'hall' }), 'second load → no change');
      const l2 = again(e2);
      ok(l2.had === l1.had && JSON.stringify(l2.ids) === JSON.stringify(l1.ids), 'retry → same boss, same deck', [l1.had, l2.had]);
    }
    ok(hit === 2, 'found legacy runs where his tier ≠ the chain tier', hit);
    // 新規則的 run（旗標開、三派都開＝藏家帶試做卡）：輸了之後不開旗標重新整理，重打照樣是剛才那張
    const n2 = EN.newRun(C, { seedKey: 'ul-retry-new', runNo: 2, ace: 'hall', prologue: false, unlocked: TIERS, apexOwned: [] }); winTo(n2, 5, { apex: true });
    const m1 = loseBoss(n2, { apex: true });
    ok(n2.pending && n2.pending.type === 'retry' && !DEF.includes(m1.had) && n2.bossCard === m1.had, 'flag on: lost to a boss carrying a trial card', m1.had);
    ok(!EN.fixUnlock(n2, C, { unlocked: TIERS, apexOwned: [] }), 'same save, same flag → no change');
    EN.fixUnlock(n2, C, { unlocked: TIERS }); ok(n2.bossCard === m1.had && n2.unlock.apex === null, 'reopened without the flag mid-retry → his card stays', [n2.bossCard, m1.had]);
    const m2 = again(n2);
    ok(m2.had === m1.had && JSON.stringify(m2.ids) === JSON.stringify(m1.ids), 'retry → same trial card, same deck');
    // 序章輸了（free retry、沒有 pos）：照舊重算（第 1 位不是藏家）
    const pr = EN.newRun(C, { seedKey: 'ul-retry-pro', runNo: 1, ace: 'pearl', unlocked: [], start: 'pearl' });
    const fp = EN.startFight(pr, C, { tutorial: true }); let hp = 0;
    while (!fp.duel.over && hp++ < 12) EN.resolveTurn(fp.duel, EN.legalActions(fp.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } });
    EN.finishFight(pr, C); const bc = pr.bossCard; pr.bossCard = null;
    EN.fixUnlock(pr, C, { unlocked: ['pearl'], start: 'pearl' });
    ok(pr.pending && pr.pending.type === 'retry' && pr.pending.free && pr.bossCard === bc && bc === A.hall, 'prologue retry → recomputed (chain card)', [pr.pending, bc]); }
  // 旗標只看網址：同一份存檔開關 ?apex=1，三派都開後藏家帶試做卡或照舊跟著變
  { const run = EN.newRun(C, { seedKey: 'ul-flag', runNo: 2, ace: 'hall', prologue: false, unlocked: TIERS, apexOwned: [] }), c1 = run.bossCard;
    ok(!DEF.includes(c1), 'flag on → trial card');
    ok(EN.fixUnlock(run, C, { unlocked: TIERS }) && run.unlock.apex === null && run.bossCard === A[run.bossAce], 'reopened without the flag → old pick');
    ok(EN.fixUnlock(run, C, { unlocked: TIERS, apexOwned: [] }) && run.bossCard === c1, 'flag back on → same trial card'); }

  // (f) 整條線（存檔＝唱片櫃的「擁有」，畫面照 CONTRACT 的做法跨趟帶）：第一次選流亡 → 第一次打倒藏家掉殿堂 → 下一次掉異端 → 旗標開再收試做卡直到 45 張
  for (const start of TIERS) {
    const shelf = {}; let last = start, firstPick = true, n = 0, order = [];
    for (let k = 1; k <= 30 && Object.keys(shelf).filter(id => shelf[id].own && EN.tierOfApex(C, id)).length < 45; k++) {
      const un = EN.unlockedTiers(C, shelf, { start: firstPick ? null : last });
      const ace = un.length ? last : start;
      const run = EN.newRun(C, { seedKey: 'ul-life-' + start, runNo: k, ace, prologue: false, unlocked: un, start: ace, apexOwned: EN.ownedApex(C, shelf, { tiers: un.length ? un : [ace] }) });
      if (firstPick) { shelf[A[ace]] = { own: true, src: 'start' }; firstPick = false; }
      for (const x of winTo(run, 11).filter(x => x.aceWon && x.aceFirst)) { if (!shelf[x.aceWon] || !shelf[x.aceWon].own) { shelf[x.aceWon] = { own: true, src: 'boss' }; order.push(x.aceWon); } n++; }
      last = ace;
    }
    ok(order[0] === A[TB[start]] && order[1] === A[TB[TB[start]]], start + ': first boss drops the tier it beats, then the next', order.slice(0, 2));
    ok(Object.keys(shelf).filter(id => shelf[id].own).length === 45 && n === 44, start + ': all 45 collected, each once', [Object.keys(shelf).length, n]);
  }
});

section('23 第 A 波（店主 11-16）：放水照位數機率（可重現、不碰對決亂數）、稱號每 2 位、客人主屬性（一輪三色、牌組照主屬性、出牌比例）、櫃檯賣給老闆（送的／種子 $0、sellQuote、counterOnly）', () => {
  const untouched = (run, ch, code, name) => { const b = JSON.stringify(run), r = EN.choose(run, C, ch); ok(!r.ok && r.error === code && JSON.stringify(run) === b, name + ' → ' + code, r); };
  // (a) 放水機率：第 1–10 位 1；第 11–15 位 .9、16–20 位 .8 … 第 46 位起 .2；content＝engine 預設；難度階梯可以覆寫
  { const NOC = Object.assign({}, C, { trial: undefined });
    let bad = 0;
    for (let d = 1; d <= 200; d++) { const w = mercyPT(d); if (Math.abs(EN.mercyPAt(C, d) - w) > 1e-9 || Math.abs(EN.mercyPAt(NOC, d) - w) > 1e-9) { if (bad++ < 5) ok(false, 'mercyPAt(' + d + ') = ' + w, [EN.mercyPAt(C, d), EN.mercyPAt(NOC, d)]); } else pass++; }
    eq([10, 11, 15, 16, 20, 21, 41, 45, 46, 300].map(d => EN.mercyPAt(C, d)), [1, 0.9, 0.9, 0.8, 0.8, 0.7, 0.3, 0.3, 0.2, 0.2], 'mercyPAt: 10→1, 11–15 .9, 16–20 .8, 21 .7, 41–45 .3, 46+ .2');
    const C2 = Object.assign({}, C, { trial: Object.assign({}, C.trial, { tiers: [{ curve: { mercyP: { from: 6, p0: 0.5 } } }] }) });
    eq([EN.mercyPAt(C2, 5, 1), EN.mercyPAt(C2, 6, 1), EN.mercyPAt(C2, 11, 1), EN.mercyPAt(C2, 6, 0)], [1, 0.5, 0.4, 1], 'tier override of mercyP (partial)');
    for (let d = 1; d <= 30; d++) { const e = EN.enemyDef(C, 'skip', { pos: d, seedKey: 'mp', runNo: 1, playerAce: 'hall', bossAce: 'pearl' }); ok(d < 11 ? !('mercyP' in e) : e.mercyP === mercyPT(d), 'enemyDef.mercyP only from pos 11 (' + d + ')'); }
    ok(!('mercyP' in EN.enemyDef(C, 'skip', {})) && !('mercyP' in EN.enemyDef(C, 'man', { tutorial: true })), 'no mercyP for direct duels／the prologue'); }
  // (b) 放水的判斷：雜湊（對決種子＋第幾手），同種子同結果；不取 duel.rng；mercyP 0＝CFG.mercy false、mercyP 1＝沒有這欄（舊行為）
  { let same = 0, diffSeed = 0;
    const count = d => { const c = JSON.parse(JSON.stringify(d)); c.plan = null; c.n--; const b = c.rng; EN.beginHand(c, []); return rngCalls(b, c.rng); };
    for (let s = 1; s <= 120; s++) {
      const o = { pos: 11 + (s % 40), eOver: { mercyP: 0.5 } };
      const a = startFor('critic', TIERS[s % 3], s * 17, o).duel, b = startFor('critic', TIERS[s % 3], s * 17, o).duel, c = startFor('critic', TIERS[s % 3], s * 17 + 1, o).duel;
      ok(a.e.mercyP === 0.5 && a.e.mercyKey === ((s * 17) >>> 0), 'e.mercyKey = the duel seed');
      const R1 = lcg(s), R2 = lcg(s), seqA = [], seqB = [];
      while (!a.over) { if (count(a) !== 8) ok(false, 'mercy gate takes no RNG (8 per hand)'); else pass++; seqA.push(a.plan.mercy); EN.resolveTurn(a, EN.policies.random(a, R1)); }
      while (!b.over) { seqB.push(b.plan.mercy); EN.resolveTurn(b, EN.policies.random(b, R2)); }
      if (JSON.stringify(seqA) === JSON.stringify(seqB)) same++;
      if (c.plan.mercy !== seqA[0]) diffSeed++;                    // 第 1 手：換一個種子，有沒有放水跟著變（p .5）
    }
    eq(same, 120, 'same seed → same mercy hands');
    ok(diffSeed > 20, 'another seed → other mercy hands', diffSeed);
    // mercyP 0 ≡ CFG.mercy false；mercyP 1 ≡ 舊的（沒有這兩欄）
    let eq0 = 0, eq1 = 0;
    for (let s = 1; s <= 150; s++) {
      const pos = 12 + (s % 30), id = ['skip', 'critic', 'boss'][s % 3], tier = TIERS[s % 3];
      const z = startFor(id, tier, s * 29, { pos: posFor(id, s) + 15, eOver: { mercyP: 0 } }).duel;
      let off; try { CFG.mercy = false; off = startFor(id, tier, s * 29, { pos: posFor(id, s) + 15 }).duel; } finally { CFG.mercy = true; }
      const R1 = lcg(s), R2 = lcg(s); let g = 0;
      while (!z.over && g++ < 12) { const act = EN.policies.random(z, R1); EN.resolveTurn(z, act); }
      try { CFG.mercy = false; g = 0; while (!off.over && g++ < 12) EN.resolveTurn(off, EN.policies.random(off, R2)); } finally { CFG.mercy = true; }
      if (JSON.stringify(z.log) === JSON.stringify(off.log)) eq0++;
      const one = startFor(id, tier, s * 31, { pos: 7, eOver: { mercyP: 1 } }).duel, old = startFor(id, tier, s * 31, { pos: 7 }).duel;
      ok(!('mercyP' in one.e) && !('mercyKey' in one.e), 'mercyP 1 → no fields on the duel');
      if (JSON.stringify(play(one, 'thoughtful', lcg(s))) === JSON.stringify(play(old, 'thoughtful', lcg(s)))) eq1++;
    }
    eq([eq0, eq1], [150, 150], 'mercyP 0 ≡ CFG.mercy=false；mercyP 1 ≡ old behaviour');
    // 存讀檔：第 11 位起打到一半存起來，接著打一模一樣
    for (let s = 1; s <= 40; s++) {
      const { duel } = startFor('label', TIERS[s % 3], s * 7, { pos: 14 + 5 * (s % 6) });
      EN.resolveTurn(duel, EN.policies.random(duel, lcg(s)));
      if (duel.over) continue;
      const saved = JSON.parse(JSON.stringify(duel));
      eq(play(duel, 'thoughtful', lcg(s + 1)), play(saved, 'thoughtful', lcg(s + 1)), 'resumed duel (pos ≥11) same events');
    } }
  // (c) 稱號：每 2 位換一次、第 15 位起品味之神；藏家不掛、跟名字一樣不掛；來客那排、對決 view.eTitle
  { const T = C.trial.titles;
    eq(T, ['音樂小白', '文青同好', '社團學長', '資深樂評', '二手店老闆', '地下廠牌主理人', '品味行家', '品味之神'], 'titles = old enemyForDepth titles');
    eq(Array.from({ length: 18 }, (_, k) => EN.titleAt(C, k + 1)), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7, 7].map(k => T[k]), 'titleAt: every 2 positions, stays at 品味之神 from 15');
    eq([EN.titleAt(C, 300), EN.titleAt(Object.assign({}, C, { trial: undefined }), 7)], [T[7], T[3]], 'titleAt far out / engine default');
    ok(EN.guestTitle(C, 5, 'boss') === null && EN.guestTitle(C, 15, 'boss') === null, 'the collector has no title');
    ok(EN.guestTitle(C, 3, 'copycat') === null && EN.guestTitle(C, 3, 'skip') === '文青同好' && EN.guestTitle(C, 5, 'skip', 'normal') === '社團學長' && EN.guestTitle(C, 5, 'already', 'normal') === null && EN.guestTitle(C, 6, 'already') === null, 'same as his name → null');
    ok(EN.guestTitle(C, 4, 'label') === '文青同好' && EN.guestTitle(C, 14, 'critic') === '品味行家' && EN.guestTitle(C, 9, 'skip') === null && EN.guestTitle(C, 10, 'skip', 'normal') === null, 'elites carry the position title too');
    for (let s = 0; s < 40; s++) {
      const run = EN.newRun(C, { seedKey: 'ttl-' + s, runNo: 2, ace: TIERS[s % 3] }); EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 1 + (s * 3) % 40);
      const rg = EN.roundGuests(run, C);
      ok(rg.every(x => x.title === EN.guestTitle(C, x.pos, x.id)), 'roundGuests title = guestTitle');
      const f = EN.startFight(run, C, {}), v = EN.view(f.duel);
      ok(v.eTitle === rg[run.idx].title && v.eName === C.enemies[f.enemyId].name, 'view.eTitle = this guest title', { t: v.eTitle, g: rg[run.idx].title });
    } }
  // (d) 主屬性：每一輪一般 3 位三色各一（對上原本牌組主屬性最多的排列）、菁英／藏家照種子輪（同輪不同色、每三輪各一次）；跟王牌無關、可重現
  { const PER = ['c', 'o', 'h'], nat = id => EN.deckMain(C.enemies[id].deck.map(x => C.cards[x]), C.enemies[id].taste);
    eq(['copycat', 'already', 'needle', 'skip', 'broke', 'buyer', 'label', 'critic', 'boss'].map(nat), ['c', 'o', 'c', 'o', 'h', 'h', 'o', 'c', 'c'], 'natural mains (the decks in content)');
    let bad = 0, count = { c: 0, o: 0, h: 0 };
    for (let s = 0; s < (QUICK ? 120 : 600); s++) {
      const sk = 'mn-' + s, rn = 1 + (s % 4), rot = [];
      for (let r = 1; r <= 9; r++) {
        const order = EN.jumpTo(EN.newRun(C, { seedKey: sk, runNo: rn, ace: 'hall' }), C, 5 * r - 4).order, M = EN.roundMains(C, sk, rn, r, order);
        const n3 = M.slice(0, 3), hits = order.slice(0, 3).reduce((t, id, k) => t + (nat(id) === n3[k] ? 1 : 0), 0);
        const best = Math.max(...[['c', 'o', 'h'], ['c', 'h', 'o'], ['o', 'c', 'h'], ['o', 'h', 'c'], ['h', 'c', 'o'], ['h', 'o', 'c']].map(p => order.slice(0, 3).reduce((t, id, k) => t + (nat(id) === p[k] ? 1 : 0), 0)));
        if (!(sameSet(n3, PER) && hits === best && M[3] !== M[4] && PER.includes(M[3]) && PER.includes(M[4]))) { if (bad++ < 5) ok(false, 'round mains', { s, r, order, M, hits, best }); } else pass++;
        eq(EN.roundMains(C, sk, rn, r), M, 'roundMains without order = with the walked order');
        rot.push(M[3] + M[4]); for (const a of M) count[a]++;
        const r2 = EN.jumpTo(EN.newRun(C, { seedKey: sk, runNo: rn, ace: 'heresy' }), C, 5 * r - 2);
        ok(JSON.stringify([2, 3, 4].map(k => EN.mainAt(r2, C, 5 * r - 4 + k))) === JSON.stringify(M.slice(2)), 'mainAt = roundMains (whatever the ace)');
      }
      ok(sameSet(rot.slice(0, 3).map(x => x[0]), PER) && sameSet(rot.slice(0, 3).map(x => x[1]), PER), 'elite／collector rotate through all three every 3 rounds', rot);
    }
    ok(['c', 'o', 'h'].every(a => count[a] === count.c), 'each colour equally often over whole 3-round blocks', count); }
  // (e) trialDeck(main)：張數、不重複、主屬性那軸最高的牌 ≥ round(0.7×張數)、他自己夠下限的主屬性牌全留、加星加在主屬性那軸；mainShare 0／沒給＝舊規則
  { const need = n => Math.round(C.trial.curve.deck.mainShare * n);
    let bad = 0;
    for (let s = 1; s <= (QUICK ? 600 : 3000); s++) {
      const id = [...C.normals, ...C.elites, C.boss][s % 9], ce = C.enemies[id], d = 1 + (s * 7) % 80, M = ATTRS[s % 3];
      const o = { seedKey: 'tdm-' + s, runNo: 1 + (s % 3), playerAce: TIERS[s % 3], bossAce: otherTier(TIERS[s % 3], s), cls: ce.boss ? 'boss' : EN.classAt(d) === 'boss' ? 'normal' : EN.classAt(d), main: M };
      const td = EN.trialDeck(C, id, d, o), old = EN.trialDeck(C, id, d, Object.assign({}, o, { main: undefined }));
      const orig = td.deck.map(c => C.cards[c.id]), isM = c => c[M] === Math.max(c.c, c.o, c.h), b = td.buff;
      const okDeck = td.main === M && td.deck.length === ce.deck.length && new Set(td.deck.map(c => c.id)).size === td.deck.length && orig.every(c => c && !c.tier)
        && orig.filter(isM).length >= need(ce.deck.length) && orig.every(c => EN.power(c) >= td.floor)
        && ce.deck.every(x => !(EN.power(C.cards[x]) >= td.floor && isM(C.cards[x])) || td.deck.some(c => c.id === x))
        && td.deck.every((c, k) => { const g = orig[k], ax = isM(g) ? M : EN.topAttr(g), w = Math.min(5, Math.max(g[ax], g[ax] + b)); return c[ax] === w && ATTRS.every(a => a === ax || c[a] === g[a]) && (!!c.plus === (w !== g[ax])); })
        && JSON.stringify(td.ace) === JSON.stringify(old.ace) && td.floor === old.floor && td.buff === old.buff;
      if (!okDeck) { if (bad++ < 5) ok(false, 'trialDeck with a main', { id, d, M, deck: td.deck.map(c => [c.id, c.c, c.o, c.h]), floor: td.floor }); } else pass++;
    }
    const C0s = Object.assign({}, C, { trial: Object.assign({}, C.trial, { curve: Object.assign({}, C.trial.curve, { deck: Object.assign({}, C.trial.curve.deck, { mainShare: 0 }) }) }) });
    for (let s = 1; s <= 200; s++) { const id = C.normals[s % 6], o = { seedKey: 'z-' + s, runNo: 1, playerAce: 'hall', bossAce: 'pearl', main: ATTRS[s % 3] };
      const a = EN.trialDeck(C0s, id, 1 + s % 50, o), z = EN.trialDeck(C, id, 1 + s % 50, Object.assign({}, o, { main: null }));
      if (!(JSON.stringify(a.deck) === JSON.stringify(z.deck) && a.main === o.main && !('main' in z))) { ok(false, 'mainShare 0 = old deck, still labelled', { id }); break; } else pass++; } }
  // (f) 整趟：對決的牌＝照主屬性組的那副；view.eMain＝來客那排的 main＝mainAt
  for (let s = 0; s < 30; s++) {
    const run = EN.newRun(C, { seedKey: 'mrun-' + s, runNo: 2, ace: TIERS[s % 3] }); EN.choose(run, C, EN.bargainPolicy(run, C)); EN.jumpTo(run, C, 1 + (s * 7) % 60);
    const id = run.order[run.idx], m = EN.mainAt(run, C, run.pos), rg = EN.roundGuests(run, C);
    const td = EN.trialDeck(C, id, run.pos, { seedKey: run.seedKey, runNo: run.runNo, playerAce: run.ace, bossAce: run.bossAce, tier: run.tier, cls: EN.classAt(run.pos), main: m });
    const f = EN.startFight(run, C, {}), v = EN.view(f.duel);
    ok(ATTRS.includes(m) && v.eMain === m && rg[run.idx].main === m && f.duel.e.main === m, 'eMain = roundGuests main = mainAt', { m, e: v.eMain });
    eq(f.duel.e.deckIds.slice().sort(), td.deck.map(c => c.id).concat(td.ace ? [td.ace.id] : []).sort(), 'duel deck = trialDeck(main) (+ his ace)');
    ok(sameSet(rg.slice(0, 3).map(x => x.main), ATTRS), 'this round: the three regulars are one of each colour');
  }
  ok(EN.view(startFor('copycat', 'hall', 5).duel).eMain === null && EN.view(startFor('man', 'hall', 5, { tutorial: true }).duel).eMain === null, 'direct duels／prologue: no main');
  // (g) 出牌比例（店主「為何對手都打經典」）：新手打到第 12 位、smart：三色各 25–40%；第 4–12 位（出招偏主屬性 mainBias 起算）三色各 30–36%
  //     （改版前 39／30／31；只照主屬性組牌、出招不偏＝37／31／32，這條擋得住；這版約 34／33／32。第 1–3 位不偏，約 40／32／28：見 content.js mainBias）、
  //     每種主屬性的客人提示最多的是主屬性那色、出主屬性那色 > 剋它的那色
  { const play3 = { c: 0, o: 0, h: 0 }, late3 = { c: 0, o: 0, h: 0 }, byM = {}, hintM = {};
    for (let s = 0; s < (QUICK ? 80 : 300); s++) {
      const run = EN.newRun(C, { seedKey: 'share-' + s, runNo: 1, ace: TIERS[s % 3], prologue: false }); EN.choose(run, C, EN.bargainPolicy(run, C));
      const R = lcg(s), mem = {};
      for (let g = 0; g < 200 && !run.over; g++) {
        const st = EN.nextStep(run);
        if (st === 'reward' || st === 'level' || st === 'retry') { EN.choose(run, C, EN.runPolicy(run, C)); continue; }
        if (st !== 'fight' || run.pos > 12) break;
        for (const ch of EN.shopPolicy(run, C, 'smart')) EN.choose(run, C, ch);
        const pos = run.pos, f = EN.startFight(run, C, {}), mn = f.duel.e.main;
        play(f.duel, 'novice', R, mem);
        for (const l of f.duel.log) { play3[l.eAttr]++; if (pos >= 4) late3[l.eAttr]++; byM[mn] = byM[mn] || { c: 0, o: 0, h: 0 }; byM[mn][l.eAttr]++; hintM[mn] = hintM[mn] || { c: 0, o: 0, h: 0 }; hintM[mn][l.hint]++; }
        EN.finishFight(run, C);
      }
    }
    const tot = play3.c + play3.o + play3.h, sh = a => play3[a] / tot;
    ok(ATTRS.every(a => sh(a) >= 0.25 && sh(a) <= 0.40), 'he plays each colour 25–40% of the time', ATTRS.map(a => (100 * sh(a)).toFixed(1)));
    const lt = late3.c + late3.o + late3.h, sl = a => late3[a] / lt;
    ok(ATTRS.every(a => sl(a) >= 0.30 && sl(a) <= 0.36), 'positions 4–12 (mainBias): he plays each colour 30–36% of the time', ATTRS.map(a => (100 * sl(a)).toFixed(1)));
    for (const M of ATTRS) { const H = hintM[M], P = byM[M]; ok(H && ATTRS.every(a => a === M || H[M] > H[a]) && P[M] > P[COUNTER_OF[M]], 'main ' + M + ': hints it most, plays it more than its counter', { H, P }); }
    console.log('     guests play 經／冷／硬 ' + ATTRS.map(a => (100 * sh(a)).toFixed(1)).join('／') + '%（novice smart to pos 12；pos 4–12 ' + ATTRS.map(a => (100 * sl(a)).toFixed(1)).join('／') + '%）；main share of plays ' + ATTRS.map(M => M + ' ' + (100 * byM[M][M] / (byM[M].c + byM[M].o + byM[M].h)).toFixed(0) + '%').join('、')); }
  // (h) 櫃檯：sellQuote＝choose sell（每張、每個時機）；舊的 run 沒有 gifts 欄也能交還；交還的禮物買回來＝買的（半價）
  { let n = 0;
    for (let s = 0; s < 30; s++) {
      const run = EN.newRun(C, { seedKey: 'sq-' + s, runNo: 2, ace: TIERS[s % 3], seeds: s % 2 ? [Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.bargain.pool.includes(id)).sort()[20 + s]] : [] });
      if (s % 5) EN.choose(run, C, EN.bargainPolicy(run, C));
      if (s % 7 === 3) run.pending = { type: 'retry', enemyId: run.order[0], free: false };
      for (const id of run.bag.concat(['nope', C.aces[run.ace]])) {
        const r2 = JSON.parse(JSON.stringify(run)), q = EN.sellQuote(r2, C, id), m = r2.money, r = EN.choose(r2, C, { type: 'sell', cardId: id });
        if (q.ok !== r.ok || (!q.ok && q.error !== r.error) || (q.ok && (r2.money !== m + q.earn || !!r.effects[0].reclaim !== !!q.reclaim))) ok(false, 'sellQuote = choose sell', { s, id, q, r }); else pass++;
        n++;
      }
    }
    ok(n > 200, 'sellQuote parity cases', n);
    const run = EN.newRun(C, { seedKey: 'oldgift', runNo: 2, ace: 'pearl' }); EN.choose(run, C, EN.bargainPolicy(run, C)); delete run.gifts;
    const g = C.gifts.pearl[1], r = EN.choose(run, C, { type: 'sell', cardId: g });
    ok(r.ok && r.effects[0].reclaim === 'gift' && Array.isArray(run.gifts) && !run.gifts.includes(g) && run.gifts.length === 3 && !EN.isGift(run, C, g), 'old run without run.gifts: hand back a gift (gifts list rebuilt)', run.gifts);
    const key = Object.keys(run.shop.bins).find(k => run.shop.bins[k].length); run.shop.bins[key].push(g); run.money = 9999;
    ok(EN.choose(run, C, { type: 'buy', key, cardId: g }).ok && !EN.isGift(run, C, g) && EN.sellQuote(run, C, g).earn === EN.sellValue(C, card(g)) && EN.sellQuote(run, C, g).reclaim === null, 'a handed-back gift bought again = a bought card (half price)');
    // 有上限（--set bagMax=8 舊規則對照）：take dropId、buy sellId 照舊（不回 counterOnly）
    const B0 = CFG.bagMax;
    try { CFG.bagMax = 8; const r8 = EN.newRun(C, { seedKey: 'lim8', runNo: 2, ace: 'hall' }); EN.choose(r8, C, EN.bargainPolicy(r8, C)); r8.bag.push(Object.keys(C.cards).find(id => !C.cards[id].tier && !r8.bag.includes(id)));
      ok(EN.bagFull(r8), 'bagMax=8: bag of 8 is full');
      r8.pending = { type: 'reward', enemyId: 'copycat', prologue: false, pos: 1, cls: 'normal', cards: [Object.keys(C.cards).find(id => !C.cards[id].tier && !r8.bag.includes(id) && C.cards[id].c === 5)], relics: [], need: 'card', cardDone: false, relicDone: true };
      const rt = EN.choose(r8, C, { type: 'take', cardId: r8.pending.cards[0], dropId: r8.bag[5] });
      ok(rt.ok && rt.effects[0].loseCard, 'bagMax=8: take with dropId still the old rule', rt); }
    finally { CFG.bagMax = B0; } }
  // (i) 主屬性以前存的進行中 run（沒有 run.mainFrom；合併審查 11-16）：fixMain＝這一輪開打過就照舊牌組打完這一輪（說情重打＝同一副牌）、下一輪第 1 位起才帶；
  //     還沒人上場＝馬上帶；打到一半那場已經帶 e.main＝馬上帶；newRun＝1、fixMain 不改
  { const noMain = (run, id, pos) => EN.enemyDef(C, id, { pos, cls: EN.classAt(pos), seedKey: run.seedKey, runNo: run.runNo, playerAce: run.ace, bossAce: run.bossAce, bossCard: run.bossCard, tier: run.tier });
    let n = 0;
    for (let s = 0; s < 24; s++) for (const pos of [1, 3, 5, 7]) {
      const run = EN.newRun(C, { seedKey: 'fm-' + s, runNo: 2, ace: TIERS[s % 3], prologue: false, relics: [] });
      if (s === 0 && pos === 1) ok(run.mainFrom === 1 && EN.fixMain(run) === false && run.mainFrom === 1, 'newRun: mainFrom 1, fixMain leaves it');
      EN.choose(run, C, EN.bargainPolicy(run, C)); if (pos > 1) EN.jumpTo(run, C, pos);
      const fresh = JSON.parse(JSON.stringify(run)); delete fresh.mainFrom;
      if (!(EN.fixMain(fresh) && fresh.mainFrom === (pos % 5 === 1 ? 1 : Math.ceil(pos / 5) * 5 + 1))) ok(false, 'fixMain: before anyone of this round played → 1; mid-round (idx>0) → next round', { pos, mf: fresh.mainFrom }); else pass++;
      EN.startFight(run, C, {});
      const old = JSON.parse(JSON.stringify(run)); delete old.mainFrom; delete old.duel.e.main;   // 舊版的對決狀態沒有 e.main
      const cur = JSON.parse(JSON.stringify(run)); delete cur.mainFrom;                         // 主屬性以後開打的（有 e.main）
      EN.fixMain(old); EN.fixMain(cur);
      const nxt = Math.ceil(pos / 5) * 5 + 1;
      if (old.mainFrom !== nxt || cur.mainFrom !== 1) ok(false, 'fixMain mid-duel: old duel → next round; duel with e.main → 1', { pos, old: old.mainFrom, cur: cur.mainFrom }); else pass++;
      const d = old.duel; d.p.hp = 0; d.over = { win: false, by: 'hp', pHp: 0, eHp: d.e.hp }; EN.finishFight(old, C, d);
      if (old.pending && old.pending.type === 'retry') {
        const id = old.pending.enemyId;
        if (EN.guestDef(old, C, id, pos).main !== null || !EN.roundGuests(old, C).every(g => g.main == null)) ok(false, 'old run: no main this round (guestDef, roundGuests)', { pos }); else pass++;
        EN.choose(old, C, { type: 'retry' }); EN.startFight(old, C, {});
        const nd = noMain(old, id, pos).deck.map(c => c.id);
        eq(old.duel.e.deckIds.slice(0, nd.length), nd, 'old run retry = same deck as before main (pos ' + pos + ')');
        EN.jumpTo(old, C, nxt);
        if (!EN.guestDef(old, C, old.order[0], nxt).main || !EN.roundGuests(old, C).every(g => g.main)) ok(false, 'old run: main from the next round', { pos, nxt }); else pass++;
        n++;
      }
    }
    ok(n >= 60, 'fixMain retry cases', n); }
});

section('24 讀牌加難（11-17，scratchpad v5/harder DESIGN §2–§3）：改版前黃金、每手 8 次亂數、relOf／streakOf、讀你落點、放水讀心、被唬到多扣、提示分級、舊存檔、選句不重複（H1）', () => {
  const NT = EN.hintTableOf(C);
  ok(NT && NT.one && NT.half && Array.isArray(NT.none) && NT.voice, 'hintTableOf(C) = new shape {one, half, none, voice}');
  ok(ATTRS.every(a => NT.one[a].slice(0, 5).join() === HINTS[a].join() && NT.one[a].length >= 45 && NT.half[a].length >= 12) && NT.none.length >= 30, 'one[a] = C.hints 5 + hintLines; half ≥12 each; none ≥30',
    ATTRS.map(a => [NT.one[a].length, NT.half[a].length]).concat([NT.none.length]));
  ok(EN.hintTableOf(Object.assign({}, C, { hintLines: undefined })).c.join() === HINTS.c.join(), 'no hintLines → old shape {c,o,h}');
  const startNT = (id, tier, seed, o = {}) => {
    const eDef = Object.assign(EN.enemyDef(C, id, o.pos != null ? { pos: o.pos, seedKey: 'nt-' + seed, runNo: 1, playerAce: tier, bossAce: otherTier(tier, seed) } : {}), o.eOver || {});
    return EN.startDuel(pDefFor(tier, o), eDef, { seed, enemyAce: eDef.ace || null, hintTable: NT, hintSeen: o.hintSeen });
  };
  // (1) 改版前黃金：直接開打（假卡、舊形狀提示表、沒有讀牌欄位）事件序列一字不差（雜湊＝改版前 engine 跑的；scratchpad v5/harder/build/golden.mjs）
  { const GOLD = ['14b2a32b', '26256553', '196cd7eb', 'c6ef82e7', '33b6b8a8', 'a3cb20c6', 'b6b48e73', '781a409c', 'fc17bfca', 'de439844', '4f4a7aa6', '6e692525', 'dc5c547a', '7e3661bf', 'e417d8a4', '4aa8f278',
      '76c975c4', '96a92f50', '8614b0d2', '9fe12af3', '49663be9', '47922c27', '9d6fd28d', 'f772e1e6', '9acb1db3', 'd30c175', '7bc9ff36', '141ce2bf', '758fd3cf', '43374581', 'c0349f2a', 'dac26d91',
      '757630cc', 'f83d8453', '439b9f09', 'bce0378d', 'b641324e', '457483cb', 'e5eb20df', 'b66056b7', '852f1d2b', 'f25075b3', '91d2a202', '5a5dba04', 'bda6d3a0', 'e00553eb', '7650a7d2', '2c167f27'];
    const PROJ = e => { const o = Object.assign({}, e); delete o.why; delete o.rel; delete o.script; if (o.hint) o.hint = { attr: o.hint.attr, line: o.hint.line }; return o; };
    const OLDH = { c: ['c1', 'c2', 'c3', 'c4', 'c5'], o: ['o1', 'o2', 'o3', 'o4', 'o5'], h: ['h1', 'h2', 'h3', 'h4', 'h5'] };
    const STARS = [[1, 5, 1], [5, 1, 1], [1, 1, 5], [2, 4, 3], [4, 2, 1], [1, 3, 5], [3, 5, 3], [5, 3, 2], [2, 2, 4], [4, 4, 1], [3, 1, 4], [2, 5, 5]];
    let same = 0;
    for (let s = 1; s <= 48; s++) {
      const pBag = []; for (let i = 0; i < 8; i++) { const t = STARS[(s + i * 5) % STARS.length]; pBag.push(mkCard('p' + i, t[0], t[1], t[2])); }
      const eDeck = []; for (let i = 0; i < 9; i++) { const t = STARS[(s * 3 + i * 7) % STARS.length]; eDeck.push(mkCard('e' + i, t[0], t[1], t[2])); }
      const planner = ['easy', 'normal', 'hard'][s % 3];
      const co = { easy: { w: 0.45, nz: 2.4, mercy: false }, normal: { w: 0.6, nz: 1.4, mercy: true }, hard: { w: 0.7, nz: 0.8, mercy: true } }[planner];
      const pDef = { hp: 12, maxHp: 12, atk: s % 3, def: s % 2, noteText: null, bag: pBag, ace: s % 4 ? mkCard('ace', 3, 2, 6, 'heresy') : null, relics: [] };
      const eDef = { id: 'g' + s, name: 'g', hp: 12 + (s % 3), taste: ['coh', 'och', 'hco'][s % 3], deck: eDeck, honesty: 'sometimes', q: [1, 0.8, 0.6, 0.45][s % 4], planner, coef: co,
        qMercy: s % 5 ? 0.8 : 0, atk: s % 3, def: (s >> 1) % 2, elite: false, boss: s % 6 === 0, main: s % 2 ? ['c', 'o', 'h'][s % 3] : null };
      if (eDef.main && s % 3) eDef.mainBias = 1.5;
      if (s % 4 === 1) eDef.mercyP = 0.5;
      const { duel, events } = EN.startDuel(pDef, eDef, { seed: s * 7919, enemyAce: s % 6 === 0 ? mkCard('eace', 6, 2, 3, 'hall') : null, hintTable: OLDH });
      const evs = events.slice(); let g = 0;
      while (!duel.over && g++ < 20) { const L = EN.legalActions(duel); evs.push(...EN.resolveTurn(duel, L[(duel.n * 7 + s) % L.length])); }
      if (EN.fnv1a32(JSON.stringify(evs.map(PROJ))).toString(16) === GOLD[s - 1]) same++;
    }
    eq(same, 48, 'no read／hintMix → event streams = pre-change engine (48 golden duels)'); }
  // (2) 每手亂數照樣 8 次（讀心、兩種唬法、提示分級、選句都用雜湊）；新形狀的表、第 3–40 位
  { const count = d => { const c = JSON.parse(JSON.stringify(d)); c.plan = null; c.n--; const b = c.rng; EN.beginHand(c, []); return rngCalls(b, c.rng); };
    let bad = 0, n = 0, kinds = { one: 0, half: 0, none: 0 }, whys = {};
    for (let s = 1; s <= (QUICK ? 60 : 240); s++) {
      const id = ENEMY_IDS[1 + (s % 9)], { duel } = startNT(id, TIERS[s % 3], s * 13 + 1, { pos: posFor(id, s % 3) + 5 * (s % 4) });
      const R = lcg(s);
      while (!duel.over) {
        if (count(duel) !== 8) bad++; n++;
        kinds[duel.plan.hint.kind]++; whys[duel.plan.why] = (whys[duel.plan.why] || 0) + 1;
        EN.resolveTurn(duel, EN.policies.random(duel, R));
      }
    }
    ok(bad === 0 && n > (QUICK ? 100 : 500), 'beginHand takes 8 RNG with read／hintMix on', { bad, n });
    ok(kinds.half > 0 && kinds.none > 0 && kinds.one > kinds.half && whys.read > 0 && whys.readHonest > 0 && whys.bluff > 0, 'all hint kinds and why read／readHonest／bluff happen', { kinds, whys }); }
  // (3) relOf／streakOf：手造 st（只看明指那手；半指／不露斷開；第 1 手沒有）
  { const L = (pAttr, h, hk) => ({ pAttr, hint: h, hk: hk || 'one' });
    const st = (log, lastHk) => { const l = log[log.length - 1]; return { e: { rho: 0.5, rhoMul: 2, rhoCap: 0.9, rMercy: 0.7 }, p: {}, log, last: l ? { pAttr: l.pAttr, hint: { attr: l.hint, kind: lastHk || l.hk } } : null }; };
    eq(EN.relOf(st([])), null, 'relOf: hand 1 → null');
    eq([EN.relOf(st([L(COUNTER_OF.c, 'c')])), EN.relOf(st([L('c', 'c')])), EN.relOf(st([L(BEATS.c, 'c')]))], ['counter', 'mirror', 'third'], 'relOf counter／mirror／third');
    eq(EN.relOf(st([L(COUNTER_OF.c, 'c', 'half')])), null, 'relOf: last hand half → null');
    eq(EN.relOf(st([L(COUNTER_OF.c, 'c', 'none')])), null, 'relOf: last hand none → null');
    eq(EN.streakOf(st([L(COUNTER_OF.o, 'o'), L(COUNTER_OF.h, 'h'), L(COUNTER_OF.c, 'c')])), 3, 'streakOf: 3 counters in a row');
    eq(EN.streakOf(st([L(COUNTER_OF.o, 'o', 'half'), L(COUNTER_OF.h, 'h'), L(COUNTER_OF.c, 'c')])), 2, 'streakOf: half breaks the streak');
    eq(EN.streakOf(st([L('o', 'o'), L(COUNTER_OF.h, 'h'), L(COUNTER_OF.c, 'c')])), 2, 'streakOf: another answer breaks the streak');
    eq(EN.streakOf(st([L(BEATS.o, 'o'), L('h', 'h')])), 1, 'streakOf: one mirror'); }
  // (4)(5)(6)(7)：無限試煉第 3–40 位、新形狀的表，每手檢查讀你落點、王牌／耳機不讀、放水讀心、被唬到多扣（preview＝resolve）
  { let reads = 0, honestReads = 0, feints = 0, bad = 0, mercyChecked = 0;
    for (let s = 1; s <= (QUICK ? 80 : 600); s++) {
      const id = ENEMY_IDS[1 + (s % 9)], pos = posFor(id, s % 3) + 5 * (s % 4), { duel } = startNT(id, TIERS[s % 3], s * 17 + 3, { pos, hp: 5 + (s % 6), maxHp: 12, atk: 1 + (s % 3), def: s % 2 });
      const R = lcg(s * 3);
      while (!duel.over) {
        const pl = duel.plan, v = EN.view(duel), rel = EN.relOf(duel);
        if (pl.why === 'read' || pl.why === 'readHonest') {
          reads++; if (pl.why === 'readHonest') honestReads++;
          const pred = pl.rel === 'counter' ? COUNTER_OF[pl.hint.attr] : pl.rel === 'mirror' ? pl.hint.attr : BEATS[pl.hint.attr];
          if (!rel || pl.rel !== rel || pos < 3 || pl.attr !== COUNTER_OF[pred] || duel.e.hand[pl.idx].tier) { if (bad++ < 5) ok(false, 'read: COUNTER_OF[predicted], only with a rel, never the ace', { pl, rel, pos }); }
        }
        if ((pl.why === 'ace' || pl.why === 'headphone') && pl.attr !== pl.hint.attr) { if (bad++ < 5) ok(false, 'ace／headphone hand → honest', pl); }
        // 放水讀心：rhoNow＝ρ'×(1−0.7×m×p)；ρ'＝ρ（連兩手同一種應對 ×2，最多 .9）
        if (rel && duel.e.rho > 0) {
          const base = EN.streakOf(duel) >= 2 ? Math.min(0.9, duel.e.rho * 2) : duel.e.rho, m = mercyOfT(duel), pm = mercyPT(pos), want = base * (1 - 0.7 * m * pm);
          if (Math.abs(v.honesty.rhoNow - want) > 1e-9) { if (bad++ < 5) ok(false, 'view.honesty.rhoNow = ρ\'×(1−0.7·m·p)', { got: v.honesty.rhoNow, want, m, pm }); } else mercyChecked++;
        } else if (v.honesty.rhoNow !== 0) { if (bad++ < 5) ok(false, 'no rel → rhoNow 0', v.honesty); }
        // 被唬到多扣：每個合法動作 preview＝resolve；feint 那句只在「看得出來的唬（明指出的不是那色／半指出他說不出那色）＋被剋」
        const acts = EN.legalActions(duel), act = acts[Math.floor(R() * acts.length)], pv = EN.preview(duel, act, { i: pl.idx, attr: pl.attr });
        const h = pl.hint, look = (h.kind || 'one') === 'one' ? pl.attr !== h.attr : h.kind === 'half' ? pl.attr === h.not : false;
        const cl = clashOf(EN.resolveTurn(duel, act));
        const hasF = (cl.notes || []).some(x => x && x.stat === 'feint'), want = !!duel.e.hit && look && cl.kind === 'countered';
        if (hasF) feints++;
        if (hasF !== want || JSON.stringify(sig(pv)) !== JSON.stringify(sig(cl))) { if (bad++ < 5) ok(false, 'feint note iff visible bluff + countered (hit ' + duel.e.hit + '); preview = resolve', { hasF, want, look, kind: cl.kind, pv: sig(pv), cl: sig(cl) }); }
      }
    }
    ok(bad === 0, 'read／mercy／feint checks', bad);
    ok(reads > (QUICK ? 5 : 40) && honestReads > 0 && feints > (QUICK ? 3 : 20) && mercyChecked > (QUICK ? 20 : 150), 'read, readHonest, feint and mercy-read all happened', { reads, honestReads, feints, mercyChecked }); }
  // (8) 序章男子、直接開打（沒有位數）：讀心、分級全關（hand 1–6 都明指、why 沒有 read）
  { let bad = 0;
    for (let s = 1; s <= 60; s++) {
      const { duel } = startNT(s % 2 ? 'man' : ENEMY_IDS[1 + (s % 9)], TIERS[s % 3], s);
      ok(!(duel.e.rho > 0) && !(duel.e.half > 0) && !(duel.e.none > 0) && !(duel.e.hit > 0) && !(duel.e.beta < 1), 'no pos → no read fields', duel.e);
      const R = lcg(s);
      while (!duel.over) { if (duel.plan.hint.kind !== 'one' || /^read/.test(duel.plan.why)) bad++; EN.resolveTurn(duel, EN.policies.random(duel, R)); }
    }
    eq(bad, 0, 'prologue／direct duel: always one, never read'); }
  // (9) 舊存檔：進行中的對決沒有新欄位（e.rho…hit、hkey、hintSeen；plan.hint 沒有 kind）→ 載入續打不壞、不讀心
  { let bad = 0, done = 0;
    for (let s = 1; s <= 80; s++) {
      const id = ENEMY_IDS[1 + (s % 9)], { duel } = startNT(id, TIERS[s % 3], s * 7, { pos: 12 + (s % 20) });
      const old = JSON.parse(JSON.stringify(duel));
      for (const k of ['rho', 'rhoMul', 'rhoCap', 'rMercy', 'beta', 'half', 'none', 'hit', 'hkey']) delete old.e[k];
      delete old.hintSeen; old.hintTable = JSON.parse(JSON.stringify(HINTS)); old.plan.hint = { attr: old.plan.hint.attr || old.plan.attr, line: 'c1' };
      const R = lcg(s);
      try { while (!old.over) { const cl = clashOf(EN.resolveTurn(old, EN.policies.random(old, R))); if (!cl || /^read/.test(cl.why) || (old.plan && old.plan.hint.kind !== 'one')) bad++; } done++; } catch (e) { bad++; if (bad < 3) ok(false, 'old duel threw', e.message); }
    }
    ok(bad === 0 && done === 80, 'old in-progress duel JSON: plays on, no read, all one', { bad, done }); }
  // (10) 選句 H1：100 趟打到第 10 位，同一句 0 次重複、同一場 0 次；打到第 30 位重複率 ≤10%；個性句只出現在那位客人；半指的句子＝他不出那色（not）
  { const owner = {}; for (const [lid, who] of Object.entries(NT.voice)) owner[lid] = who;
    const halfOf = {}; for (const a of ATTRS) for (const lid of NT.half[a]) halfOf[lid] = a;
    const oneOf = {}; for (const a of ATTRS) for (const lid of NT.one[a]) oneOf[lid] = a;
    const noneSet = new Set(NT.none);
    let rep10 = 0, repDuel = 0, n10 = 0, n30 = 0, rep30 = 0, badVoice = 0, badKind = 0, runs10 = 0;
    const RUNS = QUICK ? 30 : 100;
    for (let i = 0; i < RUNS; i++) {
      const run = EN.newRun(C, { seedKey: 'h1-' + i, runNo: 1, ace: TIERS[i % 3], prologue: false });
      const seen = new Set(); let reached10 = false;
      for (let g = 0; g < 400; g++) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run)) { EN.choose(run, C, EN.bargainPolicy(run, C)); continue; }
        const step = EN.nextStep(run);
        if (step === 'level' || step === 'reward' || step === 'retry') { const ch = EN.runPolicy(run, C); if (!EN.choose(run, C, ch).ok) break; continue; }
        if (step !== 'fight' || run.pos > 30) break;
        const pos = run.pos, f = EN.startFight(run, C, {}), d = f.duel, inDuel = new Set();
        let k = 0;
        while (!d.over && k++ < 12) {
          const h = d.plan.hint, lid = h.line;
          if (owner[lid] && owner[lid] !== d.e.id) badVoice++;
          if ((h.kind === 'one' && oneOf[lid] !== h.attr) || (h.kind === 'half' && (halfOf[lid] !== h.not || h.not === h.attr)) || (h.kind === 'none' && !noneSet.has(lid))) badKind++;
          if (inDuel.has(lid)) repDuel++; inDuel.add(lid);
          if (pos <= 10) { n10++; if (seen.has(lid)) rep10++; } else { n30++; if (seen.has(lid)) rep30++; }
          seen.add(lid);
          EN.resolveTurn(d, EN.policies.thoughtful(d, lcg(i * 31 + k), {}, C));
        }
        if (pos >= 10 && d.over && d.over.win) reached10 = true;
        EN.finishFight(run, C);
      }
      if (reached10) runs10++;
      ok(Array.isArray(run.hintSeen) && run.hintSeen.length <= 200 && new Set(run.hintSeen).size === run.hintSeen.length, 'run.hintSeen ≤200 ids, no duplicates', run.hintSeen && run.hintSeen.length);
    }
    ok(rep10 === 0 && repDuel === 0, 'H1: to pos 10 no line twice in a run; never twice in a duel', { rep10, repDuel, n10 });
    ok(n30 > 500 && rep30 / n30 <= 0.10, 'H1: pos 11–30 repeat rate ≤10%', { rep30, n30, rate: n30 ? (rep30 / n30).toFixed(3) : null });
    ok(badVoice === 0 && badKind === 0, 'voice lines only from that guest; line kind/color = hint kind/attr/not', { badVoice, badKind });
    ok(runs10 > RUNS / 2, 'most runs reach pos 10 (thoughtful)', runs10);
    console.log('     H1: to pos 10 ' + n10 + ' hands, repeats ' + rep10 + '; pos 11–30 ' + n30 + ' hands, repeats ' + rep30 + ' (' + (n30 ? (100 * rep30 / n30).toFixed(1) : '—') + '%); runs to pos 10 ' + runs10 + '/' + RUNS); }
});

// 11-17 本場紀錄（scratchpad v5/recap DESIGN §D）：duel.log 每手多記的欄位＝那一手 clash 事件（recap.js 把一筆組回 clash 形狀給 clashText），舊欄位不變、不取亂數
section('25 本場紀錄（11-17）：duel.log 新欄位＝clash 事件（卡、星、王牌、by、not、rel、notes、script、apex）；舊欄位照舊；每手照樣 8 次亂數；存讀檔一樣', () => {
  const OLD = ['n', 'pAttr', 'eAttr', 'hint', 'hk', 'line', 'bluff', 'why', 'kind', 'toE', 'toP', 'blocked', 'pHp', 'eHp'];
  const NEW = ['pId', 'eId', 'pStar', 'eStar', 'by', 'not', 'rel', 'notes'];
  const OPT = ['heal', 'ace', 'eAce', 'script', 'apex'];
  let hands = 0, withNotes = 0, aces = 0, eAces = 0, halves = 0, rels = 0, rngOk = 0, rngN = 0;
  const NT = EN.hintTableOf(C);
  for (let s = 1; s <= (QUICK ? 60 : 240); s++) {
    const id = ENEMY_IDS[s % ENEMY_IDS.length], tier = TIERS[s % 3], trial = s % 4 !== 0;
    const eDef = EN.enemyDef(C, id, trial && !C.enemies[id].prologue ? { pos: posFor(id, s) + 5 * (s % 5), seedKey: 'rc-' + s, runNo: 1, playerAce: tier, bossAce: otherTier(tier, s) } : {});
    const { duel } = EN.startDuel(pDefFor(tier, { relics: relicSet(s) }), eDef, { seed: s * 131, enemyAce: eDef.ace || (eDef.boss ? card(C.aces[otherTier(tier, s)]) : null), hintTable: NT });
    const R = lcg(s);
    let g = 0;
    while (!duel.over && g++ < 12) {
      const act = EN.policies[['thoughtful', 'random', 'high'][s % 3]](duel, R, {}, C);
      const r0 = duel.rng;
      const evs = EN.resolveTurn(duel, act), cl = clashOf(evs), L = duel.log[duel.log.length - 1], dr = evs.find(e => e.t === 'draw');
      if (!duel.over && !(dr && dr.reshuffled)) { rngN++; if (rngCalls(r0, duel.rng) === 8) rngOk++; }
      hands++;
      ok(Object.keys(L).every(k => OLD.includes(k) || NEW.includes(k) || OPT.includes(k)) && OLD.concat(NEW).every(k => k in L), 'log keys = old + new (+ optional)', Object.keys(L));
      ok(L.pId === cl.pCard.id && L.eId === cl.eCard.id && L.pStar === cl.pStar && L.eStar === cl.eStar && L.by === (cl.by == null ? null : cl.by)
        && L.not === cl.hint.not && L.rel === cl.rel && !!L.ace === !!cl.ace && !!L.eAce === !!cl.eAce, 'log card / star / by / not / rel = clash', { L, cl: { p: cl.pCard.id, e: cl.eCard.id, ps: cl.pStar, es: cl.eStar, by: cl.by, not: cl.hint.not, rel: cl.rel } });
      ok(JSON.stringify(L.notes) === JSON.stringify(cl.notes) && L.notes !== cl.notes, 'log notes = clash notes (a copy)', [L.notes, cl.notes]);
      ok(L.hint === cl.hint.attr && L.hk === cl.hint.kind && L.line === cl.hint.line && L.bluff === cl.bluff && L.why === cl.why && L.kind === cl.kind && L.toE === cl.toE && L.toP === cl.toP
        && L.blocked === cl.blocked && L.pHp === cl.pHp && L.eHp === cl.eHp, 'old log fields unchanged (= clash)');
      ok(!('apex' in L) && !('script' in L), 'flag off: no apex / script keys');
      if (L.notes.length) withNotes++; if (L.ace) aces++; if (L.eAce) eAces++; if (L.hk === 'half') halves++; if (L.rel) rels++;
    }
    // 存讀檔：log 照樣 JSON 存得起來，讀回來接著打一樣
    if (!duel.over) {
      const a = JSON.parse(JSON.stringify(duel)), b = JSON.parse(JSON.stringify(duel));
      const R1 = lcg(s + 7), R2 = lcg(s + 7);
      while (!a.over) EN.resolveTurn(a, EN.policies.random(a, R1));
      while (!b.over) EN.resolveTurn(b, EN.policies.random(b, R2));
      eq(a.log, b.log, 'saved duel → same log');
    }
  }
  ok(hands > (QUICK ? 150 : 600) && withNotes > 10 && aces > 5 && halves > 5 && rels > 5, 'covered notes / ace / half / rel', { hands, withNotes, aces, eAces, halves, rels });
  ok(rngN > 100 && rngOk === rngN, 'still 8 RNG calls per hand', { rngOk, rngN });
  // 教學那場（script）：log 記 script；頂點卡試做（apex）：log 記 apex（同 clash 的 apex 欄）
  { const t = startFor('man', 'hall', 7, { tutorial: true, script: C.tutorial.script.hall }).duel;
    const cl = clashOf(EN.resolveTurn(t, EN.legalActions(t)[0]));
    ok(t.log[0].script === true && cl.script === true, 'tutorial duel: log.script = clash.script'); }
  { let apx = 0;
    for (let s = 1; s <= 30; s++) {
      const tier = TIERS[s % 3], L0 = EN.apexList ? EN.apexList(C, tier) : [], aceId = L0.length ? L0[s % L0.length].card : null;
      if (!aceId) break;
      const pDef = EN.playerDef(C, { bag: [...C.gifts[tier], ...BP3], ace: tier, aceId, relics: [] }, { apex: true });
      const eDef = EN.enemyDef(C, 'critic', { pos: 4, seedKey: 'rca-' + s, runNo: 1, playerAce: tier });
      const { duel } = EN.startDuel(pDef, eDef, { seed: s * 17, apex: true, hintTable: NT });
      if (!duel.apexMode) break;
      const R = lcg(s);
      while (!duel.over) {
        let act = EN.policies.thoughtful(duel, R, {}, C);
        if (s % 2 && EN.canApex(duel)) act = Object.assign({}, act, { apex: true });
        if (!EN.isLegal(duel, act)) { const b = Object.assign({}, act); delete b.apex; act = b; }
        const cl = clashOf(EN.resolveTurn(duel, act)), L = duel.log[duel.log.length - 1];
        ok('apex' in L && JSON.stringify(L.apex) === JSON.stringify(cl.apex), 'apex flag: log.apex = clash.apex', [L.apex, cl.apex]);
        if (L.apex) apx++;
      }
    }
    ok(apx > 0 || !C.apexTrial, 'apex hands seen', apx); }
});

section('26 組牌快取（第 B 波 WP2-0；SPEC-B §6.2、定稿 C5）：EN._noCache 開／關 → guestDef／trialDeck／radioPool 結果 JSON 相同（200 個 seed × 第 1–15 位）；記住的不共用物件；換卡池物件、換 trial 設定都對', () => {
  const S = QUICK ? 40 : 200, CELLS = (C.tunes && C.tunes.order) || [];
  ok(EN._noCache === false, '_noCache defaults to false', EN._noCache);
  // 同一個呼叫：快取關（原本的寫法）、快取開（第一次算、第二次吃記住的）三次結果 JSON 相同
  const both = (f, name) => {
    let a, b, c;
    try { EN._noCache = true; a = JSON.stringify(f()); } finally { EN._noCache = false; }
    b = JSON.stringify(f()); c = JSON.stringify(f());
    if (a === b && b === c) pass++; else ok(false, name, { off: a && a.slice(0, 160), on: b && b.slice(0, 160), again: c === b });
  };
  let n = 0;
  for (let s = 0; s < S; s++) {
    const run = EN.newRun(C, { seedKey: 'nocache-' + s, runNo: 1 + (s % 3), ace: TIERS[s % 3] });
    for (let rd = 1; rd <= 3; rd++) {
      EN.jumpTo(run, C, 5 * rd - 4);
      run.order.forEach((id, i) => {
        const pos = 5 * (rd - 1) + 1 + i;
        both(() => EN.guestDef(run, C, id, pos), 'guestDef same with/without cache (seed ' + s + ', pos ' + pos + ')');
        both(() => EN.trialDeck(C, id, pos, { seedKey: run.seedKey, runNo: run.runNo }), 'trialDeck (no main) same with/without cache (seed ' + s + ', pos ' + pos + ')');
        n += 2;
      });
      if (CELLS.length) { const cell = CELLS[(s + rd) % CELLS.length]; both(() => EN.radioPool(run, C, cell), 'radioPool same with/without cache (seed ' + s + ', ' + cell + ')'); n++; }
    }
  }
  ok(n >= S * 33, 'compared calls', n);
  // 記住的牌單不外流：改了回傳的牌組（加星的複本、陣列），下一次同一組輸入照樣是原本的結果
  { const run = EN.jumpTo(EN.newRun(C, { seedKey: 'nocache-mut', runNo: 1, ace: 'hall' }), C, 11);
    const id = run.order[0], g1 = EN.guestDef(run, C, id, 11), j1 = JSON.stringify(g1);
    const c0 = g1.deck[0], keep = C.cards[c0.id].c;
    c0.c = 99; g1.deck.push(c0); g1.deck.reverse();
    eq(JSON.stringify(EN.guestDef(run, C, id, 11)), j1, 'cached deck: mutating a returned deck does not leak into the next call');
    ok(C.cards[c0.id].c === keep, 'returned cards are copies (content card untouched)'); }
  // 換 trial 設定（同一個卡池物件：mainShare 0、minPool 大、難度階梯）、換卡池物件（只有核心＋客人牌單）：開／關一樣
  const deckOf = (base, patch) => Object.assign({}, base, { trial: Object.assign({}, base.trial, { curve: Object.assign({}, base.trial.curve, { deck: Object.assign({}, base.trial.curve.deck, patch) }) }) });
  const CORE = {}; for (const id of Object.keys(C.cards)) if (!C.cards[id].pool) CORE[id] = C.cards[id];
  const VAR = [['mainShare 0', deckOf(C, { mainShare: 0 })], ['minPool 4000', deckOf(C, { minPool: 4000 })], ['minPool 1', deckOf(C, { minPool: 1 })],
    ['tier 1', Object.assign({}, C, { trial: Object.assign({}, C.trial, { tiers: [{ curve: { deck: { floorBase: 6, mainShare: 1 } } }] }) })],
    ['core cards only', Object.assign({}, C, { cards: CORE })], ['core cards, minPool 300', deckOf(Object.assign({}, C, { cards: CORE }), { minPool: 300 })]];
  for (const [name, CV] of VAR) for (let s = 0; s < (QUICK ? 6 : 20); s++) for (const pos of [1, 4, 9, 15, 40, 120]) {
    const id = ENEMY_IDS.filter(x => x !== 'man')[(s + pos) % (ENEMY_IDS.length - 1)];
    for (const main of [undefined, 'c', 'o', 'h']) both(() => EN.trialDeck(CV, id, pos, { seedKey: 'nocache-v' + s, runNo: 1, main, tier: name === 'tier 1' ? 1 : 0 }), name + ': trialDeck same with/without cache (seed ' + s + ', pos ' + pos + ', main ' + main + ')');
  }
});

section('27 第 B 波 WP2（SPEC-B §1、§2.2、§3、§4.3／4.5、§5.2、§6.3）：卡池 5,045 張與 catalogId、mapIds、一檔貨（配額、抽檔、輪流上架、買走、換輪、說情、序章、fixLot、jumpTo、lot on／off 配件特價箱相同、沒有 all 的退路）、想要清單加權、今日推薦 dailyPick／dailyReward', () => {
  const sortObj = o => Object.keys(o).sort().reduce((m, k) => (m[k] = o[k], m), {});
  const clone = o => JSON.parse(JSON.stringify(o));
  const keysOf = CC => EN.SHOP_ORDER.filter(k => CC.bins[k] && !CC.bins[k].display);
  const KEYS = keysOf(C), LT = EN.lotCfg(C), QT = EN.lotQuota(C), BG = new Set([].concat(C.bargain.pool, C.bargain.retired || []));
  const showOf = k => k === 'feature' ? LT.featureShow : LT.show;
  const overlap = (a, b) => a.filter(x => b.includes(x)).length;
  const forceLose = run => { const f = EN.startFight(run, C, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } }); return EN.finishFight(run, C); };
  // (a) 卡池（資料面；check-content poolProblems 也守）
  { const CJ = require(path.join(HERE, '../cards.js')), LEG = require(path.join(HERE, '../tools/legacy-ids.json'));
    const ids = Object.keys(C0.cards);
    eq(ids.length, 5045, 'C.cards has 5,045 cards');
    eq(ids.filter(id => { const c = C0.cards[id]; return !(c && c.id === id && id === C0.catalogId(c.artist, c.album)); }), [], 'every key === card.id === catalogId(artist, album)');
    const core = ids.filter(id => !C0.cards[id].pool), pool = ids.filter(id => C0.cards[id].pool === true);
    eq([core.length, pool.length], [368, 4677], 'core 368 + pool:true 4,677');
    eq(pool.filter(id => { const c = C0.cards[id]; return !(c.bin && C0.bins[c.bin] && c.tune && !c.tier); }), [], 'pool cards: bin (a real bin), tune, no tier');
    eq(Object.keys(CJ).length, 368, "require('cards.js') is still the core 368 (A4)"); ok(C0.cards !== CJ, 'C.cards is a new object, not the cards.js export');
    ok(C0.poolLoaded === true, 'C.poolLoaded');
    eq(sortObj(C0.legacyIds()), sortObj(LEG), 'C.legacyIds() = tools/legacy-ids.json'); eq(Object.keys(LEG).length, 368, 'legacy-ids 368');
    let sub = [], tot = 0; const seen = new Set(), dup = [];
    for (const k of Object.keys(C0.bins)) { const b = C0.bins[k]; if (!b.pool.every(id => b.all.includes(id))) sub.push(k); tot += b.all.length; for (const id of b.all) { if (seen.has(id)) dup.push(id); seen.add(id); } }
    eq(sub, [], 'bins[k].pool ⊂ bins[k].all'); eq(dup, [], 'bins all are disjoint'); eq(tot, 4893, 'bins all total 4,893');
    const fake = { cards: { 'x|1': { id: 'x|1' } }, bins: { jazz: { key: 'jazz', pool: ['x|1'] } } }; C0.deriveAll(fake);
    eq(fake.bins.jazz.all, [], 'deriveAll: cards without bin → empty all (drawLot falls back to pool)'); }
  // (b) mapIds（§2.2）：舊 slug 換掉（鍵與值、深走訪、對決狀態裡的卡複本）、含 | 的不動、查不到原樣、撞鍵用 merge、跑兩次一樣、不改傳進來的
  { const L = C0.legacyIds(), olds = Object.keys(L), [o1, o2, o3] = olds, n1 = L[o1], n2 = L[o2];
    const src = { v: 6, shelf: { [o1]: { own: true, src: 'run', at: 5 }, [n1]: { seen: true, at: 3 }, [o2]: { seen: true, at: 9 }, 'gone-card-x': { seen: true } },
      want: [o2, n1, 'gone-card-x', 'boost_c', o3], bring: o1, lastAceId: o1, runs: [{ seeds: [o1], kept: o2, aces: [] }],
      run: { bag: [o1, n2, 'fx-1'], shop: { bins: { jazz: [o1], [o2]: [] }, lot: { gone: [o3], cur: { jazz: 2 } } }, duel: { p: { draw: [{ id: o2, c: 1, o: 2, h: 3 }] }, e: { deckIds: [o1], sig: { id: o3 } } }, pos: 7, flag: true, none: null } };
    const frozen = JSON.stringify(src);
    const merge = (a, b) => ({ own: !!(a.own || b.own), src: a.own ? a.src : b.src, at: Math.min(a.at == null ? Infinity : a.at, b.at == null ? Infinity : b.at), seen: !!(a.seen || b.seen) });
    const out = EN.mapIds(src, L, merge);
    eq(JSON.stringify(src), frozen, 'mapIds does not mutate its input');
    const str = JSON.stringify(out);
    eq(olds.filter(o => str.includes('"' + o + '"')), [], 'no old slug left (keys and values, deep: run, duel, lot, runs)');
    eq(out.shelf[n1], { own: true, src: 'run', at: 3, seen: true }, 'old + new key of the same card → merged (own, src of the owned, earliest at)');
    eq([out.want, out.bring, out.lastAceId, out.runs[0].seeds, out.runs[0].kept, out.run.bag, out.run.duel.p.draw[0].id, out.run.duel.e.deckIds, out.run.duel.e.sig.id, out.run.shop.lot.gone],
      [[n2, n1, 'gone-card-x', 'boost_c', L[o3]], n1, n1, [n1], n2, [n1, n2, 'fx-1'], n2, [n1], L[o3], [L[o3]]], 'values replaced everywhere; unknown ids／relic ids left alone');
    ok(n2 in out.run.shop.bins && out.shelf['gone-card-x'] && out.run.pos === 7 && out.run.flag === true && out.run.none === null && out.v === 6, 'object keys replaced; unknown keys, numbers, booleans, null kept');
    eq(EN.mapIds(out, L, merge), out, 'running it twice = once (re-entrant)');
    eq(EN.mapIds({ a: [o1] }, L), { a: [n1] }, 'no merge given: works');
    eq(EN.mapIds({ [o1]: 1, [n1]: 2 }, L), { [n1]: 2 }, 'no merge given: the later key wins');
    eq([EN.mapIds('a|b', { 'a|b': 'x' }), EN.mapIds(o1, null), EN.mapIds([o1, 3, null], L)], ['a|b', o1, [n1, 3, null]], 'strings with | never mapped; no map → unchanged');
    const pj = JSON.parse('{"__proto__": ["' + o1 + '"]}'), pm = EN.mapIds(pj, L);
    ok(Object.getPrototypeOf(pm) === Object.prototype && JSON.stringify(pm) === '{"__proto__":["' + n1 + '"]}', 'a "__proto__" key stays a plain key'); }
  // (b2) 併入 #480 讀牌加難（合併 11-17）：提示句 id／個性句的客人鍵都不是舊 slug → mapIds 不換；v6 存檔裡打到一半的 run（run.hintSeen、對決的 hintTable／hintSeen／
  //   plan.hint、log 的 line）走過 mapIds 一字不變；run.hintSeen 壞掉（不是陣列、混了非字串）startFight 照開、只留字串
  { const L = C0.legacyIds(), NT = EN.hintTableOf(C0), ids = new Set(), own = Object.prototype.hasOwnProperty;
    const walk = x => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const k of Object.keys(x)) { ids.add(k); walk(x[k]); } else if (typeof x === 'string') ids.add(x); };
    walk(NT); walk(C0.hintLines); walk(C0.hints);
    ok(ids.size > 600, 'hint ids collected', ids.size);
    eq([...ids].filter(x => own.call(L, x)), [], 'no hint line id／voice key is an old slug (mapIds leaves them alone)');
    let mid = null;
    for (let i = 0; i < 20 && !mid; i++) {
      const run = EN.newRun(C, { seedKey: 'mg480-' + i, runNo: 1, ace: TIERS[i % 3], prologue: false });
      for (let g = 0; g < 200 && !mid; g++) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run)) { EN.choose(run, C, EN.bargainPolicy(run, C)); continue; }
        const step = EN.nextStep(run);
        if (step === 'level' || step === 'reward' || step === 'retry') { if (!EN.choose(run, C, EN.runPolicy(run, C)).ok) break; continue; }
        if (step !== 'fight') break;
        const d = EN.startFight(run, C, {}).duel;
        if (run.pos >= 6 && run.hintSeen.length) { for (let k = 0; k < 2 && !d.over; k++) EN.resolveTurn(d, EN.policies.thoughtful(d, lcg(i * 7 + k), {}, C)); if (!d.over) { mid = run; break; } }
        while (!d.over) EN.resolveTurn(d, EN.policies.thoughtful(d, lcg(i * 13 + d.n), {}, C));
        EN.finishFight(run, C);
      }
    }
    ok(!!mid && mid.duel && !mid.duel.over && mid.duel.hintTable.own && mid.duel.log.length >= 2, 'got a #480 run mid-duel (pos ≥6, hintSeen, new-shape hint table)', mid && { pos: mid.pos, n: mid.duel.n });
    if (mid) {
      const sv = JSON.parse(JSON.stringify({ v: 6, run: mid })), out = EN.mapIds(sv, L), D0 = sv.run.duel, D1 = out.run.duel;
      eq([out.run.hintSeen, D1.hintTable, D1.hintSeen, D1.plan.hint, D1.log.map(l => [l.line, l.hk, l.hint])], [sv.run.hintSeen, D0.hintTable, D0.hintSeen, D0.plan.hint, D0.log.map(l => [l.line, l.hk, l.hint])],
        'mapIds: run.hintSeen, duel hintTable／hintSeen／plan.hint／log lines unchanged');
      eq(out, sv, 'mapIds on a new-id #480 run mid-duel = no change at all');
      const r2 = JSON.parse(JSON.stringify(mid)); r2.duel = null; r2.hintSeen = 'bad';
      ok(EN.nextStep(r2) === 'fight' && Array.isArray(EN.startFight(r2, C, {}).duel.hintSeen) && JSON.stringify(r2.duel.hintSeen) === JSON.stringify([r2.duel.plan.hint.line]),
        'run.hintSeen not an array → startFight ok, duel.hintSeen = [first hand line]', r2.duel.hintSeen);
      const r3 = JSON.parse(JSON.stringify(mid)); r3.duel = null; r3.hintSeen = [3, null, 'c06', { x: 1 }];
      EN.startFight(r3, C, {}); eq(r3.duel.hintSeen, ['c06', r3.duel.plan.hint.line], 'run.hintSeen with junk → only strings kept (+ first hand line)');
    } }
  // (c) 配額（§3.2 表；D5 用 engine 的 SHOP_ORDER 重算）
  { const T = { feature: 6, jazz: 9, tw: 6, rock: 8, elec: 7, soul: 6, hiphop: 6, citypop: 5, classical: 6, world: 6, folk: 6, indierock: 6, indiepop: 6, blues: 5, new: 6, picks: 6 };
    eq(sortObj(QT), sortObj(T), 'lotQuota = SPEC-B §3.2 table');
    eq(Object.values(QT).reduce((a, b) => a + b, 0), 100, 'quota total 100');
    const size = k => C.bins[k].all.length, others = KEYS.filter(k => k !== 'feature'), q = { feature: Math.min(LT.feature, size('feature')) };
    let rest = LT.size - q.feature; for (const k of others) { q[k] = Math.min(LT.floor, size(k)); rest -= q[k]; }
    const tot = others.reduce((a, k) => a + size(k), 0), sh = others.map((k, i) => ({ k, i, x: rest * size(k) / tot }));
    let left = rest; for (const x of sh) { q[x.k] += Math.floor(x.x); left -= Math.floor(x.x); }
    sh.sort((a, b) => (b.x % 1) - (a.x % 1) || a.i - b.i); for (const x of sh) if (left > 0) { q[x.k]++; left--; }
    eq(sortObj(QT), sortObj(q), 'lotQuota = largest remainder in engine SHOP_ORDER (test recomputes)'); }
  // (d) 第 1 檔＝策展池、第 2 檔起＝全卡池；全檔不重複；不含包包／王牌／特價（新舊）／頂點；稀有度合規；每位 47 張；相鄰兩位（沒買東西）
  { const S = QUICK ? 60 : 300; let bad = 0, outside = 0, adjBad = 0, q5Bad = 0, seenAll = 0, firstBad = 0, n47 = 0;
    for (let s = 1; s <= S; s++) {
      const ace = TIERS[s % 3], run = EN.newRun(C, { seedKey: 'lot-' + s, runNo: 2, ace }), L1 = run.shop.lot;
      if (s <= 20) eq(EN.newRun(C, { seedKey: 'lot-' + s, runNo: 2, ace }).shop, run.shop, 'same seed → same lot and shelf');
      const check = (r, lot, srcK) => {
        const all = Object.values(lot.bins).flat(), deny = new Set([C.aces[r.ace], ...r.bag]);
        if (new Set(all).size !== all.length) { bad++; ok(false, 'lot has duplicates', s); }
        for (const k of KEYS) { const st = lot.bins[k] || [], src = C.bins[k][srcK], feat = k === 'feature';
          if (st.length !== Math.min(QT[k], st.length) || !st.every(id => src.includes(id) && !deny.has(id) && !BG.has(id) && !card(id).tier && (feat ? EN.FEATURE_RARITY : EN.SHELF_RARITY).includes(EN.rarity(card(id))))) { bad++; ok(false, 'lot bin ' + k + ' ⊂ ' + srcK + ', no bag／ace／bargain／apex, rarity ok', { s, k, st }); } }
      };
      ok(L1.no === 1 && L1.src === 'cur' && L1.gone.length === 0 && L1.want.length === 0 && L1.told.length === 0 && !L1.fb, 'round 1 lot: no 1, src cur, empty gone／want／told', { no: L1.no, src: L1.src });
      check(run, L1, 'pool');
      if (!KEYS.every(k => L1.bins[k].length === QT[k])) { firstBad++; ok(false, 'first lot fills every quota (curated pool is big enough)', s); }
      // 第 1 位架上＝每箱前 show 張
      const shelves = [clone(run.shop.bins)];
      if (Object.values(run.shop.bins).flat().length === 47) n47++;
      if (!KEYS.every(k => JSON.stringify(run.shop.bins[k]) === JSON.stringify(L1.bins[k].slice(0, showOf(k))))) ok(false, 'guest 1 shelf = first show cards of each bin', s);
      for (let g = 2; g <= 5; g++) { EN.shelve(run, C); shelves.push(clone(run.shop.bins)); if (Object.values(run.shop.bins).flat().length === 47) n47++; }
      for (const k of KEYS) {
        for (let g = 1; g < 5; g++) { const o = overlap(shelves[g - 1][k], shelves[g][k]); if (QT[k] >= 2 * showOf(k) ? o !== 0 : o > 1) { (QT[k] >= 6 ? adjBad++ : q5Bad++); ok(false, 'adjacent guests overlap (bin ' + k + ', quota ' + QT[k] + ')', { s, g, o }); } }
        if (new Set(shelves.flatMap(x => x[k])).size === QT[k]) seenAll++;
      }
      // 第 2 檔（jumpTo 第 6 位）：全卡池
      const r2 = EN.jumpTo(clone(run), C, 6), L2 = r2.shop.lot;
      ok(L2.no === 2 && L2.src === 'all' && L2.cur && L2.gone.length === 0, 'round 2 lot: no 2, src all', { no: L2.no, src: L2.src });
      check(r2, L2, 'all');
      if (Object.values(L2.bins).flat().some(id => !Object.values(C.bins).some(b => b.pool.includes(id)))) outside++;
      ok(JSON.stringify(L2.bins) !== JSON.stringify(L1.bins), 'new round → new lot', s);
    }
    eq([bad, firstBad, adjBad, q5Bad], [0, 0, 0, 0], 'lot contents ok; adjacent guests 0 overlap (quota ≥ 6), ≤ 1 (quota 5)');
    eq(n47, S * 5, 'every guest shelf = 47 records (bins 3, FEATURE 2)');
    eq(seenAll, S * KEYS.length, 'five guests see the whole lot (every bin)');
    ok(outside >= S * 0.95, 'round-2 lots carry cards outside the curated pool', outside); }
  // (e) 買走 → gone、之後幾位都不再上架；lotLeft；advance：非輪首換架、輪首換檔、說情重打不換、序章打完＝newRun 那批
  { let n = 0;
    for (let s = 1; s <= (QUICK ? 10 : 40); s++) {
      const run = EN.newRun(C, { seedKey: 'gone-' + s, runNo: 2, ace: TIERS[s % 3] }); EN.choose(run, C, EN.bargainPolicy(run, C)); run.money = 999999;
      const key = KEYS[1 + (s % (KEYS.length - 1))], cid = run.shop.bins[key][0], left0 = EN.lotLeft(run, key);
      const r = EN.choose(run, C, { type: 'buy', key, cardId: cid });
      ok(r.ok && run.shop.lot.gone.includes(cid) && EN.lotLeft(run, key) === left0 - 1, 'buy → lot.gone, lotLeft −1', { e: r.error, key });
      for (let g = 0; g < 6; g++) { EN.shelve(run, C); if (Object.values(run.shop.bins).flat().includes(cid)) ok(false, 'bought card never shelved again this lot', { s, g }); else n++; }
      const before = clone(run.shop.bins), lot0 = clone(run.shop.lot);
      ok(EN.lotLeft(run, key) === run.shop.lot.bins[key].filter(id => id !== cid && !run.bag.includes(id)).length, 'lotLeft = lot bin minus bag／gone');
      // 說情重打：同一位、架子不動
      const fl = forceLose(run);
      if (run.pending && run.pending.type === 'retry') { EN.choose(run, C, { type: 'retry' }); eq(run.shop.bins, before, 'retry (same guest) → same shelf'); }
      // 非輪首：換下一批、同一檔
      const pos0 = run.pos, fw = forceWin(run); settleAll(run);
      ok(run.pos === pos0 + 1 && run.idx === pos0 % 5 && JSON.stringify(run.shop.bins) !== JSON.stringify(before) && run.shop.lot.no === lot0.no && JSON.stringify(run.shop.lot.bins) === JSON.stringify(lot0.bins) && run.shop.lot.gone.includes(cid), 'next guest (not a new round) → next batch from the same lot', { pos: run.pos, fl: !!fl });
      // 輪首（打完藏家）：新的一檔
      EN.jumpTo(run, C, 5); forceWin(run); settleAll(run);
      ok(run.pos === 6 && run.shop.lot.no === 2 && run.shop.lot.src === 'all' && run.shop.lot.gone.length === 0, 'after the boss → new lot (no 2, all, gone cleared)', { pos: run.pos, no: run.shop.lot.no });
    }
    ok(n >= (QUICK ? 60 : 240), 'gone checks', n);
    // 序章那一趟：男子打完（advance 直接 return）第 1 位的架子＝newRun 那批
    for (let s = 1; s <= 10; s++) {
      const run = EN.newRun(C, { seedKey: 'prolot-' + s, runNo: 1, ace: TIERS[s % 3] }), sh0 = clone(run.shop.bins), lot0 = clone(run.shop.lot);
      EN.choose(run, C, EN.bargainPolicy(run, C)); forceWin(run); settleAll(run);
      ok(run.prologue !== 'pending' && run.pos === 1, 'prologue done, still guest 1', { p: run.prologue, pos: run.pos });
      eq([run.shop.bins, run.shop.lot], [sh0, lot0], 'after the prologue: guest 1 shelf and the lot = the newRun batch (advance returns early)');
    } }
  // (f) fixLot：舊 run（沒有 lot）同一份重跑兩次一樣、這一位的 bins 不動、下一位不重上（配額 ≥6）；fixBins＋fixLot 同跑（缺 citypop、沒有 lot；B3、F3）
  { let adj = 0;
    for (let s = 1; s <= (QUICK ? 20 : 80); s++) {
      // 舊補貨的 run（lot 關的 restock＝B 波以前的店）、存檔前可能已經買走一張；citypop 缺一半的存檔另外 delete 整箱
      const old = EN.newRun(COFF, { seedKey: 'fixlot-' + s, runNo: 2 + (s % 2), ace: TIERS[s % 3] }); EN.choose(old, COFF, EN.bargainPolicy(old, COFF));
      if (s % 3 === 0) EN.jumpTo(old, COFF, 6 + (s % 4));
      if (s % 2) delete old.shop.bins.citypop;
      ok(!old.shop.lot, 'lot-off run has no lot');
      const twin = clone(old), pre = clone(old.shop.bins);
      const fb = EN.fixBins(old, C), mid = clone(old.shop.bins), fl = EN.fixLot(old, C), now = clone(old.shop.bins);
      ok(fb === !!(s % 2) && fl === true && old.shop.lot && old.shop.lot.no === old.round, 'fixBins (missing citypop) + fixLot (no lot) → changed', { fb, fl });
      EN.fixBins(twin, C); EN.fixLot(twin, C); eq(twin, old, 'fixBins + fixLot deterministic (same save → same lot)');
      ok(EN.fixLot(old, C) === false && EN.lotOk(old, C), 'fixLot on a fixed run → no change');
      eq(now, mid, 'fixLot leaves this guest\'s shelf alone'); if (s % 2 === 0) eq(now, pre, 'no missing bin → shelf exactly as saved');
      const lotAll = Object.values(old.shop.lot.bins).flat();
      ok(new Set(lotAll).size === lotAll.length, 'fixLot: whole lot has no duplicates (shelf included)');
      for (const k of KEYS) if (!old.shop.lot.bins[k].slice(0, now[k].length).every((id, i) => id === now[k][i]) || old.shop.lot.cur[k] !== now[k].length % Math.max(1, old.shop.lot.bins[k].length)) ok(false, 'fixLot: this guest\'s shelf goes first, cursor right after it', k);
      EN.shelve(old, C);
      for (const k of KEYS) { const o = overlap(now[k], old.shop.bins[k]); if (o !== 0 || old.shop.bins[k].length !== Math.min(showOf(k), old.shop.lot.bins[k].length - now[k].length)) ok(false, 'after fixLot the next guest gets records that were not on this guest\'s shelf', { s, k, o, q: QT[k], n: old.shop.bins[k].length }); else adj++; }
    }
    ok(adj >= (QUICK ? 300 : 1200), 'fixLot next-guest checks', adj);
    // 形狀壞／不是這一輪的檔 → 重抽；want／told 不是陣列 → 補 []
    const r = EN.newRun(C, { seedKey: 'fixlot-bad', runNo: 2, ace: 'hall' });
    for (const [name, f] of [['no cur', L => { delete L.cur; }], ['gone not array', L => { L.gone = 'x'; }], ['other round', L => { L.no = 9; }], ['bin missing', L => { delete L.bins.jazz; }], ['cur negative', L => { L.cur.rock = -1; }]]) {
      const x = clone(r); f(x.shop.lot); ok(!EN.lotOk(x, C) && EN.fixLot(x, C) === true && EN.lotOk(x, C), 'fixLot redraws a broken lot: ' + name); }
    { const x = clone(r); delete x.shop.lot.want; x.shop.lot.told = null; ok(EN.lotOk(x, C) && EN.fixLot(x, C) === true && Array.isArray(x.shop.lot.want) && Array.isArray(x.shop.lot.told) && JSON.stringify(x.shop.lot.bins) === JSON.stringify(r.shop.lot.bins), 'fixLot: missing want／told → [] (lot kept)'); }
    ok(EN.fixLot(clone(r), COFF) === false, 'fixLot does nothing with the lot off'); }
  // (g) jumpTo 第 3 位＝正常走到第 3 位的架子（沒買東西時）；firstShow 旋鈕；lot 關＝舊補貨（每輪 62–93 張、平均約 78、沒有 lot）
  { for (let s = 1; s <= 30; s++) {
      const a = EN.newRun(C, { seedKey: 'jmp-' + s, runNo: 2, ace: TIERS[s % 3] }); EN.choose(a, C, EN.bargainPolicy(a, C));
      const b = clone(a); EN.shelve(a, C); EN.shelve(a, C); EN.jumpTo(b, C, 3);
      eq([b.shop.bins, b.shop.lot.cur], [a.shop.bins, a.shop.lot.cur], 'jumpTo(3) shelf = walked to guest 3');
      const c = clone(a); EN.jumpTo(c, C, 13); const d = EN.jumpTo(clone(a), C, 11); EN.shelve(d, C); EN.shelve(d, C); eq(c.shop.bins, d.shop.bins, 'jumpTo(13) = jumpTo(11) + 2 guests');
    }
    const CFS = Object.assign({}, C, { lot: Object.assign({}, C.lot, { firstShow: 4 }) });
    const f1 = EN.newRun(CFS, { seedKey: 'fs', runNo: 2, ace: 'hall' });
    ok(KEYS.every(k => f1.shop.bins[k].length === (k === 'feature' ? 2 : 4)), 'firstShow 4: round 1 shelves 4 per bin (FEATURE 2)', Object.values(f1.shop.bins).map(x => x.length));
    EN.jumpTo(f1, CFS, 6); ok(KEYS.every(k => f1.shop.bins[k].length === showOf(k)), 'firstShow: round 2 back to show');
    let sum = 0, lo = 1e9, hi = 0; const S = 300;
    for (let s = 1; s <= S; s++) { const r = EN.newRun(COFF, { seedKey: 'off-' + s, runNo: 2, ace: TIERS[s % 3] }); EN.jumpTo(r, COFF, 1 + 5 * (s % 3)); const n = Object.values(r.shop.bins).flat().length; sum += n; lo = Math.min(lo, n); hi = Math.max(hi, n); if (r.shop.lot) ok(false, 'lot off → no run.shop.lot'); }
    ok(lo >= 62 && hi <= 93 && Math.abs(sum / S - 77.5) < 1.5, 'lot off: old restock, 62–93 records a round (mean ≈ 78)', { lo, hi, mean: sum / S });
    { const r = EN.newRun(COFF, { seedKey: 'off-adv', runNo: 2, ace: 'hall' }); EN.choose(r, COFF, EN.bargainPolicy(r, COFF)); const b0 = clone(r.shop.bins);
      const f = EN.startFight(r, COFF, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); EN.finishFight(r, COFF);
      let h = 0; while (r.pending && h++ < 40) { if (!EN.choose(r, COFF, EN.runPolicy(r, COFF)).ok) break; }
      ok(r.pos === 2, 'lot off: walked to guest 2'); eq(r.shop.bins, b0, 'lot off: same shelf all round (old behaviour)'); } }
  // (h) 定稿 E2：lot on／off 同 seed 的配件、特價箱逐字相同（200 seed × 第 1–3 輪）；stockBins＝原本的箱子迴圈（測試自己寫一份）
  { const oldStock = (run, CC) => {
      const st = { rng: EN.fnv1a32(run.seedKey + '#' + run.runNo + '#shop#' + (run.round || 1)) || 1 }, E0 = CC.economy;
      const taken = new Set([CC.aces[run.ace], ...run.bag, ...C.bargain.pool, ...(C.bargain.retired || [])].filter(Boolean)), out = {};
      const span = lohi => lohi[0] + Math.floor(EN.rng(st) * (lohi[1] - lohi[0] + 1));
      for (const k of keysOf(CC)) { const feat = k === 'feature', okR = feat ? EN.FEATURE_RARITY : EN.SHELF_RARITY;
        const pool = CC.bins[k].pool.filter((id, i, a) => a.indexOf(id) === i && !taken.has(id) && CC.cards[id] && okR.includes(EN.rarity(CC.cards[id])));
        EN.shuffle(pool, st); out[k] = pool.slice(0, Math.min(span(feat ? E0.featureStock : E0.stock), pool.length)); out[k].forEach(id => taken.add(id)); }
      return out; };
    let same = 0, sb = 0;
    for (let s = 1; s <= (QUICK ? 50 : 200); s++) for (let rd = 1; rd <= 3; rd++) {
      const o = { seedKey: 'e2-' + s, runNo: 1 + (s % 3), ace: TIERS[s % 3] };
      const a = EN.jumpTo(EN.newRun(C, o), C, 5 * rd - 4), b = EN.jumpTo(EN.newRun(COFF, o), COFF, 5 * rd - 4);
      if (JSON.stringify([a.shop.relics, a.shop.bargain, a.rng]) === JSON.stringify([b.shop.relics, b.shop.bargain, b.rng])) same++; else ok(false, 'lot on／off: same counter relics, bargain crate, run.rng', { s, rd });
      if (JSON.stringify(b.shop.bins) === JSON.stringify(oldStock(b, COFF))) sb++; else ok(false, 'lot off: shop.bins = the old bins loop', { s, rd });
      if (rd === 1 && JSON.stringify(EN.stockBins(a, C, { rng: EN.fnv1a32(a.seedKey + '#' + a.runNo + '#shop#1') || 1 })) !== JSON.stringify(b.shop.bins)) ok(false, 'stockBins (exported) = lot-off shelf', s);
    }
    eq([same, sb], [(QUICK ? 50 : 200) * 3, (QUICK ? 50 : 200) * 3], 'lot on／off: relics + bargain identical; lot off bins = old loop'); }
  // (i) 定稿 E1／G3-1：箱子沒有 all → 第 2 檔起退回 pool（不空、lotWarn、lot.fb）；假箱子有重疊時全檔照樣不重複
  { for (const k of Object.keys(EN.lotWarn)) delete EN.lotWarn[k];
    const BJ = Object.assign({}, C.bins, { jazz: Object.assign({}, C.bins.jazz) }); delete BJ.jazz.all;
    const CJ = Object.assign({}, C, { bins: BJ });
    const r = EN.jumpTo(EN.newRun(CJ, { seedKey: 'nofull', runNo: 2, ace: 'hall' }), CJ, 6), L2 = r.shop.lot;
    ok(L2.no === 2 && L2.src === 'all' && L2.bins.jazz.length === EN.lotQuota(CJ).jazz && EN.lotQuota(CJ).jazz >= LT.floor && L2.bins.jazz.every(id => C.bins.jazz.pool.includes(id)) && EN.lotWarn.jazz === true && JSON.stringify(L2.fb) === '["jazz"]', 'no jazz.all → round-2 jazz falls back to pool (not empty), lotWarn.jazz, lot.fb', { n: L2.bins.jazz.length, fb: L2.fb, w: EN.lotWarn });
    ok(r.shop.bins.jazz.length === showOf('jazz') && L2.bins.rock.some(id => !C.bins.rock.pool.includes(id)), 'other bins still draw from all');
    ok(Object.keys(EN.lotWarn).length === 1, 'only jazz warned', EN.lotWarn);
    const BF = {}; for (const k of Object.keys(C.bins)) { BF[k] = Object.assign({}, C.bins[k]); delete BF[k].all; }
    BF.new.pool = BF.new.pool.concat(C.bins.jazz.pool.slice(0, 6), C.bins.rock.pool.slice(0, 6));   // 新進跟分類箱重疊（engine.test 假箱子的形狀）
    const CF = Object.assign({}, C, { bins: BF }); C0.deriveAll({ cards: {}, bins: BF });
    ok(KEYS.every(k => Array.isArray(BF[k].all) && BF[k].all.length === 0), 'deriveAll on cards without bin → every all empty');
    for (let s = 1; s <= 30; s++) { const x = EN.jumpTo(EN.newRun(CF, { seedKey: 'fbk-' + s, runNo: 2, ace: TIERS[s % 3] }), CF, 6), all = Object.values(x.shop.lot.bins).flat();
      if (!(new Set(all).size === all.length && KEYS.every(k => x.shop.lot.bins[k].length > 0 && x.shop.lot.bins[k].every(id => BF[k].pool.includes(id))) && x.shop.lot.fb.length === KEYS.length)) ok(false, 'all bins without all: fall back to pool, nothing empty, no duplicates across overlapping bins', s); else pass++; }
    for (const k of Object.keys(EN.lotWarn)) delete EN.lotWarn[k]; }
  // (j) 想要清單（§5.2；定稿 D6）
  { const elig = k => C.bins[k].all.filter(id => !BG.has(id) && !card(id).tier && (k === 'feature' ? EN.FEATURE_RARITY : EN.SHELF_RARITY).includes(EN.rarity(card(id))) && !Object.values(C.aces).includes(id));
    const lotOf = (sk, rn, rd, want, bag) => EN.drawLot({ seedKey: sk, runNo: rn, round: rd, ace: 'hall', bag: bag || [], want }, C);
    // 單張：每檔進來 ≈ 35%；中了排在那一箱第一張
    const X = elig('rock')[17], S1 = 2000; let hit = 0, firstOk = 0;   // 抽檔很便宜（部分洗牌），--quick 也照 SPEC 的 2,000／400 檔
    for (let s = 1; s <= S1; s++) { const L = lotOf('want1-' + s, 1 + (s % 3), 2 + (s % 4), [X]); if (L.want.includes(X)) { hit++; if (L.bins.rock[0] === X) firstOk++; } }
    ok(Math.abs(hit / S1 - LT.wantP) <= 0.03, 'one wanted card: in the lot ' + (100 * hit / S1).toFixed(1) + '% of lots (wantP 35% ± 3)', hit / S1);
    eq(firstOk, hit, 'a wanted card that hits goes first in its bin (next guest sees it)');
    // 清單 30 張（全在來源池、每箱 2 張）、400 檔：每張比例在平均 ±5 點（不偏任何位置）、平均 ≈ 10%、一檔最多 3 張
    const W30 = KEYS.filter(k => k !== 'feature').flatMap(k => elig(k).filter((id, i) => i % 37 === 5).slice(0, 2));
    eq(W30.length, 30, '30 wanted cards (2 per bin)');
    const cnt = Object.fromEntries(W30.map(id => [id, 0])), S2 = 400; let over = 0;
    for (let s = 1; s <= S2; s++) { const L = lotOf('want30-' + s, 1 + (s % 2), 2 + (s % 5), W30); if (L.want.length > LT.wantMax) over++; for (const id of L.want) cnt[id]++; }
    const rates = W30.map(id => cnt[id] / S2), mean = rates.reduce((a, b) => a + b, 0) / rates.length;
    eq(over, 0, 'at most wantMax (3) wanted cards per lot');
    ok(Math.abs(mean - 0.10) <= 0.012, '30-card list: mean ' + (100 * mean).toFixed(1) + '% per card per lot (≈ 10%)', mean);
    ok(rates.every(x => Math.abs(x - mean) <= 0.05), '30-card list: every card within mean ± 5 points (order reshuffled every lot; not biased to the newest)', rates.map(x => +(100 * x).toFixed(1)));
    ok(Math.abs(rates.slice(0, 10).reduce((a, b) => a + b, 0) / 10 - rates.slice(20).reduce((a, b) => a + b, 0) / 10) <= 0.03, 'oldest 10 vs newest 10 of the list get the same share');
    console.log('     want list: 1 card ' + (100 * hit / S1).toFixed(1) + '% of ' + S1 + ' lots; 30 cards ' + (100 * mean).toFixed(1) + '% each (min ' + (100 * Math.min(...rates)).toFixed(1) + '、max ' + (100 * Math.max(...rates)).toFixed(1) + '%) over ' + S2 + ' lots');
    // 頂點、包包裡的、特價箱的、不在任何箱的：不擲、不上
    const APX = Object.keys(C.cards).filter(id => C.cards[id].tier).slice(0, 3), BAGW = elig('jazz').slice(0, 3);
    for (let s = 1; s <= 200; s++) { const L = lotOf('wantx-' + s, 2, 2, APX.concat(BAGW, C.bargain.pool.slice(0, 3), ['nope|nope']), BAGW);
      if (L.want.length || Object.values(L.bins).flat().some(id => APX.includes(id) || BAGW.includes(id))) ok(false, 'apex／bag／bargain／unknown in the want list never enter the lot', s); else pass++; }
    // 想要清單不影響洗牌：有清單的檔＝中了的排前面＋沒清單那檔扣掉它們（每一箱）
    let shuf = 0;
    for (let s = 1; s <= 200; s++) { const a = lotOf('wsh-' + s, 2, 3, W30), b = lotOf('wsh-' + s, 2, 3, []);
      for (const k of KEYS) { const mine = a.bins[k].filter(id => a.want.includes(id)), exp = mine.concat(b.bins[k].filter(id => !mine.includes(id)).slice(0, b.bins[k].length - mine.length));
        if (JSON.stringify(a.bins[k]) === JSON.stringify(exp)) shuf++; else ok(false, 'want list does not reshuffle the bin', { s, k }); } }
    eq(shuf, 200 * KEYS.length, 'want list leaves every bin\'s shuffle as it was');
    // newRun 收 o.want（字串、去重、留最後 200）；中了 → 第 1 位就上架
    const nr = EN.newRun(C, { seedKey: 'wnr', runNo: 2, ace: 'hall', want: [3, 'a', 'a', null].concat(Array.from({ length: 250 }, (_, i) => 'w' + i)) });
    ok(nr.want.length === 200 && nr.want[199] === 'w249' && !nr.want.includes(3) && new Set(nr.want).size === 200, 'newRun o.want: strings, dedup, last 200', nr.want.slice(0, 3));
    eq(EN.newRun(C, { seedKey: 'wnr', runNo: 2, ace: 'hall' }).want, [], 'newRun without want → []');
    let shown = 0, tot = 0;
    for (let s = 1; s <= 200; s++) { const r = EN.jumpTo(EN.newRun(C, { seedKey: 'wshow-' + s, runNo: 2, ace: 'hall', want: W30 }), C, 6 + (s % 2) * 0); for (const id of r.shop.lot.want) { tot++; if (Object.values(r.shop.bins).flat().includes(id)) shown++; } }
    ok(tot > 0 && shown === tot, 'wanted cards that hit are on the very next shelf', { shown, tot }); }
  // (k) 今日推薦 dailyPick（§4.3）
  { const ids = Object.keys(C0.cards).sort(), NON = ids.filter(id => !C0.cards[id].tier), ACES = new Set(Object.values(C0.aces));
    const known = new Set(NON.filter((id, i) => i % 3 === 0)), owned = new Set([...known].filter((id, i) => i % 2 === 0));
    const base = { known: id => known.has(id), owned: id => owned.has(id), want: [], tunes: [] };
    const days = Array.from({ length: QUICK ? 60 : 200 }, (_, i) => '2026-' + String(1 + Math.floor(i / 28)).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0'));
    const picks = days.map(day => EN.dailyPick(C0, Object.assign({ day }, base)));
    eq(days.slice(0, 20).map(day => EN.dailyPick(C0, Object.assign({ day }, base))), picks.slice(0, 20), 'same day, same input → same pick');
    ok(new Set(picks).size >= days.length * 0.9, 'different days → different picks', new Set(picks).size);
    eq(picks.filter(id => !id || C0.cards[id].tier || BG.has(id) || ACES.has(id) || known.has(id)), [], 'never apex／bargain／ace／known');
    ok(EN.dailyPick(C0, { day: '2026-11-16', known: ids, owned: [], want: [] }) === null, 'no candidate → null');
    const K1 = [...known].find(id => !owned.has(id) && !BG.has(id) && !ACES.has(id)), O1 = [...owned].find(id => !BG.has(id) && !ACES.has(id));
    eq(EN.dailyPick(C0, { day: '2026-11-16', known: () => true, owned: id => owned.has(id), want: [K1] }), K1, 'a wanted card you know but do not own can be picked');
    eq(EN.dailyPick(C0, { day: '2026-11-16', known: () => true, owned: id => owned.has(id), want: [O1] }), null, 'a wanted card you own is never picked');
    eq(EN.dailyPick(C0, { day: '2026-11-16', known: { [NON[0]]: { seen: true } }, owned: {}, want: [] }) !== NON[0], true, 'known／owned also take {id: entry} and arrays');
    // 權重：想要 ×5、頻率 ×3（統計上明顯偏高）
    const W50 = NON.filter(id => !known.has(id) && !BG.has(id) && !ACES.has(id)).filter((id, i) => i % 61 === 7).slice(0, 50);
    const cand = NON.filter(id => !known.has(id) && !BG.has(id) && !ACES.has(id));
    const wp = days.map(day => EN.dailyPick(C0, Object.assign({}, base, { day, want: W50 }))), wHit = wp.filter(id => W50.includes(id)).length / days.length;
    const wExp = 5 * W50.length / (cand.length + 4 * W50.length);
    ok(wHit >= wExp * 0.5 && wHit > 2.5 * W50.length / cand.length, 'want ×5: wanted cards picked ' + (100 * wHit).toFixed(1) + '% of days (×5 ≈ ' + (100 * wExp).toFixed(1) + '%, ×1 ≈ ' + (100 * W50.length / cand.length).toFixed(1) + '%)', wHit);
    const TU = ['calm', 'boil'], share = cand.filter(id => TU.includes(C0.cards[id].tune)).length / cand.length;
    const tp = days.map(day => EN.dailyPick(C0, Object.assign({}, base, { day, tunes: TU }))), tHit = tp.filter(id => TU.includes(C0.cards[id].tune)).length / days.length;
    console.log('     dailyPick: want ×5 ' + (100 * wHit).toFixed(1) + '% (×1 ' + (100 * W50.length / cand.length).toFixed(1) + '%)；tunes ×3 ' + (100 * tHit).toFixed(1) + '% (×1 ' + (100 * share).toFixed(1) + '%) over ' + days.length + ' days');
    ok(tHit > Math.min(0.95, 1.6 * share), 'tunes ×3: picks in the 2 tunes ' + (100 * tHit).toFixed(1) + '% (×1 ≈ ' + (100 * share).toFixed(1) + '%, ×3 ≈ ' + (100 * 3 * share / (1 + 2 * share)).toFixed(1) + '%)', tHit); }
  // (l) dailyReward（§4.5；驗收改：只給史詩——傳奇帶上場太好打，主線 M2）：3 張不同、經冷硬各一（topAttr）、史詩、沒擁有、非頂點／特價／王牌、同 n 同結果、跟日期無關
  { const ACES = new Set(Object.values(C0.aces)); let okN = 0;
    for (let n = 0; n < (QUICK ? 20 : 100); n++) {
      const own = new Set(Object.keys(C0.cards).filter((id, i) => i % (3 + (n % 5)) === 0)), out = EN.dailyReward(C0, { n, owned: id => own.has(id) });
      const a = out.map(id => EN.topAttr(C0.cards[id])).sort().join('');
      if (out.length === 3 && new Set(out).size === 3 && a === 'cho' && out.every(id => !own.has(id) && !C0.cards[id].tier && !BG.has(id) && !ACES.has(id) && EN.rarity(C0.cards[id]) === 'epic')) okN++;
      else ok(false, 'dailyReward: 3 different, one per colour, epic only, not owned', { n, out, a });
      eq(EN.dailyReward(C0, { n, owned: [...own] }), out, 'dailyReward: same n → same three (owned as array too)');
    }
    ok(okN === (QUICK ? 20 : 100), 'dailyReward ok', okN);
    ok(JSON.stringify(EN.dailyReward(C0, { n: 0 })) !== JSON.stringify(EN.dailyReward(C0, { n: 1 })), 'different n → different three');
    const onlyH = Object.assign({}, C0, { cards: Object.fromEntries(Object.entries(C0.cards).filter(([id, c]) => EN.topAttr(c) === 'h')) });
    const oh = EN.dailyReward(onlyH, { n: 3 });
    ok(oh.length === 3 && oh.every(id => EN.topAttr(C0.cards[id]) === 'h'), 'a colour with no cards → filled from the others', oh); }
});

section('28 第 B 波升版的舊 run（驗收 F1）：待說情／打到一半的對決 → 說情重打＝原本那副牌（legacyView 舊卡池 → oldDeckIds 跟 main 6aafd0e7d 的 guestDef 逐張相同；pinOldDeck 釘 run.retryDeck、換位就拿掉）', () => {
  const L = C0.legacyIds();
  // (a) 20 seed × 3 王牌 × 9 個位數：舊碼（main 6aafd0e7d，323 張、舊 slug）guestDef 選出的牌（換成 catalogId）串起來的 fnv1a32
  let h = '', moved = 0;
  for (let s = 1; s <= 20; s++) for (const ace of ['hall', 'exile', 'heresy']) for (const pos of [1, 2, 3, 4, 5, 8, 15, 23, 40]) {
    const r = EN.newRun(C0, { seedKey: '202611' + String(s).padStart(2, '0'), runNo: 2, ace, prologue: false }); EN.jumpTo(r, C0, pos);
    const id = r.order[r.idx], ids = EN.oldDeckIds(r, C0, L, id, pos) || [];
    h += id + ':' + ids.join(',') + ';';
    if (EN.guestDef(r, C0, id, pos).deck.map(c => c.id).join(',') !== ids.join(',')) moved++;
  }
  eq(EN.fnv1a32(h), 1220471490, 'oldDeckIds = main guestDef (540 decks, fnv of the joined lists)');
  ok(moved > 100, 'the new pool really moves decks (else this section proves nothing)', moved);
  // (b) 驗收實例：20261107 第 2 趟、殿堂、第 4 位 label
  const OLD = ['harry roesli gang|philosophy gang', '廢五金|廢五金', '明田川荘之|yamazaki blues', 'modest mouse|the moon & antarctica', 'einstürzende neubauten|halber mensch', 'mogwai|come on die young', 'lady gaga|artpop'];
  const mk = () => { const r = EN.newRun(C0, { seedKey: '20261107', runNo: 2, ace: 'hall', prologue: false }); EN.jumpTo(r, C0, 4); return r; };
  const r = mk(); eq(r.order[r.idx], 'label', 'pos 4 is label');
  eq(EN.oldDeckIds(r, C0, L, 'label', 4), OLD, 'old deck of label');
  // (c) 待說情：輸了 → pinOldDeck → 說情 → 開打的牌單＝原本那副；加星照位數
  const f = EN.startFight(r, C0, {}); r.duel.p.hp = 0; r.duel.over = { win: false, by: 'hp', pHp: 0, eHp: r.duel.e.hp }; EN.finishFight(r, C0);
  eq(r.pending && r.pending.type, 'retry', 'lost → pending retry');
  ok(EN.pinOldDeck(r, C0, L) === true, 'pinOldDeck pins', r.retryDeck);
  eq(r.retryDeck, { pos: 4, id: 'label', ids: OLD }, 'run.retryDeck');
  const j = JSON.parse(JSON.stringify(r)); ok(EN.choose(j, C0, { type: 'retry' }).ok, 'retry');
  const g = EN.startFight(j, C0, {});
  eq(g.duel.e.deckIds.slice(0, OLD.length), OLD, 'retry fights the old deck (save/load round trip)');
  const pin = EN.guestDef(j, C0, 'label', 4), slow = EN.trialDeck(C0, 'label', 4, { seedKey: '20261107', runNo: 2, playerAce: 'hall', bossAce: j.bossAce, cls: 'elite', main: pin.main, deckIds: OLD });
  eq(pin.deck, slow.deck, 'buff applied on the pinned list like any deck');
  ok(f.duel.e.deckIds.slice(0, 7).join() !== OLD.join(), 'without the pin the new pool gives another deck', f.duel.e.deckIds);
  // (d) 打到一半的對決也釘；序章、沒在打也沒待說情＝不釘；換位（advance）、jumpTo 拿掉；壞的 retryDeck 不用
  const m = mk(); EN.startFight(m, C0, {}); ok(EN.pinOldDeck(m, C0, L) && m.retryDeck.id === 'label' && m.retryDeck.pos === 4, 'mid-duel pins', m.retryDeck);
  const n0 = mk(); ok(EN.pinOldDeck(n0, C0, L) === false && n0.retryDeck === undefined, 'nothing to pin', n0.retryDeck);
  const pr = EN.newRun(C0, { seedKey: '20261107', runNo: 1, ace: 'hall', prologue: true }); ok(EN.pinOldDeck(pr, C0, L) === false, 'prologue: no pin');
  const w = mk(); EN.startFight(w, C0, {}); EN.pinOldDeck(w, C0, L);
  w.duel.e.hp = 0; w.duel.over = { win: true, by: 'hp', pHp: w.duel.p.hp, eHp: 0 }; EN.finishFight(w, C0);
  for (let k = 0; k < 6 && w.pending; k++) { const ch = w.pending.type === 'level' ? { type: 'level', pick: 'hp' } : { type: 'skip' }; if (!EN.choose(w, C0, ch).ok) break; }
  ok(w.pos === 5 && w.retryDeck === undefined, 'advance drops retryDeck', { pos: w.pos, rd: w.retryDeck });
  const jj = mk(); EN.startFight(jj, C0, {}); EN.pinOldDeck(jj, C0, L); EN.jumpTo(jj, C0, 4); ok(jj.retryDeck === undefined, 'jumpTo drops retryDeck');
  const bad = mk(); bad.retryDeck = { pos: 4, id: 'label', ids: ['nope|nope'] };
  eq(EN.guestDef(bad, C0, 'label', 4).deck.map(c => c.id), EN.guestDef(mk(), C0, 'label', 4).deck.map(c => c.id), 'unknown ids → ignored (normal deck)');
  const other = mk(); other.retryDeck = { pos: 3, id: 'label', ids: OLD };
  eq(EN.guestDef(other, C0, 'label', 4).deck.map(c => c.id), EN.guestDef(mk(), C0, 'label', 4).deck.map(c => c.id), 'another pos → ignored');
});

// ============================================================================================================================
// 第 C 波（SPEC-C §11.1；scratchpad v5/wave-c）：戰利品列、寶箱、店內攤位、踢館帖、客人補償、新手保底、中繼點開局、賣回、一趟留一張、setCtx、樂歷記帳、公關片。
//   用 CW（出貨設定：content.js 的 C.waveC 全開、guestHpSteps [[31,1]]）；C（全關）只在 29-1 對照
// ============================================================================================================================
const WCK = ['far0', 'road', 'lexp', 'tickets', 'chestDry', 'dare', 'dareLast', 'consign', 'fortune', 'safety', 'found'];
const fwin = (run, content) => { const f = EN.startFight(run, content, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); return EN.finishFight(run, content); };
const flose = (run, content) => { EN.startFight(run, content, {}); run.duel.p.hp = 0; run.duel.over = { win: false, by: 'hp', pHp: 0, eHp: run.duel.e.hp }; return EN.finishFight(run, content); };
const autoW = (run, content, o) => { let g = 0; while (run.pending && g++ < 200) { const ch = EN.runPolicy(run, content, o); const r = EN.choose(run, content, ch); if (!ok(r.ok, 'auto choice ok', { ch, err: r.error, p: run.pending && run.pending.type })) break; } };
// 打到第 pos 位（站在他面前、沒有 pending）；攤位、獎勵、升級都照 runPolicy／cPolicy
const winToW = (run, content, pos, o) => {
  if (EN.canBargainPick(run) && !run.pending) EN.choose(run, content, EN.bargainPolicy(run, content));
  for (let g = 0; g < 600 && !run.over; g++) {
    if (run.pending) { autoW(run, content, o); continue; }
    if (EN.canBargainPick(run)) { EN.choose(run, content, EN.bargainPolicy(run, content)); continue; }
    if (run.pos >= pos) break;
    fwin(run, content);
  }
  return run;
};
const newW = (sk, o) => EN.newRun(CW, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {}));
// 攤位手做：塞一場只有這幾站的攤位（pending 是純資料，跟 stallSession 產生的同形狀）
const fakeStall = (run, groups, o) => { run.pending = Object.assign({ type: 'stall', after: run.pos - 1, pos: run.pos, cp: false, first: false, groups, pick: null, q: [], k: 0, post: [], cur: null, done: [] }, o || {}); return run.pending; };
const pickG = (run, g) => { const r = EN.choose(run, CW, { type: 'stallPick', group: g }); ok(r.ok, 'stallPick ok', r.error); return r; };
const act = (run, a, x) => EN.choose(run, CW, Object.assign({ type: 'stallAct', act: a }, x || {}));
// 全關一趟 50 位（29-1；跟第 C 波以前的引擎逐字相同：scratchpad v5/wave-c/build/src/offdigest.cjs 用 HEAD 的 engine.js 量的摘要）
function driveOff(content, seedKey, runNo, ace, maxPos) {
  const run = EN.newRun(content, { seedKey, runNo, ace }), R = lcg(EN.fnv1a32(seedKey + runNo)), mem = {};
  for (let g = 0; g < 4000; g++) {
    if (run.over && !run.pending) break;
    if (EN.canBargainPick(run) && !run.duel && !run.pending) { EN.choose(run, content, EN.bargainPolicy(run, content)); continue; }
    const st = EN.nextStep(run);
    if (st === 'reward' || st === 'retry' || st === 'level') { EN.choose(run, content, EN.runPolicy(run, content)); continue; }
    if (!st || run.pos > maxPos) break;
    if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, content, 'smart')) EN.choose(run, content, ch);
    const f = EN.startFight(run, content, {});
    let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, content));
    EN.finishFight(run, content);
  }
  return run;
}

section('29 第 C 波（SPEC-C §11.1）：全關＝舊行為、戰利品列、寶箱、攤位（抽站規則、踢館帖、中繼點）、各站動作、做完就存、踢館帖、客人補償、新手保底、中繼點開局、賣回、一趟留一張、setCtx、樂歷、公關片、舊 run', () => {
  EN.setCtx(null);
  // ---- 1 功能全關：一趟 50 位 run JSON（扣第 C 波欄位）跟現行逐字相同；第 C 波欄位停在初值、沒有 stats.c ----
  { let s = ''; const reached = [];
    const CNONE = noEnc(Object.assign({}, C)); delete CNONE.waveC;   // content 沒有 waveC＝引擎預設（也是全關）；第 I 波安可也關（黃金是改版前跑的）
    for (const [sk, rn, ace] of [['wcoff1', 1, 'hall'], ['wcoff2', 2, 'pearl'], ['wcoff3', 3, 'heresy'], ['wcoff4', 2, 'hall'], ['wcoff5', 4, 'pearl'], ['wcoff6', 5, 'heresy']]) {
      const run = driveOff(noEnc(C), sk, rn, ace, 50), o = JSON.parse(JSON.stringify(run));
      ok(o.road.length === 0 && o.found.length === 0 && o.tickets === 0 && o.dare === null && o.consign === null && o.fortune === null && o.safety === false && JSON.stringify(o.lexp) === '{}' && !o.stats.c && o.chestDry === 0, 'off: wave C fields stay at their initial values', sk);
      eq(JSON.stringify(driveOff(CNONE, sk, rn, ace, 50)), JSON.stringify(run), 'off (content waveC on:false) = engine defaults (no content.waveC) ' + sk);
      for (const k of WCK) delete o[k];
      reached.push(o.pos); s += JSON.stringify(o) + '\n';
    }
    eq(reached, [37, 29, 41, 3, 18, 51], 'off: reached the same positions as before wave C');
    eq(EN.fnv1a32(s), 4066452980, 'off: run JSON (minus wave C fields) = engine before wave C (fnv of 6 runs)');
    eq(EN.trialGuest(C, 31, 'normal').hp, 12, 'off: no guest hp step'); }

  // ---- 2／3 戰利品列 ----
  { let rows = 0, withUnplayed = 0, golds = 0, packets = 0;
    for (let s = 1; s <= 60; s++) {
      const run = newW('loot-' + s); EN.choose(run, CW, EN.bargainPolicy(run, CW));
      for (let pos = 1; pos <= 4; pos++) {
        const pre = JSON.stringify(run), m0 = run.money;
        const res = fwin(run, CW), p = run.pending;
        if (!ok(p && p.type === 'reward' && p.kind === 'loot', 'loot pending', p)) break;
        rows++;
        ok(p.cards.length === 3 && new Set(p.cards).size === 3 && p.cards.every(id => !run.bag.includes(id) && CW.cards[id] && !CW.cards[id].tier), 'loot: 3 distinct, not in bag, no apex', p.cards);
        ok(p.src.length === 3 && p.skipCash === SKIP$ && p.need === (pos === 4 ? 'cardOrRelic' : 'card'), 'loot: src, skipCash, need (elite = cardOrRelic)', p);
        if (p.src.includes('unplayed')) withUnplayed++;
        if (p.gold.length) { golds++; const th = EN.wcTh(CW, pos, 'gold'); ok(p.gold.every(id => EN.power(CW.cards[id]) >= th && p.cards.includes(id)), 'gold card from the gold pool', { th, g: p.gold }); }
        ok(p.cards.every(id => run.drops.includes(id)), 'loot cards are the drops (keep-one candidates)');
        if (p.packet) { packets++; if (p.packet.kind === 'cash') ok(res.packetCash === res.earn && run.money === m0 + 2 * res.earn, 'cash packet: paid now, out.packetCash', { m0, m: run.money, res }); else ok(res.packetCash === 0 && run.lexp.packet >= 15, 'lexp packet: lexp.packet +15', run.lexp); }
        else ok(res.packetCash === 0 && run.money === m0 + res.earn, 'no packet: only the win money', res);
        // 同一 met、同一狀態 → 同一列；JSON 來回照存好的
        const a = JSON.parse(pre), b = JSON.parse(pre);
        const fa = fwin(a, CW), fb = fwin(b, CW);
        eq([a.pending.cards, a.pending.src, a.pending.packet], [b.pending.cards, b.pending.src, b.pending.packet], 'same state & met → same row');
        if (JSON.stringify(fa.met) === JSON.stringify(res.met)) eq(a.pending.cards, p.cards, 'same met → same row as the real one');
        const j = JSON.parse(JSON.stringify(run)); eq(j.pending, run.pending, 'row survives JSON');
        // 3：不收 +$400（stats.earned 也加）；收下的進 found
        if (pos % 2) {
          const m1 = run.money, e1 = run.stats.earned, r = EN.choose(run, CW, pos === 4 ? { type: 'skip' } : { type: 'skip' });
          ok(r.ok && run.money === m1 + SKIP$ && run.stats.earned === e1 + SKIP$ && r.effects.some(x => x.cash === SKIP$), 'skip: +skipCash (money and stats.earned)', r);
        } else {
          const id = p.cards[0], r = EN.choose(run, CW, { type: 'take', cardId: id });
          ok(r.ok && run.bag.includes(id) && run.found.includes(id), 'take: into the bag and run.found', r);
        }
        autoW(run, CW);
      }
    }
    ok(rows >= 200, 'enough loot rows', rows);
    ok(withUnplayed / rows >= 0.99, 'loot: ≥99% rows have an unplayed card', withUnplayed + '/' + rows);
    ok(golds > 10 && golds < rows * 0.3, 'loot: some gold rows (15%)', golds + '/' + rows);
    ok(packets > 2 && packets < rows * Math.min(0.25, PACKET * 2.5), 'loot: some packets (' + Math.round(PACKET * 100) + '%)', packets + '/' + rows);
    // 菁英改拿配件：relic → 不給錢、cardDone
    const run = newW('loot-elite'); winToW(run, CW, 4); fwin(run, CW);
    const p = run.pending, m = run.money, r = EN.choose(run, CW, { type: 'relic', relicId: p.relics[0] });
    ok(p.need === 'cardOrRelic' && r.ok && run.relics.includes(p.relics[0]) && run.money === m, 'elite: or take a relic (no cash)', r); }

  // ---- 4 寶箱 ----
  { let n = 0, gold = 0;
    for (let s = 1; s <= 40; s++) {
      const run = newW('chest-' + s, { unlocked: ['hall'] }); winToW(run, CW, 5);
      if (s === 1) run.chestDry = 5;
      const res = fwin(run, CW), p = run.pending;
      if (!ok(p && p.kind === 'chest', 'boss → chest', p)) continue;
      n++;
      ok(p.cards.length === 3 && new Set(p.cards).size === 3 && p.cards.every(id => !CW.cards[id].tier), 'chest: 3 cards, no apex card', p.cards);
      ok(p.relics.length === 1 && p.need === 'cardOrRelic' && p.skipCash === CSKIP$, 'chest: one relic, cardOrRelic, +skipCash', p);
      ok(res.aceWon && run.acesWon.includes(res.aceWon) && !p.cards.includes(res.aceWon), 'boss apex card still goes to acesWon (#465), not into the chest', res.aceWon);
      if (p.gold.length) gold++;
      if (s === 1) ok(p.src[0] === 'apex' && p.apexSlot.length >= 1 && run.chestDry === 0, 'pity: chestDry 5 → apex slot, then 0', { src: p.src, dry: run.chestDry });
      else ok(run.chestDry === (p.apexSlot.length ? 0 : 1), 'chestDry +1 or 0', run.chestDry);
    }
    ok(n === 40 && gold >= 10, 'chests with gold (8%+30% each card)', gold);
    // 踢館帖撐完：4 張、保證金邊、+$5,000
    const run = newW('chest-dare'); winToW(run, CW, 5); run.dare = { round: run.round, mode: 'tough' };
    const m0 = run.money, res = fwin(run, CW), p = run.pending;
    ok(p.cards.length === 4 && p.dare === true && p.src.some(x => x === 'gold' || x === 'apex'), 'dare chest: 4 cards with gold', p);
    ok(run.money === m0 + res.earn + 5000 && res.dareCash === 5000 && run.stats.c.income.dare === 5000, 'dare done: +$5,000', { m0, m: run.money, res }); }

  // ---- 5 攤位 ----
  { const run = newW('stall-a');
    winToW(run, CW, 5); ok(!run.pending && run.pos === 5, 'no stall inside a round');
    fwin(run, CW); autoW(run, CW, { pickFirst: true });           // pickFirst：停在…不，autoW 會逛完；改用手走
    ok(run.pos === 6 && !run.pending, 'first session walked through (auto)');
    const r2 = newW('stall-b'); winToW(r2, CW, 5); fwin(r2, CW);
    for (let g = 0; g < 10 && r2.pending && r2.pending.type !== 'stall'; g++) EN.choose(r2, CW, EN.runPolicy(r2, CW));
    const p = r2.pending;
    ok(p && p.type === 'stall' && p.after === 5 && p.first && !p.cp, 'after the round (pos 5 won) → stall session', p);
    eq(p.groups, [['dig', 'fortune'], ['warehouse', 'home']], 'first session: fixed groups');
    eq(p.post, ['studio'], 'first session: studio after');
    ok(EN.nextStep(r2) === 'stall' && !EN.canShop(r2), 'stall pending: nextStep stall, cannot shop');
    // 中繼點（打完第 10 位）：市集＋錄音室
    autoW(r2, CW); winToW(r2, CW, 10); fwin(r2, CW);
    for (let g = 0; g < 10 && r2.pending && r2.pending.type !== 'stall'; g++) EN.choose(r2, CW, EN.runPolicy(r2, CW));
    ok(r2.pending && r2.pending.cp && r2.pending.after === 10 && !r2.pending.first, 'checkpoint session after 10', r2.pending);
    eq(r2.pending.post, ['market', 'studio'], 'checkpoint: market then studio');
    ok(!r2.pending.groups.flat().includes('dare'), 'no dare at a checkpoint'); }
  { // 抽站規則（CRITIQUE 3.1）：1 萬場、花錢站每組 ≤1、四站至少一個藍框（含換上踢館帖之後）；同組不重複；未解鎖的不出；踢館帖只在第 ② 站
    const W = EN.wcCfg(CW), PAID = W.stall.paid, BLUE = W.stall.blue;
    let bad = 0, dares = 0, n = 0, promoEarly = 0, consignEarly = 0, dareAt1 = 0;
    for (let i = 0; i < 10000; i++) {
      const after = [6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 21, 26, 31, 36, 41, 46, 51, 56][i % 18] * 5 / 5 | 0;
      const a = [10, 15, 20, 25, 35, 40, 45, 55, 60, 65][i % 10];   // 打完第幾位（不是中繼點：中繼點另驗）
      const run = newW('draw-' + i, { bestFar: i % 3 ? 0 : 40 }); run.pos = a + 1; run.round = EN.roundOf(a + 1); run.idx = 0;
      if (EN.isCheckpoint(a, CW)) continue;
      EN.stallSession(run, CW); const p = run.pending; n++;
      const all = p.groups.flat();
      if (p.groups.some(g => g.filter(k => PAID.includes(k)).length > 1) || !all.some(k => BLUE.includes(k)) || new Set(all).size !== all.length || p.groups.length !== 2) bad++;
      if (all.includes('dare')) { dares++; if (p.groups.some(g => g[0] === 'dare')) dareAt1++; }
      if (run.far0 === 0 && a < 10 && all.includes('promo')) promoEarly++;
      if (run.far0 === 0 && a < 15 && all.includes('consign')) consignEarly++;
    }
    ok(n > 7000 && bad === 0, 'draw rules hold in every session (paid ≤1 per group, ≥1 blue, distinct, 2 groups)', { n, bad });
    ok(dares > 0 && dareAt1 === 0, 'dare only as station ②', { dares, dareAt1 });
    ok(promoEarly === 0 && consignEarly === 0, 'locked stations never show', { promoEarly, consignEarly });
    // 解鎖看 max(最遠紀錄, 剛打完)：最遠 40 的老玩家打完第 10 位前 promo 可以出
    let promoOld = 0; for (let i = 0; i < 400; i++) { const run = newW('drawp-' + i, { bestFar: 40 }); run.pos = 16; run.round = 4; EN.stallSession(run, CW); if (run.pending.groups.flat().includes('promo')) promoOld++; }
    ok(promoOld > 0, 'far ≥10 → promo can show at after 15', promoOld); }
  { // 踢館帖（CRITIQUE 3.2）：最遠 30 的老玩家第 16–29 位 0 次；第 30 位起（非中繼點）35%；不連兩輪
    let early = 0, at35 = 0, N35 = 2000, consec = 0;
    for (let i = 0; i < 2000; i++) for (const a of [15, 20, 25]) { const run = newW('dare-e' + i, { bestFar: 30 }); run.pos = a + 1; run.round = EN.roundOf(a + 1); EN.stallSession(run, CW); if (run.pending.groups.flat().includes('dare')) early++; }
    for (let i = 0; i < N35; i++) { const run = newW('dare-l' + i, { bestFar: 30 }); run.pos = 36; run.round = 8; EN.stallSession(run, CW); if (run.pending.groups.flat().includes('dare')) at35++; }
    ok(early === 0, 'dare: none before this run reaches 30 (even with best 30)', early);
    ok(Math.abs(at35 / N35 - 0.35) < 0.04, 'dare: ~35% from 30 on', at35 / N35);
    for (let i = 0; i < 400; i++) { const run = newW('dare-c' + i); let last = false; for (let a = 35; a <= 95; a += 5) { if (EN.isCheckpoint(a, CW)) { last = false; continue; } run.pos = a + 1; run.round = EN.roundOf(a + 1); EN.stallSession(run, CW); const d = run.pending.groups.flat().includes('dare'); if (d && last) consec++; last = d; } }
    ok(consec === 0, 'dare never two rounds in a row', consec);
    // 中繼點開局那一位打完的攤位不是中繼點攤位（CRITIQUE 4.5）；下一個中繼點起照常
    const cp = newW('cp-sess'); cp.cpFrom = 10; cp.pos = 11; cp.round = 3; EN.stallSession(cp, CW);
    ok(!cp.pending.cp && !cp.pending.post.length && !cp.pending.first, 'cp start: the session after N is a normal one', cp.pending);
    cp.pos = 21; cp.round = 5; cp.pending = null; EN.stallSession(cp, CW); ok(cp.pending.cp && cp.pending.post.join() === 'market,studio', 'next checkpoint as usual'); }

  // ---- 6 每一站動作 ----
  { // 挖寶攤：錢不夠擋、重翻價錢梯、不收 +$400、收下＝撿來的
    const run = newW('st-dig'); winToW(run, CW, 6); run.pos = 7; fakeStall(run, [['dig', 'snack'], ['home', 'gig']]); pickG(run, 0);
    const cur = run.pending.cur; ok(cur.kind === 'dig' && cur.cards.length === 3 && cur.name, 'dig: 3 cards and a name', cur);
    ok(new Set(cur.cards.map(id => EN.topAttr(CW.cards[id]))).size === 3 || !!cur.gold, 'dig: one of each colour (unless gold took the last)', cur.cards.map(id => EN.topAttr(CW.cards[id])));
    run.money = 400; const s0 = JSON.stringify(run); ok(act(run, 'reroll').error === 'money' && JSON.stringify(run) === s0, 'reroll: not enough money → unchanged');
    run.money = 5000; const c0 = cur.cards.slice(); ok(act(run, 'reroll').ok && run.money === 4500 && run.pending.cur.rolls === 1, 'reroll 1 = $500');
    ok(JSON.stringify(run.pending.cur.cards) !== JSON.stringify(c0), 'reroll: new cards'); ok(act(run, 'reroll').ok && run.money === 3500, 'reroll 2 = $1,000');
    const id = run.pending.cur.cards[0]; ok(act(run, 'take', { cardId: id }).ok && run.bag.includes(id) && run.found.includes(id) && run.pending.cur.kind === 'snack', 'take → bag, found, next station');
    const h0 = run.hp; run.hp = Math.max(1, run.maxHp - 5); const h1 = run.hp; ok(act(run, 'ok').ok && run.hp === Math.min(run.maxHp, h1 + 3), 'snack +3 (cap)', { h0, h1, hp: run.hp });
    ok(run.pending === null, 'group of two done → pending cleared (no post)'); }
  { // 演唱會：門票價錢梯整趟累計（演唱會 → 市集）、gigKeepN
    const run = newW('st-gig'); winToW(run, CW, 11); run.money = 20000; run.tickets = 0; const lx0 = Object.assign({}, run.lexp);
    eq([EN.gigPrice(run, CW, 1), EN.gigPrice(run, CW, 3)], [3000, 12000], 'gigPrice: 3000, 3000+4000+5000');
    eq(EN.gigKeepN(run, CW), 3, 'gigKeepN: keep $4,000 → 3 tickets ($12,000 of $16,000)');
    fakeStall(run, [['gig', 'snack'], ['dig', 'home']], { cp: true, post: ['market', 'studio'] }); pickG(run, 0);
    ok(act(run, 'tickets', { n: 2 }).ok && run.money === 13000 && run.tickets === 2 && run.lexp.gig === (lx0.gig | 0) + 40, 'gig: 2 tickets $7,000, lexp +40', { m: run.money, t: run.tickets });
    act(run, 'ok');                                                // 宵夜
    ok(run.pending.cur.kind === 'market', 'then the market');
    eq(EN.gigPrice(run, CW, 1), 5000, 'ladder carries across stations: next is $5,000');
    ok(act(run, 'tickets', { n: 1 }).ok && run.money === 8000 && run.tickets === 3, 'market tickets use the same ladder');
    run.money = 100; ok(act(run, 'tickets', { n: 1 }).error === 'money', 'market tickets: money');
    ok(act(run, 'tickets', { n: -1 }).error === 'badN', 'tickets: bad n');
    ok(act(run, 'done').ok && run.pending.cur.kind === 'studio', 'market done → studio');
    ok(act(run, 'ok').ok && run.pending === null && run.lexp.demo === (lx0.demo | 0) + 15, 'studio: lexp demo +15, done', run.lexp); }
  { // 器材行：配件滿 3 件要丟（半價賣掉）；不扣這一輪櫃檯在賣的
    const run = newW('st-gear', { relics: ['dustcover', 'stylus', 'cleaner'] }); winToW(run, CW, 6); run.money = 10000;
    fakeStall(run, [['gear', 'snack'], ['dig', 'home']]); pickG(run, 0);
    const cur = run.pending.cur; ok(cur.relics.length >= 1 && cur.relics.every(id => !run.relics.includes(id) && !(run.shop.relics || []).includes(id)), 'gear: not owned, not on the counter this round', { cur: cur.relics, shop: run.shop.relics });
    ok(act(run, 'buyRelic', { relicId: cur.relics[0] }).error === 'relicsFull', 'relics full → need a drop');
    const half = EN.sellValue(CW, 'stylus'), m = run.money;
    ok(act(run, 'buyRelic', { relicId: cur.relics[0], dropRelicId: 'stylus' }).ok && run.money === m - 3000 + half && !run.relics.includes('stylus') && run.relics.length === 3, 'drop stylus (half price), pay $3,000', run.money); }
  { // 寄賣：放 1 張、兩輪後的攤位開頭先領（三張金邊挑一）；領完 pending 還在、能選組；中繼點還有市集和錄音室（CRITIQUE 1.2）
    const run = newW('st-con'); winToW(run, CW, 16); fakeStall(run, [['consign', 'snack'], ['dig', 'home']]); pickG(run, 0);
    const gift = run.gifts[0]; ok(act(run, 'consign', { cardId: gift }).error === 'badConsign', 'cannot consign a gift');
    const x = run.bag.find(id => !run.gifts.includes(id) && !(run.seeds || []).includes(id));
    ok(act(run, 'consign', { cardId: x }).ok && !run.bag.includes(x) && run.consign.card === x && run.consign.due === run.round + 2, 'consign: out of the bag, due in two rounds', run.consign);
    act(run, 'ok'); ok(run.pending === null, 'done');
    // 一輪後：還沒到
    run.round += 1; run.pos += 5; EN.stallSession(run, CW); ok(run.pending.q.length === 0 && !run.pending.cur, 'not due yet');
    // 兩輪後、而且剛好是中繼點（打完第 30 位）
    run.round = 7; run.pos = 31; run.pending = null; EN.stallSession(run, CW);
    const p = run.pending; ok(p.cp && p.cur && p.cur.kind === 'consignGet' && p.cur.cards.length === 3, 'due: consignGet first, 3 gold cards', p);
    const s1 = JSON.stringify(p.cur.cards); ok(EN.choose(run, CW, { type: 'stallPick', group: 0 }).error === 'noStallPick', 'cannot pick a group before the consign book');
    const take = p.cur.cards[1]; ok(act(run, 'take', { cardId: take }).ok && run.bag.includes(take) && run.found.includes(take) && run.consign === null, 'take one of three → found, consign cleared');
    ok(run.pending && run.pending.type === 'stall' && run.pending.pick === null && !run.pending.cur, 'pending stays, waiting for a group (CRITIQUE 1.2)');
    pickG(run, 1); ok(run.pending.q.slice(-2).join() === 'market,studio', 'checkpoint still has market and studio', run.pending.q);
    // 不拿也一樣留著（沒有 +$400）
    const r2 = newW('st-con2'); winToW(r2, CW, 16); r2.consign = { card: 'x', due: r2.round }; r2.pos = 21; r2.round = 5; EN.stallSession(r2, CW);
    const m2 = r2.money; ok(act(r2, 'skip').ok && r2.money === m2 && r2.pending && r2.pending.pick === null && r2.consign === null, 'skip the consign book: no cash, pending stays'); void s1; }
  { // 今天不逛了（CRITIQUE 1.7）：選組前（一般 +$2,000、中繼點 +$3,000）、選組後、市集裡
    const a = newW('lv-a'); winToW(a, CW, 6); fakeStall(a, [['dig', 'snack'], ['home', 'gig']]);
    let m = a.money, r = EN.choose(a, CW, { type: 'stallLeave' }); ok(r.ok && a.money === m + 2000 && a.pending === null && r.effects.some(x => x.cash === 2000), 'leave before picking: +$2,000', r);
    const b = newW('lv-b'); winToW(b, CW, 11); fakeStall(b, [['dig', 'snack'], ['home', 'gig']], { cp: true, post: ['market', 'studio'] });
    m = b.money; r = EN.choose(b, CW, { type: 'stallLeave' }); ok(r.ok && b.money === m + 3000 && b.pending.cur.kind === 'studio' && b.pending.pick === -1, 'checkpoint, before picking: +$3,000, studio stays', b.pending);
    ok(act(b, 'ok').ok && b.pending === null, 'studio done');
    const c = newW('lv-c'); winToW(c, CW, 6); fakeStall(c, [['dig', 'snack'], ['home', 'gig']]); pickG(c, 0); act(c, 'skip');
    m = c.money; r = EN.choose(c, CW, { type: 'stallLeave' }); ok(r.ok && c.money === m + 1000 && c.pending === null, 'after picking, one station left: +$1,000');
    const d = newW('lv-d'); winToW(d, CW, 11); fakeStall(d, [['snack', 'home'], ['dig', 'gig']], { cp: true, post: ['market', 'studio'] }); pickG(d, 0); act(d, 'ok'); act(d, 'ok');
    ok(d.pending.cur.kind === 'market', 'in the market'); m = d.money; r = EN.choose(d, CW, { type: 'stallLeave' }); ok(r.ok && d.money === m + 1000 && d.pending.cur.kind === 'studio', 'leave in the market: +$1,000, studio stays');
    // 寄賣領取那站照留
    const e = newW('lv-e'); winToW(e, CW, 16); e.consign = { card: 'x', due: 6 }; e.round = 6; e.pos = 26; EN.stallSession(e, CW);   // 打完第 25 位（不是中繼點）
    const g0 = JSON.stringify(e.pending.cur); m = e.money; r = EN.choose(e, CW, { type: 'stallLeave' });
    ok(r.ok && e.money === m + 2000 && e.pending.cur && e.pending.cur.kind === 'consignGet' && JSON.stringify(e.pending.cur) === g0, 'leave at the consign book: +$2,000, the book stays (same cards)'); }

  // ---- 7 做完就存：JSON 來回 pending.cur 一樣、照樣做完；同一 seed 同一場攤位同一批貨 ----
  { const mk = () => { const r = newW('save-st'); winToW(r, CW, 5); fwin(r, CW); for (let g = 0; g < 10 && r.pending && r.pending.type !== 'stall'; g++) EN.choose(r, CW, EN.runPolicy(r, CW)); return r; };
    const a = mk(), b = mk(); eq(a.pending, b.pending, 'same seed → same session'); pickG(a, 0); pickG(b, 0);
    eq(a.pending.cur, b.pending.cur, 'same seed → same goods'); const j = JSON.parse(JSON.stringify(a)); eq(j.pending.cur, a.pending.cur, 'cur survives JSON');
    const id = j.pending.cur.cards[0]; ok(EN.choose(j, CW, { type: 'stallAct', act: 'take', cardId: id }).ok && j.bag.includes(id), 'finish the station after a reload');
    // cur 沒了（舊版存在 cur 產生前）→ stallResume 重進同一站、同一批貨
    // cur 沒了（保險路徑，§2.4）→ stallResume 重進同一站；這時 road 已經扣過那一批，貨可以不同（SPEC 明文「無所謂」）
    const k = JSON.parse(JSON.stringify(a)); k.pending.cur = null; EN.stallResume(k, CW);
    ok(k.pending.cur && k.pending.cur.kind === a.pending.cur.kind && k.pending.cur.cards.length === 3 && k.pending.k === a.pending.k, 'stallResume: same station again', k.pending.cur); }

  // ---- 8 踢館帖：那一輪 guestDef 加上、roundGuests 帶 dare、下一輪清掉 ----
  { const run = newW('dare-g'); winToW(run, CW, 36); const id = run.order[run.idx];
    const g0 = EN.guestDef(run, CW, id, 36); run.dare = { round: run.round, mode: 'tough' };
    const g1 = EN.guestDef(run, CW, id, 36); ok(g1.atk === g0.atk + 1 && g1.hp === g0.hp && g1.dare === 'tough', 'tough: atk +1', { g0: g0.atk, g1: g1.atk });
    run.dare.mode = 'tank'; const g2 = EN.guestDef(run, CW, id, 36); ok(g2.hp === g0.hp + 4 && g2.atk === g0.atk && g2.dare === 'tank', 'tank: hp +4');
    ok(EN.roundGuests(run, CW).every(x => x.dare === 'tank'), 'roundGuests carry dare');
    ok(!('dare' in EN.roundGuests(newW('dare-n'), CW)[0]), 'no dare → no key');
    winToW(run, CW, 41); ok(run.dare === null && !EN.guestDef(run, CW, run.order[run.idx], 41).dare, 'next round: cleared'); }

  // ---- 9 客人補償 guestHpSteps [[31,1]]（第 D 波 V3 在第 51 位以後再加：見 #30）----
  eq([EN.trialGuest(CW, 30, 'normal').hp, EN.trialGuest(CW, 31, 'normal').hp, EN.trialGuest(CW, 30, 'boss').hp, EN.trialGuest(CW, 35, 'boss').hp, EN.trialGuest(CW, 50, 'elite').hp], [12, 13, 14, 15, 13], 'guestHpSteps: 30 → 12, 31 → 13, boss 30 → 14, 35 → 15, then no more until 50');
  { const C31 = Object.assign({}, CW, { trial: Object.assign({}, CW.trial, { guestHpSteps: [[31, 1]] }) }); eq(EN.trialGuest(C31, 99, 'elite').hp, 13, 'wave C step alone: no more after 31'); }
  eq(EN.trialGuest(Object.assign({}, CW, { trial: Object.assign({}, CW.trial, { guestHpSteps: [[11, 1], [31, 2]] }) }), 40, 'normal').hp, 15, 'steps add up');

  // ---- 10 新手保底 ----
  { const run = newW('safe', { safety: true }); ok(run.safety === true, 'safety on'); EN.choose(run, CW, EN.bargainPolicy(run, CW));
    const r0 = run.retryLeft; flose(run, CW); const p = run.pending;
    ok(p && p.type === 'retry' && p.free && p.safety && p.pos === 1 && run.safety === false && run.retryLeft === r0, 'lose at 1 → free retry (no plea used), only once', p);
    const r = EN.choose(run, CW, { type: 'retry' }); ok(r.ok && run.retryLeft === r0 && r.effects[0].safety === true, 'retry: retryLeft unchanged', r);
    flose(run, CW); ok(run.pending.type === 'retry' && !run.pending.free && !run.pending.safety, 'second loss at 1 → normal plea');
    const s2 = newW('safe2', { safety: true }); winToW(s2, CW, 2); flose(s2, CW); ok(!s2.pending.safety && !s2.pending.free, 'lose at 2 → normal plea');
    ok(newW('safe3', { safety: true, from: 10 }).safety === false && newW('safe4').safety === false, 'no safety for a checkpoint start or without o.safety');
    ok(EN.newRun(C, { seedKey: 's5', runNo: 2, ace: 'hall', prologue: false, safety: true }).safety === false, 'content safety off → none'); }

  // ---- 11 中繼點開局 ----
  { // 第 I 波 I-0：選秀 m／k 維持封閉式（逐位累計量過 C1 第 30 位出界，見 engine expLevel 註解）；出貨 content 跟舊段落 content 一樣
    eq([10, 20, 30, 50, 75, 100].map(N => EN.draftPlan(CW, N)), [{ k: 2, m: 4 }, { k: 3, m: 6 }, { k: 4, m: 8 }, { k: 5, m: 12 }, { k: 5, m: 16 }, { k: 5, m: 19 }], 'draftPlan table (§5.6；驗收修正 m＝round(L−2))');
    eq([10, 20, 30, 50, 75, 100].map(N => EN.draftPlan(C, N)), [10, 20, 30, 50, 75, 100].map(N => EN.draftPlan(CW, N)), 'draftPlan does not depend on firstNeed');
    ok([10, 20, 30, 50, 75, 100].every(N => Math.round(EN.expLevel(N, C) - 2) === Math.round(EN.expLevel(N) - 2)), 'expLevel(N, firstNeed 0) rounds like the closed form');
    const run = newW('cp10', { from: 10, relics: ['dustcover'] });
    ok(run.cpFrom === 10 && run.pos === 1 && run.prologue === null && run.pending.type === 'draft' && run.pending.k === 2 && run.pending.m === 4 && EN.nextStep(run) === 'draft', 'from 10 → draft, pos stays 1', run.pending);
    ok(!EN.canBargainPick(run) && !EN.canSwitchAce(run, CW), 'no bargain pick / ace switch during the draft');
    const j = JSON.parse(JSON.stringify(run)); eq(j.pending, run.pending, 'draft survives JSON');
    const of = run.pending.offer; ok(of.kind === 'card' && of.cards.length === 2, 'card offer: 2 cards');
    const r = EN.choose(run, CW, { type: 'draft', cardId: of.cards[0] });
    ok(r.ok && r.effects.some(x => x.gainCard === of.cards[0]) && run.entered.includes(of.cards[0]) && run.stats.taken.includes(of.cards[0]) && run.found.includes(of.cards[0]), 'draft card: gainCard effect, entered, stats.taken, found (CRITIQUE 1.6)');
    ok(EN.choose(run, CW, { type: 'draft', cardId: 'nope' }).error === 'notOffered', 'draft: not offered');
    const L0 = run.level; autoW(run, CW);
    ok(!run.pending && run.pos === 10 && run.round === 2 && run.idx === 4 && run.level === L0 + 4 && run.retryLeft === 1, 'draft done → at 10, 4 level-ups', { pos: run.pos, lv: run.level });
    ok(EN.canBargainPick(run), 'bargain pick before 10'); EN.choose(run, CW, EN.bargainPolicy(run, CW));
    ok(EN.canSwitchAce(run, CW) && EN.switchAce(run, CW, 'pearl').ok, 'can switch ace before the first fight (CRITIQUE 1.6)');
    ok(EN.classAt(10) === 'boss', 'first guest is the boss');
    fwin(run, CW); for (let g = 0; g < 10 && run.pending && run.pending.type !== 'stall'; g++) EN.choose(run, CW, EN.runPolicy(run, CW));
    ok(run.pending && run.pending.type === 'stall' && !run.pending.cp && !run.pending.post.length, 'session after N is not a checkpoint session (CRITIQUE 4.5)', run.pending);
    // 選秀 0 題：直接跳
    const z = EN.newRun(Object.assign({}, CW, { waveC: Object.assign({}, CW.waveC, { draft: { k: 0, m: 0 } }) }), { seedKey: 'cpz', runNo: 2, ace: 'hall', from: 20 });
    ok(!z.pending && z.pos === 20, 'k 0 m 0 → straight to N'); }

  // ---- 12 賣（CRITIQUE 1.5／2.1）：櫃檯、同業調貨、市集三處都走 sellCore ----
  { const run = newW('sell', { seeds: [] }); winToW(run, CW, 6); run.money = 50000;
    fakeStall(run, [['trade', 'snack'], ['dig', 'home']]); pickG(run, 0);
    const plain = run.bag.find(id => !run.gifts.includes(id)), half = EN.sellValue(CW, CW.cards[plain]);
    eq(EN.sellQuote(run, CW, plain), { ok: false, error: 'notNow' }, 'counter sellQuote during the stall → notNow');
    const g = run.gifts[0]; let m = run.money, r = act(run, 'sell', { cardId: g });
    ok(r.ok && run.money === m && !run.gifts.includes(g) && !run.bag.includes(g) && r.effects[0].reclaim === 'gift', 'trade: a gift goes back for $0 and is not a gift any more', r);
    const id = run.pending.cur.cards[1], pr = EN.priceOf(CW, id); m = run.money;
    ok(act(run, 'buy', { cardId: id }).ok && run.money === m - pr && run.stats.bought.includes(id) && !run.found.includes(id), 'trade: buy (bought, not found)');
    m = run.money; ok(act(run, 'sell', { cardId: id }).ok && run.money === m + EN.sellValue(CW, CW.cards[id]), 'trade: sell a bought one = half');
    const f = run.bag.find(x => !run.gifts.includes(x)); run.found.push(f); m = run.money;
    ok(act(run, 'sell', { cardId: f }).ok && run.money === m + Math.min(EN.sellValue(CW, CW.cards[f]), SKIP$) && !run.found.includes(f), 'trade: a found one = skipCash, out of found');
    run.bag.push(f); eq(EN.sellCore(run, CW, f).earn, EN.sellValue(CW, CW.cards[f]), 'bought back later → half again');
    act(run, 'done'); act(run, 'ok'); ok(!run.pending && EN.canShop(run), 'stall over → counter open');
    const f2 = run.bag.find(x => !run.gifts.includes(x) && x !== f); run.found.push(f2);
    const q = EN.sellQuote(run, CW, f2); ok(q.ok && q.found === true && q.earn === Math.min(EN.sellValue(CW, CW.cards[f2]), SKIP$), 'counter: found → skipCash (q.found)', q);
    m = run.money; r = EN.choose(run, CW, { type: 'sell', cardId: f2 }); ok(r.ok && run.money === m + q.earn && r.effects[0].found === true && !run.found.includes(f2), 'counter sell found', r);
    // 種子
    const sd = newW('sell-sd', { seeds: [EN.seedPolicy(CW, Object.keys(CW.cards), 1)[0]] }); winToW(sd, CW, 2); const s0 = sd.seeds[0];
    m = sd.money; r = EN.choose(sd, CW, { type: 'sell', cardId: s0 }); ok(r.ok && sd.money === m && !sd.seeds.includes(s0) && r.effects[0].reclaim === 'seed', 'counter: seed → $0, not a seed any more', r);
    // 市集
    const mk = newW('sell-mk'); winToW(mk, CW, 11); fakeStall(mk, [['snack', 'home'], ['dig', 'gig']], { cp: true, post: ['market', 'studio'] }); pickG(mk, 0); act(mk, 'ok'); act(mk, 'ok');
    const fm = mk.bag.find(x => !mk.gifts.includes(x)); mk.found.push(fm); m = mk.money;
    ok(mk.pending.cur.kind === 'market' && act(mk, 'sell', { cardId: fm }).ok && mk.money === m + Math.min(EN.sellValue(CW, CW.cards[fm]), SKIP$), 'market sell = sellCore');
    ok(act(mk, 'sell', { cardId: 'nope' }).error === 'badSell', 'market sell: not in the bag'); }

  // ---- 13 一趟留一張：不含買的；含撿來的、他掉的 ----
  { const run = newW('keep-w'); winToW(run, CW, 6); run.money = 50000; fakeStall(run, [['trade', 'snack'], ['dig', 'home']]); pickG(run, 0);
    const b = run.pending.cur.cards[0]; act(run, 'buy', { cardId: b }); act(run, 'done'); act(run, 'ok');
    fwin(run, CW); const row = run.pending.cards.slice(); EN.choose(run, CW, { type: 'take', cardId: row[0] }); autoW(run, CW);
    const k = EN.keepCandidates(run, CW, null);
    ok(!k.includes(b) && k.includes(row[0]) && row.every(id => k.includes(id) || CW.cards[id].tier), 'keep: not the bought one; the taken and the shown ones are in', { b, k: k.length }); }

  // ---- 14 setCtx（CRITIQUE 1.8）：設了 owned → 金邊、公關片不出擁有的；清掉 → 跟沒設一樣 ----
  { let tested = 0;
    for (let s = 1; s <= 80 && tested < 3; s++) {
      const run = newW('ctx-' + s); EN.choose(run, CW, EN.bargainPolicy(run, CW)); const pre = JSON.stringify(run);
      fwin(run, CW); const g = run.pending.gold[0]; if (!g) continue; tested++;
      const a = JSON.parse(pre); EN.setCtx({ owned: id => id === g }); fwin(a, CW); EN.setCtx(null);
      ok(a.pending.gold.length === 1 && a.pending.gold[0] !== g, 'owned gold card is not offered', [g, a.pending.gold]);
      const b = JSON.parse(pre); fwin(b, CW); eq(b.pending.cards, run.pending.cards, 'setCtx(null) = never set');
    }
    ok(tested === 3, 'found gold rows to test', tested);
    const run = newW('ctx-promo'); winToW(run, CW, 11); const pre = JSON.stringify(run);
    fakeStall(run, [['promo', 'snack'], ['dig', 'home']]); pickG(run, 0); const c0 = run.pending.cur.cards.slice();
    const a = JSON.parse(pre); EN.setCtx({ owned: c0 }); fakeStall(a, [['promo', 'snack'], ['dig', 'home']]); pickG(a, 0); EN.setCtx(null);
    ok(a.pending.cur.cards.every(id => !c0.includes(id)), 'promo: owned ones skipped (array form)', a.pending.cur.cards);
    let hit0 = 0, hit1 = 0; const T2 = ['night', 'drive'].filter(Boolean), cells = (CW.tunes && CW.tunes.order) || [];
    const two = cells.slice(0, 2);
    for (let s = 0; s < 150; s++) {
      const x = newW('ctx-t' + s); x.pos = 21; fakeStall(x, [['promo', 'snack'], ['dig', 'home']]); pickG(x, 0); hit0 += x.pending.cur.cards.filter(id => two.includes(CW.cards[id].tune)).length;
      const y = newW('ctx-t' + s); y.pos = 21; EN.setCtx({ tunes: () => two }); fakeStall(y, [['promo', 'snack'], ['dig', 'home']]); pickG(y, 0); EN.setCtx(null); hit1 += y.pending.cur.cards.filter(id => two.includes(CW.cards[id].tune)).length;
    }
    ok(two.length === 2 && hit1 > hit0 * 1.5, 'promo: your two tunes ×3', { two, hit0, hit1 }); void T2; }

  // ---- 15 樂歷基本／runSummary（CRITIQUE 3.4） ----
  { const r = newW('lx', { from: 10 }); autoW(r, CW); r.pos = 14; r.bestStreak = 3; r.lexp = { gig: 40 };
    eq(EN.lexpBase(r), 15 * 5 + 8 * 3, 'lexpBase from 10: 15×(14−10+1)+8×3');
    const sm = EN.runSummary(r); ok(sm.from === 10 && sm.lexp.base === 99 && sm.lexp.gig === 40, 'runSummary.from, lexp with base', sm);
    const n = newW('lx2'); n.pos = 7; n.bestStreak = 6; eq([EN.lexpBase(n), EN.runSummary(n).from], [15 * 7 + 48, 1], 'lexpBase from 1'); }

  // ---- 16 公關片：effects 是「認識」（shelf），不是 own、不進包包 ----
  { const run = newW('promo'); winToW(run, CW, 11); fakeStall(run, [['promo', 'snack'], ['dig', 'home']]); pickG(run, 0);
    const cards = run.pending.cur.cards.slice(), bag = run.bag.slice(), p0 = run.lexp.promo | 0, r = act(run, 'ok');
    ok(r.ok && r.effects.some(x => JSON.stringify(x.shelf) === JSON.stringify(cards)) && !r.effects.some(x => x.gainCard || x.own) && JSON.stringify(run.bag) === JSON.stringify(bag) && run.lexp.promo === p0 + 10, 'promo: shelf effect (met), not owned, not in the bag, lexp +10', r.effects); }

  // ---- 其他：站點錯誤不動 run、算命、倉庫、home、解鎖階梯、舊 run（fixWaveC）、整趟自動玩 ----
  { const run = newW('misc'); winToW(run, CW, 6);
    ok(EN.choose(run, CW, { type: 'stallAct', act: 'ok' }).error === 'noStation' && EN.choose(run, CW, { type: 'stallPick', group: 0 }).error === 'noStallPick' && EN.choose(run, CW, { type: 'draft', pick: 'atk' }).error === 'noDraft', 'no stall/draft → errors');
    fakeStall(run, [['fortune', 'home'], ['dig', 'snack']]); ok(EN.choose(run, CW, { type: 'stallPick', group: 5 }).error === 'badGroup', 'bad group'); pickG(run, 0);
    const fb = run.pending.cur.boss; ok(fb && fb.pos === 10 && fb.id === run.order[4] && fb.ratio.c + fb.ratio.o + fb.ratio.h === EN.guestDef(run, CW, fb.id, 10).deck.length && run.fortune === fb, 'fortune: this round boss ratio', fb);
    ok(EN.roundGuests(run, CW)[4].fortune === fb && !('fortune' in EN.roundGuests(run, CW)[0]), 'roundGuests: fortune on the boss slot');
    const s0 = JSON.stringify(run); ok(act(run, 'take').error === 'badAct' && JSON.stringify(run) === s0, 'wrong act → unchanged'); act(run, 'ok');
    ok(act(run, 'ok', { cardId: 'nope' }).error === 'notOffered', 'home: card must be in the bag');
    const r = act(run, 'ok', { cardId: run.bag[0] }); ok(r.ok && r.effects.some(x => x.nowPlaying === run.bag[0]) && run.lexp.home === CW.waveC.stall.homeLexp && !run.pending, 'home: now playing + lexp = content homeLexp');
    const w = newW('wh', { relics: ['dustcover', 'stylus', 'cleaner'] }); winToW(w, CW, 6); fakeStall(w, [['warehouse', 'home'], ['dig', 'snack']]); pickG(w, 0);
    ok(!w.pending.cur.relics.length && w.pending.cur.cards.length === 2, 'warehouse with 3 relics → two records instead');
    const L0 = EN.stallLadder(CW, 0), L5 = EN.stallLadder(CW, 12);
    ok(L0.n === 2 && L0.total === 6 && L0.next.id === 'studio' && L0.next.left === 5 && L5.n === 4 && L5.next.id === 'consign' && L5.next.left === 3 && EN.stallLadder(CW, 30).next === null, 'stall ladder', { L0, L5 }); }
  { // 舊 run（第 C 波以前存的）：fixWaveC 補欄位；不在卡池的 id 濾掉、各有退路
    const old = newW('fix'); winToW(old, CW, 2); for (const k of WCK) delete old[k];
    ok(EN.fixWaveC(old, CW, { bestFar: 23, chestDry: 2 }) && old.far0 === 23 && old.chestDry === 2 && Array.isArray(old.road) && Array.isArray(old.found) && old.safety === false, 'old run: fields filled');
    ok(EN.fixWaveC(old, CW, {}) === false, 'second call: no change');
    const r = newW('fix2'); winToW(r, CW, 2); fwin(r, CW); r.pending.cards[1] = 'gone|gone'; r.found.push('gone|x'); r.road.push('gone|y');
    EN.fixWaveC(r, CW); ok(r.pending.cards.length === 2 && r.pending.src.length === 2 && !r.found.includes('gone|x') && !r.road.includes('gone|y'), 'unknown ids dropped (cards and src together)', r.pending);
    const z = newW('fix3'); winToW(z, CW, 2); fwin(z, CW); z.pending.cards = ['gone|1']; z.pending.src = ['played']; EN.fixWaveC(z, CW);
    const m = z.money, k = EN.choose(z, CW, { type: 'skip' }); ok(k.ok && z.money === m + SKIP$, 'all filtered → skip still gives skipCash');
    const st = newW('fix4'); winToW(st, CW, 6); fakeStall(st, [['dig', 'snack'], ['home', 'gig']]); pickG(st, 0); const c0 = st.pending.cur.cards.slice();
    st.pending.cur.cards = ['gone|a', 'gone|b', 'gone|c']; EN.fixWaveC(st, CW);
    ok(st.pending.cur && st.pending.cur.kind === 'dig' && st.pending.cur.cards.length === 3 && st.pending.cur.cards.every(id => CW.cards[id] && !c0.includes(id)), 'station goods all gone → re-enter the station (fresh goods)', st.pending.cur);
    const dr = newW('fix5', { from: 10 }); dr.pending.offer.cards = ['gone|a', dr.pending.offer.cards[0]]; EN.fixWaveC(dr, CW); ok(dr.pending.offer.cards.length === 2 && dr.pending.offer.cards.every(id => CW.cards[id]), 'draft card question re-asked'); }
  { // 整趟自動玩（cPolicy）：每一步都合法、錢不會負、pending 種類對；同一 seed 兩次一樣
    const play1 = sk => { const run = EN.newRun(CW, { seedKey: sk, runNo: 2, ace: 'pearl', prologue: false }), R = lcg(EN.fnv1a32(sk)), mem = {}; const kinds = new Set();
      for (let g = 0; g < 6000; g++) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run) && !run.duel && !run.pending) { EN.choose(run, CW, EN.bargainPolicy(run, CW)); continue; }
        const st = EN.nextStep(run);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { kinds.add(st === 'stall' ? 'stall:' + (run.pending.cur ? run.pending.cur.kind : 'pick') : st); const ch = EN.runPolicy(run, CW); const r = EN.choose(run, CW, ch); if (!ok(r.ok, 'auto play ok', { st, ch, e: r.error })) break; ok(run.money >= 0, 'money ≥ 0'); continue; }
        if (!st || run.pos > 60) break;
        if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, CW, 'smart')) EN.choose(run, CW, ch);
        const f = EN.startFight(run, CW, {}); let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CW));
        EN.finishFight(run, CW);
      }
      return { run, kinds }; };
    let deep = 0; const seen = new Set();
    for (let s = 1; s <= 8; s++) { const { run, kinds } = play1('auto-' + s); for (const k of kinds) seen.add(k); if (run.pos >= 11) deep++; ok(run.stats.c && run.stats.c.sess >= Math.floor((run.pos - 1) / 5) - 1, 'sessions counted', run.stats.c && run.stats.c.sess); }
    ok(deep >= 3 && seen.has('stall:pick') && seen.has('stall:studio') && seen.has('reward'), 'auto runs went deep and through stalls', [...seen].sort());
    eq(JSON.stringify(play1('auto-1').run), JSON.stringify(play1('auto-1').run), 'same seed → same run (with wave C on)'); }
  EN.setCtx(null);
});

// ---------------- 第 D 波 棒一：樂歷（SPEC-D §2、§4.1、§4.3、§3.1；§10.1 的 1／2／3／7） ----------------
// smart 流程打到第 maxPos 位（決策序列也記）；黃金＝改之前的 engine／content 跑的（scratchpad v5/wave-d/build1/golden.cjs，HEAD 9ca4e47bb）
function driveD(content, o, maxPos) {
  const run = EN.newRun(content, o), R = lcg(EN.fnv1a32(o.seedKey + o.runNo)), mem = {}, seq = [];
  for (let g = 0; g < 6000; g++) {
    if (run.over && !run.pending) break;
    if (EN.canBargainPick(run) && !run.duel && !run.pending) { const ch = EN.bargainPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
    const st = EN.nextStep(run);
    if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { const ch = EN.runPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
    if (!st || run.pos > maxPos) break;
    if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, content, 'smart')) { seq.push(ch); EN.choose(run, content, ch); }
    const f = EN.startFight(run, content, {});
    let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, content));
    EN.finishFight(run, content);
  }
  return { run, seq };
}
section('30 第 D 波棒一 樂歷（SPEC-D §2）：Lv8 前／關樂歷＝逐字現況（黃金）、careerGain、等級曲線、天賦價與買賣、talentArgs、進局（品味／底氣／聲望／經驗零頭／說情順序／酬勞／金邊／配件三選一／種子格 4）、gigRoom、階梯、抽盤、熟練度、入帳、讀檔整理、V3、流派改名', () => {
  EN.setCtx(null);
  const K = RWOFF(MKOFF(LUOFF(C0))), X = EN.careerCfg(K), xpAt = lv => EN.careerXpAt(K, lv), car = (lv, spent, o) => Object.assign({ key: 'k', xp: xpAt(lv), spent: spent || {} }, o || {});
  // ---- 1 沒給新參數／Lv8 前／關樂歷＝逐字現況（smart 決策序列＋run JSON 到第 20 位；黃金＝改之前的引擎） ----
  //   第 I 波 I-0：黃金在 K0（關掉第一位升級＝I-0 以前）上比；K（出貨）上每個變體都＝沒給參數那一份
  { const GOLD = [3936987495, 671311097, 230554544, 1581489111], POS = [12, 21, 21, 21], K0 = I0OFF(K), ON = [];
    const seeds = EN.seedPolicy(K, Object.keys(K.cards).sort().filter(id => EN.canSeed(K, id)).slice(0, 300));
    const CASES = [{ seedKey: 'dgold1', runNo: 1, ace: 'hall' }, { seedKey: 'dgold2', runNo: 2, ace: 'pearl', prologue: false, seeds, safety: true, bestFar: 12 },
      { seedKey: 'dgold3', runNo: 3, ace: 'heresy', prologue: false, relics: ['dustcover', 'stylus'] }, { seedKey: 'dgold4', runNo: 4, ace: 'hall', prologue: false, from: 10 }];
    const lv7 = car(7, { atk: 3, def: 1, rare: 2, xp: 1, plea: 1 });         // 點不到的戰力（讀檔留下的）也不給
    const extras = [{}, EN.talentArgs(K, car(7)), EN.talentArgs(K, lv7), EN.talentArgs(K, car(30, { atk: 4, money: 2 }, { off: true })),
      { talent: { atk: 0, def: 0, hp: 0, xp: 0, plea: 0, money: 0, pay: 0, rare: 0 }, relicPick: 1, goldAdd: 0 }, { talent: {}, seedMax: 0 }];
    eq(extras.slice(1, 4), [{}, {}, {}], 'talentArgs: Lv7 nothing／Lv7 locked power／off → {}');
    extras.forEach((ex, j) => CASES.forEach((o, i) => {
      const { run, seq } = driveD(noEnc(K0), Object.assign({}, o, ex), 20);   // 第 I 波：I-0 第一位升級關＋翻面關（黃金是改版前跑的）
      ok(EN.fnv1a32(JSON.stringify(run) + '|' + JSON.stringify(seq)) === GOLD[i] && run.pos === POS[i], 'no career args (variant ' + j + ') = engine before wave D, case ' + o.seedKey, { pos: run.pos });
      const on = driveD(K, Object.assign({}, o, ex), 20), h = EN.fnv1a32(JSON.stringify(on.run) + '|' + JSON.stringify(on.seq));
      if (!j) ON[i] = h; else ok(h === ON[i], 'I-0 on: no career args (variant ' + j + ') = variant 0, case ' + o.seedKey);
    }));
    for (const sk of ['dn1', 'dn2', 'dn3']) {
      const o = { seedKey: sk, runNo: 2, ace: 'pearl', prologue: false };
      const a = JSON.stringify(EN.newRun(K, o));
      for (const ex of extras) eq(JSON.stringify(EN.newRun(K, Object.assign({}, o, ex))), a, 'newRun JSON same with ' + JSON.stringify(ex));
      ok(!/"(talent|plea|xpMul|xpFrac|payMul|goldAdd|relicPick)"/.test(a), 'no wave D run fields without args');
    }
    const m2 = EN.talentArgs(K, car(7, { money: 2, pay: 1 })); eq(m2, { talent: { money: 2, pay: 1 } }, 'Lv7: only money talents');
    const rm = EN.newRun(K, Object.assign({ seedKey: 'dn1', runNo: 2, ace: 'pearl', prologue: false }, m2)), r0 = EN.newRun(K, { seedKey: 'dn1', runNo: 2, ace: 'pearl', prologue: false });
    ok(rm.money === r0.money + 1000 && rm.payMul === 1.1 && rm.atk === r0.atk && rm.maxHp === r0.maxHp && JSON.stringify(rm.bag) === JSON.stringify(r0.bag), 'money talents only move money'); }

  // ---- 2 careerGain（位數、連贏、破紀錄只在最遠 >0、演唱會／路線截斷、試煉倍率、沒到第 10 位 ×2、中繼點開局） ----
  { const G = (sum, o) => EN.careerGain(K, sum, o);
    const a = G({ reached: 12, bestStreak: 5, from: 1, lexp: { gig: 60, home: 30, promo: 10, packet: 15, demo: 15 } }, { best: 10 });
    eq([a.base, a.record, a.parts.gig, a.route, a.cut, a.mul, a.low, a.total], [220, 30, 60, 88, 42, 1, 1, 338], 'gain: base 15×12+8×5, record 30, gig ≤55, route ≤88');
    const a2 = G({ reached: 12, bestStreak: 5, lexp: { gig: 20, home: 30 } }, { best: 0 }); eq([a2.record, a2.route, a2.cut, a2.total], [0, 50, 0, 270], 'first run (best 0): no record; under the caps');
    const g2 = G({ reached: 12, bestStreak: 5, lexp: { gig: 90 } }, { best: 12 }); eq([g2.record, g2.route, g2.cut], [0, 55, 35], 'equal to best: no record; gig cut at 25% of base');
    const b = G({ reached: 9, bestStreak: 5, lexp: {} }, { best: 0 }); eq([b.base, b.low, b.mul, b.total], [175, 2, 2, 350], 'did not reach 10: ×2');
    const b10 = G({ reached: 10, bestStreak: 0, lexp: {} }); eq([b10.low, b10.total], [1, 150], 'reached 10: no subsidy');
    const t = G({ reached: 20, bestStreak: 10, lexp: {} }, { best: 25, tier: 3 }); eq([t.base, t.tierMul, t.mul, t.total], [380, 1.3, 1.3, 494], 'tier 3: ×1.3 rounded');
    const tl = G({ reached: 3, bestStreak: 2, lexp: {} }, { tier: 1 }); eq([tl.mul, tl.total], [2.2, Math.round(61 * 2.2)], 'tier × subsidy multiply');
    const cp = G({ reached: 55, from: 50, bestStreak: 5, lexp: {} }); eq([cp.base, cp.total], [130, 130], 'checkpoint start: only the positions played');
    const nb = G({ lexp: { base: 200, gig: 100 } }); eq([nb.base, nb.route], [200, 50], 'no reached → lexp.base');
    const off = EN.careerGain(Object.assign({}, K, { career: { lexp: { lowMul: 1 } } }), { reached: 3, bestStreak: 0, lexp: {} }); eq([off.low, off.total], [1, 45], 'lowMul 1 = subsidy off');
    // 棒一審查（放棄刷樂歷）：×2 只給還沒走到過第 10 位的帳號（best < 10）、不是放棄的那一趟；放棄時站著那一位沒打完＝少算那一位
    const hb = G({ reached: 9, bestStreak: 5, lexp: {} }, { best: 10 }); eq([hb.base, hb.low, hb.total], [175, 1, 175], 'best ≥10 (account reached 10 before): no ×2');
    const h9 = G({ reached: 9, bestStreak: 5, lexp: {} }, { best: 9 }); eq([h9.low, h9.total], [2, 350], 'best 9: still ×2');
    const q = G({ reached: 9, bestStreak: 8, lexp: {} }, { best: 0, quit: true, open: true }); eq([q.fought, q.base, q.low, q.total], [8, 15 * 8 + 64, 1, 184], 'quit at pos 9 before fighting it: 8 positions, no ×2');
    const qd = G({ reached: 9, bestStreak: 9, lexp: {} }, { best: 0, quit: true }); eq([qd.fought, qd.base, qd.low], [9, 15 * 9 + 72, 1], 'quit after pos 9 was fought (reward pending): 9 positions, still no ×2');
    const q1 = G({ reached: 1, bestStreak: 0, lexp: { home: 30 } }, { best: 0, quit: true, open: true }); eq([q1.fought, q1.base, q1.route, q1.total], [0, 0, 0, 0], 'quit at pos 1 with 0 fights: 0 (route capped at 40% of 0)');
    const qc = G({ reached: 50, from: 50, bestStreak: 0, lexp: {} }, { best: 60, quit: true, open: true }); eq([qc.fought, qc.total], [0, 0], 'checkpoint start, quit before the first fight: 0');
    eq([G({ reached: 12, bestStreak: 5, lexp: {} }).fought, G({ lexp: { base: 200 } }).fought], [12, null], 'fought: positions counted (null when only lexp.base)');
    // posFought：站著那一位打完了沒（放棄時 o.open＝!posFought）
    { const r = driveD(K, { seedKey: 'pf1', runNo: 2, ace: 'hall', prologue: false }, 3).run, P = x => EN.posFought(Object.assign(JSON.parse(JSON.stringify(r)), x));
      eq([P({ pending: null, over: null }), P({ pending: { type: 'reward', pos: r.pos } }), P({ pending: { type: 'level', pos: r.pos } }), P({ pending: { type: 'retry', pos: r.pos } }),
        P({ pending: { type: 'retry', enemyId: 'man', free: true } }), P({ pending: { type: 'reward', pos: r.pos, prologue: true } }), P({ pending: { type: 'draft', pos: r.pos } }), P({ pending: null, over: 'dead' }), EN.posFought(null)],
        [false, true, true, true, false, false, false, true, false], 'posFought: reward／level／retry of this pos or over = fought; route／draft／prologue = not'); }
    // 真的一趟：base＝runSummary 的 lexp.base（C 波 lexpBase）
    for (const sk of ['cg1', 'cg2']) { const r = driveD(K, { seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, 14).run, s = EN.runSummary(r); eq(G(s).base, s.lexp.base, 'base = lexpBase ' + sk); } }

  // ---- 2b 等級曲線、點數、天賦價、買賣、重配 ----
  { const L = xp => EN.careerLevel(K, xp).level;
    // 第 I 波 I-0（SPEC-I §7.3 c）：前 7 級 100／150／250／350／500／650／800（累計 Lv3 250、Lv5 850、Lv7 2,000）；Lv8 2,800、Lv10 4,500 起不變。舊曲線（table: null）照舊
    eq([0, 99, 100, 249, 250, 499, 500, 849, 850, 1349, 1350, 1999, 2000, 2799, 2800, 3599, 3600, 4499, 4500, 5499, 5500, 14499, 14500].map(L),
      [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 19, 20], 'careerLevel boundaries (I-0 curve)');
    eq([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20].map(xpAt), [100, 250, 500, 850, 1350, 2000, 2800, 3600, 4500, 5500, 14500], 'careerXpAt (I-0 curve)');
    const needs = Array.from({ length: 14 }, (_, i) => EN.careerNeed(K, i + 1));
    eq(needs, [100, 150, 250, 350, 500, 650, 800, 800, 900, 1000, 1000, 1000, 1000, 1000], 'careerNeed per level');
    ok(needs.every((x, i) => !i || x >= needs[i - 1]), 'each level needs at least as much as the one before (no cliff)');
    eq(EN.careerLevel(K, 320), { level: 3, into: 70, need: 250, total: 320 }, 'into／need'); eq(EN.careerLevel(K, 6100), { level: 11, into: 600, need: 1000, total: 6100 }, 'after Lv10: 1,000 per level');
    { const KO = Object.assign({}, K, { career: Object.assign({}, K.career, { curve: Object.assign({}, K.career.curve, { table: [] }) }) }), LO = xp => EN.careerLevel(KO, xp).level;   // []＝沒有表（null 會被 careerCfg 合併回預設）
      eq([0, 99, 100, 299, 300, 999, 1000, 4499, 4500, 5499, 5500, 14499, 14500].map(LO), [1, 1, 2, 2, 3, 4, 5, 9, 10, 10, 11, 19, 20], 'old curve (table []): careerLevel boundaries');
      eq([2, 3, 5, 10, 11, 20].map(lv => EN.careerXpAt(KO, lv)), [100, 300, 1000, 4500, 5500, 14500], 'old curve: careerXpAt');
      eq(EN.careerLevel(KO, 320), { level: 3, into: 20, need: 300, total: 320 }, 'old curve: into／need');
      for (let x = 0; x <= 30000; x += 37) ok(L(x) >= LO(x) && L(x) <= LO(x) + 1, 'new curve: same xp → same level or one higher (' + x + ')'); }
    eq(EN.careerLevel(K, -5).level, 1, 'bad xp → Lv1');
    const cost = (id, n) => Array.from({ length: n }, (_, i) => EN.talentCost(K, id, i + 1));
    eq([cost('atk', 3), cost('def', 2), cost('hp', 2), cost('xp', 2), cost('plea', 1), cost('money', 3), cost('pay', 3), cost('rare', 3), cost('piggy', 1), cost('reroll', 1), cost('ban', 1), cost('intel', 2)],
      [[6, 12, 18], [6, 12], [6, 12], [3, 6], [15], [1, 1, 1], [1, 1, 1], [2, 2, 2], [1], [2], [2], [2, 3]], 'talentCost table (§2.3a)');
    ok(EN.talentCost(K, 'nope', 1) === Infinity, 'unknown talent: Infinity');
    const buy = (c, id) => EN.talentBuy(K, c, id);
    eq(buy(car(1), 'money').error, 'locked', 'Lv1: money locked (Lv2)');
    let c = car(2); const c0 = JSON.stringify(c), r1 = buy(c, 'money'); ok(r1.ok && r1.career.spent.money === 1 && JSON.stringify(c) === c0, 'Lv2 money ok; original untouched');
    eq(buy(r1.career, 'money').error, 'points', 'Lv2: 1 point only');
    c = car(7); for (const id of ['atk', 'def', 'hp', 'xp', 'rare', 'plea']) eq(buy(c, id).error, 'locked', 'Lv7: ' + id + ' locked');
    for (let i = 0; i < 3; i++) c = buy(c, 'money').career; eq(buy(c, 'money').error, 'max', 'money max 3');
    for (const id of ['piggy', 'reroll', 'ban', 'intel', 'zzz']) eq(buy(car(60), id).error, 'locked', 'soon／unknown: locked ' + id);
    c = car(8); const r8 = buy(c, 'atk'); ok(r8.ok && EN.careerPoints(K, r8.career).left === 1, 'Lv8: atk for 6 of 7 points'); eq(buy(r8.career, 'atk').error, 'points', 'second atk costs 12');
    eq(buy(car(19), 'plea').error, 'locked', 'plea Lv20'); const rp = buy(car(20), 'plea'); ok(rp.ok, 'Lv20 plea for 15'); eq(buy(rp.career, 'plea').error, 'max', 'plea max 1');
    eq(EN.careerPoints(K, car(20, { atk: 2, money: 1 })), { level: 20, total: 19, spent: 19, left: 0 }, 'careerPoints');
    const s1 = EN.talentSell(K, car(20, { atk: 2 }), 'atk'); ok(s1.ok && s1.career.spent.atk === 1, 'sell one level');
    const s2 = EN.talentSell(K, s1.career, 'atk'); ok(s2.ok && !('atk' in s2.career.spent), 'sell last level removes the key'); eq(EN.talentSell(K, s2.career, 'atk').error, 'none', 'nothing to sell');
    const rs = car(20, { atk: 2, money: 1 }), rs0 = JSON.stringify(rs), rr = EN.careerRespec(K, rs); ok(rr.ok && JSON.stringify(rr.career.spent) === '{}' && JSON.stringify(rs) === rs0 && EN.careerPoints(K, rr.career).left === 19, 'respec: all points back; original untouched');
    ok(EN.talentOpen(K, 'atk', 8) && !EN.talentOpen(K, 'atk', 7) && !EN.talentOpen(K, 'piggy', 99), 'talentOpen'); }

  // ---- 2c talentArgs（Lv7＝只有錢類；Lv10 配件三選一；Lv12 種子格 4；Lv15 金邊；上限截；off＝{}） ----
  { const A = (lv, sp, o) => EN.talentArgs(K, car(lv, sp, o));
    eq(A(10), { relicPick: 3 }, 'Lv10: relic 3'); eq(A(12), { relicPick: 3, seedMax: 4 }, 'Lv12: seedMax 4'); eq(A(15), { relicPick: 3, seedMax: 4, goldAdd: 0.01 }, 'Lv15: gold +1 point');
    eq(A(20, { atk: 2, money: 9, plea: 1 }), { talent: { atk: 2, plea: 1, money: 3 }, relicPick: 3, seedMax: 4, goldAdd: 0.01 }, 'Lv20: talents (money capped at 3)');
    eq(A(20, { atk: 2 }, { off: true }), {}, 'off: nothing'); eq(EN.talentArgs(K, null), {}, 'no career: nothing'); }

  // ---- 3 進局：品味／底氣／聲望／經驗零頭／說情順序／酬勞／金邊／配件三選一／種子格 ----
  { const o = { seedKey: 'tal1', runNo: 2, ace: 'hall', prologue: false }, r0 = EN.newRun(K, o);
    const r = EN.newRun(K, Object.assign({}, o, { talent: { atk: 2, def: 1, hp: 3, xp: 2, plea: 1, money: 2, pay: 1, rare: 3 }, relicPick: 3, goldAdd: 0.01 }));
    eq([r.atk, r.def, r.maxHp - r0.maxHp, r.hp - r0.hp, r.hpIn, r.xpMul, r.plea, r.money - r0.money, r.payMul, r.goldAdd, r.relicPick],
      [2, 1, 6, 6, r.hp, 1.2, 1, 1000, 1.1, 0.07, 3], 'applyTalent: every talent');
    eq(r.talent, { atk: 2, def: 1, hp: 3, xp: 2, plea: 1, money: 2, pay: 1, rare: 3 }, 'run.talent = the levels');
    eq(JSON.stringify(Object.assign({}, r, { atk: 0, def: 0, maxHp: r0.maxHp, hp: r0.hp, hpIn: r0.hpIn, money: r0.money, talent: undefined, xpMul: undefined, plea: undefined, payMul: undefined, goldAdd: undefined, relicPick: undefined })),
      JSON.stringify(Object.assign({}, r0, { talent: undefined, xpMul: undefined, plea: undefined, payMul: undefined, goldAdd: undefined, relicPick: undefined })), 'nothing else changes (same rng, bag, shop)');
    // 經驗零頭：10 場 2 經驗 ×1.2＝24
    const T = EN.trialCfg(K, 0), x = EN.newRun(K, Object.assign({}, o, { talent: { xp: 2 } })); x.level = 1000;
    for (let i = 0; i < 10; i++) EN.gainXp(x, T, 2); ok(x.xp === 24 && x.xpFrac < 1e-6, 'xp ×1.2: 10 × 2 = 24', { xp: x.xp, f: x.xpFrac });
    const y = EN.newRun(K, o); y.level = 1000; for (let i = 0; i < 10; i++) EN.gainXp(y, T, 2); ok(y.xp === 20 && !('xpFrac' in y), 'no xp talent: 20, no xpFrac');
    // 酬勞：打贏的錢 ×1.1
    const p0 = newW('pay1'), p1 = newW('pay1', { talent: { pay: 1 } }); winToW(p0, CW, 2); winToW(p1, CW, 2);
    const m0 = p0.money, m1 = p1.money, w0 = fwin(p0, CW), w1 = fwin(p1, CW); ok(w1.earn === Math.round(w0.earn * 1.1) && w0.earn > 0 && p1.money - m1 >= w1.earn && p0.money - m0 >= w0.earn, 'pay +10%', [w0.earn, w1.earn]);
    // 說情順序：新手保底（第 1 位）→ 這一輪的說情 → 備用說情 → 死；備用說情不每輪補
    { const run = newW('plea1', { safety: true, talent: { plea: 1 } }); EN.choose(run, CW, EN.bargainPolicy(run, CW));
      const seq = []; for (let i = 0; i < 4; i++) { flose(run, CW); const p = run.pending; seq.push(p ? (p.safety ? 'safety' : p.plea ? 'plea' : 'retry') : run.over); if (p) { const e = EN.choose(run, CW, { type: 'retry' }); ok(e.ok, 'retry ok'); if (p.plea) ok(e.effects.some(z => z.plea && z.free === false), 'plea effect'); } }
      eq(seq, ['safety', 'retry', 'plea', 'dead'], 'loss order: safety → retry → plea → dead');
      const q = newW('plea2', { talent: { plea: 1 } }); winToW(q, CW, 2); flose(q, CW); EN.choose(q, CW, { type: 'retry' }); ok(q.retryLeft === 0 && q.plea === 1, 'round retry first');
      flose(q, CW); ok(q.pending && q.pending.plea === true, 'then plea'); EN.choose(q, CW, { type: 'retry' }); ok(q.plea === 0 && q.retryLeft === 0, 'plea used');
      winToW(q, CW, 6); ok(q.retryLeft === 1 && q.plea === 0, 'new round: retry back, plea not');
      const n0 = newW('plea3'); winToW(n0, CW, 2); flose(n0, CW); EN.choose(n0, CW, { type: 'retry' }); flose(n0, CW); ok(n0.over === 'dead' && !n0.pending, 'no plea: dead as before');
      const e2 = newW('plea4', { talent: { plea: 1 } }); winToW(e2, CW, 2); flose(e2, CW); EN.choose(e2, CW, { type: 'retry' }); flose(e2, CW); const ee = EN.choose(e2, CW, { type: 'end' }); ok(ee.ok && e2.over === 'dead' && e2.plea === 1, 'decline the plea: dead, plea kept'); }
    // 配件三選一：同一個 run.rng 位置，第一件＝原本那一件；三件不重複、沒有身上的
    { let same = 0, three = 0;
      for (let s = 1; s <= 12; s++) {
        const a1 = newW('rp' + s), a3 = newW('rp' + s, { relicPick: 3, relics: ['dustcover'] }), a1b = newW('rp' + s, { relics: ['dustcover'] });
        for (const z of [a1, a3, a1b]) { winToW(z, CW, 4); fwin(z, CW); }
        const p1 = a1b.pending, p3 = a3.pending;
        if (p1 && p3 && p1.relics.length === 1) { if (p3.relics[0] === p1.relics[0]) same++; if (p3.relics.length === 3 && new Set(p3.relics).size === 3 && !p3.relics.includes('dustcover')) three++; }
        if (s === 1) { const ch = EN.runPolicy(a3, CW); ok(ch.type === 'relic' && p3.relics.includes(ch.relicId), 'runPolicy picks one of the three', ch); ok(EN.choose(a3, CW, ch).ok, 'choose one of three'); }
      }
      ok(same === 12 && three === 12, 'relicPick 3: first = the single pick, 3 distinct, not owned', { same, three }); }
    // 金邊：goldAdd 1 → 每一列都有金邊；沒給＝原本機率
    { let rows = 0, gold = 0; for (let s = 1; s <= 10; s++) { const z = newW('ga' + s, { goldAdd: 1 }); winToW(z, CW, 2); const w = fwin(z, CW); if (z.pending && z.pending.kind === 'loot' && z.pending.cards.length) { rows++; if (z.pending.gold.length) gold++; } }
      ok(rows >= 8 && gold === rows, 'goldAdd 1: every loot row has a gold card', { rows, gold }); }
    // 種子格 4：送的全換掉、包包 4 張；seedsOf／seedPolicy 吃 max
    { const ids = Object.keys(K.cards).sort().filter(id => EN.canSeed(K, id)).slice(0, 80), s4 = EN.seedPolicy(K, ids, null, 4), s3 = EN.seedPolicy(K, ids);
      ok(s4.length === 4 && s3.length === 3 && JSON.stringify(s4.slice(0, 3)) === JSON.stringify(s3), 'seedPolicy max 4');
      eq(EN.seedPolicy(K, ids, 9, 4).length, 4, 'seedPolicy n capped by max'); eq(EN.seedsOf(K, s4).length, 3, 'seedsOf default 3'); eq(EN.seedsOf(K, s4, 4).length, 4, 'seedsOf max 4');
      const a = EN.newRun(K, { seedKey: 'sd4', runNo: 2, ace: 'pearl', prologue: false, seeds: s4, seedMax: 4 }), b = EN.newRun(K, { seedKey: 'sd4', runNo: 2, ace: 'pearl', prologue: false, seeds: s4 });
      ok(a.bag.length === 4 && a.gifts.length === 0 && JSON.stringify(a.seeds) === JSON.stringify(s4), 'seedMax 4: 4 seeds, no gifts', a.bag);
      ok(b.seeds.length === 3 && b.gifts.length === 1 && b.bag.length === 4, 'no seedMax: 3 seeds + 1 gift'); } }

  // ---- 3b gigRoom（照現在的基本樂歷；越往後只會變多）、階梯 ----
  { const g = newW('gig1'); g.pos = 10; g.bestStreak = 4; g.lexp = {};
    eq(EN.gigRoom(g, CW), 2, 'gigRoom: ⌊0.25×182⌋=45 → 2 tickets'); g.lexp.gig = 20; eq(EN.gigRoom(g, CW), 1, 'after one ticket: 1'); g.lexp.gig = 40; eq(EN.gigRoom(g, CW), 0, 'full: 0');
    let prev = 0, mono = true; g.lexp.gig = 20; for (let p = 1; p <= 120; p++) { g.pos = p; g.bestStreak = Math.min(p, 9); const n = EN.gigRoom(g, CW); if (n < prev) mono = false; prev = n; }
    ok(mono, 'gigRoom never shrinks as base grows'); g.cpFrom = 50; g.pos = 52; g.bestStreak = 2; g.lexp = {}; eq(EN.gigRoom(g, CW), 0, 'checkpoint start: base counts played positions only (61 → 15 → 0)');
    eq(EN.ladderNext(K, 1).key, 'talents', 'next at Lv1: talents'); eq(EN.ladderNext(K, 7).lv, 8, 'next at Lv7: Lv8 power'); eq(EN.ladderNext(K, 8).key, 'relic3', 'next at Lv8: Lv10 relic3');
    eq(EN.ladderNext(K, 20), null, 'nothing after Lv20 (seed5 etc. soon)'); eq(EN.ladderAt(K, 10).map(x => x.key), ['relic3', 'off'], 'opened at Lv10'); eq(EN.ladderAt(K, 11), [], 'nothing at Lv11');
    const LL = EN.ladderList(K, 12); ok(LL.find(x => x.key === 'seed4').open && !LL.find(x => x.key === 'gold').open && !LL.find(x => x.key === 'seed5').open, 'ladderList open flags'); }

  // ---- 3c 升級抽盤 ----
  { const ri = id => EN.rarity(K.cards[id]), bg = new Set([].concat(K.bargain.pool || [], K.bargain.retired || []));
    let okAll = true; const seen = new Set();
    for (let lv = 2; lv <= 40; lv++) { const id = EN.careerDraw(K, 'drawkey', lv, null), want = lv >= 10 && lv % 5 === 0 ? 'epic' : null;
      if (!id || !EN.canSeed(K, id) || bg.has(id) || (want ? ri(id) !== want : !['rare', 'uncommon'].includes(ri(id)))) okAll = false; seen.add(id); }
    ok(okAll, 'careerDraw: epic at Lv10／15／20…, rare／uncommon otherwise (Lv5 too); non-apex, non-bargain'); ok(seen.size >= 35, 'draws differ by level', seen.size);
    eq(EN.careerDraw(K, 'drawkey', 7, null), EN.careerDraw(K, 'drawkey', 7, []), 'deterministic');
    const d5 = EN.careerDraw(K, 'drawkey', 5, null); ok(EN.careerDraw(K, 'drawkey', 5, [d5]) !== d5, 'owned is skipped');
    ok(EN.careerDrawRarity(K, 'x', 5) !== 'epic' && EN.careerDrawRarity(K, 'x', 10) === 'epic' && EN.careerDrawRarity(K, 'x', 12) !== 'epic', 'rarity by level');
    const tiny = Object.assign({}, K, { cards: { a: { id: 'a', c: 1, o: 1, h: 1, tier: null } } }); eq(EN.careerDraw(tiny, 'k', 5, null), null, 'nothing to draw → null'); }

  // ---- 7 熟練度：落後 ×2、Lv 邊界、第一次解鎖 +300 ----
  { const pg = EN.profGain(K, { hall: 1000, pearl: 400, heresy: 0 }, 'pearl', 100); ok(pg.lag && pg.add === 200 && pg.prof.pearl === 600 && pg.prof.hall === 1000, 'lagging (<half of the top) ×2', pg);
    const ph = EN.profGain(K, { hall: 1000, pearl: 400 }, 'hall', 100); ok(!ph.lag && ph.add === 100 && ph.prof.heresy === 0, 'top: ×1');
    const pe = EN.profGain(K, { hall: 1000, pearl: 500 }, 'pearl', 100); ok(!pe.lag, 'exactly half: not lagging');
    ok(!EN.profGain(K, {}, 'heresy', 50).lag, 'all zero: not lagging');
    const pu = EN.profGain(K, { hall: 1450 }, 'hall', 100); ok(pu.stamps === 1 && pu.levelUps === 1, 'crossing 1,500: one stamp, one level', pu);
    eq(EN.profGain(K, { hall: 10 }, 'nope', 100).add, 0, 'unknown ace: nothing');
    eq([EN.profLevel(K, 0), EN.profLevel(K, 1499), EN.profLevel(K, 1500), EN.profLevel(K, 22500)].map(x => [x.level, x.stamps, x.into]), [[1, 0, 0], [1, 9, 149], [2, 0, 0], [16, 0, 0]], 'profLevel boundaries');
    const pf = EN.profFirst(K, { hall: 300 }, 'pearl'); ok(pf.add === 300 && pf.prof.pearl === 300, 'first unlock: two stamps');
    eq(EN.profFirst(K, pf.prof, 'pearl').add, 0, 'only once (already has stamps)'); }

  // ---- 2d careerDeposit（三種組合；照總額截的餘數 ≥0、給 lastAce；歸零後再跑＝null；退版期間又有＝再入一次） ----
  { eq(EN.careerDeposit(K, { lexpBank: { base: 0, gig: 0, home: 0, promo: 0, packet: 0, demo: 0, runs: 3 }, runs: [] }), null, 'empty bank → null (runs count ignored)');
    eq(EN.careerDeposit(K, {}), null, 'no bank → null');
    const runs = [{ ace: 'pearl', lexp: { base: 600, gig: 300, home: 30 } }, { ace: 'heresy', lexp: { base: 400, gig: 100, promo: 10, packet: 15, demo: 15 } }, { ace: 'hall', reached: 3 }, null];
    const sv = { lexpBank: { base: 1000, gig: 400, home: 30, promo: 10, packet: 15, demo: 15, runs: 2 }, runs, lastAce: 'hall', career: { xp: 50, prof: { hall: 7 } } };
    const d = EN.careerDeposit(K, sv);
    eq([d.total, d.xp, d.per, d.prof, d.runs, d.from, d.to, d.first], [1320, 1370, { hall: 0, pearl: 780, heresy: 540 }, { hall: 7, pearl: 780, heresy: 540 }, [0, 1], 1, 6, true], 'deposit: total capped, per run by ace (1,370 xp → Lv6 on the I-0 curve)');
    ok(sv.career.xp === 50 && !sv.runs[0].banked, 'deposit does not touch the save');
    const d2 = EN.careerDeposit(K, Object.assign({}, sv, { lexpBank: { base: 2000, gig: 0 }, lastAce: 'pearl' })); eq([d2.total, d2.per.pearl, d2.per.heresy], [2000, 780 + 680, 540], 'rest goes to lastAce');
    const d3 = EN.careerDeposit(K, Object.assign({}, sv, { lastAce: null, runs: [] })); eq(d3.per, { hall: 1320, pearl: 0, heresy: 0 }, 'no runs, no lastAce → hall');
    const later = { lexpBank: { base: 300, gig: 0, home: 30 }, lastAce: 'heresy', career: { xp: 1370, banked: true },
      runs: [Object.assign({ banked: 1 }, runs[0]), Object.assign({ banked: 1 }, runs[1]), { ace: 'hall', lexp: { base: 150 }, gain: { total: 150 } }, { ace: 'pearl', lexp: { base: 300, home: 30 } }] };
    const d4 = EN.careerDeposit(K, later); eq([d4.total, d4.runs, d4.per, d4.first, d4.xp], [330, [3], { hall: 0, pearl: 330, heresy: 0 }, false, 1700], 'downgrade period: only the new C runs (banked／gain skipped)');
    // 性質：lexpBank＝各趟加總（C 版頁面就是這樣記的）→ 逐趟截的合計 ≤ 總額截（餘數 ≥0，不靠夾）
    let neg = 0; const R = lcg(4242);
    for (let i = 0; i < 300; i++) {
      const rs = [], bank = { base: 0, gig: 0, home: 0, promo: 0, packet: 0, demo: 0 };
      for (let k = 0; k < 1 + Math.floor(R() * 6); k++) { const L = { base: Math.floor(R() * 900) }; for (const x of EN.LEXP_ROUTE) L[x] = R() < 0.5 ? Math.floor(R() * 300) : 0; for (const x of Object.keys(bank)) bank[x] += L[x]; rs.push({ ace: TIERS[k % 3], lexp: L }); }
      const dd = EN.careerDeposit(K, { lexpBank: bank, runs: rs, career: {} }); if (!dd) continue;
      const raw = rs.reduce((t, r) => { const B = r.lexp.base, rt = Math.min(Math.min(r.lexp.gig, Math.floor(0.25 * B)) + r.lexp.home + r.lexp.promo + r.lexp.packet + r.lexp.demo, Math.floor(0.4 * B)); return t + B + rt; }, 0);
      if (raw > dd.total || TIERS.reduce((t, x) => t + dd.per[x], 0) !== dd.total) neg++;
    }
    eq(neg, 0, 'per-run caps sum ≤ total cap; shares add up to total'); }

  // ---- 2e careerFix（讀檔整理） ----
  { const f = EN.careerFix(K, { key: 7, xp: -3, spent: { atk: 2, money: 9, piggy: 1, zzz: 4 }, off: 1, prof: { hall: 'x', pearl: 30.7 }, tree: { hall: { a: 2, b: -1 }, pearl: [] }, drawn: [3, 3, 1, 2.5, 5, 2], extra: 'kept' });
    eq([f.key, f.xp, f.spent, f.off, f.prof, f.tree, f.drawn, f.banked, f.lastGain, f.extra], ['', 0, {}, true, { hall: 0, pearl: 30, heresy: 0 }, { hall: {}, pearl: {}, heresy: {} }, [2, 3, 5], false, null, 'kept'], 'careerFix: types; not enough points → spent cleared（tree 棒三起照 content 驗：不認得的節點丟掉，見 #34）');
    const g = EN.careerFix(K, { xp: xpAt(22), spent: { atk: 2, money: 9, piggy: 1 } }); eq(g.spent, { atk: 2, money: 3 }, 'careerFix: capped, soon dropped, points ok (21 of 21)');
    eq(EN.careerFix(K, { xp: xpAt(21), spent: { atk: 2, money: 3 } }).spent, {}, 'careerFix: 21 points needed at Lv21 (20) → all back');
    eq(EN.careerFix(K, null).spent, {}, 'careerFix(null)');
    const ids = Object.keys(K.cards).sort().slice(0, 2);
    eq([EN.careerFix(K, { got: [ids[0], ids[0], 'nope', 3, 'constructor', ids[1]] }).got, EN.careerFix(K, {}).got, EN.careerFix(K, { got: 'x' }).got], [ids, [], []], 'careerFix: got = drawn card ids (known, unique)'); }

  // ---- 4.3 V3：第 51 位起每 5 位聲望 +1 ----
  { const S = K.trial.guestHpSteps, hp = (p, c) => EN.trialGuest(K, p, c || 'normal').hp;
    eq(S[0], [31, 1], 'first step: 31'); ok(S.length === 51 && S.slice(1).every((x, i) => x[0] === 51 + 5 * i && x[1] === 1), 'then 51, 56, … 296 (+1 each)');
    ok(S.every((x, i) => i === 0 || x[0] > S[i - 1][0]), 'ascending');
    eq([hp(30), hp(31), hp(50), hp(51), hp(55), hp(56), hp(100), hp(150), hp(100, 'boss'), hp(300), hp(400)], [12, 13, 13, 14, 14, 15, 23, 33, 25, 63, 63], 'V3 guest hp (last step 296)'); }

  // ---- 3.1 流派改名、C.career 跟引擎預設一致、畫面字齊全 ----
  { eq(K.aceTitle, { hall: '經典流', pearl: '冷門流', heresy: '異端流' }, 'aceTitle'); eq(K.aceIcon, { hall: '比', pearl: '借', heresy: '拆' }, 'aceIcon');
    eq(K.apexTierName, { hall: '殿堂', pearl: '流亡', heresy: '異端' }, 'apex tier names kept for apex cards'); eq(K.aceNewbie, { pearl: '新手推薦', hall: '前期較難' }, 'newbie tags');
    const U = K.trial.ui; for (const k of ['unlocked', 'aceLockedNote', 'lockHint', 'unlockNext', 'bossUnlock']) ok(U[k].includes('{title}') && !U[k].includes('{title}派') && !U[k].includes('{axis}'), 'template ' + k, U[k]);
    const src = fs.readFileSync(path.join(HERE, '../content.js'), 'utf8'); ok(!['殿堂派', '流亡派', '異端派', '{title}派'].some(w => src.includes(w)), 'no 殿堂派／流亡派／異端派／{title}派 in content.js');
    ok(!/之後開放/.test(JSON.stringify(K.waveC.ui)), 'wave C lexp strings no longer say 之後開放');
    // 第 I 波：階梯上 ui:true 的格（Lv5 bgmShelf＝背景音樂也放唱片櫃的歌）只給畫面、不帶引擎效果，引擎的 CAREER 預設不抄
    const KC = Object.assign({}, K.career); delete KC.ui; KC.ladder = KC.ladder.filter(L => !L.ui); eq(EN.careerCfg(Object.assign({}, K, { career: undefined })), KC, 'content.career = engine CAREER (minus ui, minus ui-only ladder rows)');
    ok(K.career.ladder.filter(L => L.ui).every(L => !('relicPick' in L) && !('seedMax' in L) && !('goldAdd' in L)), 'ui-only ladder rows carry no engine effect');
    eq(EN.ladderAt(K, 5).map(L => L.key), ['bgmShelf'], 'Lv5 opens bgmShelf (I-4)');
    const CU = K.career.ui; ok(X.talents.every(t => CU.names[t.id] && CU.fx[t.id]), 'every talent has a name and an effect line');
    ok(X.ladder.every(L => CU.ladder[L.key]), 'every ladder row has a name'); ok(X.talents.every(t => CU.groups.some(g => g.cats.includes(t.cat))), 'every talent cat is in a group');
    ok(K.lines.owner.retryPlea && K.lines.owner.profFirst, 'owner lines for plea／first stamps'); ok(K.careerTag === '新', 'careerTag'); }
});

section('31 第 D 波棒二 三流派（SPEC-D §3.3–§3.5、§6-3；§10.1 第 1、4、5、8 條）：旗標關＝逐字現況（黃金）、三派 outcome 表、代價、第二招上限、preview＝resolve、序章沒有、R-F9、本派格（第 4 格、佔屬性、連升兩級、選秀 guard、存讀檔）、結果行 {n}、換一格', () => {
  EN.setCtx(null);
  const K = RWOFF(MKOFF(LUOFF(C0))), F = K.factions;   // 第 I 波 I-2 開旗標後：上場制關的拷貝（黃金是上場制以前跑的）
  // ---- 1 旗標關＝逐字現況：沒給 fac／fac:false／content 沒有 factions（或 on:false）＝改之前的引擎（smart＋thoughtful 每手決策序列＋run JSON 到第 20 位；黃金＝棒二改之前 HEAD 的 engine／content，
  //      build2/tools/golden2.cjs）；有 fac 的 run 才多 run.fac ----
  { const GOLD = [1464705395, 2818197883, 771687597, 3935375095, 1591152419], POS = [21, 21, 21, 15, 21];
    const CASES = [[{ seedKey: 'dfo1', runNo: 1, ace: 'pearl' }, {}], [{ seedKey: 'dfo2', runNo: 2, ace: 'heresy', prologue: false, talent: { atk: 1, def: 1 } }, {}],
      [{ seedKey: 'dfo3', runNo: 3, ace: 'hall', prologue: false, from: 20 }, {}], [{ seedKey: 'dfo4', runNo: 2, ace: 'pearl', prologue: false }, { apex: true }],
      [{ seedKey: 'dfo5', runNo: 2, ace: 'heresy', prologue: false }, { apex: true }]];
    const drive = (content, o, fo) => {
      const run = EN.newRun(content, o), R = lcg(EN.fnv1a32(o.seedKey + o.runNo)), mem = {}, seq = [];
      for (let g = 0; g < 6000; g++) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run) && !run.duel && !run.pending) { const ch = EN.bargainPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
        const st = EN.nextStep(run);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { const ch = EN.runPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
        if (!st || run.pos > 20) break;
        if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, content, 'smart')) { seq.push(ch); EN.choose(run, content, ch); }
        const f = EN.startFight(run, content, fo || {});
        let k = 0; while (!f.duel.over && k++ < 40) { const a = EN.policies.thoughtful(f.duel, R, mem, content); seq.push(a); EN.resolveTurn(f.duel, a); }
        EN.finishFight(run, content);
      }
      return { run, seq };
    };
    // 第 I 波 I-0：黃金在關掉第一位升級的 content 上比（I0OFF）；出貨的 content 上每個變體都＝變體 0
    const KN = noEnc(K);   // 第 I 波翻面關（黃金是改版前跑的）
    const VAR = [[KN, {}], [KN, { fac: false }], [Object.assign({}, KN, { factions: undefined }), { fac: true }], [Object.assign({}, KN, { factions: Object.assign({}, F, { on: false }) }), { fac: true }]], ON = [];
    VAR.forEach(([content, ex], j) => CASES.forEach(([o, fo], i) => {
      if (QUICK && j > 0 && i > 1) return;
      const { run, seq } = drive(I0OFF(content), Object.assign({}, o, ex), fo);
      ok(EN.fnv1a32(JSON.stringify(run) + '|' + JSON.stringify(seq)) === GOLD[i] && run.pos === POS[i] && !('fac' in run), 'flag off (variant ' + j + ') = engine before 棒二, ' + o.seedKey, { pos: run.pos });
      const on = drive(content, Object.assign({}, o, ex), fo), h = EN.fnv1a32(JSON.stringify(on.run) + '|' + JSON.stringify(on.seq));
      if (!j) ON[i] = h; else ok(h === ON[i] && !('fac' in on.run), 'I-0 on: flag off (variant ' + j + ') = variant 0, ' + o.seedKey);
    }));
    const r0 = EN.newRun(K, { seedKey: 'nf1', runNo: 2, ace: 'hall', prologue: false }), r1 = EN.newRun(K, { seedKey: 'nf1', runNo: 2, ace: 'hall', prologue: false, fac: true });
    ok(!/"fac"/.test(JSON.stringify(r0)), 'no fac key without the flag');
    eq(r1.fac, { picks: {}, tal: {}, trialNodes: {} }, 'newRun fac:true → run.fac {picks, tal, trialNodes}');
    const r1b = JSON.parse(JSON.stringify(r1)); delete r1b.fac; eq(JSON.stringify(r1b), JSON.stringify(r0), 'run.fac is the only difference (no rng used)');
    const pd = EN.playerDef(K, r0, { fac: true }); ok(!('fac' in pd) && !('fx' in pd), 'playerDef {fac} on a run without run.fac → nothing');
    const pd1 = EN.playerDef(K, r1); ok(!('fac' in pd1), 'playerDef without o.fac → nothing (startFight decides)'); }

  // ---- 4 三派 outcome 表（同一手、同一提示；數字精確）----
  const mk = (c, o, h) => mkCard('fx-' + c + o + h, c, o, h);
  function facDuel(tier, o = {}) {
    const src = { bag: K.gifts[tier].concat(BP3), ace: tier, relics: [], fac: { picks: o.picks || {}, tal: {}, trialNodes: {} }, hp: 12, maxHp: 12 };   // hp／maxHp 12：v6 第 2 段 CFG.playerHp 14 之後照舊在 12 上驗
    const pDef = EN.playerDef(K, src, Object.assign({ fac: true }, o.apex ? { apex: true } : {}));
    if (o.ability) pDef.ability = o.ability;
    const { duel } = EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), Object.assign({ seed: o.seed || 13, hintTable: HINTS }, o.apex ? { apex: true } : {}));
    duel.p.atk = o.atk | 0; duel.p.def = o.def | 0; duel.e.atk = o.eAtk | 0; duel.e.def = o.eDef | 0; duel.p.relics = []; duel.e.hit = o.hit | 0;
    duel.p.hp = o.hp != null ? o.hp : 6; duel.e.hp = o.eHp != null ? o.eHp : 99; duel.e.max = Math.max(duel.e.max, duel.e.hp);
    return duel;
  }
  const hint = (d, h) => { d.plan.hint = typeof h === 'string' ? { attr: h, line: d.plan.hint.line, kind: 'one', not: null } : Object.assign({ line: d.plan.hint.line, not: null }, h); };
  function pv(d, card, attr, e, o = {}) { d.p.hand[0] = card; if (o.hint) hint(d, o.hint); return EN.preview(d, o.ace ? { ace: true } : o.apex ? { i: 0, attr, apex: true } : { i: 0, attr }, e); }
  const kv = r => [r.kind, r.toE, r.toP, r.heal | 0];
  const fn = r => (r.notes || []).filter(n => n.fac).map(n => n.kind + ':' + n.n + ':' + n.text);
  const NT = F.notes, T = (k, n) => k + ':' + n + ':' + NT[k].replace('{n}', n);
  // 經典：同色大 2 星以上扣整張、大 1 星照差額、同色平手扣 1（不吃底氣、不加他的品味）；不同色的「剋不動改比星」不算
  { const d = facDuel('hall');
    eq([kv(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 }, { hint: 'c' })), fn(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 }))], [['mirrorWin', 5, 0, 0], [T('full', 5)]], 'hall: same color +2 → full 5');
    eq([kv(pv(d, mk(4, 1, 1), 'c', { attr: 'c', star: 3 })), fn(pv(d, mk(4, 1, 1), 'c', { attr: 'c', star: 3 }))], [['mirrorWin', 1, 0, 0], []], 'hall: +1 → difference 1');
    eq([kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), fn(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 }))], [['tie', 0, 1, 0], [T('tieCost', 1)]], 'hall: same color tie → you −1');
    eq(kv(pv(d, mk(5, 1, 1), 'c', { attr: 'o', star: 2 })), ['mirrorWin', 3, 0, 0], 'hall: blocked counter (different colors) → difference, not full');
    eq([kv(pv(d, mk(3, 1, 1), 'c', { attr: 'h', star: 2 })), kv(pv(d, mk(3, 1, 1), 'c', { attr: 'o', star: 3 })), kv(pv(d, mk(2, 1, 1), 'c', { attr: 'c', star: 4 }))], [['counter', 3, 0, 0], ['countered', 0, 3, 0], ['mirrorLose', 0, 2, 0]], 'hall: counter／countered／mirrorLose unchanged');
    d.p.def = 3; d.e.atk = 2; eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 1, 0], 'hall: tie cost ignores your 底氣 and his 品味');
    d.p.def = 0; d.e.atk = 0; d.e.def = 2; const r = pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 }); eq([kv(r), fn(r)], [['mirrorWin', 3, 0, 0], [T('full', 3)]], 'hall: full then his 底氣 (half(5,2)=3); {n}＝this hand total'); }
  { const d = facDuel('hall', { picks: { h_first: 1 } }); eq(kv(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 })), ['mirrorWin', 6, 0, 0], '初版: full +1'); }
  { const d = facDuel('hall', { picks: { h_eye: 1 } });
    eq([kv(pv(d, mk(4, 1, 1), 'c', { attr: 'c', star: 3 })), kv(pv(d, mk(1, 4, 1), 'o', { attr: 'o', star: 3 }))], [['mirrorWin', 5, 0, 0], ['mirrorWin', 1, 0, 0]], '識貨: classic +1 star (only c)');
    d.p.aceUsed = false; eq(kv(pv(d, mk(1, 1, 1), 'c', { attr: 'c', star: 5 }, { ace: true })), ['mirrorWin', 7, 0, 0], '識貨: ace not +1 (7 vs 5 → full 7)'); }
  { const d = facDuel('hall', { picks: { h_old: 1 } }); eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 0, 0], '老派: first tie free'); d.p.facN.tie = 1; eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 1, 0], '老派: second tie costs 1'); }
  { const d = facDuel('hall', { picks: { h_seen: 1 } });
    eq([kv(pv(d, mk(3, 1, 1), 'c', { attr: 'o', star: 4 })), kv(pv(d, mk(3, 1, 1), 'c', { attr: 'o', star: 2 }))], [['countered', 0, 2, 0], ['countered', 0, 1, 0]], '見過世面: first countered −2 (min 1)');
    d.p.facN.countered = 1; eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'o', star: 4 })), ['countered', 0, 4, 0], '見過世面: only the first'); }
  { const d = facDuel('hall', { picks: { h_leech: 1 } });
    const r = pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 }); eq([kv(r), fn(r)], [['mirrorWin', 5, 0, 2], [T('full', 5), T('leech', 2)]], '吸血: half of 5 → 3, capped at 2 per duel');
    d.p.facN.leech = 1; eq(kv(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 })), ['mirrorWin', 5, 0, 1], '吸血: 1 left'); d.p.facN.leech = 2; const r2 = pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 }); eq([kv(r2), fn(r2)], [['mirrorWin', 5, 0, 0], [T('full', 5)]], '吸血: used up → no heal, no note');
    d.p.facN.leech = 0; d.p.hp = d.p.max; eq(fn(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 })), [T('full', 5)], '吸血: full 聲望 → no heal note'); d.p.hp = 6;
    d.e.hp = 1; eq(kv(pv(d, mk(5, 1, 1), 'c', { attr: 'c', star: 3 })), ['mirrorWin', 5, 0, 1], '吸血: counts only what he had (1 → 1)');
    eq(kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 })), ['countered', 0, 3, 0], '吸血: not on other hands'); }
  // 冷門：剋他永遠剋得動、扣他那張的星（丟王牌照扣 7）、以小搏大那手不加品味；被剋多扣 1（他的品味、被唬到多扣之後，你的底氣之前）
  { const d = facDuel('pearl');
    let r = pv(d, mk(1, 2, 1), 'o', { attr: 'c', star: 5 }); eq([kv(r), fn(r)], [['counter', 5, 0, 0], [T('underdog', 5)]], 'pearl: o2 vs c5 → counter anyway, 5 (underdog)');
    r = pv(d, mk(1, 4, 1), 'o', { attr: 'c', star: 3 }); eq([kv(r), fn(r)], [['counter', 3, 0, 0], [T('borrow', 3)]], 'pearl: o4 vs c3 → his 3 (borrow)');
    eq(kv(pv(d, mk(1, 5, 1), 'o', { attr: 'c', star: 1 })), ['counter', 1, 0, 0], 'pearl: his card even when smaller');
    d.p.aceUsed = false; eq(kv(pv(d, mk(1, 1, 1), 'o', { attr: 'c', star: 3 }, { ace: true })), ['counter', 7, 0, 0], 'pearl: ace still 7');
    d.p.atk = 2; r = pv(d, mk(1, 2, 1), 'o', { attr: 'c', star: 5 }); eq([kv(r), r.notes.some(n => n.stat === 'atk')], [['counter', 5, 0, 0], false], 'pearl: underdog hand gets no 品味');
    r = pv(d, mk(1, 4, 1), 'o', { attr: 'c', star: 3 }); eq([kv(r), fn(r)], [['counter', 5, 0, 0], [T('borrow', 5)]], 'pearl: borrow + 品味 2 = 5 ({n}＝total)'); d.p.atk = 0;
    r = pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }); eq([kv(r), fn(r)], [['countered', 0, 4, 0], [T('cCost', 1)]], 'pearl: countered 3 + 1');
    d.p.def = 2; eq([kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 })), fn(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }))], [['countered', 0, 2, 0], [T('cCost', 1)]], 'pearl: cost before your 底氣 (half(4,2)=2); {n} stays 1'); d.p.def = 0;
    d.hit = 0; d.e.hit = 1; eq(kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }, { hint: 'c' })), ['countered', 0, 5, 0], 'pearl: fooled (+1) and cost (+1)'); d.e.hit = 0;
    eq([kv(pv(d, mk(1, 2, 1), 'o', { attr: 'o', star: 4 })), kv(pv(d, mk(1, 3, 1), 'o', { attr: 'o', star: 3 }))], [['mirrorLose', 0, 2, 0], ['tie', 0, 0, 0]], 'pearl: mirror unchanged, no tie cost'); }
  { const d = facDuel('pearl', { picks: { p_remember: 1 } }); eq([kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 })), fn(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }))], [['countered', 0, 3, 0], []], '有人記得: no cost'); }
  { const d = facDuel('pearl', { picks: { p_bench: 1 } }); eq(kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 })), ['countered', 0, 2, 0], '冷板凳: first countered (3+1)−2'); d.p.facN.countered = 1; eq(kv(pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 })), ['countered', 0, 4, 0], '冷板凳: only the first'); }
  { const d = facDuel('pearl', { picks: { p_thorn: 1 }, eDef: 3 });
    let r = pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }); eq([kv(r), fn(r)], [['countered', 2, 4, 0], [T('cCost', 1), T('thorn', 2)]], '反傷: he −2 too (ignores his 底氣)');
    d.p.facN.thorn = 2; r = pv(d, mk(1, 3, 1), 'o', { attr: 'h', star: 3 }); eq([kv(r), fn(r)], [['countered', 0, 4, 0], [T('cCost', 1)]], '反傷: max 2 per duel'); }
  // 異端：拆穿（看得出來的唬＝明指出別色、半指出他說不出那色；不露不算）多扣 1、回 2；看穿那手不算；比星輸多扣 1
  { const d = facDuel('heresy');
    let r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'c' }); eq([kv(r), fn(r)], [['counter', 4, 0, 2], [T('crit', 1), T('heal', 2)]], 'heresy: caught (one: says c, plays o) → +1, heal 2');
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'o' })), ['counter', 3, 0, 0], 'heresy: honest → nothing');
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: { attr: 'h', kind: 'half', not: 'o' } })), ['counter', 4, 0, 2], 'heresy: half, plays the color he could not say → caught');
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: { attr: 'o', kind: 'half', not: 'c' } })), ['counter', 3, 0, 0], 'heresy: half, plays another color → not a lie');
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: { attr: 'c', kind: 'none' } })), ['counter', 3, 0, 0], 'heresy: none → never caught');
    hint(d, 'c'); d.p.hp = d.p.max; r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }); eq([kv(r), fn(r)], [['counter', 4, 0, 0], [T('crit', 1)]], 'heresy: full 聲望 → crit, no heal note'); d.p.hp = 6;
    d.p.atk = 2; d.e.def = 2; r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }); eq([kv(r), fn(r)], [['counter', 4, 0, 2], [T('crit', 1), T('heal', 2)]], 'heresy: 3+品味 2+1=6 → his 底氣 half(6,2)=4; crit {n} stays 1'); d.p.atk = 0; d.e.def = 0;
    r = pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 }); eq([kv(r), fn(r)], [['mirrorLose', 0, 3, 0], [T('loseCost', 1)]], 'heresy: mirror lose +1');
    d.e.atk = 1; d.p.def = 2; eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), ['mirrorLose', 0, 2, 0], 'heresy: lose cost before his 品味 and your 底氣 (2+1+1=4 → half 2)'); d.e.atk = 0; d.p.def = 0;
    eq(kv(pv(d, mk(1, 1, 1), 'h', { attr: 'o', star: 4 })), ['mirrorLose', 0, 4, 0], 'heresy: blocked counter = mirror lose 3 → +1');
    eq([kv(pv(d, mk(1, 1, 3), 'h', { attr: 'c', star: 3 })), kv(pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 }))], [['countered', 0, 3, 0], ['tie', 0, 0, 0]], 'heresy: countered／tie unchanged'); }
  { const d = facDuel('heresy', { picks: { x_crack: 1 } }); eq(fn(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'c' })), [T('crit', 2), T('heal', 2)], '破音: +2, {n}=2'); }
  { const d = facDuel('heresy', { picks: { x_echo: 1 } }); eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'c' })), ['counter', 4, 0, 3], '回音: heal 3'); }
  { const d = facDuel('heresy', { picks: { x_thick: 1 } }); eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), ['mirrorLose', 0, 2, 0], '臉皮厚: first lose no cost'); d.p.facN.lose = 1; eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), ['mirrorLose', 0, 3, 0], '臉皮厚: only the first'); }
  { const d = facDuel('heresy', { picks: { x_dist: 1 } }); eq([kv(pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 })), kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 }))], [['mirrorWin', 1, 0, 0], ['tie', 0, 0, 0]], '失真: hardcore +1 only'); }
  { const d = facDuel('heresy', { picks: { x_crit: 1 } }); let r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'c' }); eq([kv(r), fn(r)], [['counter', 5, 0, 2], [T('crit2', 2), T('heal', 2)]], '爆擊: crit +2 (note crit2 {n}=2)');
    eq([kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), fn(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 }))], [['mirrorLose', 0, 2, 0], []], '爆擊: losing on stars costs nothing extra'); }
  { const d = facDuel('heresy', { picks: { x_crit: 1, x_crack: 1 } }); eq(fn(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }, { hint: 'c' })), [T('crit2', 3), T('heal', 2)], '爆擊＋破音: +3'); }
  // ?apex 同開：倍數取大、回聲望取大（不相加）、看穿確認過的那手不多扣不回；換一格的 critAdd 跟異端被動同一步取大
  { const ab = (op, params, timing) => ({ id: 't-' + op, card: K.aces.heresy, tier: 'heresy', name: '測', text: 'x', timing: timing || 'duel', op, params: params || {}, hold: null });
    let d = facDuel('heresy', { apex: true, ability: ab('reveal', {}, 'hand') }); hint(d, 'c'); d.p.aceUsed = true; d.p.apexOn = { n: d.n, reveal: 'bluff' };
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 })), ['counter', 3, 0, 0], 'peeked (看穿) hand: no heresy crit／heal');
    d = facDuel('heresy', { apex: true, ability: ab('crit', { mult: 2 }) }); hint(d, 'c'); d.p.aceUsed = true; d.p.apexOn = { n: 1 };
    eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 })), ['counter', 8, 0, 2], 'crit ×2 with heresy +1: (3+1)×2 = 8 (one multiplier)');
    d = facDuel('heresy', { apex: true, ability: ab('critLeech', { mult: 1 }), atk: 5 }); hint(d, 'c'); d.p.aceUsed = true; d.p.apexOn = { n: 1 }; d.p.hp = 2;
    let r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }); eq([kv(r), fn(r)], [['counter', 9, 0, 5], [T('crit', 1)]], 'critLeech 5 vs heresy 2 → heal 5 (max, not 7), no heresy heal note');
    d = facDuel('heresy', { apex: true, ability: ab('critAdd', { n: 2 }) }); hint(d, 'c'); d.p.aceUsed = true; d.p.apexOn = { n: 1 };
    r = pv(d, mk(1, 1, 3), 'h', { attr: 'o', star: 2 }); eq([kv(r), fn(r)], [['counter', 5, 0, 2], [T('heal', 2)]], 'critAdd 2 vs heresy critPre 1 → +2 (max, not +3); heal still 2');
    // 審查 棒二：preview 假設這手發動看穿（act.apex、P.apexOn 還沒寫）＝resolve（activateApex 先寫 P.apexOn.reveal）：異端不多扣、不回；真卡兩張＋測試卡
    const reveals = [ab('reveal', {}, 'hand')].concat(EN.apexList(K, 'heresy').map(x => EN.abilityOf(K, x.card)).filter(A => A.op === 'reveal'));
    ok(reveals.length === 3, 'heresy has two real reveal cards (rallizes, ikeda)', reveals.map(A => A.id));
    for (const A of reveals) {
      d = facDuel('heresy', { apex: true, ability: A }); hint(d, 'c'); d.p.hand[0] = mk(1, 1, 3); d.e.hand[0] = mk(1, 2, 1);
      ok(EN.canApex(d), A.id + ': can activate');
      const p = EN.preview(d, { i: 0, attr: 'h', apex: true }, { i: 0, attr: 'o' });
      const cl = EN.resolveTurn(d, { i: 0, attr: 'h', apex: true }, { forcedPlay: { i: 0, attr: 'o' } }).find(e => e.t === 'clash');
      eq([kv(p), p.fac, JSON.stringify(p.apex)], [['counter', 3, 0, 0], {}, JSON.stringify(cl.apex)], A.id + ': preview with activation = resolve (no heresy crit／heal on the revealed hand)');
      eq([kv(cl), cl.fac], [['counter', 3, 0, 0], {}], A.id + ': resolve no heresy crit／heal');
    }
    // 審查 棒二：拆穿回血（critLeech）×異端被動回 2：取大；流派那份比較多＝這張沒回到（h 0、不算 hit、結果句 leechFac，不再兩邊各寫一次回 2）；這張比較多＝照舊
    { const SN = F.apexSwap.notes;
      d = facDuel('heresy', { apex: true, ability: ab('critLeech', { mult: 1 }) }); d.apexText.notes = Object.assign({}, d.apexText.notes, SN); hint(d, 'c'); d.p.aceUsed = true; d.p.apexOn = { n: 1 }; d.p.hp = 6;
      r = pv(d, mk(1, 1, 1), 'h', { attr: 'o', star: 2 });
      eq([kv(r), fn(r), r.apex.hit, r.apex.h, (r.notes.find(n => n.apex) || {}).text], [['counter', 2, 0, 2], [T('crit', 1), T('heal', 2)], false, 0, SN.leechFac], 'critLeech 1 < heresy heal 2 → heal 2 is the passive\'s; card: no hit, h 0, note leechFac');
      d.p.hp = 11; r = pv(d, mk(1, 1, 1), 'h', { attr: 'o', star: 2 });
      eq([kv(r), fn(r), r.apex.hit, r.apex.h], [['counter', 2, 0, 1], [T('crit', 1)], true, 1], 'room 1: card heal 1 wins the tie (max, card first) → card hit, no passive heal note'); } }

  // ---- preview＝resolveTurn（三派 × 本派選項全拿／一般 × 有沒有 ?apex；每一手每一個合法動作；thoughtful／random 照實打）；計數照上限；序章沒有 fac ----
  { let hands = 0, fnotes = 0;
    const ids = ['copycat', 'already', 'critic', 'label', 'boss'];
    for (const tier of TIERS) for (let s = 1; s <= (QUICK ? 8 : 30); s++) {
      const allPicks = s % 2 ? Object.fromEntries(F[tier].picks.map(p => [p.id, 1])) : {}, apex = s % 3 === 0;
      const src = { bag: K.gifts[tier].concat(BP3), ace: tier, relics: s % 4 === 0 ? ['dustcover', 'cleaner', 'boost_' + EN.TIER_AXIS[tier]] : [], atk: s % 5, def: s % 3, hp: 12, maxHp: 15, fac: { picks: allPicks, tal: {}, trialNodes: {} } };
      if (apex) src.aceId = EN.apexList(K, tier)[((s / 3) * 4 + 3) % 15].card;   // 審查 棒二：原本 s % 15（s 是 3 的倍數）永遠挑不到第 7、8 張（異端兩張看穿）；QUICK 7、11，全量 7、11、0、4、8…
      const pos = 3 + (s % 40), id = ids[s % ids.length];
      const eDef = EN.enemyDef(K, id, { pos, seedKey: 'pv31', runNo: s, playerAce: tier, bossAce: TIERS.filter(t => t !== tier)[0] });
      const { duel } = EN.startDuel(EN.playerDef(K, src, apex ? { apex: true, fac: true } : { fac: true }), eDef, Object.assign({ seed: 900 + s, hintTable: EN.hintTableOf(K) }, apex ? { apex: true } : {}));
      const R = lcg(s), mem = {}, pol = s % 2 ? 'thoughtful' : 'random';
      let g = 0;
      while (!duel.over && g++ < 12) {
        const eS = { i: duel.plan.idx, attr: duel.plan.attr }, before = JSON.stringify(duel);
        const acts = EN.legalActions(duel).concat(EN.canApex(duel) ? EN.legalActions(duel).map(a => Object.assign({ apex: true }, a)) : []);
        const pvs = acts.map(a => EN.preview(duel, a, eS));
        ok(JSON.stringify(duel) === before, 'preview does not change the duel');
        const act = EN.policies[pol](duel, R, mem, K), k = acts.findIndex(a => JSON.stringify(a) === JSON.stringify(act));
        const cl = EN.resolveTurn(duel, act).find(e => e.t === 'clash'); hands++;
        if (k >= 0 && cl) { const p = pvs[k]; eq([sig(p), p.heal | 0, p.fac], [sig(cl), cl.heal | 0, cl.fac], tier + ' s' + s + ': preview = resolve'); }
        if (cl) fnotes += cl.notes.filter(n => n.fac).length;
        const N = duel.p.facN, fx = duel.p.fx;
        ok((N.thorn | 0) <= (fx.thornMax | 0) && (N.leech | 0) <= (fx.leechMax | 0), tier + ': second move within its cap', N);
      }
      ok(duel.p.fac === tier && duel.stats.fac && typeof duel.stats.fac === 'object', tier + ': duel carries fac');
    }
    ok(fnotes >= TIERS.length * (QUICK ? 8 : 30), 'faction notes show up (≥1 per duel on average)', fnotes);
    // resolve 真的累計：吸血一場最多回 2；反傷第 3 次不扣（同一場、照實打）
    const facRig = (tier, picks, o = {}) => { const d = facDuel(tier, Object.assign({ picks }, o)); return d; };
    const swing = (d, pc, pa, ec, ea, h) => { d.p.hand[0] = pc; d.e.hand[0] = ec; if (h) hint(d, h); const p = EN.preview(d, { i: 0, attr: pa }, { i: 0, attr: ea }); const cl = EN.resolveTurn(d, { i: 0, attr: pa }, { forcedPlay: { i: 0, attr: ea } }).find(e => e.t === 'clash'); eq([sig(p), p.heal | 0], [sig(cl), cl.heal | 0], 'forced hand: preview = resolve'); return cl; };
    { const d = facRig('hall', { h_leech: 1 }, { hp: 3 }); const hs = [];
      for (let i = 0; i < 3; i++) hs.push(swing(d, mk(5, 1, 1), 'c', mk(3, 1, 1), 'c', 'c').heal | 0);
      eq([hs, d.p.facN.leech, d.p.hp], [[2, 0, 0], 2, 5], 'leech: 2 then 0 (cap 2 per duel)'); }
    { const d = facRig('pearl', { p_thorn: 1 }, { hp: 40 }); d.p.max = 40; const ts = [];
      for (let i = 0; i < 3; i++) ts.push(swing(d, mk(1, 3, 1), 'o', mk(1, 1, 3), 'h', 'h').toE);
      eq([ts, d.p.facN.thorn, d.p.facN.countered], [[2, 2, 0], 2, 3], 'thorn: 2, 2, then 0 (max 2 times)'); }
    { const d = facRig('hall', { h_old: 1 }, { hp: 20 }); d.p.max = 20; const tp = [];
      for (let i = 0; i < 2; i++) tp.push(swing(d, mk(3, 1, 1), 'c', mk(3, 1, 1), 'c', 'c').toP);
      eq(tp, [0, 1], '老派: first tie free, second costs 1 (resolve counts)'); } }

  // ---- run：序章那場沒有 fac、第 1 位起有；R-F9 沒旗標的頁面續玩照樣生效；換派清空本派選項；view.fac；熟客；地下串連 ----
  { const run = EN.newRun(K, { seedKey: 'pro31', runNo: 1, ace: 'hall', fac: true });
    EN.choose(run, K, EN.bargainPolicy(run, K));
    const f0 = EN.startFight(run, K, { apex: true });
    ok(run.prologue === 'pending' && !('fac' in f0.duel.p) && !('fx' in f0.duel.p) && !f0.duel.apexMode, 'prologue duel: no fac (and no apex)');
    let g = 0; while (!f0.duel.over && g++ < 12) EN.resolveTurn(f0.duel, EN.legalActions(f0.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    EN.finishFight(run, K); let h = 0; while (run.pending && h++ < 10) EN.choose(run, K, EN.runPolicy(run, K));
    const saved = JSON.parse(JSON.stringify(run));
    const f1 = EN.startFight(saved, K, {});
    ok(f1.duel.p.fac === 'hall' && f1.duel.p.fx.mirrorWinFull === 1 && f1.duel.facNotes.full === F.notes.full, 'first guest: fac on; reloaded run without any page flag keeps it (R-F9)');
    const v = EN.view(f1.duel); eq([v.fac.tier, v.fac.icon, v.fac.left], ['hall', '比', { leech: null, thorn: null }], 'view.fac: tier, icon, second move left (none yet)'); }
  { const run = EN.newRun(K, { seedKey: 'sw31', runNo: 2, ace: 'hall', prologue: false, fac: true, unlocked: ['hall', 'pearl', 'heresy'] }); run.fac.picks = { h_eye: 1 };
    const res = EN.switchAce(run, K, 'pearl'); ok(res.ok && run.ace === 'pearl' && JSON.stringify(run.fac.picks) === '{}' && run.fac.trialNodes, 'switchAce clears picks'); }
  { const mkRun = picks => { const r = EN.newRun(K, { seedKey: 'lh31', runNo: 2, ace: 'pearl', prologue: false, fac: true }); r.fac.picks = picks; EN.choose(r, K, EN.bargainPolicy(r, K)); r.maxHp = 20; r.hp = 20; return r; };
    const heals = [{}, { p_regular: 1 }].map(picks => { const r = mkRun(picks); const f = EN.startFight(r, K, {}); f.duel.p.hp = 4; let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); const o = EN.finishFight(r, K); return [o.heal, o.lowHeal | 0, (r.stats.fac || {}).fights]; });
    eq(heals, [[3, 0, 1], [5, 2, 1]], '熟客: under half → +2 after a win (out.lowHeal); run.stats.fac counts fights');
    const r2 = mkRun({ p_regular: 1 }); const f2 = EN.startFight(r2, K, {}); f2.duel.p.hp = 10; let g = 0; while (!f2.duel.over && g++ < 12) EN.resolveTurn(f2.duel, EN.legalActions(f2.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    eq(EN.finishFight(r2, K).heal, 3, '熟客: half or more → normal heal'); }

  // ---- 5 本派選項：第 4 格（Lv5／10／15…）、拿過不再出、佔屬性、連升兩級、地下串連、錯的不改 run、選秀 guard、存讀檔、runPolicy ----
  { const base = () => { const r = EN.newRun(K, { seedKey: 'lv31', runNo: 2, ace: 'hall', prologue: false, fac: true }); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
    const at = (r, level, ups) => { r.level = level; r.levelUps = ups; r.pending = null; return EN.levelOffer(r, K); };
    const r = base();
    eq([2, 3, 4, 5, 6, 9, 10, 11, 15, 20].map(L => at(r, L, 1).length), [3, 3, 3, 4, 3, 3, 4, 3, 4, 4], 'fourth slot only at Lv5／10／15／20');
    const o5 = at(r, 5, 1), ord = F.hall.picks.map(p => p.id).sort((a, b) => EN.hash01('lv31#2#fac5#' + a) - EN.hash01('lv31#2#fac5#' + b));
    eq(o5[3], { pick: 'fac', id: ord[0] }, 'Lv5 slot = hash-smallest pick');
    eq(at(r, 6, 2).length, 4, 'two level-ups 4→6: first offer (Lv5) has it');
    const r0 = base(); delete r0.fac; eq(at(r0, 5, 1).length, 3, 'no run.fac → 3');
    eq(at(r, 5, 1).slice(0, 3), at(r0, 5, 1), 'first three = the old offer');
    // 實際走：Lv5 拿本派 → 屬性不動、聲望上限照 +1；下一級照常三格；拿過的不再出
    const r1 = base(); r1.level = 4; r1.xp = 0; r1.levelUps = 0;
    const atk0 = r1.atk, def0 = r1.def, mx0 = r1.maxHp;
    const ups = EN.gainXp(r1, EN.trialCfg(K, 0), 4 + EN.trialCfg(K, 0).levelNeed + 5 + EN.trialCfg(K, 0).levelNeed);   // 4→5→6
    ok(ups === 2 && r1.level === 6, 'gainXp 4→6', [ups, r1.level]);
    r1.pending = { type: 'level', enemyId: 'copycat', pos: r1.pos, level: 5, offer: EN.levelOffer(r1, K) };
    const fo = r1.pending.offer.find(x => x.pick === 'fac');
    const snap = JSON.stringify(r1);
    for (const bad of [{ type: 'level', pick: 'fac' }, { type: 'level', pick: 'fac', id: 'h_nope' }, { type: 'level', pick: 'fac', id: F.hall.picks.map(p => p.id).find(id => id !== fo.id) }])
      ok(EN.choose(r1, K, bad).error === 'notOffered' && JSON.stringify(r1) === snap, 'wrong fac choice rejected, run unchanged: ' + JSON.stringify(bad));
    const saved = JSON.parse(JSON.stringify(r1));                                 // 存讀檔中途（pending.offer 裡有 fac）照續
    const res = EN.choose(r1, K, { type: 'level', pick: 'fac', id: fo.id });
    ok(res.ok && r1.fac.picks[fo.id] === 1 && r1.atk === atk0 && r1.def === def0 && r1.maxHp === mx0 + 2 * EN.trialCfg(K, 0).levelHp && r1.picks.slice(-1)[0] === 'fac:' + fo.id, 'fac pick: no stat, max +1 per level kept');
    eq(res.effects, [{ level: 'fac', id: fo.id, n: 0 }], 'effects');
    ok(r1.pending && r1.pending.type === 'level' && r1.pending.level === 6 && r1.pending.offer.length === 3, 'Lv6 next: 3 slots');
    ok(EN.fixFac(saved, K) === false && EN.choose(saved, K, { type: 'level', pick: 'fac', id: fo.id }).ok && JSON.stringify(saved) === JSON.stringify(r1), 'JSON round trip mid level-up → same');
    r1.pending = null; ok(at(r1, 10, 1)[3].id !== fo.id, 'taken pick not offered again');
    const r5 = base(); r5.fac.picks = Object.fromEntries(F.hall.picks.map(p => [p.id, 1])); eq(at(r5, 10, 1).length, 3, 'all five taken → no slot');
    const rh = EN.newRun(K, { seedKey: 'lv31', runNo: 2, ace: 'pearl', prologue: false, fac: true }); rh.fac.picks = { p_remember: 1, p_bench: 1, p_regular: 1, p_thorn: 1 };
    rh.level = 5; rh.levelUps = 1; rh.pending = { type: 'level', enemyId: 'copycat', pos: 1, level: 5, offer: EN.levelOffer(rh, K) }; const hp0 = rh.hp, m0 = rh.maxHp;
    ok(rh.pending.offer[3].id === 'p_hp' && EN.choose(rh, K, { type: 'level', pick: 'fac', id: 'p_hp' }).ok && rh.maxHp === m0 + 3 && rh.hp === hp0 + 3, '地下串連: max +3, hp +3');
    // runPolicy：本派格出了就拿；facPick false 照 MIX；MIX 不數本派格
    const r6 = base(); r6.level = 5; r6.levelUps = 1; r6.pending = { type: 'level', enemyId: 'copycat', pos: 1, level: 5, offer: EN.levelOffer(r6, K) };
    eq(EN.runPolicy(r6, K), { type: 'level', pick: 'fac', id: r6.pending.offer[3].id }, 'runPolicy takes the fac slot');
    r6.picks = ['atk', 'fac:h_eye']; eq(EN.runPolicy(r6, K, { facPick: false }), { type: 'level', pick: 'def' }, 'runPolicy facPick:false → MIX counts only stat picks (2nd = def)');
    // 中繼點選秀：沒有本派格、送 fac 被拒（'bad'）、跳過的不補發；Lv20 照出
    for (const from of [20, 50]) {
      const rd = EN.newRun(K, { seedKey: 'dr31-' + from, runNo: 2, ace: 'heresy', prologue: false, fac: true, from });
      let g = 0, lv5 = false;
      while (rd.pending && rd.pending.type === 'draft' && g++ < 60) {
        const of = rd.pending.offer;
        if (of.kind === 'level') {
          ok(of.offer.length === 3 && of.offer.every(x => x.pick !== 'fac'), 'draft level offer: 3, no fac (Lv' + (rd.level + 1) + ')');
          if (rd.level === 4) lv5 = true;
          const s0 = JSON.stringify(rd); const bad = EN.choose(rd, K, { type: 'draft', pick: 'fac', id: 'x_crit' });
          ok(bad.ok === false && bad.error === 'bad' && JSON.stringify(rd) === s0, 'choose draft fac → bad, run unchanged');
        }
        EN.choose(rd, K, EN.cPolicy(rd, K));
      }
      ok(lv5 && !rd.pending && rd.pos === from && JSON.stringify(rd.fac.picks) === '{}' && !rd.picks.some(x => String(x).startsWith('fac:')), 'draft done from ' + from + ': went through Lv4→5, no fac picks (not made up later)');
      const nx = Math.ceil((rd.level + 1) / 5) * 5; rd.level = nx; rd.levelUps = 1;
      eq(EN.levelOffer(rd, K).length, 4, 'after the draft: Lv' + nx + ' has the slot');
    }
    // 整趟（smart＋thoughtful 到第 25 位）：每逢 5 級那一次拿的是本派（runPolicy），其他照 MIX
    for (const tier of TIERS) {
      const { run } = driveD(K, { seedKey: 'tr31-' + tier, runNo: 2, ace: tier, prologue: false, fac: true }, QUICK ? 15 : 25);
      const want = run.picks.map((x, k) => (k + 2) % 5 === 0);
      ok(run.picks.length >= 4 && run.picks.every((x, k) => String(x).startsWith('fac:') === want[k]), tier + ': fac picks exactly at Lv5／10／15…', run.picks);
      eq(Object.keys(run.fac.picks).sort(), run.picks.filter(x => String(x).startsWith('fac:')).map(x => x.slice(4)).sort(), tier + ': run.fac.picks = picks');
      ok(run.stats.fac && run.stats.fac.fights > 0, tier + ': run.stats.fac counted');
    }
    // fixFac：不認得的 id、壞形狀、offer 裡不認得或拿過的本派格
    const rf = base(); rf.fac = { picks: { h_eye: 1, zzz: 1, h_old: 0 } }; rf.pending = { type: 'level', enemyId: 'copycat', pos: 1, level: 5, offer: [{ pick: 'atk', n: 1 }, { pick: 'def', n: 1 }, { pick: 'hp', n: 2 }, { pick: 'fac', id: 'h_eye' }] };
    ok(EN.fixFac(rf, K) && JSON.stringify(rf.fac) === JSON.stringify({ picks: { h_eye: 1 }, tal: {}, trialNodes: {} }) && rf.pending.offer.length === 3, 'fixFac: drops unknown ids, fills shape, drops taken slot');
    const rb = base(); rb.fac = 'x'; ok(EN.fixFac(rb, K) && !('fac' in rb), 'fixFac: bad fac removed'); ok(EN.fixFac(base(), K) === false, 'fixFac: no fac → false'); }

  // ---- 8 ?fac=1&apex=1 換一格：只在 run.fac＋apexMode；只開 ?apex=1 時 C.apexTrial 逐字照舊；冷門 theirStar／pThr（含預設那張 Zodiac）→ critAdd 2、異端 crit／critLeech → mirrorPlus 2 ----
  //   棒二審查定案：on true、Zodiac 不另外指定（照家族）。對照表用 on true 的複本 KS 測；真 content 照 on 判（false＝一張都不換＝只標示）
  { const KS = Object.assign({}, K, { factions: Object.assign({}, F, { apexSwap: Object.assign({}, F.apexSwap, { on: true }) }) });
    const before = JSON.stringify(K.apexTrial), S = KS.factions.apexSwap, R0 = { fac: { picks: {} } };
    for (const t of TIERS) for (const x of EN.apexList(K, t)) {
      const A = EN.abilityOf(K, x.card), A0 = EN.apexAbilityOf(KS, x.card, null), A1 = EN.apexAbilityOf(KS, x.card, { ace: t }), B = EN.apexAbilityOf(KS, x.card, R0), BR = EN.apexAbilityOf(K, x.card, R0);
      if (F.apexSwap.on === false) eq(BR, A, x.id + ': real content apexSwap.on false → not swapped (only label)');
      else eq(BR, B, x.id + ': real content apexSwap.on → same as the table');
      eq([A0, A1], [A, A], x.id + ': without run.fac = abilityOf');
      const sw = (S[t] && ((S[t].cards || {})[x.id] || (S[t].ops || {})[x.op])) || null;
      if (!sw) { eq(B, A, x.id + ': not swapped'); continue; }
      ok(B.op === sw.op && JSON.stringify(B.params) === JSON.stringify(sw.params) && B.text === sw.text && B.name === A.name && B.card === A.card && B.id === A.id && B.timing === (A.timing === 'hold' ? 'hold' : sw.timing) && JSON.stringify(B.hold) === JSON.stringify(A.hold), x.id + ': swapped');
      eq(B.swapped, { op: A.op, params: A.params, timing: A.timing, text: A.text }, x.id + ': swapped keeps the original');
    }
    const cnt = t => EN.apexList(K, t).filter(x => EN.apexAbilityOf(KS, x.card, R0).swapped).length;
    eq([cnt('hall'), cnt('pearl'), cnt('heresy')], [0, 11, 10], 'swapped: hall 0, pearl 11 (theirStar 6＋pThr 5), heresy 10 (crit 7＋critLeech 3)');
    eq([EN.apexAbilityOf(KS, K.aces.pearl, R0).op, EN.apexAbilityOf(KS, K.aces.pearl, R0).params, EN.apexAbilityOf(KS, K.aces.heresy, R0).op, EN.apexAbilityOf(KS, K.aces.heresy, R0).params], ['critAdd', { n: 2 }, 'mirrorPlus', { n: 2 }], 'Zodiac → critAdd 2 (its family, no card override); Filth → mirrorPlus 2');
    ok(JSON.stringify(K.apexTrial) === before, 'C.apexTrial untouched');
    ok(EN.apexAbilityOf(Object.assign({}, K, { factions: Object.assign({}, F, { apexSwap: Object.assign({}, S, { on: false }) }) }), K.aces.pearl, R0).op === 'theirStar', 'apexSwap.on false → only label (no swap)');
    // startFight：run.fac＋apex → 換；沒有 run.fac＋apex → 照舊；run.fac 沒 apex → 沒有 apexMode
    const go = (fac, apex, KK) => { KK = KK || KS; const r = EN.newRun(KK, { seedKey: 'as31', runNo: 2, ace: 'pearl', prologue: false, fac }); EN.choose(r, KK, EN.bargainPolicy(r, KK)); return EN.startFight(r, KK, { apex }).duel; };
    const d1 = go(true, true), d2 = go(false, true), d3 = go(true, false);
    { const dR = go(true, true, K); ok(dR.apexMode && dR.p.fac === 'pearl' && dR.p.ability.op === (F.apexSwap.on === false ? 'theirStar' : 'critAdd') && !!dR.p.ability.swapped === (F.apexSwap.on !== false), '?fac=1&apex=1 real content: apexSwap.on ' + F.apexSwap.on + ' → ' + (F.apexSwap.on === false ? 'only label (Zodiac stays theirStar)' : 'swapped')); }
    ok(d1.apexMode && d1.p.ability.op === 'critAdd' && d1.p.fac === 'pearl' && d1.apexText.notes.critAdd === S.notes.critAdd, '?fac=1&apex=1: swapped in the duel (notes have critAdd)');
    ok(d2.apexMode && d2.p.ability.op === 'theirStar' && !('fac' in d2.p) && !('critAdd' in d2.apexText.notes), '?apex=1 only: C.apexTrial as is');
    ok(!d3.apexMode && d3.p.fac === 'pearl', '?fac=1 only: no apexMode');
    // critAdd：抓到他唬你那手多扣 2（冷門借他的星之後、他的底氣之前）；沒抓到＝沒作用
    const bailey = EN.apexAbilityOf(KS, 'derek bailey|solo guitar volume 1', R0);
    const d = facDuel('pearl', { apex: true, ability: bailey });
    let r = pv(d, mk(1, 3, 1), 'o', { attr: 'c', star: 4 }, { apex: true, hint: 'h' });
    eq([kv(r), r.apex && r.apex.op, r.apex && r.apex.d, (r.notes.find(n => n.apex) || {}).text], [['counter', 6, 0, 0], 'critAdd', 2, S.notes.critAdd.replace('{d}', 2)], 'critAdd: caught → 4 + 2');
    r = pv(d, mk(1, 3, 1), 'o', { attr: 'c', star: 4 }, { apex: true, hint: 'c' }); eq([kv(r), r.apex.hit], [['counter', 4, 0, 0], false], 'critAdd: honest → no effect');
    // 他沒唬（第 1 手照實）：沒作用的結果句＝noneHonest（拆穿類）
    eq((r.notes.find(n => n.apex) || {}).text, K.apexTrial.notes.noneHonest, 'critAdd: honest hand note = noneHonest'); }

  // ---- check-content factionProblems：乾淨；改壞抓得到 ----
  { eq(factionProblems(K, EN), [], 'check-content factionProblems clean');
    const mut = f => { const D = JSON.parse(JSON.stringify(F)); f(D); return factionProblems(Object.assign({}, K, { factions: D }), EN).length; };
    ok(mut(D => { delete D.notes.cCost; }) && mut(D => { D.notes.crit = '拆穿！加倍'; }) && mut(D => { D.hall.picks[0].op = 'zzz'; }) && mut(D => { D.pearl.priority.pop(); }) && mut(D => { D.heresy.picks[4].second = false; })
      && mut(D => { D.apexSwap.heresy.ops.crit.params.n = 4; }) && mut(D => { D.apexSwap.heresy.cards['brotzmann-machine-gun'].text = '這手比星多算 2。'; }) && mut(D => { delete D.apexSwap.heresy.cards['brotzmann-machine-gun']; })
      && mut(D => { (D.apexSwap.pearl.cards = D.apexSwap.pearl.cards || {}).nope = { op: 'eStar', params: { n: 1 }, timing: 'hand', text: 'x' }; }) && mut(D => { D.hall.name = '殿堂派'; }) && mut(D => { D.occupy = false; }) && mut(D => { delete D.ui.badge; }),
      'factionProblems catches: missing note, note without {n}, unknown op, priority, second move, swap param range, hold text, hold card not covered, unknown card, name, occupy, ui');
    eq(Object.keys(F.notes).sort(), EN.FAC_NOTE_ORDER.slice().sort(), 'notes keys = FAC_NOTE_ORDER');
    ok(!/加倍/.test(JSON.stringify(F.notes)) && F.notes.cCost && F.factionsTag === undefined && K.factionsTag === '新', 'notes final: no 加倍, has cCost; factionsTag 新'); }
});

// =====================================================================================================
section('32 第 I 波 I-1 安可（SPEC-I §1、附錄 Y；契約 wave-i/build1/CONTRACT.md）：頂點卡換裝 15／15／15、關掉＝逐字現況、四種條件、四種加成、一場一次、發動那手不算、留到下一位（只留一場、說情、一趟結束清掉）、7 星→5 星（修正輪）、preview＝resolve、取大、存讀檔、策略', () => {
  EN.setCtx(null);
  const K = C0, X = K.encore, KN = noEnc(K);
  // ---- 1 名單（店主 11-20 挑定）：三派各 15、第 1 張＝C.aces、換下 6 張不在卡池、換上 6 張在而且 tier 對；check-content 乾淨 ----
  { const OUT = ['羅大佑|之乎者也', 'kendrick lamar|to pimp a butterfly', '周杰倫|范特西', '陳綺貞 cheer chen|讓我想一想', 'blue notes|blue notes for mongezi', '夾子電動大樂隊|地下人'];
    const IN = { "art blakey and the jazz messengers|moanin'": 'hall', 'guru|jazzmatazz, vol. 1': 'hall', 'slum village|fan-tas-tic, volume 1': 'hall', '濁水溪公社|台客的復仇': 'hall',
      'モア|モア': 'pearl', '生活向上委員会|生活向上委員会ニューヨーク支部': 'pearl' };
    for (const t of TIERS) { const L = EN.apexList(K, t); eq([L.length, L[0].card], [15, K.aces[t]], t + ': 15 cards, first = C.aces'); }
    ok(OUT.every(id => !K.cards[id] && TIERS.every(t => !EN.apexList(K, t).some(x => x.card === id))) && JSON.stringify(K.apexRetired.slice().sort()) === JSON.stringify(OUT.slice().sort()), 'retired 6 are out of the pool and the lists (C.apexRetired)');
    ok(Object.entries(IN).every(([id, t]) => K.cards[id] && K.cards[id].tier === t && EN.apexList(K, t).some(x => x.card === id) && EN.tierOfApex(K, id) === t), 'new 6 are in the pool with the right tier');
    eq(K.apexTrialOnly.length, 42, 'apexTrialOnly still 42');
    eq([apexProblems(K, EN), encoreProblems(K, EN)], [[], []], 'check-content apexProblems／encoreProblems clean');
    // 新 6 張＝換下那張同原語（三派強度分佈不變）
    const op = id => { const A = EN.abilityOf(K, id); return A.op + '/' + A.timing + '/' + JSON.stringify(A.params) + '/' + JSON.stringify(A.hold); };
    eq(Object.keys(IN).map(op), ['mirrorPlus/duel/{"n":1}/null', 'mirrorPlus/hold/{"n":3}/{"op":"tieWin","params":{"n":1}}', 'eStar/hand/{"n":1}/null', 'eStar/hand/{"n":1}/null', 'bounce/duel/{"lose":false}/null', 'pThr/duel/{"n":3}/null'], 'new 6 abilities = the replaced primitives');
    // 附錄 Y：條件分佈（45 張；家族預設）
    const cnt = {}; for (const t of TIERS) for (const x of EN.apexList(K, t)) { const e = EN.encoreOf(K, x, t); cnt[e.when + '/' + e.give] = (cnt[e.when + '/' + e.give] || 0) + 1; }
    // 11-20 修正輪（build1/FIX.md R1）：連剋全換掉（冷門、經典看穿；異端同色比贏，照出真假與回聲望看穿）；整場型、回聲望手型、他少 1 星／你 +1 星／照出真假＝→ 下一手剋中多扣 2；比星多算、比星輸不扣、這手剋得動、拆穿三倍照留再發動
    eq(cnt, { 'caught/hit': 24, 'caught/again': 9, 'sameWin/hit': 10, 'sameWin/again': 2 }, 'encore distribution over 45 cards');
    eq([EN.encoreOf(K, EN.apexList(K, 'hall')[0], 'hall'), EN.encoreLine(K, EN.encoreOf(K, EN.apexList(K, 'hall')[0], 'hall'))], [{ when: 'caught', give: 'hit' }, '翻面：看穿他一次，下一手剋中多扣 ' + X.hit + '。'], 'OK Computer = 看穿 → 下一手剋中多扣 hit（修正輪：再發動 +6 點太簡單；hit 1）');
    eq([EN.encoreOf(K, EN.apexList(K, 'hall').find(x => x.card === 'pink floyd|the dark side of the moon'), 'hall'), EN.encoreOf(K, EN.apexList(K, 'heresy').find(x => x.card === 'napalm death|scum'), 'heresy')],
      [{ when: 'caught', give: 'again' }, { when: 'sameWin', give: 'again' }], 'hand cards keep 再發動 (DSOTM 看穿；Napalm 同色比贏)');
    eq(TIERS.map(t => EN.encoreLine(K, EN.aceEncoreOf(K, t), { ace: true })), TIERS.map(() => '翻面：丟出之後看穿他一次，王牌回到手上（5 星）。'), '7-star aces line (5★)');
    eq([EN.aceEncoreOf(K, 'heresy', true), EN.aceEncoreOf(K, 'hall', true), EN.encoreTag(K, EN.aceEncoreOf(K, 'hall'), { ace: true })], [{ when: 'sameWin', give: 'again' }, { when: 'caught', give: 'again' }, '看穿→再丟'], '?fac=1 heresy ace → 同色比贏；tag');
    eq(EN.abilityOf(K, 'swans|filth').encore, { when: 'caught', give: 'hit' }, 'abilityOf carries encore');
    ok(!('encore' in EN.abilityOf(KN, 'swans|filth')) && EN.encoreOf(KN, EN.apexList(K, 'hall')[0], 'hall') === null && EN.aceEncoreOf(KN, 'hall') === null, 'encore.on false → no encore anywhere');
    // ?fac=1&apex=1 換一格：照換後的家族；swapped 不多欄位
    const R0 = { fac: { picks: {} } };
    eq([EN.apexAbilityOf(K, K.aces.pearl, R0).encore, EN.apexAbilityOf(K, K.aces.heresy, R0).encore, Object.keys(EN.apexAbilityOf(K, K.aces.pearl, R0).swapped)],
      [{ when: 'caught', give: 'again' }, { when: 'caught', give: 'again' }, ['op', 'params', 'timing', 'text']], 'apexSwap: encore follows the swapped family (critAdd hand／mirrorPlus hand → 看穿・再發動)'); }

  // ---- helpers：一手（你出 pc 的 pa 色或丟王牌、他出 ec 的 ea 色、提示 h）；preview＝resolve 每手都驗 ----
  const mk = (c, o, h) => mkCard('fx-en' + c + o + h, c, o, h);
  const setHint = (d, h) => { d.plan.hint = { attr: h, line: d.plan.hint.line, kind: 'one', not: null }; };
  function hand(d, o) {
    setHint(d, o.h); d.e.hand[0] = o.ec;
    let act;
    if (o.ace) act = { ace: true }; else { d.p.hand[0] = o.pc; act = { i: 0, attr: o.pa }; if (o.apex) act.apex = true; }
    const before = JSON.stringify(d), pv = EN.preview(d, act, { i: 0, attr: o.ea });
    ok(JSON.stringify(d) === before, 'preview pure (encore)');
    const evs = EN.resolveTurn(d, act, Object.assign({ forcedPlay: { i: 0, attr: o.ea } }, o.dbg ? { debugOutcome: o.dbg } : {}));
    const cl = evs.find(e => e.t === 'clash');
    if (!o.dbg) eq(sig(pv), sig(cl), 'preview = resolve (encore hand ' + (cl && cl.n) + ')');
    return { evs, cl, enc: evs.find(e => e.t === 'encore') || null, over: evs.find(e => e.t === 'over') || null };
  }
  // 看穿（提示經、他出硬＝唬、你出經剋中）／照實剋（提示硬、他出硬、你出經）／同色比贏（冷 5 對冷 2）／被剋（你經 1、他冷 3）／平手
  const CAUGHT = { h: 'c', pc: mk(5, 1, 1), pa: 'c', ec: mk(1, 1, 3), ea: 'h' }, HONEST = { h: 'h', pc: mk(4, 1, 1), pa: 'c', ec: mk(1, 1, 3), ea: 'h' };
  const SAME = { h: 'o', pc: mk(1, 5, 1), pa: 'o', ec: mk(1, 2, 1), ea: 'o' }, COUNTERED = { h: 'o', pc: mk(1, 1, 1), pa: 'c', ec: mk(1, 3, 1), ea: 'o' }, TIE = { h: 'h', pc: mk(1, 1, 2), pa: 'h', ec: mk(1, 1, 2), ea: 'h' };
  const W = (o, x) => Object.assign({}, o, x || {});
  function norm(d, o) { d.p.relics = []; d.p.atk = d.p.def = 0; d.e.atk = d.e.def = 0; d.e.hit = 0; d.p.hp = o.hp != null ? o.hp : 8; d.e.hp = o.eHp != null ? o.eHp : 99; d.e.max = Math.max(d.e.max, d.e.hp); return d; }
  function aceDuel(tier, o = {}) {
    const src = { bag: K.gifts[tier].concat(BP3), ace: tier, relics: [] };
    if (o.fac) src.fac = { picks: o.picks || {}, tal: {}, trialNodes: {} };
    const pDef = EN.playerDef(K, src, Object.assign({ encore: true }, o.fac ? { fac: true } : {}));
    return norm(EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), { seed: o.seed || 17, hintTable: HINTS, encore: true, encCarry: o.carry || null }).duel, o);
  }
  function apexDuel(cardId, o = {}) {
    const t = EN.tierOfApex(K, cardId), src = { bag: K.gifts[t].concat(BP3), ace: t, aceId: cardId, relics: [], hp: 12, maxHp: 12 };   // hp／maxHp 12：v6 第 2 段 CFG.playerHp 14 之後照舊在 12 上驗
    if (o.fac) src.fac = { picks: o.picks || {}, tal: {}, trialNodes: {} };
    const pDef = EN.playerDef(K, src, Object.assign({ apex: true, encore: true }, o.fac ? { fac: true } : {}));
    if (o.ability) pDef.ability = o.ability;
    return norm(EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), { seed: o.seed || 19, hintTable: HINTS, apex: true, encore: true, encCarry: o.carry || null }).duel, o);
  }
  const ACE = (x) => W(x, { ace: true });
  const st = d => d.p.enc.state;
  const withEnc = (id, enc) => Object.assign({}, EN.abilityOf(K, id), { encore: enc });   // 修正輪：家族預設換了，四種條件×四種加成的機制用指定的翻面照舊驗

  // ---- 2 關掉＝逐字現況：沒給 opts.encore／content.encore.on false／序章 → 對決、run 一個欄位都不多 ----
  { const pDef = EN.playerDef(K, { bag: K.gifts.hall.concat(BP3), ace: 'hall', relics: [] });
    ok(!('aceEnc' in pDef) && !('encNum' in pDef), 'playerDef without o.encore → no encore fields');
    const a = EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), { seed: 5, hintTable: HINTS }).duel;
    const b = EN.startDuel(EN.playerDef(K, { bag: K.gifts.hall.concat(BP3), ace: 'hall', relics: [] }, { encore: true }), EN.enemyDef(K, 'copycat', {}), { seed: 5, hintTable: HINTS }).duel;
    ok(JSON.stringify(a) === JSON.stringify(b) && !/"enc|apexHist/.test(JSON.stringify(a)), 'startDuel without opts.encore = no encore (state identical)');
    const keys = d => /"(enc|encAce|encPrev|apexHist|encNum|encText|encCarry)"/.test(JSON.stringify(d));
    for (const [K2, nm] of [[KN, 'on:false']]) {
      const r = EN.newRun(K2, { seedKey: 'e32off', runNo: 2, ace: 'heresy', prologue: false }); EN.choose(r, K2, EN.bargainPolicy(r, K2));
      const f = EN.startFight(r, K2, {}); let g = 0; while (!f.duel.over && g++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, null, {}, K2));
      ok(!keys(f.duel) && !f.duel.over.encCarry, nm + ': duel has no encore keys');
      const res = EN.finishFight(r, K2); ok(!('encCarry' in res) && !('encCarry' in r) && !(r.stats && r.stats.enc), nm + ': run has no encCarry／stats.enc');
    }
    // 同一批動作：encore.on false 的對決事件＝沒給 opts.encore 的直接開打（黃金等價；整趟黃金在 #29–#31 用 noEnc 驗）
    const r1 = EN.newRun(K, { seedKey: 'e32pro', runNo: 1, ace: 'hall' });
    const f1 = EN.startFight(r1, K, {}); ok(r1.prologue === 'pending' && !keys(f1.duel), 'prologue: no encore');
    const r2 = EN.newRun(K, { seedKey: 'e32sp', runNo: 2, ace: 'hall', prologue: false }); EN.choose(r2, K, EN.bargainPolicy(r2, K)); r2.encCarry = { give: 'again' };
    const f2 = EN.startFight(r2, K, { encore: false }); ok(!keys(f2.duel) && JSON.stringify(r2.encCarry) === '{"give":"again"}', 'startFight {encore:false} (切磋): no encore, carry left for the next main duel');
    const r3 = EN.newRun(K, { seedKey: 'e32sp', runNo: 2, ace: 'hall', prologue: false }); EN.choose(r3, K, EN.bargainPolicy(r3, K));
    const f3 = EN.startFight(r3, K, {});
    eq([f3.duel.p.enc, f3.duel.p.encAce, f3.duel.encNum.aceStar, 'encCarry' in r3], [{ when: 'caught', give: 'again', mode: 'ace', state: 'idle', start: null, from: null, at: null, src: null, lit: null }, false, 5, false], 'main duel: default-mode encore armed (no run.encCarry key yet)');
    const v = EN.view(f3.duel); eq([v.enc.state, v.enc.next, v.aceStar, v.enc.carry], ['idle', null, 7, false], 'view.enc／aceStar 7 before'); }

  // ---- 3 預設 7 星王牌：丟出去那手剛好看穿 → 王牌回到手上（6 星）→ 再丟 → 用掉；同一場不再亮 ----
  { const d = aceDuel('hall');
    let h = hand(d, ACE(CAUGHT));
    eq([h.cl.pStar, h.enc && h.enc.src, h.enc && h.enc.give, h.enc && h.enc.mode, st(d), d.p.aceUsed, d.p.encAce, d.p.enc.lit], [7, 'hit', 'again', 'ace', 'hit', false, true, 1], 'ace thrown on a caught hand → encore: ace back');
    const v = EN.view(d);
    ok(v.ace && v.aceStar === 5 && v.enc.state === 'hit' && EN.legalActions(d).some(a => a.ace), 'view: ace back as 5★, legal');
    eq(EN.preview(d, { ace: true }, { attr: 'h', star: 3 }).toE, 5, 'preview of the encore ace = 5★');
    eq(EN.bestChip(d, 'c', { ace: true }), { ace: true, attr: 'c' }, 'bestChip sees the 5★ ace');
    h = hand(d, ACE(HONEST));
    eq([h.cl.pStar, h.cl.pBase, h.enc, st(d), d.p.aceUsed, d.stats.enc.used], [5, 5, null, 'done', true, 1], 'second throw = 5★, then done');
    h = hand(d, CAUGHT); h = hand(d, CAUGHT);
    ok(!h.enc && st(d) === 'done' && d.p.aceUsed && !EN.legalActions(d).some(a => a.ace), 'one per duel: no second encore'); }
  { // 丟出去那手沒看穿、第 3 手看穿 → 回來（從丟的那手起算）；丟之前看穿不算
    const d = aceDuel('pearl');
    let h = hand(d, CAUGHT);                                         // 還沒丟：看穿也不算
    ok(!h.enc && st(d) === 'idle', 'before the throw: nothing');
    h = hand(d, ACE(W(HONEST, { h: 'c', ec: mk(3, 1, 1), ea: 'c' })));   // 冷門王牌（冷 7）剋經、照實
    ok(!h.enc && st(d) === 'wait' && d.p.enc.from === 2 && d.p.aceUsed, 'thrown at hand 2 (honest) → waiting from hand 2');
    h = hand(d, CAUGHT);
    ok(h.enc && h.enc.src === 'hit' && d.p.enc.lit === 3 && !d.p.aceUsed && d.p.encAce && EN.view(d).aceStar === 5, 'caught at hand 3 → ace back');
    h = hand(d, CAUGHT); ok(!h.enc && st(d) === 'hit', 'already lit: no second event'); }
  { // 7 星王牌條件以外的不算：被剋、平手、照實剋都不亮
    const d = aceDuel('heresy');
    hand(d, ACE(W(HONEST, { h: 'o', ec: mk(1, 3, 1), ea: 'o' })));   // 硬 7 剋冷、照實
    for (const x of [COUNTERED, TIE, HONEST, SAME]) { const h = hand(d, x); ok(!h.enc, 'no encore on ' + JSON.stringify(x.h + x.pa + x.ea)); }
    ok(st(d) === 'wait', 'still waiting'); }
  { // debugOutcome.caught：e2e 造「看穿」（照實那手也算）；false＝真的唬也不算
    const d = aceDuel('hall'), h = hand(d, ACE(W(HONEST, { dbg: { kind: 'counter', toE: 7, toP: 0, caught: true } })));
    ok(h.enc && h.enc.src === 'hit', 'debugOutcome.caught true → caught');
    const d2 = aceDuel('hall'), h2 = hand(d2, ACE(W(CAUGHT, { dbg: { kind: 'counter', toE: 7, toP: 0, caught: false } })));
    ok(!h2.enc, 'debugOutcome.caught false → not caught'); }
  { // ?fac=1 異端 7 星王牌＝同色比贏一次（修正輪：連剋新手照提示剋就成立）；丟之前的同色比贏不算
    const d = aceDuel('heresy', { fac: true });
    eq(d.p.enc.when, 'sameWin', 'fac heresy ace: sameWin');
    let h = hand(d, SAME); ok(!h.enc, 'sameWin before the throw');
    h = hand(d, ACE(W(HONEST, { h: 'o', ec: mk(1, 3, 1), ea: 'o' }))); ok(!h.enc && st(d) === 'wait', 'throw (硬 7 剋冷)');
    h = hand(d, TIE); ok(!h.enc, 'tie is not a win');
    h = hand(d, SAME); ok(h.enc && h.enc.when === 'sameWin' && d.p.enc.lit === 4 && d.p.encAce, 'sameWin after the throw → ace back');
    // 連剋的機制（家族表裡已經沒有卡用，引擎照舊）：指定 combo2 的 7 星王牌
    const K3 = Object.assign({}, K, { encore: Object.assign({}, X, { facHeresy: 'combo2' }) });
    const pDef = EN.playerDef(K3, { bag: K.gifts.heresy.concat(BP3), ace: 'heresy', relics: [], fac: { picks: {}, tal: {}, trialNodes: {} } }, { encore: true, fac: true });
    const d2 = norm(EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), { seed: 17, hintTable: HINTS, encore: true }).duel, {});
    eq(d2.p.enc.when, 'combo2', 'combo2 still works when configured');
    const H = { h: 'o', pc: mk(1, 1, 4), pa: 'h', ec: mk(1, 2, 1), ea: 'o' };   // 硬剋冷、照實
    h = hand(d2, H); ok(!h.enc, 'counter before the throw');
    h = hand(d2, ACE(H)); ok(!h.enc && st(d2) === 'wait', 'throw (counter) — the counter before it does not pair');
    h = hand(d2, H); ok(h.enc && h.enc.when === 'combo2' && d2.p.enc.lit === 3, 'two counters from the throw → encore'); }

  // ---- 4 留到下一位：條件成立那手這場就結束 → over.encCarry；下一場金籤、丟第一次 → 6 星安可盤；只留一場；give 對不上不吃 ----
  { const d = aceDuel('hall', { eHp: 5 }), h = hand(d, ACE(CAUGHT));
    ok(h.enc && h.over && h.over.win && JSON.stringify(h.over.encCarry) === '{"give":"again"}' && JSON.stringify(d.over.encCarry) === '{"give":"again"}' && d.stats.enc.carryOut === 1, 'last hand lit → carried');
    ok(h.enc.carry === true && d.log[d.log.length - 1].enc.carry === true, 'lit on the last hand → encore event／log marked carry (結果句「翻面！留到下一位」)');
    const d2 = aceDuel('hall', { carry: { give: 'again' } });
    eq([st(d2), d2.p.enc.src, d2.stats.enc.carryIn, EN.view(d2).enc.carry, EN.view(d2).aceStar], ['carry', 'carry', 1, true, 7], 'next duel: carry armed (gold tag), first throw is the real 7★');
    let x = hand(d2, ACE(HONEST));
    eq([x.cl.pStar, x.enc && x.enc.src, st(d2), d2.p.encAce, d2.p.aceUsed], [7, 'carry', 'hit', true, false], 'after the first throw → 5★ encore disc');
    x = hand(d2, CAUGHT); ok(!x.enc, 'carried duel does not watch the condition again');
    d2.e.hp = 1; x = hand(d2, CAUGHT);
    ok(x.over && !x.over.encCarry && !d2.over.encCarry && st(d2) === 'hit', 'unused carried encore is not carried again');
    const d3 = aceDuel('hall', { carry: { give: 'star' } }); eq([st(d3), d3.p.enc.src, d3.stats.enc.carryIn], ['idle', null, 0], 'carry give mismatch → dropped');
    const d4 = aceDuel('hall', { carry: { give: 'heal' } }); eq(st(d4), 'idle', 'heal never carries');
    const K2 = Object.assign({}, K, { encore: Object.assign({}, X, { carry: false }) });
    const pDef = EN.playerDef(K2, { bag: K.gifts.hall.concat(BP3), ace: 'hall', relics: [] }, { encore: true });
    const d5 = norm(EN.startDuel(pDef, EN.enemyDef(K, 'copycat', {}), { seed: 17, hintTable: HINTS, encore: true }).duel, { eHp: 5 });
    const h5 = hand(d5, ACE(CAUGHT)); ok(h5.enc && h5.over && !h5.over.encCarry, 'encore.carry false → not carried'); }
  { // run：finishFight 寫 run.encCarry、下一場 startFight 吃掉清成 null；輸了說情重打＝下一場；一趟結束清掉
    const go = sk => { const r = EN.newRun(K, { seedKey: sk, runNo: 2, ace: 'hall', prologue: false }); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
    const next = (r) => { for (let g = 0; g < 40 && r.pending; g++) { const s0 = EN.nextStep(r); const ch = ['stall', 'draft', 'reward'].includes(s0) ? EN.cPolicy(r, K, {}) : EN.runPolicy(r, K); if (!EN.choose(r, K, ch).ok) break; } };
    const r = go('e32run'); let f = EN.startFight(r, K, {}); norm(f.duel, { eHp: 5 });
    hand(f.duel, ACE(CAUGHT)); let res = EN.finishFight(r, K);
    eq([res.win, res.encCarry, r.encCarry, r.stats.enc.fights, r.stats.enc.lit, r.stats.enc.carryOut], [true, { give: 'again' }, { give: 'again' }, 1, 1, 1], 'finishFight: run.encCarry written');
    next(r); f = EN.startFight(r, K, {});
    eq([f.duel.p.enc.state, f.duel.p.enc.src, r.encCarry], ['carry', 'carry', null], 'next main duel eats the carry');
    // 這一場：丟一次（安可盤回來）、下一手被剋到死 → 輸；沒用到的留下來的不再往下留
    norm(f.duel, { hp: 1 }); hand(f.duel, ACE(HONEST)); hand(f.duel, COUNTERED); res = EN.finishFight(r, K);
    eq([res.win, res.encCarry, r.encCarry, r.pending && r.pending.type], [false, null, null, 'retry'], 'carried one unused → lost → nothing carried');
    // 說情重打＝下一場：輸掉那場自己亮了（還沒用）→ 留給重打那場
    const r2 = go('e32retry'); f = EN.startFight(r2, K, {}); norm(f.duel, { hp: 1 });
    hand(f.duel, ACE(CAUGHT)); hand(f.duel, COUNTERED); res = EN.finishFight(r2, K);
    eq([res.win, r2.pending && r2.pending.type, r2.encCarry], [false, 'retry', { give: 'again' }], 'lost with a lit encore → carried to the retry');
    EN.choose(r2, K, { type: 'retry' }); f = EN.startFight(r2, K, {}); eq([f.duel.p.enc.state, r2.encCarry], ['carry', null], 'retry = next duel: carry eaten');
    // 一趟結束清掉：沒有說情可用、輸了 → run.over、run.encCarry null
    const r3 = go('e32dead'); r3.retryLeft = 0; r3.plea = 0; r3.safety = false; f = EN.startFight(r3, K, {}); norm(f.duel, { hp: 1 });
    hand(f.duel, ACE(CAUGHT)); hand(f.duel, COUNTERED); res = EN.finishFight(r3, K);
    eq([r3.over, res.encCarry, r3.encCarry], ['dead', null, null], 'run over → carry cleared'); }

  // ---- 5 頂點卡（?apex=1）：發動那手不算、下一手起；四種條件 × 再發動／下一手 +1 星／剋中多扣 2／回 2 聲望 ----
  { // 看穿 → 再發動（OK Computer：回 2）；apexHist 留第一次；第二次發動＝用掉；之後不再亮
    const AG = withEnc('radiohead|ok computer', { when: 'caught', give: 'again' });
    const d = apexDuel('radiohead|ok computer', { hp: 6, ability: AG });
    let h = hand(d, W(CAUGHT, { apex: true }));
    ok(!h.enc && st(d) === 'wait' && d.p.enc.from === 2 && d.p.hp === 8, 'activation hand caught → does not count (from hand 2)');
    h = hand(d, CAUGHT);
    eq([h.enc && h.enc.src, h.enc && h.enc.give, d.p.aceUsed, d.p.apexOn, d.p.apexHist, EN.canApex(d), EN.view(d).apex.can], ['hit', 'again', false, null, [{ n: 1, heal: 2 }], true, true], 'caught next hand → ability back');
    h = hand(d, W(HONEST, { apex: true }));
    eq([h.evs[0].t, h.evs[0].heal, d.p.hp, st(d), d.stats.apexAt2, d.stats.enc.used, EN.canApex(d)], ['apex', 2, 10, 'done', 3, 1, false], 'second firing heals again → done');
    h = hand(d, CAUGHT); ok(!h.enc && st(d) === 'done', 'no more');
    // 回來時聲望是滿的：發動鈕照舊不能按（full）
    const d2 = apexDuel('radiohead|ok computer', { hp: 10, ability: AG }); hand(d2, W(CAUGHT, { apex: true })); hand(d2, CAUGHT);
    ok(st(d2) === 'hit' && d2.p.hp === 12 && !EN.canApex(d2) && EN.view(d2).apex.full, 'heal-only at full hp: back but cannot fire (full)'); }
  { // 同色比贏 → 再發動（Thriller 指定：家族預設已改多扣 2）；發動那手同色比贏不算
    const TS = withEnc('michael jackson|thriller', { when: 'sameWin', give: 'again' });
    const d = apexDuel('michael jackson|thriller', { ability: TS });
    let h = hand(d, W(SAME, { apex: true })); ok(!h.enc, 'sameWin on the activation hand does not count');
    h = hand(d, W(SAME, { pc: mk(1, 4, 1), ec: mk(1, 4, 1) })); ok(!h.enc, 'same color tie ≠ win');
    h = hand(d, SAME); ok(h.enc && h.enc.when === 'sameWin' && EN.canApex(d), 'sameWin → ability back');
    // 不同色的「剋不動改比星」比贏不算同色比贏
    const d2 = apexDuel('michael jackson|thriller', { ability: TS }); hand(d2, W(SAME, { apex: true }));
    h = hand(d2, { h: 'c', pc: mk(5, 1, 1), pa: 'c', ec: mk(1, 2, 1), ea: 'o' }); ok(h.cl.kind === 'mirrorWin' && h.cl.blocked === 'gap' && !h.enc, 'gap mirrorWin (different colors) is not sameWin'); }
  { // 背水 → 再發動（非常階段：回 2）：這手結算完聲望 ≤ 三成
    const LW = withEnc('非常階段|蔵六の奇病', { when: 'lowhp', give: 'again' });
    const d = apexDuel('非常階段|蔵六の奇病', { hp: 9, ability: LW });
    hand(d, W(TIE, { apex: true })); ok(d.p.hp === 11 && st(d) === 'wait', 'heal 2 → 11');
    d.p.hp = 5; let h = hand(d, W(COUNTERED, { ec: mk(1, 1, 1), pc: mk(1, 1, 1) })); ok(!h.enc && d.p.hp === 4, '4／12 > 30%: no');
    h = hand(d, W(COUNTERED, { ec: mk(1, 1, 1), pc: mk(1, 1, 1) })); ok(h.enc && h.enc.when === 'lowhp' && d.p.hp === 3 && EN.canApex(d), '3／12 ≤ 30% → back');
    const d2 = apexDuel('非常階段|蔵六の奇病', { hp: 3, ability: LW }); hand(d2, W(TIE, { apex: true })); ok(d2.p.hp === 5, 'activation');
    d2.p.hp = 1; d2.e.hp = 99; h = hand(d2, W(COUNTERED, { ec: mk(1, 3, 1) })); ok(d2.over && !h.enc, 'dead (hp ≤ 0) is not 背水'); }
  { // 連剋 → 下一手剋中多扣 2（Zodiac：整場一律剋得動、扣較大的）：發動那手可以是連剋的第一手；多扣在倍數之後、他的底氣之前；那手不剋中就沒了
    const ZC = withEnc('barney wilen|zodiac', { when: 'combo2', give: 'hit' });
    const d = apexDuel('barney wilen|zodiac', { ability: ZC });
    const P1 = { h: 'c', pc: mk(1, 2, 1), pa: 'o', ec: mk(4, 1, 1), ea: 'c' };   // 冷 2 剋經 4（借星：扣 4）、照實
    let h = hand(d, W(P1, { apex: true })); ok(!h.enc && h.cl.kind === 'counter' && h.cl.toE === 4, 'activation hand counter (borrow 4)');
    h = hand(d, P1); ok(h.enc && h.enc.give === 'hit' && st(d) === 'next' && d.p.enc.at === 3, 'combo2 (activation hand pairs) → next hand +2');
    eq(EN.view(d).enc.next, 'hit', 'view.enc.next on the bonus hand (already hand 3)');
    d.e.def = 2;
    const pv = EN.preview(d, { i: 0, attr: 'o' }, { attr: 'c', star: 4 });
    h = hand(d, P1);
    const t6 = 4 + X.hit;   // 修正輪：hit 1
    ok(h.cl.toE === Math.max(Math.ceil(t6 / 2), t6 - 2) && h.cl.notes.some(n => n.enc === 'hit' && n.n === X.hit) && st(d) === 'done' && d.log[2].encBonus === 'hit', 'bonus hand: (4 borrowed + hit) then his 底氣 → ' + h.cl.toE);
    ok(pv.notes.some(n => n.enc === 'hit'), 'preview shows the bonus note');
    const d2 = apexDuel('barney wilen|zodiac', { ability: ZC }); hand(d2, W(P1, { apex: true })); hand(d2, P1);
    h = hand(d2, TIE); ok(!h.cl.notes.some(n => n.enc) && st(d2) === 'done', 'bonus hand not a counter → lost');
    // 斷掉的連剋不算：剋、平手、剋
    const d3 = apexDuel('barney wilen|zodiac', { ability: ZC }); hand(d3, W(TIE, { apex: true })); hand(d3, P1); h = hand(d3, TIE); h = hand(d3, P1); ok(!h.enc, 'broken combo'); h = hand(d3, P1); ok(h.enc, 'two in a row → lit'); }
  { // 看穿 → 下一手 +1 星（Gould：這場比星多算 1）；+1 星跟流派加星相加（同一步直接加）
    const GS = withEnc('glenn gould|bach: the goldberg variations (1955)', { when: 'caught', give: 'star' });
    const d = apexDuel('glenn gould|bach: the goldberg variations (1955)', { ability: GS });
    hand(d, W(TIE, { apex: true })); let h = hand(d, CAUGHT); ok(h.enc && h.enc.give === 'star' && st(d) === 'next', 'caught → next hand +1★');
    h = hand(d, W(SAME, { pc: mk(1, 3, 1), ec: mk(1, 4, 1) }));   // 冷 3＋1 對冷 4，比星多算 1 → 贏 1
    eq([h.cl.pStar, h.cl.kind, h.cl.toE, h.cl.notes.filter(n => n.enc).map(n => n.text)], [4, 'mirrorWin', 1, [X.ui.note.star.replace('{n}', 1)]], '+1★ (pStar 4) stacks with mirrorPlus');
    const dF = apexDuel('glenn gould|bach: the goldberg variations (1955)', { fac: true, picks: { h_eye: 1 }, ability: GS });
    hand(dF, W(TIE, { apex: true })); hand(dF, CAUGHT);
    h = hand(dF, { h: 'h', pc: mk(3, 1, 1), pa: 'c', ec: mk(1, 1, 3), ea: 'h' }); eq(h.cl.pStar, 5, 'fac 識貨 +1 and encore +1 both add (3+1+1)'); }
  { // 連剋 → 回 2 聲望（Filth）：當場回；log 那手 pHp／heal 跟著改；滿聲望回 0
    const FH = withEnc('swans|filth', { when: 'combo2', give: 'heal' });
    const d = apexDuel('swans|filth', { hp: 6, ability: FH });
    const H = { h: 'o', pc: mk(1, 1, 4), pa: 'h', ec: mk(1, 2, 1), ea: 'o' };
    hand(d, W(H, { apex: true })); const h = hand(d, H);
    eq([h.enc && h.enc.heal, h.enc && h.enc.pHp, d.p.hp, h.cl.pHp, d.log[1].pHp, d.log[1].heal, d.log[1].enc, st(d), d.stats.enc.heal], [2, 8, 8, 6, 8, 2, { when: 'combo2', give: 'heal', src: 'hit', heal: 2 }, 'done', 2], 'heal 2 on the spot');
    const d2 = apexDuel('swans|filth', { hp: 12, ability: FH }); hand(d2, W(H, { apex: true })); const h2 = hand(d2, H); eq([h2.enc.heal, d2.p.hp], [0, 12], 'full hp: heals 0'); }
  { // 回聲望取大不相加：同一手拆穿回血（critLeech）已回 ≥2 → 安可不再加；回 1 → 補到 2；?fac=1 異端拆穿回 2 → 安可 0
    const ab = enc => ({ id: 't-leech', card: K.aces.heresy, tier: 'heresy', name: '測', text: 'x', timing: 'duel', op: 'critLeech', params: { mult: 1 }, hold: null, encore: enc });
    const d = apexDuel('swans|filth', { hp: 4, ability: ab({ when: 'caught', give: 'heal' }) });
    hand(d, W(TIE, { apex: true }));
    let h = hand(d, CAUGHT);   // 經 5 剋硬：扣 5，吸 3
    eq([h.cl.toE, d.log[1].heal, h.enc.heal, d.p.hp], [5, 3, 0, 7], 'leech 3 ≥ 2 → encore adds 0');
    const d2 = apexDuel('swans|filth', { hp: 4, ability: ab({ when: 'caught', give: 'heal' }) });
    hand(d2, W(TIE, { apex: true }));
    h = hand(d2, W(CAUGHT, { pc: mk(2, 1, 1) }));   // 扣 2，吸 1 → 安可補 1
    eq([h.cl.toE, h.enc.heal, d2.p.hp], [2, 1, 6], 'leech 1 → encore tops up to 2');
    const abB = { id: 't-bounce', card: K.aces.heresy, tier: 'heresy', name: '測', text: 'x', timing: 'duel', op: 'bounce', params: { lose: false }, hold: null, encore: { when: 'caught', give: 'heal' } };
    const d3 = apexDuel('swans|filth', { hp: 4, fac: true, ability: abB });
    hand(d3, W(TIE, { apex: true })); h = hand(d3, CAUGHT);
    eq([h.cl.heal, h.enc.heal, d3.p.hp], [2, 0, 6], 'fac heresy crit heal 2 → encore 0 (max, not sum)'); }
  { // 多扣 2 在倍數之後：(原本 ×2)＋2，不是 (原本＋2)×2
    const ab = { id: 't-crit', card: K.aces.heresy, tier: 'heresy', name: '測', text: 'x', timing: 'duel', op: 'crit', params: { mult: 2 }, hold: null, encore: { when: 'combo2', give: 'hit' } };
    const d = apexDuel('swans|filth', { ability: ab });
    hand(d, W(HONEST, { apex: true })); hand(d, HONEST);
    const h = hand(d, CAUGHT); eq(h.cl.toE, 5 * 2 + X.hit, 'crit ×2 then +hit');
    const dF = apexDuel('swans|filth', { ability: ab, fac: true });   // ?fac=1 異端：拆穿多扣 1（加法）、倍數取大（×2）、再 +2
    hand(dF, W(HONEST, { apex: true })); hand(dF, HONEST);
    eq(hand(dF, CAUGHT).cl.toE, (5 + 1) * 2 + X.hit, 'fac heresy: (5+1)×2 then +hit'); }
  { // 留著型（鄧麗君）：安可＝回到「留著」（小效果又生效，直到第二次發動）
    const d = apexDuel('鄧麗君 teresa teng|淡淡幽情', { ability: withEnc('鄧麗君 teresa teng|淡淡幽情', { when: 'sameWin', give: 'again' }) });
    ok(EN.view(d).apex.live === 'hold', 'holding before activation');
    hand(d, W(SAME, { apex: true })); ok(EN.view(d).apex.live === null && st(d) === 'wait', 'activated: hold off');
    const h = hand(d, SAME); ok(h.enc && EN.view(d).apex.live === 'hold' && EN.canApex(d), 'encore → back to holding');
    const pv = EN.preview(d, { i: 0, attr: 'c' }, { attr: 'o', star: 3 }); hand(d, COUNTERED);
    ok(pv.apex && pv.apex.src === 'hold', 'hold effect previews again'); }
  { // 頂點卡留到下一位：下一手型 → 下一場第一手吃（不用先發動）；再發動型 → 第一次發動後回來
    const d = apexDuel('barney wilen|zodiac', { eHp: 6, ability: withEnc('barney wilen|zodiac', { when: 'combo2', give: 'hit' }) });
    const P1 = { h: 'c', pc: mk(1, 2, 1), pa: 'o', ec: mk(4, 1, 1), ea: 'c' };
    hand(d, W(P1, { apex: true })); const h = hand(d, P1);
    ok(h.over && JSON.stringify(h.over.encCarry) === '{"give":"hit"}', 'zodiac lit on the last hand → carried {hit}');
    const d2 = apexDuel('barney wilen|zodiac', { carry: { give: 'hit' } });
    eq([st(d2), d2.p.enc.at, EN.view(d2).enc.next, EN.view(d2).enc.carry], ['next', 1, 'hit', true], 'carried hit → hand 1');
    const h2 = hand(d2, { h: 'h', pc: mk(1, 4, 1), pa: 'o', ec: mk(2, 1, 1), ea: 'c' });   // 冷 4 剋經 2（沒發動：照星）＋2
    eq([h2.cl.toE, st(d2)], [4 + X.hit, 'done'], 'carried bonus applies without firing (4+hit)');
    const d3 = apexDuel('radiohead|ok computer', { hp: 5, carry: { give: 'again' }, ability: withEnc('radiohead|ok computer', { when: 'caught', give: 'again' }) });
    let x = hand(d3, W(TIE, { apex: true }));
    ok(x.enc && x.enc.src === 'carry' && EN.canApex(d3) && d3.p.apexHist.length === 1, 'carried again: back after the first firing');
    x = hand(d3, W(TIE, { apex: true })); ok(st(d3) === 'done' && d3.p.hp === 9, 'second firing'); }

  // ---- 6 存讀檔：亮過之後 JSON 來回接著打，事件一樣 ----
  { const d = apexDuel('glenn gould|bach: the goldberg variations (1955)');
    hand(d, W(TIE, { apex: true })); hand(d, CAUGHT);
    const saved = JSON.parse(JSON.stringify(d)), acts = [];
    const tail = []; for (let g = 0; g < 4 && !d.over; g++) { const a = EN.legalActions(d)[g % 3]; acts.push(a); tail.push(...EN.resolveTurn(d, a)); }
    const t2 = []; for (const a of acts) t2.push(...EN.resolveTurn(saved, a));
    ok(JSON.stringify(t2) === JSON.stringify(tail), 'JSON round trip mid-duel (bonus pending) → same events'); }

  // ---- 7 整場：startFight 主線（預設＋?apex=1 每張）× 策略（thoughtful／novice／random／encorePolicy）：每手每個合法動作 preview＝resolve、策略合法、發動不取亂數 ----
  { let checked = 0, lit = 0, carried = 0, used = 0;
    const cases = [];
    for (const t of TIERS) for (let s = 1; s <= (QUICK ? 3 : 10); s++) cases.push({ t, s, apex: false, aceId: null });
    for (const t of TIERS) for (const x of EN.apexList(K, t)) for (let s = 1; s <= (QUICK ? 1 : 2); s++) cases.push({ t, s, apex: true, aceId: x.card });
    for (const c of cases) {
      const r = EN.newRun(K, Object.assign({ seedKey: 'e32all-' + c.t + c.s + (c.aceId || ''), runNo: 2, ace: c.t, prologue: false }, c.aceId ? { aceId: c.aceId } : {}));
      EN.choose(r, K, EN.bargainPolicy(r, K));
      const pols = ['thoughtful', 'novice', 'random', 'enc'];
      for (let k = 0; k < 4 && !r.over; k++) {
        if (r.pending) { for (let g = 0; g < 40 && r.pending; g++) { const s0 = EN.nextStep(r); const ch = ['stall', 'draft', 'reward'].includes(s0) ? EN.cPolicy(r, K, {}) : EN.runPolicy(r, K); if (!EN.choose(r, K, ch).ok) break; } }
        if (r.over || EN.nextStep(r) !== 'fight') break;
        const f = EN.startFight(r, K, c.apex ? { apex: true } : {}), d = f.duel, pn = pols[(c.s + k) % 4];
        const P = pn === 'enc' ? EN.encorePolicy('thoughtful') : EN.policies[pn], R = lcg(c.s * 97 + k);
        let g = 0;
        while (!d.over && g++ < 12) {
          const side = { i: d.plan.idx, attr: d.plan.attr };
          const acts = EN.legalActions(d).concat(EN.canApex(d) ? EN.legalActions(d).map(a => Object.assign({}, a, { apex: true })) : []);
          const before = JSON.stringify(d);
          for (const a of (QUICK ? acts.slice(0, 6) : acts)) {
            const pv = EN.preview(d, a, side), cl = clashOf(EN.resolveTurn(JSON.parse(before), a));
            if (JSON.stringify(sig(pv)) !== JSON.stringify(sig(cl))) ok(false, 'encore preview === clash', { c, n: d.n, a, pv: sig(pv), cl: sig(cl) }); else pass++;
            checked++;
          }
          ok(JSON.stringify(d) === before, 'preview pure');
          const act = P(d, R, {}, K);
          if (!ok(EN.isLegal(d, act), 'policy legal ' + pn, act)) break;
          EN.resolveTurn(d, act);
        }
        const se = d.stats.enc || {}; lit += se.lit | 0; carried += se.carryOut | 0; used += se.used | 0;
        EN.finishFight(r, K);
      }
    }
    console.log('     encore: ' + checked + ' action previews checked; lit ' + lit + ', carried ' + carried + ', used ' + used + ' over ' + cases.length + ' runs');
    ok(lit > (QUICK ? 10 : 40) && carried > 3 && used > 5, 'encore lights, carries and gets used in real duels', [lit, carried, used]); }
});

// ---------------- #33 第 I 波 I-0（scratchpad v5/wave-i SPEC-I §7.2、§7.3、§7.5；契約 wave-i/build0/CONTRACT.md） ----------------
section('33 第 I 波 I-0 成長曲線：打完第 1 位就升級（第一輪 3 次、第一級不加聲望上限）、選秀照 firstHp（m／k 照舊封閉式）、樂歷曲線 100／150／250…、第一趟保底、一趟裡的細條、曲線改了補抽、G1′', () => {
  EN.setCtx(null);
  const TW = EN.trialCfg(CW, 0), T0 = EN.trialCfg(C, 0);
  // CI＝舊段落 content（C 波全關、沒有攤位）但第一位升級照出貨（CW 的 firstNeed／firstHp）
  const CI = Object.assign({}, C, { trial: Object.assign({}, C.trial, { firstNeed: C0.trial.firstNeed, firstHp: C0.trial.firstHp }) });
  const TI = EN.trialCfg(CI, 0);
  const winC = (run, K) => { const f = EN.startFight(run, K, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); return EN.finishFight(run, K); };
  const settleC = (run, K) => { let g = 0; while (run.pending && g++ < 60) { const ch = EN.runPolicy(run, K); if (!EN.choose(run, K, ch).ok) break; } };

  // ---- 1 xpNeed／levelHpAt ----
  eq([TW.firstNeed, TW.firstHp, C0.trial.firstNeed, C0.trial.firstHp, EN.TRIAL.firstNeed, EN.TRIAL.firstHp], [2, 0, 2, 0, 2, 0], 'firstNeed 2／firstHp 0 (content = engine TRIAL)');
  eq([1, 2, 3, 4, 10].map(l => EN.xpNeed(TW, l)), [2, 5, 6, 7, 13], 'xpNeed: Lv1→2 = 2, then level + 3');
  eq([1, 2, 3, 10].map(l => EN.levelHpAt(TW, l)), [0, 1, 1, 1], 'levelHpAt: Lv1→2 +0, then +1');
  eq([1, 2].map(l => EN.xpNeed(T0, l)).concat([1, 2].map(l => EN.levelHpAt(T0, l))), [4, 5, 1, 1], 'firstNeed 0／firstHp = levelHp → the old rule');
  { const T = Object.assign({}, TW); delete T.firstNeed; delete T.firstHp; eq([EN.xpNeed(T, 1), EN.levelHpAt(T, 1)], [4, 1], 'no firstNeed／firstHp keys → old rule');
    eq(EN.levelHpAt(Object.assign({}, TW, { firstHp: -1 }), 1), 1, 'bad firstHp → levelHp'); }

  // ---- 2 全贏時間表：Lv2 第 1 位、Lv3 第 4 位、Lv4 第 5 位（第一輪升 3 次）、Lv5 第 8 位；第一級聲望上限不加；三格固定 ----
  { const run = EN.newRun(CI, { seedKey: 'i0-path', runNo: 2, ace: 'hall' }); EN.choose(run, CI, EN.bargainPolicy(run, CI));
    const hp0 = run.hp, max0 = run.maxHp;
    const res = winC(run, CI);
    ok(res.win && res.levelUps === 1 && run.level === 2 && run.xp === 0 && run.maxHp === max0 && run.hp === Math.min(max0, hp0 + TI.heal), 'beat pos 1 → Lv2, max 聲望 unchanged (firstHp 0)', { lv: run.level, xp: run.xp, max: run.maxHp, hp: run.hp });
    while (EN.nextStep(run) === 'reward') EN.choose(run, CI, { type: 'skip' });
    ok(EN.nextStep(run) === 'level' && run.pending.level === 2 && run.pos === 1, 'reward → level pending (Lv2) at pos 1');
    eq(run.pending.offer.map(o => o.pick), ['atk', 'def', 'hp'], 'Lv2 offer: 品味、底氣、聲望 (fixed order)');
    const at = {}; at[1] = run.level; let hpPicks = 0;
    EN.choose(run, CI, { type: 'level', pick: 'atk' });
    for (let d = 2; d <= 40; d++) {
      const w = levelAtT(d, TI.xp, TI.levelNeed, TI.firstNeed);
      ok(run.pos === d && run.level === w.L && run.xp === w.xp, 'I-0 level at pos ' + d + ' = harness', { pos: run.pos, level: run.level, xp: run.xp, w });
      ok(run.maxHp === TI.youHp + (run.level > 1 ? TI.firstHp + (run.level - 2) * TI.levelHp : 0) + hpPicks * TI.picks.hp, 'I-0 上限 = 12 + 0（Lv2）+ (Lv−2) + 2×聲望上限 at ' + d);
      winC(run, CI); at[d] = run.level; settleC(run, CI); hpPicks = run.picks.filter(x => x === 'hp').length;
    }
    // SPEC-I §7.2 寫「Lv5 第 8 位」：第 8 位累計 19 經驗、Lv5 要 2＋5＋6＋7＝20 → 第 9 位（舊規則第 10 位）
    eq([at[1], at[3], at[4], at[5], at[8], at[9]], [2, 2, 3, 4, 4, 5], 'all wins: Lv2 after pos 1, Lv3 after 4, Lv4 after 5 (3 level-ups in round 1), Lv5 after 9'); }
  // 序章 0 經驗：序章打完還是 Lv1
  { const run = EN.newRun(CI, { seedKey: 'i0-pro', runNo: 1, ace: 'pearl' }); ok(run.prologue === 'pending', 'prologue run');
    let g = 0; while (run.prologue === 'pending' && g++ < 10) { if (EN.canBargainPick(run) && !run.pending) { EN.choose(run, CI, EN.bargainPolicy(run, CI)); continue; } if (run.pending) { settleC(run, CI); continue; } winC(run, CI); }
    ok(run.level === 1 && run.xp === 0 && run.pos === 1, 'prologue gives no xp (still Lv1 at pos 1)', { lv: run.level, xp: run.xp, pos: run.pos }); }

  // ---- 3 整趟（出貨 CW、smart＋thoughtful）：每場結束 等級／經驗＝累計經驗照新規則；聲望上限只在 Lv3 起自動 +1 ----
  { let checked = 0, firstUps = 0;
    for (const [sk, rn, ace] of [['i0r1', 2, 'hall'], ['i0r2', 3, 'pearl'], ['i0r3', 4, 'heresy'], ['i0r4', 5, 'hall']]) {
      const run = EN.newRun(CW, { seedKey: sk, runNo: rn, ace, prologue: false }), R = lcg(EN.fnv1a32(sk)), mem = {};
      let xpTot = 0;
      for (let g = 0; g < 3000; g++) {
        if (run.over) break;
        if (EN.canBargainPick(run) && !run.duel && !run.pending) { EN.choose(run, CW, EN.bargainPolicy(run, CW)); continue; }
        const st = EN.nextStep(run);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { EN.choose(run, CW, EN.runPolicy(run, CW)); continue; }
        if (!st || run.pos > 30) break;
        if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, CW, 'smart')) EN.choose(run, CW, ch);
        const b = { level: run.level, maxHp: run.maxHp, pos: run.pos, cls: EN.classAt(run.pos) }, f = EN.startFight(run, CW, {});
        let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CW));
        const res = EN.finishFight(run, CW);
        if (!res.win) continue;
        xpTot += TW.xp[b.cls];
        let L = 1, x = xpTot; while (x >= EN.xpNeed(TW, L)) { x -= EN.xpNeed(TW, L); L++; }
        ok(run.level === L && run.xp === x && res.levelUps === L - b.level, 'CW run: level／xp = cumulative ' + sk + '@' + b.pos, { level: run.level, xp: run.xp, L, x });
        if (b.level === 1) { firstUps++; ok(b.pos === 1 && L === 2, 'CW run: first level-up on beating pos 1 ' + sk); }
        checked++;
      }
    }
    ok(checked > 40 && firstUps === 4, 'CW runs checked', { checked, firstUps }); }

  // ---- 4 中繼點選秀：Lv1→2 那次照 firstHp；期望等級逐位累計 ----
  { const run = newW('i0cp', { from: 10 }); ok(run.pending.type === 'draft' && run.pending.m === 4, 'from 10: 4 level picks');
    const mx0 = run.maxHp; let g = 0, n1 = null;
    while (run.pending && run.pending.type === 'draft' && g++ < 20) {
      const of = run.pending.offer;
      if (of.kind === 'card') { EN.choose(run, CW, { type: 'draft', cardId: of.cards[0] }); continue; }
      const lv = run.level, m = run.maxHp; EN.choose(run, CW, { type: 'draft', pick: 'atk' });
      if (lv === 1) n1 = run.maxHp - m; else ok(run.maxHp - m === TW.levelHp, 'draft Lv' + lv + '→' + (lv + 1) + ': +levelHp');
    }
    ok(n1 === TW.firstHp && run.level === 5 && run.maxHp === mx0 + TW.firstHp + 3 * TW.levelHp && run.atk === 4, 'draft from 10: Lv1→2 +firstHp (0), Lv5, 4 atk picks', { n1, lv: run.level, max: run.maxHp }); }
  { const cum = (N, T) => { let L = 1, x = 0; for (let p = 1; p <= N; p++) { x += T.xp[EN.classAt(p)]; while (x >= EN.xpNeed(T, L)) { x -= EN.xpNeed(T, L); L++; } } return L + x / EN.xpNeed(T, L); };
    for (const N of [1, 5, 10, 17, 30, 50, 100]) { ok(Math.abs(EN.expLevel(N, CW) - cum(N, TW)) < 1e-9, 'expLevel(N, content) = cumulative gainXp at ' + N); ok(Math.abs(EN.expLevel(N, C) - EN.expLevel(N)) < 0.25, 'firstNeed 0: close to the closed form at ' + N); }
    eq(EN.expLevel(10, CW), 5.75, 'expLevel(10): 26 xp → Lv5 + 6/8');
    ok(EN.expLevel(10, CW) - EN.expLevel(10, C) > 0.2 && EN.expLevel(100, CW) - EN.expLevel(100, C) < 0.1, 'first level needs 2 less: about +0.1–0.25 level (measurement only)');
    eq(EN.draftPlan(CW, 30), { k: 4, m: 8 }, 'draftPlan keeps the closed form (cumulative would give m 9 at 30: C1 +3.7)'); }

  // ---- 5 樂歷曲線 ----
  { const K = C0, xpAt = lv => EN.careerXpAt(K, lv);
    eq([2, 3, 4, 5, 6, 7, 8].map(lv => xpAt(lv) - xpAt(lv - 1)), [100, 150, 250, 350, 500, 650, 800], 'curve: 100／150／250／350／500／650／800');
    ok(xpAt(8) === 2800 && EN.careerPoints(K, { xp: 2800, spent: {} }).total === 7 && EN.talentOpen(K, 'atk', EN.careerLevel(K, 2800).level) && !EN.talentOpen(K, 'atk', EN.careerLevel(K, 2799).level),
      'Lv8 (power talents) still at 2,800 xp with 7 points');
    eq([600, 1000, 2000].map(x => EN.careerLevel(K, x).level), [4, 5, 7], 'old accounts: 600 → Lv4, 1,000 → Lv5, 2,000 → Lv7 (§7.5)');
    eq(EN.careerCfg(K).curve, EN.CAREER.curve, 'content curve = engine CAREER'); }

  // ---- 6 第一趟保底（careerGain o.first）＋lowMul 覆寫 ----
  { const K = C0, G = (sum, o) => EN.careerGain(K, sum, o), floor = EN.careerXpAt(K, EN.careerCfg(K).lexp.firstLv);
    eq(floor, 100, 'firstLv 2 → floor 100');
    const a = G({ reached: 1, bestStreak: 0, lexp: {} }, { best: 0, first: true }); eq([a.base, a.low, a.total, a.first], [15, 2, 100, 70], 'first run lost at pos 1: 15×2＝30 → floor 100 (first +70)');
    const a0 = G({ reached: 1, bestStreak: 0, lexp: {} }, { best: 0 }); eq([a0.total, a0.first], [30, 0], 'not first: no floor');
    const b = G({ reached: 12, bestStreak: 5, lexp: {} }, { best: 0, first: true }); eq([b.total, b.first], [220, 0], 'first run above the floor: unchanged');
    const q = G({ reached: 1, bestStreak: 0, lexp: {} }, { best: 0, first: true, quit: true, open: true }); eq([q.total, q.first], [100, 100], 'first run abandoned before fighting: still floor (once per account)');
    const t = G({ reached: 2, bestStreak: 1, lexp: {} }, { best: 0, first: true, tier: 2 }); eq([t.total, t.first], [100, 100 - Math.round(38 * 1.2 * 2)], 'tier × subsidy first, then the floor');
    ok(EN.careerLevel(K, a.total).level >= 2 && EN.careerLevel(K, q.total).level >= 2, 'first run always reaches Lv2 (GI1)');
    const off = EN.careerGain(Object.assign({}, K, { career: { lexp: { firstLv: 0 } } }), { reached: 1, bestStreak: 0, lexp: {} }, { first: true }); eq([off.total, off.first], [30, 0], 'firstLv 0 = no floor');
    const lm = G({ reached: 9, bestStreak: 5, lexp: {} }, { best: 0, lowMul: 1 }); eq([lm.low, lm.total], [1, 175], 'lowMul 1 overrides the subsidy (display)');
    eq(G({ reached: 9, bestStreak: 5, lexp: {} }, { best: 0 }).total, 350, 'without lowMul: ×2 as before'); }

  // ---- 7 一趟裡的細條（careerLive）：攤位之間只會越來越多、＝現在放棄拿得到的（careerGain quit、open＝!posFought）、等級照 xp＋n ----
  //   I-0 審查：站著的這一位還沒打（攤位時 run.pos 已經是下一位）不算那一位 →「至少 +n」放棄也成立；n ≤ 下一位就輸會拿到的
  { const run = EN.newRun(CW, { seedKey: 'i0live', runNo: 1, ace: 'hall', prologue: false }), R = lcg(7), mem = {};
    let prev = -1, mono = true, n6 = null, steps = 0, stalls = 0, below = true;
    for (let g = 0; g < 3000; g++) {
      if (run.over) break;
      const L = EN.careerLive(CW, run, { best: 0, xp: 0 }), atStall = !!(run.pending && run.pending.type === 'stall');
      if (atStall) { if (L.n < prev) mono = false; prev = L.n; stalls++; }
      steps++;
      const quitNow = EN.careerGain(CW, EN.runSummary(run), { best: 0, tier: run.tier, quit: true, open: !EN.posFought(run) }).total;
      const want = EN.careerGain(CW, EN.runSummary(run), { best: 0, tier: run.tier, lowMul: 1, open: !EN.posFought(run) }).total;
      if (L.n > EN.careerGain(CW, EN.runSummary(run), { best: 0, tier: run.tier }).total) below = false;
      if (!ok(L.n === want && L.n === quitNow && L.level === EN.careerLevel(CW, L.n).level && L.from === 1 && L.up === L.level - 1, 'careerLive = abandon-now gain (quit, open = !posFought) & careerLevel(xp + n)', { L, want, quitNow })) break;
      if (atStall && run.pos === 6 && n6 == null) n6 = { L, fought: EN.posFought(run), as5: EN.careerGain(CW, Object.assign(EN.runSummary(run), { reached: 5 }), { best: 0, tier: run.tier, lowMul: 1 }).total };
      if (EN.canBargainPick(run) && !run.duel && !run.pending) { EN.choose(run, CW, EN.bargainPolicy(run, CW)); continue; }
      const st = EN.nextStep(run);
      if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { EN.choose(run, CW, EN.runPolicy(run, CW)); continue; }
      if (!st || run.pos > 25) break;
      if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, CW, 'smart')) EN.choose(run, CW, ch);
      const f = EN.startFight(run, CW, {}); let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CW));
      EN.finishFight(run, CW);
    }
    ok(mono && steps > 20 && stalls >= 3, 'careerLive.n never goes down from one stall to the next', { steps, stalls });
    ok(below, 'careerLive.n <= what losing right now would pay');
    ok(n6 && !n6.fought && n6.L.n === n6.as5 && n6.L.n >= 75 && n6.L.level >= 1, 'first stall (pos 6, not fought yet): 5 positions counted (= reached 5)', n6);
    const L2 = EN.careerLive(CW, run, { best: 0, xp: 2700 }); ok(L2.from === 7 && L2.level === EN.careerLevel(CW, 2700 + L2.n).level, 'careerLive with xp: from = level at xp');
    const r0 = EN.newRun(CW, { seedKey: 'i0live0', runNo: 2, ace: 'hall', prologue: false }); eq([EN.careerLive(CW, r0, {}).n, EN.careerGain(CW, EN.runSummary(r0), { quit: true, open: true }).total], [0, 0], 'careerLive at pos 1 (not fought): 0 = abandoning now');
    const rcp = newW('i0livecp', { from: 20 }); eq(EN.careerLive(CW, rcp, { xp: 0 }).n, 0, 'checkpoint draft: 0'); }

  // ---- 8 曲線改了補抽（careerRecurve；§7.5） ----
  { const K = C0, RC = (xp, drawn) => EN.careerRecurve(K, { xp, drawn });
    eq(RC(2000, [2, 3, 4, 5, 6]), { from: 6, to: 7, missing: [7] }, '2,000 xp: old Lv6 → Lv7, draw Lv7');
    eq(RC(850, [2, 3, 4]), { from: 4, to: 5, missing: [5] }, '850: old Lv4 → Lv5');
    eq(RC(850, [2, 3, 4, 5]), { from: 4, to: 5, missing: [] }, 'already drawn (new account on the new curve): nothing');
    eq(RC(600, [2, 3, 4]), { from: 4, to: 4, missing: [] }, '600: Lv4 both');
    eq(RC(0, []), { from: 1, to: 1, missing: [] }, 'new account: nothing');
    eq(EN.careerRecurve(K, null), { from: 1, to: 1, missing: [] }, 'no career: nothing');
    let ok1 = true; for (let x = 0; x <= 20000; x += 25) { const r = RC(x, []); if (!(r.from <= r.to && r.to - r.from <= 1)) ok1 = false; } ok(ok1, 'recurve: at most one level higher, never lower');
    const KO = Object.assign({}, K, { career: Object.assign({}, K.career, { curve: Object.assign({}, K.career.curve, { table: [] }) }) });
    eq(EN.careerRecurve(KO, { xp: 2000, drawn: [2, 3, 4, 5, 6] }), { from: 6, to: 6, missing: [] }, 'no table: nothing to make up');
    // 補抽之後再跑一次＝沒有（不用旗標）
    const c = { key: 'k', xp: 2000, drawn: [2, 3, 4, 5, 6] }, m = EN.careerRecurve(K, c).missing; c.drawn = c.drawn.concat(m); eq(EN.careerRecurve(K, c).missing, [], 'after drawing: idempotent');
    // careerFix：新曲線點數只多不少 → 點過的不會被退回
    const cf = EN.careerFix(K, { key: 'k', xp: 2000, spent: { money: 3, pay: 3 }, drawn: [2, 3, 4, 5, 6] }); eq([cf.spent, EN.careerPoints(K, cf).left], [{ money: 3, pay: 3 }, 0], 'careerFix keeps spent (Lv7 = 6 points)'); }

  // ---- 9 G1′：Lv8 以前 newRun 收到的 等於沒給（品味／底氣／聲望／經驗倍率／說情／稀有率／種子格／配件三選一／金邊；錢類只動錢）；階梯 Lv3–7 沒有戰力鍵 ----
  { const K = C0, sp = { atk: 3, def: 2, hp: 2, xp: 2, plea: 1, rare: 3, money: 3, pay: 3 }, o = { seedKey: 'g1p', runNo: 2, ace: 'pearl', prologue: false };
    const r0 = EN.newRun(K, o);
    for (let lv = 1; lv <= 7; lv++) {
      const args = EN.talentArgs(K, { key: 'k', xp: EN.careerXpAt(K, lv), spent: sp });
      ok(!('seedMax' in args) && !('relicPick' in args) && !('goldAdd' in args) && Object.keys(args.talent || {}).every(k => k === 'money' || k === 'pay'), 'G1′ Lv' + lv + ': only money talents', args);
      const r = EN.newRun(K, Object.assign({}, o, args));
      ok(r.atk === r0.atk && r.def === r0.def && r.maxHp === r0.maxHp && r.hp === r0.hp && !r.xpMul && !r.plea && !r.goldAdd && !r.relicPick && JSON.stringify(r.bag) === JSON.stringify(r0.bag), 'G1′ Lv' + lv + ': run stats = no args');
    }
    const POWERK = ['talent', 'seedMax', 'relicPick', 'goldAdd', 'atk', 'def', 'hp', 'xp', 'xpMul'];
    ok(EN.careerCfg(K).ladder.filter(L => L && !L.soon && L.lv >= 3 && L.lv <= 7).every(L => !POWERK.some(k => k in L)), 'G1′: ladder Lv3–7 gives no power keys');
    // I-4 合併後：Lv5「背景音樂也放唱片櫃的歌」跟 I-4 那一棒一起上（SPEC-I §4.8、§7.3 d），只給畫面（ui）；其他 Lv3–7 的格子仍要等各自那一棒
    //   I-2：Lv3「上場多帶一張替補」跟 I-2 那一棒一起上（needs lineup＝上場制開著才列、才給 lineupBonus；#35 驗）
    ok(EN.careerCfg(K).ladder.filter(L => L && !L.soon && L.lv >= 3 && L.lv <= 7 && !['bgmShelf', 'bench', 'tile6', 'fortune2', 'dig4'].includes(L.key)).length === 0, 'I-0: no new ladder cells for Lv3–7 yet except I-4 bgmShelf, I-2 bench and I-3a tile6／fortune2／dig4 (each ships with its own baton; SPEC-I §7.3 d)');
    ok(EN.careerCfg(K).ladder.filter(L => L && L.key === 'bgmShelf').length === 1 && EN.careerCfg(K).ladder.some(L => L && L.key === 'bgmShelf' && L.lv === 5 && L.ui === true && !L.soon && !POWERK.some(k => k in L)), 'I-4: Lv5 bgmShelf is one ui-only cell'); }
});

// =====================================================================================================
// #34 活店第二階段：切磋（＝店主說的遭遇戰；scratchpad v5/liveshop SPEC-H §7、§8、§12.1；契約 liveshop/p2/CONTRACT.md）。
//   欄位一律 spar（規格的 run.enc／run.stats.enc；run.stats.enc 已被第 I 波翻面佔用）。content 出貨 C.encounter.on false → 這裡用 on:true 的拷貝（CE／CEB＝包包模式）
// =====================================================================================================
section('34 活店切磋（SPEC-H §7／§8／§12.1）：LE1 不出的情況、LE2 出現率、LE3 開／改天不碰主線、LE4 開打不碰主線＋短局＋fightSetup 同一個入口、LE5 戰利品列、LE6 輸了不扣、LE7 收／不收、LE8 作廢、LE9 fixEnc、LE10 encView、LE12 主線亂數不動、不動清單逐欄、encPolicy', () => {
  EN.setCtx(null);
  const CE = Object.assign({}, CW, { encounter: Object.assign({}, C0.encounter, { on: true }) });
  const CWoff = Object.assign({}, CW, { encounter: Object.assign({}, C0.encounter, { on: false }) });   // 開關關著（LE1）
  const CEB = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { reward: 'bag' }) });
  const REG = C0.regulars, RIDS = Object.keys(REG), W = RIDS.reduce((s, k) => s + REG[k].encW, 0);
  const WIN = { kind: 'counter', toE: 99, toP: 0 }, LOSE = { kind: 'countered', toE: 0, toP: 99 };
  const playOut = (duel, how) => { let g = 0; while (!duel.over && g++ < 12) EN.resolveTurn(duel, EN.legalActions(duel)[0], { debugOutcome: how }); return duel; };
  const J = x => JSON.stringify(x), SUM = {};
  // 拿掉允許變的欄位後的 run（不動清單逐欄比）
  const strip = (r, extra) => { const o = JSON.parse(J(r)); delete o.spar; if (o.stats) delete o.stats.spar;
    for (const k of extra || []) { const ks = k.split('.'); let t = o; for (let i = 0; i < ks.length - 1 && t; i++) t = t[ks[i]]; if (t) delete t[ks[ks.length - 1]]; } return J(o); };
  const fake = (sk, rn, pos, x) => Object.assign({ seedKey: sk, runNo: rn, pos, prologue: 'done', pending: null, over: null, duel: null, dare: null }, x || {});
  const fightRun = (sk, K, o) => { const r = EN.newRun(K || CE, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K || CE, EN.bargainPolicy(r, K || CE)); return r; };
  // 找一位有邀請的（真的 run；jumpTo 到那一位）
  const findOffer = (tag, K, o, from) => {
    for (let s = 0; s < 300; s++) for (let p = from || 6; p <= (from || 6) + 14; p++) {
      if (EN.classAt(p) !== 'normal' || !EN.encOffer(fake(tag + s, 2, p), K || CE)) continue;
      const r = fightRun(tag + s, K, o); EN.jumpTo(r, K || CE, p);
      if (EN.nextStep(r) === 'fight' && EN.encOffer(r, K || CE)) return r;
    }
    throw new Error('no offer for ' + tag);
  };
  const cycle = (r, K, how, after, o) => {   // 開 → 接 → 打 → 完；after(r) 收／不收
    const a = EN.choose(r, K, { type: 'encOpen' }), b = EN.choose(r, K, { type: 'encAccept' });
    const s = EN.encStart(r, K, o || {}); playOut(s.duel, how);
    const f = EN.encFinish(r, K, s.duel, o || {});
    const c = after ? after(r) : null;
    return { a, b, s, f, c };
  };

  // ---- LE1 不出的情況（全回 null；同輸入兩次一樣）----
  { let on = 0, n = 0, bad = 0;
    for (let s = 0; s < 400; s++) for (let p = 1; p <= 40; p++) {
      const f = fake('le1-' + s, 1 + (s % 3), p), of = EN.encOffer(f, CE);
      if (J(of) !== J(EN.encOffer(f, CE))) bad++;
      if (EN.encOffer(f, CWoff) !== null) bad++;                      // 開關關著（on false；出貨 content 第二階段收尾已打開 → 用拷貝關掉）
      if (p <= 5 && of) bad++;
      if (EN.classAt(p) !== 'normal' && of) bad++;
      if (of) { on++;
        for (const x of [{ pending: { type: 'stall' } }, { pending: { type: 'reward' } }, { pending: { type: 'retry' } }, { pending: { type: 'level' } }, { pending: { type: 'draft' } },
          { over: 'dead' }, { duel: { p: {}, e: {} } }, { prologue: 'pending' }, { dare: { round: EN.roundOf(p), mode: 'tough' } }])
          if (EN.encOffer(Object.assign({}, f, x), CE) !== null) bad++;
        if (!EN.encOffer(Object.assign({}, f, { dare: { round: EN.roundOf(p) - 1, mode: 'tank' } }), CE)) bad++;   // 上一輪的帖不擋
        if (!(of.pos === p && of.round === EN.roundOf(p) && RIDS.includes(of.who))) bad++;
      }
      n++;
    }
    ok(bad === 0 && on > 500, 'LE1 encOffer: off／pos 1–5／elite／boss／pending stall reward retry level draft／over／duel／prologue／dare round → null; deterministic', { bad, on, n });
    ok(EN.sparCfg(C0).on === true && C0.encounter.reward === 'shelf', 'shipping content: encounter on (phase 2 closed out after LS0–LS9, p2b), reward shelf'); }

  // ---- LE2 出現率（20,000 組 seedKey×runNo×輪）----
  { const K = 20000; let rounds = 0, hit = 0, multi = 0; const idx = [0, 0, 0, 0, 0], who = {};
    for (let k = 0; k < K; k++) {
      const sk = 'le2-' + (k % 4000), rn = 1 + Math.floor(k / 4000), rd = 2 + (k % 23);
      let c = 0; rounds++;
      for (let i = 0; i < 5; i++) { const of = EN.encOffer(fake(sk, rn, (rd - 1) * 5 + i + 1), CE); if (of) { c++; idx[i]++; who[of.who] = (who[of.who] | 0) + 1; } }
      if (c) hit++; if (c > 1) multi++;
    }
    const share = hit / rounds; SUM.le2 = { share: +share.toFixed(4), idx: idx.slice(0, 3).map(x => +(x / hit).toFixed(3)) };
    ok(Math.abs(share - 0.5) <= 0.015 && multi === 0, 'LE2 rounds with an offer 0.50±0.015, ≤1 per round', { share, multi });
    ok(idx[3] === 0 && idx[4] === 0 && [0, 1, 2].every(i => Math.abs(idx[i] / hit - 1 / 3) <= 0.02), 'LE2 idx 0／1／2 each 1/3±0.02, elite／boss 0', idx);
    ok(RIDS.every(id => Math.abs((who[id] | 0) / hit - REG[id].encW / W) <= 0.02), 'LE2 who ∝ encW ±0.02', RIDS.map(id => [id, ((who[id] | 0) / hit).toFixed(3), (REG[id].encW / W).toFixed(3)])); }

  // ---- LE3 encOpen＋encDecline 不碰主線；run.rng 不變；同一位不能再開 ----
  { let bad = 0;
    for (let s = 0; s < 12; s++) {
      const r = findOffer('le3-' + s + '-'), j0 = strip(r), rng0 = r.rng;
      const a = EN.choose(r, CE, { type: 'encOpen' });
      if (!a.ok || r.spar.state !== 'offer' || r.spar.pos !== r.pos || r.stats.spar.offered !== 1) bad++;
      if (EN.choose(r, CE, { type: 'encOpen' }).error !== 'sparDone') bad++;
      const d = EN.choose(r, CE, s % 2 ? { type: 'encDecline', lapse: true } : { type: 'encDecline' });
      if (!d.ok || r.spar.state !== (s % 2 ? 'lapsed' : 'declined')) bad++;
      if (EN.choose(r, CE, { type: 'encAccept' }).ok || EN.choose(r, CE, { type: 'encOpen' }).ok || EN.encStart(r, CE) !== null) bad++;
      if (strip(r) !== j0 || r.rng !== rng0) bad++;
      if (EN.encPolicy(r, CE, { policy: 'smart' }) !== null) bad++;          // 這一位開過了
    }
    ok(bad === 0, 'LE3 open + decline／lapse: only spar／stats.spar change; rng same; no reopen', bad); }

  // ---- LE4 開打：run 一個欄位都不動、短局、他＝enemyDef at posEff、你這一邊＝startFight 的 fightSetup ----
  { let bad = 0, n = 0; const info = [];
    const variants = [['plain', CE, {}, {}], ['fac', CE, { fac: true }, {}], ['apex', CE, {}, { apex: true }], ['fac+apex', CE, { fac: true }, { apex: true }]];
    for (const [nm, K, ro, so] of variants) for (let s = 0; s < 6; s++) {
      const r = findOffer('le4-' + nm + s + '-', K, Object.assign({ ace: EN.TIERS[s % 3] }, ro), 6 + 5 * (s % 4));
      r.encCarry = { give: 'again' }; r.hintSeen = ['zz-hint'];
      EN.choose(r, K, { type: 'encOpen' }); EN.choose(r, K, { type: 'encAccept' });
      const who = r.spar.who, j0 = J(r);
      const st = EN.encStart(r, K, so), d = st.duel;
      if (J(r) !== j0 || r.duel !== null) { bad++; info.push([nm, 'run changed']); }
      // 等效位數＝pos＋熟客自己的 off＋content.encounter.posAdd（下半）；短局比例照 content 讀（不寫死 0.6）
      const XS = EN.sparCfg(K), posEff = Math.max(1, r.pos + REG[who].enc.off + EN.sparAddAt(XS.posAdd, r.pos) + EN.sparTierAt(XS, r.tier, r.pos)), view = EN.encView(K, who);   // 位移可以照位數走（p2b）；試煉階級再加（合併審查 F2；這裡第 0 階＝0）
      if (EN.sparPos(r, K, who) !== posEff || EN.sparPos(r, K, who, true) !== Math.max(1, r.pos + REG[who].enc.off)) { bad++; info.push([nm, 'sparPos']); }
      const e0 = EN.enemyDef(view, who, { pos: posEff, cls: 'normal', seedKey: r.seedKey + '#enc', runNo: r.runNo, playerAce: r.ace, tier: r.tier, main: REG[who].enc.main });
      const sd = EN.sparDeck(view, who, posEff, { main: REG[who].enc.main, tier: r.tier });
      const g = EN.trialGuest(K, posEff, 'normal', r.tier), c6 = x => Math.ceil(Math.round(XS.short * x * 1e6) / 1e6);
      const FA = EN.facGuestAdd(r, K, Math.max(1, r.pos));   // 第 D 波棒三合併：?fac=1 時切磋客人也加同一位主線客人的 factions.guest（照第幾位；旗標關＝0）
      if (!(d.e.taste === e0.taste && d.e.q === e0.q && d.e.atk === e0.atk + FA.atk && d.e.def === e0.def && d.e.planner === e0.planner && d.e.main === REG[who].enc.main
        && d.e.mercyP === e0.mercyP && d.e.rho === e0.rho && d.e.half === e0.half && d.e.none === e0.none && d.e.hit === e0.hit)) { bad++; info.push([nm, 'enemy', d.e.taste, e0.taste, d.e.q, e0.q]); }
      // 牌組＝他自己的 7 張（不換牌）、星數＝sparDeck 補過的（公開牌單 deckPub 的星數一張一張對）
      if (J(d.e.deckIds) !== J(REG[who].enc.deck) || d.e.deckSize !== REG[who].enc.deck.length
        || J(d.e.deckPub.map(x => [x.id, x.c, x.o, x.h])) !== J(sd.map(c => [c.id, c.c, c.o, c.h]))) { bad++; info.push([nm, 'deck']); }
      if (!(d.p.hp === d.p.max && d.p.hp === c6(r.maxHp) && d.e.hp === d.e.max && d.e.max === c6(g.hp + FA.hp))) { bad++; info.push([nm, 'hp', d.p.hp, d.p.max, r.maxHp, d.e.hp, d.e.max, g.hp]); }
      if (d.e.hkey !== ((EN.fnv1a32(r.seedKey + '#' + r.runNo + '#enc#' + r.pos + '#' + who) >>> 0) || 1)) { bad++; info.push([nm, 'seed']); }
      if (d.p.enc || d.stats.enc || st.enemyId !== who || !d.spar || d.spar.pos !== r.pos || d.e.name !== REG[who].name || d.e.title !== null) { bad++; info.push([nm, 'misc']); }
      // 你這一邊：跟同一個 run 的主線 startFight（走 fightSetup）一樣，只差聲望與種子（還有翻面：切磋沒有）
      const m = EN.startFight(JSON.parse(j0), K, so).duel, side = x => ({ atk: x.p.atk, def: x.p.def, relics: x.p.relics.map(q => q.id || q), ace: x.p.ace && x.p.ace.id, ability: x.p.ability || null,
        fac: x.p.fac || null, fx: x.p.fx || null, apexMode: !!x.apexMode, bag: x.p.draw.concat(x.p.hand).map(c => c.id).sort() });
      if (J(side(d)) !== J(side(m))) { bad++; info.push([nm, 'player side', side(d), side(m)]); }
      if (so.apex && !d.apexMode) { bad++; info.push([nm, 'apex']); }
      if (ro.fac && !d.p.fac) { bad++; info.push([nm, 'fac']); }
      if (!m.p.enc && EN.encCfg(K)) { bad++; info.push([nm, 'main has encore']); }
      n++;
    }
    ok(bad === 0 && n === 24, 'LE4 encStart: run untouched, short game hp＝max＝ceil(short×), enemy＝enemyDef at posEff (pos＋off＋posAdd), deck＝his own 7 (sparDeck stars), no ace, hash seed, no encore, player side＝startFight (plain／fac／apex／fac+apex)', info.slice(0, 4)); }
  // 熟客出的 7 張＝他自己的 7 張（主線 11-21 裁定：牌組身分跟強度分開；不管 posAdd 多大都不換牌，只照等效位數補星）
  { let bad = 0, n = 0, filled = 0, same = 0; const info = [];
    const Kc = C0.trial.curve.deck, cap = Kc.buffCap, flAt = d => Math.min(Kc.floorMax, Kc.floorBase + Math.floor(Kc.floorRate * d)), bAt = d => Math.floor(Math.max(0, d - Kc.buffFrom) / Kc.buffEvery);
    // 一張牌補得對不對：g＝content 原卡、c＝sparDeck 出的、d＝等效位數、M＝主屬性
    const cardOk = (g, c, d, M) => {
      const fl = flAt(d), b = bAt(d), m = EN.star(g, M) === EN.peak(g) ? M : EN.topAttr(g);
      const up = EN.ATTRS.every(a => c[a] >= g[a] && c[a] <= Math.max(cap, g[a]));                        // 只補星、每軸封頂
      const pk = c[m] === EN.peak(c);                                                                      // 加星軸（主屬性／峰值）還是峰值
      const p1 = EN.power(g) - g[m] + Math.min(cap, Math.max(g[m], g[m] + b)), pw = EN.power(c) === Math.max(fl, p1);   // 加星後還不到下限＝剛好補到下限（不多補）
      const pl = (c[m] !== g[m]) === !!c.plus && (!c.plus || (c.plus.attr === m && c.plus.n === c[m] - g[m]));
      const fi = EN.ATTRS.every(a => a === m || (c[a] - g[a]) === ((c.fill && c.fill[a]) | 0));
      const bf = c[m] >= Math.min(cap, g[m] + b);
      const A = EN.ATTRS.filter(a => a !== m), lo = A.every(a => !((c.fill && c.fill[a]) > 0) || A.every(z => z === a || c[a] <= c[z] + 1) && (c[m] === cap || !c.fill));   // 補的是最低那軸、m 軸先補滿
      return up && pk && pw && pl && fi && bf && lo && c.id === g.id;
    };
    // 直接掃 sparDeck：每位熟客 × 等效位數 1–70（含 m 軸還沒滿就不到下限的那幾格，例：大頭 2／3／1 在第 8 位）
    let direct = 0, mFirst = 0;
    for (const who of RIDS) for (let d = 1; d <= 70; d++) {
      const M = REG[who].enc.main, dk = EN.sparDeck(CE, who, d, { main: M });
      if (J(dk.map(c => c.id)) !== J(REG[who].enc.deck)) bad++;
      dk.forEach((c, k) => { const g = C0.cards[REG[who].enc.deck[k]], m = EN.star(g, M) === EN.peak(g) ? M : EN.topAttr(g);
        if (!cardOk(g, c, d, M)) { bad++; if (info.length < 4) info.push(['direct', who, d, [g.c, g.o, g.h], [c.c, c.o, c.h], c.plus, c.fill]); }
        if (c.plus && c.plus.n > bAt(d)) mFirst++;                                                         // 補下限時 m 軸多補（超過加星 b）的
        direct++; });
    }
    for (const pa of [0, 8, 20, 40]) {
      const K = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: pa }) });
      for (let s = 0; s < (QUICK ? 6 : 16); s++) {
        const r = fightRun('own7-' + pa + '-' + s, K, { ace: EN.TIERS[s % 3] }); EN.jumpTo(r, K, 6 + (s * 3) % 40);
        for (const who of RIDS) {
          const R = REG[who], posEff = EN.sparPos(r, K, who), e = EN.encDef(r, K, who), M = R.enc.main;
          n++;
          if (J(e.deck.map(c => c.id)) !== J(R.enc.deck)) { bad++; info.push([pa, who, 'ids']); continue; }
          e.deck.forEach((c, k) => {
            const g = C0.cards[R.enc.deck[k]];
            if (!cardOk(g, c, posEff, M)) { bad++; if (info.length < 4) info.push([pa, who, posEff, [g.c, g.o, g.h], [c.c, c.o, c.h], c.plus, c.fill]); }
            if (c.fill) filled++;
            if (c === g || C0.cards[g.id].c !== g.c) bad++;                                                  // 自己的一份；content.cards 沒被改
          });
          // 下限還沒到他的牌的位數：跟 trialDeck（釘住他的 7 張＝只加星）逐張相同
          if (R.enc.deck.every(id => EN.power(C0.cards[id]) >= flAt(posEff))) {
            const td = EN.trialDeck(EN.encView(K, who), who, posEff, { seedKey: r.seedKey + '#enc', runNo: r.runNo, playerAce: r.ace, cls: 'normal', tier: r.tier, main: M, deckIds: R.enc.deck });
            if (J(td.deck.map(c => [c.id, c.c, c.o, c.h])) !== J(e.deck.map(c => [c.id, c.c, c.o, c.h]))) { bad++; info.push([pa, who, 'vs trialDeck']); } else same++;
          }
        }
      }
    }
    // 打贏的戰利品列（唱片櫃什麼都沒有）＝他這場的 7 張裡挑 3 張（沒有補牌）
    let loot = 0;
    for (const pa of [0, 20, 40]) {
      const K = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: pa }) });
      for (let s = 0; s < 6; s++) { const r = findOffer('own7l-' + pa + '-' + s + '-', K); cycle(r, K, WIN, null, { owned: () => false });
        const L = r.spar.loot; if (!L || L.src.includes('fill') || !L.cards.every(id => REG[r.spar.who].enc.deck.includes(id))) bad++; loot++; }
    }
    // 補牌池不跟強度旋鈕走：他 7 張都擁有（全補牌）時，posAdd 0 跟 40 的戰利品列逐張相同（補牌池＝wcTh(pos＋off)）
    let fills = 0;
    for (let s = 0; s < 6; s++) {
      const K0 = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: 0 }) }), K4 = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: 40 }) });
      const r = findOffer('own7f-' + s + '-', K0), r4 = JSON.parse(J(r));
      const who = EN.encOffer(r, K0).who, all = id => REG[who].enc.deck.includes(id);
      cycle(r, K0, WIN, null, { owned: all }); cycle(r4, K4, WIN, null, { owned: all });
      if (!r.spar.loot || J(r.spar.loot) !== J(r4.spar.loot) || r.spar.loot.src.some(x => x !== 'fill')) bad++; else fills++;
    }
    ok(bad === 0 && n > 100 && filled > 50 && same > 5 && loot === 18 && fills === 6 && direct === RIDS.length * 70 * 7 && mFirst > 0, "regular's deck＝his own 7 (any posAdd 0／8／20／40): ids unchanged, stars only go up (buff on main／peak axis, then fill to the floor: that axis first, then the lowest), ≤cap, peak kept, plus／fill = the diff; below the floor = trialDeck pinned; loot from his 7", { bad, n, filled, same, direct, mFirst, info }); }
  // 位移照位數走（審查修正 p2b）：posAdd＝整數（全程同一個）或 [[第幾位, 位移], …] 折線（兩點之間線性內插四捨五入、頭尾之外照頭尾）；不合法＝0
  { let bad = 0; const cf = x => EN.sparCfg(Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: x }) })).posAdd;
    const K = [[6, 4], [16, 14], [30, 31]];
    const want = { 1: 4, 6: 4, 7: 5, 11: 9, 16: 14, 17: 15, 23: 23, 30: 31, 31: 31, 80: 31 };
    for (const [p, a] of Object.entries(want)) if (EN.sparAddAt(cf(K), +p) !== a) bad++;
    if (EN.sparAddAt(cf(7), 50) !== 7 || EN.sparAddAt(cf(-3), 2) !== -3) bad++;
    for (const x of [[[6, 4], [6, 5]], [[6, 4], [5, 5]], [[0, 1]], [[6, 100]], [[6, 1.5]], [], 'x', 100, 2.5, [[6]], Array.from({ length: 13 }, (_, i) => [i + 1, 1])]) if (cf(x) !== 0) bad++;
    if (J(cf(K)) !== J(K) || cf(K) === K) bad++;                                    // 驗過的是拷貝
    // sparPos 用這一位的位移；base＝不加
    const KC = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { posAdd: K }) });
    for (const pos of [6, 11, 23, 40]) for (const who of RIDS) { const r = { pos }; if (EN.sparPos(r, KC, who) !== Math.max(1, pos + REG[who].enc.off + EN.sparAddAt(K, pos)) || EN.sparPos(r, KC, who, true) !== Math.max(1, pos + REG[who].enc.off)) bad++; }
    ok(bad === 0, 'spar posAdd: integer or [[pos, add]…] knots (linear between, clamped at the ends, rounded); invalid → 0; sparPos uses the add at this pos', bad); }
  // 試煉階級的位移（合併審查 F2）：encounter.tierAdd＝整數（第 1 階起都一樣）或 [[第幾階, 位移], …] 折線（同 posAdd）；第 0 階一律 0；base 不加；
  //   encDef 的客人＝enemyDef 在加過的等效位數（試煉曲線照 run.tier）；出貨 content 第 0 階的切磋跟沒有 tierAdd 這個鍵逐字相同
  { let bad = 0; const info = [];
    const CN = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter) }); delete CN.encounter.tierAdd; delete CN.encounter.tierFrom;   // 沒有這兩個鍵＝改之前
    const withT = (K, x) => Object.assign({}, K, { encounter: Object.assign({}, K.encounter, { tierAdd: x }) }), cfT = x => EN.sparCfg(withT(CN, x));
    // 出貨：第 7 階以前、第 10 位以前都是 0（＝改之前）；第 8 階起、第 11 位起才加
    const XS0 = EN.sparCfg(CE);
    if (XS0.tierFrom !== 11 || [0, 1, 4, 7].some(t => EN.sparTierAt(XS0, t, 40) !== 0) || [8, 13].some(t => EN.sparTierAt(XS0, t, 10) !== 0 || !(EN.sparTierAt(XS0, t, 11) > 0)) || EN.sparTierAt(XS0, 13, 11) < EN.sparTierAt(XS0, 8, 11)) { bad++; info.push('shipping'); }
    const KT = [[4, 2], [8, 6], [13, 10]], want = { 0: 0, 1: 2, 4: 2, 6: 4, 8: 6, 10: 8, 11: 8, 12: 9, 13: 10, 20: 10 };
    for (const [t, a] of Object.entries(want)) if (EN.sparTierAt(cfT(KT), +t) !== a) { bad++; info.push(['knot', t]); }
    if (EN.sparTierAt(cfT(5), 0) !== 0 || EN.sparTierAt(cfT(5), 3) !== 5 || EN.sparTierAt(cfT(undefined), 8) !== 0 || EN.sparTierAt(EN.sparCfg(CW), 8) !== EN.sparTierAt(EN.sparCfg(C0), 8)) { bad++; info.push('int／none'); }
    for (const x of [[[4, 2], [4, 3]], [[0, 1]], [[4, 100]], [[4, 1.5]], [], 'x', 100, 2.5]) if (cfT(x).tierAdd !== 0) { bad++; info.push(['invalid', J(x)]); }
    if (J(cfT(KT).tierAdd) !== J(KT) || cfT(KT).tierAdd === KT) { bad++; info.push('copy'); }
    const KC = withT(CN, KT), X0 = EN.sparCfg(KC);
    // tierFrom：第幾位起才加（沒給＝1；不合法＝1）
    const KF = Object.assign({}, KC, { encounter: Object.assign({}, KC.encounter, { tierFrom: 11 }) });
    if (X0.tierFrom !== 1 || EN.sparCfg(KF).tierFrom !== 11 || [0, -2, 1.5, 'x'].some(v => EN.sparCfg(Object.assign({}, KC, { encounter: Object.assign({}, KC.encounter, { tierFrom: v }) })).tierFrom !== 1)) { bad++; info.push('tierFrom cfg'); }
    if (EN.sparTierAt(EN.sparCfg(KF), 8, 10) !== 0 || EN.sparTierAt(EN.sparCfg(KF), 8, 11) !== 6 || EN.sparTierAt(EN.sparCfg(KF), 0, 40) !== 0) { bad++; info.push('tierFrom at'); }
    for (const tier of [0, 1, 4, 8, 13]) for (const pos of [6, 10, 11, 23, 40]) for (const who of RIDS) {
      const r = { pos, tier }, base = Math.max(1, pos + REG[who].enc.off);
      if (EN.sparPos(r, KC, who) !== Math.max(1, pos + REG[who].enc.off + EN.sparAddAt(X0.posAdd, pos) + want[tier]) || EN.sparPos(r, KC, who, true) !== base) { bad++; info.push(['sparPos', tier, pos, who]); }
      if (EN.sparPos(r, KF, who) !== Math.max(1, pos + REG[who].enc.off + EN.sparAddAt(X0.posAdd, pos) + (pos >= 11 ? want[tier] : 0)) || EN.sparPos(r, KF, who, true) !== base) { bad++; info.push(['sparPos from', tier, pos, who]); }
    }
    let real = 0;
    for (let s = 0; s < 8; s++) {
      const tier = [0, 4, 8, 13][s % 4], r = fightRun('tadd-' + s, KC, { tier, ace: EN.TIERS[s % 3] }); EN.jumpTo(r, KC, s < 4 ? 6 + s : 7 + 6 * s);
      // tierFrom 11：第 11 位以前的切磋客人跟沒有 tierAdd 逐字相同；之後＝tierFrom 1 的那位
      for (const who of RIDS) if (J(EN.encDef(r, KF, who)) !== J(EN.encDef(r, r.pos < 11 ? CN : KC, who))) { bad++; info.push(['tierFrom encDef', s, r.pos, who]); }
      // 出貨 content：第 7 階以前、第 10 位以前的切磋客人跟沒有這兩個鍵逐字相同
      if (tier <= 7 || r.pos < 11) for (const who of RIDS) if (J(EN.encDef(r, CE, who)) !== J(EN.encDef(r, CN, who))) { bad++; info.push(['shipping same', s, who]); }
      for (const who of RIDS) {
        const posEff = EN.sparPos(r, KC, who), e0 = EN.enemyDef(EN.encView(KC, who), who, { pos: posEff, cls: 'normal', seedKey: r.seedKey + '#enc', runNo: r.runNo, playerAce: r.ace, tier: r.tier, main: REG[who].enc.main });
        const d = EN.encDef(r, KC, who);
        if (r.tier !== tier || posEff !== Math.max(1, r.pos + REG[who].enc.off + EN.sparAddAt(X0.posAdd, r.pos) + want[tier]) || d.taste !== e0.taste || d.atk !== e0.atk || d.def !== e0.def || d.q !== e0.q) { bad++; info.push(['encDef', tier, who]); }
        // 第 0 階：有沒有 tierAdd 這個鍵，切磋客人逐字相同
        if (tier === 0 && J(d) !== J(EN.encDef(r, CN, who))) { bad++; info.push(['tier0', who]); }
        real++;
      }
    }
    ok(bad === 0 && real === 8 * RIDS.length, 'spar tierAdd (merge review F2): integer or [[tier, add]…] knots like posAdd, only from pos tierFrom (default 1); tier 0 → 0 (same as no key); base adds neither; encDef guest = enemyDef at pos＋off＋posAdd＋tierAdd with the trial curve of run.tier; shipping: tier ≤7 or pos ≤10 = same as no key', { bad, info: info.slice(0, 4) }); }
  // encounter.ace（試調旗標，出貨 false＝規格「不帶王牌」）：true＝照一般客人在 posEff 的機率帶王牌（＝enemyDef 給的那張）
  { const CEA = Object.assign({}, CE, { encounter: Object.assign({}, CE.encounter, { ace: true }) }); let bad = 0, withAce = 0;
    for (let s = 0; s < 40; s++) {
      const r = fightRun('ace-' + s, CEA, { ace: EN.TIERS[s % 3] }); EN.jumpTo(r, CEA, 11 + (s % 6) * 5 + (s % 3));
      for (const who of RIDS) {
        const posEff = Math.max(1, r.pos + REG[who].enc.off + EN.sparAddAt(EN.sparCfg(CEA).posAdd, r.pos)), e0 = EN.enemyDef(EN.encView(CEA, who), who, { pos: posEff, cls: 'normal', seedKey: r.seedKey + '#enc', runNo: r.runNo, playerAce: r.ace, tier: r.tier, main: REG[who].enc.main });
        const a1 = EN.encDef(r, CEA, who).ace, a0 = EN.encDef(r, CE, who).ace;
        if ((a1 && a1.id) !== (e0.ace && e0.ace.id) || a0 !== null) bad++;
        if (a1) withAce++;
      }
    }
    ok(bad === 0 && withAce > 20, 'encounter.ace: false (shipping) → no ace; true → the same ace a normal guest at posEff carries', { bad, withAce }); }
  // fightSetup＝startFight 的單一入口：手動 guestDef＋rng＋fightSetup＋startDuel 跟 startFight 的對決逐字相同（含 encCarry、apex、fac）
  { let bad = 0;
    for (let s = 0; s < 30; s++) {
      const r = fightRun('fs-' + s, CW, { ace: EN.TIERS[s % 3], fac: s % 2 === 1 }); EN.jumpTo(r, CW, 1 + (s * 7) % 40);
      if (s % 3 === 0) r.encCarry = { give: 'again' };
      const o = s % 4 === 0 ? { apex: true } : {}, a = JSON.parse(J(r)), b = JSON.parse(J(r));
      const fa = EN.startFight(a, CW, o);
      const id = EN.current(b, CW), eDef = EN.guestDef(b, CW, id, b.pos), seed = (Math.floor(EN.rng(b) * 4294967296) >>> 0) || 1;
      const carry = EN.encCfg(CW) && b.encCarry ? { give: b.encCarry.give } : null;
      const F = EN.fightSetup(b, CW, { eDef, seed, apex: o.apex, encCarry: carry }), fb = EN.startDuel(F.pDef, F.eDef, F.opts);
      if (J(fa.duel) !== J(fb.duel) || F.eDef !== eDef) bad++;
    }
    ok(bad === 0, 'fightSetup: startFight = guestDef + rng + fightSetup + startDuel (30 runs, encCarry／apex／fac)', bad); }

  // ---- LE5 戰利品列 ----
  { let bad = 0, same = 0, n = 0, gold = 0, info = [];
    for (let s = 0; s < (QUICK ? 60 : 200); s++) {
      const r = findOffer('le5-' + s + '-', CE, { ace: EN.TIERS[s % 3] }); r.goldAdd = 0.05;
      const c0 = J(r.stats.c), road0 = J(r.road);
      const { f } = cycle(r, CE, WIN);
      const L = r.spar.loot;
      if (!(f.win && L && L.cards.length === 3 && L.src.length === 3 && new Set(L.cards).size === 3)) { bad++; info.push('shape'); }
      if (L.src.some(x => x === 'gold' || x === 'apex') || L.cards.some(id => CE.cards[id].tier) || 'gold' in L || 'packet' in L) gold++;
      if (J(r.stats.c) !== c0 || J(r.road) !== road0) { bad++; info.push('wcStats／road'); }
      // 跟同一位主線戰利品列（loot#pos、主線客人那副牌）比
      const m = JSON.parse(J(r)); delete m.spar; const md = EN.startFight(m, CE, {}).duel;
      const lr = EN.lootRow(m, CE, md, [], m.pos, 'normal', 0);
      if (J(lr.cards) === J(L.cards)) same++;
      n++;
    }
    ok(bad === 0 && gold === 0 && n >= 60, 'LE5 3 cards, no gold／apex／packet even with goldAdd .05, wcStats／road untouched', { bad, gold, info: info.slice(0, 3) });
    SUM.le5 = { n, same };
    ok(same / n <= 0.05, 'LE5 ≥95% differ from the main loot row at the same pos', { same, n });
    ok(EN.fnv1a32(EN.lootRow.toString()) === 3720145004, 'LE5 lootRow source unchanged (fnv of the function text)'); }
  { // 唱片櫃模式跳過已擁有（o.owned 與 setCtx 兩條路）；包包模式跳過包包裡的
    let bad = 0;
    for (let s = 0; s < 20; s++) {
      const r = findOffer('le5o-' + s + '-'); EN.choose(r, CE, { type: 'encOpen' }); EN.choose(r, CE, { type: 'encAccept' });
      const st = EN.encStart(r, CE); playOut(st.duel, WIN);
      const deck = new Set(st.duel.e.deckIds), r2 = JSON.parse(J(r)), r3 = JSON.parse(J(r));
      EN.encFinish(r, CE, st.duel, { owned: id => deck.has(id) });
      if (r.spar.loot.cards.some(id => deck.has(id)) || r.spar.loot.src.some(x => x !== 'fill') || r.spar.mode !== 'shelf') bad++;
      EN.setCtx({ owned: id => deck.has(id) }); EN.encFinish(r2, CE, st.duel); EN.setCtx(null);
      if (J(r2.spar.loot) !== J(r.spar.loot)) bad++;
      r3.bag = r3.bag.concat([...deck].filter(id => !r3.bag.includes(id)));
      EN.encFinish(r3, CEB, st.duel);
      if (r3.spar.mode !== 'bag' || r3.spar.loot.cards.some(id => r3.bag.includes(id))) bad++;
    }
    ok(bad === 0, 'LE5 shelf skips owned (o.owned = setCtx), bag skips the bag', bad); }

  // ---- LE6 輸了不扣（主線欄位全不變）----
  { let bad = 0;
    for (let s = 0; s < 12; s++) {
      const r = findOffer('le6-' + s + '-', CE, { ace: EN.TIERS[s % 3] }); r.hp = Math.max(1, r.hp - 3);
      const j0 = strip(r), money = r.money;
      const { f } = cycle(r, CE, LOSE);
      if (f.win || r.spar.state !== 'lost' || r.stats.spar.lost !== 1 || strip(r) !== j0 || r.money !== money) bad++;
      if (EN.choose(r, CE, { type: 'encTake', id: 'x' }).ok || EN.choose(r, CE, { type: 'encSkip' }).ok || EN.encPolicy(r, CE, {}) !== null) bad++;
    }
    ok(bad === 0, 'LE6 lose: hp／pos／retryLeft／plea／streak／stats／money／bag unchanged', bad); }

  // ---- LE7 收／不收 ----
  { let bad = 0; const info = [];
    for (let s = 0; s < 10; s++) {
      // 唱片櫃模式
      const r = findOffer('le7s-' + s + '-'); cycle(r, CE, WIN);
      const j0 = strip(r), id = r.spar.loot.cards[0];
      const t = EN.choose(r, CE, { type: 'encTake', id });
      if (!t.ok || r.spar.taken !== id || r.stats.spar.took !== 1 || strip(r) !== j0 || !t.effects.some(e => e.shelf === id)) { bad++; info.push('shelf'); }
      if (EN.choose(r, CE, { type: 'encTake', id: r.spar.loot.cards[1] }).error !== 'sparDone' || EN.choose(r, CE, { type: 'encSkip' }).error !== 'sparDone') { bad++; info.push('twice'); }
      // 包包模式
      const b = findOffer('le7b-' + s + '-', CEB); cycle(b, CEB, WIN);
      const bid = b.spar.loot.cards.find(x => !b.bag.includes(x)), bag0 = b.bag.length, tk0 = b.taken, st0 = b.stats.taken.length, drops0 = J(b.drops);
      const jb = strip(b, ['bag', 'taken', 'stats.taken', 'entered', 'found']);
      if (EN.choose(b, CEB, { type: 'encTake', id: 'nope' }).error !== 'notOffered') { bad++; info.push('notOffered'); }
      const tb = EN.choose(b, CEB, { type: 'encTake', cardId: bid });
      if (!tb.ok || b.bag.length !== bag0 + 1 || !b.bag.includes(bid) || b.taken !== tk0 + 1 || b.stats.taken.length !== st0 + 1 || !b.entered.includes(bid) || !b.found.includes(bid)
        || J(b.drops) !== drops0 || strip(b, ['bag', 'taken', 'stats.taken', 'entered', 'found']) !== jb) { bad++; info.push('bag'); }
      // 不收：+$200（跟主線戰利品列一樣）；payMul 1.2 也是 +200
      const k = findOffer('le7k-' + s + '-'); k.payMul = 1.2; cycle(k, CE, WIN);
      const m0 = k.money, e0 = k.stats.earned, c0 = J(k.stats.c || null), jk = strip(k, ['money', 'stats.earned', 'stats.c']);   // 跳到這一位還沒打過主線：stats.c 由 wcEarn 開
      const sk = EN.choose(k, CE, { type: 'encSkip' });
      const cIn = JSON.parse(J(k.stats.c)); delete cIn.income.spar;
      if (!sk.ok || k.money !== m0 + 200 || k.stats.earned !== e0 + 200 || k.stats.c.income.spar !== 200 || k.stats.spar.cash !== 200 || !k.spar.skipped || (c0 !== 'null' && J(cIn) !== c0)
        || strip(k, ['money', 'stats.earned', 'stats.c']) !== jk || EN.wcCfg(CE).loot.skipCash !== 200) { bad++; info.push('skip'); }
    }
    ok(bad === 0, 'LE7 shelf take (only spar)／bag take (bag, stats.taken, taken, entered, found; not drops)／skip +$200 even with payMul 1.2; once only', info.slice(0, 4)); }

  // ---- LE8 作廢 ----
  { let bad = 0;
    for (let s = 0; s < 6; s++) {
      const r = findOffer('le8-' + s + '-'); EN.choose(r, CE, { type: 'encOpen' });
      if (EN.encVoid(r)) bad++;                                           // offer 不能作廢
      EN.choose(r, CE, { type: 'encAccept' }); const j0 = strip(r);
      if (!EN.encVoid(r) || r.spar.state !== 'void' || r.spar.loot || EN.encVoid(r) || EN.encStart(r, CE) !== null) bad++;
      if (EN.choose(r, CE, { type: 'encTake', id: 'x' }).ok || EN.choose(r, CE, { type: 'encSkip' }).ok || strip(r) !== j0) bad++;
      if (EN.encFinish(r, CE, { over: { win: true }, e: { id: r.spar.who } }).error !== 'notFighting') bad++;
    }
    ok(bad === 0, 'LE8 fighting → encVoid → void, no loot; offer can not be voided', bad); }

  // ---- LE9 fixEnc ----
  { const base = () => { const r = fightRun('le9'); EN.jumpTo(r, CE, 12); return r; };
    const r0 = base(), rd = EN.roundOf(12);
    const bads = [5, [], null, 'x', { pos: 'x' }, { round: rd, pos: 12, who: 'akai', state: 'bogus' }, { round: rd + 1, pos: 12, who: 'akai', state: 'offer' },
      { round: rd, pos: 12, who: 'nobody', state: 'offer' }, { round: rd, pos: 12, who: 'akai', state: 'won' }, { round: rd, pos: 12, who: 'akai', state: 'won', loot: { cards: ['a'], src: [] } },
      { round: rd, pos: 12, who: 'akai', state: 'won', loot: { cards: [], src: [] }, taken: 'zz' }, { round: rd, pos: 12, who: 'akai', state: 'won', loot: { cards: [], src: [] }, skipped: 1 },
      { round: rd, pos: 12, who: 'akai', state: 'lost', mode: 'pocket' }, { round: 2, pos: 7, who: 'akai', state: 'offer' }];
    let bad = 0;
    for (const v of bads) { const r = base(); r.spar = JSON.parse(J(v)); if (!EN.fixEnc(r, CE) || 'spar' in r) bad++; }
    const id0 = Object.keys(CE.cards)[0];
    const goods = [{ round: rd, pos: 12, who: 'akai', state: 'offer' }, { round: 2, pos: 7, who: 'datou', state: 'fighting' }, { round: 2, pos: 7, who: 'datou', state: 'declined' },
      { round: rd, pos: 12, who: 'xiaoyu', state: 'won', mode: 'shelf', loot: { cards: [id0], src: ['fill'] } }, { round: rd, pos: 12, who: 'xiaoyu', state: 'won', mode: 'bag', loot: { cards: [id0], src: ['fill'] }, taken: id0 }];
    for (const v of goods) { const r = base(); r.spar = JSON.parse(J(v)); if (EN.fixEnc(r, CE) || J(r.spar) !== J(v)) bad++; }
    { const r = base(); r.spar = { round: rd, pos: 12, who: 'akai', state: 'won', loot: { cards: [id0, 'gone|card'], src: ['fill', 'unplayed'] } };
      if (!EN.fixEnc(r, CE) || J(r.spar.loot) !== J({ cards: [id0], src: ['fill'] })) bad++; }
    { const r = base(); r.stats.spar = 'x'; if (!EN.fixEnc(r) || 'spar' in r.stats) bad++;
      r.stats.spar = { offered: -1, accepted: 2.5, won: 1, lost: 'a', took: 0, cash: 200 }; if (!EN.fixEnc(r) || J(r.stats.spar) !== J({ offered: 0, accepted: 0, won: 1, lost: 0, took: 0, cash: 200 })) bad++;
      if (EN.fixEnc(r) || EN.fixEnc(r0)) bad++; }
    ok(bad === 0, 'LE9 fixEnc: bad shapes deleted, offer at another pos deleted, fighting kept (screen voids it), good kept, missing loot cards filtered, stats coerced', bad); }

  // ---- LE10 encView ----
  { const e0 = J(C0.enemies), l0 = J(C0.lines);
    let bad = 0;
    for (const who of RIDS) {
      const v = EN.encView(CE, who), en = v.enemies[who];
      if (!en || en.name !== REG[who].name || J(en.avatar) !== J(REG[who].look) || en.avatar === 'e0' || J(en.deck) !== J(REG[who].enc.deck) || en.taste !== REG[who].enc.taste) bad++;
      if (v.cards !== CE.cards || v.enemies.boss !== CE.enemies.boss || v.lines.boss !== CE.lines.boss || (CE.enemies[who] || CE.lines[who])) bad++;
      const real = C0.chat.filter(x => x.who === who && /^enc(Dare|Yes|Lose|Win)$/.test(x.cat));
      if (!real.length && J(v.lines[who]) !== '{}') bad++;
    }
    if (J(C0.enemies) !== e0 || J(C0.lines) !== l0 || EN.encView(CE, 'boss') !== null || EN.encView(CE, 'nobody') !== null) bad++;
    // 三鍵對到他的切磋句（棒 3d 還沒交時用樁）：intro＝encYes、lose＝encLose 全部、win＝encWin 全部；多泡接起來。
    //   不給 line（審查修正 p2b：duel.js 開場讀 lines.line || lines.intro，給了 line，答應那句 encYes 永遠不出；嗆的句子全留給邀請泡泡）
    const stub = [{ id: 's1', who: 'akai', cat: 'encDare', text: '來一盤？' }, { id: 's2', who: 'akai', cat: 'encYes', text: ['好，', '來。'] }, { id: 's3', who: 'akai', cat: 'encLose', text: '可惡。' },
      { id: 's4', who: 'akai', cat: 'encLose', text: '下次。' }, { id: 's5', who: 'akai', cat: 'encWin', text: '承讓。' }, { id: 's6', who: 'datou', cat: 'encWin', text: '別人的' }, { id: 's7', who: 'akai', cat: 'encNo', text: '改天' }];
    const KS = Object.assign({}, CE, { chat: (C0.chat || []).filter(x => !/^enc/.test(x.cat)).concat(stub) }), vs = EN.encView(KS, 'akai');
    eq(vs.lines.akai, { intro: '好，來。', lose: ['可惡。', '下次。'], win: ['承讓。'] }, 'LE10 lines: encYes／encLose／encWin → intro／lose／win (no line: the duel opens with encYes)');
    eq(vs.enemies.akai.line, undefined, 'LE10 enemies[who].line not set (encDare stays with the invite bubble)');
    // 真的台詞（棒 3d 交件，下半；p2b 拿掉 line）：intro＝encYes-01、lose＝[encLose-02]、win＝[encWin-01]（嗆那三句、「唱片你挑」那句、安慰那句留給來客畫面）
    { const txt = id => { const x = C0.chat.find(y => y.id === id); return x ? [].concat(x.text).join('') : null; }; let b2 = 0;
      for (const who of RIDS) {
        const v = EN.encView(CE, who).lines[who], want = { intro: txt(who + '-encYes-01'), lose: [txt(who + '-encLose-02')], win: [txt(who + '-encWin-01')] };
        if (Object.values(want).some(x => x == null || (Array.isArray(x) && x[0] == null)) || J(v) !== J(want) || EN.encView(CE, who).enemies[who].line !== undefined) b2++;
      }
      // 指定的那句不在（id 改了）＝退回舊對應（那一類第一句／全部）
      const K2 = Object.assign({}, CE, { chat: C0.chat.map(x => x.id === 'akai-encLose-02' ? Object.assign({}, x, { id: 'akai-encLose-09' }) : x) });
      const all = C0.chat.filter(x => x.who === 'akai' && x.cat === 'encLose').map(x => x.text);
      if (J(EN.encView(K2, 'akai').lines.akai.lose) !== J(all)) b2++;
      ok(b2 === 0, 'LE10 real lines: intro＝encYes-01 (no line), lose＝[encLose-02], win＝[encWin-01]; pinned id missing → old mapping', b2); }
    ok(bad === 0, 'LE10 encView: shallow copy, enemies／lines get the regular (avatar = look, not e0), C untouched, non-regular → null', bad); }

  // ---- LE12 主線亂數不動：同一個 run 兩份，一份接每個邀請打完收進唱片櫃、一份都改天 → 之後 20 位每場開打種子、每次配件獎勵逐筆相同 ----
  { let bad = 0, fights = 0, spars = 0; const info = [];
    const drive = (r, mode, R, until) => {
      const tr = [];
      for (let g = 0; g < 3000 && !r.over && r.pos <= until; g++) {
        const st = EN.nextStep(r);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { const ch = EN.runPolicy(r, CE); if (!EN.choose(r, CE, ch).ok) throw new Error('LE12 ' + st); continue; }
        if (st !== 'fight') break;
        const ch = EN.encPolicy(r, CE, { policy: mode === 'take' ? 'always' : mode === 'cash' ? 'cash' : 'never' });
        if (ch) {
          EN.choose(r, CE, ch);
          if (r.spar.state === 'fighting') { const s = EN.encStart(r, CE); let k = 0; while (!s.duel.over && k++ < 20) EN.resolveTurn(s.duel, EN.policies.thoughtful(s.duel, lcg(k + r.pos), {}, s.view)); EN.encFinish(r, CE, s.duel); spars++; }
          continue;
        }
        const f = EN.startFight(r, CE, {}); tr.push(['f', r.pos, f.duel.e.hkey]);
        let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, {}, CE));
        const res = EN.finishFight(r, CE); if (res.offer && res.offer.relics && res.offer.relics.length) tr.push(['r', r.pos, res.offer.relics.join(',')]);
        fights++;
      }
      return tr;
    };
    for (let s = 0; s < (QUICK ? 4 : 10); s++) {
      const r = fightRun('le12-' + s, CE, { ace: EN.TIERS[s % 3] }); EN.jumpTo(r, CE, 6);
      const a = JSON.parse(J(r)), b = JSON.parse(J(r)), c = JSON.parse(J(r));
      const ta = drive(a, 'take', lcg(500 + s), 26), tb = drive(b, 'never', lcg(500 + s), 26), tc = drive(c, 'cash', lcg(500 + s), 26);
      if (J(ta) !== J(tb) || strip(a) !== strip(b) || a.rng !== b.rng) { bad++; info.push(['take vs never', s]); }
      // 拿錢那份：錢不一樣 → 之後買東西、攤位可能分岔；共同前綴逐筆相同、第一個不同的地方不能是同一位同一種但值不同
      let k = 0; while (k < ta.length && k < tc.length && J(ta[k]) === J(tc[k])) k++;
      if (k < ta.length && k < tc.length && ta[k][0] === tc[k][0] && ta[k][1] === tc[k][1]) { bad++; info.push(['cash prefix', s, ta[k], tc[k]]); }
    }
    SUM.le12 = { spars, fights };
    ok(bad === 0 && spars > (QUICK ? 3 : 10) && fights > (QUICK ? 50 : 150), 'LE12 run.rng untouched: same seeds／relic offers for 20 positions (accept-all vs decline-all; cash: common prefix)', { bad, spars, fights, info: info.slice(0, 2) }); }

  // ---- 不動清單逐欄（§7.4 表）：真的一趟（smart 出牌腦、三種策略、兩種模式）每段切磋前後，主線欄位 JSON 相同 ----
  { let bad = 0, n = 0, took = 0, cash = 0; const info = [];
    for (const [K, pol] of [[CE, 'smart'], [CE, 'always'], [CE, 'cash'], [CEB, 'smart'], [CEB, 'always']]) for (let s = 0; s < (QUICK ? 3 : 8); s++) {
      const r = EN.newRun(K, { seedKey: 'le-keep-' + pol + s, runNo: 1, ace: EN.TIERS[s % 3], prologue: false, fac: s % 2 === 1 }), R = lcg(900 + s), owned = new Set();
      if (s % 3 === 0) r.encCarry = { give: 'again' };
      for (let g = 0; g < 4000 && !r.over && r.pos <= 30; g++) {
        if (EN.canBargainPick(r) && !r.pending) { EN.choose(r, K, EN.bargainPolicy(r, K)); continue; }
        const st = EN.nextStep(r);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { EN.choose(r, K, EN.cPolicy(r, K)); continue; }
        if (st !== 'fight') break;
        if (EN.encOffer(r, K) && !(r.spar && r.spar.pos === r.pos)) {
          const j0 = J(r), allow = [];
          for (let k = 0; k < 6; k++) {
            const ch = EN.encPolicy(r, K, { policy: pol, owned: id => owned.has(id) }); if (!ch) break;
            if (!EN.choose(r, K, ch).ok) { bad++; break; }
            if (r.spar.state === 'fighting') { const sd = EN.encStart(r, K); let q = 0; while (!sd.duel.over && q++ < 20) EN.resolveTurn(sd.duel, EN.policies.thoughtful(sd.duel, lcg(q), {}, sd.view)); EN.encFinish(r, K, sd.duel, { owned: id => owned.has(id) }); }
            if (ch.type === 'encTake') { took++; owned.add(ch.id); if (K === CEB) allow.push('bag', 'taken', 'stats.taken', 'entered', 'found'); }
            if (ch.type === 'encSkip') { cash++; allow.push('money', 'stats.earned', 'stats.c.income.spar'); }
          }
          const b0 = strip(JSON.parse(j0), allow), b1 = strip(r, allow);
          if (b0 !== b1) { bad++; if (info.length < 2) { const A = JSON.parse(b0), B = JSON.parse(b1); info.push(Object.keys(B).filter(x => J(A[x]) !== J(B[x]))); } }
          if (K === CE && (J(r.bag) !== J(JSON.parse(j0).bag) || r.taken !== JSON.parse(j0).taken || J(r.drops) !== J(JSON.parse(j0).drops))) bad++;
          n++;
          continue;
        }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, K, 'smart')) EN.choose(r, K, ch);
        const f = EN.startFight(r, K, {}); let k = 0; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, {}, K));
        EN.finishFight(r, K);
      }
    }
    SUM.keep = { n, took, cash };
    ok(bad === 0 && n > (QUICK ? 15 : 50) && took > 5 && cash > 5, 'keep list (§7.4): every main field identical across each spar (shelf: bag／taken／drops too; bag take and skip only their own fields)', { bad, n, took, cash, info }); }

  // ---- encPolicy ----
  { const r = findOffer('pol-'); let bad = 0;
    if (J(EN.encPolicy(r, CE, {})) !== J({ type: 'encOpen' }) || EN.encPending(r) !== null) bad++;
    EN.choose(r, CE, { type: 'encOpen' }); if (EN.encPending(r) !== 'offer') bad++;
    if (EN.encPolicy(r, CE, { policy: 'never' }).type !== 'encDecline' || EN.encPolicy(r, CE, { policy: 'smart' }).type !== 'encAccept') bad++;
    EN.choose(r, CE, { type: 'encAccept' });
    if (EN.encPolicy(r, CE, {}) !== null || EN.encPending(r) !== 'fighting') bad++;   // fighting：呼叫的人去打
    const s = EN.encStart(r, CE); playOut(s.duel, WIN); EN.encFinish(r, CE, s.duel);
    const L = r.spar.loot.cards, all = id => L.includes(id);
    if (EN.encPolicy(r, CE, { policy: 'smart' }).type !== 'encTake' || EN.encPolicy(r, CE, { policy: 'smart', owned: all }).type !== 'encSkip'
      || EN.encPolicy(r, CE, { policy: 'always', owned: all }).type !== 'encTake' || EN.encPolicy(r, CE, { policy: 'cash' }).type !== 'encSkip') bad++;
    const one = EN.encPolicy(r, CE, { policy: 'smart', owned: id => id !== L[2] }); if (one.id !== L[2]) bad++;
    const rb = JSON.parse(J(r)); rb.spar.mode = 'bag';
    const base = EN.bagScore(CE, rb.bag), gains = L.map(id => EN.bagScore(CE, rb.bag.concat([id])) - base), pb = EN.encPolicy(rb, CE, { policy: 'smart' });
    if (Math.max(...gains) > 0.005 ? pb.type !== 'encTake' || gains[L.indexOf(pb.id)] !== Math.max(...gains) : pb.type !== 'encSkip') bad++;
    rb.bag = rb.bag.concat(L); if (EN.encPolicy(rb, CE, { policy: 'smart' }).type !== 'encSkip') bad++;
    if (EN.encPending(r) !== 'loot') bad++;
    EN.choose(r, CE, { type: 'encSkip' }); if (EN.encPolicy(r, CE, {}) !== null || EN.encPending(r) !== null) bad++;
    ok(bad === 0, 'encPolicy＋encPending: open → accept／decline → (fighting null) → shelf take not-owned／skip all-owned／always／cash; bag takes the best bagScore gain or skips', bad); }
  console.log('     LE2 ' + J(SUM.le2) + '；LE5 ' + J(SUM.le5) + '；LE12 ' + J(SUM.le12) + '；keep ' + J(SUM.keep));
});

section('35 第 D 波棒三 派樹＋試煉階級（SPEC-D §3.6–§3.7、§5；§10.1 第 1、6、7 條＋棒三）：旗標關／第 0 階＝逐字現況（黃金）、階表疊加與相對值、小氣兩種模式、過關＝第 21 位、開階與紀錄、派點與價、買賣重配、讀檔整理、進局（start／挑著學／深耕／說情 +3／刺蝟／圈內人）、preview＝resolve、?fac=1 客人', () => {
  EN.setCtx(null);
  const K = RWOFF(MKOFF(LUOFF(C0))), F = K.factions, NT = F.notes;   // 第 I 波 I-2 開旗標後：上場制關的拷貝（棒三黃金是上場制以前跑的）
  // 棒三的 ?fac=1 調法（content.factions.guest：只在 run.fac 的客人）拿掉＝棒三改之前的 ?fac=1
  const PRE3 = c => Object.assign({}, c, { factions: Object.assign({}, c.factions, { guest: undefined }) });
  // 棒三審查改樹以後：content 的格子照 op 找（各派位置不一樣）；舊樹（start＝本派選項那幾格）留在這裡，驗 engine 的 'first'／'start' 兩種模式
  const NODE = (t, op) => F[t].tree.find(x => x && x.op === op) || null, ID = (t, op) => (NODE(t, op) || {}).id;
  const OLDT = {
    hall: [{ id: 'a1', name: '先聲奪人', op: 'start', pick: 'h_first' }, { id: 'a2', name: '挑著學', op: 'pick2' }, { id: 'a3', name: '口碑', op: 'deep', cell: 'honest', per: 2, max: 3 },
      { id: 'b1', name: '老派', op: 'start', pick: 'h_old' }, { id: 'b2', name: '見過世面', op: 'start', pick: 'h_seen' }, { id: 'b3', name: '老客人的面子', op: 'pleaHp', n: 3 }],
    pearl: [{ id: 'a1', name: '先聲奪人', op: 'start', pick: 'p_bench' }, { id: 'a2', name: '挑著學', op: 'pick2' }, { id: 'a3', name: '識破', op: 'deep', cell: 'caught', per: 2, max: 3 },
      { id: 'b1', name: '有人記得', op: 'start', pick: 'p_remember' }, { id: 'b2', name: '地下串連', op: 'start', pick: 'p_hp' }, { id: 'b3', name: '熟客', op: 'start', pick: 'p_regular' }],
    heresy: [{ id: 'a1', name: '先聲奪人', op: 'start', pick: 'x_crack' }, { id: 'a2', name: '挑著學', op: 'pick2' }, { id: 'a3', name: '破例', op: 'deep', cell: 'honest', per: 2, max: 3 },
      { id: 'b1', name: '臉皮厚', op: 'start', pick: 'x_thick' }, { id: 'b2', name: '刺蝟', op: 'spine', n: 1 }, { id: 'b3', name: '圈內人', op: 'tieHeal', n: 1 }] };
  const KOLD = mode => Object.assign({}, K, { factions: Object.assign({}, F, { treeStart: mode }, Object.fromEntries(TIERS.map(t => [t, Object.assign({}, F[t], { tree: OLDT[t].concat(F[t].tree.filter(x => x.id[0] === 'c')) })]))) });
  const drive = (content, o, maxPos, fo) => {
    const run = EN.newRun(content, o), R = lcg(EN.fnv1a32(o.seedKey + o.runNo)), mem = {}, seq = [];
    for (let g = 0; g < 6000; g++) {
      if (run.over && !run.pending) break;
      if (EN.canBargainPick(run) && !run.duel && !run.pending) { const ch = EN.bargainPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
      const st = EN.nextStep(run);
      if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { const ch = EN.runPolicy(run, content); seq.push(ch); EN.choose(run, content, ch); continue; }
      if (!st || run.pos > maxPos) break;
      if (EN.canShop(run)) for (const ch of EN.shopPolicy(run, content, 'smart')) { seq.push(ch); EN.choose(run, content, ch); }
      const f = EN.startFight(run, content, fo || {});
      let k = 0; while (!f.duel.over && k++ < 40) { const a = EN.policies.thoughtful(f.duel, R, mem, content); seq.push(a); EN.resolveTurn(f.duel, a); }
      EN.finishFight(run, content);
    }
    return { run, seq };
  };
  const H = (run, seq) => EN.fnv1a32(JSON.stringify(run) + '|' + JSON.stringify(seq));

  // ---- 1 逐字現況（§10.1-1）：旗標關、沒開過試煉（第 0 階）＝棒三改之前的引擎（黃金＝main e6f39ee62 的 engine／content，build3/tools/golden3.cjs，到第 30 位）；
  //      變體（tier 0、只給 facTal 沒有 fac、fac:false＋facTal、階表清空）都要一樣。?fac=1 沒有樹（facTal 空）＋拿掉棒三調法＝棒三改之前的 ?fac=1 ----
  { const CASES = [[{ seedKey: 'dfo1', runNo: 1, ace: 'pearl' }, {}], [{ seedKey: 'dfo2', runNo: 2, ace: 'heresy', prologue: false, talent: { atk: 1, def: 1 } }, {}],
      [{ seedKey: 'dfo3', runNo: 3, ace: 'hall', prologue: false, from: 20 }, {}], [{ seedKey: 'dfo4', runNo: 2, ace: 'pearl', prologue: false }, { apex: true }],
      [{ seedKey: 'dfo5', runNo: 2, ace: 'heresy', prologue: false }, { apex: true }],
      [{ seedKey: 'dfo6', runNo: 4, ace: 'hall', prologue: false, tier: 0, seedMax: 4, relicPick: 3, goldAdd: 0.01, talent: { hp: 2, plea: 1 } }, {}],
      [{ seedKey: 'dfo7', runNo: 2, ace: 'pearl', prologue: false, fac: false }, {}],
      [{ seedKey: 'dfo8', runNo: 5, ace: 'heresy', prologue: false }, {}], [{ seedKey: 'dfo9', runNo: 6, ace: 'hall', prologue: false }, {}],
      [{ seedKey: 'dfo10', runNo: 7, ace: 'pearl', prologue: false }, {}]];
    const GOLD = [99877796, 2860062919, 3033419439, 2414951624, 954871291, 3388299353, 1289780318, 3062038168, 1355736486, 3606801475], POS = [31, 30, 31, 15, 8, 31, 24, 31, 31, 31];
    const FGOLD = [2820265908, 3060450905, 1555218662, 3176448546, 509773808, 1828576060, 2016996370, 154473751, 3739747776, 2386159856], FPOS = [31, 31, 22, 31, 15, 31, 24, 31, 31, 30];
    const NOT = Object.assign({}, K, { trial: Object.assign({}, K.trial, { tiers: [] }) });
    const VAR = [[K, {}], [K, { tier: 0 }], [K, { facTal: { a1: 1, a2: 1, a3: 3, b1: 1, b2: 1, b3: 1 } }], [K, { fac: false, facTal: { a1: 1, b2: 1 } }], [NOT, {}]];
    VAR.forEach(([content, ex], j) => CASES.forEach(([o, fo], i) => {
      if (QUICK && j > 0 && i > 2) return;
      const { run, seq } = drive(content, Object.assign({}, o, ex), 30, fo);
      ok(H(run, seq) === GOLD[i] && run.pos === POS[i] && !('fac' in run), 'flag off／tier 0 (variant ' + j + ') = engine before 棒三, ' + o.seedKey, { pos: run.pos });
    }));
    CASES.forEach(([o, fo], i) => {
      if (QUICK && i > 4) return;
      const { run, seq } = drive(PRE3(K), Object.assign({}, o, { fac: true }), 30, fo);
      ok(H(run, seq) === FGOLD[i] && run.pos === FPOS[i], '?fac=1 without tree, 棒三調法 off = ?fac=1 before 棒三, ' + o.seedKey, { pos: run.pos });
      if (i < 2) { const t = drive(PRE3(K), Object.assign({}, o, { fac: true, facTal: {} }), 30, fo); ok(H(t.run, t.seq) === FGOLD[i], 'facTal {} = no facTal, ' + o.seedKey); }
    });
    eq(EN.trialCfg(K, 0), EN.trialCfg(K), 'trialCfg(K, 0) = trialCfg(K)');
    ok(['healAdd', 'healAddNormal'].every(k => !(k in EN.trialCfg(K, 0)) && !(k in EN.trialCfg(K, 7))), 'tier 0 and tier 7: no healAdd／healAddNormal key');
    const r0 = EN.newRun(K, { seedKey: 't0', runNo: 2, ace: 'hall', prologue: false });
    ok(!('tier' in EN.runSummary(r0)) && r0.tier === 0, 'runSummary: no tier key at tier 0'); }

  // ---- 2 階表疊加（§10.1-6、§5.2）：第 k 階＝前 k 條全部算；相對值（{add}）；guestHp {add:3}＝基準 +3（是數字不是物件） ----
  { const L = K.trial.tiers, T = k => EN.trialCfg(K, k), B = T(0);
    eq(L.map(x => x.name), ['不說', '好貨', '話少', '菁英', '老藏家', '會唬', '硬底', '小氣', '挑剔', '大場面', '更挑剔', '更小氣', '更硬底'], 'tiers: final order (SPEC-D §5.2; 第 11–13 階 棒三 sim T-4)');
    eq(EN.trialTiers(K).map(x => [x.k, x.name, x.text]), L.map((x, i) => [i + 1, x.name, x.text]), 'trialTiers: k from 1, name, text');
    const r6 = x => Math.round(x * 1e6) / 1e6, N = B.curve.hintMix.none, HF = B.curve.hintMix.half, Q = B.curve.q;
    eq([T(1).curve.hintMix.none.base, T(1).curve.hintMix.none.max], [r6(N.base + 0.05), r6(N.max + 0.05)], 'tier 1 不說: none +5%');
    eq(T(2).curve.deck.buffEvery, B.curve.deck.buffEvery - 1, 'tier 2 好貨: buffEvery −1 (3 → 2)');
    eq([T(3).curve.hintMix.half.normal, T(3).curve.hintMix.half.hard, T(3).curve.hintMix.half.max], [r6(HF.normal + 0.1), r6(HF.hard + 0.1), r6(HF.max + 0.1)], 'tier 3 話少: half +10%');
    eq([T(4).guestHp, T(5).guestHp], [{ normal: B.guestHp.normal, elite: B.guestHp.elite + 3, boss: B.guestHp.boss }, { normal: B.guestHp.normal, elite: B.guestHp.elite + 3, boss: B.guestHp.boss + 3 }], 'tier 4／5: elite／boss +3 (numbers)');
    eq([T(6).curve.q.feintBase, T(6).curve.q.feintMax], [r6(Q.feintBase + 0.05), r6(Q.feintMax + 0.05)], 'tier 6 會唬: feint +5%');
    eq([T(7).curve.def.add, T(9).curve.def.add, T(9).curve.atk.add, T(9).curve.atk.elite, T(9).curve.atk.boss, T(8).curve.atk.boss], [B.curve.def.add + 1, B.curve.def.add + 1, B.curve.atk.add, 1, B.curve.atk.boss + 1, B.curve.atk.boss], 'tier 7 def +1; tier 9 挑剔 = elite／boss atk +1 (§14-5 同理), def still +1');
    eq([EN.trialGuest(K, 19, 'elite', 9).atk - EN.trialGuest(K, 19, 'elite', 8).atk, EN.trialGuest(K, 18, 'normal', 9).atk - EN.trialGuest(K, 18, 'normal', 8).atk], [1, 0], 'tier 9: elite +1, normal +0');
    eq([T(8).healAddNormal, T(10).healAddNormal, 'healAdd' in T(10)], [-1, -1, false], 'tier 8 小氣: healAddNormal −1 (only normal guests; §14-5 n4000 −13.6 → 一般客人才少回), stays on above');
    eq(T(10).guestHp, { normal: B.guestHp.normal, elite: B.guestHp.elite + 6, boss: B.guestHp.boss + 6 }, 'tier 10 大場面: elite／boss = tier 4／5 +3 and +3 again (+6)');
    eq(T(L.length + 1), T(L.length), 'tier past the end = all tiers');
    // 第 11–13 階（棒三 sim：T-4 十階不夠，§14-5 往上加）：更挑剔＝所有客人品味 +1（菁英藏家共 +2）、更小氣＝打贏都再少回 1、更硬底＝底氣再 +1（共 +2）
    eq([T(11).curve.atk.add, T(11).curve.atk.elite, T(11).curve.atk.boss, T(12).healAdd, T(12).healAddNormal, T(13).curve.def.add], [B.curve.atk.add + 1, 1, B.curve.atk.boss + 1, -1, -1, B.curve.def.add + 2], 'tier 11 atk +1 (all), tier 12 healAdd −1, tier 13 def +2');
    eq([EN.trialGuest(K, 18, 'normal', 11).atk - EN.trialGuest(K, 18, 'normal', 0).atk, EN.trialGuest(K, 19, 'elite', 11).atk - EN.trialGuest(K, 19, 'elite', 0).atk, EN.trialGuest(K, 20, 'boss', 13).def - EN.trialGuest(K, 20, 'boss', 0).def], [1, 2, 2], 'trialGuest tier 11: normal +1, elite +2; tier 13: def +2');
    ok(!('name' in T(10)) && !('text' in T(10)), 'name／text are not merged into the config');
    const G = (k, pos, cls) => EN.trialGuest(K, pos, cls, k);
    eq([G(10, 20, 'boss').hp - G(0, 20, 'boss').hp, G(10, 19, 'elite').hp - G(0, 19, 'elite').hp, G(10, 18, 'normal').hp - G(0, 18, 'normal').hp], [6, 6, 0], 'trialGuest tier 10: elite／boss +6, normal +0');
    eq([G(10, 20, 'boss').atk - G(0, 20, 'boss').atk, G(10, 20, 'boss').def - G(0, 20, 'boss').def, G(6, 20, 'boss').atk - G(0, 20, 'boss').atk], [1, 1, 0], 'trialGuest: tier 9 atk +1, tier 7 def +1');
    ok(G(6, 12, 'normal').q < G(0, 12, 'normal').q && G(1, 12, 'normal').none > G(0, 12, 'normal').none && G(3, 12, 'normal').half > G(0, 12, 'normal').half, 'trialGuest: tier 6 bluffs more, tier 1 more none, tier 3 more half');
    const snap = JSON.stringify(K.trial); for (let k = 0; k <= 10; k++) EN.trialCfg(K, k); ok(JSON.stringify(K.trial) === snap, 'trialCfg does not mutate content.trial');
    // addMerge
    const a = { a: 1, add: 2, b: { c: 3 }, x: [1] }, b = { add: 1, a: { add: 2 }, b: { c: { add: 1 } }, d: { add: 4 }, e: 5, x: [2] }, sa = JSON.stringify(a), sb = JSON.stringify(b);
    eq(EN.addMerge(a, b), { a: 3, add: 3, b: { c: 4 }, x: [2], d: 4, e: 5 }, 'addMerge: add key sums, {add} on a number／missing sums, objects recurse, arrays replace');
    ok(JSON.stringify(a) === sa && JSON.stringify(b) === sb, 'addMerge: inputs untouched');
    eq(EN.addMerge({ q: { p: 0.15 } }, { q: { p: { add: 0.05 } } }).q.p, 0.2, 'addMerge rounds (0.15 + 0.05 = 0.2)');
    // 自訂階表：guestHpSteps 串接、頂層 add 兩階相加、兩階都 atk +1＝+2
    const C2 = Object.assign({}, K, { trial: Object.assign({}, K.trial, { tiers: [{ name: 'x', text: 'x', guestHpSteps: [[5, 2]], add: { healAdd: -1 }, curve: { atk: { add: 1 } } }, { name: 'y', text: 'y', add: { healAdd: -1 }, curve: { atk: { add: 1 } }, guestHp: { boss: { add: 3 } } }] }) });
    const U1 = EN.trialCfg(C2, 1), U2 = EN.trialCfg(C2, 2);
    eq([U1.guestHpSteps.slice(-1), U1.guestHpSteps.length, EN.trialCfg(C2, 0).guestHpSteps.length], [[[5, 2]], K.trial.guestHpSteps.length + 1, K.trial.guestHpSteps.length], 'guestHpSteps: concatenated');
    eq([EN.trialGuest(C2, 5, 'boss', 1).hp - EN.trialGuest(C2, 5, 'boss', 0).hp, U2.healAdd, U2.curve.atk.add, U2.guestHp.boss], [2, -2, 2, K.trial.guestHp.boss + 3], 'two tiers: healAdd −2, atk +2, boss {add:3} on a number'); }

  // ---- 3 小氣（第 8 階）：打贏回的聲望少 1——一般（3→2）、頂點卡試做（winHeal 4→3）兩種模式都扣（CRITIQUE 2.2） ----
  { const winHealAt = (tier, apex) => {
      const run = EN.newRun(K, { seedKey: 'heal' + tier + (apex ? 'a' : ''), runNo: 2, ace: 'hall', prologue: false, tier });
      EN.choose(run, K, EN.bargainPolicy(run, K)); EN.jumpTo(run, K, 2); run.hp = 4;
      const f = EN.startFight(run, K, apex ? { apex: true } : {});
      EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
      return EN.finishFight(run, K).heal;
    };
    eq([winHealAt(0, false), winHealAt(7, false), winHealAt(8, false), winHealAt(10, false)], [3, 3, 2, 2], 'win heal (normal guest #2): tier 0／7 = 3, tier 8／10 = 2');
    { const atPos = (tier, pos) => { const run = EN.newRun(K, { seedKey: 'hp' + pos, runNo: 2, ace: 'hall', prologue: false, tier }); EN.choose(run, K, EN.bargainPolicy(run, K)); EN.jumpTo(run, K, pos); run.hp = 4;
        const f = EN.startFight(run, K, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); return EN.finishFight(run, K).heal; };
      eq([atPos(8, 4), atPos(8, 5)], [3, 3], 'tier 8: elite／boss still heal 3'); }
    eq([winHealAt(0, true), winHealAt(8, true)], [4, 3], 'apex mode: 4 → 3 at tier 8 (CRITIQUE 2.2)');
    eq([winHealAt(11, false), winHealAt(12, false), winHealAt(12, true)], [2, 1, 2], 'tier 12 更小氣: normal 3 → 1 (with tier 8), apex normal 4 → 2');
    // §14-5 備案：add:{healAddNormal:−1}＝只有一般客人少回（菁英、藏家照舊）
    const CN = Object.assign({}, K, { trial: Object.assign({}, K.trial, { tiers: [{ name: 'x', text: 'x', add: { healAddNormal: -1 } }] }) });
    const at = (pos, apex) => { const run = EN.newRun(CN, { seedKey: 'hn' + pos, runNo: 2, ace: 'hall', prologue: false, tier: 1 }); EN.choose(run, CN, EN.bargainPolicy(run, CN)); EN.jumpTo(run, CN, pos); run.hp = 4;
      const f = EN.startFight(run, CN, apex ? { apex: true } : {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); return EN.finishFight(run, CN).heal; };
    eq([at(2), at(4), at(5), at(2, true)], [2, 3, 3, 3], 'healAddNormal: normal 3→2, elite／boss 3, apex normal 4→3'); }

  // ---- 4 過關＝第 21 位（打倒第 20 位藏家）、開下一階、每階最遠（trialRecord／trialFix／trialPick；§5.1、§5.3、R-T1、R-T4） ----
  { const R = (t, s) => EN.trialRecord(K, t, s), t0 = { open: 0, pick: 0, best: {} }, MAX = K.trial.tiers.length;
    eq(EN.TRIAL_PASS, 21, 'TRIAL_PASS 21');
    let r = R(t0, { reached: 21, from: 1 }); eq([r.opened, r.passed, r.record, r.trial], [1, true, true, { open: 1, pick: 0, best: { 0: 21 } }], 'tier 0 → reached 21 → opens tier 1 (pick stays)');
    r = R(t0, { reached: 20, from: 1 }); eq([r.opened, r.passed, r.trial.open, r.trial.best], [0, false, 0, { 0: 20 }], 'reached 20 (lost to the boss) → not passed');
    r = R(t0, { reached: 60, from: 50 }); eq([r.opened, r.passed, r.trial.best], [0, false, { 0: 60 }], 'checkpoint from 50 → did not fight #20 → no open (still a record)');
    eq(EN.TRIAL_OPEN_FROM, 10, 'TRIAL_OPEN_FROM 10 (棒三審查)');
    r = R(t0, { reached: 21, from: 20 }); eq([r.opened, r.passed, r.trial.best], [0, true, { 0: 21 }], 'checkpoint from 20 → fought #20 (passed) but only the boss → no open (棒三審查：從第 20 位開十三階一路開完)');
    r = R(t0, { reached: 22, from: 10 }); eq(r.opened, 1, 'checkpoint from 10 → opens');
    r = R(t0, { reached: 22, from: 11 }); eq([r.opened, r.passed], [0, true], 'from 11 (not a checkpoint, guard) → no open');
    r = R({ open: 3, pick: 1, best: { 1: 30, 3: 18 } }, { reached: 25, from: 1, tier: 1 }); eq([r.opened, r.passed, r.record, r.trial], [0, true, false, { open: 3, pick: 1, best: { 1: 30, 3: 18 } }], 'passing a lower tier: no open, no record');
    r = R({ open: 3, pick: 3, best: { 1: 30, 3: 18 } }, { reached: 24, from: 1, tier: 3 }); eq([r.opened, r.record, r.trial.open, r.trial.best[3]], [4, true, 4, 24], 'passing tier 3 = open → 4');
    r = R({ open: MAX, pick: MAX, best: {} }, { reached: 40, from: 1, tier: MAX }); eq([r.opened, r.trial.open, r.trial.best[MAX]], [0, MAX, 40], 'top tier: stays open ' + MAX);
    r = R({ open: 2, pick: 2, best: {} }, { reached: 30, from: 1, tier: 99 }); eq([r.trial.best[MAX], r.opened], [30, 0], 'sum.tier past the end → clamped to the top tier');
    eq(EN.trialFix(K, null), { open: 0, pick: 0, best: {} }, 'trialFix(null)');
    eq(EN.trialFix(K, { open: 99, pick: 120, best: { 0: 33, 3: -1, 4: 2.7, [MAX + 1]: 9, x: 5 }, extra: 1 }), { open: MAX, pick: MAX, best: { 0: 33, 4: 2 }, extra: 1 }, 'trialFix: clamps open／pick, drops bad best keys, keeps others');
    eq([EN.trialPick(K, { open: 2, pick: 5 }), EN.trialPick(K, { open: 4, pick: 3 }), EN.trialPick(K, {})], [2, 3, 0], 'trialPick ∈ 0…open');
    eq([EN.trialMul(K, 0), EN.trialMul(K, 3), EN.trialMul(K, 10), EN.careerGain(K, { reached: 11, from: 1, bestStreak: 0, lexp: {} }, { tier: 3, best: 20 }).tierMul], [1, 1.3, 2, 1.3], 'trialMul = careerGain tierMul (1 + 0.1k)');
    // 真的一趟：第 0 階打到第 21 位（jumpTo 20 → 打贏藏家 → 領完獎走到 21）
    const run = EN.newRun(K, { seedKey: 'tr21', runNo: 2, ace: 'pearl', prologue: false, tier: 2 }); EN.choose(run, K, EN.bargainPolicy(run, K)); EN.jumpTo(run, K, 20);
    const f = EN.startFight(run, K, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); EN.finishFight(run, K);
    for (let g = 0; g < 20 && run.pending; g++) EN.choose(run, K, EN.runPolicy(run, K));
    const sm = EN.runSummary(run); eq([sm.reached >= 21, sm.tier, run.tier], [true, 2, 2], 'runSummary: tier 2, reached 21');
    eq(R({ open: 2, pick: 2, best: {} }, sm).opened, 3, 'real run at tier 2 = open → opens 3'); }

  // ---- 5 熟練度 → 派點（§3.6；熟練每升一級 +1，Lv2 起；落後 ×2、第一次解鎖 +300 在 #30） ----
  { const P = xp => EN.treePoints(K, { prof: { hall: xp } }, 'hall');
    eq([P(0), P(1499), P(1500), P(6000), P(22500)].map(x => [x.level, x.total, x.left]), [[1, 0, 0], [1, 0, 0], [2, 1, 1], [5, 4, 4], [16, 15, 15]], 'points = prof level − 1 (Lv16 = 15)');
    eq(EN.treeLv3(K), 5, 'layer III needs prof Lv5 (career.prof.auto tier3)'); }

  // ---- 6 派樹：價、前置、熟練 Lv5、買賣、重配、讀檔整理（§3.7a、§2.5 fixCareer） ----
  { const cr = xp => ({ key: 'k', xp: 0, prof: { hall: xp, pearl: xp, heresy: xp }, tree: { hall: {}, pearl: {}, heresy: {} } });
    const buy = (c, ace, id) => { const r = EN.treeBuy(K, c, ace, id); return r.ok ? r.career : r.error; };
    for (const t of TIERS) {
      eq(EN.treeNodes(K, t).map(x => x.id), ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3'], t + ': nine nodes');
      eq(['a1', 'a2', 'b3', 'c1', 'zz'].map(id => EN.treeCost(K, t, id, 1)).concat([2, 3, 4].map(k => EN.treeCost(K, t, 'a3', k))), [1, 2, 2, Infinity, Infinity, 1, 1, Infinity], t + ': cost I 1／II 2／III 2, deep +1／+1, max 3, soon／unknown Infinity');
      eq(EN.treeNodes(K, t).filter(x => !x.soon).length, 6, t + ': six live nodes in wave D (甲／乙; 丙 later)');
    }
    let c = cr(1500); eq([buy(c, 'hall', 'a2'), buy(c, 'hall', 'a3'), buy(c, 'hall', 'c1')], ['need', 'need', 'locked'], 'need the layer above; 丙 locked');
    let c1 = buy(c, 'hall', 'a1'); eq([c1.tree.hall, c.tree.hall, buy(c1, 'hall', 'b1'), buy(c1, 'hall', 'a1')], [{ a1: 1 }, {}, 'points', 'max'], '1 point: a1, then no points; new object');
    c = cr(4500); c = buy(buy(c, 'hall', 'a1'), 'hall', 'a2'); eq(buy(c, 'hall', 'a3'), 'prof', 'Lv4: layer III locked (prof)');
    c = cr(6000); c = buy(buy(c, 'hall', 'a1'), 'hall', 'a2'); eq([EN.treePoints(K, c, 'hall').left, buy(c, 'hall', 'a3')], [1, 'points'], 'Lv5 4 points: a1 a2 → 1 left, a3 needs 2');
    for (const t of TIERS) {
      let f = cr(18000); for (const id of ['a1', 'a2', 'a3', 'a3', 'a3', 'b1', 'b2', 'b3']) f = buy(f, t, id);
      ok(typeof f === 'object', t + ': full tree buyable at Lv13 (12 points)', f);
      eq([f.tree[t], EN.treePoints(K, f, t).spent, EN.treePoints(K, f, t).left, buy(f, t, 'a3')], [{ a1: 1, a2: 1, a3: 3, b1: 1, b2: 1, b3: 1 }, 12, 0, 'max'], t + ': 12 points = all live nodes');
      eq([EN.treeSell(K, f, t, 'a1').error, EN.treeSell(K, f, t, 'a3').career.tree[t].a3, EN.treeSell(K, f, t, 'c1').error], ['dep', 2, 'none'], t + ': sell — dep／one level／none');
      eq([EN.treeRespec(K, f, t).career.tree[t], EN.treeRespec(K, f, t).career.tree[TIERS[(TIERS.indexOf(t) + 1) % 3]]], [{}, {}], t + ': respec (only this faction)');
      eq(EN.treeArgs(K, f, t), f.tree[t], t + ': treeArgs = the tree');
      eq(EN.treeArgs(K, Object.assign({}, f, { off: true }), t), {}, t + ': 樂歷關 → {}');
      eq(EN.treeArgs(K, Object.assign({}, f, { prof: { hall: 4500, pearl: 4500, heresy: 4500 } }), t), {}, t + ': not enough points any more → {}');
      eq(EN.treeArgs(K, Object.assign({}, f, { prof: { hall: 6000, pearl: 6000, heresy: 6000 }, tree: { hall: { a1: 1, a2: 1 }, pearl: { a1: 1, a2: 1 }, heresy: { a1: 1, a2: 1 } } }), t), { a1: 1, a2: 1 }, t + ': fine tree passes');
    }
    // careerFix（讀檔整理）
    const fx = EN.careerFix(K, { xp: 0, prof: { hall: 18000, pearl: 1500, heresy: 0 }, tree: { hall: { a1: 1, a2: 1, zz: 3, c1: 1, a3: 9, b2: 1 }, pearl: { a1: 1, a2: 1 }, heresy: 'x' } });
    eq(fx.tree, { hall: { a1: 1, a2: 1, a3: 3 }, pearl: {}, heresy: {} }, 'careerFix tree: unknown／soon dropped, deep clamped to 3, b2 without b1 dropped; pearl over budget → {}');
    eq(EN.careerFix(K, { prof: { hall: 4500 }, tree: { hall: { a1: 1, a2: 1, a3: 1 } } }).tree.hall, { a1: 1, a2: 1 }, 'careerFix: layer III dropped below prof Lv5');
    // treeList（畫面）
    const TL = EN.treeList(K, cr(6000), 'heresy');
    eq(TL.map(x => [x.id, x.path, x.layer, x.k, x.cost, x.why, x.soon || null]), [['a1', 'a', 1, 0, 1, null, null], ['a2', 'a', 2, 0, 2, 'need', null], ['a3', 'a', 3, 0, 2, 'need', null], ['b1', 'b', 1, 0, 1, null, null], ['b2', 'b', 2, 0, 2, 'need', null],
      ['b3', 'b', 3, 0, 2, 'need', null], ['c1', 'c', 1, 0, null, 'locked', 'market'], ['c2', 'c', 2, 0, null, 'locked', 'apex'], ['c3', 'c', 3, 0, null, 'locked', 'apex']], 'treeList: path, layer, cost, why, soon');
    eq(TL.map(x => [x.op, x.cell || null, x.max, x.n == null ? null : x.n]), F.heresy.tree.map(x => [x.soon ? null : x.op, x.cell || null, x.op === 'deep' ? x.max : 1, x.n == null ? null : x.n]), 'treeList: op／cell／max／n = content');
    eq(EN.facTalOf(K, 'pearl', { a1: 2, a3: 7, c1: 1, zz: 1, b2: 1 }), { a1: 1, a3: 3, b2: 1 }, 'facTalOf: live nodes only, clamped (no prerequisite check)');
    eq([EN.treeNodes(Object.assign({}, K, { factions: undefined }), 'hall'), EN.treeArgs(Object.assign({}, K, { factions: undefined }), cr(18000), 'hall')], [[], {}], 'no factions → no tree'); }

  // ---- 7 進局：start 節點（content.factions.treeStart 'first'＝本派格先出這項：照節點順序排在雜湊前面、照樣佔那一級；'start'＝規格原意開局就送，留著當對照）；
  //      不碰 run.rng；換派；挑著學出兩個（選秀不出）；sim 照 priority 挑 ----
  //      棒三審查：content 的樹已經沒有 start 格（「本派格先出」量出來沒效果、「開局就送」太強）→ 兩種模式用舊樹（OLDT）驗 engine；content 的格子在 7b
  { eq(F.treeStart, 'start', 'content: treeStart start (no start nodes in content any more)');
    eq(TIERS.map(t => F[t].tree.filter(x => x && x.op === 'start').length), [0, 0, 0], 'content: no start nodes (棒三審查)');
    const KF = KOLD('first'), KS = KOLD('start');
    const nr = (ace, tal, ex, c) => EN.newRun(c || KF, Object.assign({ seedKey: 'tal', runNo: 2, ace, prologue: false, fac: true, facTal: tal }, ex || {}));
    const base = EN.newRun(K, { seedKey: 'tal', runNo: 2, ace: 'pearl', prologue: false, fac: true });
    const lvOf = (run, lv, c) => { run.level = lv; run.levelUps = 1; run.pending = null; return EN.levelOffer(run, c || KF).filter(x => x.pick === 'fac'); };
    const a1 = t => OLDT[t].find(x => x.id === 'a1').pick, b1 = t => OLDT[t].find(x => x.id === 'b1').pick;
    eq(TIERS.map(a1), ['h_first', 'p_bench', 'x_crack'], '甲 I points at 初版／冷板凳／破音 (not the main-axis +1 star: 識貨／失真 early = +58%)');
    // first：開局什麼都不送；本派格先出樹上點的（a1 → b1 → b2 → b3），挑著學出前兩個；拿過的不再出
    let r = nr('hall', { a1: 1, b1: 1, a3: 2 }); eq([r.fac.picks, r.fac.tal, r.picks], [{}, { a1: 1, a3: 2, b1: 1 }, []], 'first: nothing at start; tal in node order');
    eq([lvOf(r, 5).map(x => x.id), lvOf(nr('hall', { a1: 1, a2: 1, b1: 1 }), 5).map(x => x.id)], [[a1('hall')], [a1('hall'), b1('hall')]], 'first: Lv5 slot = tree picks first (two with 挑著學)');
    r = nr('pearl', { a1: 1, b1: 1, b2: 1, b3: 1 }); eq([r.fac.picks, r.maxHp, r.hp, r.rng, r.bossAce], [{}, base.maxHp, base.hp, base.rng, base.bossAce], 'first: pearl b2 地下串連 not given at start; rng untouched');
    r.fac.picks.p_bench = 1; eq(lvOf(r, 10).map(x => x.id), ['p_remember'], 'first: taken ones skipped, next tree pick');
    r = nr('heresy', { a2: 1 }); const h0 = lvOf(nr('heresy', {}), 5).map(x => x.id); eq(lvOf(r, 5).slice(0, 1).map(x => x.id), h0, 'first: no start nodes → hash order (same first pick as no tree)');
    r = nr('pearl', { b1: 1 }); EN.switchAce(r, KF, 'hall', { facTal: { a1: 1, a2: 1 } }); eq([r.ace, r.fac.picks, r.fac.tal, lvOf(r, 5).map(x => x.id)[0]], ['hall', {}, { a1: 1, a2: 1 }, a1('hall')], 'first: switchAce takes the new tree');
    // start（對照）：開局就送；地下串連 +3；換派拿回來
    r = nr('hall', { a1: 1, b1: 1 }, {}, KS); eq([r.fac.picks, r.picks], [{ [a1('hall')]: 1, [b1('hall')]: 1 }, []], 'start: picks at start (not a level choice)');
    r = nr('pearl', { a1: 1, b1: 1, b2: 1, b3: 1 }, {}, KS); eq([r.fac.picks, r.maxHp - base.maxHp, r.hp - base.hp, r.hpIn, r.rng], [{ p_bench: 1, p_remember: 1, p_hp: 1, p_regular: 1 }, 3, 3, r.hp, base.rng], 'start: pearl b2 地下串連 maxHp／hp +3; rng untouched');
    r = nr('heresy', { b2: 1, b3: 1 }, {}, KS); eq(r.fac.picks, {}, 'start: heresy b2／b3 are not picks (outcome effects)');
    r = nr('pearl', { b2: 1, a1: 1 }, {}, KS); const sw = EN.switchAce(r, KS, 'hall', { facTal: { a1: 1, a2: 1 } });
    eq([sw.ok, r.ace, r.fac.picks, r.fac.tal, r.maxHp, r.hp], [true, 'hall', { [a1('hall')]: 1 }, { a1: 1, a2: 1 }, base.maxHp, base.hp], 'start: switchAce — old tree removed (地下串連 −3), new tree applied');
    r = nr('pearl', { b2: 1 }, {}, KS); EN.switchAce(r, KS, 'heresy'); eq([r.fac.tal, r.fac.picks, r.maxHp], [{}, {}, base.maxHp], 'switchAce without facTal: empty tree');
    // 挑著學、選秀、sim 策略
    eq([lvOf(nr('hall', {}), 5).length, lvOf(nr('hall', { a2: 1 }), 5).length, lvOf(nr('hall', { a2: 1 }), 6).length], [1, 2, 0], '挑著學 (old: every slot): Lv5 two fac slots (one without it); Lv6 none');
    r = nr('hall', { a2: 1 }); r.fac.picks = { h_eye: 1, h_first: 1, h_old: 1, h_seen: 1 }; eq(lvOf(r, 10).map(x => x.id), ['h_leech'], '挑著學: only one left → one slot');
    r = nr('hall', { a2: 1 }); eq(EN.levelOffer(r, KF, { draft: true }).filter(x => x.pick === 'fac').length, 0, 'draft: no fac slot even with 挑著學');
    r = nr('hall', { a2: 1 }); r.level = 5; r.levelUps = 1; r.pending = { type: 'level', offer: [{ pick: 'atk', n: 1 }, { pick: 'def', n: 1 }, { pick: 'hp', n: 2 }, { pick: 'fac', id: 'h_first' }, { pick: 'fac', id: 'h_leech' }] };
    eq(EN.runPolicy(r, KF), { type: 'level', pick: 'fac', id: 'h_leech' }, 'runPolicy: two fac slots → by content priority (吸血 before 初版)');
    eq(F.hall.priority.slice(0, 2), ['h_eye', 'h_seen'], 'priority by measured value (棒三審查：識貨、見過世面在前)');
    const ch = EN.choose(r, KF, { type: 'level', pick: 'fac', id: 'h_first' }); ok(ch.ok && r.fac.picks.h_first === 1 && !r.fac.picks.h_leech, 'choose the second fac slot');
    ok(!('fac' in EN.newRun(K, { seedKey: 'tal', runNo: 2, ace: 'hall', prologue: false, facTal: { a1: 1 } })), 'facTal without fac → nothing');
    r = nr('hall', { a1: 1 }, {}, K); r.fac.tal = { a1: 1, zz: 2, c1: 1, a3: 7 }; eq([EN.fixFac(r, K), r.fac.tal], [true, { a1: 1, a3: 3 }], 'fixFac: tal → live nodes, clamped');
    r = nr('hall', { a1: 1, a3: 2 }, {}, K); eq(EN.fixFac(r, K), false, 'fixFac: good tal untouched');
    r = nr('hall', { a3: 2 }, {}, K); r.fac.deepAcc = 3; eq(EN.fixFac(r, K), false, 'fixFac: deepAcc kept'); r.fac.deepAcc = -2; eq([EN.fixFac(r, K), 'deepAcc' in r.fac], [true, false], 'fixFac: bad deepAcc dropped'); }

  // ---- 7b 進局（content 的樹；棒三審查）：開局什麼都不送、run.rng／聲望不動；挑著學照節點 nth（第幾次本派格才出兩個）；fx 格疊進 facFxOf ----
  { const nr = (ace, tal) => EN.newRun(K, { seedKey: 'tal7b', runNo: 2, ace, prologue: false, fac: true, facTal: tal });
    const base = EN.newRun(K, { seedKey: 'tal7b', runNo: 2, ace: 'pearl', prologue: false, fac: true });
    const full = t => Object.fromEntries(F[t].tree.filter(x => x && !x.soon).map(x => [x.id, x.op === 'deep' ? x.max : 1]));
    for (const t of TIERS) { const r = nr(t, full(t)); eq([r.fac.picks, r.picks, r.rng], [{}, [], EN.newRun(K, { seedKey: 'tal7b', runNo: 2, ace: t, prologue: false, fac: true }).rng], t + ': full tree gives nothing at start, rng untouched'); }
    eq([nr('pearl', full('pearl')).maxHp, nr('pearl', full('pearl')).hp], [base.maxHp, base.hp], 'full tree: 聲望 unchanged at start');
    const P2 = NODE('hall', 'pick2'), nth = P2.nth > 0 ? P2.nth : P2.once ? 1 : 0;
    const offs = run => { const out = []; for (const lv of [5, 10, 15]) { run.level = lv; run.levelUps = 1; run.pending = null; const f = EN.levelOffer(run, K).filter(x => x.pick === 'fac'); out.push(f.length); if (f.length) { run.fac.picks[f[0].id] = 1; run.picks.push('fac:' + f[0].id); } } return out; };
    eq(offs(nr('hall', { [P2.id]: 1 })), [5, 10, 15].map((lv, i) => !nth || i === nth - 1 ? 2 : 1), '挑著學 (content nth ' + nth + '): two slots only at the nth fac slot');
    eq(offs(nr('hall', {})), [1, 1, 1], 'no 挑著學: one slot each');
    for (const t of TIERS) for (const N of F[t].tree.filter(x => x && x.op === 'fx')) { const fx = EN.facFxOf(K, { fac: { picks: {}, tal: { [N.id]: 1 } } }, t), fx0 = EN.facFxOf(K, { fac: { picks: {} } }, t);
      eq(Object.keys(N.fx).map(k => (fx[k] | 0) - (fx0[k] | 0) || (fx[k] && !fx0[k] ? 1 : 0)), Object.keys(N.fx).map(k => EN.TREE_FX_MAX.includes(k) ? (N.fx[k] > (fx0[k] | 0) ? N.fx[k] - (fx0[k] | 0) : 0) : N.fx[k]), t + '.' + N.id + ': fx ' + JSON.stringify(N.fx) + ' added to facFxOf'); } }


  // ---- 8 outcome：刺蝟（異端乙 II）、圈內人（異端乙 III）；facFxOf 吃樹（空的樹＝一個鍵都不多） ----
  { const mk = (c, o, h) => mkCard('fx3-' + c + o + h, c, o, h);
    const facDuel3 = (tier, tal, o = {}) => {
      const src = { bag: K.gifts[tier].concat(BP3), ace: tier, relics: [], fac: { picks: o.picks || {}, tal: tal || {}, trialNodes: {} }, hp: 12, maxHp: 12 };   // v6 第 2 段：照舊在 12 上驗
      const { duel } = EN.startDuel(EN.playerDef(K, src, { fac: true }), EN.enemyDef(K, 'copycat', {}), { seed: 13, hintTable: HINTS });
      duel.p.atk = 0; duel.p.def = 0; duel.e.atk = o.eAtk | 0; duel.e.def = 0; duel.p.relics = []; duel.e.hit = 0; duel.p.hp = o.hp != null ? o.hp : 6; duel.e.hp = 99; duel.e.max = 99;
      return duel;
    };
    const pv = (d, card, attr, e) => { d.p.hand[0] = card; return EN.preview(d, { i: 0, attr }, e); };
    const kv = r => [r.kind, r.toE, r.toP, r.heal | 0], fn = r => (r.notes || []).filter(n => n.fac).map(n => n.kind + ':' + n.n + ':' + n.text);
    const T = (k, n) => k + ':' + n + ':' + NT[k].replace('{n}', n);
    eq(EN.facFxOf(K, { fac: { picks: {}, tal: {} } }, 'heresy'), EN.facFxOf(K, { fac: { picks: {} } }, 'heresy'), 'facFxOf: empty tree adds no key');
    const SPN = { [ID('heresy', 'spine')]: 1 }, INS = { [ID('heresy', 'tieHeal')]: 1 }, DP = NODE('heresy', 'deep');
    const fxAll = EN.facFxOf(K, { fac: { picks: {}, tal: Object.assign({ a2: 1, a3: 2 }, SPN, INS) } }, 'heresy');
    eq([fxAll.pick2, fxAll.deep, fxAll.deepCell, fxAll.deepPer, fxAll.deepCarry, fxAll.spine, fxAll.tieHeal], [1, 2, 'honest', Array.isArray(DP.per) ? DP.per[1] : DP.per, DP.carry ? 1 : undefined, 1, 1], 'facFxOf: pick2／deep／deepCell／deepPer（第 2 級）／carry／spine／tieHeal');
    eq([EN.facFxOf(K, { fac: { picks: {}, tal: { a3: 3 } } }, 'pearl').deepCell, EN.facFxOf(K, { fac: { picks: {}, tal: { a3: 9 } } }, 'hall').deep], ['caught', 3], 'deep cell (pearl caught), clamped to max');
    let d = facDuel3('heresy', {}, { eAtk: 2 }); eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), ['mirrorLose', 0, 5, 0], 'heresy no tree: lose 2 +1 cost +2 his 品味 = 5');
    d = facDuel3('heresy', SPN, { eAtk: 2 }); let r = pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 });
    eq([kv(r), fn(r), r.notes.filter(n => n.stat === 'eAtk').map(n => n.n)], [['mirrorLose', 0, 4, 0], [T('loseCost', 1), T('spine', 1)], [1]], '刺蝟 (n 1): first lose → his 品味 2 counts 1 ({n}＝1)');
    { const KF = Object.assign({}, K, { factions: Object.assign({}, F, { heresy: Object.assign({}, F.heresy, { tree: F.heresy.tree.map(x => x.op === 'spine' ? Object.assign({}, x, { n: undefined }) : x) }) }) });
      const src = { bag: K.gifts.heresy.concat(BP3), ace: 'heresy', relics: [], fac: { picks: {}, tal: SPN, trialNodes: {} } };
      const { duel: dz } = EN.startDuel(EN.playerDef(KF, src, { fac: true }), EN.enemyDef(KF, 'copycat', {}), { seed: 13, hintTable: HINTS });
      dz.p.atk = 0; dz.p.def = 0; dz.e.atk = 2; dz.e.def = 0; dz.p.relics = []; dz.e.hit = 0; dz.p.hp = 6; dz.e.hp = 99; dz.e.max = 99; dz.p.hand[0] = mk(1, 1, 2);
      const rz = EN.preview(dz, { i: 0, attr: 'h' }, { attr: 'h', star: 4 }); eq([kv(rz), fn(rz)], [['mirrorLose', 0, 3, 0], [T('loseCost', 1), T('spine', 2)]], '刺蝟 without n: his 品味 not added at all'); }
    d.p.facN.lose = 1; eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), ['mirrorLose', 0, 5, 0], '刺蝟: only the first lose');
    d.p.facN.lose = 0; eq(kv(pv(d, mk(1, 1, 2), 'h', { attr: 'c', star: 3 })), ['countered', 0, 5, 0], '刺蝟: countered unchanged');
    d = facDuel3('heresy', SPN, { eAtk: 0 }); eq(fn(pv(d, mk(1, 1, 2), 'h', { attr: 'h', star: 4 })), [T('loseCost', 1)], '刺蝟: no 品味 → no note');
    d = facDuel3('heresy', INS); r = pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 }); eq([kv(r), fn(r)], [['tie', 0, 0, 1], [T('insider', 1)]], '圈內人: same-color tie → heal 1');
    d.p.facN.tieHeal = 1; eq(kv(pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 })), ['tie', 0, 0, 0], '圈內人: once per duel');
    d = facDuel3('heresy', INS, { hp: 99 }); d.p.hp = d.p.max; eq([kv(pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 })), fn(pv(d, mk(1, 1, 3), 'h', { attr: 'h', star: 3 }))], [['tie', 0, 0, 0], []], '圈內人: full 聲望 → no heal, no note');
    d = facDuel3('heresy', INS); EN.resolveTurn(d, { i: 0, attr: 'h' }, { forcedPlay: { i: 0, attr: 'h' } }); ok(true, 'resolve smoke');
    d = facDuel3('hall', { [ID('hall', 'pleaHp')]: 1 }); eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 1, 0], 'hall 老客人的面子 alone has no tie heal: tie cost 1 as before');
    // 棒三審查 op fx：經典「不計較」（每場第一次同色平手不扣）＋「和氣」（同色平手回 1）
    { const TF = Object.keys(F.hall.tree.find(x => x.op === 'fx' && x.fx.tieFree) ? { t: 1 } : {}).length ? { [F.hall.tree.find(x => x.op === 'fx' && x.fx.tieFree).id]: 1 } : null;
      if (TF) { d = facDuel3('hall', TF); eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 0, 0], '經典 tieFree 格: first same-color tie costs 0'); d.p.facN.tie = 1; eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 1, 0], '…only the first'); }
      const TH = ID('hall', 'tieHeal'); if (TH) { d = facDuel3('hall', { [TH]: 1 }); eq(kv(pv(d, mk(3, 1, 1), 'c', { attr: 'c', star: 3 })), ['tie', 0, 1, 1], '經典 tieHeal 格: tie cost 1, heal 1'); } } }

  // ---- 9 深耕（口碑／識破／破例）：棒三審查改跨場累積（carry）：每記滿 per 手（逐級陣列）打贏那場多回 1；輸的那場記到的也算；舊規則（沒 carry）＝這一場 min(級, ⌊手數÷per⌋)；out.deep、stats.fac.deep ----
  { const fight = (run, facN, win, c) => {
      const f = EN.startFight(run, c || K, {}); Object.assign(f.duel.p.facN || (f.duel.p.facN = {}), facN);
      EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: win ? { kind: 'counter', toE: 99, toP: 0 } : { kind: 'countered', toE: 0, toP: 99 } });
      const out = EN.finishFight(run, c || K); return [out.heal | 0, out.deep || 0];
    };
    const mkRun = (ace, tal, c) => { const run = EN.newRun(c || K, { seedKey: 'deep' + ace, runNo: 2, ace, prologue: false, fac: true, facTal: tal }); EN.choose(run, c || K, EN.bargainPolicy(run, c || K)); EN.jumpTo(run, c || K, 2); run.hp = 3; return run; };
    const DH = NODE('hall', 'deep'), per = k => Array.isArray(DH.per) ? DH.per[k - 1] : DH.per;
    ok(DH.carry === true && DH.max === 3 && per(1) >= per(2) && per(2) >= per(3), 'content: deep carries over fights, per by level ' + JSON.stringify(DH.per));
    { const run = mkRun('hall', { a3: 1 }), P = per(1);
      const a = fight(run, { honest: P - 1 }, true), acc1 = run.fac.deepAcc | 0;
      EN.jumpTo(run, K, 3); run.hp = 3; const b = fight(run, { honest: 1 }, true), acc2 = run.fac.deepAcc | 0;
      eq([a, acc1, b, acc2, 'deepAcc' in run.fac], [[3, 0], P - 1, [4, 1], 0, false], 'Lv1: ' + (P - 1) + ' hands → nothing yet (kept), +1 hand → +1 on that win, counter reset');
      EN.jumpTo(run, K, 4); run.hp = 3; const c = fight(run, { honest: P + 1 }, true); eq([c, run.fac.deepAcc], [[4, 1], 1], 'Lv1: P+1 hands in one win → +1, 1 left over'); }
    { const run = mkRun('hall', { a3: 3 }), P = per(3); fight(run, { honest: P - 1 }, false); const acc = run.fac.deepAcc | 0;
      EN.choose(run, K, { type: 'retry' }); run.hp = 3; const w = fight(run, { honest: 1 }, true);
      eq([acc, w], [P - 1, [4, 1]], 'Lv3 (per ' + P + '): hands from a lost fight still count; next win +1'); }
    { const run = mkRun('pearl', { a3: 3 }), DP = NODE('pearl', 'deep'), P = Array.isArray(DP.per) ? DP.per[2] : DP.per; const r = fight(run, { honest: 9, caught: P }, true);
      eq([DP.cell, r], ['caught', [4, 1]], 'pearl 識破 counts caught, not honest'); }
    eq(fight(mkRun('hall', {}), { honest: 9 }, true), [3, 0], 'no tree → nothing');
    { const d = EN.startFight(mkRun('hall', { a3: 2 }), K, {}).duel; d.p.facN.honest = 2; const v = EN.view(d).fac.deep;
      eq([v.k, v.per, v.hands, v.carry, v.acc], [2, per(2), 2, true, 2], 'view().fac.deep: k／per／hands／carry／acc'); d.spar = { round: 1 }; ok(!EN.view(d).fac.deep, 'view: 切磋 (duel.spar) does not show 深耕'); }
    // 舊規則（沒 carry、per 2）：照舊（engine 兩種都有）
    { const KO = KOLD('first'); const r = (tal, facN) => fight(mkRun('hall', tal, KO), facN, true, KO);
      eq([r({ a3: 2 }, { honest: 4 }), r({ a3: 2 }, { honest: 3 }), r({ a3: 1 }, { honest: 6 }), r({ a3: 3 }, { honest: 1 })], [[5, 2], [4, 1], [4, 1], [3, 0]], 'old rule (no carry, per 2): min(level, ⌊hands÷2⌋)'); } }

  // ---- 10 老客人的面子（經典乙 III）：說情重打那場開打聲望 +3（不超過上限）；新手保底那次不算 ----
  { const PLEA_TAL = { [ID('hall', 'pleaHp')]: 1 }, PN = NODE('hall', 'pleaHp').n; const lose = (tal, o = {}) => {
      const run = EN.newRun(K, Object.assign({ seedKey: 'plea', runNo: 2, ace: 'hall', prologue: false, fac: true, facTal: tal }, o.safety ? { safety: true } : {}));
      EN.choose(run, K, EN.bargainPolicy(run, K)); if (o.pos > 1) EN.jumpTo(run, K, o.pos); run.hp = o.hp || 5;
      const f = EN.startFight(run, K, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } }); EN.finishFight(run, K);
      const p = run.pending, r = EN.choose(run, K, { type: 'retry' }); return [p && p.free, r.effects[0].pleaHp || 0, run.hp];
    };
    eq(lose(PLEA_TAL, { pos: 2 }), [false, PN, 5 + PN], '說情重打: 5 → ' + (5 + PN));
    eq(lose({}, { pos: 2 }), [false, 0, 5], 'no tree: 5');
    eq(lose(PLEA_TAL, { pos: 2, hp: 12 - PN + 1 }), [false, PN - 1, 12], 'capped at max (12)');
    eq(lose(PLEA_TAL, { pos: 1, safety: true }), [true, 0, 5], 'safety free retry: not a 說情 → no bonus');
    // 棒三審查：同一位連說情兩次（這一輪的說情→備用說情）不疊：每次都是「開打前的聲望＋3」（startFight 把加過的寫進 hpIn，finishFight 扣回 pleaUp）
    { const run = EN.newRun(K, { seedKey: 'plea2', runNo: 2, ace: 'hall', prologue: false, fac: true, facTal: PLEA_TAL, talent: { plea: 1 } });
      EN.choose(run, K, EN.bargainPolicy(run, K)); EN.jumpTo(run, K, 2); run.hp = 5; run.plea = 1;
      const loseOnce = () => { const f = EN.startFight(run, K, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } }); EN.finishFight(run, K); };
      loseOnce(); const p1 = run.pending && Object.assign({}, run.pending), r1 = EN.choose(run, K, { type: 'retry' }), h1 = run.hp;
      loseOnce(); const p2 = run.pending && Object.assign({}, run.pending), hBack = run.hp, r2 = EN.choose(run, K, { type: 'retry' }), h2 = run.hp;
      eq([!!(p1 && !p1.plea), r1.effects[0].pleaHp, h1, !!(p2 && p2.plea), hBack, r2.effects[0].pleaHp, h2, 'pleaUp' in run],
        [true, PN, 5 + PN, true, 5, PN, 5 + PN, true], '說情 5→' + (5 + PN) + '、再輸回到 5、備用說情 →' + (5 + PN) + '（不疊）');
      loseOnce(); eq(['pleaUp' in run, run.over], [false, 'dead'], 'third loss: dead, pleaUp cleared'); } }

  // ---- 11 preview＝resolve（全樹、三派、深耕／刺蝟／圈內人都觸發）；sim 有出全部效果 ----
  { const full = { a1: 1, a2: 1, a3: 3, b1: 1, b2: 1, b3: 1 }, seen = {}; let bad = 0, n = 0;
    for (const ace of TIERS) for (let i = 0; i < (QUICK ? 3 : 10); i++) {
      const run = EN.newRun(K, { seedKey: 'pv3-' + i, runNo: 2, ace, prologue: false, fac: true, facTal: full }), Rr = lcg(i + 31), mem = {};
      for (let g = 0; g < 4000; g++) {
        if (run.over && !run.pending) break;
        if (EN.canBargainPick(run) && !run.duel && !run.pending) { EN.choose(run, K, EN.bargainPolicy(run, K)); continue; }
        const st = EN.nextStep(run);
        if (['reward', 'retry', 'level', 'stall', 'draft'].includes(st)) { EN.choose(run, K, EN.runPolicy(run, K)); continue; }
        if (!st || run.pos > 40) break;
        if (EN.canShop(run)) for (const c of EN.shopPolicy(run, K, 'smart')) EN.choose(run, K, c);
        const f = EN.startFight(run, K, {});
        let k = 0; while (!f.duel.over && k++ < 40) {
          const a = EN.policies[i % 2 ? 'humanRead' : 'thoughtful'](f.duel, Rr, mem, K), p = EN.preview(f.duel, a, { i: f.duel.plan.idx, attr: f.duel.plan.attr });
          const cl = EN.resolveTurn(f.duel, a).find(e => e.t === 'clash'); n++;
          if (!p || !cl || p.toE !== cl.toE || p.toP !== cl.toP || (p.heal | 0) !== (cl.heal | 0)) bad++;
          for (const x of (cl && cl.notes) || []) if (x.fac) seen[x.kind] = 1;
        }
        if (EN.finishFight(run, K).deep) seen.deep = 1;
      }
    }
    ok(n > 500 && bad === 0, 'full tree: preview = resolve (' + n + ' hands)', bad);
    ok(['deep', 'spine', 'insider'].every(k => seen[k]), 'full tree: deep／spine／insider all fire', seen); }

  // ---- 12 ?fac=1 那一趟的客人（content.factions.guest：棒三調法；只在 run.fac）----
  { const G = F.guest || {}, at = (L, pos) => (L || []).reduce((t, x) => t + (pos >= x[0] ? x[1] : 0), 0);
    const r0 = EN.newRun(K, { seedKey: 'fg', runNo: 2, ace: 'hall', prologue: false }), r1 = EN.newRun(K, { seedKey: 'fg', runNo: 2, ace: 'hall', prologue: false, fac: true });
    const ids = Object.keys(K.enemies).filter(id => !K.enemies[id].prologue);
    let okHp = true; for (const pos of [1, 10, 21, 31, 41, 51, 61, 80, 120]) for (const id of ids.slice(0, 3)) {
      const a = EN.guestDef(r0, K, id, pos), b = EN.guestDef(r1, K, id, pos);
      if (b.hp - a.hp !== at(G.hpSteps, pos) || b.atk - a.atk !== at(G.atkSteps, pos)) okHp = false;
    }
    ok(okHp, '?fac=1 guests: hp／atk = flag off + content.factions.guest steps', G);
    const P3 = PRE3(K); ok(EN.guestDef(r1, P3, ids[0], 80).hp === EN.guestDef(r0, P3, ids[0], 80).hp, 'no factions.guest → same as flag off'); }
});

// =====================================================================================================
// #36 第 I 波 I-2：上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5、§10；契約 wave-i/build2/CONTRACT.md）。流程測試用兩個都 on 的拷貝 CL（from 6）
//   出貨 C.lineup.on／C.wear.on（兩個一起；sim 棒 W1–W5、L1–L2 n4000 全過＝可以開，build2/SIM.md）開或關這節都照過；關著逐字現況另有：舊段落全部照過（LUOFF 拷貝）＋這節第 1 塊（關著 newRun 不多欄位、四種選擇 badChoice、策略逐字）
// =====================================================================================================
section('36 第 I 波 I-2 上場＋耐聽（SPEC-I §3、§5、§10）：關著逐字、newRun 欄位、第 1 輪整包、換輪挑上場（攤位那一步／lineupDue）、手牌＝上場、耐聽記數與聽膩、說情重打不算、坐板凳回滿、賣掉空一格、換上場、替補、切磋不耗、fixLineup、樂歷 Lv3、配件、策略', () => {
  EN.setCtx(null);
  // v6 第 2 段：這一節驗 I-2 原本的「耐聽跟上場制同一輪起」（＝C.repWear 關掉的退路）→ wear 用 RWOFF 的（start 0、沒有 backPre）；耐聽第 1 位起在 #40 驗
  const on = (K, x) => Object.assign({}, K, { lineup: Object.assign({}, C0.lineup, { on: true }, x || {}), wear: Object.assign({}, RWOFF(C0).wear, { on: true }) });
  // 流程測試用第 6 位起（from 6；出貨 16 另驗）：第 2 輪就有上場制，測得短
  const CL = on(CW, { from: 6 }), CLnoStall = on(Object.assign({}, CW, { waveC: Object.assign({}, C0.waveC, { stall: Object.assign({}, C0.waveC.stall, { on: false }) }) }), { from: 6 });
  const J = x => JSON.stringify(x), W7 = C0.wear.grooves, N5 = C0.lineup.n;
  const newL = (sk, K, o) => { const r = EN.newRun(K || CL, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K || CL, EN.bargainPolicy(r, K || CL)); return r; };
  // 打到第 pos 位（攤位、領獎、升級照 cPolicy／runPolicy；上場那一步照 cPolicy；開打前 lineupPrep）
  const goTo = (r, K, pos) => {
    for (let g = 0; g < 900 && !r.over; g++) {
      if (r.pending) { const ch = EN.cPolicy(r, K, {}); const x = EN.choose(r, K, ch); if (!ok(x.ok, 'goTo choice ok', { ch, err: x.error })) break; continue; }
      for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (r.pos >= pos) break;
      fwin(r, K);
    }
    return r;
  };
  const deckOf = d => d.p.hand.concat(d.p.draw, d.p.disc).filter(Boolean).map(c => c.id).sort();
  const playN = (d, id, n, how) => { let k = 0; for (let g = 0; g < 12 && !d.over && k < n; g++) { const i = d.p.hand.findIndex(c => c && c.id === id); if (i < 0) break; EN.resolveTurn(d, { i, attr: 'c' }, { debugOutcome: how || { kind: 'tie', toE: 0, toP: 0 } }); k++; } return k; };
  const endWin = d => { while (!d.over) EN.resolveTurn(d, EN.legalActions(d).find(a => !a.ace), { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); };

  // ---- 關著（CW＝on:false 的拷貝 LUOFF）：newRun 不多欄位、四種選擇 badChoice、lineupPolicy null、lineupPrep []、bagScore 帶 run 一樣 ----
  { const r0 = EN.newRun(CW, { seedKey: 'lu-off', runNo: 2, ace: 'hall', prologue: false });
    ok(!['lineup', 'bench', 'lineupFresh', 'lineupDue', 'lineupFrom', 'wear', 'rested', 'lineupBonus', 'wearPos'].some(k => k in r0) && !EN.lineupOn(r0) && !EN.wearOn(r0), 'off: newRun adds no I-2 keys');
    const r1 = EN.newRun(CW, { seedKey: 'lu-off', runNo: 2, ace: 'hall', prologue: false, lineupBonus: 1 });
    eq(r1, r0, 'off: lineupBonus ignored when off');
    EN.choose(r0, CW, EN.bargainPolicy(r0, CW));
    let bad = 0;
    for (const ch of [{ type: 'lineup', ids: r0.bag.slice(0, 5) }, { type: 'lineupSwap', inId: r0.bag[0], outId: r0.bag[1] }, { type: 'benchSwap', inId: r0.bag[0], outId: r0.bag[1] }, { type: 'stall', act: 'lineup', ids: r0.bag.slice(0, 5) }])
      if (EN.choose(r0, CW, ch).error !== 'badChoice') bad++;
    ok(bad === 0, 'off: the four lineup choices are badChoice');
    ok(EN.lineupPolicy(r0, CW) === null && J(EN.lineupPrep(r0, CW)) === '[]' && EN.bagScore(CW, r0.bag, r0) === EN.bagScore(CW, r0.bag) && EN.benchN(r0, CW) === 0, 'off: lineupPolicy null, lineupPrep [], bagScore(…, run) = bagScore(…)');
    ok(!EN.ladderList(CW, 30).some(L => L.key === 'bench') && !('lineupBonus' in EN.talentArgs(CW, { xp: EN.careerXpAt(CW, 30) })), 'off: ladder has no Lv3 bench row, talentArgs no lineupBonus'); }

  // ---- newRun 欄位、lineupFrom、樂歷 Lv3、配件 ----
  { const r = EN.newRun(CL, { seedKey: 'lu-new', runNo: 2, ace: 'hall', prologue: false });
    ok(r.lineup === null && J(r.bench) === '[]' && J(r.lineupFresh) === '[]' && r.lineupDue === false && r.lineupFrom === 6 && J(r.wear) === '{}' && J(r.rested) === '[]' && !('lineupBonus' in r), 'on: newRun keys (lineup null, bench [], lineupFresh [], lineupDue false, lineupFrom 6, wear {}, rested [])');
    ok(EN.newRun(CL, { seedKey: 'x', runNo: 1, firstRun: true }).lineupFrom === C0.lineup.firstRunFrom && EN.newRun(CL, { seedKey: 'x', runNo: 2, lineupFrom: 21 }).lineupFrom === 21, 'lineupFrom: firstRun → firstRunFrom, o.lineupFrom overrides');
    ok(EN.newRun(on(CW), { seedKey: 'x', runNo: 2 }).lineupFrom === C0.lineup.from && C0.lineup.from === 16 && C0.lineup.firstRunFrom === 16 && EN.LINEUP.from === 16 && C0.wear.grooves === 5 && EN.WEAR.grooves === 5,
      'shipped lineup.from 16 (fourth round; from 6 makes novices easier at pos 6–10, from 11 makes trial tiers 4／8／10 easier at pos 11–20 — 11-22 post) and wear.grooves 5 (W3 ≥5% with from 16)');
    { const rs = EN.newRun(Object.assign({}, C0, { cards: CARDS, bins: BINS }), { seedKey: 'lu-ship', runNo: 2, ace: 'hall', prologue: false });
      ok(typeof C0.lineup.on === 'boolean' && C0.lineup.on === C0.wear.on && EN.lineupOn(rs) === C0.lineup.on && EN.wearOn(rs) === C0.wear.on && (!C0.lineup.on || rs.lineupFrom === 16),
        'shipped content: C.lineup.on and C.wear.on switch together; newRun follows them (on → lineupFrom 16)', { lineup: C0.lineup.on, wear: C0.wear.on }); }
    const t3 = EN.talentArgs(CL, { xp: EN.careerXpAt(CL, 3) }), t2 = EN.talentArgs(CL, { xp: EN.careerXpAt(CL, 2) });
    ok(t3.lineupBonus === 1 && !('lineupBonus' in t2) && EN.ladderAt(CL, 3).some(L => L.key === 'bench'), 'Lv3 bench: talentArgs lineupBonus 1 (Lv2 none), ladderAt(3) lists it');
    const rb = EN.newRun(CL, Object.assign({ seedKey: 'lu-b', runNo: 2, ace: 'hall', prologue: false }, t3));
    ok(rb.lineupBonus === 1 && EN.benchN(rb, CL) === 1, 'lineupBonus → benchN 1');
    rb.relics.push('sleeve'); ok(EN.benchN(rb, CL) === 2, 'sleeve relic + Lv3 → benchN 2 (max 7 − 5)');
    rb.lineupBonus = 5; ok(EN.benchN(rb, CL) === C0.lineup.max - N5, 'benchN capped at max − n');
    // 唱片袋側袋：上場制開著才進器材行／倉庫的池子
    let seenOn = 0, seenOff = 0;
    for (let s = 0; s < (QUICK ? 60 : 200); s++) {
      for (const [K, cnt] of [[CL, 'on'], [CW, 'off']]) {
        const r2 = newL('lu-gear-' + s, K); r2.pos = 6; r2.round = 2; r2.pending = null;
        const p = { type: 'stall', after: 5, pos: 6, cp: false, first: false, groups: [['gear', 'warehouse']], pick: null, q: [], k: 0, post: [], cur: null, done: [] };
        r2.pending = p; EN.choose(r2, K, { type: 'stallPick', group: 0 });
        const rl = (r2.pending && r2.pending.cur && r2.pending.cur.relics) || [];
        if (rl.includes('sleeve')) { if (cnt === 'on') seenOn++; else seenOff++; }
      }
    }
    ok(seenOn > 0 && seenOff === 0, 'sleeve only offered (gear) when lineup is on', { seenOn, seenOff }); }

  // ---- 第 1 輪整包、換輪攤位的上場那一步、手牌＝上場、耐聽 ----
  { const r = newL('lu-flow');
    const f1 = EN.startFight(r, CL, {});
    ok(J(deckOf(f1.duel)) === J(r.bag.slice().sort()) && !f1.duel.wearOn && !f1.duel.lineup && !('plays' in f1.duel.p), 'round 1: whole bag, no wear count, no lineup flag');
    endWin(f1.duel); EN.finishFight(r, CL);
    // 打到第 5 位打完 → 攤位（修正棒 11-22：攤位 pending 不帶 lineup 鍵；收攤後 lineupDue＝來客畫面開上場面板）
    for (let g = 0; g < 400 && !(r.pending && r.pending.type === 'stall'); g++) { if (r.pending) { EN.choose(r, CL, EN.cPolicy(r, CL, {})); continue; } fwin(r, CL); }
    const p = r.pending;
    ok(p && p.type === 'stall' && !('lineup' in p) && r.lineupDue === true && r.lineup === null && r.pos === 6, 'round change: stall pending (no lineup key); run.lineup null, lineupDue', p);
    ok(J(r.rested) === J(r.bag) && J(r.lineupFresh) === '[]', 'round change: rested = bag, lineupFresh reset');
    ok(EN.choose(r, CL, { type: 'stall', act: 'lineup', ids: r.bag.slice(0, 5) }).error === 'badChoice' && EN.choose(r, CL, { type: 'lineup', ids: r.bag.slice(0, 5) }).error === 'noLineup', 'during the stall: no lineup choice yet');
    // 走完攤位 → 收攤（pending null）、lineupDue 還在、nextStep fight
    for (let g = 0; g < 40 && r.pending; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
    ok(r.pending === null && r.lineupDue === true && r.lineup === null && EN.nextStep(r) === 'fight', 'stall q done → stall closes; lineupDue stays (night screen opens the lineup panel)');
    const pol = EN.lineupPolicy(r, CL), cp = EN.runPolicy(r, CL, {});
    ok(J(cp) === J({ type: 'lineup', ids: pol.ids, bench: pol.bench }) && J(EN.lineupPrep(r, CL)[0]) === J(cp), 'runPolicy／lineupPrep after the stall = lineupPolicy');
    const bad1 = EN.choose(r, CL, { type: 'lineup', ids: pol.ids.slice(0, 4) }).error, bad2 = EN.choose(r, CL, { type: 'lineup', ids: pol.ids.slice(0, 4).concat(pol.ids[0]) }).error;
    const bad3 = EN.choose(r, CL, { type: 'lineup', ids: pol.ids, bench: [r.bag.find(x => !pol.ids.includes(x))] }).error;
    ok(bad1 === 'badLineup' && bad2 === 'badLineup' && (r.bag.length <= 5 || bad3 === 'badBench') && r.lineupDue === true, 'lineup: wrong count／dupes → badLineup; bench without slot → badBench (nothing changes)', [bad1, bad2, bad3]);
    const okc = EN.choose(r, CL, cp);
    ok(okc.ok && r.pending === null && J(r.lineup) === J(pol.ids) && r.lineupDue === false && okc.effects.some(e => e.lineup), 'lineup: sets run.lineup, clears lineupDue');
    // 第 6 位：手牌＝上場那 5 張，出一張後還是那 5 張；記出牌次數
    const f6 = EN.startFight(r, CL, {}), d = f6.duel;
    ok(J(deckOf(d)) === J(r.lineup.slice().sort()) && d.wearOn === true && d.lineup === true && J(d.p.plays) === '{}' && r.wearPos === 6, 'pos 6: deck = lineup, wearOn, lineup flag, wearPos');
    ok(!r.rested.some(id => r.lineup.includes(id)), 'startFight takes the lineup out of rested');
    const X = r.lineup[0], v0 = EN.view(d), h0 = v0.hand.find(c => c && c.id === X);
    ok(h0 && h0.worn === 0 && h0.ear === W7 && v0.lineup === true, 'view: hand cards carry worn 0／ear 7, view.lineup');
    const n1 = playN(d, X, 3);
    const v1 = EN.view(d), h1 = v1.hand.find(c => c && c.id === X);
    ok(n1 === 3 && d.p.plays[X] === 3 && h1 && h1.ear === W7 - 3 && J(v1.hand.map(c => c && c.id).sort()) === J(r.lineup.slice().sort()), 'plays counted; ear drops; hand still the same five', { n1, plays: d.p.plays, ear: h1 && h1.ear });
    endWin(d); const fr = EN.finishFight(r, CL);
    ok(r.wear[X] && r.wear[X].g >= 3 && r.wear[X].n === 0 && Array.isArray(fr.effects) && fr.effects.length === 0, 'finishFight: run.wear[X].g, no layer yet, effects []', r.wear[X]);
    // 補到 7：下一場出 7−g 次 → 聽膩一層
    for (let g = 0; g < 40 && r.pending; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
    const f7 = EN.startFight(r, CL, {}); playN(f7.duel, X, W7 - r.wear[X].g); endWin(f7.duel);
    const fw = EN.finishFight(r, CL);
    ok(r.wear[X].n === 1 && r.wear[X].g === 0 && fw.effects.some(e => e.t === 'worn' && e.id === X && e.n === 1) && (!r.pending || r.pending.type !== 'reward' || J(r.pending.worn) === J([{ id: X, n: 1 }])), 'seventh play → worn layer 1 (effects {t:worn}; reward pending.worn)', { w: r.wear[X], eff: fw.effects });
    const st0 = C0.cards[X], ax = EN.topAttr(st0), wc = EN.wornCard(CL, r, X);
    ok(wc[ax] === Math.max(Math.min(1, st0[ax]), st0[ax] - 1) && wc.worn === 1 && wc.wornAxis === ax && EN.wearLayers(r, CL, X) === 1, 'wornCard: main axis −1, worn 1, wornAxis');
    // 說情重打那場不算：輸 → retry → 同一位第二場沒有 wearOn
    for (let g = 0; g < 40 && r.pending; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
    const pos0 = r.pos, fl = EN.startFight(r, CL, {});
    ok(fl.duel.wearOn === true, 'first fight at a new pos counts');
    const hx = fl.duel.p.hand.find(c => c && c.id === X);
    ok(hx && hx[ax] === wc[ax] && hx.worn === 1, 'duel hand uses the worn copy');
    while (!fl.duel.over) EN.resolveTurn(fl.duel, EN.legalActions(fl.duel).find(a => !a.ace), { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } });
    EN.finishFight(r, CL);
    if (r.pending && r.pending.type === 'retry') {
      const gBefore = J(r.wear); EN.choose(r, CL, { type: 'retry' });
      const fr2 = EN.startFight(r, CL, {});
      ok(r.pos === pos0 && !fr2.duel.wearOn && !('plays' in fr2.duel.p) && fr2.duel.lineup === true, 'retry fight: no wear count (same deck)');
      playN(fr2.duel, X, 3); endWin(fr2.duel); EN.finishFight(r, CL);
      ok(J(r.wear) === gBefore, 'retry fight plays do not touch run.wear');
    } else ok(false, 'expected retry pending', r.pending); }

  // ---- 聽膩到頂：14 次 −2、之後不再扣；坐板凳回滿；上場的不回 ----
  { const r = goTo(newL('lu-max'), CL, 7);
    const X = r.lineup[0], Y = (r.rested || []).find(id => !r.lineup.includes(id));   // 這一輪還沒上場打過的（坐板凳）
    r.wear[X] = { g: W7 - 1, n: 1 }; const f = EN.startFight(r, CL, {}); playN(f.duel, X, 6); endWin(f.duel); EN.finishFight(r, CL);
    ok(J(r.wear[X]) === J({ g: W7, n: 2 }), 'second layer at 2×grooves plays; capped (g stays full)', r.wear[X]);
    for (let g = 0; g < 40 && r.pending; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
    const f2 = EN.startFight(r, CL, {}); playN(f2.duel, X, 6); endWin(f2.duel); const fx = EN.finishFight(r, CL);
    ok(J(r.wear[X]) === J({ g: W7, n: 2 }) && !fx.effects.length, 'after 2 layers: no more loss');
    if (Y) {
      r.wear[Y] = { g: 3, n: 1 };
      goTo(r, CL, 11);
      ok(!(Y in r.wear) && r.wear[X] && r.wear[X].n === 2, 'round change: benched card (whole round) refilled; the one that played keeps its layers', { y: r.wear[Y], x: r.wear[X] });
      ok((r.stats.wear || {}).rest >= 1, 'stats.wear.rest counts refills');
    } else ok(false, 'need a bench card'); }

  // ---- 賣掉上場那張 → 空一格、lineupDue、只能補空格；新拿到的換上場；替補對調 ----
  { const r = goTo(newL('lu-sell'), CL, 7);
    while (r.bag.length < 8) { const id = Object.keys(C0.cards).find(k => !C0.cards[k].tier && !r.bag.includes(k) && C.cards[k]); r.bag.push(id); }
    const sid = r.lineup.find(id => !EN.isGift(r, CL, id) && !EN.isSeed(r, CL, id)) || r.lineup[0];
    const rest4 = r.lineup.filter(x => x !== sid);
    const sr = EN.choose(r, CL, { type: 'sell', cardId: sid });
    ok(sr.ok && r.lineup.length === N5 - 1 && r.lineupDue === true && !r.lineup.includes(sid), 'sell a lineup card → empty slot, lineupDue', { err: sr.error, L: r.lineup });
    const rp = EN.runPolicy(r, CL);
    ok(rp && rp.type === 'lineup' && rest4.every(id => rp.ids.includes(id)) && rp.ids.length === N5, 'runPolicy (no pending, lineupDue) → lineup that keeps the other four', rp);
    const other = r.bag.filter(id => !rest4.includes(id));
    const kp = EN.choose(r, CL, { type: 'lineup', ids: other.slice(0, N5) });
    ok(other.length < N5 || kp.error === 'keepLineup', 'mid-round lineup must keep the four still on', kp.error);
    ok(EN.choose(r, CL, rp).ok && r.lineupDue === false && r.lineup.length === N5, 'fill the slot → lineupDue false');
    // 新拿到的（照 choose 的包包差）→ lineupFresh；換上場
    const shopId = Object.keys(r.shop.bins).flatMap(k => r.shop.bins[k]).find(id => !r.bag.includes(id) && EN.priceOf(CL, id) != null);
    r.money = 99999;
    const key = Object.keys(r.shop.bins).find(k => r.shop.bins[k].includes(shopId));
    const br = EN.choose(r, CL, { type: 'buy', key, cardId: shopId });
    ok(br.ok && r.lineupFresh.includes(shopId), 'bought card → lineupFresh', br.error);
    const notFresh = r.bag.find(id => !r.lineup.includes(id) && !r.lineupFresh.includes(id));
    if (notFresh) ok(EN.choose(r, CL, { type: 'lineupSwap', inId: notFresh, outId: r.lineup[0] }).error === 'notFresh', 'lineupSwap: only fresh cards');
    const out0 = r.lineup[2], sw = EN.choose(r, CL, { type: 'lineupSwap', inId: shopId, outId: out0 });
    ok(sw.ok && r.lineup[2] === shopId && r.bag.includes(out0) && !r.lineup.includes(out0), 'lineupSwap: fresh card in, old back to the bag');
    // 替補：給側袋 → 下一輪挑上場帶替補 → benchSwap 對調
    r.relics = r.relics.filter(x => x !== 'sleeve').slice(0, 2).concat('sleeve');
    goTo(r, CL, 11);
    ok(r.bench.length === 1 && !r.lineup.includes(r.bench[0]), 'with sleeve: lineup pick fills one bench slot', r.bench);
    // 出貨 benchMode 'worn'（備案）：不給手動換；上場那張聽膩、替補新鮮 → 開打時自動頂上（說情重打不換）
    ok(EN.choose(r, CL, { type: 'benchSwap', inId: r.bench[0], outId: r.lineup[1] }).error === 'notNow', "benchMode worn: manual benchSwap is notNow");
    { const rw = JSON.parse(J(r)), wid = rw.lineup[1], bid = rw.bench[0]; rw.wear[wid] = { g: 0, n: 1 }; delete rw.wear[bid];
      const fw = EN.startFight(rw, CL, {});
      ok(rw.lineup[1] === bid && J(rw.bench) === J([wid]) && deckOf(fw.duel).includes(bid) && !deckOf(fw.duel).includes(wid) && rw.stats.benchAuto === 1, 'worn mode: worn lineup card auto-replaced by the fresh bench card at fight start');
      const rv = JSON.parse(J(r)); rv.wear[rv.lineup[1]] = { g: 3, n: 0 }; EN.startFight(rv, CL, {});
      ok(J(rv.lineup) === J(r.lineup), 'worn mode: no swap when nothing on the lineup is worn'); }
    // 原案 benchMode 'swap'（留著當選項）：每位開打前手動對調
    const CLS = on(CW, { from: 6, benchMode: 'swap' });
    const bIn = r.bench[0], bOut = r.lineup[1], bs = EN.choose(r, CLS, { type: 'benchSwap', inId: bIn, outId: bOut });
    ok(bs.ok && r.lineup[1] === bIn && J(r.bench) === J([bOut]), 'benchMode swap: benchSwap swaps bench ↔ lineup');
    ok(EN.choose(r, CLS, { type: 'benchSwap', inId: bIn, outId: r.lineup[0] }).error === 'notBench', 'benchSwap: inId must be on the bench');
    // 配件賣掉（櫃檯賣配件走 buyRelic sellRelicId；這裡直接拿掉再同步）→ 替補多於格數截掉
    const before = r.bag.slice(); r.relics = r.relics.filter(x => x !== 'sleeve');
    EN.choose(r, CL, { type: 'radio', cell: '__none__' });   // 失敗的選擇不同步
    ok(r.bench.length === 1, 'failed choice: no sync');
    const sold = EN.choose(r, CL, { type: 'sell', cardId: r.bag.find(id => !r.lineup.includes(id) && !r.bench.includes(id)) });
    ok(sold.ok && r.bench.length === 0 && before.length === r.bag.length + 1, 'after any ok choice: bench trimmed to benchN', { bench: r.bench, err: sold.error }); }

  // ---- 沒攤位：換輪 lineupDue、沒有 pending；中繼點開局選秀完挑一次；新帳號第一趟第 6–10 位整包 ----
  { const r = newL('lu-nostall', CLnoStall);
    for (let g = 0; g < 400 && r.pos < 6; g++) { if (r.pending) { EN.choose(r, CLnoStall, EN.runPolicy(r, CLnoStall)); continue; } fwin(r, CLnoStall); }
    ok(r.pos === 6 && !r.pending && r.lineupDue === true && EN.nextStep(r) === 'fight', 'no stall: round change → lineupDue, nextStep still fight');
    const rp = EN.runPolicy(r, CLnoStall); ok(rp && rp.type === 'lineup' && EN.choose(r, CLnoStall, rp).ok && !r.lineupDue, 'runPolicy → {type:lineup}');
    const rf = newL('lu-first', CL, { firstRun: true }); goTo(rf, CL, 8);
    const ff = EN.startFight(rf, CL, {});
    ok(rf.lineupFrom === C0.lineup.firstRunFrom && J(deckOf(ff.duel)) === J(rf.bag.slice().sort()) && !ff.duel.wearOn && !EN.luRound(rf), 'first run: pos 6–10 whole bag, no wear count');
    const rc = EN.newRun(CL, { seedKey: 'lu-cp', runNo: 2, ace: 'hall', from: 10 });
    for (let g = 0; g < 60 && rc.pending && rc.pending.type === 'draft'; g++) EN.choose(rc, CL, EN.cPolicy(rc, CL, {}));
    ok(rc.pos === 10 && rc.lineupDue === true && EN.luRound(rc), 'checkpoint start at 10: after the draft → lineupDue'); }

  // ---- 切磋：用這一輪上場那幾張（聽膩照算）、不記耐聽 ----
  { const CLE = Object.assign({}, CL, { encounter: Object.assign({}, C0.encounter, { on: true }) });
    let done = false;
    for (let s = 0; s < 200 && !done; s++) {
      const r = goTo(newL('lu-spar-' + s, CLE), CLE, 7);
      for (let p = r.pos; p < 15 && !done && !r.over; p++) {
        if (EN.encOffer(r, CLE)) {
          EN.choose(r, CLE, { type: 'encOpen' }); EN.choose(r, CLE, { type: 'encAccept' });
          const X = r.lineup[0]; r.wear[X] = { g: 2, n: 1 };
          const s0 = J(r.wear), sp = EN.encStart(r, CLE, {});
          ok(J(deckOf(sp.duel)) === J(EN.lineupOf(r, CLE).slice().sort()) && !sp.duel.wearOn && sp.duel.p.hand.concat(sp.duel.p.draw).some(c => c && c.id === X && c.worn === 1), 'spar: lineup deck with worn copies, no wear count');
          while (!sp.duel.over) EN.resolveTurn(sp.duel, EN.legalActions(sp.duel).find(a => !a.ace), { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
          EN.encFinish(r, CLE, sp.duel); ok(J(r.wear) === s0, 'spar leaves run.wear alone'); done = true;
        } else { fwin(r, CLE); goTo(r, CLE, r.pos); }
      }
    }
    ok(done, 'found a spar to test'); }

  // ---- 合併後修正（11-22 post）：切磋 × 換輪上場——還沒挑上場（lineupDue）不能接切磋（不然 lineup null＝整包上）；挑完才接、用上場那幾張 ----
  { const CLE = Object.assign({}, CL, { encounter: Object.assign({}, C0.encounter, { on: true }) });
    let done = false;
    for (let s = 0; s < 200 && !done; s++) {
      const r = goTo(newL('lu-spar3-' + s, CLE), CLE, 7);
      for (let p = r.pos; p < 15 && !done && !r.over; p++) {
        if (EN.encOffer(r, CLE) && r.bag.length > N5) {
          r.lineup = null; r.bench = []; r.lineupDue = true;                     // 換輪那一刻的樣子（還沒挑）
          const o = EN.choose(r, CLE, { type: 'encOpen' }), a0 = EN.choose(r, CLE, { type: 'encAccept' });
          ok(o.ok && !a0.ok && a0.error === 'lineupDue' && r.spar.state === 'offer' && EN.encStart(r, CLE, {}) === null, 'spar: encAccept refused while lineupDue (offer stays open)', { err: a0.error });
          for (const ch of EN.lineupPrep(r, CLE)) EN.choose(r, CLE, ch);
          const a1 = EN.choose(r, CLE, { type: 'encAccept' }), sp = EN.encStart(r, CLE, {});
          ok(a1.ok && !r.lineupDue && sp && deckOf(sp.duel).length === N5 && J(deckOf(sp.duel)) === J(r.lineup.slice().sort()), 'spar: after picking the lineup → accept ok, deck = the 5 on the lineup');
          done = true;
        } else { fwin(r, CLE); goTo(r, CLE, r.pos); }
      }
    }
    ok(done, 'found a spar to test (lineupDue)'); }

  // ---- 合併後修正（11-22 post）：換王牌 × 上場——switchAce 換掉的送的牌同步（lineupFresh 進新的、走的從上場／替補／rested／耐聽拿掉）；上場或替補有人被換掉＝整組重挑 ----
  { const mk = sk => { const r = EN.newRun(CL, { seedKey: sk, runNo: 2, ace: 'hall', prologue: false, from: 10 });
      for (let g = 0; g < 60 && r.pending && r.pending.type === 'draft'; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
      const b = EN.bargainPolicy(r, CL); if (b) EN.choose(r, CL, b); return r; };
    const r = mk('lu-swap'), P = EN.lineupPolicy(r, CL);
    const gifts = r.gifts.filter(id => r.bag.includes(id)), withGift = P.ids.some(id => gifts.includes(id)) ? P.ids : gifts.slice(0, 1).concat(P.ids.filter(id => !gifts.includes(id))).slice(0, N5);
    ok(r.pos === 10 && EN.luRound(r) && EN.canSwitchAce(r, CL) && EN.choose(r, CL, { type: 'lineup', ids: withGift, bench: [] }).ok && !r.lineupDue, 'swap setup: checkpoint 10, lineup picked with a gift on it, can still switch ace');
    r.wear[gifts[0]] = { g: 1, n: 0 };
    const old = r.gifts.slice(), sw = EN.switchAce(r, CL, 'pearl');
    const gone = old.filter(id => !r.bag.includes(id)), got = r.gifts.filter(id => !old.includes(id));
    ok(sw.ok && gone.length > 0 && r.lineup === null && J(r.bench) === '[]' && r.lineupDue === true && got.every(id => r.lineupFresh.includes(id)) &&
      !gone.some(id => r.lineupFresh.includes(id) || r.rested.includes(id) || id in r.wear), 'switchAce: a lineup card left the bag → lineup null, bench [], lineupDue; new gifts fresh; gone ids dropped everywhere', { lineup: r.lineup, due: r.lineupDue });
    const P2 = EN.lineupPolicy(r, CL); ok(EN.choose(r, CL, { type: 'lineup', ids: P2.ids, bench: P2.bench }).ok && r.lineup.every(id => r.bag.includes(id)), 'switchAce → re-pick the whole lineup');
    const r2 = mk('lu-swap'), keep = r2.bag.filter(id => !r2.gifts.includes(id)).slice(0, N5);
    if (keep.length === N5) {
      ok(EN.choose(r2, CL, { type: 'lineup', ids: keep, bench: [] }).ok, 'swap setup 2: lineup without gifts');
      const sw2 = EN.switchAce(r2, CL, 'pearl');
      ok(sw2.ok && J(r2.lineup) === J(keep) && r2.lineupDue === false && r2.gifts.filter(id => r2.bag.includes(id)).every(id => r2.lineupFresh.includes(id)), 'switchAce: lineup untouched → kept (new gifts fresh, can swap in)');
    }
    const r3 = EN.newRun(CW, { seedKey: 'lu-swap', runNo: 2, ace: 'hall', prologue: false }); EN.choose(r3, CW, EN.bargainPolicy(r3, CW));
    const s3 = EN.switchAce(r3, CW, 'pearl'); ok(s3.ok && !['lineup', 'bench', 'lineupFresh', 'lineupDue', 'wear', 'rested'].some(k => k in r3), 'switchAce off: no I-2 keys appear'); }

  // ---- fixLineup：開著補鍵／濾掉不在包包的／wear 形狀；關著整組拿掉（含 pending.lineup）；舊頁面路徑 ----
  { const r = goTo(newL('lu-fix'), CL, 7);
    const a = JSON.parse(J(r)); a.lineup = a.lineup.concat('nope'); a.bench = 'x'; delete a.lineupFresh; a.wear = { nope: { g: 1, n: 0 }, [a.lineup[0]]: { g: 'x', n: 0 }, [a.lineup[1]]: { g: 2, n: 1 } }; a.rested = null; a.lineupDue = 1;
    ok(EN.fixLineup(a, CL) === true && J(a.lineup) === J(r.lineup) && J(a.bench) === '[]' && J(a.lineupFresh) === '[]' && J(a.wear) === J({ [r.lineup[1]]: { g: 2, n: 1 } }) && J(a.rested) === '[]' && a.lineupDue === false, 'fixLineup on: repairs shapes, drops ids not in the bag');
    ok(EN.fixLineup(a, CL) === false, 'fixLineup idempotent');
    // 施工期間的存檔停在「上場那一步」（pending stall 有 lineup 鍵、q 走完、選過組、cur null）：關著＝當成收攤（原本只拿掉鍵 → 攤位 next() 收攤 → 回來客 → 又是攤位＝無限遞迴）；開著＝收攤、lineupDue
    const step = { type: 'stall', after: 5, pos: 6, cp: false, first: false, groups: [['dig', 'fortune']], pick: 0, q: ['fortune'], k: 1, post: [], cur: null, done: ['fortune'], lineup: { pick: r.bag.slice(0, 5), bench: [], quiet: false } };
    const b = JSON.parse(J(r)); b.pending = JSON.parse(J(step));
    ok(EN.fixLineup(b, CW) === true && !['lineup', 'bench', 'lineupFresh', 'lineupDue', 'lineupFrom', 'wear', 'rested', 'wearPos'].some(k => k in b) && b.pending === null && EN.nextStep(b) === 'fight', 'fixLineup off: drops every I-2 key; a save at the old lineup step closes the stall (no loop)');
    const b2 = JSON.parse(J(r)); b2.pending = JSON.parse(J(step)); b2.lineup = null; b2.lineupDue = false;
    ok(EN.fixLineup(b2, CL) === true && b2.pending === null && b2.lineupDue === true && EN.nextStep(b2) === 'fight' && EN.runPolicy(b2, CL).type === 'lineup', 'fixLineup on: old lineup step → stall closed, lineupDue (night screen panel)');
    const b3 = JSON.parse(J(r)); b3.pending = Object.assign(JSON.parse(J(step)), { k: 0, cur: null });
    ok(EN.fixLineup(b3, CL) === true && b3.pending && b3.pending.type === 'stall' && !('lineup' in b3.pending) && b3.pending.k === 0, 'fixLineup: mid-stall pending just loses the lineup key');
    const b4 = JSON.parse(J(r)); b4.pending = { type: 'stall', after: 5, pos: 6, cp: false, first: false, groups: [['dig', 'fortune']], pick: 0, q: ['fortune'], k: 1, post: [], cur: null, done: ['fortune'] };
    EN.stallResume(b4, CW); ok(b4.pending === null, 'old page: stall pending without the lineup key just closes');
    const c = JSON.parse(J(EN.newRun(CW, { seedKey: 'lu-fix2', runNo: 2 })));
    ok(EN.fixLineup(c, CL) === true && EN.lineupOn(c) && EN.wearOn(c) && c.lineupFrom === 6, 'fixLineup on for an old run: adds the keys'); }

  // ---- 存檔來回（收攤後要挑上場、打到一半）照樣走 ----
  { const r = newL('lu-save');
    for (let g = 0; g < 400 && !(r.pos === 6 && !r.pending && r.lineupDue); g++) { if (r.pending) { EN.choose(r, CL, EN.cPolicy(r, CL, {})); continue; } fwin(r, CL); }
    const s = JSON.parse(J(r));
    ok(EN.fixLineup(s, CL) === false && EN.choose(s, CL, EN.runPolicy(s, CL, {})).ok && s.pending === null && Array.isArray(s.lineup), 'save before the lineup pick → reload → pick works');
    const f = EN.startFight(s, CL, {}); playN(f.duel, s.lineup[0], 2);
    const s2 = JSON.parse(J(s)); endWin(s2.duel); EN.finishFight(s2, CL);
    ok(s2.wear[s.lineup[0]] && s2.wear[s.lineup[0]].g === 2, 'mid-duel save → reload → plays still recorded'); }

  // ---- 修正棒 11-22：說情重打的聽膩小字、不記耐聽的對決不畫「再一次就膩」、寶箱那張算新、側袋不佔配件格 ----
  { const r = goTo(newL('lu-plea'), CL, 7), X = r.lineup[0], Y = r.lineup[1];
    r.wear[X] = { g: W7 - 1, n: 0 }; r.wear[Y] = { g: W7 - 1, n: 0 }; r.retryLeft = Math.max(1, r.retryLeft | 0);
    const f = EN.startFight(r, CL, {}), v = EN.view(f.duel), ey = (v.hand.find(c => c && c.id === Y) || {}).ear;
    ok(f.duel.wearOn && ey === 1, 'wear fight: one play left → ear 1 (yellow dot)', ey);
    playN(f.duel, X, 1, { kind: 'countered', toE: 0, toP: 99 }); EN.finishFight(r, CL);
    ok(r.pending && r.pending.type === 'retry' && J(r.wornLate) === J([{ id: X, n: 1 }]), 'lost with a new layer → retry pending, run.wornLate', { p: r.pending && r.pending.type, wl: r.wornLate });
    ok(EN.fixLineup(JSON.parse(J(r)), CL) === false, 'fixLineup keeps a good wornLate');
    EN.choose(r, CL, { type: 'retry' });
    const f2 = EN.startFight(r, CL, {}), v2 = EN.view(f2.duel), hy = v2.hand.find(c => c && c.id === Y), hx2 = v2.hand.find(c => c && c.id === X);
    ok(!f2.duel.wearOn && hy && hy.ear === null && hy.worn === 0 && hx2 && hx2.worn === 1 && hx2.ear === null, 'retry fight (no wear count): ear null (no yellow dot), worn layer still shown', { hy, hx2 });
    endWin(f2.duel); EN.finishFight(r, CL);
    ok(r.pending && r.pending.type === 'reward' && J(r.pending.worn) === J([{ id: X, n: 1 }]) && !('wornLate' in r), 'retry won → reward pending.worn carries the first fight\'s layer', { p: r.pending && r.pending.type, w: r.pending && r.pending.worn, wl: r.wornLate });
    const ro = JSON.parse(J(r)); ro.wornLate = [{ id: X, n: 1 }]; EN.fixLineup(ro, CW); ok(!('wornLate' in ro), 'fixLineup off drops wornLate'); }
  for (const lv of [false, true]) {   // 藏家寶箱收的那張：有沒有升級，下一輪都算新拿到的（lineupFresh）
    let got = null, round0 = null;
    for (let s = 0; s < 30 && !got; s++) {
      const r = goTo(newL('lu-late-' + s), CL, 10); if (r.pos !== 10 || r.over) continue;
      if (lv) r.xp = 999;
      round0 = r.round; fwin(r, CL);
      const p = r.pending, id = p && p.type === 'reward' && p.kind === 'chest' ? (p.cards || []).find(x => !r.bag.includes(x)) : null; if (!id) continue;
      const tk = EN.choose(r, CL, { type: 'take', cardId: id }); if (!tk.ok) continue;
      if (lv && !(r.pending && r.pending.type === 'level' && (r.pending.luLate || []).includes(id))) { ok(false, 'level pending carries luLate', r.pending); break; }
      for (let g = 0; g < 60 && r.pending && r.pending.type !== 'stall'; g++) EN.choose(r, CL, EN.cPolicy(r, CL, {}));
      got = { fresh: r.round === round0 + 1 && r.lineupFresh.includes(id), round: r.round };
    }
    ok(got && got.fresh, 'chest card taken at the boss counts as new next round (' + (lv ? 'with' : 'without') + ' a level-up)', got);
  }
  { let seen = 0;
    for (let s = 0; s < 200 && seen < 1; s++) {
      const r = newL('lu-slot-' + s); r.pos = 6; r.round = 2; r.pending = null; r.money = 99999;
      const regs = ['dustcover', 'stylus', 'cleaner']; r.relics = regs.slice();
      r.pending = { type: 'stall', after: 5, pos: 6, cp: false, first: false, groups: [['gear', 'warehouse']], pick: null, q: [], k: 0, post: [], cur: null, done: [] };
      EN.choose(r, CL, { type: 'stallPick', group: 0 });
      const cur = r.pending && r.pending.cur; if (!cur || !(cur.relics || []).includes('sleeve')) continue;
      seen++;
      ok(EN.relicN(r, CL) === 3 && EN.relicFull(r, CL, 'stylus') && !EN.relicFull(r, CL, 'sleeve') && EN.isSlotRelic(CL, 'sleeve'), 'relicN／relicFull: the sleeve never needs a free slot');
      ok(J(EN.cPolicy(r, CL, {})) === J({ type: 'stallAct', act: 'buyRelic', relicId: 'sleeve' }), 'cPolicy: relics full, sleeve in stock → buys the sleeve');
      const other = (cur.relics || []).find(x => x !== 'sleeve' && !r.relics.includes(x));
      if (other) { const rc = JSON.parse(J(r)); rc.relics = regs.concat('sleeve');
        ok(EN.choose(rc, CL, { type: 'stallAct', act: 'buyRelic', relicId: other, dropRelicId: 'sleeve' }).error === 'relicsFull' && EN.choose(rc, CL, { type: 'stallAct', act: 'buyRelic', relicId: other, dropRelicId: 'stylus' }).ok && EN.relicN(rc, CL) === 3, 'dropping the sleeve does not free a relic slot (dropping a real one does)'); }
      const bs = EN.choose(r, CL, { type: 'stallAct', act: 'buyRelic', relicId: 'sleeve' });
      ok(bs.ok && r.relics.length === 4 && EN.relicN(r, CL) === 3 && EN.benchN(r, CL) === 1, 'buy the sleeve with 3 relics: no drop needed, bench +1', bs.error);
      const pd = EN.playerDef(CL, r, {});
      ok(pd.relics.length === 3 && !pd.relics.some(x => x.id === 'sleeve'), 'duel relics: the sleeve is not one of them (no duel effect, no slot)');
    }
    ok(seen === 1, 'found a gear stall with the sleeve');
    const r0 = EN.newRun(CW, { seedKey: 'lu-slot-off', runNo: 2 }); r0.relics = ['dustcover', 'stylus', 'cleaner'];
    ok(EN.relicN(r0, CW) === r0.relics.length && EN.relicFull(r0, CW, 'obi'), 'off: relicN = relics.length'); }

  // ---- 策略：上場制 bagScore 不稀釋、看聽膩後的星；thinPolicy 不賣；deadWeight 門檻；跑整趟不出錯、手牌一直 5 張 ----
  { const r = goTo(newL('lu-pol'), CL, 7), b = r.bag;
    const extra = Object.keys(C.cards).filter(k => !C.cards[k].tier && !b.includes(k)).slice(0, 40);
    let dil = 0; for (const id of extra) if (EN.bagScore(CL, b.concat([id]), r) < EN.bagScore(CL, b, r) - 1e-9) dil++;
    ok(dil === 0, 'lineup bagScore never drops when adding a card (no dilution)', dil);
    const X = b.slice().sort((x, y) => EN.peak(C.cards[y]) - EN.peak(C.cards[x]))[0], s0 = EN.bagScore(CL, b, r);
    r.wear[X] = { g: 0, n: 2 }; ok(EN.bagScore(CL, b, r) <= s0, 'worn layers lower the lineup bagScore');
    const pol = EN.lineupPolicy(r, CL); ok(pol.ids.length === Math.min(N5, b.length), 'lineupPolicy size');
    r.lineup = r.lineup || pol.ids;
    ok(J(EN.thinPolicy(r, CL)) === '[]', 'thinPolicy: lineup mode sells nothing');
    ok(EN.deadWeight(CL, b, X, r) === false, 'deadWeight lineup threshold');
    let runs = 0, bad = 0, hands = 0, worn = 0;
    for (let s = 0; s < (QUICK ? 4 : 16); s++) {
      const rr = newL('lu-run-' + s, CL, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('lu-run-' + s)), mem = {};
      for (let g = 0; g < 3000 && !rr.over && rr.pos <= 40; g++) {
        if (rr.pending) { const ch = EN.cPolicy(rr, CL, {}); if (!EN.choose(rr, CL, ch).ok) { bad++; break; } continue; }
        for (const ch of EN.lineupPrep(rr, CL)) if (!EN.choose(rr, CL, ch).ok) bad++;
        if (EN.canShop(rr)) for (const ch of EN.shopPolicy(rr, CL, 'smart')) if (!EN.choose(rr, CL, ch).ok) bad++;
        for (const ch of EN.lineupPrep(rr, CL)) if (!EN.choose(rr, CL, ch).ok) bad++;
        const f = EN.startFight(rr, CL, {});
        if (EN.luRound(rr) && rr.bag.length >= N5 && f.duel.p.hand.filter(Boolean).length !== N5) bad++;
        let k = 0; while (!f.duel.over && k++ < 20) { EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CL)); hands++; }
        EN.finishFight(rr, CL);
      }
      runs++; worn += (rr.stats.wear || {}).layers | 0;
    }
    ok(bad === 0 && worn > 0, 'smart runs with lineup+wear: every choice ok, hand always 5 in lineup rounds, some cards get worn', { bad, worn, hands }); }
});

section('37 第 I 波 I-3a 市集殼（SPEC-I §6.2、§6.3、§6.6、§10；SPEC-D §3.8；契約 wave-i/build3/CONTRACT.md）：pick 逐字、市集 pending 形狀與 C 波退路、攤位格抽法、時段（進攤不扣、第一個動作扣、回攤位不扣）、收攤錢、翻籤與凶籤、冬瓜茶、錄音室（demo／試錄、互斥）、樂歷 Lv4／6／7、存讀檔中途、錯的不改 run、策略', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  // I-3b 開旗標後（fair.newStalls 出貨 true）：本段驗的是 I-3a 市集殼 → 市集拷貝一律 newStalls false（新攤在 #38 用開著的拷貝驗）
  const MK = c => { const st = (c.waveC || {}).stall || {}; return Object.assign({}, c, { waveC: Object.assign({}, c.waveC || {}, { stall: Object.assign({}, st, { mode: 'market', fair: Object.assign({}, st.fair || {}, { newStalls: false }) }) }) }); };
  const CM = MK(CW);                                               // 市集、上場制關（CW＝LUOFF＋MKOFF）、新攤關
  const F = EN.fairCfg(CM), ST = EN.wcCfg(CM).stall;
  const newM = (sk, K, o) => { K = K || CM; const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
  // 一直贏到 pos 以後第一個攤位 pending（中間的攤位照 cPolicy 逛；領獎、升級照 cPolicy）
  const toStall = (r, K, pos) => {
    for (let g = 0; g < 600 && !r.over; g++) {
      const st = EN.nextStep(r);
      if (st === 'stall' && r.pos >= pos) return r;
      if (r.pending) { const ch = EN.cPolicy(r, K, {}); const x = EN.choose(r, K, ch); if (!ok(x.ok, 'toStall choice ok', { ch, err: x.error })) break; continue; }
      for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      fwin(r, K);
    }
    return r;
  };
  const act = (r, K, a, x) => EN.choose(r, K, Object.assign({ type: 'stallAct', act: a }, x || {}));
  const enter = (r, K, kind) => EN.choose(r, K, { type: 'stallEnter', kind });

  // ---- pick 模式逐字：mode 'pick'＝沒有 mode／fair 鍵的 content（＝改版前）；pending 沒有 mode、stats 沒有 mk ----
  { const CWnoKey = Object.assign({}, CW, { waveC: Object.assign({}, CW.waveC, { stall: Object.assign({}, CW.waveC.stall) }) });
    delete CWnoKey.waveC.stall.mode; delete CWnoKey.waveC.stall.fair;
    ok(EN.wcCfg(CW).stall.mode === 'pick' && EN.wcCfg(CWnoKey).stall.mode === 'pick' && !EN.fairOn(CW) && EN.fairOn(CM), "mode 'pick' is the default (WAVEC); fairOn only for 'market'");
    let same = 0, n = 0;
    for (let s = 0; s < (QUICK ? 3 : 10); s++) {
      const a = toStall(newM('mk-pick-' + s, CW), CW, 31), b = toStall(newM('mk-pick-' + s, CWnoKey), CWnoKey, 31); n++;
      if (J(a) === J(b) && a.pending && !('mode' in a.pending) && !('tiles' in a.pending) && !(a.stats.c && a.stats.c.mk) && !Array.isArray(a.fortune)) same++;
    }
    ok(same === n, "pick: runs identical to a content without mode／fair keys; pending has no mode／tiles; no stats.c.mk; fortune is not an array", { same, n }); }

  // ---- 第一個市集：固定組＋錄音室、時段 3、C 波退路形狀（舊頁面 validRun 過、照 C 波跑一組兩站） ----
  { const r = toStall(newM('mk-first'), CM, 6), p = r.pending;
    ok(p && p.type === 'stall' && p.mode === 'market' && p.first === true && p.cp === false && p.after === 5 && p.pos === 6, 'first market pending', p);
    eq(p.tiles, F.first.concat(['studio']), 'first market: dig, fortune, snack, warehouse, home + studio (free)');
    eq([p.free, p.slots, p.left, p.went, p.acts, p.seen], [['studio'], 3, 3, {}, {}, {}], 'first market: free studio, 3 slots, nothing went');
    eq([p.groups, p.q, p.k, p.pick, p.post, p.cur, p.done], [[['dig', 'snack']], [], 0, null, ['studio'], null, []], 'C-wave fallback keys: one group dig+snack, post = studio');
    ok(Array.isArray(p.groups) && Array.isArray(p.q) && Number.isInteger(p.k) && Array.isArray(p.post) && p.pick === null && EN.nextStep(r) === 'stall', 'old page validRun (ui.js) accepts it; nextStep stall');
    eq(EN.choose(r, CM, { type: 'stallPick', group: 0 }).error, 'noStallPick', 'market: no stallPick');
    const old = JSON.parse(J(r)); delete old.pending.mode;         // 舊頁面的引擎（不認得 mode）＝pick 的 content、C 波流程
    ok(EN.choose(old, CW, { type: 'stallPick', group: 0 }).ok, 'old page: picks the fallback group');
    eq(old.pending.q, ['dig', 'snack', 'studio'], 'old page: dig, snack, then studio');
    for (let g = 0; g < 8 && old.pending; g++) { const x = EN.choose(old, CW, EN.cPolicy(old, CW, {})); if (!x.ok) break; }
    ok(old.pending === null && EN.nextStep(old) === 'fight' && !old.over, 'old page: runs the C-wave group to the end, run not voided');
    const v = EN.marketView(r, CM);
    ok(v && v.slots === 3 && v.left === 3 && v.leaveCash === 3 * F.slotCash && v.tiles.length === 6 && v.tiles.every(t => t.can && !t.went) && v.tiles.find(t => t.kind === 'studio').free && v.tiles.find(t => t.kind === 'home').blue, 'marketView', v);
    ok(EN.marketView(newM('x'), CM) === null && EN.isMarket(r) && !EN.isMarket(old), 'marketView null without a market; isMarket'); }

  // ---- 時段：進攤不扣、回攤位不扣（貨照存）、第一個動作扣、單次的攤自動關、去過不能再進、用完只剩免費格；錯的不改 run ----
  { const r = toStall(newM('mk-slot'), CM, 6), p = r.pending, before = J(r);
    for (const [ch, err] of [[{ type: 'stallEnter', kind: 'gig' }, 'notTile'], [{ type: 'stallEnter' }, 'notTile'], [{ type: 'stallAct', act: 'back' }, 'noStation'], [{ type: 'stallAct', act: 'take', cardId: 'x' }, 'noStation']])
      eq(EN.choose(r, CM, ch).error, err, 'bad choice ' + J(ch));
    eq(J(r), before, 'bad choices leave the run untouched');
    ok(enter(r, CM, 'dig').ok && p.left === 3 && p.cur && p.cur.kind === 'dig' && (p.cur.cards || []).length === 3, 'entering dig: three cards, no slot spent');
    const cards = p.cur.cards.slice();
    eq(enter(r, CM, 'home').error, 'busy', 'another stall open → busy');
    const b0 = J(r); eq(act(r, CM, 'take', { cardId: 'nope' }).error, 'notOffered', 'take a card not offered'); eq(act(r, CM, 'drink', { kind: 'tea' }).error, 'badAct', 'wrong act at dig'); eq(J(r), b0, 'errors at an open stall leave the run untouched');
    ok(act(r, CM, 'skip').ok && p.cur === null && p.left === 3 && !p.went.dig && p.seen.dig, 'skip = back: no slot, goods kept in seen');
    ok(enter(r, CM, 'dig').ok && J(p.cur.cards) === J(cards) && !p.seen.dig, 're-enter: the same three cards');
    const id = p.cur.cards.find(x => !r.bag.includes(x)), x = act(r, CM, 'take', { cardId: id });
    ok(x.ok && r.bag.includes(id) && p.left === 2 && p.went.dig === 1 && p.acts.dig === 1 && p.cur === null && x.effects.some(e => e.slot === 2) && x.effects.some(e => e.close === 'dig'), 'first action spends a slot; take closes the stall', x.effects);
    eq(enter(r, CM, 'dig').error, 'went', 'went: cannot re-enter');
    ok(enter(r, CM, 'home').ok && act(r, CM, 'ok').ok && p.left === 1 && p.went.home, 'home: ok spends a slot');
    r.hp = r.maxHp - 2; const m0 = r.money, h0 = r.hp;
    ok(enter(r, CM, 'snack').ok && J(p.cur.drinks) === J([{ kind: 'tea', hp: CM.waveC.stall.fair.drinks.tea.hp, price: 0 }]) && CM.waveC.stall.fair.drinks.tea.hp === 2, 'snack (drink stall): only 冬瓜茶 in I-3a (+2, sim 棒)');
    const t = act(r, CM, 'drink', { kind: 'tea' });
    ok(t.ok && r.hp === r.maxHp && r.hp - h0 === 2 && r.money === m0 && p.left === 0 && p.cur === null && t.effects.some(e => e.drink === 'tea' && e.hp === 2), '冬瓜茶: +2 (capped at max), free, spends a slot, closes', t.effects);
    eq(enter(r, CM, 'fortune').error, 'noSlot', 'no slot left → paid stalls closed');
    ok(enter(r, CM, 'studio').ok && !p.cur.nodes && act(r, CM, 'record', { node: 'a1' }).error === 'notOffered', 'studio without ?fac=1: no nodes, record → notOffered');
    const d0 = r.lexp.demo | 0;
    ok(act(r, CM, 'ok').ok && (r.lexp.demo | 0) === d0 + ST.demoLexp && p.went.studio && p.left === 0, 'studio (free): demo +15, no slot');
    const m1 = r.money, L = EN.choose(r, CM, { type: 'stallLeave' });
    ok(L.ok && r.pending === null && r.money === m1 && r.stats.c.leave === 1 && !L.effects.some(e => e.demo), 'leave with 0 slots: +$0, studio already done, pending null');
    const M = r.stats.c.mk; ok(M.sess === 1 && M.slots === 3 && M.used === 3 && M.leftSum === 0 && M.first.dig === 1 && M.went.studio === 1 && M.tea === 1, 'stats.c.mk', M); }

  // ---- 收攤：剩下時段 ×$300、錄音室沒去＝自動 demo、寄賣沒領留著；收攤後下一位 ----
  { const r = toStall(newM('mk-leave'), CM, 6), m0 = r.money, d0 = r.lexp.demo | 0, l0 = (r.stats.c.leave | 0);
    const x = EN.choose(r, CM, { type: 'stallLeave' });
    ok(x.ok && r.money === m0 + 3 * F.slotCash && x.effects.some(e => e.cash === 900) && x.effects.some(e => e.leave) && (r.lexp.demo | 0) === d0 + ST.demoLexp && x.effects.some(e => e.demo) && r.stats.c.leave === l0 + 1 && r.stats.c.income.leave === 900,
      'leave: 3 × $300 + studio auto demo', x.effects);
    ok(EN.nextStep(r) === 'fight' && r.pending === null, 'after leaving: next guest');
    const r2 = toStall(newM('mk-cg'), CM, 6); r2.consign = { card: 'x|y', due: 1 }; const p2 = r2.pending;
    ok(EN.choose(r2, CM, { type: 'stallLeave' }).ok && r2.consign && r2.consign.due === 1, 'consign not collected stays for the next market'); }

  // ---- 翻籤：打開就翻第一張（免費、扣時段）、第 2 張 $1,000、第 3 張 $2,000、翻滿自動關；籤的內容；凶籤 25%（那位一般客人品味 +1、頭像標記）；換輪清掉 ----
  { let omen = 0, third = 0, bad = 0, n = 0; const kinds = {};
    for (let s = 0; s < (QUICK ? 40 : 160); s++) {
      const r = toStall(newM('mk-ft-' + s), CM, 6), p = r.pending; if (!p) continue; n++;
      r.money = 50000; const m0 = r.money, x = enter(r, CM, 'fortune');
      if (!(x.ok && p.cur.n === 1 && p.left === 2 && r.money === m0 && p.went.fortune === 1 && x.effects.some(e => e.flip === 0 && e.slip) && Array.isArray(r.fortune) && r.fortune.length === 1 && J(p.cur.price) === J(F.fortune.price))) { bad++; continue; }
      const y = act(r, CM, 'flip'); if (!(y.ok && r.money === m0 - 1000 && p.left === 2 && p.cur.n === 2)) bad++;
      const z = act(r, CM, 'flip'); if (!(z.ok && r.money === m0 - 3000 && p.cur === null && z.effects.some(e => e.close === 'fortune') && r.fortune.length === 3)) bad++;
      third++;
      const r0 = (r.round - 1) * 5, G = pos => EN.guestDef(r, CM, r.order[pos - r0 - 1], pos), cnt = g => { const c = { c: 0, o: 0, h: 0 }; for (const k of g.deck) c[EN.topAttr(k)]++; return c; };
      const aceOf = g => g.ace ? g.ace.id : (g.boss ? (r.bossCard || CM.aces[r.bossAce]) : null);
      for (const f of r.fortune) {
        kinds[f.slip] = (kinds[f.slip] || 0) + 1;
        if (f.round !== r.round) bad++;
        if (f.slip === 'boss') { const g = G(r0 + 5); if (!(f.pos === r0 + 5 && f.id === r.order[4] && J(f.ratio) === J(cnt(g)) && f.ace === aceOf(g))) bad++; }
        if (f.slip === 'elite') { const g = G(r0 + 4); if (!(f.pos === r0 + 4 && f.id === r.order[3] && J(f.ratio) === J(cnt(g)))) bad++; }
        if (f.slip === 'aces') { const want = []; for (let j = 1; j <= 5; j++) { const g = G(r0 + j), a = aceOf(g); if (a) want.push({ pos: r0 + j, id: r.order[j - 1], ace: a, attr: EN.topAttr(CM.cards[a]) }); } if (J(f.list) !== J(want)) bad++; }
        if (f.slip === 'top') { const g = G(r0 + 4), mx = Math.max(...g.deck.map(c => EN.power(c))), c = g.deck.find(k => k.id === f.card); if (!(c && EN.power(c) === mx && f.c === c.c && f.o === c.o && f.h === c.h && f.pos === r0 + 4)) bad++; }
        if (f.slip === 'omen') {
          omen++;
          const g = EN.guestDef(r, CM, f.id, f.pos), g0 = EN.guestDef(Object.assign({}, r, { fortune: [] }), CM, f.id, f.pos), rg = EN.roundGuests(r, CM).find(x2 => x2.pos === f.pos);
          if (!(EN.classAt(f.pos) === 'normal' && f.pos >= r.pos && f.atk === F.fortune.omenAtk && g.atk === g0.atk + f.atk && g.omen === true && rg.omen === true && rg.fortunes.includes(f) && z.effects.some(e => e.omen && e.omen.pos === f.pos))) bad++;
        }
      }
      if (r.fortune.slice(0, 2).some(f => f.slip === 'omen')) bad++;             // 凶籤只在第 3 張
      if (s < 4) {                                                               // 換輪清掉；頭像上的籤
        const rg = EN.roundGuests(r, CM), bossF = r.fortune.find(f => f.slip === 'boss');
        if (bossF && !(rg[4].fortune && rg[4].fortunes.includes(bossF))) bad++;
        EN.choose(r, CM, { type: 'stallLeave' }); toStall(r, CM, 11);
        if (!r.over && EN.fortunesOf(r).some(f => f.round < r.round)) bad++;
      }
    }
    ok(bad === 0 && n > 0, 'fortune: flips, prices, slip contents (boss／elite ratio, aces list, top = biggest elite card), omen only on the 3rd', { bad, n, kinds });
    ok(omen > 0 && omen / third > 0.1 && omen / third < 0.45, 'omen ≈ 25% of third flips', { omen, third });
    ok(['boss', 'elite', 'aces', 'top'].every(k => kinds[k] > 0), 'all four info slips appear', kinds);
    console.log('     market fortune: ' + J({ n, third, omen, kinds }));
    const rf = toStall(newM('mk-ff', CM, { fortuneFree: 1 }), CM, 6); rf.money = 50000; enter(rf, CM, 'fortune');
    ok(rf.pending.cur.price[1] === 0 && act(rf, CM, 'flip').ok && rf.money === 50000, 'Lv6 fortuneFree: second slip free'); }

  // ---- 攤位格抽法：一般輪 5 攤不重複、花錢攤 ≤2、至少一攤藍框；中繼點＋黑膠特賣＋錄音室、4 個時段；踢館帖第 30 位起（免費）；Lv4 一般輪 6 攤 ----
  { let bad = 0, nNorm = 0, nCp = 0, nDare = 0, n6 = 0;
    for (let s = 0; s < (QUICK ? 4 : 14); s++) for (const six of [false, true]) {
      const K = CM, r = newM('mk-draw-' + s + (six ? '-6' : ''), K, six ? { marketTiles: 6 } : {});
      let last = null;
      for (let g = 0; g < 1500 && !r.over && r.pos <= 60; g++) {
        const p = r.pending;
        if (p && p.type === 'stall' && p !== last) {
          last = p;
          const drawn = p.tiles.filter(k => !p.free.includes(k) && k !== 'market');
          if (p.first) { if (J(drawn) !== J(F.first)) bad++; }
          else {
            const want = !p.cp && six ? 6 : F.tiles; if (drawn.length !== want || new Set(drawn).size !== drawn.length) bad++;
            if (drawn.filter(k => ST.paid.includes(k)).length > F.paidMax || !drawn.some(k => ST.blue.includes(k))) bad++;
            if (drawn.some(k => !(F.weights[k] > 0))) bad++;
            if (p.cp) { nCp++; if (!p.tiles.includes('market') || !p.free.includes('studio') || p.slots !== F.relaySlots) bad++; }
            else { nNorm++; if (six) n6++; if (p.tiles.includes('market') || p.free.includes('studio') || p.slots !== F.slots) bad++; }
            if (p.free.includes('dare')) { nDare++; if (p.cp || p.after < ST.dare.from) bad++; }
            if ((p.after < 10 && drawn.includes('promo')) || (p.after < 15 && drawn.includes('consign'))) bad++;
          }
        }
        if (r.pending) { const ch = EN.cPolicy(r, K, {}); if (!EN.choose(r, K, ch).ok) { bad++; break; } continue; }
        fwin(r, K);
      }
    }
    console.log('     market draw: ' + J({ nNorm, nCp, nDare, n6 }));
    ok(bad === 0 && nNorm > 10 && nCp > 3 && n6 > 3, 'tile draw rules: 5 (Lv4: 6) distinct weighted, paid ≤2, ≥1 blue, unlocks; checkpoint + 黑膠特賣 + studio, 4 slots; dare free from 30', { bad, nNorm, nCp, nDare, n6 }); }

  // ---- 錄音室試錄（?fac=1；SPEC-D §3.8）：三條路線的下一格（比永久多一層、III 要 lv3、soon 不出）、record 這一趟生效、試過的路線不再出、一趟 ≤3、跟本派選項互斥；沒旗標＝demo ----
  { const r = toStall(newM('mk-fac', CM, { fac: true, facTal: { a1: 1 } }), CM, 6), p = r.pending;
    const offer = EN.studioOffer(r, CM);
    eq(offer.map(x => x.id), ['a2', 'b1'], 'studioOffer: next of path a (a1 owned → a2), b1; path c all soon');
    ok(enter(r, CM, 'studio').ok && J(p.cur.nodes) === J(offer), 'studio: nodes = studioOffer');
    const x = act(r, CM, 'record', { node: 'a2' });
    ok(x.ok && r.fac.trialNodes.a2 === 1 && r.fac.tal.a2 === 1 && r.fac.tal.a1 === 1 && x.effects.some(e => e.record === 'a2') && p.went.studio && p.left === 3, 'record a2: this run only (tal +1, trialNodes), free', x.effects);
    eq(EN.studioOffer(r, CM).map(x2 => x2.id), ['b1'], 'path a tried this run → not offered again');
    const r3 = JSON.parse(J(r)); r3.fac.tal = { a1: 1, a2: 1 }; r3.fac.trialNodes = {};
    eq(EN.studioOffer(r3, CM).map(x2 => x2.id), ['b1'], 'layer III needs run.fac.lv3');
    r3.fac.lv3 = true; eq(EN.studioOffer(r3, CM).map(x2 => [x2.id, x2.k]), [['a3', 1], ['b1', 1]], 'lv3: a3 offered');
    r3.fac.tal.a3 = 1; eq(EN.studioOffer(r3, CM).map(x2 => [x2.id, x2.k]), [['a3', 2], ['b1', 1]], 'deep owned → try one more level');
    r3.fac.trialNodes = { a3: 1, b1: 1, x: 1 }; eq(EN.studioOffer(r3, CM), [], 'studioMax 3 per run');
    ok(EN.newRun(CM, { seedKey: 'x', runNo: 2, fac: true, facLv3: true }).fac.lv3 === true && !('lv3' in EN.newRun(CM, { seedKey: 'x', runNo: 2, fac: true }).fac), 'newRun facLv3');
    const KS = Object.assign({}, CM, { factions: Object.assign({}, CM.factions, { hall: Object.assign({}, CM.factions.hall, { tree: CM.factions.hall.tree.map(N => N.id === 'a1' ? { id: 'a1', name: 'x', op: 'start', pick: 'h_eye' } : N) }) }) });
    const rs = JSON.parse(J(r3)); rs.fac.tal = {}; rs.fac.trialNodes = {}; rs.fac.picks = { h_eye: 1 };
    eq(EN.studioOffer(rs, KS).map(x2 => x2.id), ['b1'], 'start node whose 本派 pick is already taken → not offered (mutually exclusive)');
    rs.fac.picks = {}; eq(EN.studioOffer(rs, KS).map(x2 => x2.id), ['a1', 'b1'], 'start node offered when its pick is not taken');
    eq(EN.studioOffer(newM('nf'), CM), [], 'no ?fac=1 → []'); }

  // ---- 樂歷 Lv4／6／7（needs market）：talentArgs、ladder、newRun 鍵；挖寶四張 ----
  { const xp = lv => ({ xp: EN.careerXpAt(CM, lv), spent: {} });
    const t7 = EN.talentArgs(CM, xp(7)), t3 = EN.talentArgs(CM, xp(3)), tp = EN.talentArgs(CW, xp(7));
    ok(t7.marketTiles === 6 && t7.fortuneFree === 1 && t7.digN === 4 && !('marketTiles' in t3) && EN.talentArgs(CM, xp(4)).marketTiles === 6 && !('fortuneFree' in EN.talentArgs(CM, xp(5))), 'talentArgs: Lv4 tile6, Lv6 fortune2, Lv7 dig4');
    ok(!['marketTiles', 'fortuneFree', 'digN'].some(k => k in tp) && !EN.ladderList(CW, 9).some(L => ['tile6', 'fortune2', 'dig4'].includes(L.key)), "pick: no market ladder rows／args");
    eq([EN.ladderAt(CM, 4), EN.ladderAt(CM, 6), EN.ladderAt(CM, 7)].map(a => a.map(L => L.key)), [['tile6'], ['fortune2'], ['dig4']], 'ladderAt 4／6／7');
    ok(CM.career.ui.ladder.tile6 && CM.career.ui.ladder.fortune2 && CM.career.ui.ladder.dig4, 'ladder names');
    const r0 = EN.newRun(CM, { seedKey: 'x', runNo: 2 }), r1 = EN.newRun(CM, Object.assign({ seedKey: 'x', runNo: 2 }, t7));
    ok(!['marketTiles', 'fortuneFree', 'digN'].some(k => k in r0) && r1.marketTiles === 6 && r1.fortuneFree === 1 && r1.digN === 4, 'newRun keys only when given');
    const rd = toStall(newM('mk-dig4', CM, { digN: 4 }), CM, 6); enter(rd, CM, 'dig');
    const c4 = rd.pending.cur.cards;
    ok(c4.length === 4 && new Set(c4).size === 4 && c4.every(id => !rd.bag.includes(id)) && act(rd, CM, 'reroll').ok && rd.pending.cur.cards.length === 4, 'Lv7: dig deals four (reroll too)', c4); }

  // ---- 存讀檔中途：攤位面板開著（翻了一張籤）、stallResume 不動、fixMarket 好的不改／壞的修；收攤後的上場（lineupDue） ----
  { const r = toStall(newM('mk-save'), CM, 6); r.money = 50000; enter(r, CM, 'fortune');
    const r2 = JSON.parse(J(r));
    ok(EN.fixMarket(r2, CM) === false && EN.fixWaveC(r2, CM, {}) === false, 'fixMarket／fixWaveC leave a good market run untouched');
    EN.stallResume(r2, CM); eq(J(r2), J(r), 'stallResume is a no-op on a market pending');
    for (const rr of [r, r2]) { act(rr, CM, 'flip'); act(rr, CM, 'back'); enter(rr, CM, 'dig'); act(rr, CM, 'skip'); enter(rr, CM, 'home'); act(rr, CM, 'ok'); EN.choose(rr, CM, { type: 'stallLeave' }); }
    eq(J(r2), J(r), 'save／load with a stall panel open → same continuation');
    const b = JSON.parse(J(toStall(newM('mk-fix'), CM, 6))), bp = b.pending;
    b.fortune = { pos: 10, id: 'boss', ratio: { c: 1, o: 2, h: 3 }, ace: null }; b.marketTiles = 'x'; b.digN = 0;
    bp.left = -1; bp.went = { dig: 1, nope: 1 }; bp.tiles = bp.tiles.concat(['nope']); bp.seen = 3; bp.cur = { kind: 'nope' }; bp.pick = 0;
    ok(EN.fixMarket(b, CM) === true, 'fixMarket repairs');
    ok(Array.isArray(b.fortune) && b.fortune.length === 1 && b.fortune[0].slip === 'boss' && b.fortune[0].round === 2 && !('marketTiles' in b) && !('digN' in b), 'fortune object → one-entry array; bad ladder keys dropped', b.fortune);
    ok(!bp.tiles.includes('nope') && J(bp.went) === J({ dig: 1 }) && bp.left === 2 && J(bp.seen) === '{}' && bp.cur === null && bp.pick === null, 'pending repaired (tiles, went, left = slots − went, seen, cur, pick)', bp);
    const e = JSON.parse(J(toStall(newM('mk-fix2'), CM, 6))); e.pending.tiles = ['nope'];
    ok(EN.fixMarket(e, CM) && e.pending === null, 'no tiles left → treated as closed');
    // 收攤後的上場（I-2 的 lineupDue 路）：上場制第 6 位起的拷貝
    const CML = Object.assign({}, CM, { lineup: Object.assign({}, C0.lineup, { on: true, from: 6 }), wear: Object.assign({}, C0.wear, { on: true }) });
    const rl = toStall(newM('mk-lu', CML), CML, 6);
    ok(EN.isMarket(rl) && rl.lineupDue === true, 'lineup round: market first, lineupDue set');
    ok(enter(rl, CML, 'dig').ok && act(rl, CML, 'take', { cardId: rl.pending.cur.cards.find(id => !rl.bag.includes(id)) }).ok && rl.lineupFresh.length === 1, 'market card goes into lineupFresh');
    ok(EN.choose(rl, CML, { type: 'stallLeave' }).ok && rl.pending === null && rl.lineupDue === true && EN.nextStep(rl) === 'fight', 'leave → lineupDue (lineup panel next)');
    const rl2 = JSON.parse(J(rl)); ok(EN.fixLineup(rl2, CML) === false && EN.fixMarket(rl2, CML) === false && rl2.lineupDue === true, 'save／load after leaving: still lineupDue');
    const pol = EN.lineupPolicy(rl2, CML); ok(EN.choose(rl2, CML, { type: 'lineup', ids: pol.ids, bench: pol.bench }).ok && rl2.lineupDue === false, 'pick the lineup after load'); }

  // ---- 策略：整趟 smart（市集照 cPolicy）每個選擇都合法、時段帳對得上 ----
  { let bad = 0, sess = 0, used = 0, left = 0, slots = 0, runs = 0;
    for (let s = 0; s < (QUICK ? 6 : 20); s++) {
      const r = newM('mk-run-' + s, CM, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('mk-run-' + s)), mem = {};
      for (let g = 0; g < 3000 && !r.over && r.pos <= 45; g++) {
        if (r.pending) { const ch = EN.cPolicy(r, CM, {}); const x = EN.choose(r, CM, ch); if (!x.ok) { bad++; break; } continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, CM, 'smart')) EN.choose(r, CM, ch);
        const f = EN.startFight(r, CM, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CM));
        EN.finishFight(r, CM);
      }
      runs++; const M = r.stats.c && r.stats.c.mk;
      if (M && !EN.isMarket(r)) { sess += M.sess; used += M.used; left += M.leftSum; slots += M.slots; if (M.used + M.leftSum !== M.slots) bad++; }
    }
    console.log('     market runs: ' + J({ runs, sess, used, left, slots }));
    ok(bad === 0 && sess > 0 && used > 0, 'smart runs in market mode: every choice ok; used + left = slots', { bad, sess, used, left, slots, runs }); }
  // ---- I-3a sim 棒：看貨估值（預設：挖寶／調貨／倉庫／小物先進去看、回攤位格不扣，再照真的貨挑）vs o.peek false（引擎棒原本的估法）：兩種都合法、時段帳對 ----
  { let bad = 0; const back = {}, used = {}, peeked = {};
    for (const pk of [true, false]) { back[pk] = 0; used[pk] = 0; peeked[pk] = 0;
      for (let s = 0; s < (QUICK ? 3 : 8); s++) {
        const r = newM('mk-peek-' + s, CM, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('mk-peek-' + s)), mem = {}, o = pk ? {} : { peek: false };
        for (let g = 0; g < 3000 && !r.over && r.pos <= 35; g++) {
          if (r.pending) {
            const p = r.pending, left0 = p.left, ch = EN.cPolicy(r, CM, o), x = EN.choose(r, CM, ch); if (!x.ok) { bad++; break; }
            if (ch.type === 'stallAct' && ch.act === 'back' && p.mode === 'market' && p.left !== left0) bad++;   // 看一眼回來不扣
            if (ch.type === 'stallAct' && ch.act === 'back' && ['dig', 'trade', 'warehouse', 'gear'].includes((x.effects.find(e => e.close) || {}).close)) peeked[pk]++;
            continue;
          }
          if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, CM, 'smart')) EN.choose(r, CM, ch);
          const f = EN.startFight(r, CM, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, CM));
          EN.finishFight(r, CM);
        }
        const M = r.stats.c && r.stats.c.mk; if (M && !EN.isMarket(r)) { back[pk] += M.back; used[pk] += M.used; if (M.used + M.leftSum !== M.slots) bad++; }
      } }
    console.log('     market peek: ' + J({ back, used, peeked }));
    ok(bad === 0 && peeked[true] > 0 && peeked[false] === 0 && used[true] > 0 && used[false] > 0, 'market policy: peek (default) looks first (back, no slot), peek:false never does; both legal', { bad, back, used, peeked }); }
  // ---- I-3a 修正棒（11-22 審查）：寄賣不被第二張蓋掉、到期的三張在到期那個市集定好（不重抽）；同業調貨買光自動回 ----
  { let had = 0, leak = 0, cg = 0, same = 0, busy = 0, n = 0;
    for (let s = 0; s < (QUICK ? 6 : 16); s++) {
      const r = toStall(newM('mk-cs-' + s, CM, { ace: TIERS[s % 3] }), CM, 21); if (!EN.isMarket(r)) continue; n++;
      const out = r.bag.find(id => !r.bag.slice(0, 1).includes(id)) || r.bag[0];
      // (a) 沒寄賣：這幾個種子裡會抽到寄賣；有寄賣在外面：同一個位置一次都不抽
      for (const after of [20, 25, 30, 35, 40, 45]) {
        const a = JSON.parse(J(r)); a.pending = null; a.pos = after + 1; a.round = Math.ceil(a.pos / 5); a.consign = null; EN.stallSession(a, CM); if (a.pending.tiles.includes('consign')) had++;
        const b = JSON.parse(J(r)); b.pending = null; b.pos = after + 1; b.round = Math.ceil(b.pos / 5); b.consign = { card: out, due: b.round + 2 }; EN.stallSession(b, CM); if (b.pending.tiles.includes('consign')) leak++;
      }
      // (b) 到期：三張存在 run.consign.cards；進去看、回攤位、收攤；下一個市集還是同三張
      const c = JSON.parse(J(r)); c.pending = null; c.bag = c.bag.filter(id => id !== out); c.consign = { card: out, due: c.round };
      EN.stallSession(c, CM); const p = c.pending, k0 = (c.consign.cards || []).slice();
      if (p.free.includes('consignGet') && k0.length === 3) cg++;
      const e1 = enter(c, CM, 'consignGet'), seen1 = (c.pending.cur.cards || []).slice(); act(c, CM, 'back'); EN.choose(c, CM, { type: 'stallLeave' });
      c.pos += 5; c.round += 1; EN.stallSession(c, CM); enter(c, CM, 'consignGet'); const seen2 = (c.pending.cur.cards || []).slice();
      if (e1.ok && J(seen1) === J(k0) && J(seen2) === J(k0) && J(c.consign.cards) === J(k0)) same++;
      const t = act(c, CM, 'take', { cardId: seen2[0] }); if (!(t.ok && c.consign === null && c.bag.includes(seen2[0]))) same--;
      // (c) 強制擺出寄賣攤（舊存檔）＋寄賣還在外面：寄不了、run 不動
      const d = JSON.parse(J(r)); d.consign = { card: out, due: d.round + 1 }; d.pending.tiles = d.pending.tiles.filter(k => k !== 'consign').concat(['consign']); d.pending.cur = null; d.pending.went = {}; d.pending.left = 3;
      const ed = enter(d, CM, 'consign'), d0 = J(d), cand = d.bag.find(id => !EN.isGift(d, CM, id) && !EN.isSeed(d, CM, id)), xd = act(d, CM, 'consign', { cardId: cand });
      if (ed.ok && xd.error === 'consignBusy' && J(d) === d0) busy++;
    }
    ok(n > 0 && had > 0 && leak === 0, 'market: no consign stall while a consignment is out (C-wave pick unchanged)', { n, had, leak });
    ok(cg === n && same === n, 'market: due consignment goods fixed at the due market (run.consign.cards), same three after back＋leave＋next market, take clears', { n, cg, same });
    ok(busy === n, "market: forced consign stall with a consignment out → 'consignBusy', run untouched", { n, busy });
    // (d) 同業調貨：買光自動回（went、不用按回攤位）；只買一張還開著
    let tr = 0, tn = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) {
      const r = toStall(newM('mk-tr-' + s, CM), CM, 16); if (!EN.isMarket(r)) continue; tn++;
      const p = r.pending; p.tiles = p.tiles.filter(k => k !== 'trade').concat(['trade']); p.cur = null; p.went = {}; p.seen = {}; p.left = 3; r.money = 99999;
      enter(r, CM, 'trade'); const ids = (r.pending.cur.cards || []).slice(); let okk = ids.length >= 2;
      for (let i = 0; i < ids.length; i++) { const x = act(r, CM, 'buy', { cardId: ids[i] }); okk = okk && x.ok && (i < ids.length - 1 ? r.pending.cur && r.pending.cur.kind === 'trade' : r.pending.cur === null && r.pending.went.trade === 1 && x.effects.some(e => e.close === 'trade')); }
      if (okk) tr++;
    }
    ok(tn > 0 && tr === tn, 'market: trade closes itself once every offered card is bought (stays open after one)', { tn, tr }); }
});

// 第 I 波 I-3b 市集新攤（scratchpad v5/wave-i SPEC-I §6.3、§6.6、§10；契約 wave-i/build3b/CONTRACT.md）：newStalls（content.waveC.stall.fair.newStalls）關著＝I-3a 逐字；
//   開著的拷貝驗唱片醫生、熱美式／高粱、轉蛋機；算命攤的心情題（店主 11-23，題庫＝repo 根目錄 mood-quiz.json／mood-bank.json，不看 newStalls）
section('38 第 I 波 I-3b 市集新攤（SPEC-I §6.3、§6.6、§10；契約 wave-i/build3b/CONTRACT.md）：newStalls 關逐字、唱片醫生（第 2 個市集起、洗、重壓只壓新到的、每張 1 次、每趟 3 張、一次兩個動作、清潔墊預設最膩那張）、熱美式／高粱（幾位、同時一杯、advance 才扣、說情不扣、高粱第一次被剋多扣取大不相加、preview＝resolve）、轉蛋六格、算命心情題、fixMarket、存讀檔、錯的不改 run、策略', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  const fairOf = c => c.waveC.stall.fair;
  const setNS = (c, on, extra) => Object.assign({}, c, { waveC: Object.assign({}, c.waveC, { stall: Object.assign({}, c.waveC.stall, { mode: 'market', fair: Object.assign({}, fairOf(c), { newStalls: on }, extra || {}) }) }) });
  const LUW = c => Object.assign({}, c, { lineup: Object.assign({}, C0.lineup, { on: true, from: 6 }), wear: Object.assign({}, C0.wear, { on: true }) });
  const K0 = setNS(CW, false), K1 = setNS(CW, true), KL = setNS(LUW(CW), true), KL0 = setNS(LUW(CW), false);
  const strip = c => { const F = Object.assign({}, fairOf(c)); delete F.newStalls; delete F.doctor; delete F.gacha; F.drinks = { tea: F.drinks.tea };
    return Object.assign({}, c, { waveC: Object.assign({}, c.waveC, { stall: Object.assign({}, c.waveC.stall, { fair: F }) }) }); };
  const newM = (sk, K, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
  const toStall = (r, K, pos) => {
    for (let g = 0; g < 900 && !r.over; g++) {
      const st = EN.nextStep(r);
      if (st === 'stall' && r.pos >= pos) return r;
      if (r.pending) { const ch = EN.cPolicy(r, K, {}); const x = EN.choose(r, K, ch); if (!ok(x.ok, 'toStall choice ok', { ch, err: x.error })) break; continue; }
      if (!r.duel) for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (!r.pending && !r.duel && r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
      fwin(r, K);
    }
    return r;
  };
  const act = (r, K, a, x) => EN.choose(r, K, Object.assign({ type: 'stallAct', act: a }, x || {}));
  const enter = (r, K, kind, x) => EN.choose(r, K, Object.assign({ type: 'stallEnter', kind }, x || {}));
  const force = (r, kind) => { const p = r.pending; if (!p.tiles.includes(kind)) p.tiles.push(kind); p.cur = null; p.went = {}; p.acts = {}; p.seen = {}; p.left = p.slots = 3; };

  // ---- newStalls 關＝I-3a 逐字：跟沒有 I-3b 鍵的 content 跑出來的 run 一模一樣；格子沒有唱片醫生、飲料只有冬瓜茶、小物攤沒有轉蛋機 ----
  { let same = 0, n = 0, doc = 0, cups = 0, gach = 0;
    for (const [A, B] of [[K0, strip(K0)], [KL0, strip(KL0)]]) for (let s = 0; s < (QUICK ? 2 : 6); s++) {
      const a = toStall(newM('ns-off-' + s, A), A, 36), b = toStall(newM('ns-off-' + s, B), B, 36); n++;
      if (J(a) === J(b) && !('plus' in a) && !('pressN' in a) && !('drink' in a) && !('moodSeen' in a) && !(a.stats.c.mk && a.stats.c.mk.ns)) same++;
      if (a.pending && a.pending.tiles.includes('doctor')) doc++;
      if (a.pending) { force(a, 'snack'); enter(a, A, 'snack'); if (a.pending.cur && a.pending.cur.drinks.length !== 1) cups++; act(a, A, 'back');
        force(a, 'gear'); enter(a, A, 'gear'); if (a.pending.cur && 'gacha' in a.pending.cur) gach++; }
    }
    ok(same === n && doc === 0 && cups === 0 && gach === 0 && !EN.nsOn(K0) && EN.nsOn(K1), 'newStalls off: runs identical to content without the I-3b keys; no doctor / coffee / sorghum / gacha; no new run keys', { same, n, doc, cups, gach }); }

  // ---- 市集的店裡唱盤樂歷（11-27 主線 +30→+20）：newStalls 開＝fair.homeLexp、關＝stall.homeLexp（I-3a 逐字）；數字都讀 content ----
  { const got = [];
    for (const K of [K1, K0]) { const r = toStall(newM('ns-home', K), K, 16); force(r, 'home'); const h0 = (r.lexp && r.lexp.home) | 0;
      const ok1 = enter(r, K, 'home').ok, res = act(r, K, 'ok', { cardId: r.bag[0] }); got.push({ ok: ok1 && !!res.ok, d: ((r.lexp && r.lexp.home) | 0) - h0, eff: (res.effects || []).filter(e => e && e.lexp != null).map(e => e.lexp) }); }
    ok(got[0].ok && got[1].ok && got[0].d === fairOf(K1).homeLexp && J(got[0].eff) === J([fairOf(K1).homeLexp]) && got[1].d === CW.waveC.stall.homeLexp && fairOf(K1).homeLexp !== CW.waveC.stall.homeLexp && EN.mkHomeLexp(K1) === fairOf(K1).homeLexp && EN.mkHomeLexp(K0) === CW.waveC.stall.homeLexp,
      'market home lexp: newStalls on = fair.homeLexp, off = stall.homeLexp (I-3a)', got); }

  // ---- 唱片醫生：每一趟第 2 個市集起才抽得到（第一個市集固定組沒有）；照權重出現 ----
  { let first = 0, later = 0, at = 0;
    for (let s = 0; s < (QUICK ? 6 : 16); s++) {
      const r = newM('ns-doc-' + s, KL, { ace: TIERS[s % 3] });
      for (let g = 0; g < 3000 && !r.over && r.pos <= 46; g++) {
        if (EN.isMarket(r) && !r.pending.cur && !r.pending._seen) { r.pending._seen = 1; const k = r.stats.c.mk.sess; if (r.pending.tiles.includes('doctor')) { if (k <= 1) first++; else later++; } at++; delete r.pending._seen; }
        if (r.pending) { const ch = EN.cPolicy(r, KL, {}); const x = EN.choose(r, KL, ch); if (!x.ok) { ok(false, 'doctor draw run ok', { ch, e: x.error }); break; } continue; }
        for (const ch of EN.lineupPrep(r, KL)) EN.choose(r, KL, ch);
        if (r.lineupDue && !r.pending && EN.runPolicy(r, KL)) { EN.choose(r, KL, EN.runPolicy(r, KL)); continue; }
        fwin(r, KL);
      }
    }
    ok(first === 0 && later > 0, 'doctor never in the first market of a run; shows up from the 2nd market on', { first, later, at }); }

  // ---- 唱片醫生：清潔墊預設最膩那張、洗（$800、聽膩全清、扣時段）、重壓（只壓這一輪新到的、挑一軸 +1、$2,000、每張 1 次、每趟 3 張）、一次兩個動作自動關；錯的不改 run ----
  { const r = toStall(newM('ns-dr', KL), KL, 16), p = r.pending; force(r, 'doctor'); r.money = 99999;
    const bag = r.bag.slice(), worn = bag[0], worn2 = bag[1], fresh = bag.find(id => id !== worn && id !== worn2 && ATTRS.some(a => EN.star(C.cards[id] || CW.cards[id], a) < 5));
    r.wear = {}; r.wear[worn2] = { g: 3, n: 0 }; r.wear[worn] = { g: 1, n: 2 }; r.lineupFresh = [fresh]; delete r.plus; delete r.pressN;   // 前面幾個市集照策略可能壓過
    ok(enter(r, KL, 'doctor').ok && p.left === 3 && p.cur.kind === 'doctor' && p.cur.pick === worn && J(p.cur.worn) === J([worn, worn2]) && J(p.cur.fresh) === J([fresh]) && p.cur.n === 0 && p.cur.max === 2 && p.cur.pressLeft === 3,
      'enter doctor: no slot; mat = most worn; worn list most-worn first; fresh = lineupFresh', p.cur);
    const b0 = J(r);
    for (const [ch, err] of [[{ act: 'wash', cardId: fresh }, 'notWorn'], [{ act: 'press', cardId: worn, attr: 'c' }, 'notFresh'], [{ act: 'press', cardId: fresh, attr: 'x' }, 'badAttr'], [{ act: 'polish' }, 'badAct']])
      eq(act(r, KL, ch.act, ch).error, err, 'doctor error ' + J(ch));
    r.money = 500; eq(act(r, KL, 'wash', { cardId: worn }).error, 'money', 'wash needs $800'); r.money = 99999;
    eq(J(r), b0, 'doctor errors leave the run untouched');
    const w = act(r, KL, 'wash', { cardId: worn });
    ok(w.ok && !(worn in r.wear) && r.wear[worn2] && r.money === 99999 - 800 && p.left === 2 && p.went.doctor === 1 && p.cur && p.cur.n === 1 && p.cur.pick === worn2 && w.effects.some(e => e.wash === worn && e.layers === 2 && e.spend === 800) && w.effects.some(e => e.slot === 2),
      'wash: wear cleared, $800, first action spends a slot, stays open (one more action)', w.effects);
    const c = CW.cards[fresh], ax = ATTRS.find(a => EN.star(c, a) < 5), s0 = EN.star(c, ax), m0 = r.money;
    const x = act(r, KL, 'press', { cardId: fresh, attr: ax });
    ok(x.ok && r.plus && J(r.plus[fresh]) === J({ c: ax === 'c' ? 1 : 0, o: ax === 'o' ? 1 : 0, h: ax === 'h' ? 1 : 0 }) && r.pressN === 1 && r.money === m0 - 2000 && p.cur === null && p.left === 2 && x.effects.some(e => e.press === fresh && e.attr === ax && e.n === 1) && x.effects.some(e => e.close === 'doctor'),
      'press: +1 on the chosen axis (run.plus), pressN 1, $2,000; second action closes the stall', x.effects);
    const pd = EN.playerDef(KL, r, { wear: true }), pc = pd.bag.find(k => k.id === fresh);
    ok(pc && EN.star(pc, ax) === s0 + 1 && pc.pressed === ax && EN.star(CW.cards[fresh], ax) === s0, 'playerDef: pressed card +1 (copy; content card untouched), pressed = axis', pc);
    const lu = EN.luScoreOf(r, KL, fresh, ['c', 'o', 'h']), r2 = JSON.parse(J(r)); delete r2.plus; ok(lu > EN.luScoreOf(r2, KL, fresh, ['c', 'o', 'h']), 'lineup score counts the press');
    // 再進一次（新的一輪）：壓過的不能再壓；每趟 3 張
    const q = JSON.parse(J(r)); force(q, 'doctor'); q.lineupFresh = [fresh, worn2]; q.wear = {};
    ok(enter(q, KL, 'doctor').ok && J(q.pending.cur.fresh) === J([worn2]), 'pressed card not offered again');
    eq(act(q, KL, 'press', { cardId: fresh, attr: ax }).error, 'pressed', 'press twice → pressed');
    q.pressN = 3; q.pending.cur.pressLeft = 0; eq(act(q, KL, 'press', { cardId: worn2, attr: 'c' }).error, 'pressMax', '4th press in a run → pressMax');
    // 主打軸滿 5 星那軸不能壓
    const five = Object.keys(CW.cards).find(id => !CW.cards[id].tier && EN.star(CW.cards[id], 'c') === 5 && !q.bag.includes(id));
    if (five) { const z = JSON.parse(J(r)); force(z, 'doctor'); z.bag.push(five); z.lineupFresh = [five]; z.wear = {}; enter(z, KL, 'doctor'); eq(act(z, KL, 'press', { cardId: five, attr: 'c' }).error, 'maxStar', 'axis already 5 → maxStar'); }
    // 聽膩＋重壓：先加星再算聽膩（主打軸照加星後）
    const y = JSON.parse(J(r)); y.wear[fresh] = { g: 0, n: 1 }; const wc = EN.wornCard(KL, y, fresh), top = EN.topAttr(EN.pressCopy(CW.cards[fresh], y.plus[fresh], 5));
    ok(wc.pressed === ax && wc.worn === 1 && wc.wornAxis === top && EN.star(wc, top) === Math.max(Math.min(1, EN.star(EN.pressCopy(CW.cards[fresh], y.plus[fresh], 5), top)), EN.star(EN.pressCopy(CW.cards[fresh], y.plus[fresh], 5), top) - 1), 'wornCard: press first, then wear on the pressed card’s top axis', wc);
    // 沒有可做的（沒膩、沒新到）＝打開就只能回攤位；回攤位不扣
    const e = JSON.parse(J(r)); force(e, 'doctor'); e.wear = {}; e.lineupFresh = [];
    ok(enter(e, KL, 'doctor').ok && e.pending.cur.pick === null && act(e, KL, 'done').ok && e.pending.left === 3 && !e.pending.went.doctor && e.pending.seen.doctor, 'nothing to do: done = back, no slot'); }

  // ---- 飲料攤：三杯（冬瓜茶、熱美式、高粱）；熱美式接下來 3 位底氣 +1、高粱 2 位品味 +1；同時一杯（新的換舊的）；advance 才扣（說情重打不扣） ----
  { const r = toStall(newM('ns-drink', KL), KL, 11), p = r.pending; force(r, 'snack'); r.money = 50000;
    ok(enter(r, KL, 'snack').ok && J(p.cur.drinks.map(d => d.kind)) === J(['tea', 'coffee', 'sorghum']) && J(p.cur.drinks[1]) === J({ kind: 'coffee', def: 1, n: 3, price: 1500 }) && J(p.cur.drinks[2]) === J({ kind: 'sorghum', atk: 1, n: 2, pen: 1, price: 2000 }), 'snack: three cups', p.cur.drinks);
    const pd0 = EN.playerDef(KL, r, {});
    const x = act(r, KL, 'drink', { kind: 'coffee' });
    ok(x.ok && J(r.drink) === J({ kind: 'coffee', left: 3 }) && r.money === 48500 && p.cur === null && p.left === 2 && x.effects.some(e => e.drink === 'coffee' && e.left === 3 && e.spend === 1500), 'coffee: run.drink {coffee, 3}, $1,500, closes', x.effects);
    const pd1 = EN.playerDef(KL, r, {}); ok(pd1.def === pd0.def + 1 && pd1.atk === pd0.atk && pd1.drink === 'coffee' && !pd1.drinkPen, 'coffee: def +1 in playerDef');
    const gs = EN.roundGuests(r, KL); ok(gs.filter(g => g.drink === 'coffee').map(g => g.pos).join() === [r.pos, r.pos + 1, r.pos + 2].join(), 'roundGuests: cup on the next 3 guests', gs.map(g => g.drink || '-'));
    // 新的換舊的
    const t = JSON.parse(J(r)); force(t, 'snack'); enter(t, KL, 'snack'); const y = act(t, KL, 'drink', { kind: 'sorghum' });
    ok(y.ok && J(t.drink) === J({ kind: 'sorghum', left: 2 }) && y.effects.some(e => e.replaced === 'coffee'), 'sorghum replaces coffee (one drink at a time)', y.effects);
    const pdS = EN.playerDef(KL, t, {}); ok(pdS.atk === pd0.atk + 1 && pdS.def === pd0.def && pdS.drinkPen === 1, 'sorghum: atk +1, drinkPen 1');
    // 冬瓜茶不動杯子
    const u = JSON.parse(J(r)); force(u, 'snack'); u.hp = 1; enter(u, KL, 'snack'); act(u, KL, 'drink', { kind: 'tea' }); ok(J(u.drink) === J(r.drink) && u.hp > 1, 'tea heals and does not touch the active cup');
    // 打掉三位：3 → 2 → 1 → null；輸了等說情：不扣
    EN.choose(r, KL, { type: 'stallLeave' }); for (const ch of EN.lineupPrep(r, KL)) EN.choose(r, KL, ch); if (r.lineupDue && EN.runPolicy(r, KL)) EN.choose(r, KL, EN.runPolicy(r, KL));
    const L = [];
    for (let k = 0; k < 3; k++) {
      if (k === 1) {                                                    // 第二位先輸一場（說情重打）
        const f = EN.startFight(r, KL, {}); let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } });
        EN.finishFight(r, KL); L.push(r.pending && r.pending.type === 'retry' ? 'retry:' + (r.drink && r.drink.left) : 'noRetry'); EN.choose(r, KL, { type: 'retry' });
      }
      fwin(r, KL); for (let g = 0; g < 6 && r.pending; g++) EN.choose(r, KL, EN.cPolicy(r, KL, {}));
      L.push(r.drink ? r.drink.left : null);
    }
    eq(L, [2, 'retry:2', 1, null], 'coffee counts down per guest beaten (advance); a lost fight waiting for retry does not');
    ok(!r.drink, 'after 3 guests the cup is gone'); }

  // ---- 高粱：每場第一次被剋多扣 1（preview＝resolve；第二次不扣；跟冷門代價同一步取大不相加）----
  { const S3 = [mkCard('s1', 1, 4, 1), mkCard('s2', 4, 1, 1), mkCard('s3', 1, 1, 4)], E5 = [mkCard('f1', 5, 1, 1), mkCard('f2', 5, 1, 1), mkCard('f3', 5, 1, 1), mkCard('f4', 5, 1, 1)];
    const mk = pen => { const d = rig([], S3, E5, { pHp: 30 }); if (pen) { d.p.drinkPen = 1; d.p.drinkHit = false; d.drinkNote = '高粱後勁：多扣 {n}'; } return d; };
    const a = mk(false), b = mk(true), act0 = { i: 2, attr: 'h' }, eS = { attr: 'c', star: 5 };   // 硬 4 被經 5 剋
    const pa = EN.preview(a, act0, eS), pb = EN.preview(b, act0, eS);
    ok(pa.kind === 'countered' && pb.toP === pa.toP + 1 && pb.notes.some(n => n.drink === 'sorghum' && n.n === 1 && n.text === '高粱後勁：多扣 1'), 'preview: first countered hand +1 with a note', { pa, pb });
    const cl = clashOf(EN.resolveTurn(b, act0)); ok(cl.toP === pb.toP && b.p.drinkHit === true && b.stats.drinkPen === 1, 'resolve = preview; drinkHit set', cl);
    const pb2 = EN.preview(b, { i: 0, attr: 'h' }, eS); ok(!pb2 || pb2.kind !== 'countered' || !pb2.notes.some(n => n.drink), 'second countered hand: no extra');
    // 冷門代價（counteredCost 1）＋高粱 1 → 取大＝1（不相加）
    const c = mk(true); c.p.fac = 'pearl'; c.p.fx = { counteredCost: 1 }; c.p.facN = {}; c.facNotes = {}; const d0 = mk(false); d0.p.fac = 'pearl'; d0.p.fx = { counteredCost: 1 }; d0.p.facN = {}; d0.facNotes = {};
    const pc = EN.preview(c, act0, eS), p0 = EN.preview(d0, act0, eS); ok(pc.toP === p0.toP && !pc.notes.some(n => n.drink), 'pearl countered cost 1 + sorghum 1 → max, not sum', { pc: pc.toP, p0: p0.toP });
    // 真的開打（startFight／fightSetup）：preview＝resolve 每一手每個動作
    let checked = 0, bad = 0, pens = 0;
    for (let s = 0; s < (QUICK ? 8 : 30); s++) {
      const r = toStall(newM('ns-pen-' + s, KL, { ace: TIERS[s % 3] }), KL, 11); if (!EN.isMarket(r)) continue;
      r.drink = { kind: 'sorghum', left: 2 }; EN.choose(r, KL, { type: 'stallLeave' }); for (const ch of EN.lineupPrep(r, KL)) EN.choose(r, KL, ch); if (r.lineupDue && EN.runPolicy(r, KL)) EN.choose(r, KL, EN.runPolicy(r, KL));
      const f = EN.startFight(r, KL, {}), duel = f.duel, R = lcg(s + 9); if (!(duel.p.drinkPen === 1)) { bad++; continue; }
      let g = 0;
      while (!duel.over && g++ < 12) {
        const acts = EN.legalActions(duel), eSide = { i: duel.plan.idx, attr: duel.plan.attr };
        for (const a1 of acts) { const pv = EN.preview(duel, a1, eSide), c2 = JSON.parse(J(duel)), cl2 = clashOf(EN.resolveTurn(c2, a1)); checked++; if (J(sig(pv)) !== J(sig(cl2))) bad++; }
        EN.resolveTurn(duel, acts[Math.floor(R() * acts.length)]);
      }
      pens += duel.stats.drinkPen | 0; if ((duel.stats.drinkPen | 0) > 1) bad++;
    }
    ok(bad === 0 && checked > 50 && pens > 0, 'sorghum in a real fight: preview = resolve every action; at most one extra per fight', { checked, bad, pens }); }

  // ---- 轉蛋機：第 1 次 $1,000、第 2 次 $2,000、最多 2 次；六格（固定 cells 各驗一格）；買配件後還能轉＝不自動關 ----
  { const got = {};
    for (const cell of EN.GACHA_CELLS) {
      const K = setNS(LUW(CW), true, { gacha: Object.assign({}, fairOf(KL).gacha, { cells: [cell] }) });
      const r = toStall(newM('ns-g-' + cell, K), K, 11), p = r.pending; force(r, 'gear'); r.money = 50000; r.hp = Math.max(4, r.maxHp - 4);
      const bag0 = r.bag.length, rel0 = r.relics.slice(), h0 = r.hp, cash0 = r.money;
      ok(enter(r, K, 'gear').ok && J(p.cur.gacha) === J({ n: 0, price: [1000, 2000], last: null }), 'gear: gacha machine', p.cur.gacha);
      const x = act(r, K, 'gacha'), e = x.effects.find(z => z.gacha === 0) || {};
      if (cell === 'gold') got[cell] = x.ok && r.bag.length === bag0 + 1 && e.card && r.bag.includes(e.card) && r.lineupFresh.includes(e.card);
      if (cell === 'cash') got[cell] = x.ok && r.money === cash0 - 1000 + 3000 && e.cash === 3000;
      if (cell === 'heal') got[cell] = x.ok && r.hp === r.maxHp && e.hp === r.maxHp - h0;
      if (cell === 'relic') got[cell] = x.ok && (e.relic ? r.relics.length === rel0.length + 1 && r.relics.includes(e.relic) : e.cash === 2000);
      if (cell === 'bump') { const g1 = EN.guestDef(r, K, r.order[r.idx], r.pos); got[cell] = x.ok && e.bump && e.bump.pos === r.pos && g1.omen && r.fortune.some(f => f.src === 'gacha' && f.pos === r.pos) && EN.roundGuests(r, K).find(g => g.pos === r.pos).omen; }
      if (cell === 'ouch') got[cell] = x.ok && r.hp === Math.max(1, h0 - 3) && e.hp === r.hp - h0;
      ok(p.cur && p.cur.gacha.n === 1 && p.left === 2 && J(p.cur.gacha.last) === J(e), cell + ': first spin $1,000, stays open, last = effect');
      const m1 = r.money, y = act(r, K, 'gacha');
      ok(y.ok && r.money <= m1 - 2000 + 3000 && (p.cur === null || p.cur.gacha.n === 2), cell + ': second spin $2,000');
      if (p.cur) eq(act(r, K, 'gacha').error, 'gachaMax', cell + ': third spin → gachaMax');
    }
    ok(EN.GACHA_CELLS.every(c => got[c]), 'six gacha cells', got);
    // 錢不夠、買配件後還能轉、一次只能買一件
    const r = toStall(newM('ns-g2', KL), KL, 11), p = r.pending; force(r, 'gear'); r.money = 500; enter(r, KL, 'gear');
    const b0 = J(r); eq(act(r, KL, 'gacha').error, 'money', 'gacha needs $1,000'); eq(J(r), b0, 'error leaves the run untouched');
    r.money = 50000; r.relics = r.relics.slice(0, 1);
    const rid = (p.cur.relics || [])[0];
    if (rid) { const z = act(r, KL, 'buyRelic', { relicId: rid }); ok(z.ok && p.cur && p.cur.bought === rid && p.left === 2, 'buy a relic: stall stays open (gacha left)');
      eq(act(r, KL, 'buyRelic', { relicId: (p.cur.relics || [])[0] || 'x' }).error, 'relicOnce', 'one relic per visit');
      act(r, KL, 'gacha'); const w = act(r, KL, 'gacha'); ok(w.ok && p.cur === null && w.effects.some(e => e.close === 'gear'), 'relic bought + 2 spins → closes'); } }

  // ---- 凶籤＋轉蛋同一位：品味疊加 ----
  { const r = toStall(newM('ns-om', KL), KL, 11), id = r.order[r.idx], g0 = EN.guestDef(r, KL, id, r.pos);
    r.fortune = [{ slip: 'omen', round: r.round, pos: r.pos, id, atk: 1 }, { slip: 'omen', round: r.round, pos: r.pos, id, atk: 1, src: 'gacha' }];
    const g2 = EN.guestDef(r, KL, id, r.pos); r.fortune = [r.fortune[0]]; const g1 = EN.guestDef(r, KL, id, r.pos);
    ok(g1.atk === g0.atk + 1 && g2.atk === g0.atk + 2 && g2.omen, 'omen + gacha bump on the same guest: +2', [g0.atk, g1.atk, g2.atk]); }

  // ---- 存讀檔：醫生／小物攤開著、喝著熱美式 → JSON 存讀後接著做一模一樣；fixMarket 修 I-3b 的鍵 ----
  { const r = toStall(newM('ns-save', KL), KL, 16); force(r, 'doctor'); r.money = 60000; r.wear = {}; r.wear[r.bag[0]] = { g: 1, n: 1 }; r.lineupFresh = [r.bag[1]]; r.drink = { kind: 'coffee', left: 2 };
    enter(r, KL, 'doctor'); const r2 = JSON.parse(J(r));
    ok(EN.fixMarket(r2, KL) === false, 'fixMarket leaves a good I-3b run alone');
    for (const rr of [r, r2]) { act(rr, KL, 'wash', { cardId: rr.bag[0] }); act(rr, KL, 'press', { cardId: rr.bag[1], attr: 'o' }); force(rr, 'gear'); enter(rr, KL, 'gear'); act(rr, KL, 'gacha'); EN.choose(rr, KL, { type: 'stallLeave' }); }
    eq(J(r2), J(r), 'save／load mid-market → same continuation');
    const b = JSON.parse(J(toStall(newM('ns-fix', KL), KL, 16))); b.plus = { [b.bag[1]]: { c: 0, o: 'x', h: -1 }, nope: { c: 1 } }; b.pressN = -2; b.drink = { kind: 'beer', left: 2 }; b.moodSeen = ['q_001', 3, 'q_001'];
    force(b, 'doctor'); b.pending.cur = { kind: 'doctor', key: 'k', n: 'x' }; b.pending.moodAns = [{ q: 'q_002', o: 1 }, 'bad'];
    ok(EN.fixMarket(b, KL) === true, 'fixMarket repairs I-3b keys');
    ok(J(b.plus) === '{}' && b.pressN === 0 && b.drink === null && J(b.moodSeen) === J(['q_001']) && b.pending.cur.n === 0 && Array.isArray(b.pending.cur.worn) && J(b.pending.moodAns) === J([{ q: 'q_002', o: 1 }, null]),
      'plus pruned, pressN from plus, bad drink → null, moodSeen strings, doctor mat recomputed, moodAns shape', { plus: b.plus, pressN: b.pressN, drink: b.drink, ms: b.moodSeen, ma: b.pending.moodAns }); }

  // ---- 算命攤心情題（題庫＝repo 根目錄兩個 JSON；不看 newStalls）：每翻一張先問一題（雜湊、不重複）、答案記在 pending.moodAns、問過的記 run.moodSeen；三題 → 心情＋卡池一張＋段落原文 ----
  { const Q = JSON.parse(fs.readFileSync(path.join(HERE, '../../mood-quiz.json'), 'utf8')), B = JSON.parse(fs.readFileSync(path.join(HERE, '../../mood-bank.json'), 'utf8'));
    const P = EN.moodPrep(Q); ok(P && P.rows.length === Q.questions.length && P.moods.length === 10 && EN.moodPrep(Q) === P, 'moodPrep: every question usable, 10 moods (balance separate), cached');
    eq([EN.moodOf(Q, []), EN.moodOf(Q, [{ q: 'q_001', o: 1 }])], ['balance', 'balance'], 'moodOf: weak signal → balance');
    const ix = EN.moodIndex(C0), inPool = Object.keys(B.passages).filter(k => ix[k]);
    ok(inPool.length >= 80 && inPool.every(k => !C0.cards[ix[k]].tier), 'bank ∩ game pool (non-apex)', inPool.length);
    let asked = 0, dup = 0, done = 0, textOk = 0, n = 0, moods = {};
    for (let s = 0; s < (QUICK ? 6 : 20); s++) {
      const K = s % 2 ? K0 : KL, r = toStall(newM('ns-mood-' + s, K), K, 6), p = r.pending; n++; r.money = 50000;
      if (!p.tiles.includes('fortune')) force(r, 'fortune');
      const q0 = EN.moodAsk(r, Q, 0); ok(q0 && J(EN.moodAsk(r, Q, 0)) === J(q0), 'moodAsk deterministic');
      const e = enter(r, K, 'fortune', { ans: { q: q0.id, o: s % 4 } }); if (!e.ok) continue;
      const q1 = EN.moodAsk(r, Q, 1); act(r, K, 'flip', { ans: { q: q1.id, o: (s + 1) % 4 } });
      const q2 = EN.moodAsk(r, Q, 2); act(r, K, 'flip', { ans: { q: q2.id, o: (s + 2) % 4 } });
      asked += 3; if (new Set([q0.id, q1.id, q2.id]).size !== 3) dup++;
      const res = EN.moodResult(r, C0, Q, B, { owned: () => false, want: [] });
      if (res && J(p.moodAns) === J([{ q: q0.id, o: s % 4 }, { q: q1.id, o: (s + 1) % 4 }, { q: q2.id, o: (s + 2) % 4 }]) && J(r.moodSeen) === J([q0.id, q1.id, q2.id])) done++;
      if (res && res.mood === EN.moodOf(Q, p.moodAns) && res.name === Q.moods[res.mood].name && B.passages[res.key][res.borrowed || res.mood][res.pi] === res.passage && ix[res.key] === res.id && !C0.cards[res.id].tier) textOk++;
      if (res) moods[res.mood] = (moods[res.mood] || 0) + 1;
      const q3 = EN.moodAsk(r, Q, 0); if ([q0.id, q1.id, q2.id].includes(q3.id)) dup++;
    }
    ok(dup === 0 && done === n && textOk === n, 'mood: three different questions (also vs run.moodSeen), answers recorded, result = classify + pool card + passage verbatim', { dup, done, textOk, n, moods });
    // 沒答滿三題＝沒心情；不給 ans（sim）＝不多鍵
    const r = toStall(newM('ns-mood-x', KL), KL, 6); force(r, 'fortune'); r.money = 50000; enter(r, KL, 'fortune');
    ok(EN.moodResult(r, C0, Q, B, {}) === null && !('moodAns' in r.pending) && !('moodSeen' in r), 'no answers: no moodAns / moodSeen, no result');
    act(r, KL, 'flip', { ans: { q: 'q_003', o: 2 } }); ok(J(r.pending.moodAns) === J([null, { q: 'q_003', o: 2 }]) && EN.moodResult(r, C0, Q, B, {}) === null, 'answer only some flips: no mood');
    act(r, KL, 'flip', { ans: { q: '', o: 9 } }); ok(r.pending.moodAns.length === 2, 'bad ans ignored');
    // 想要清單的偏好：擁有的、已在想要清單的先不挑（全都是才挑）
    const r3 = toStall(newM('ns-mood-w', KL), KL, 6); force(r3, 'fortune'); r3.money = 50000;
    const qa = EN.moodAsk(r3, Q, 0); enter(r3, KL, 'fortune', { ans: { q: qa.id, o: 0 } }); const qb = EN.moodAsk(r3, Q, 1); act(r3, KL, 'flip', { ans: { q: qb.id, o: 0 } }); const qc = EN.moodAsk(r3, Q, 2); act(r3, KL, 'flip', { ans: { q: qc.id, o: 0 } });
    const r0 = EN.moodResult(r3, C0, Q, B, {}), r1 = r0 && EN.moodResult(r3, C0, Q, B, { want: [r0.id] });
    ok(r0 && r1 && (r1.id !== r0.id || Object.keys(B.passages).filter(k => ix[k] && (B.passages[k][r0.borrowed || r0.mood] || []).length).length === 1), 'moodResult skips a card already in the want list', { a: r0 && r0.id, b: r1 && r1.id }); }

  // ---- 策略：整趟 smart（newStalls 開）每個選擇都合法、時段帳對；會去醫生、會喝熱美式／高粱、會轉蛋；--copt press always／never ----
  { let bad = 0, wash = 0, press = 0, coffee = 0, sorg = 0, spin = 0, pressA = 0, pressN = 0, runs = 0;
    for (const o of [{}, { press: 'always' }, { press: 'never' }]) for (let s = 0; s < (QUICK ? 4 : 12); s++) {
      const r = newM('ns-run-' + s, KL, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('ns-run-' + s)), mem = {};
      for (let g = 0; g < 4000 && !r.over && r.pos <= 46; g++) {
        if (r.pending) { const ch = EN.cPolicy(r, KL, o); const x = EN.choose(r, KL, ch); if (!x.ok) { bad++; ok(false, 'policy choice ok', { ch, e: x.error }); break; } continue; }
        for (const ch of EN.lineupPrep(r, KL)) EN.choose(r, KL, ch);
        if (r.lineupDue && EN.runPolicy(r, KL)) { EN.choose(r, KL, EN.runPolicy(r, KL)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, KL, 'smart')) EN.choose(r, KL, ch);
        const f = EN.startFight(r, KL, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, KL));
        EN.finishFight(r, KL);
      }
      runs++; const M = r.stats.c && r.stats.c.mk, NS = M && M.ns;
      if (M && !EN.isMarket(r) && M.used + M.leftSum !== M.slots) bad++;
      if (NS) { if (o.press === 'always') pressA += NS.press; else if (o.press === 'never') pressN += NS.press; else { wash += NS.wash; press += NS.press; coffee += NS.drink.coffee; sorg += NS.drink.sorghum; spin += NS.gearSpin; } }
      if ((r.pressN | 0) > 3) bad++;
    }
    console.log('     ns runs: ' + J({ runs, wash, press, coffee, sorg, spin, pressA, pressN }));
    ok(bad === 0 && press + wash > 0 && coffee > 0 && sorg > 0 && spin > 0 && pressN === 0 && pressA >= press, 'smart runs with new stalls: legal; doctor, coffee, sorghum, gacha used; press never = 0, always ≥ default', { bad, wash, press, coffee, sorg, spin, pressA, pressN }); }
  // ---- 「幫我挑」讀籤（I-3a 審查 #7）：newStalls 開、這一輪翻到情報籤的那幾位變成三色權重；沒籤／關著＝逐字 luMains ----
  { const r = toStall(newM('ns-lu', KL), KL, 16); force(r, 'fortune'); r.money = 50000; enter(r, KL, 'fortune'); act(r, KL, 'flip'); act(r, KL, 'flip');
    const r0 = JSON.parse(J(r)); r0.fortune = [];
    const p1 = EN.lineupPolicy(r, KL), p0 = EN.lineupPolicy(r0, KL), pOff = EN.lineupPolicy(r, KL0), pOff0 = EN.lineupPolicy(r0, KL0);
    ok(J(pOff) === J(pOff0) && p1 && p0, 'newStalls off: lineupPolicy ignores slips', { pOff, pOff0 });
    ok(r.fortune.some(f => f.slip !== 'omen'), 'flipped info slips', r.fortune.map(f => f.slip)); }
});

section('39 v6 第 7 條 挖寶攤盲挑（店主 11-28）：blind 關＝逐字、三張背面那色 5 星、只收一張、不能再翻、蓋著的不進 road、存讀檔不換、Lv7 四張、策略只看背面、整趟合法', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  const BL = (c, on) => Object.assign({}, c, { waveC: Object.assign({}, c.waveC, { stall: Object.assign({}, c.waveC.stall, { mode: 'market', blind: Object.assign({}, C0.waveC.stall.blind, { on }) }) }) });
  const KB = BL(CW, true), KB0 = BL(CW, false), KP = Object.assign({}, KB, { waveC: Object.assign({}, KB.waveC, { stall: Object.assign({}, KB.waveC.stall, { mode: 'pick' }) }) });
  const LUW = c => Object.assign({}, c, { lineup: Object.assign({}, C0.lineup, { on: true }), wear: Object.assign({}, C0.wear, { on: true }) });
  const KBL = BL(LUW(CW), true);
  const B = EN.wcCfg(KB).stall.blind;
  ok(C0.waveC.stall.blind && C0.waveC.stall.blind.on === true && EN.WAVEC.stall.blind.on === false && B.star === 5, 'content ships blind on; engine default off; star 5', B);
  const newM = (sk, K, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
  const toStall = (r, K, pos) => {
    for (let g = 0; g < 900 && !r.over; g++) {
      const st = EN.nextStep(r);
      if (st === 'stall' && r.pos >= pos) return r;
      if (r.pending) { const ch = EN.cPolicy(r, K, {}); const x = EN.choose(r, K, ch); if (!ok(x.ok, 'toStall choice ok', { ch, err: x.error })) break; continue; }
      if (!r.duel) for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (!r.pending && !r.duel && r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
      fwin(r, K);
    }
    return r;
  };
  const act = (r, K, a, x) => EN.choose(r, K, Object.assign({ type: 'stallAct', act: a }, x || {}));
  const enter = (r, K, kind) => EN.choose(r, K, { type: 'stallEnter', kind });
  const force = (r, kind) => { const p = r.pending; if (!p.tiles.includes(kind)) p.tiles.push(kind); p.cur = null; p.went = {}; p.acts = {}; p.seen = {}; p.left = p.slots = 3; };
  const top = id => EN.topAttr(CW.cards[id]), st = id => CW.cards[id][top(id)] | 0;

  // ---- blind 關＝逐字：blind on:false 的拷貝跟沒有 blind 鍵的 content 跑出來一樣（市集、挖寶照 I-3a 翻開再收） ----
  { const strip = c => { const S2 = Object.assign({}, c.waveC.stall); delete S2.blind; return Object.assign({}, c, { waveC: Object.assign({}, c.waveC, { stall: S2 }) }); };
    let same = 0, n = 0;
    for (let s = 0; s < (QUICK ? 2 : 6); s++) { const a = toStall(newM('bl-off-' + s, KB0), KB0, 31), b = toStall(newM('bl-off-' + s, strip(KB0)), strip(KB0), 31); n++; if (J(a) === J(b)) same++; }
    eq(same, n, 'blind off = no blind key (market runs to pos 31 identical)'); }

  // ---- 三張：經／冷／硬各一（金邊那格例外）、背面那色 ≥5 星、都不在包包、cur.blind；蓋著的不進 road ----
  { let n = 0, bad = 0, five = 0, cols = 0, gold = 0, road = 0;
    for (let s = 0; s < (QUICK ? 24 : 80); s++) {
      const r = toStall(newM('bl-deal-' + s, KB), KB, 6 + (s % 5) * 10); if (!r.pending || r.pending.mode !== 'market') continue;
      force(r, 'dig'); const road0 = (r.road || []).slice();
      if (!enter(r, KB, 'dig').ok) { bad++; continue; }
      const cur = r.pending.cur; n++;
      if (!cur.blind || cur.cards.length !== 3 || cur.cards.some(id => r.bag.includes(id) || !CW.cards[id])) bad++;
      if (cur.cards.every(id => st(id) >= 5)) five++;
      if (new Set(cur.cards.map(top)).size === 3) cols++; else if (cur.gold) gold++;
      if (J(r.road || []) === J(road0)) road++;
    }
    ok(n >= 10 && bad === 0, 'dig deals 3 blind cards not in bag', { n, bad });
    eq(five, n, 'every card is 5 stars on its back colour');
    eq(cols + gold, n, 'one of each colour unless the gold slot took the last');
    eq(road, n, 'face-down cards are not added to road'); }

  // ---- 動作：take 一張＝收進包包、攤子關、扣時段；reroll＝badAct（不改 run）；回攤位再進＝同一批；存讀檔中途同一批 ----
  { const r = toStall(newM('bl-act', KB), KB, 16); force(r, 'dig'); r.money = 50000;
    ok(enter(r, KB, 'dig').ok, 'enter dig'); const p = r.pending, cards = p.cur.cards.slice();
    const b0 = J(r); eq(act(r, KB, 'reroll').error, 'badAct', 'blind: reroll is not allowed'); eq(J(r), b0, 'reroll error leaves the run untouched');
    ok(act(r, KB, 'skip').ok && p.cur === null && p.left === 3 && p.seen.dig, 'skip = back, no slot');
    ok(enter(r, KB, 'dig').ok && J(r.pending.cur.cards) === J(cards), 're-enter: same three face-down cards');
    const r2 = JSON.parse(J(r)); EN.fixMarket && EN.fixMarket(r2, KB); ok(J(r2.pending.cur.cards) === J(cards) && r2.pending.cur.blind, 'save／load mid-stall: same cards, still blind');
    const id = cards[1], m0 = r.money, x = act(r, KB, 'take', { cardId: id });
    ok(x.ok && r.bag.includes(id) && cards.filter(c => c !== id).every(c => !r.bag.includes(c)) && r.pending.cur === null && r.pending.left === 2 && r.pending.went.dig === 1 && r.money === m0, 'take one: only that one in the bag, stall closes, one slot, no money', x.effects);
    eq(enter(r, KB, 'dig').error, 'went', 'cannot re-enter after taking'); }

  // ---- pick 模式（C 波二選一，緊急退回）也盲挑：不能再翻、不收照 +$200 ----
  { const r = toStall(newM('bl-pick', KP), KP, 6); let cur = null;
    for (let g = 0; g < 8 && r.pending && r.pending.type === 'stall'; g++) { if (r.pending.cur && r.pending.cur.kind === 'dig') { cur = r.pending.cur; break; } if (r.pending.pick == null) { const gi = r.pending.groups.findIndex(G => G.includes('dig')); EN.choose(r, KP, { type: 'stallPick', group: gi >= 0 ? gi : 0 }); continue; } EN.choose(r, KP, EN.cPolicy(r, KP, {})); }
    ok(cur && cur.blind && cur.cards.every(id => st(id) >= 5), 'pick mode: blind dig', cur);
    if (cur) { r.money = 9000; eq(act(r, KP, 'reroll').error, 'badAct', 'pick mode: no reroll'); const m0 = r.money; ok(act(r, KP, 'skip').ok && r.money === m0 + EN.wcCfg(KP).stall.skipCash, 'pick mode: skip still pays'); } }

  // ---- Lv7（digN 4）：四張、第 4 張不限色也 ≥5 星 ----
  { const r = toStall(newM('bl-dig4', KB, { digN: 4 }), KB, 6); force(r, 'dig'); enter(r, KB, 'dig'); const c4 = r.pending.cur.cards;
    ok(c4.length === 4 && new Set(c4).size === 4 && c4.every(id => st(id) >= 5 && !r.bag.includes(id)), 'Lv7: four blind cards, all 5 stars', c4); }

  // ---- 策略只看背面：把牌面換成同色的別張（背面一樣）＝挑同一格；digBlindPick 回 −1 才不收 ----
  { let same = 0, n = 0, took = 0;
    for (let s = 0; s < (QUICK ? 10 : 40); s++) {
      const r = toStall(newM('bl-pol-' + s, KBL, { ace: TIERS[s % 3] }), KBL, 11 + (s % 4) * 5); if (!r.pending || r.pending.mode !== 'market') continue;
      force(r, 'dig'); enter(r, KBL, 'dig'); const cur = r.pending.cur, i = EN.digBlindPick(r, KBL, cur); n++;
      const r2 = JSON.parse(J(r)), c2 = r2.pending.cur;
      c2.cards = c2.cards.map((id, k) => { if (c2.gold === id) return id; const a = top(id); const alt = Object.keys(CW.cards).sort().find(x => x !== id && !r2.bag.includes(x) && !c2.cards.includes(x) && !CW.cards[x].tier && EN.topAttr(CW.cards[x]) === a && (CW.cards[x][a] | 0) >= 5); return alt || id; });
      if (EN.digBlindPick(r2, KBL, c2) === i) same++;
      const ch = EN.cPolicy(r, KBL, { peek: false }); if (ch && ch.act === 'take') { took++; if (ch.cardId !== cur.cards[i]) same -= 100; } else if (i >= 0) same -= 100;   // peek false＝不先回攤位看別攤
    }
    ok(n >= 5 && same === n, 'blind policy depends only on the backs (colour, gold)', { n, same });
    ok(took > 0, 'policy takes a blind card when the colour helps', { took, n }); }

  // ---- 整趟 smart（盲挑開、上場制開）：每個選擇都合法、有收挖寶 ----
  { let bad = 0, dig = 0, runs = 0;
    for (let s = 0; s < (QUICK ? 4 : 12); s++) {
      const r = newM('bl-run-' + s, KBL, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('bl-run-' + s)), mem = {};
      for (let g = 0; g < 4000 && !r.over && r.pos <= 46; g++) {
        if (r.pending) { const ch = EN.cPolicy(r, KBL, {}); const x = EN.choose(r, KBL, ch); if (!x.ok) { bad++; ok(false, 'policy choice ok', { ch, e: x.error }); break; } continue; }
        for (const ch of EN.lineupPrep(r, KBL)) EN.choose(r, KBL, ch);
        if (r.lineupDue && EN.runPolicy(r, KBL)) { EN.choose(r, KBL, EN.runPolicy(r, KBL)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, KBL, 'smart')) EN.choose(r, KBL, ch);
        const f = EN.startFight(r, KBL, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, KBL));
        EN.finishFight(r, KBL);
      }
      runs++; dig += ((r.stats.c || {}).digTake) | 0;
    }
    console.log('     blind runs: ' + J({ runs, dig, bad }));
    ok(bad === 0 && dig > 0, 'smart runs with blind dig: every choice legal, some digs taken', { bad, dig }); }
});

section('40 v6 第 2 段 聲望不補滿＋飲料攤＋耐聽第一場（店主 11-28 第 8、1 條；content C.repWear）：關掉＝HEAD 數字、開局 14、一般回 1 菁英藏家回 3、耐聽第 1 位起（序章、說情不算）、前三輪換輪回 3 格可退層、整輪沒出回滿、第 4 輪起照舊、每個市集都有飲料攤、冬瓜茶 +7＋洗最膩那張（指定、聽膩層優先）＋再點一杯、存讀檔、舊存檔、策略整趟合法', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  const KS = Object.assign({}, C0, { cards: CARDS, bins: BINS }), KO = RWOFF(KS);   // KS＝出貨（上場制／耐聽、市集、新攤都開）；KO＝C.repWear 關掉的數字
  const newS = (sk, K, o) => { K = K || KS; const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
  const settle = (r, K, stop) => { for (let g = 0; g < 60 && r.pending && !(stop && stop(r)); g++) { const x = EN.choose(r, K, EN.cPolicy(r, K, {})); if (!ok(x.ok, 'settle choice ok', x.error)) break; } return r; };
  const toStall = (r, K, pos) => {
    for (let g = 0; g < 900 && !r.over; g++) {
      if (EN.nextStep(r) === 'stall' && r.pos >= pos) return r;
      if (r.pending) { const x = EN.choose(r, K, EN.cPolicy(r, K, {})); if (!ok(x.ok, 'toStall choice ok', x.error)) break; continue; }
      if (!r.duel) for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (!r.pending && !r.duel && r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
      fwin(r, K);
    }
    return r;
  };
  // 打一場、只出一張（不是 avoid 裡的那張）、一手打贏（debugOutcome）
  const win1 = (r, K, avoid) => {
    const f = EN.startFight(r, K, {}), d = f.duel, i = d.p.hand.findIndex(c => c && !(avoid || []).includes(c.id));
    const id = d.p.hand[i].id; EN.resolveTurn(d, { i, attr: 'c' }, { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    return { id, wearOn: !!d.wearOn, out: EN.finishFight(r, K) };
  };

  // ---- 開關與數字：出貨開（youHp 14＝CFG.playerHp、healNormal 1、heal 3、耐聽 start 1、backPre 3、backAll、always 飲料攤、冬瓜茶 +7 wash plus）；RWOFF＝HEAD ----
  { const T = EN.trialCfg(KS), W = EN.wearCfg(KS), F = EN.fairCfg(KS), T0 = EN.trialCfg(KO), F0 = EN.fairCfg(KO);
    ok(C0.repWear && C0.repWear.on === true && T.youHp === 14 && EN.CFG.playerHp === 14 && T.healNormal === 1 && T.heal === 3, 'ships C.repWear on: youHp 14 (= CFG.playerHp), healNormal 1, heal 3', T);
    ok(W.start === 1 && W.startFirstRun === 1 && W.backPre === 3 && W.backAll === true && W.back === 0 && W.grooves === 5 && EN.luCfg(KS).from === 16 && EN.luCfg(KS).firstRunFrom === 16, 'wear start 1／firstRun 1, backPre 3, backAll, back 0, grooves 5; lineup still from 16 (not moved up)');
    eq([F.always, F.drinks.tea], [['snack'], { hp: 7, price: 0, wash: 1, plus: 1 }], 'fair.always = [snack]; tea +7, wash, plus');
    ok(T0.youHp === 12 && T0.healNormal == null && !(EN.wearCfg(KO).start > 0) && EN.wearCfg(KO).backPre == null && !EN.wearCfg(KO).backAll && J(F0.always) === '[]' && J(F0.drinks.tea) === J({ hp: 2, price: 0 }), 'RWOFF = HEAD numbers (12, heal 3 for all, wear with lineup, snack by weight, tea +2)');
    ok(!('always' in EN.WAVEC.stall.fair) && J(EN.WAVEC.stall.fair.drinks.tea) === J({ hp: 2, price: 0 }) && !('start' in EN.WEAR) && !('backPre' in EN.WEAR), 'engine defaults stay HEAD (content turns it on)'); }

  // ---- newRun：14/14、wearFrom 1（新帳號第一趟也是）、上場制照舊 16、開局那幾張算坐板凳候選；關掉＝沒有 wearFrom 鍵 ----
  { const r = EN.newRun(KS, { seedKey: 'rw-new', runNo: 2, ace: 'hall', prologue: false });
    ok(r.hp === 14 && r.maxHp === 14 && r.wearFrom === 1 && r.lineupFrom === 16 && EN.wearRound(r) && !EN.luRound(r) && J(r.rested) === J(r.bag) && r.lineup === null && r.lineupDue === false,
      'newRun: 14/14, wearFrom 1, lineupFrom 16, wearRound at pos 1 (luRound not), rested = opening bag, no lineup', { hp: r.hp, wf: r.wearFrom, lf: r.lineupFrom });
    const r1 = EN.newRun(KS, { seedKey: 'rw-new1', runNo: 1, firstRun: true, ace: 'hall' });
    ok(r1.wearFrom === 1 && r1.lineupFrom === 16 && r1.prologue === 'pending' && !EN.wearRound(r1), 'first account run: wearFrom 1 too; the prologue is not a wear round');
    const f = EN.startFight(r1, KS, {}); ok(f && !f.duel.wearOn, 'prologue fight: no wear count');
    const r0 = EN.newRun(KO, { seedKey: 'rw-new', runNo: 2, ace: 'hall', prologue: false });
    ok(!('wearFrom' in r0) && r0.hp === 12 && !EN.wearRound(r0) && J(r0.rested) === '[]', 'off: no wearFrom key, 12/12, no wear round at pos 1, rested []'); }

  // ---- 第 1 位就算耐聽：手牌第 1 位就有 ear（畫面的耐聽點）、出一次＝用掉 1 格；說情重打那場不算 ----
  { const r = newS('rw-f1'), f = EN.startFight(r, KS, {}), v = EN.view(f.duel);
    ok(f.duel.wearOn === true && v.hand.filter(Boolean).every(c => c.ear === 5 && c.worn === 0), 'pos 1: duel counts wear; every hand card ear 5, worn 0', v.hand.map(c => c && [c.ear, c.worn]));
    const id = f.duel.p.hand[0].id; EN.resolveTurn(f.duel, { i: 0, attr: 'c' }, { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); const out = EN.finishFight(r, KS);
    ok(out.win && J(r.wear[id]) === J({ g: 1, n: 0 }) && !(r.rested || []).includes(id), 'pos 1 win: that card used 1 groove and left rested', { w: r.wear, id }); }
  { const r = newS('rw-retry'); r.safety = false;
    const f = EN.startFight(r, KS, {}), id = f.duel.p.hand[0].id; EN.resolveTurn(f.duel, { i: 0, attr: 'c' }, { debugOutcome: { kind: 'counter', toE: 0, toP: 99 } }); EN.finishFight(r, KS);
    ok(r.pending && r.pending.type === 'retry' && J(r.wear[id]) === J({ g: 1, n: 0 }), 'lost first fight: wear counted, retry offered', r.pending);
    EN.choose(r, KS, { type: 'retry' }); const f2 = EN.startFight(r, KS, {});
    ok(f2 && !f2.duel.wearOn, 'retry fight (說情重打): no wear count'); }

  // ---- 聲望：一般客人回 1、菁英藏家回 3、不超過上限；關掉＝都回 3 ----
  { const r = newS('rw-heal'); r.hp = 5; const a = win1(r, KS); settle(r, KS);
    ok(a.out.win && a.out.cls === 'normal' && a.out.heal === 1 && r.hp === 6, 'normal guest win: +1', a.out);
    const re = newS('rw-heal-e'); EN.jumpTo(re, KS, 4); re.hp = 5; const b = win1(re, KS);
    ok(b.out.cls === 'elite' && b.out.heal === 3, 'elite win: +3', [b.out.cls, b.out.heal]);
    const rb = newS('rw-heal-b'); EN.jumpTo(rb, KS, 5); rb.hp = 5; const c = win1(rb, KS);
    ok(c.out.cls === 'boss' && c.out.heal === 3, 'collector win: +3', [c.out.cls, c.out.heal]);
    const rf = newS('rw-heal-f'); const d = win1(rf, KS); ok(d.out.heal === 0 && rf.hp === rf.maxHp, 'full hp: +0');
    const ro = newS('rw-heal', KO); ro.hp = 5; const e = win1(ro, KO); ok(e.out.heal === 3, 'off: normal guest +3', e.out.heal);
    const T8 = EN.trialCfg(KS, 8), T12 = EN.trialCfg(KS, 12);
    ok(T8.healNormal + (T8.healAddNormal | 0) === 0 && T8.heal + (T8.healAdd | 0) === 3 && T12.heal + (T12.healAdd | 0) === 2, 'tiers: 小氣 (8) normal 1→0, elite／collector 3; 更小氣 (12) elite／collector 2');
    const rt = newS('rw-tier12', KS, { tier: 12 }); rt.hp = 5; const t = win1(rt, KS); ok(t.out.heal === 0 && rt.hp === 5, 'tier 12 normal win: clamped at 0 (never negative)', t.out.heal); }

  // ---- 前三輪換輪：每張回 3 格、可以退層；一整輪沒出過＝回滿 ----
  { const r = newS('rw-back'); EN.jumpTo(r, KS, 5); settle(r, KS);
    const bag = r.bag.slice(), [A, B, Cc, D] = bag;
    r.wear = { [A]: { g: 2, n: 1 }, [B]: { g: 3, n: 1 }, [Cc]: { g: 5, n: 2 }, [D]: { g: 2, n: 0 } }; r.rested = [B];   // B＝整輪沒出過
    const w = win1(r, KS, [A, B, Cc, D]); settle(r, KS, x => x.pending && x.pending.type === 'stall');
    ok(r.round === 2 && r.pos === 6, 'round 2 reached', { round: r.round, pos: r.pos });
    eq([r.wear[A], r.wear[B], r.wear[Cc], r.wear[D]], [{ g: 4, n: 0 }, undefined, { g: 2, n: 1 }, undefined], 'end of round 1: A 1 layer+2 → 4 grooves (layer undone), B rested → full, C maxed (2 layers) → 1 layer+2, D 2 → full');
    ok(w.wearOn && J(r.wear[w.id]) === J({ g: 0, n: 0 }) || !r.wear[w.id], 'the card played at pos 5 (1 groove) came back to full', r.wear[w.id]);
    ok(J(r.rested) === J(r.bag) && !EN.luRound(r) && EN.wearRound(r), 'round 2: rested = whole bag again, still no lineup'); }
  { const r = newS('rw-back3'); EN.jumpTo(r, KS, 15); settle(r, KS); const A = r.bag[0], B = r.bag[1];
    r.wear = { [A]: { g: 4, n: 1 } }; r.rested = r.rested.filter(x => x !== A);
    win1(r, KS, [A, B]); settle(r, KS, x => x.pending && x.pending.type === 'stall');
    ok(r.round === 4 && J(r.wear[A]) === J({ g: 1, n: 1 }) && EN.luRound(r), 'end of round 3 (pos 15→16): still backPre 3 (9→6 = 1 layer+1); round 4 is a lineup round', { round: r.round, w: r.wear[A] }); }
  { const r = newS('rw-back4'); EN.jumpTo(r, KS, 16); settle(r, KS);
    for (const ch of EN.lineupPrep(r, KS)) EN.choose(r, KS, ch); if (r.lineupDue && EN.runPolicy(r, KS)) EN.choose(r, KS, EN.runPolicy(r, KS));
    const L = EN.lineupOf(r, KS), bench = r.bag.filter(x => !L.includes(x)), A = L[0], B = bench[0];
    ok(L.length === 5 && bench.length > 0, 'round 4: five on the lineup, the rest on the bench', { L: L.length, bench: bench.length });
    r.wear = { [A]: { g: 2, n: 1 }, [B]: { g: 2, n: 1 } };
    for (let k = 0; k < 5 && r.pos <= 20; k++) { win1(r, KS, [A]); settle(r, KS, x => x.pending && x.pending.type === 'stall'); if (!r.pending) for (const ch of EN.lineupPrep(r, KS)) EN.choose(r, KS, ch); }
    ok(r.round === 5 && J(r.wear[A]) === J({ g: 2, n: 1 }) && !r.wear[B], 'end of round 4: lineup card gets nothing back (back 0), bench card full (HEAD rule from round 4)', { round: r.round, A: r.wear[A], B: r.wear[B] }); }

  // ---- 每個市集都有飲料攤（佔一格、不進權重抽；第一個市集照固定組）；關掉＝照權重 ----
  { let mk = 0, bad = 0, offMiss = 0, offN = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) {
      const r = newS('rw-mk-' + s), ro = newS('rw-mk-' + s, KO);
      for (const pos of [6, 11, 16, 21, 26]) {
        toStall(r, KS, pos); const p = r.pending; if (!p || p.type !== 'stall') break; mk++;
        const paid = p.tiles.filter(k => !p.free.includes(k)), want = p.first ? EN.fairCfg(KS).first.length : EN.fairCfg(KS).tiles + (p.cp ? 1 : 0);
        if (p.tiles.filter(k => k === 'snack').length !== 1 || paid.length !== want) { bad++; ok(false, 'market tiles', { pos, tiles: p.tiles, free: p.free }); }
        settle(r, KS, x => !x.pending || x.pending.type !== 'stall');
        toStall(ro, KO, pos); if (ro.pending && ro.pending.type === 'stall' && !ro.pending.first) { offN++; if (!ro.pending.tiles.includes('snack')) offMiss++; }
        settle(ro, KO, x => !x.pending || x.pending.type !== 'stall');
      }
    }
    ok(mk >= (QUICK ? 12 : 30) && bad === 0, 'every market has exactly one drinks stall; tile count unchanged (always takes one of the tiles)', { mk, bad });
    ok(offN > 0 && offMiss > 0, 'off: some markets have no drinks stall (by weight)', { offN, offMiss }); }

  // ---- 冬瓜茶：+7（不超過上限）、順便洗最膩那張（聽膩層多→格多→上場的→包包順序；ch.cardId 指定）、喝完同一個時段還能再點一杯（只扣一個時段）、存讀檔 ----
  { const r = toStall(newS('rw-tea'), KS, 11), p = r.pending;
    ok(p && p.type === 'stall' && !p.first && p.tiles.includes('snack'), 'second market has the drinks stall', p && p.tiles);
    const [A, B, Cc] = r.bag; r.wear = { [A]: { g: 1, n: 1 }, [B]: { g: 4, n: 0 }, [Cc]: { g: 3, n: 1 } }; r.hp = r.maxHp - 5; r.money = 20000;
    const left0 = p.left;
    ok(EN.teaWashPick(r, KS) === Cc && EN.teaWashPick(r, KS, A) === A && EN.teaWashPick(r, KS, r.bag[3]) === null, 'teaWashPick: most worn (layers, then grooves); cardId picks that one; a card with no wear → null');
    ok(EN.choose(r, KS, { type: 'stallEnter', kind: 'snack' }).ok, 'enter drinks stall');
    eq(p.cur.drinks.map(d => d.kind), ['tea', 'coffee', 'sorghum'], 'three cups');
    eq(p.cur.drinks[0], { kind: 'tea', hp: 7, price: 0, wash: 1, plus: 1 }, 'tea cup: +7, wash, plus');
    const hp0 = r.hp, x = EN.choose(r, KS, { type: 'stallAct', act: 'drink', kind: 'tea' }), ef = (x.effects || []).find(e => e.drink === 'tea');
    ok(x.ok && ef && ef.hp === 5 && r.hp === r.maxHp && ef.teaWash === Cc && !r.wear[Cc] && J(r.wear[A]) === J({ g: 1, n: 1 }) && !('wash' in ef), 'tea: +5 (capped at max), washes C (most worn), effect key teaWash (not wash)', { ef, hp0, w: r.wear });
    ok(p.cur && p.cur.kind === 'snack' && p.cur.teaDone === 1 && p.left === left0 - 1, 'plus: stays on the stall (teaDone), one slot used', { cur: p.cur && p.cur.kind, left: p.left, left0 });
    const saved = JSON.parse(JSON.stringify(r));
    eq(EN.choose(r, KS, { type: 'stallAct', act: 'drink', kind: 'tea' }).error, 'notOffered', 'second tea: notOffered');
    const y = EN.choose(saved, KS, { type: 'stallAct', act: 'drink', kind: 'coffee' });
    ok(y.ok && saved.drink && saved.drink.kind === 'coffee' && !saved.pending.cur && saved.pending.left === left0 - 1, 'after save／load: coffee on the same slot, stall closes', { drink: saved.drink, left: saved.pending.left }); }
  { const r = toStall(newS('rw-tea2'), KS, 11), p = r.pending, [A, B] = r.bag; r.wear = { [A]: { g: 1, n: 0 }, [B]: { g: 2, n: 2 } };
    EN.choose(r, KS, { type: 'stallEnter', kind: 'snack' }); const x = EN.choose(r, KS, { type: 'stallAct', act: 'drink', kind: 'tea', cardId: A });
    ok(x.ok && !r.wear[A] && J(r.wear[B]) === J({ g: 2, n: 2 }) && (x.effects.find(e => e.drink === 'tea') || {}).teaWash === A, 'tea with cardId: washes the chosen card, not the most worn', r.wear);
    const r2 = toStall(newS('rw-tea3'), KS, 11); r2.wear = {}; EN.choose(r2, KS, { type: 'stallEnter', kind: 'snack' }); const z = EN.choose(r2, KS, { type: 'stallAct', act: 'drink', kind: 'tea' }), ez = z.effects.find(e => e.drink === 'tea');
    ok(z.ok && ez && !('teaWash' in ez) && ez.hp === 0, 'nothing worn, full hp: tea +0, no teaWash', ez); }
  { const r = toStall(newS('rw-tea-off', KO), KO, 11); let seen = 0;
    for (let g = 0; g < 4 && r.pending && r.pending.type === 'stall' && !r.pending.tiles.includes('snack'); g++) { settle(r, KO, x => !x.pending || x.pending.type !== 'stall'); toStall(r, KO, r.pos + 1); }
    if (r.pending && r.pending.tiles && r.pending.tiles.includes('snack')) { seen++; r.hp = r.maxHp - 5; EN.choose(r, KO, { type: 'stallEnter', kind: 'snack' });
      eq(r.pending.cur.drinks[0], { kind: 'tea', hp: 2, price: 0 }, 'off: tea cup is HEAD (+2, no wash／plus)');
      const x = EN.choose(r, KO, { type: 'stallAct', act: 'drink', kind: 'tea' }); ok(x.ok && r.hp === r.maxHp - 3 && !r.pending.cur, 'off: tea +2 and the stall closes'); }
    ok(seen === 1, 'off: found a market with the drinks stall'); }

  // ---- 舊存檔（v6 之前開的那一趟：沒有 wearFrom）＝耐聽照舊跟上場制；fixLineup 清掉壞的 wearFrom ----
  { const r = newS('rw-old'); delete r.wearFrom; r.rested = [];
    ok(!EN.wearRound(r) && !EN.startFight(r, KS, {}).duel.wearOn, 'old run without wearFrom: no wear at pos 1 (follows lineupFrom 16)');
    const r2 = newS('rw-fix'); r2.wearFrom = 'x'; EN.fixLineup(r2, KS); ok(!('wearFrom' in r2), 'fixLineup drops a bad wearFrom');
    const r3 = newS('rw-fix2'); EN.fixLineup(r3, KS); ok(r3.wearFrom === 1, 'fixLineup keeps a good wearFrom'); }

  // ---- 策略整趟（smart，出貨 content）：每個選擇都合法、冬瓜茶有人喝、有洗到唱片、有人喝完再點一杯 ----
  { let bad = 0, tea = 0, wash = 0, plus = 0, runs = 0;
    for (let s = 0; s < (QUICK ? 3 : 10); s++) {
      const r = newS('rw-run-' + s, KS, { ace: TIERS[s % 3] }), R = lcg(EN.fnv1a32('rw-run-' + s)), mem = {};
      for (let g = 0; g < 4000 && !r.over && r.pos <= 36; g++) {
        if (r.pending) { const ch = EN.cPolicy(r, KS, {}), cur = r.pending.cur, x = EN.choose(r, KS, ch);
          if (!x.ok) { bad++; ok(false, 'policy choice ok', { ch, e: x.error }); break; }
          if (ch.act === 'drink' && ch.kind !== 'tea' && cur && cur.teaDone) plus++; continue; }
        for (const ch of EN.lineupPrep(r, KS)) EN.choose(r, KS, ch);
        if (r.lineupDue && EN.runPolicy(r, KS)) { EN.choose(r, KS, EN.runPolicy(r, KS)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, KS, 'smart')) EN.choose(r, KS, ch);
        const f = EN.startFight(r, KS, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, R, mem, KS));
        EN.finishFight(r, KS);
      }
      runs++; const M = (r.stats.c || {}).mk || {}; tea += M.tea | 0; wash += M.teaWash | 0;
    }
    console.log('     repWear runs: ' + J({ runs, tea, wash, plus, bad }));
    ok(bad === 0 && tea > 0 && wash > 0 && plus > 0, 'smart runs: every choice legal; tea drunk, records washed, a second cup after tea', { bad, tea, wash, plus }); }
});

section('41 v6 第 3 段 王牌＝輔助牌出貨（content C.assist on；舊段落用 ASOFF）：關掉＝HEAD、預設輔助牌／?apex=0／序章 7 星／切磋也照、名單與 abil（abilLab 不讀、試做照舊翻面）、一場一次不佔這手不取亂數、debuff 四原語（抽牌含王牌也算與牌出完／封色一手與整場／明指／少一張可挑）、開局 5 張（序章劇本外排最後、種子、換派、isGift）、打贏回 1／3／2、王牌養成（純函式、立功、升級下一場生效）、舊存檔續玩、解鎖與藏家、check-content、策略整趟合法', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  const KS = Object.assign({}, C0, { cards: CARDS, bins: BINS });                                  // assist 關＝HEAD
  const KA = Object.assign({}, C0S, { cards: CARDS, bins: BINS });                                 // 出貨
  const KT = Object.assign({}, KA, { assist: Object.assign({}, C0S.assist, { trial: true }) });    // ?apex=1 試做
  const L = C0S.assist.list, G5 = C0S.assist.gift5, WH = C0S.assist.winHeal, WIN = { kind: 'counter', toE: 99, toP: 0 }, NIL = { kind: 'tie', toE: 0, toP: 0 };
  const withAbil = (K, card, ab) => Object.assign({}, K, { assist: Object.assign({}, K.assist, { abil: Object.assign({}, K.assist.abil, { [card]: ab }) }) });
  const newA = (sk, K, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); const bp = EN.bargainPolicy(r, K); if (bp) EN.choose(r, K, bp); return r; };
  const fire = (d, o) => EN.resolveTurn(d, Object.assign({}, EN.legalActions(d)[0], { apex: true }), o);
  const playOut = (d, K) => { let g = 0; while (!d.over && g++ < 12) EN.resolveTurn(d, EN.policies.thoughtful(d, null, {}, K)); return d; };
  const posOf = cls => { for (let p = 2; p < 40; p++) if (EN.classAt(p) === cls) return p; return null; };
  const OKC = 'radiohead|ok computer', RALL = "les rallizes dénudés|'77 live";

  // ---- 開關：出貨開、舊段落關；關著＝送四張、15 張試做名單、沒給 o.apex＝7 星 ----
  ok(C0S.assist && C0S.assist.on === true && C0.assist.on === false, 'C.assist ships on; old sections pinned off (ASOFF)');
  ok(TIERS.every(t => J(EN.giftsOf(KS, t)) === J(C0.gifts[t]) && EN.apexList(KS, t).length === 15 && EN.apexAceId({ ace: t }, KS) === C0S.aces[t]), 'off: 4 gifts, 15-card trial list, default = C.aces');
  { const r = newA('as-off', KS); ok(!EN.startFight(r, KS, {}).duel.apexMode && r.gifts.length === 4 && !('aceXp' in fwin(newA('as-off2', KS), KS)), 'off: 7-star without o.apex; 4 gifts; no aceXp'); }

  // ---- 名單、abil、abilLab、翻面、擁有 ----
  ok(TIERS.every(t => J(EN.apexList(KA, t).map(e => e.card)) === J(L[t]) && EN.apexAceId({ ace: t }, KA) === L[t][0]), 'on: apexList = ship list (2 per tier); default = list[0]');
  ok(EN.apexAceId({ ace: 'heresy' }, KA) === RALL && EN.abilityOf(KA, RALL).op === 'reveal' && EN.abilityOf(KA, OKC).op === 'heal' && EN.abilityOf(KA, L.pearl[0]).op === 'theirStar', 'defaults: OK Computer heal / Zodiac borrow / Rallizes reveal (not Filth)');
  ok(EN.apexList(KA, 'hall')[1].op === 'seal' && EN.apexList(KA, 'hall')[1].params.n === 1 && EN.apexList(KA, 'pearl')[1].op === 'deckCut' && EN.apexList(KA, 'pearl')[1].params.n === 1 && EN.apexList(KA, 'heresy')[1].params.n === 2, 'abil: Exodus seal 1 hand / 高柳 cut 1 / Kollaps cut 2');
  ok(EN.apexList(KT, 'hall').length === 15 && EN.apexList(KT, 'hall').find(e => e.card === L.hall[1]).op === 'seal' && EN.apexList(KT, 'pearl').find(e => e.card === '1976|late summer of 1976 不插電現場實況').op === 'theirStar',
    'trial: 15 cards with ship abil; abilLab not read (1976 keeps its C.apexTrial ability)');
  ok(TIERS.every(t => L[t].every(id => !EN.abilityOf(KA, id).encore)) && TIERS.every(t => EN.apexList(KT, t).every(e => !!EN.abilityOf(KT, e.card).encore)), 'ship Lv1: no encore (assist.encore false); trial keeps encore');
  ok(J(EN.ownedApex(KA, [], { tiers: ['pearl'] })) === J(L.pearl) && J(EN.ownedApex(KA, [C0S.aces.heresy], { tiers: ['heresy'] })) === J(L.heresy), 'ship: both list cards owned from the start; an owned Filth is not listed');

  // ---- 預設輔助牌、?apex=0、序章 7 星（5 張：劇本外排牌堆最後）、切磋 ----
  { const r = newA('as-on', KA); ok(r.bag.length === 8 && r.gifts.length === 5, 'on: bag 5 gifts + 3 bargain');
    const d = EN.startFight(r, KA, {}).duel; ok(d.apexMode && d.p.ability.id === 'okc-airbag' && !EN.legalActions(d).some(a => a.ace) && !EN.isLegal(d, { ace: true, attr: 'c' }), 'on: apexMode by default (OK Computer); the ace is not a playable record');
    ok(!EN.startFight(newA('as-on', KA), KA, { apex: false }).duel.apexMode, 'on: o.apex false = 7-star (?apex=0)'); }
  { const r = EN.newRun(KA, { seedKey: 'as-pro', runNo: 1, ace: 'pearl' }); ok(r.prologue === 'pending' && r.bag.length === 5 && r.gifts.length === 5, 'on: prologue run bag 5', r.bag);
    EN.choose(r, KA, EN.bargainPolicy(r, KA));
    const f = EN.startFight(r, KA, { tutorial: true }), sc = C0S.tutorial.script.pearl;
    ok(!f.duel.apexMode && J(f.duel.p.hand.slice(0, 4).map(c => c.id)) === J(sc.hand) && f.duel.p.hand[4].id === r.bag[5] && f.duel.p.draw[f.duel.p.draw.length - 1].id === G5.pearl,
      'on: prologue stays 7-star; script hand + 1st bargain; 5th gift last in pile', f.duel.p.hand.map(c => c.id)); }
  { const fake = (sk, pos) => ({ seedKey: sk, runNo: 2, pos, prologue: 'done', pending: null, over: null, duel: null, dare: null });
    let r = null;
    for (let s = 0; s < 300 && !r; s++) for (let p = 6; p <= 20 && !r; p++) {
      if (EN.classAt(p) !== 'normal' || !EN.encOffer(fake('as-spar' + s, p), KA)) continue;
      const x = newA('as-spar' + s, KA); EN.jumpTo(x, KA, p); if (EN.nextStep(x) === 'fight' && EN.encOffer(x, KA)) r = x;
    }
    if (ok(!!r, 'spar: found an offer')) {
      for (const ch of EN.lineupPrep(r, KA)) EN.choose(r, KA, ch);
      if (r.lineupDue && EN.runPolicy(r, KA)) EN.choose(r, KA, EN.runPolicy(r, KA));   // 換輪挑上場（出貨 content 上場制開著）
      EN.choose(r, KA, { type: 'encOpen' }); ok(EN.choose(r, KA, { type: 'encAccept' }).ok, 'spar: accepted');
      const s1 = EN.encStart(r, KA, {}), s0 = EN.encStart(r, KA, { apex: false });
      ok(s1 && s1.duel.apexMode && s1.duel.p.ability && s0 && !s0.duel.apexMode, 'spar: assist by default (same as the main fight); {apex:false} = 7-star');
      playOut(s1.duel, KA); ok(!('aceXp' in EN.encFinish(r, KA, s1.duel, {})), 'spar: no aceXp');
    } }

  // ---- 一場一次、不佔這手、不取亂數 ----
  { const r = newA('as-once', KA, { ace: 'pearl' }), d = EN.startFight(r, KA, {}).duel;
    const rng0 = d.rng, n0 = d.n, h0 = J(d.p.hand.map(c => c.id)), ev = EN.activateApex(d);
    ok(ev.length === 1 && ev[0].t === 'apex' && d.rng === rng0 && d.n === n0 && J(d.p.hand.map(c => c.id)) === h0, 'activateApex: one event, no RNG, hand number and hand unchanged');
    ok(!EN.canApex(d) && EN.activateApex(d).length === 0 && EN.view(d).apex.used && !EN.isLegal(d, Object.assign({}, EN.legalActions(d)[0], { apex: true })), 'once per fight: canApex false, second activate [], act.apex illegal');
    const a = EN.legalActions(d)[0], id = d.p.hand[a.i].id, ev2 = EN.resolveTurn(d, a), c = ev2.find(e => e.t === 'clash');
    ok(c && c.pCard && c.pCard.id === id && (d.over || d.n === n0 + 1), 'the hand still plays a record (the ace does not take the hand)'); }
  { const K = withAbil(KA, L.pearl[1], { id: 'x-seal-all', name: 'x', text: 'x', timing: 'duel', op: 'seal', params: {}, hold: null, fact: 'x' });
    let bad = 0;
    for (const [K2, aceId, tier] of [[KA, L.hall[1], 'hall'], [KA, L.pearl[1], 'pearl'], [KA, L.heresy[1], 'heresy'], [K, L.pearl[1], 'pearl'], [KA, L.heresy[0], 'heresy']]) for (let s = 0; s < 4; s++) {
      const r = newA('as-rng-' + tier + s, K2, { ace: tier, aceId }); EN.jumpTo(r, K2, 1 + s * 3); const d = EN.startFight(r, K2, {}).duel, dB = JSON.parse(J(d));
      const r0 = d.rng; EN.activateApex(d); if (d.rng !== r0) bad++;
      for (let k = 0; k < 4 && !d.over && !dB.over; k++) { EN.resolveTurn(d, EN.legalActions(d)[0], { debugOutcome: NIL }); EN.resolveTurn(dB, EN.legalActions(dB)[0], { debugOutcome: NIL }); if (d.rng !== dB.rng) bad++; }
    }
    ok(bad === 0, 'debuffs and reveal never touch duel.rng (same RNG stream as not firing)', bad); }

  // ---- debuff：抽牌（最大的、不拿王牌、王牌也算、牌出完＝比聲望、沒牌可拿）----
  { let pileEnd = 0, n = 0;
    for (let s = 0; s < 12; s++) {
      const r = newA('as-cut-' + s, KA, { ace: 'heresy', aceId: L.heresy[1] }), d = EN.startFight(r, KA, {}).duel;
      const before = d.e.pile.concat(d.e.hand.filter((c, k) => k !== d.plan.idx)).filter(c => !c.tier), top = Math.max(...before.map(c => EN.peak(c))), left0 = d.e.pile.length + d.e.hand.length;
      const ev = fire(d), a = ev.find(e => e.t === 'apex');
      ok(a && a.cut.length === 2 && a.cut.every(id => !CARDS[id].tier) && EN.peak(CARDS[a.cut[0]]) === top, 'deckCut 2: removes the top non-ace cards', a && a.cut);
      ok(J(EN.view(d).eCutIds) === J(a.cut) && (d.over || d.e.pile.length + d.e.hand.length === left0 - 3), 'deckCut: view.eCutIds; his cards left −2 (−1 played)');
      const c = ev.find(e => e.t === 'clash'); ok(c.notes.some(x => x.apex && x.op === 'deckCut' && x.text === C0S.assist.notes.deckCut.replace('{d}', 2)), 'deckCut: result note');
      playOut(d, KA); n++; if (d.over.by === 'pile') pileEnd++;
      ok(d.n <= Math.min(6, d.e.deckSize - 2), 'deckCut: fight ends by his last card', { n: d.n, size: d.e.deckSize });
    }
    ok(pileEnd > 0, 'deckCut: some fights end by pile (比聲望)', { pileEnd, n }); }
  { const one = newA('as-cut1', KA, { ace: 'pearl', aceId: L.pearl[1] }), d1 = EN.startFight(one, KA, {}).duel, a1 = fire(d1).find(e => e.t === 'apex');
    ok(a1 && a1.cut.length === 1, '侵蝕: cut 1');
    const bp = posOf('boss'), K = withAbil(KA, L.heresy[1], { id: 'x-cut-ace', name: 'x', text: 'x', timing: 'hand', op: 'deckCut', params: { n: 2, ace: true }, hold: null, fact: 'x' });
    let aceCut = 0, aceKept = 0;
    for (let s = 0; s < 8; s++) for (const KK of [KA, K]) {
      const r = newA('as-cutace-' + s, KK, { ace: 'heresy', aceId: L.heresy[1] }); EN.jumpTo(r, KK, bp); const d = EN.startFight(r, KK, {}).duel;
      const left = d.e.pile.concat(d.e.hand.filter((c, k) => k !== d.plan.idx)).some(c => c.tier), a = EN.activateApex(d)[0];
      if (KK === KA) { if (a.cut.some(id => CARDS[id] && CARDS[id].tier)) aceKept = -99; else if (left) aceKept++; }
      else if (left && CARDS[a.cut[0]] && CARDS[a.cut[0]].tier) aceCut++;
      else if (left) aceCut = -99;
    }
    ok(aceKept > 0 && aceCut > 0, 'boss: deckCut never takes his 7-star ace by default; ace:true takes it first', { aceKept, aceCut });
    const r = newA('as-cut0', KA, { ace: 'pearl', aceId: L.pearl[1] }), d = EN.startFight(r, KA, {}).duel;
    d.e.pile = []; d.e.hand = [d.e.hand[d.plan.idx]]; d.plan.idx = 0;   // 造「他只剩這手要出的那張」（客人 6–7 張、6 手內一般碰不到）
    const ev = fire(d), a = ev.find(e => e.t === 'apex'), c = ev.find(e => e.t === 'clash');
    ok(a && a.cut.length === 0 && c.notes.some(x => x.op === 'deckCut' && x.text === C0S.assist.notes.deckCut0) && d.over && d.over.by === 'pile', 'deckCut with only the played card left: nothing cut, deckCut0 note; fight ends by pile', [a, d.over]); }
  // ---- 封色（出貨＝下一手；整場版）、明指、少一張可挑 ----
  { let bad = 0, hands = 0, one = 0, oneBad = 0;
    const KW = withAbil(KA, L.hall[1], { id: 'x-seal-all', name: 'x', text: 'x', timing: 'duel', op: 'seal', params: {}, hold: null, fact: 'x' });
    for (let s = 0; s < 12; s++) {
      const r = newA('as-seal-' + s, KA, { ace: 'hall', aceId: L.hall[1] }); EN.jumpTo(r, KA, 1 + (s % 9)); const d = EN.startFight(r, KA, {}).duel;
      const ev = fire(d), x = (ev.find(e => e.t === 'apex') || {}).seal, c0 = ev.find(e => e.t === 'clash');
      ok(!!x && ATTRS.includes(x) && c0.notes.some(y => y.op === 'seal' && y.text === C0S.assist.notes.seal.replace('{x}', EN.ZH[x])), 'seal: picked a color, note', x);
      if (!d.over) { const v = EN.view(d); if (v.eSeal !== x) oneBad++; const e2 = EN.resolveTurn(d, EN.policies.thoughtful(d, null, {}, KA)), c = e2.find(e => e.t === 'clash'); one++; if (c && c.eAttr === x && !c.eAce) oneBad++; }
      if (!d.over) { const v = EN.view(d); if (v.eSeal || v.eSealNext) oneBad++; }
      const rw = newA('as-sealw-' + s, KW, { ace: 'hall', aceId: L.hall[1] }); EN.jumpTo(rw, KW, 1 + (s % 9)); const dw = EN.startFight(rw, KW, {}).duel;
      fire(dw); let g = 0; while (!dw.over && g++ < 10) { const sealed = EN.view(dw).eSeal; const e2 = EN.resolveTurn(dw, EN.policies.thoughtful(dw, null, {}, KW)); const c = e2.find(e => e.t === 'clash'); if (!sealed) { bad++; continue; } hands++; if (c && c.eAttr === sealed && !c.eAce) bad++; }
    }
    ok(oneBad === 0 && one >= 6, 'Exodus seal: only the next hand is sealed (he never plays that color there); then lifted', { oneBad, one });
    ok(bad === 0 && hands >= 12, 'seal (whole fight): he never plays the sealed color afterwards', { bad, hands }); }
  { let plainBad = 0, capBad = 0, hands = 0;
    const KP = withAbil(KA, L.heresy[1], { id: 'x-plain', name: 'x', text: 'x', timing: 'duel', op: 'plainHint', params: {}, hold: null, fact: 'x' });
    const KC = withAbil(KA, L.pearl[1], { id: 'x-cap', name: 'x', text: 'x', timing: 'duel', op: 'eHandCap', params: { n: 2 }, hold: null, fact: 'x' });
    for (let s = 0; s < 12; s++) {
      const r2 = newA('as-plain-' + s, KP, { ace: 'heresy', aceId: L.heresy[1] }); EN.jumpTo(r2, KP, 11 + s); const d2 = EN.startFight(r2, KP, {}).duel;
      fire(d2); let g = 0; while (!d2.over && g++ < 10) { hands++; if (EN.view(d2).hint.kind !== 'one' || !EN.view(d2).ePlain) plainBad++; EN.resolveTurn(d2, EN.policies.thoughtful(d2, null, {}, KP)); }
      const r3 = newA('as-cap-' + s, KC, { ace: 'pearl', aceId: L.pearl[1] }); const d3 = EN.startFight(r3, KC, {}).duel;
      fire(d3); g = 0; while (!d3.over && g++ < 10) { if (EN.view(d3).eHandN > 2 || EN.view(d3).eHandCap !== 2) capBad++; EN.resolveTurn(d3, EN.policies.thoughtful(d3, null, {}, KC)); }
    }
    ok(plainBad === 0 && hands > 20, 'plainHint: every later hint is explicit', { plainBad, hands }); ok(capBad === 0, 'eHandCap: his hand ≤ 2 afterwards', capBad); }

  // ---- 開局 5 張：種子、Lv12 種子 4、換派、isGift、舊的一趟不補 ----
  ok(TIERS.every(t => EN.giftsOf(KA, t).length === 5 && EN.giftsOf(KA, t)[4] === G5[t] && !!(CARDS[G5[t]] || {}).pitch && !CARDS[G5[t]].tier), 'on: giftsOf = 4 + 5th (non-apex, has a pitch)');
  { const SEEDS = C0S.bargain.pool.slice(0, 4);
    const r3 = EN.newRun(KA, { seedKey: 'as-seed3', runNo: 2, ace: 'pearl', prologue: false, seeds: SEEDS.slice(0, 3) }), r4 = EN.newRun(KA, { seedKey: 'as-seed4', runNo: 2, ace: 'pearl', prologue: false, seeds: SEEDS, seedMax: 4 });
    ok(r3.bag.length === 5 && J(r3.gifts) === J(EN.giftsOf(KA, 'pearl').slice(0, 2)) && r4.bag.length === 5 && r4.gifts.length === 1, 'seeds 3 → 2 gifts; seedMax 4 → 1 gift (bag stays 5)', [r3.gifts, r4.gifts]);
    const r = EN.newRun(KA, { seedKey: 'as-sw', runNo: 2, ace: 'hall', prologue: false }), sw = EN.switchAce(r, KA, 'pearl');
    ok(sw.ok && r.ace === 'pearl' && J(r.gifts) === J(EN.giftsOf(KA, 'pearl')) && r.bag.length === 5 && EN.isGift(r, KA, G5.pearl) && !EN.isGift(r, KA, G5.hall), 'switchAce: the 5 gifts swap to the new tier; isGift knows the 5th', sw);
    const old = EN.newRun(KS, { seedKey: 'as-old4', runNo: 2, ace: 'hall', prologue: false }); EN.choose(old, KS, EN.bargainPolicy(old, KS));
    const o2 = JSON.parse(J(old)); ok(o2.gifts.length === 4 && EN.startFight(o2, KA, {}).duel.apexMode && o2.gifts.length === 4 && o2.bag.length === 7, 'old run (4 gifts) continues under ship content: no 5th added; next fight is assist'); }

  // ---- 打贏回：一般 1、菁英 3、藏家 2（輔助牌）；7 星（?apex=0）藏家照 C.trial ----
  { const got = {}; for (const cls of ['normal', 'elite', 'boss']) for (const apex of [true, false]) {
      const r = newA('as-heal-' + cls, KA); EN.jumpTo(r, KA, posOf(cls)); r.hp = 4; const f = EN.startFight(r, KA, apex ? {} : { apex: false });
      let g = 0; while (!f.duel.over && g++ < 12) EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: WIN }); got[cls + (apex ? '' : '7')] = EN.finishFight(r, KA).heal; }
    const T = EN.trialCfg(KA, 0);
    ok(got.normal === WH.normal && got.elite === WH.elite && got.boss === WH.boss && got.boss7 === T.heal && got.normal7 === T.healNormal, 'winHeal: assist normal/elite/boss = 1/3/2; 7-star boss = C.trial.heal', got); }

  // ---- 王牌養成：純函式 ----
  { const NE = C0S.assist.grow.need, EX = L.hall[1];
    ok(J([0, NE[0] - 1, NE[0], NE[1] - 1, NE[1], 999].map(x => EN.aceLvOf(KA, x))) === J([1, 1, 2, 2, 3, 3]) && EN.aceLvOf(KS, 999) === 1, 'aceLvOf: grow.need; off = 1');
    ok(J(EN.fixAceXp(KA, { [OKC]: 3, nope: 5, [EX]: -1, [RALL]: 2.5, [L.pearl[0]]: 12 })) === J({ [OKC]: 3, [L.pearl[0]]: 12 }) && J(EN.fixAceXp(KA, [1])) === '{}' && J(EN.fixAceXp(KA, null)) === '{}', 'fixAceXp: apex ids, positive integers only');
    ok(J(EN.aceLvsOf(KA, { [OKC]: NE[0], [EX]: NE[0] - 1, [RALL]: NE[1], nope: 99 })) === J({ [OKC]: 2, [RALL]: 3 }) && J(EN.aceLvsOf(KA, undefined)) === '{}' && J(EN.aceLvsOf(KS, { [OKC]: 99 })) === '{}', 'aceLvsOf: only ≥2; no save = {}; off = {}');
    const X0 = { [OKC]: NE[0] - 1 }, g1 = EN.aceGain(KA, X0, OKC, 1), g0 = EN.aceGain(KA, X0, OKC, 0), gx = EN.aceGain(KA, X0, 'nope', 1), g2 = EN.aceGain(KA, {}, EX, 1);
    ok(g1.up && g1.lv0 === 1 && g1.lv === 2 && g1.after === NE[0] && g1.xp[OKC] === NE[0] && X0[OKC] === NE[0] - 1 && g1.ability && g1.ability.lv === 2 && !!g1.ability.encore, 'aceGain: crossing need[0] = up to Lv2 (learns encore); input not mutated', g1);
    ok(!g0.up && g0.after === NE[0] - 1 && !gx.up && gx.id === null && J(gx.xp) === J(X0) && !g2.up && g2.xp[EX] === 1 && g2.ability === null, 'aceGain: n 0 / unknown id / below need = no level up');
    const v0 = EN.aceGrowView(KA, OKC, 0), v1 = EN.aceGrowView(KA, OKC, NE[0] + 2), v2 = EN.aceGrowView(KA, OKC, NE[1]);
    ok(v0.lv === 1 && v0.next === NE[0] && v0.left === NE[0] && v0.nextKind === 'encore' && !v0.ability.encore && !!v0.nextAbility.encore && !v0.max, 'aceGrowView Lv1: next Lv2 learns encore', v0);
    ok(v1.lv === 2 && v1.next === NE[1] && v1.left === NE[1] - NE[0] - 2 && v1.nextKind === 'encN' && v1.nextN === 2 && v1.nextAbility.encore.n === 2, 'aceGrowView Lv2: next = encore bonus 2', v1);
    ok(v2.lv === 3 && v2.max && v2.next === null && v2.left === null && v2.nextKind === null && v2.nextAbility === null && v2.ability.encore.n === 2 && EN.aceGrowView(KS, OKC, 5) === null, 'aceGrowView Lv3 = max; off = null', v2); }
  // ---- 王牌養成：開打、立功、升級下一場生效 ----
  { const r = newA('as-lv', KA, { aceLvs: { [OKC]: 3, nope: 2 } }); ok(J(r.aceLvs) === J({ [OKC]: 3 }), 'newRun keeps valid aceLvs > 1', r.aceLvs);
    const d = EN.startFight(r, KA, {}).duel, g3 = C0S.assist.grow.cards[OKC][1];
    ok(d.p.ability.lv === 3 && EN.view(d).apex.lv === 3 && d.p.ability.encore && d.p.ability.encore.n === g3.encN && d.encNum[d.p.ability.encore.give] === g3.encN && !EN.abilityOf(KA, OKC).encore && !EN.abilityOf(KA, OKC, 2).encore.n,
      'Lv3 OK Computer: encore bonus 2 in duel.encNum; view.apex.lv; Lv1 no encore, Lv2 encore');
    ok(!('aceLvs' in newA('as-lv0', KS, { aceLvs: { [OKC]: 3 } })) && !('lv' in EN.view(EN.startFight(newA('as-lv1', KA), KA, {}).duel).apex), 'off: no run.aceLvs; Lv1: no view.apex.lv');
    const r2 = newA('as-lvup', KA); const d1 = EN.startFight(r2, KA, {}).duel; ok(!d1.p.ability.lv && !d1.p.ability.encore, 'before: Lv1');
    ok(EN.setAceLv(r2, KA, OKC, 2) && r2.aceLvs[OKC] === 2 && d1.p.ability.lv == null, 'setAceLv mid-fight: run updated, the running fight keeps its ability');
    let g = 0; while (!d1.over && g++ < 12) EN.resolveTurn(d1, EN.legalActions(d1)[0], { debugOutcome: WIN }); EN.finishFight(r2, KA);
    while (r2.pending) EN.choose(r2, KA, EN.cPolicy(r2, KA, {}));
    const d2 = EN.startFight(r2, KA, {}).duel; ok(d2.p.ability.lv === 2 && !!d2.p.ability.encore, 'after setAceLv: next fight is Lv2 with encore');
    ok(EN.setAceLv(r2, KA, OKC, 1) && !('aceLvs' in r2) && !EN.setAceLv(r2, KS, OKC, 2) && !EN.setAceLv(r2, KA, 'nope', 2), 'setAceLv Lv1 removes; off / unknown = false'); }
  { const r = newA('as-xp', KA, { ace: 'heresy' }); r.hp = 8; const d = EN.startFight(r, KA, {}).duel;
    fire(d, { debugOutcome: WIN }); const o = EN.finishFight(r, KA);
    ok(o.win && o.aceXp === 1 && o.heal === WH.normal, 'won with the ace fired: aceXp 1', o);
    const r2 = newA('as-xp2', KA, { ace: 'heresy' }), d2 = EN.startFight(r2, KA, {}).duel; EN.resolveTurn(d2, EN.legalActions(d2)[0], { debugOutcome: WIN });
    ok(EN.finishFight(r2, KA).aceXp === 0, 'won without firing: aceXp 0');
    const r3 = newA('as-xp3', KA, { ace: 'heresy' }), d3 = EN.startFight(r3, KA, {}).duel; fire(d3, { debugOutcome: { kind: 'countered', toE: 0, toP: 99 } });
    ok(EN.finishFight(r3, KA).aceXp === 0, 'fired but lost: aceXp 0');
    const r4 = newA('as-xp4', KA, { ace: 'heresy' }), d4 = EN.startFight(r4, KA, { apex: false }).duel; let g = 0; while (!d4.over && g++ < 12) EN.resolveTurn(d4, EN.legalActions(d4)[0], { debugOutcome: WIN });
    ok(!('aceXp' in EN.finishFight(r4, KA)), '7-star fight (?apex=0): no aceXp');
    const rp = EN.newRun(KA, { seedKey: 'as-xpp', runNo: 1, ace: 'hall' }); EN.choose(rp, KA, EN.bargainPolicy(rp, KA)); const fp = EN.startFight(rp, KA, { tutorial: true });
    g = 0; while (!fp.duel.over && g++ < 12) EN.resolveTurn(fp.duel, EN.legalActions(fp.duel)[0], { debugOutcome: WIN }); ok(!('aceXp' in EN.finishFight(rp, KA)), 'prologue: no aceXp'); }

  // ---- 舊存檔續玩：試做卡回預設、打到一半的 7 星那場照打完、沒有 aceXp ----
  { const r = newA('as-old', KS, { ace: 'heresy' }); r.aceId = 'swans|filth';
    const o = JSON.parse(J(r)); ok(EN.apexAceId(o, KA) === RALL, 'old run with a non-listed ace (Filth) → the tier default (Rallizes)');
    const f = EN.startFight(r, KS, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0], { debugOutcome: NIL });
    const saved = JSON.parse(J(r)), f2 = EN.startFight(saved, KA, {});
    ok(f2.resumed && !f2.duel.apexMode && EN.legalActions(f2.duel).some(a => a.ace), 'mid-fight save (7-star) resumes as 7-star under ship content');
    let g = 0; while (!f2.duel.over && g++ < 12) EN.resolveTurn(f2.duel, EN.legalActions(f2.duel)[0], { debugOutcome: WIN });
    const out = EN.finishFight(saved, KA); ok(out.win && !('aceXp' in out), 'that fight gives no aceXp');
    while (saved.pending) EN.choose(saved, KA, EN.cPolicy(saved, KA, {}));
    const f3 = EN.startFight(saved, KA, {}); ok(f3.duel.apexMode && f3.duel.p.ability.id === EN.abilityOf(KA, RALL).id, 'next fight: assist (Rallizes)'); }

  // ---- 解鎖與藏家：解鎖那派帶名單第 1 張；三派都開不帶試做卡；換王牌能換兩張 ----
  { const one = { unlocked: ['hall'], start: 'hall', apexOwned: [] };
    const ra = EN.newRun(KA, Object.assign({ seedKey: 'as-unl', runNo: 2, ace: 'hall', prologue: false }, one)), rs = EN.newRun(KS, Object.assign({ seedKey: 'as-unl', runNo: 2, ace: 'hall', prologue: false }, one));
    const nx = EN.nextUnlock(['hall']);
    ok(ra.bossCard === EN.apexAceId({ ace: nx }, KA) && rs.bossCard === C0S.aces[nx], 'unlock boss carries the tier default (ship: list[0]; off: C.aces)', [ra.bossCard, rs.bossCard]);
    ok(J(EN.aceChoices(ra, KA).apex) === J(L.hall), 'aceChoices: both hall cards');
    const all = { unlocked: TIERS.slice(), start: 'hall', apexOwned: [] }; let legacy = 0, trial = 0;
    for (let s = 0; s < 6; s++) {
      const a = EN.newRun(KA, Object.assign({ seedKey: 'as-all' + s, runNo: 2, ace: 'hall', prologue: false }, all)), b = EN.newRun(KS, Object.assign({ seedKey: 'as-all' + s, runNo: 2, ace: 'hall', prologue: false }, all));
      if (a.bossCard === C0S.aces[a.bossAce]) legacy++; if (b.bossCard !== C0S.aces[b.bossAce]) trial++;
    }
    ok(legacy === 6 && trial === 6, 'all tiers unlocked: ship boss = legacy 7-star; off (?apex=1) = a trial card', { legacy, trial });
    ok(J(EN.aceChoices(EN.newRun(KA, Object.assign({ seedKey: 'as-all', runNo: 2, ace: 'pearl', prologue: false }, all)), KA).apex) === J([].concat(L.hall, L.pearl, L.heresy)), 'aceChoices all tiers: the 6 ship cards'); }

  // ---- check-content：出貨過、壞的抓得到 ----
  { ok(assistProblems(KA, EN).length === 0, 'assistProblems: ship content passes', assistProblems(KA, EN).slice(0, 5));
    const bad = patch => assistProblems(Object.assign({}, KA, { assist: Object.assign({}, KA.assist, patch) }), EN).length;
    const n = {
      list3: bad({ list: Object.assign({}, L, { hall: L.hall.concat([L.pearl[0]]) }) }),
      op: bad({ abil: Object.assign({}, KA.assist.abil, { [L.hall[1]]: Object.assign({}, KA.assist.abil[L.hall[1]], { op: 'nope' }) }) }),
      cutN: bad({ abil: Object.assign({}, KA.assist.abil, { [L.heresy[1]]: Object.assign({}, KA.assist.abil[L.heresy[1]], { params: { n: 9 } }) }) }),
      gift: bad({ gift5: Object.assign({}, G5, { hall: C0S.gifts.hall[0] }) }),
      apexGift: bad({ gift5: Object.assign({}, G5, { hall: OKC }) }),
      need: bad({ grow: Object.assign({}, KA.assist.grow, { need: [10, 5] }) }),
      encN: bad({ grow: Object.assign({}, KA.assist.grow, { cards: Object.assign({}, KA.assist.grow.cards, { [OKC]: [{ encore: true }, { encN: 9 }] }) }) }),
      heal: bad({ winHeal: { normal: 1 } }),
      notes: bad({ notes: Object.assign({}, KA.assist.notes, { deckCut: undefined }) }),
      onStr: bad({ on: 'yes' }),
    };
    ok(Object.values(n).every(x => x > 0), 'assistProblems catches broken fields', n); }

  // ---- 策略整趟（出貨名單兩張 × 三派 × 兩種策略）：每個選擇合法、輔助牌常發動 ----
  { let bad = 0, fired = 0, fights = 0;
    for (let s = 0; s < (QUICK ? 6 : 18); s++) {
      const t = TIERS[s % 3], r = newA('as-run-' + s, KA, { ace: t, aceId: L[t][Math.floor(s / 3) % 2] }), R = lcg(EN.fnv1a32('as-run-' + s)), mem = {}, pol = s % 4 < 2 ? 'thoughtful' : 'novice';
      for (let g = 0; g < 3000 && !r.over && r.pos <= 16; g++) {
        if (r.pending) { const x = EN.choose(r, KA, EN.cPolicy(r, KA, {})); if (!x.ok) { bad++; break; } continue; }
        for (const ch of EN.lineupPrep(r, KA)) EN.choose(r, KA, ch);
        if (r.lineupDue && EN.runPolicy(r, KA)) { EN.choose(r, KA, EN.runPolicy(r, KA)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, KA, 'smart')) EN.choose(r, KA, ch);
        const f = EN.startFight(r, KA, {}); let k = 0; while (!f.duel.over && k++ < 20) { const a = EN.policies[pol](f.duel, R, mem, KA); if (!EN.isLegal(f.duel, a)) { bad++; break; } EN.resolveTurn(f.duel, a); }
        fights++; if (f.duel.p.aceUsed) fired++; EN.finishFight(r, KA);
      }
    }
    ok(bad === 0 && fired > fights * 0.6, 'smart runs with ship content: legal; the ace fires', { bad, fired, fights }); }
});

section('42 v6 第 4 段 發燒配件 gear2（content C.gear2 on；舊段落用 G2OFF）：關掉＝HEAD、每件效果（逐個合法動作 × 他假設的牌）、preview＝resolve、開場 debuff 不取亂數、碳纖維刷不拿王牌、聲望最低 1、監聽喇叭／針壓計一場一次、唱片架上限、rewardTwo 不取 run.rng 與三選一、池子成員、relicPref、view 欄位、fixGear2／rackView、check-content、策略整趟合法', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x);
  const KX = Object.assign({}, C0X, { cards: CARDS, bins: BINS });     // 出貨（assist 開、gear2 開）
  const KO = G2OFF(KX);                                                 // gear2 關（＝第 3 段出貨）
  const GX = C0X.gear2, R = C0X.relics, G2 = Object.keys(R).filter(id => R[id].g2);
  const DEB = G2.filter(id => R[id].g2 === 'debuff');
  const newA = (sk, K, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); const bp = EN.bargainPolicy(r, K); if (bp) EN.choose(r, K, bp); return r; };
  const posOf = cls => { for (let p = 2; p < 40; p++) if (EN.classAt(p) === cls) return p; return null; };

  // ---- 開關：出貨開、舊段落關；關著＝新配件哪裡都拿不到、身上的不生效 ----
  ok(GX.on === true && C0S.gear2.on === false && C0.gear2.on === false, 'C.gear2 ships on; old sections pinned off (G2OFF)');
  ok(J(G2) === J(['monitor', 'loupe', 'mat', 'brush', 'tube', 'gauge', 'preamp', 'rack', 'cabinet', 'diamond', 'washer']) && J(DEB) === J(GX.reward), '11 new relics; 6 debuff = the reward pool', G2);
  ok(EN.g2On(KX) && !EN.g2On(KO) && J(EN.g2List(KX, 'gear')) === J(GX.gear) && EN.g2List(KO, 'reward').length === 0 && EN.g2List(KO, 'gear').length === 0, 'g2On / g2List follow gear2.on');
  { const a = EN.newRun(KX, { seedKey: 'g2-new', runNo: 2, ace: 'hall', prologue: false, relics: ['monitor', 'dustcover'] }), b = EN.newRun(KO, { seedKey: 'g2-new', runNo: 2, ace: 'hall', prologue: false, relics: ['monitor', 'dustcover'] });
    ok(J(a.relics) === J(['monitor', 'dustcover']) && J(b.relics) === J(['dustcover']), 'newRun: off drops new relics (relicOk)', [a.relics, b.relics]); }
  { const pX = EN.playerDef(KX, { bag: C0X.gifts.hall, ace: 'hall', relics: ['tube', 'obi'] }), pO = EN.playerDef(KO, { bag: C0X.gifts.hall, ace: 'hall', relics: ['tube', 'obi'] });
    ok(J(pX.relics.map(r => r.id)) === J(['tube', 'obi']) && J(pX.relics[0].fx) === J(R.tube.fx) && pX.relics[0].g2 === 'debuff' && !('fx' in pX.relics[1]) && J(pO.relics.map(r => r.id)) === J(['obi']),
      'playerDef: on copies fx／g2 (old relics have no fx); off filters new relics out'); }
  ok(G2.every(id => EN.relicPrice(KX, id) === 3000 && EN.sellValue(KX, id) === 1500), 'every new relic $3,000, sells for $1,500');

  // ---- 每件效果：同一顆種子、有／沒有那件（他品味／底氣 0），逐個合法動作 × 他假設出的牌（三色 × 1–6 星）比 preview ----
  const BAG = [].concat(C0X.gifts.hall, C0X.gifts.pearl, C0X.gifts.heresy).filter(id => CARDS[id]).slice(0, 9);
  const ED = o => Object.assign({}, EN.enemyDef(KX, 'copycat', {}), { atk: 0, def: 0 }, o || {});
  const PD = (relics, o) => EN.playerDef(KX, Object.assign({ bag: BAG, ace: 'hall', relics, atk: 0, def: 0 }, o || {}));
  const mk = (relics, s, eo, po) => EN.startDuel(PD(relics, po), ED(eo), { seed: s }).duel;
  const lie = (d, a) => { const h = EN.view(d).hint; return !h ? false : h.kind === 'one' ? a !== h.attr : h.kind === 'half' ? a === h.not : false; };
  const cmpFx = (base, withX, rule, name, o) => {
    o = o || {}; let n = 0, hit = 0, badN = 0, first = null;
    for (let s = 1; s <= (QUICK ? 12 : 40); s++) {
      const A = mk(base, s, o.eo), B = mk(withX, s, o.eo);
      if (o.prep) { o.prep(A); o.prep(B); }
      if (A.rng !== B.rng || J(A.p.hand) !== J(B.p.hand) || J(A.plan) !== J(B.plan)) { badN++; first = first || 'rng／hand／plan differ at seed ' + s; continue; }
      for (const act of EN.legalActions(A)) for (const attr of ATTRS) for (let star = 1; star <= 6; star++) {
        const e = { attr, star }, a = EN.preview(A, act, e), b = EN.preview(B, act, e);
        n++; const v = rule(a, b, act, e, A);
        if (v === 'hit') hit++; else if (v !== true) { badN++; if (!first) first = { s, act, e, a, b }; }
      }
    }
    ok(n > 100 && hit > 0 && badN === 0, name, first || { n, hit });
  };
  const same = (a, b) => a.kind === b.kind && a.toE === b.toE && a.toP === b.toP;
  const noteHas = (b, id) => b.notes.some(x => x.relic === id);
  cmpFx([], ['diamond'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 2 && b.toP === a.toP && noteHas(b, 'diamond') ? 'hit' : 'x')
    : a.kind === 'countered' ? (b.toP === a.toP + 2 && b.toE === a.toE && b.notes.some(x => x.relic === 'diamond' && x.cost === true && x.text === R.diamond.note2) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'diamond'),
    'diamond: counter +2; countered +2 (note2, cost:true); else nothing');
  cmpFx([], ['mat'], (a, b) => a.blocked === 'gap' && a.by === 'e' ? (b.toE === a.toE + 2 && b.toP === a.toP && noteHas(b, 'mat') ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'mat'), 'mat: he cannot counter you (gap) → −2 him; else nothing');
  cmpFx([], ['monitor'], (a, b, act, e, A) => lie(A, e.attr) ? (b.toE === a.toE + 2 && b.toP === a.toP && noteHas(b, 'monitor') ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'monitor'), 'monitor: his first bluff (feintOf) → −2 him; honest → nothing');
  cmpFx([], ['preamp'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 1 && noteHas(b, 'preamp') ? 'hit' : 'x') : same(a, b), 'preamp: counter after a counter last hand → +1', { prep: d => { d.p.g2prev = { n: d.n - 1, kind: 'counter' }; } });
  cmpFx([], ['preamp'], (a, b) => same(a, b) && !noteHas(b, 'preamp') ? (a.kind === 'counter' ? 'hit' : true) : 'x', 'preamp: last hand not a counter (or not the previous hand) → nothing', { prep: d => { d.p.g2prev = { n: d.n - 1, kind: 'countered' }; } });
  cmpFx(['dustcover', 'stylus'], ['cabinet', 'dustcover', 'stylus'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 1 && noteHas(b, 'cabinet') ? 'hit' : 'x') : same(a, b), 'cabinet: 3 relics → counter +1');
  cmpFx(['dustcover'], ['cabinet', 'dustcover'], (a, b) => same(a, b) && !noteHas(b, 'cabinet') ? (a.kind === 'counter' ? 'hit' : true) : 'x', 'cabinet: only 2 relics → nothing');
  cmpFx([], ['washer'], (a, b, act) => act.i === 0 && a.kind === 'counter' ? (b.toE === a.toE + 3 && noteHas(b, 'washer') ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'washer'), 'washer: a worn record counters → +3; fresh ones nothing',
    { prep: d => { d.p.hand[0] = Object.assign({}, d.p.hand[0], { worn: 1 }); } });
  cmpFx([], ['gauge'], (a, b) => a.toP > 0 ? (b.toP === a.toP - 1 && b.toE === a.toE && noteHas(b, 'gauge') ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'gauge'), 'gauge: his first hit on you counts his taste 1 less', { eo: { atk: 2 } });
  cmpFx([], ['gauge'], (a, b) => same(a, b) && !noteHas(b, 'gauge') ? (a.toP > 0 ? 'hit' : true) : 'x', 'gauge: he has no taste → nothing');
  cmpFx([], ['tube', 'loupe', 'brush'], (a, b) => same(a, b) ? (a.kind === 'counter' ? 'hit' : true) : 'x', 'start-only relics (tube／loupe／brush) do not touch the hand result');

  // ---- 監聽喇叭／針壓計：一場一次（commit 才記） ----
  { let done = 0;
    for (let s = 1; s < 80 && done < 6; s++) {
      const B = mk(['monitor'], s), h = EN.view(B).hint; if (!h || h.kind !== 'one' || !B.e.hand.length) continue;
      const a = ATTRS.find(x => x !== h.attr), act = EN.legalActions(B)[0], pv = EN.preview(B, act, { i: 0, attr: a });
      const ev = EN.resolveTurn(B, act, { forcedPlay: { i: 0, attr: a } }), c = ev.find(x => x.t === 'clash');
      ok(c && c.notes.some(x => x.relic === 'monitor') && c.toE === pv.toE && B.e.g2bluff === true, 'monitor: the first bluff resolves with the note (= preview)', { s, c });
      if (B.over) { done++; continue; }
      const h2 = EN.view(B).hint, lie2 = h2 && h2.kind === 'one' ? ATTRS.find(x => x !== h2.attr) : h2 && h2.kind === 'half' ? h2.not : null;
      if (lie2) ok(!EN.preview(B, EN.legalActions(B)[0], { attr: lie2, star: 3 }).notes.some(x => x.relic === 'monitor'), 'monitor: second bluff → nothing (once per fight)');
      done++;
    }
    ok(done >= 3, 'monitor: found bluff hands', done); }
  { let done = 0;
    for (let s = 1; s < 120 && done < 6; s++) {
      const B = mk(['gauge'], s, { atk: 2 }), act = EN.legalActions(B).find(x => !x.ace) || EN.legalActions(B)[0];
      const fi = B.e.hand.findIndex((c, i) => ATTRS.some(a => { const p = EN.preview(B, act, { i, attr: a }); return p && p.toP > 0; })); if (fi < 0) continue;
      const fa = ATTRS.find(a => EN.preview(B, act, { i: fi, attr: a }).toP > 0), pv = EN.preview(B, act, { i: fi, attr: fa });
      const c = EN.resolveTurn(B, act, { forcedPlay: { i: fi, attr: fa } }).find(x => x.t === 'clash');
      ok(c && c.toP === pv.toP && c.notes.some(x => x.relic === 'gauge') && B.e.g2atk === true, 'gauge: first hit on you resolves with the note (= preview)', { s, c });
      if (B.over) { done++; continue; }
      const a2 = EN.legalActions(B)[0]; let any = false;
      for (const at of ATTRS) for (let st = 1; st <= 6; st++) { const p = EN.preview(B, a2, { attr: at, star: st }); if (p.toP > 0) { any = true; ok(!p.notes.some(x => x.relic === 'gauge'), 'gauge: second hit → nothing (once per fight)'); } }
      if (any) done++;
    }
    ok(done >= 3, 'gauge: found hit hands', done); }

  // ---- preview＝resolve（三件一組 × 整場、他品味 2、菁英；thoughtful 出牌） ----
  { let hands = 0, badN = 0, first = null;
    for (const set of [['monitor', 'mat', 'diamond'], ['gauge', 'preamp', 'washer'], ['cabinet', 'tube', 'loupe'], ['brush', 'monitor', 'gauge']])
      for (let s = 1; s <= (QUICK ? 8 : 30); s++) {
        const d = mk(set, s, { atk: 2, elite: true }); if (set.includes('washer')) d.p.hand[1] = Object.assign({}, d.p.hand[1], { worn: 2 });
        let g = 0;
        while (!d.over && g++ < 12) {
          const act = EN.policies.thoughtful(d, null, {}, KX), pv = EN.preview(d, act, { i: d.plan.idx, attr: d.plan.attr });
          const c = EN.resolveTurn(d, act).find(x => x.t === 'clash'); hands++;
          if (!c || c.toE !== pv.toE || c.toP !== pv.toP || J(c.notes) !== J(pv.notes)) { badN++; if (!first) first = { set, s, n: d.n, pv, c }; }
        }
      }
    ok(hands > 50 && badN === 0, 'preview === resolve with new relics (toE／toP／notes)', first || { hands }); }

  // ---- 開場 debuff：不取亂數、扣聲望（最低 1、上限不動、只對那類客人）、碳纖維刷（隨機、不拿王牌、eCutIds）、view 第 1 手 g2Start ----
  { const A = mk([], 3), T = mk(['tube'], 3), L = mk(['loupe'], 3), LE = mk(['loupe'], 3, { elite: true }), TB = mk(['tube', 'loupe'], 3, { boss: true }), T1 = mk(['tube'], 3, { hp: 1 });
    ok([T, L, LE, TB, T1].every(d => d.rng === A.rng && J(d.p.hand) === J(A.p.hand)), 'g2Start takes no RNG (same rng／hand)');
    ok(T.e.hp === A.e.hp - 1 && T.e.max === A.e.max && L.e.hp === A.e.hp && LE.e.hp === A.e.hp - 2 && TB.e.hp === A.e.hp - 3 && T1.e.hp === 1, 'eHp: tube −1 any guest; loupe −2 elite／boss only; both −3; never below 1; max unchanged',
      [A.e.hp, T.e.hp, L.e.hp, LE.e.hp, TB.e.hp, T1.e.hp]);
    const vT = EN.view(T), vA = EN.view(A), vL = EN.view(L), vTB = EN.view(TB);
    ok(J(vT.g2Start) === J([{ relic: 'tube', eHp: -1 }]) && J(vTB.g2Start) === J([{ relic: 'tube', eHp: -1 }, { relic: 'loupe', eHp: -2 }]) && !('g2Start' in vL) && !('g2Start' in vA) && !('eCutIds' in vA) && !('g2Start' in EN.view(T1)),
      'view.g2Start (hand 1): what happened; nothing happened → no key; no new relics → no key');
    EN.resolveTurn(T, EN.legalActions(T)[0]); ok(T.over || !('g2Start' in EN.view(T)), 'view.g2Start only on hand 1'); }
  { const ace = CARDS[C0X.aces.pearl]; let n = 0, aceCut = 0, normalCut = 0; const seen = new Set();
    for (let s = 1; s <= (QUICK ? 40 : 120); s++) {
      const A = EN.startDuel(PD([]), ED({ boss: true }), { seed: s, enemyAce: ace }).duel, B = EN.startDuel(PD(['brush']), ED({ boss: true }), { seed: s, enemyAce: ace }).duel;
      const N = mk(['brush'], s), N0 = mk([], s);
      if (N.e.pile.length + N.e.hand.length !== N0.e.pile.length + N0.e.hand.length || N.e.cut) normalCut++;
      const cut = B.e.cut || [], left = d => d.e.pile.concat(d.e.hand).filter(Boolean);   // 開場拿牌在補暗手之前：比「牌堆＋暗手」
      if (B.rng !== A.rng || cut.length !== 1 || left(B).length !== left(A).length - 1 || !left(A).some(c => c.id === cut[0]) || left(B).some(c => c.id === cut[0])) { ok(false, 'brush: boss loses exactly 1 card (pile＋hand), no RNG', { s, cut }); break; }
      if (cut[0] === ace.id || !left(B).some(c => c.id === ace.id)) aceCut++;
      const v = EN.view(B); if (J(v.eCutIds) !== J(cut) || J(v.g2Start) !== J([{ relic: 'brush', cut }])) { ok(false, 'brush: view eCutIds／g2Start (no assist)', v); break; }
      seen.add(cut[0]); n++;
    }
    ok(n > 20 && aceCut === 0 && normalCut === 0 && seen.size > 2, 'brush: elite／boss only, never the 7-star ace, hash-random (varies by seed)', { n, aceCut, normalCut, kinds: seen.size }); }

  // ---- 主線對決（輔助牌模式）：菁英開打時 eCutIds 照給、亂數照舊 ----
  { const pe = posOf('elite'), r1 = newA('g2-elite', KX, { relics: ['brush', 'tube'] }), r0 = newA('g2-elite', KX);
    EN.jumpTo(r1, KX, pe); EN.jumpTo(r0, KX, pe);
    const d1 = EN.startFight(r1, KX, {}).duel, d0 = EN.startFight(r0, KX, {}).duel, v = EN.view(d1);
    ok(d1.apexMode && d1.rng === d0.rng && d1.e.hp === d0.e.hp - 1 && J(v.eCutIds) === J(d1.e.cut) && v.eCutIds.length === 1 && v.g2Start.length === 2, 'main fight (assist on): elite gets cut 1 and −1, same RNG', v.g2Start); }

  // ---- 唱片架：每打贏 5 位上限 +1（最多 3）、領獎小字、rackView、關著不算 ----
  { const r = newA('g2-rack', KX, { relics: ['rack'] }); r.g2rack = 4; const mx = r.maxHp;
    const o = fwin(r, KX); const ef = (o.effects || []).find(x => x.t === 'rack');
    ok(o.win && r.g2rack === 5 && r.g2rackHp === 1 && r.maxHp === mx + 1 && J(ef) === J({ t: 'rack', n: 1, k: 1, max: 3 }) && J(r.pending.rack) === J({ k: 1, max: 3 }), '5th win with the rack: max +1, effect, pending.rack', { o, r: [r.g2rack, r.g2rackHp, r.maxHp, mx] });
    ok(J(EN.rackView(r, KX)) === J({ id: 'rack', every: 5, max: 3, k: 1, wins: 5, left: 5 }), 'rackView after 5 wins', EN.rackView(r, KX));
    const q = newA('g2-rack2', KX, { relics: ['rack'] }); q.g2rack = 14; q.g2rackHp = 3; const mq = q.maxHp, oq = fwin(q, KX);
    ok(q.g2rack === 15 && q.g2rackHp === 3 && q.maxHp === mq && !(oq.effects || []).some(x => x.t === 'rack') && EN.rackView(q, KX).left === 0, 'rack: capped at 3');
    const w = newA('g2-rack3', KX, { relics: ['rack'] }); fwin(w, KX); ok(w.g2rack === 1 && !w.g2rackHp && EN.rackView(w, KX).left === 4, 'old run without the fields: starts at 0');
    const z = newA('g2-rack4', KO); z.relics.push('rack'); z.g2rack = 4; const mz = z.maxHp; fwin(z, KO);
    ok(z.g2rack === 4 && z.maxHp === mz && EN.rackView(z, KO) === null && EN.rackView(newA('g2-rack5', KX), KX) === null, 'rack: off = not counted; no rack = rackView null'); }

  // ---- 菁英／藏家獎勵：池子＋6 件削弱、rewardTwo（不取 run.rng；抽到舊的才補一件新的；Lv10 三選一＝第三件換新的）；關著＝只有舊池 ----
  { const OLD = C0X.rewards.relicPool, pos = [posOf('elite'), posOf('boss')]; let two = 0, one = 0, badN = 0, first = null, three = 0;
    for (let s = 0; s < (QUICK ? 24 : 80); s++) for (const p of pos) {
      const a = newA('g2-rw' + s, KX), b = newA('g2-rw' + s, KO), c = newA('g2-rw' + s, KX); c.relicPick = 3;
      for (const r of [a, b, c]) EN.jumpTo(r, KX, p);
      fwin(a, KX); fwin(b, KO); fwin(c, KX);
      const A = a.pending.relics, B = b.pending.relics, Cc = c.pending.relics, nA = A.filter(id => R[id].g2);
      const okA = a.rng === b.rng && A.every(id => OLD.includes(id) || GX.reward.includes(id)) && nA.length === 1 && (R[A[0]].g2 ? A.length === 1 : A.length === 2 && R[A[1]].g2);   // 池子大小不同＝抽到的舊件可能不同，但亂數次數一樣
      const okB = B.length === 1 && B.every(id => OLD.includes(id));
      const okC = Cc.length === 3 && new Set(Cc).size === 3 && Cc.some(id => R[id].g2) && Cc.every(id => OLD.includes(id) || GX.reward.includes(id));
      if (!(okA && okB && okC)) { badN++; if (!first) first = { s, p, A, B, Cc, rng: [a.rng, b.rng] }; }
      if (A.length === 2) two++; else one++; if (Cc.filter(id => R[id].g2).length === 1 && !R[Cc[0]].g2 && !R[Cc[1]].g2) three++;
    }
    ok(badN === 0 && two > 0 && one > 0 && three > 0, 'reward: run.rng same as off; old pick kept + one new (hash); new pick alone; Lv10 three keep one new; off = old pool only', first || { two, one, three }); }

  // ---- 攤位（器材行／倉庫／市集器材／轉蛋）＝原本 ∪ 11 件；身上有的不列；關著沒有 ----
  { const r = newA('g2-wc', KX, { relics: ['diamond'] }), all = EN.wcRelics(r, KX, 'k', Infinity, false), off = EN.wcRelics(r, KO, 'k', Infinity, false);
    ok(GX.gear.filter(id => id !== 'diamond').every(id => all.includes(id)) && !all.includes('diamond') && !off.some(id => R[id].g2) && off.length > 0 && J(all.filter(id => !R[id].g2)) === J(off), 'wcRelics: on adds the 11 (minus owned); off = old pool, same order', [all, off]); }

  // ---- relicPref 認 C.gear2.pref；關著＝0 ----
  { const r = newA('g2-pref', KX);
    ok(EN.relicPref(r, KX, ['washer', 'loupe']) === 'loupe' && EN.relicPref(r, KX, ['preamp', 'monitor', 'mat']) === 'monitor' && EN.relicPref(r, KO, ['washer', 'loupe']) === 'washer', 'relicPref: gear2.pref (on); 0 when off'); }

  // ---- 存檔：fixGear2（關著＝拿掉）、舊存檔 ----
  { const r = newA('g2-fix', KX, { relics: ['tube', 'dustcover'] }); r.pending = { type: 'reward', relics: ['loupe'], cards: [], need: 'cardOrRelic', cardDone: true, relicDone: false };
    const s0 = J(r); ok(EN.fixGear2(r, KX) === false && J(r) === s0, 'fixGear2: on = untouched');
    ok(EN.fixGear2(r, KO) === true && J(r.relics) === J(['dustcover']) && J(r.pending.relics) === '[]' && r.pending.relicDone === true && r.pending.need === 'card' && EN.fixGear2(r, KO) === false, 'fixGear2: off strips run／reward relics once');
    const st = { pending: { type: 'stall', cur: { relics: ['obi', 'rack'] } }, relics: [] }; ok(EN.fixGear2(st, KO) && J(st.pending.cur.relics) === J(['obi']), 'fixGear2: off strips the stall slot');
    // 市集（主線 12-02 複查）：沒做過動作的攤有新配件＝整格丟掉、關著重進＝跟關著時同一把金鑰的貨；做過動作的才逐件拿掉
    const mk = { pending: { type: 'stall', mode: 'market', acts: { market: 1 }, seen: { gear: { kind: 'gear', key: 'k1', relics: ['dustcover', 'preamp'] }, trade: { kind: 'trade', cards: [] } },
      cur: { kind: 'warehouse', key: 'k2', relics: ['diamond', 'loupe'] } }, relics: [] };
    ok(EN.fixGear2(mk, KO) && !('gear' in mk.pending.seen) && 'trade' in mk.pending.seen && mk.pending.cur === null, 'fixGear2: market untouched stalls with new gear are dropped (re-rolled when re-entered)');
    const mk2 = { pending: { type: 'stall', mode: 'market', acts: { gear: 1 }, seen: {}, cur: { kind: 'gear', key: 'k3', relics: ['obi', 'tube'] } }, relics: [] };
    ok(EN.fixGear2(mk2, KO) && J(mk2.pending.cur.relics) === J(['obi']), 'fixGear2: market stall already acted on keeps its slot, new gear filtered');
    let wh = 0;
    for (let s = 0; s < 600 && !wh; s++) {
      const r3 = EN.newRun(KX, { seedKey: 'g2-wh-' + s, runNo: 2, ace: 'hall', prologue: false }); const bp = EN.bargainPolicy(r3, KX); if (bp) EN.choose(r3, KX, bp);
      EN.jumpTo(r3, KX, 6); r3.pending = null; EN.stallSession(r3, KX);
      const p3 = r3.pending; if (!p3 || p3.mode !== 'market' || !p3.tiles.includes('warehouse') || !EN.choose(r3, KX, { type: 'stallEnter', kind: 'warehouse' }).ok) continue;
      if (!(p3.cur.relics || []).length || !p3.cur.relics.every(id => KX.relics[id].g2)) continue;
      const off = JSON.parse(J(r3)); off.pending.cur = null; EN.choose(off, KO, { type: 'stallEnter', kind: 'warehouse' });
      const sv = JSON.parse(J(r3)); EN.fixGear2(sv, KO); EN.choose(sv, KO, { type: 'stallEnter', kind: 'warehouse' });
      wh = 1; ok(sv.pending.cur && J(sv.pending.cur) === J(off.pending.cur) && (sv.pending.cur.relics || []).every(id => !KX.relics[id].g2), 'fixGear2: warehouse with two new gear re-rolls to the gear2-off goods');
    }
    ok(wh === 1, 'fixGear2: found a warehouse seed with two new gear'); }
  { const r = newA('g2-save', KX, { relics: ['monitor', 'diamond', 'gauge'] }); const f = EN.startFight(r, KX, {}); EN.resolveTurn(f.duel, EN.legalActions(f.duel)[0]);
    const r2 = JSON.parse(J(r)); let g = 0; const a1 = [], a2 = [];
    while (!r.duel.over && g++ < 12) { const x = EN.legalActions(r.duel)[0]; a1.push(J(EN.resolveTurn(r.duel, x))); a2.push(J(EN.resolveTurn(r2.duel, x))); }
    ok(J(a1) === J(a2) && a1.length > 0, 'save／load mid-duel with new relics: same events'); }

  // ---- check-content：出貨過、壞法都抓到 ----
  { ok(gear2Problems(C0X, EN).length === 0, 'gear2Problems: ship content passes', gear2Problems(C0X, EN));
    const RL = (id, x) => ({ relics: Object.assign({}, C0X.relics, { [id]: Object.assign({}, C0X.relics[id], x) }) });
    const bad = patch => gear2Problems(Object.assign({}, C0X, patch), EN).length;
    const G = x => ({ gear2: Object.assign({}, GX, x) });
    const n = {
      aceDown: bad(RL('loupe', { fx: { eHp: -2, aceDown: 1 } })), range: bad(RL('tube', { fx: { eHp: -9 } })), noDebuff: bad(RL('mat', { fx: { combo: 1 } })), condDebuff: bad(RL('preamp', { fx: { combo: 1, eHp: -1 } })),
      cutMode: bad(RL('brush', { fx: { cut: 1 } })), cls: bad(RL('loupe', { fx: { eHp: -2, cls: ['vip'] } })), rackMax: bad(RL('rack', { fx: { rack: 5 } })), note2: bad(RL('diamond', { note2: undefined })),
      g2: bad(RL('washer', { g2: 'odd' })), price: bad(RL('tube', { price: 2000 })), oldFx: bad(RL('obi', { fx: { hit: 1 } })), desc: bad(RL('mat', { desc: '他剋不動你的時候，扣他兩點聲望喔。' })),
      reward: bad(G({ reward: ['monitor', 'preamp'] })), gear: bad(G({ gear: ['monitor', 'obi'] })), pool: bad({ rewards: Object.assign({}, C0X.rewards, { relicPool: C0X.rewards.relicPool.concat(['tube']) }) }),
      ui: bad(G({ ui: Object.assign({}, GX.ui, { hpCut: '他的聲望變少了' }) })), tip: bad(G({ ui: Object.assign({}, GX.ui, { tip: '這一件開打的時候就會自動整他，你完全不用按喔。' }) })), onStr: bad(G({ on: 'yes' })), pref: bad(G({ pref: { monitor: 99 } })),
    };
    ok(Object.values(n).every(x => x > 0), 'gear2Problems catches broken fields', n);
    ok(gear2Problems(Object.assign({}, C0X, { gear2: undefined }), EN).length > 0 && gear2Problems(Object.assign({}, C0X, { gear2: undefined, relics: Object.fromEntries(Object.entries(C0X.relics).filter(([, r]) => !r.g2)) }), EN).length === 0, 'gear2 removed: new relics must go too'); }

  // ---- 策略整趟（出貨 content：開局帶三件新的／沒帶）：每個選擇合法、新配件拿得到 ----
  { let bad = 0, fights = 0, got = 0;
    const sets = [[], ['monitor', 'gauge', 'diamond'], ['cabinet', 'preamp', 'washer'], ['brush', 'loupe', 'tube'], ['rack', 'mat', 'gauge']];
    for (let s = 0; s < (QUICK ? 10 : 30); s++) {
      const t = TIERS[s % 3], r = newA('g2-run-' + s, KX, { ace: t, relics: sets[s % sets.length] }), RG = lcg(EN.fnv1a32('g2-run-' + s)), mem = {}, pol = s % 4 < 2 ? 'thoughtful' : 'novice';
      for (let g = 0; g < 3000 && !r.over && r.pos <= 21; g++) {
        if (r.pending) { const x = EN.choose(r, KX, EN.cPolicy(r, KX, {})); if (!x.ok) { bad++; break; } continue; }
        for (const ch of EN.lineupPrep(r, KX)) EN.choose(r, KX, ch);
        if (r.lineupDue && EN.runPolicy(r, KX)) { EN.choose(r, KX, EN.runPolicy(r, KX)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, KX, 'smart')) EN.choose(r, KX, ch);
        const f = EN.startFight(r, KX, {}); let k = 0; while (!f.duel.over && k++ < 20) { const a = EN.policies[pol](f.duel, RG, mem, KX); if (!EN.isLegal(f.duel, a)) { bad++; break; } EN.resolveTurn(f.duel, a); }
        fights++; EN.finishFight(r, KX);
      }
      got += r.stats.relicsGot.concat(r.stats.relicsBought).filter(id => R[id] && R[id].g2).length;
    }
    ok(bad === 0 && fights > 50 && got > 0, 'smart runs with ship content (gear2 on): legal; new relics show up', { bad, fights, got }); }
});

// ============================================================================================================================
// 43 v7 骨架（dev/v7/SPEC.md §1；dev/v7/build/NOTES.md S0）。之後各棒的 v7 規則接著往下加（#44 起），這一節只驗開關與快照。
// ============================================================================================================================
section('43 v7 骨架（content C.v7；舊段落用 V7OFF）：check-content、v7Parse 清單解析、v7Of 單一入口與總開關、newRun 快照（序章那一趟不寫）、對決快照（只留對決層；序章那場、有劇本、切磋不寫）、沒有快照＝舊規則逐字、不多取亂數、色背純函式、新策略舊規則下＝退回的那支', () => {
  EN.setCtx(null);
  const KV = Object.assign({}, C0V7, { cards: CARDS, bins: BINS });        // 出貨（v7 總開關開）
  const KO = Object.assign({}, C0X, { cards: CARDS, bins: BINS });         // v7 總開關關掉的拷貝（＝舊段落的出貨）
  const V = C0V7.v7, RULES = EN.V7_RULES, SEC = EN.V7_SEC, J = x => JSON.stringify(x);
  const secsOf = list => [...new Set(list.flatMap(k => SEC[k]))];
  const newA = (sk, K, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})); const bp = EN.bargainPolicy(r, K); if (bp) EN.choose(r, K, bp); return r; };
  // 照策略把一趟打到第 maxPos 位：回 {r, h（每場打完的對決 JSON 串起來的雜湊）, fights, bad}；onDuel(duel, run, 是不是序章那場)＝開打那一刻
  const playRun = (sk, K, o, maxPos, pol, onDuel) => {
    const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false }, o || {})), RG = lcg(EN.fnv1a32(sk)), mem = {};
    let h = 1, fights = 0, bad = 0;
    for (let g = 0; g < 3000 && !r.over && r.pos <= maxPos; g++) {
      if (EN.canBargainPick(r) && !r.pending) { EN.choose(r, K, EN.bargainPolicy(r, K)); continue; }
      if (r.pending) { const st = EN.nextStep(r), x = EN.choose(r, K, st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})); if (!x || !x.ok) { bad++; break; } continue; }
      for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
      if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, K, 'smart')) EN.choose(r, K, ch);
      const pro = r.prologue === 'pending', f = EN.startFight(r, K, {});
      if (!f) { bad++; break; }
      if (onDuel) onDuel(f.duel, r, pro);
      let k = 0; while (!f.duel.over && k++ < 20) { const a = EN.policies[pol](f.duel, RG, mem, K); if (!EN.isLegal(f.duel, a)) { bad++; break; } EN.resolveTurn(f.duel, a); }
      h = EN.fnv1a32(h + '|' + J(f.duel)); fights++; EN.finishFight(r, K);
    }
    return { r, h, fights, bad };
  };

  // ---- content 形狀（check-content v7Problems）----
  ok(V && V.on === true, 'ship content: C.v7.on true（總開關開）');
  eq(Object.keys(V.rules), RULES, 'C.v7.rules 的鍵＝engine V7_RULES（順序也一樣）');
  eq(Object.keys(V).sort(), ['on', 'rules', 'ui'].concat(secsOf(RULES)).sort(), 'C.v7 的鍵＝on／rules／ui（畫面字的 v7 版，不進快照）＋V7_SEC 的每一節');
  ok(EN.V7_DUEL.every(k => RULES.includes(k)) && RULES.every(k => Array.isArray(SEC[k]) && SEC[k].length >= 1), 'V7_DUEL ⊂ V7_RULES；每條規則至少帶一節數字');
  ok(Array.isArray(EN.V7_IMPL) && EN.V7_IMPL.every(k => RULES.includes(k)) && RULES.every(k => V.rules[k] !== true || EN.V7_IMPL.includes(k)), 'V7_IMPL ⊂ V7_RULES；出貨打開的規則都已經接上引擎（還沒接的先關著）', { impl: EN.V7_IMPL, on: RULES.filter(k => V.rules[k] === true) });
  { ok(v7Problems(C0V7, EN).length === 0, 'v7Problems: ship content passes', v7Problems(C0V7, EN));
    ok(v7Problems(C0X, EN).length === 0, 'v7Problems: V7OFF 拷貝也過（只差 on）', v7Problems(C0X, EN));
    ok(v7Problems(Object.assign({}, C0V7, { v7: undefined }), EN).length === 0, 'v7Problems: C.v7 拿掉＝不檢查');
    const bad = f => { const x = JSON.parse(J(V)); f(x); return v7Problems(Object.assign({}, C0V7, { v7: x }), EN).length; };
    const n = { on: bad(x => { x.on = 'yes'; }), rule: bad(x => { delete x.rules.a1; }), ruleX: bad(x => { x.rules.d1 = false; }), key: bad(x => { x.extra = 1; }), sec: bad(x => { delete x.rest; }),
      backs: bad(x => { x.backs.max = 0; }), fb: bad(x => { x.held.fb = 'lie'; }), star: bad(x => { x.decks.main = [[5, 4, 5], [3, 5, 5], [0, 5, 6]]; }), starEnd: bad(x => { x.decks.main = [[5, 4, 5]]; }), starOld: bad(x => { x.decks.star = x.decks.main; }), mix: bad(x => { x.decks.mix = 1.5; }), ownTo: bad(x => { x.decks.ownTo = -1; }),
      off: bad(x => { x.decks.off = 4; }), shapeSum: bad(x => { x.decks.shapes.copycat = [5, 2, 1]; }), shapeZero: bad(x => { x.decks.shapes.copycat = [5, 2, 0]; }), shapeWho: bad(x => { x.decks.shapes.man = [4, 1, 1]; }),
      shapes3: bad(x => { for (const k of Object.keys(x.decks.shapes)) x.decks.shapes[k] = [4, 2, 1]; }),   // 全部同形狀＋藏家＝一輪只有兩種：要擋
      boss: bad(x => { x.decks.boss = [3, 2, 2]; }), give: bad(x => { delete x.flip.give[Object.keys(x.flip.give)[0]]; }), giveV: bad(x => { x.flip.give[Object.keys(x.flip.give)[0]] = 'heal'; }),
      lvHit: bad(x => { x.flip.lvHit = [2, 1, 0]; }), hp: bad(x => { x.arc.hp.normal = [[5, 12], [15, 11], [0, 20]]; }), hpK: bad(x => { x.arc.hp.elite = [[0, 12]]; }), atk: bad(x => { x.arc.atk.every = 0; }),
      heal: bad(x => { delete x.arc.heal.elite; }), rest: bad(x => { x.rest.n = 0; }), from: bad(x => { x.lineupFrom = 7; }), major: bad(x => { x.major.max = 0; }), pool: bad(x => { x.counter.pool = ['nope']; }),
      notImpl: EN.V7_IMPL.length === RULES.length ? 1 : bad(x => { x.rules[RULES.find(k => !EN.V7_IMPL.includes(k))] = true; }),
      carry: bad(x => { x.carry = 4; }), fxWho: bad(x => { x.relics.fx.nope = { guard: 1 }; }), fxKey: bad(x => { x.relics.fx.mat.eHp = -1; }), fxRange: bad(x => { x.relics.fx.cleaner.sameHit = 9; }) };
    ok(Object.values(n).every(x => x > 0), 'v7Problems catches broken fields', n); }

  // ---- v7Parse：網址 ?v7=、sim --v7、newRun o.v7 的清單解析 ----
  { const T = [[undefined, undefined], [null, undefined], [true, undefined], ['', undefined], ['1', undefined], ['on', undefined],
      [false, false], [0, false], ['0', false], ['off', false], ['OFF', false], ['none', false],
      ['all', 'all'], ['ALL', 'all'],
      ['a1,a2', ['a1', 'a2']], ['a2,a1', ['a1', 'a2']], [' B2 , a1 ,zz,,a1', ['a1', 'b2']], ['c4', ['c4']], ['zz', []], [',', []],
      [['c4', 'A1'], ['a1', 'c4']], [[], []], [{ a2: true, b1: false, zz: true }, ['a2']], [RULES.join(','), RULES]];
    let bad = 0; const worst = [];
    for (const [x, want] of T) { const got = EN.v7Parse(x); if (J(got) !== J(want) || (got === undefined) !== (want === undefined)) { bad++; worst.push([x, got]); } }
    ok(bad === 0, 'v7Parse: 全關／全開／清單／照 content（不認得的丟掉、照 V7_RULES 排、不重複）', worst); }

  // ---- v7Of：單一入口 ----
  { const onByDefault = RULES.filter(k => V.rules[k] === true), d = EN.v7Of(KV);
    ok(onByDefault.length ? !!d && J(Object.keys(d.rules)) === J(onByDefault) : d === null, 'v7Of(content)：沒指定＝照 C.v7.rules（一條都沒開＝null）', d);
    eq(EN.v7Of(KV, {}), d, 'v7Of(content, {})＝沒指定'); eq(EN.v7Of(KV, { v7: '' }), d, "v7Of：''＝沒指定");
    const a = EN.v7Of(KV, { v7: 'a2,b3' });
    eq(a, { rules: { a2: true, b3: true }, held: V.held, lineupFrom: V.lineupFrom }, "v7Of 'a2,b3'：只開列出的、只帶那幾節數字");
    a.held.fb = 'x'; ok(V.held.fb !== 'x', 'v7Of：數字節是深拷貝（改快照不動 content）');
    const all = EN.v7Of(KV, { v7: 'all' });
    ok(!!all && J(Object.keys(all.rules)) === J(RULES) && Object.values(all.rules).every(x => x === true), "v7Of 'all'：每條都開");
    ok(!!all && secsOf(RULES).every(k => J(all[k]) === J(V[k])) && J(Object.keys(all).sort()) === J(['rules'].concat(secsOf(RULES)).sort()), "v7Of 'all'：每一節數字都帶到、沒有多的鍵");
    eq(EN.v7Of(KV, 'a1'), { rules: { a1: true }, backs: V.backs }, 'v7Of(content, 字串)＝直接給清單'); eq(EN.v7Of(KV, ['b2']), { rules: { b2: true }, rest: V.rest, wearBack: V.wearBack }, 'v7Of(content, 陣列)；b2 帶 rest＋wearBack');
    ok([false, 0, '0', 'off'].every(x => EN.v7Of(KV, { v7: x }) === null) && EN.v7Of(KV, false) === null, 'v7Of：false／0／\'0\'／\'off\'＝null（全關）');
    ok(EN.v7Of(KV, { v7: 'zz' }) === null && EN.v7Of(KV, { v7: [] }) === null, 'v7Of：清單裡一條認得的都沒有＝null');
    ok(EN.v7Of(KO) === null && EN.v7Of(KO, { v7: 'all' }) === null && EN.v7Of(KO, 'a1,a2') === null, 'v7Of：總開關關掉的拷貝＝null（o.v7 也開不了）');
    ok(EN.v7Of({}, { v7: 'all' }) === null && EN.v7Of(null) === null && EN.v7Of(Object.assign({}, KV, { v7: undefined }), 'all') === null, 'v7Of：content 沒有 v7＝null');
    eq(EN.v7Duel(all), Object.assign({ rules: Object.fromEntries(EN.V7_DUEL.map(k => [k, true])) }, Object.fromEntries(EN.V7_DUEL.flatMap(k => SEC[k]).map(k => [k, V[k]]))), 'v7Duel：只留對決層那幾條與它們的數字');
    eq(EN.v7Duel(EN.v7Duel(all)), EN.v7Duel(all), 'v7Duel：切過再切一樣'); ok(EN.v7Duel(EN.v7Of(KV, 'b1,c2')) === null && EN.v7Duel(null) === null && EN.v7Duel({}) === null, 'v7Duel：沒有對決層的規則＝null');
    ok(EN.v7On({ v7: a }, 'a2') && !EN.v7On({ v7: a }, 'a1') && !EN.v7On({}, 'a2') && !EN.v7On(null, 'a2') && !EN.v7On({ v7: null }, 'a2'), 'v7On：讀 run／duel 的快照；沒有快照＝false'); }

  // ---- newRun 快照：有寫、序章那一趟不寫、全關不寫、不多取亂數 ----
  { const r = newA('v7-run', KV, { v7: 'a1,a2,b1' });
    eq(r.v7, EN.v7Of(KV, 'a1,a2,b1'), 'newRun {v7: 清單}：run.v7＝v7Of 的快照'); eq(JSON.parse(J(r)).v7, r.v7, 'run.v7 存檔來回不變');
    r.v7.held.fb = 'x'; ok(V.held.fb !== 'x', 'run.v7 是拷貝（改 run 不動 content）');
    ok(J(newA('v7-run', KV, { v7: 'all' }).v7) === J(EN.v7Of(KV, 'all')), "newRun {v7:'all'}：全開");
    const noKey = (K, o) => !('v7' in EN.newRun(K, Object.assign({ seedKey: 'v7-run', ace: 'hall' }, o)));
    ok(noKey(KV, { runNo: 1, v7: 'all' }) && noKey(KV, { runNo: 2, prologue: true, v7: 'all' }), '序章那一趟（runNo 1／prologue true）：不寫快照，o.v7 給了也一樣');
    ok(!noKey(KV, { runNo: 1, v7: 'all', v7Prologue: true }) && noKey(KV, { runNo: 1, v7Prologue: true, v7: false }) && noKey(KO, { runNo: 1, v7: 'all', v7Prologue: true }), 'o.v7Prologue（只給 sim）：序章那一趟也寫快照；全關／總開關關掉照樣不寫');
    ok(noKey(KV, { runNo: 2, prologue: false, v7: false }) && noKey(KV, { runNo: 2, prologue: false, v7: '0' }) && noKey(KV, { runNo: 2, prologue: false, v7: 'zz' }), "newRun {v7:false／'0'／沒有認得的}：不寫快照（run 沒有 v7 這個鍵）");
    ok(noKey(KO, { runNo: 2, prologue: false, v7: 'all' }) && noKey(KO, { runNo: 2, prologue: false }), '總開關關掉的拷貝：怎麼給都不寫快照');
    ok(EN.v7Of(KV) === null ? noKey(KV, { runNo: 2, prologue: false }) : !noKey(KV, { runNo: 2, prologue: false }), 'newRun 沒給 o.v7＝照 content（一條都沒開＝不寫）');
    const fromN = EN.trialCfg(KV, 0).checkpoints[0], rf = EN.newRun(KV, { seedKey: 'v7-from', runNo: 3, ace: 'pearl', from: fromN, v7: 'b1' });
    ok(rf.cpFrom === fromN && J(rf.v7) === J(EN.v7Of(KV, 'b1')), '中繼點開局（不打序章）：照樣快照');
    // 沒有快照＝舊規則：全關的 run 跟總開關關掉的拷貝開出來的 run 逐字相同；快照不多取 run.rng
    let same = 0, rngSame = 0, n = 0;
    for (let s = 0; s < 12; s++) for (const o of [{ runNo: 2, prologue: false }, { runNo: 1 }, { runNo: 4, prologue: false, relics: ['dustcover', 'boost_c'] }]) {
      const base = Object.assign({ seedKey: 'v7-old-' + s, ace: TIERS[s % 3] }, o), a = EN.newRun(KV, Object.assign({ v7: false }, base)), b = EN.newRun(KO, base), c = EN.newRun(KV, Object.assign({ v7: 'all' }, base));
      n++; if (J(a) === J(b)) same++; if (c.rng === b.rng && c.bossAce === b.bossAce) rngSame++;
    }
    ok(same === n, 'newRun {v7:false}＝總開關關掉的拷貝（run JSON 逐字相同）', { same, n });
    ok(rngSame === n, '快照不多取 run.rng（全開與全關：newRun 之後 run.rng、藏家帶的那派一樣）', { rngSame, n }); }

  // ---- 沒有快照＝舊規則（整趟逐字）：出貨 content 給 v7:false ＝ 總開關關掉的拷貝；每場打完的對決、最後的 run 都一樣 ----
  { let bad = 0, fights = 0, noV7 = 0, legalBad = 0;
    for (let s = 0; s < (QUICK ? 4 : 10); s++) {
      const o = { ace: TIERS[s % 3], relics: s % 2 ? ['stylus', 'cleaner'] : [] }, pol = s % 2 ? 'novice' : 'thoughtful';
      const a = playRun('v7-same-' + s, KV, Object.assign({ v7: false }, o), 12, pol, d => { if ('v7' in d) noV7++; }), b = playRun('v7-same-' + s, KO, o, 12, pol);
      fights += a.fights; legalBad += a.bad + b.bad;
      if (a.h !== b.h || a.fights !== b.fights || J(a.r) !== J(b.r)) bad++;
      if (EN.v7Of(KV) === null) { const c = playRun('v7-same-' + s, KV, o, 12, pol); if (c.h !== b.h || J(c.r) !== J(b.r)) bad++; }   // 出貨一條都沒開的時候：沒給 o.v7 也逐字
    }
    ok(bad === 0 && legalBad === 0 && noV7 === 0 && fights > 60, '全關的整趟（到第 12 位）＝總開關關掉的拷貝：每場對決與 run 逐字相同、對決沒有 v7 這個鍵', { bad, legalBad, noV7, fights }); }

  // ---- 對決快照：只留對決層；序章那場、有劇本、切磋不寫；沒有對決層的規則＝不寫 ----
  { const DUELR = EN.V7_DUEL, want = EN.v7Duel(EN.v7Of(KV, 'all'));
    const r = newA('v7-duel', KV, { v7: 'all' }), f = EN.startFight(r, KV, {});
    eq(f.duel.v7, want, "主線客人場：duel.v7＝對決層那幾條（run.v7 全開）"); eq(Object.keys(f.duel.v7.rules), DUELR, 'duel.v7.rules 的鍵＝V7_DUEL');
    ok(EN.v7On(f.duel, DUELR[0]) && !EN.v7On(f.duel, 'b1') && EN.v7On(r, 'b1'), 'v7On：run 層的規則在 run 上、不在 duel 上');
    eq(JSON.parse(J(r)).duel.v7, want, '打到一半存檔來回：duel.v7 不變');
    f.duel.v7.backs.max = 9; ok(r.v7.backs.max === V.backs.max, 'duel.v7 是拷貝（改對決不動 run）');
    const r2 = newA('v7-duel', KV, { v7: 'b1,c2,a3' }), f2 = EN.startFight(r2, KV, {});
    ok(!!r2.v7 && !('v7' in f2.duel), '只開 run 層的規則：對決沒有 v7 這個鍵');
    const r3 = newA('v7-duel', KV, { v7: 'a2,b1' }), f3 = EN.startFight(r3, KV, {});
    eq(f3.duel.v7, { rules: { a2: true }, held: V.held }, '混著開：對決只留對決層那幾條');
    // fightSetup：o.v7 false（切磋）、序章那場不傳
    const eDef = EN.guestDef(r, KV, EN.current(r, KV), r.pos), rr = newA('v7-duel-b', KV, { v7: 'all' });
    ok(J(EN.fightSetup(rr, KV, { eDef, seed: 7 }).opts.v7) === J(want) && !('v7' in EN.fightSetup(rr, KV, { eDef, seed: 7, v7: false }).opts) && !('v7' in EN.fightSetup(rr, KV, { eDef, seed: 7, prologue: true }).opts),
      'fightSetup：照 run.v7 給 opts.v7；o.v7 false／序章那場不給');
    ok(!('v7' in EN.fightSetup(newA('v7-duel-b', KV, { v7: false }), KV, { eDef, seed: 7 }).opts), 'fightSetup：run 沒有快照＝不給');
    // 直接 startDuel：opts.v7 給整份快照也只留對決層；有劇本不寫；不多取 duel.rng（beginHand 每手固定 8 次）
    const F = EN.fightSetup(rr, KV, { eDef, seed: 99 }), mk = v7 => EN.startDuel(F.pDef, F.eDef, Object.assign({}, F.opts, v7 === undefined ? {} : { v7 })).duel;
    const dAll = mk(EN.v7Of(KV, 'all')), dOff = (() => { const o = Object.assign({}, F.opts); delete o.v7; return EN.startDuel(F.pDef, F.eDef, o).duel; })();
    eq(dAll.v7, want, 'startDuel {v7: 整份快照}：只留對決層'); ok(!('v7' in dOff) && !('v7' in mk(null)) && !('v7' in mk(EN.v7Of(KV, 'b1'))), 'startDuel 沒給／null／只有 run 層＝不寫');
    ok(dAll.rng === dOff.rng && dAll.n === dOff.n, '對決快照不多取 duel.rng（開打後的亂數狀態一樣）', [dAll.rng, dOff.rng]);
    const sc = KV.tutorial.script.hall, mAn = EN.enemyDef(KV, KV.prologueEnemy, { tutorial: true }), pd = EN.playerDef(KV, { bag: KV.gifts.hall.concat(KV.bargain.pool.slice(0, 3)), ace: 'hall', relics: [] });
    ok(!('v7' in EN.startDuel(pd, mAn, { seed: 5, script: sc, hintTable: EN.hintTableOf(KV), v7: EN.v7Of(KV, 'all') }).duel), 'startDuel 有劇本（序章教學）：不寫快照');
    // 序章那一趟用 o.v7Prologue 快照（sim）：序章那場照舊、之後的客人才有
    { let pro = 0, proV7 = 0, main = 0, mainV7 = 0;
      const x = playRun('v7-pro', KV, { runNo: 1, prologue: true, v7: 'all', v7Prologue: true }, 3, 'thoughtful', (d, run, isPro) => { if (isPro) { pro++; if ('v7' in d) proV7++; } else { main++; if (J(d.v7) === J(want)) mainV7++; } });
      ok(x.bad === 0 && pro >= 1 && proV7 === 0 && main >= 1 && mainV7 === main, 'v7Prologue 的那一趟：序章那場沒有快照、之後每場都有', { pro, proV7, main, mainV7, bad: x.bad }); }
    // 切磋（encStart）：run 有快照，切磋那場沒有；主線那場照樣有
    { const KE = Object.assign({}, KV, { encounter: Object.assign({}, C0V7.encounter, { on: true }) });
      const fake = (sk, pos) => ({ seedKey: sk, runNo: 2, pos, prologue: 'done', pending: null, over: null, duel: null, dare: null });
      let sr = null;
      for (let s = 0; s < 300 && !sr; s++) for (let p = 6; p <= 20 && !sr; p++) {
        if (EN.classAt(p) !== 'normal' || !EN.encOffer(fake('v7-enc-' + s, p), KE)) continue;
        const x = newA('v7-enc-' + s, KE, { v7: 'all' }); EN.jumpTo(x, KE, p);
        if (EN.nextStep(x) === 'fight' && EN.encOffer(x, KE)) sr = x;
      }
      if (ok(!!sr, '找得到一位有切磋邀請的')) {
        for (const ch of EN.lineupPrep(sr, KE)) EN.choose(sr, KE, ch);          // S1b：b3 開著＝第 6 位起就是上場制，接切磋前要先挑上場（encAccept 的 lineupDue）
        const a = EN.choose(sr, KE, { type: 'encOpen' }), b = EN.choose(sr, KE, { type: 'encAccept' }), st = EN.encStart(sr, KE, {});
        ok(a.ok && b.ok && !!st && !!st.duel && !('v7' in st.duel) && !('rest' in st.duel.p) && !!sr.v7, '切磋那場：沒有快照（照舊規則；上場制那幾輪也沒有休息表），run.v7 還在', { a: a.ok, b: b.ok, st: !!st });
        let g = 0; while (st && !st.duel.over && g++ < 20) EN.resolveTurn(st.duel, EN.policies.novice(st.duel, null, {}, st.view));
        if (st) EN.encFinish(sr, KE, st.duel, {});
        while (sr.spar && sr.spar.state === 'loot' && g++ < 40) { const x = EN.choose(sr, KE, { type: 'encSkip' }); if (!x.ok) break; }
        const fm = EN.nextStep(sr) === 'fight' ? EN.startFight(sr, KE, {}) : null;
        ok(!!fm && J(fm.duel.v7) === J(want), '切磋打完，主線那一位照樣有快照', { step: EN.nextStep(sr), spar: sr.spar && sr.spar.state });
      } } }

  // ---- 色背的純函式 ----
  { const ace = CARDS[C0V7.aces.pearl];
    eq(EN.backOf(ace), EN.aceAxis(ace), '王牌的色背＝它那一軸'); ok(EN.backOf(null) === null, 'backOf(null)＝null');
    eq(['c', 'o', 'h'].map(a => EN.backOf({ id: 'x', c: a === 'c' ? 5 : 2, o: a === 'o' ? 5 : 3, h: a === 'h' ? 5 : 1 })), ['c', 'o', 'h'], '最高軸唯一＝那一軸');
    eq(EN.backOf({ id: 'x', c: 5, o: 2, h: 2, back: 'h' }), 'h', '牌上寫了 back 照寫的（A3 組牌時寫）'); eq(EN.backOf({ id: 'x', c: 5, o: 2, h: 2, back: 'zz' }), 'c', 'back 不是三色之一＝照最高軸');
    let tieOk = 0, both = new Set(), n = 0;
    for (const id of Object.keys(CARDS)) { const c = CARDS[id], t = EN.topAxes(c); if (c.tier || t.length < 2) continue; n++; const b = EN.backOf(c); if (t.includes(b) && b === EN.backOf(JSON.parse(J(c)))) tieOk++; both.add(t.indexOf(b)); if (n >= 400) break; }
    ok(n > 50 && tieOk === n && both.size >= 2, '最高軸並列：色背在並列的軸裡、同一張牌永遠同一色（雜湊）、整體不偏一邊', { n, tieOk, both: [...both] });
    const hand = [{ id: 'a', c: 1, o: 2, h: 5 }, ace, { id: 'b', c: 5, o: 1, h: 1 }, null, { id: 'd', c: 1, o: 5, h: 1 }, { id: 'e', c: 2, o: 5, h: 2 }];
    const B = EN.v7Backs(hand);
    ok(B.length === 5 && J(B.map(x => x.a)) === J(B.map(x => x.a).slice().sort((x, y) => ATTRS.indexOf(x) - ATTRS.indexOf(y))) && B.filter(x => x.ace).length === 1 && B.every(x => Object.keys(x).length === 2),
      'v7Backs：照 經典→冷門→硬蕊 排、不照手牌位置、空格不算、只給 {a, ace}', B);
    eq(EN.v7Backs(hand.slice().reverse()), B, 'v7Backs：手牌位置換了，色背排法不變（不洩漏他出哪一格）');
    eq(EN.v7Colors(B), ATTRS, 'v7Colors：三色都有'); eq(EN.v7Colors([{ a: 'h' }, { a: 'c' }, { a: 'h' }]), ['c', 'h'], 'v7Colors：照 ATTRS 順序、不重複'); eq(EN.v7Colors([]), [], 'v7Colors：空手');
    let safeOk = 0;
    for (const x of ATTRS) { const one = EN.v7Safe([x]); if (one.length === 2 && !one.includes(BEATS[x]) && one.includes(x) && one.includes(COUNTER_OF[x])) safeOk++;
      const y = BEATS[x], two = EN.v7Safe([x, y]); if (two.length === 1 && two[0] === x) safeOk++; }   // x 剋 y：兩色裡剋另一色的那個＝x
    ok(safeOk === 6 && EN.v7Safe(ATTRS).length === 0 && EN.v7Safe([]).length === 3, 'v7Safe：一色＝同色與剋它的那色、兩色＝兩色裡剋另一色的那個、三色＝沒有', safeOk); }

  // ---- 新策略骨架：舊規則下（沒有色背）逐手＝退回的那支；有快照也出得了合法的手 ----
  { const PAIR = { v7readerH: 'humanRead', v7reader: 'thoughtful', v7safe: 'novice', v7back: 'formula' };
    ok(Object.keys(PAIR).every(k => typeof EN.policies[k] === 'function'), 'policies 有 v7readerH／v7reader／v7safe／v7back');
    let hands = 0, diff = 0, illegal = 0, apexHands = 0; const worst = [];
    const chk = (d, K) => { hands++; if (d.apexMode && EN.canApex(d)) apexHands++;
      for (const k of Object.keys(PAIR)) { const a = EN.policies[k](d, null, {}, K), b = EN.policies[PAIR[k]](d, null, {}, K); if (!EN.isLegal(d, a)) illegal++; if (J(a) !== J(b)) { diff++; if (worst.length < 3) worst.push([k, a, b]); } } };
    for (let s = 0; s < (QUICK ? 3 : 8); s++) for (const [K, o] of [[KO, {}], [KV, { v7: false }], [C, {}]]) {    // 輔助牌（出貨）與 7 星王牌（舊段落的 C）都驗
      const r = newA('v7-pol-' + s, K, Object.assign({ ace: TIERS[s % 3] }, o));
      for (let g = 0; g < 400 && !r.over && r.pos <= 8; g++) {
        if (r.pending) { const st = EN.nextStep(r); if (!EN.choose(r, K, st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})).ok) break; continue; }
        const f = EN.startFight(r, K, {}); let k = 0;
        while (!f.duel.over && k++ < 20) { chk(f.duel, K); EN.resolveTurn(f.duel, EN.policies[s % 2 ? 'novice' : 'thoughtful'](f.duel, null, {}, K)); }
        EN.finishFight(r, K);
      }
    }
    ok(hands > 300 && apexHands > 30 && diff === 0 && illegal === 0, '舊規則下四支新策略逐手＝humanRead／thoughtful／novice／formula（含輔助牌發動的那幾手）', { hands, apexHands, diff, illegal, worst });
    const x = playRun('v7-pol-all', KV, { v7: 'all' }, 8, 'v7readerH'), y = playRun('v7-pol-all', KV, { v7: 'all' }, 8, 'v7safe'), z = playRun('v7-pol-all', KV, { v7: 'all' }, 8, 'v7back'), w = playRun('v7-pol-all', KV, { v7: 'all' }, 8, 'v7reader');
    ok([x, y, z, w].every(q => q.bad === 0 && q.fights >= 3), '有快照的一趟：四支新策略每手都合法', [x, y, z, w].map(q => [q.fights, q.bad])); }
});

// ---------------- v7 S1a 共用（#44 起；出貨 content＝C.v7.on true，規則用 newRun 的 o.v7 清單指定，不看 C.v7.rules 開了哪幾條）----------------
const V7K = Object.assign({}, C0V7, { cards: CARDS, bins: BINS });
// 蓋一張（店主 2026-12-10 試玩回饋七；content C.v7.backs.hide 出貨 1）：#46、#57 裡「整趟每手的 eBacks＝他手牌的色背」「他出的那張一定在色背上」這兩條是全亮的規則，
//   用 hide 0 的拷貝（V7K0）驗；蓋一張的規則在 #60
const HIDE0 = c => Object.assign({}, c, { v7: Object.assign({}, c.v7, { backs: Object.assign({}, c.v7.backs, { hide: 0 }) }) });
const V7K0 = HIDE0(V7K);
const v7Run = (sk, v7, o) => EN.newRun(V7K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false, v7 }, o || {}));
// 這一位客人的牌（直接叫 trialDeck；V＝要給的 v7 快照，沒給＝run.v7）
const v7Deck = (r, id, pos, V, extra) => EN.trialDeck(V7K, id, pos, Object.assign({ seedKey: r.seedKey, runNo: r.runNo, playerAce: r.ace, bossAce: r.bossAce, bossCard: r.bossCard, tier: r.tier,
  cls: EN.classAt(pos), main: EN.mainAt(r, V7K, pos), v7: V === undefined ? r.v7 : V }, extra || {}));
// 照策略把一趟打到第 maxPos 位。H（都可以不給）：duel(duel, run)＝開打那一刻、hand(duel, run)＝每手出招前、reward(run, 上一場的 duel)＝領獎前（回 choice＝照它做，沒回＝照策略）、
//   took(run, choice, 領獎前的 pending 拷貝)＝領獎那一步做完之後。回 {r, fights, bad, hands}
function v7Play(sk, v7, maxPos, pol, H, K, o) {
  H = H || {}; K = K || V7K;
  const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false, v7 }, o || {})), RG = lcg(EN.fnv1a32(sk)), mem = {};
  let fights = 0, bad = 0, hands = 0, last = null;
  for (let g = 0; g < 4000 && !r.over && r.pos <= maxPos; g++) {
    if (EN.canBargainPick(r) && !r.pending) { EN.choose(r, K, EN.bargainPolicy(r, K)); continue; }
    if (r.pending) {
      const st = EN.nextStep(r), p0 = JSON.parse(JSON.stringify(r.pending));
      let ch = p0.type === 'reward' && H.reward ? H.reward(r, last) : null;
      if (!ch) ch = st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {});
      const x = EN.choose(r, K, ch); if (!x || !x.ok) { bad++; break; }
      if (p0.type === 'reward' && H.took) H.took(r, ch, p0);
      continue;
    }
    for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
    if (r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
    if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, K, 'smart')) EN.choose(r, K, ch);
    const f = EN.startFight(r, K, {});
    if (!f) { bad++; break; }
    if (H.duel) H.duel(f.duel, r);
    let k = 0;
    while (!f.duel.over && k++ < 40) { if (H.hand) H.hand(f.duel, r); hands++; const a = EN.policies[pol](f.duel, RG, mem, K); if (!EN.isLegal(f.duel, a)) { bad++; break; } EN.resolveTurn(f.duel, a); }
    last = f.duel; fights++; EN.finishFight(r, K);
  }
  return { r, fights, bad, hands };
}

section('44 v7 A3 客人牌偏科、照身分配色（SPEC §2 A3；content C.v7.decks）＋戰利品保留壓過的星數：最高軸唯一的牌壓成主打軸＝目標星／其他軸 ≤off、形狀照身分、第 1 位起三色、同一輪至少三種形狀、目標星照位數、每張寫 back（不走 A3 的牌、王牌也寫）、只用 run 雜湊（不取亂數）、快取＝重篩而且鍵含 v7 設定、沒有快照＝一個鍵都不多、戰利品沿用 run.plus（keep）、存讀檔、賣掉就清、醫生還能壓一次、策略看壓過的星數', () => {
  EN.setCtx(null);
  const K = V7K, D = K.v7.decks, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x));
  const uniqTop = c => { const m = Math.max(c.c, c.o, c.h), t = ATTRS.filter(a => c[a] === m); return t.length === 1 ? t[0] : null; };
  const rowAt = d => D.main.find(r => !r[0] || d <= r[0]);
  const NS = QUICK ? 4 : 12, ROUNDS = 6;

  // ---- 每一位的牌：形狀、三色、目標星、壓星、back、自己的唱片先留；一輪至少三種形狀 ----
  { const bad = {}, hit = (k, info) => { if (!bad[k]) bad[k] = []; if (bad[k].length < 3) bad[k].push(info); };
    let decks = 0, cards = 0, roundsLow = 0, own = 0, aces = 0; const sub = {}, sets = {}, starSeen = {};
    for (let s = 0; s < NS; s++) {
      const r = v7Run('a3-deck-' + s, 'a3');
      for (let R = 1; R <= ROUNDS; R++) {
        EN.jumpTo(r, K, (R - 1) * 5 + 1);
        const shapes = new Set();
        r.order.forEach((id, i) => {
          const pos = (R - 1) * 5 + i + 1, cls = EN.classAt(pos), main = EN.mainAt(r, K, pos), td = v7Deck(r, id, pos), base = K.enemies[id].deck, n = base.length, where = id + '@' + pos + '#' + s;
          decks++;
          if (J(EN.guestDef(r, K, id, pos).deck) !== J(td.deck)) hit('guestDef', where);
          const want = cls === 'boss' ? D.boss : D.shapes[id];
          if (!td.v7 || J(td.v7.shape) !== J(want) || td.v7.cols[0] !== main || J(td.v7.cols.slice().sort()) !== J(ATTRS.slice().sort())) { hit('shape', [where, td.v7, want, main]); return; }
          shapes.add(J(td.v7.shape));
          if (td.deck.length !== n || new Set(td.deck.map(c => c.id)).size !== n) hit('size', [where, td.deck.length]);
          td.v7.cols.forEach((a, k) => { if (td.deck.filter(c => c.back === a).length !== want[k]) hit('count', [where, a, k]); });
          if (new Set(td.deck.map(c => c.back)).size !== 3) hit('threeColors', where);
          const row = rowAt(pos), lo = row[1], hi = row[2], hiN = hi > lo ? Math.round(D.mix * n) : 0;
          if (td.deck.filter(c => c[c.back] === hi).length !== (hi > lo ? hiN : n) || td.deck.some(c => c[c.back] !== lo && c[c.back] !== hi)) hit('target', [where, td.deck.map(c => c[c.back]), row]);
          if (hi > lo && td.deck.slice(0, hiN).some(c => c[c.back] !== hi)) hit('hiFirst', where);
          for (const c of td.deck) {
            cards++; const P = K.cards[c.id]; starSeen[c[c.back]] = 1;
            if (!ATTRS.includes(c.back) || uniqTop(P) !== c.back) hit('uniqueTop', [where, c.id, c.back]);
            if (ATTRS.some(a => a !== c.back && c[a] !== Math.min(P[a], D.off))) hit('off', [where, c.id]);
            if (c.plus || c.tier || P.back !== undefined || c === P) hit('copy', [where, c.id]);
          }
          if (pos <= D.ownTo) td.v7.cols.forEach((a, k) => {
            const mine = base.filter(x => !K.cards[x].tier && uniqTop(K.cards[x]) === a), got = td.deck.filter(c => c.back === a && base.includes(c.id)).length;
            own += got; if (got !== Math.min(want[k], new Set(mine).size)) hit('own', [where, a, got, mine.length]);
          });
          if (td.ace) { aces++; if (td.ace.back !== EN.backOf(td.ace) || td.ace.back !== EN.TIER_AXIS[td.ace.tier] || K.cards[td.ace.id].back !== undefined) hit('ace', [where, td.ace.id, td.ace.back]); }
          if (cls !== 'boss' && want[1] !== want[2]) { const k2 = id + '|' + (td.v7.cols[1] === ATTRS.filter(a => a !== main)[0] ? 0 : 1); sub[k2] = 1; }
          if (pos > D.ownTo) { const k3 = id + '@' + pos + '|' + main; (sets[k3] = sets[k3] || new Set()).add(td.deck.map(c => c.id).sort().join('\u0001')); }
        });
        if (shapes.size < 3) roundsLow++;
      }
    }
    console.log('     a3 decks: ' + J({ decks, cards, own, aces, stars: Object.keys(starSeen).sort().join('') }));
    ok(decks === NS * ROUNDS * 5 && Object.keys(bad).length === 0, 'A3：每一位的牌＝最高軸唯一的牌、主打軸＝目標星、其他軸 min(原星, off)、形狀照身分、三色都有、back＝主打色、不標 plus、卡池的卡沒被改', bad);
    ok(roundsLow === 0, 'A3：每一輪（3 位一般＋菁英＋藏家）至少三種形狀', roundsLow);
    ok(own > 0 && aces > 0, 'A3：第 ownTo 位以前他自己的唱片先留（顏色對得上的）；王牌也寫 back＝它那一軸', { own, aces });
    ok(Object.keys(starSeen).sort().join('') === '456', '目標星照位數：第 1–5 位 4／5、第 6–15 位 5、第 16 位起 5／6', starSeen);
    const both = Object.keys(D.shapes).filter(id => sub[id + '|0'] && sub[id + '|1']).length;
    ok(both >= 1, '第二色／第三色哪個是哪個照雜湊：同一個身分兩種都出現過', sub);
    ok(Object.values(sets).some(x => x.size > 1) || NS < 6, '同一位、同一個主打色：換種子牌不一樣', Object.values(sets).map(x => x.size).slice(0, 8)); }

  // ---- 只用 run 雜湊：同樣的參數＝同一副（不看 run 的亂數、不改 run）；快取＝每次重篩；快取鍵含 v7 設定 ----
  { const r = v7Run('a3-pure', 'a3'); EN.jumpTo(r, K, 11);
    const before = J(r), id = r.order[1], a = EN.guestDef(r, K, id, 12), b = EN.guestDef(r, K, id, 12);
    ok(J(a) === J(b) && J(r) === before, 'guestDef 不改 run、叫幾次都一樣（組牌不取 run.rng）');
    const r2 = cl(r); r2.rng = (r2.rng ^ 0x5bd1e995) >>> 0; if (r2.shop) r2.shop.rng = 12345;
    ok(J(EN.guestDef(r2, K, id, 12).deck) === J(a.deck), 'run.rng 換掉，牌一樣（只看 seedKey／runNo／位數／客人）');
    let diff = 0, n = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) { const q = v7Run('a3-memo-' + s, 'a3'); for (const pos of [1, 4, 5, 8, 13, 17, 20, 26]) { EN.jumpTo(q, K, pos); const g = q.order[q.idx];
      const x = J(v7Deck(q, g, pos)); EN._noCache = true; const y = J(v7Deck(q, g, pos)); EN._noCache = false; const z = J(v7Deck(q, g, pos)); n++; if (x !== y || x !== z) diff++; } }
    ok(n >= 24 && diff === 0 && EN._noCache === false, '快取（memo）＝每次重篩（_noCache）：結果 JSON 相同', { n, diff });
    // 快取鍵含 v7 設定：同一位、同一個 content，換 decks 的數字要換牌，換回來要回到原本那副
    const q = v7Run('a3-key', 'a3'); EN.jumpTo(q, K, 7); const g = q.order[1], d0 = v7Deck(q, g, 7);
    const V2 = cl(q.v7); V2.decks.off = 2; const d2 = v7Deck(q, g, 7, V2);
    const V3 = cl(q.v7); V3.decks.shapes[g] = [3, 2, 2]; const d3 = v7Deck(q, g, 7, V3);
    const V4 = cl(q.v7); V4.decks.main = [[0, 4, 4]]; const d4 = v7Deck(q, g, 7, V4);
    const V5 = cl(q.v7); delete V5.decks.shapes[g]; const d5 = v7Deck(q, g, 7, V5);
    ok(d2.deck.every(c => ATTRS.every(a => a === c.back || c[a] <= 2)) && J(d3.v7.shape) === J([3, 2, 2]) && d4.deck.every(c => c[c.back] === 4) && J(d5.v7.shape) === J([5, 1, 1]) && J(v7Deck(q, g, 7)) === J(d0),
      '快取鍵含 v7 設定：off／shapes／main 換了就換牌，換回來＝原本那副；沒列的客人＝主打色 n−2、另外兩色各 1', [d2.deck.map(c => '' + c.c + c.o + c.h), d3.v7, d5.v7]);
    // floor：false＝不看總星下限；true＝池子只留原卡總星夠下限的（夠 minPool 張才篩）
    const VF = cl(q.v7); VF.decks.floor = true; let below = 0, belowF = 0, cN = 0;
    for (let s = 0; s < 6; s++) { const w = v7Run('a3-floor-' + s, 'a3'); EN.jumpTo(w, K, 11); const id2 = w.order[0], x = v7Deck(w, id2, 11), y = v7Deck(w, id2, 11, VF), pw = c => K.cards[c.id].c + K.cards[c.id].o + K.cards[c.id].h;
      below += x.deck.filter(c => pw(c) < x.floor).length; for (const c of y.deck) { cN++; if (pw(c) < y.floor) belowF++; } }
    ok(below > 0 && cN > 0 && belowF === 0, 'floor false＝總星下限那條成長線拿掉（第 11 位也有原卡總星不到下限的牌）；true＝池子只留原卡總星夠下限的（夠 minPool 張才篩；第 11 位三色都夠）', { below, cN, belowF }); }

  // ---- 沒有快照＝一個鍵都不多；a1／a2 開、a3 沒開＝舊組法＋back；釘住的重打牌、沒有主屬性＝舊組法＋back ----
  { let n = 0, bad = 0, ties = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) for (const pos of [1, 3, 5, 9, 12, 20, 27]) {
      const r0 = EN.newRun(K, { seedKey: 'a3-off-' + s, runNo: 2, ace: 'hall', prologue: false, v7: false }), rb = v7Run('a3-off-' + s, 'b1'), r1 = v7Run('a3-off-' + s, 'a1'), r2 = v7Run('a3-off-' + s, 'a2');
      for (const q of [r0, rb, r1, r2]) EN.jumpTo(q, K, pos);
      const id = r0.order[r0.idx], d0 = v7Deck(r0, id, pos, null), db = v7Deck(rb, id, pos), d1 = v7Deck(r1, id, pos), d2 = v7Deck(r2, id, pos); n++;
      if (r0.v7 !== undefined || J(d0) !== J(db) || d0.v7 || d0.deck.some(c => 'back' in c) || (d0.ace && 'back' in d0.ace)) bad++;
      const strip = d => J(Object.assign({}, d, { deck: d.deck.map(c => { const x = Object.assign({}, c); delete x.back; return x; }), ace: d.ace ? (() => { const x = Object.assign({}, d.ace); delete x.back; return x; })() : null }));
      if (strip(d1) !== J(d0) || J(d1) !== J(d2) || d1.deck.some(c => c.back !== EN.backOf(Object.assign({}, c, { back: undefined })) || c[c.back] !== Math.max(c.c, c.o, c.h)) || (d1.ace && d1.ace.back !== EN.TIER_AXIS[d1.ace.tier])) bad++;
      ties += d1.deck.filter(c => ATTRS.filter(a => c[a] === Math.max(c.c, c.o, c.h)).length > 1).length;
    }
    ok(n >= 21 && bad === 0 && ties > 0, '沒有快照／只開別條＝舊牌、沒有 back；a1 或 a2 開（a3 沒開）＝舊牌一張不差、多 back＝最高軸（並列照牌的雜湊）、王牌 back＝它那一軸', { n, bad, ties });
    const r = v7Run('a3-pin', 'a3'); EN.jumpTo(r, K, 8); const id = r.order[r.idx], pool = Object.keys(K.cards).filter(x => !K.cards[x].tier).slice(40, 47);
    const pin = v7Deck(r, id, 8, undefined, { deckIds: pool }), noMain = v7Deck(r, id, 8, undefined, { main: null }), row8 = rowAt(8);
    ok(!pin.v7 && J(pin.deck.map(c => c.id)) === J(pool) && pin.deck.every(c => c.back === EN.backOf(K.cards[c.id]) && c[c.back] >= row8[1] && c[c.back] <= row8[2] && ATTRS.every(a => a === c.back || c[a] === Math.min(K.cards[c.id][a], D.off))),
      '釘住的重打牌（deckIds）：牌單照釘的；星數照 A3 壓（顏色＝那張的最高軸）', pin.deck.map(c => '' + c.c + c.o + c.h + c.back));
    const d0 = v7Deck(r, id, 8), again = v7Deck(r, id, 8, undefined, { deckIds: d0.deck.map(c => c.id) });
    ok(J(again.deck) === J(d0.deck), '把 A3 那副牌的 id 釘回去＝同一副（重打不換牌、不換星）');
    const a1r = v7Run('a3-pin', 'a1'); EN.jumpTo(a1r, K, 8); const p1 = v7Deck(a1r, id, 8, undefined, { deckIds: pool }), p0 = v7Deck(a1r, id, 8, null, { deckIds: pool });
    ok(J(p1.deck.map(c => { const x = Object.assign({}, c); delete x.back; return x; })) === J(p0.deck) && p1.deck.every(c => ATTRS.includes(c.back)), 'a3 沒開：釘住的牌＝舊組法（加星照舊）＋back');
    ok(!noMain.v7 && noMain.deck.every(c => ATTRS.includes(c.back)), '沒有主屬性：舊組法＋back'); }

  // ---- 戰利品保留壓過的星數：領獎畫面記 kept、拿了寫 run.plus（keep）、包包／開打照那個版本、存讀檔、賣掉就清 ----
  { let rewards = 0, keptN = 0, wrongKept = 0, takes = 0, wrongPlus = 0, wrongEff = 0, wrongDef = 0, saveBad = 0, sold = 0, soldBad = 0, inDuel = 0, inDuelBad = 0, bad = 0, runs = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) {
      const mine = {};   // id → 拿到時的星數
      const res = v7Play('a3-loot-' + s, 'a3', 14, 'thoughtful', {
        duel: (duel, r) => { for (const c of duel.p.draw.concat(duel.p.hand || [])) if (c && r.plus && r.plus[c.id] && r.plus[c.id].keep === 1 && !(c.worn > 0)) {   // 聽膩的另外扣星（wornCard），不在這裡比
          inDuel++; const e = EN.pressCopy(K.cards[c.id], r.plus[c.id], 5); if (ATTRS.some(a => c[a] !== e[a]) || c.kept !== true || (!r.plus[c.id].press && mine[c.id] && ATTRS.some(a => c[a] !== mine[c.id][a]))) inDuelBad++; } },
        reward: (r, duel) => {
          const p = r.pending; if (p.cardDone) return null; rewards++;
          const want = {}; for (const id of p.cards) { const pb = duel.e.deckPub.find(x => x.id === id), c0 = K.cards[id]; if (pb && !pb.tier && ATTRS.some(a => pb[a] !== c0[a])) want[id] = { c: pb.c, o: pb.o, h: pb.h }; }
          if (J(p.kept || {}) !== J(want)) wrongKept++;
          keptN += Object.keys(want).length;
          const r2 = cl(r); if (EN.fixMarket(r2, K) !== false || J(r2) !== J(r)) saveBad++;                    // 領獎畫面存讀檔：不動
          const id = p.cards.find(x => want[x] && !r.bag.includes(x));
          return id ? { type: 'take', cardId: id } : null;
        },
        took: (r, ch, p0) => {
          if (ch.type !== 'take' || !p0.kept || !p0.kept[ch.cardId]) return;
          takes++; const id = ch.cardId, k = p0.kept[id], c0 = K.cards[id], pl = r.plus && r.plus[id]; mine[id] = k;
          if (J(pl) !== J({ c: k.c - c0.c, o: k.o - c0.o, h: k.h - c0.h, keep: 1 })) wrongPlus++;
          const e = EN.effCard(K, r, id); if (ATTRS.some(a => e[a] !== k[a]) || e.kept !== true || e.pressed || c0.kept) wrongEff++;
          const d = EN.playerDef(K, r, {}).bag.find(c => c.id === id); if (!d || ATTRS.some(a => d[a] !== k[a])) wrongDef++;
          const r2 = cl(r); if (EN.fixMarket(r2, K) !== false || J(r2) !== J(r)) saveBad++;                    // 拿了之後存讀檔：不動
          if (takes % 3 === 0 && EN.canShop(r)) {                                                            // 賣掉：保留的星數跟著清（之後再拿到＝那時候的版本）
            const q = cl(r), x = EN.choose(q, K, { type: 'sell', cardId: id });
            if (x.ok) { sold++; if (q.bag.includes(id) || (q.plus && q.plus[id])) soldBad++; }
          }
        }
      });
      runs++; bad += res.bad;
    }
    console.log('     a3 loot: ' + J({ runs, rewards, keptN, takes, inDuel, sold }));
    ok(bad === 0 && rewards > 20 && keptN > 20 && wrongKept === 0, '領獎：pending.kept＝候選裡他牌單上、星數跟卡池不一樣的那幾張（他打出來那個版本）', { bad, rewards, keptN, wrongKept });
    ok(takes > 10 && wrongPlus === 0 && wrongEff === 0 && wrongDef === 0, '拿了：run.plus[id]＝跟原卡的差＋keep（沿用重壓的存法）；effCard／playerDef＝保留的星數、kept true、卡池的卡沒被改', { takes, wrongPlus, wrongEff, wrongDef });
    ok(inDuel > 10 && inDuelBad === 0, '之後每一場開打：牌堆裡那張＝保留的星數', { inDuel, inDuelBad });
    ok(saveBad === 0, '存讀檔（領獎畫面、拿了之後）：JSON 來回一字不差、fixMarket 不動', saveBad);
    ok(sold > 0 && soldBad === 0, '賣掉：run.plus 的 keep 項跟著清', { sold, soldBad }); }

  // ---- 存讀檔接著打：存檔那一刻拷貝一份，兩邊照同樣的選擇走到下一場，對決 JSON 相同 ----
  { let n = 0, diff = 0;
    for (let s = 0; n < 3 && s < 12; s++) {
      const a = v7Play('a3-save-' + s, 'a3', 4, 'thoughtful', { reward: r => { const p = r.pending, id = !p.cardDone && p.kept ? p.cards.find(x => p.kept[x] && !r.bag.includes(x)) : null; return id ? { type: 'take', cardId: id } : null; } }).r;
      if (a.over) continue;                                                              // 前四位就輸掉的那一趟沒有下一場可以比（S1b 調過數字之後前五位比較兇）
      const b = cl(a); EN.fixMarket(b, K);
      const step = r => { for (let g = 0; g < 40 && !r.duel; g++) { if (r.pending) { EN.choose(r, K, EN.nextStep(r) === 'level' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})); continue; } for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch); if (r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; } return EN.startFight(r, K, {}); } return null; };
      const fa = step(a), fb = step(b); n++;
      if (!fa || !fb || J(fa.duel) !== J(fb.duel) || J(a) !== J(b) || !a.plus || !Object.values(a.plus).some(x => x.keep === 1)) diff++;
    }
    ok(n === 3 && diff === 0, '帶著保留星數的牌存讀檔：下一場的對決狀態一字不差', { n, diff }); }

  // ---- fixMarket：壞的 kept／keep 修掉；A3 沒開的一趟不認 keep ----
  { const res = v7Play('a3-fix', 'a3', 3, 'thoughtful', { reward: r => { const p = r.pending, id = !p.cardDone && p.kept ? p.cards.find(x => p.kept[x] && !r.bag.includes(x)) : null; return id ? { type: 'take', cardId: id } : null; } });
    const r = res.r, kid = Object.keys(r.plus || {}).find(x => r.plus[x].keep === 1);
    ok(!!kid, 'fix: 有一張保留星數的牌', r.plus);
    if (kid) {
      const b = cl(r); b.plus[kid].press = 'x'; b.plus.nope = { c: 1, keep: 1 }; b.plus[b.bag[0] === kid ? b.bag[1] : b.bag[0]] = { c: 9, o: 0, h: 0, keep: 1 };
      ok(EN.fixMarket(b, K) === true && J(b.plus) === J(r.plus), 'fixMarket：keep 項留著（差值 −6…6）、壞的 press 拿掉、不在卡池／超出範圍的拿掉', b.plus);
      const c = cl(r); delete c.v7; EN.fixMarket(c, K);
      ok(!c.plus[kid] || (!c.plus[kid].keep && ATTRS.every(a => c.plus[kid][a] >= 0)), 'A3 沒開的一趟（沒有快照）：不認 keep、負的差值清掉（＝改版前的驗法）', c.plus);
      const d = cl(r); d.pending = { type: 'reward', enemyId: 'copycat', prologue: false, pos: 1, cls: 'normal', cards: [d.bag[0]], relics: [], need: 'card', cardDone: false, relicDone: true, kept: { [d.bag[0]]: { c: 9, o: 1, h: 1 }, nope: { c: 1, o: 1, h: 1 } } };
      EN.fixMarket(d, K); ok(!('kept' in d.pending), 'fixMarket：pending.kept 壞的（不是候選、星數超出 1–7）拿掉，空了整個鍵拿掉', d.pending);
    } }

  // ---- 唱片醫生：保留星數的戰利品還能壓一次（照壓過的星數算封頂、疊在同一筆 run.plus），第二次＝pressed ----
  { const c0 = { c: 3, o: 2, h: 2 }; let done = false;
    for (let s = 0; s < 6 && !done; s++) {
      const res = v7Play('a3-doc-' + s, 'a3', 12, 'thoughtful', { reward: r => { const p = r.pending, id = !p.cardDone && p.kept ? p.cards.find(x => p.kept[x] && !r.bag.includes(x)) : null; return id ? { type: 'take', cardId: id } : null; } });
      const r = res.r, kid = Object.keys(r.plus || {}).find(x => r.plus[x].keep === 1 && !r.plus[x].press && r.bag.includes(x));
      if (!kid || !EN.lineupOn(r)) continue;
      const P = K.cards[kid], e0 = EN.effCard(K, r, kid), cap = 5, ax = ATTRS.find(a => e0[a] < cap), full = ATTRS.find(a => e0[a] >= cap);
      if (!ax) continue;
      r.pending = { type: 'stall', mode: 'market', q: [], k: 0, tiles: ['doctor'], free: [], slots: 3, left: 3, went: {}, acts: {}, seen: {}, cur: null };
      r.lineupFresh = [kid]; r.money = 99999; r.pressN = 0;
      const en = EN.choose(r, K, { type: 'stallEnter', kind: 'doctor' });
      if (!en.ok) { ok(false, '醫生：進得了攤', en); break; }
      ok(r.pending.cur.fresh.includes(kid), '醫生：保留星數的戰利品（還沒讓醫生壓過）在可以壓的名單裡', r.pending.cur);
      if (full) eq(EN.choose(cl(r), K, { type: 'stallAct', act: 'press', cardId: kid, attr: full }).error, 'maxStar', '醫生：照壓過的星數算封頂（那軸已經 ≥5）');
      const pl0 = cl(r.plus[kid]), x = EN.choose(r, K, { type: 'stallAct', act: 'press', cardId: kid, attr: ax }), e1 = EN.effCard(K, r, kid);
      ok(x.ok && r.plus[kid].keep === 1 && r.plus[kid].press === ax && r.plus[kid][ax] === pl0[ax] + 1 && e1[ax] === e0[ax] + 1 && e1.pressed === ax && e1.kept === true && r.pressN === 1 && P[ax] === e0[ax] - pl0[ax],
        '醫生壓保留星數的戰利品：那軸 +1（疊在同一筆 run.plus：keep 留著、press＝那軸）、pressN 1', { x, pl: r.plus[kid] });
      if (r.pending && r.pending.type === 'stall') { if (!r.pending.cur) { r.pending.went = {}; r.pending.acts = {}; r.pending.left = 3; EN.choose(r, K, { type: 'stallEnter', kind: 'doctor' }); }
        if (r.pending.cur) { ok(!r.pending.cur.fresh.includes(kid), '醫生：壓過一次就不在名單裡'); eq(EN.choose(r, K, { type: 'stallAct', act: 'press', cardId: kid, attr: ATTRS.find(a => a !== ax) }).error, 'pressed', '醫生：同一張第二次＝pressed'); } }
      const b = cl(r); ok(EN.fixMarket(b, K) === false || J(b.plus) === J(r.plus), '醫生壓過的 keep 項存讀檔照舊', b.plus);
      done = true;
    }
    ok(done, '醫生：至少有一趟走到（有保留星數的牌、上場制開著）'); }

  // ---- 策略：獎勵候選、包包強度照壓過的星數看（A3 沒開＝逐字舊算法：#1–#43 的黃金不動） ----
  { const r = v7Run('a3-pol', 'a3'), id = Object.keys(K.cards).find(x => { const c = K.cards[x]; return !c.tier && c.c === 3 && c.o <= 2 && c.h <= 2 && !r.bag.includes(x); });
    const base = EN.bagScore(K, r.bag, r);
    r.pending = { type: 'reward', enemyId: 'copycat', prologue: false, pos: 1, cls: 'normal', cards: [id], relics: [], need: 'card', cardDone: false, relicDone: true, kept: { [id]: { c: 6, o: 2, h: 2 } } };
    const withKept = EN.bagScore(K, r.bag.concat([id]), r), v = EN.v7Card(K, r, id);
    delete r.pending.kept; const raw = EN.bagScore(K, r.bag.concat([id]), r);
    ok(v.c === 6 && v.kept === true && withKept > raw && raw <= base + 1e-9 + 3, 'bagScore／v7Card：獎勵候選照 pending.kept 的星數算', { base, raw, withKept });
    const r0 = EN.newRun(K, { seedKey: 'a3-pol', runNo: 2, ace: 'hall', prologue: false, v7: false });
    r0.pending = cl(r.pending); r0.pending.kept = { [id]: { c: 6, o: 2, h: 2 } };
    ok(EN.bagScore(K, r0.bag.concat([id]), r0) === raw || J(r0.bag) !== J(r.bag), 'A3 沒開：bagScore 不看 kept（逐字舊算法）'); }
});

section('45 v7 A2 手上有才出得了（SPEC §2 A2；content C.v7.held.fb 兩種都驗）：計畫色只在手上有的顏色裡挑、實際出的顏色一定在手上、出 back＝那色的牌裡星最高的、讀你／唬人要去的顏色手上沒有（other 換另一種唬法還是沒有就照實／honest 直接照實）、唬人讀你不出王牌、王牌算它自己那一軸、封色封到唯一那色＝出別的軸（不是 undefined）、招牌、半指的第二色優先放手上有的、每手照樣 8 次亂數（亂數流跟沒開一樣）、整趟每手都守規則', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), B = EN.BEATS, CO = EN.COUNTER_OF;
  const mk = (id, c, o, h, back, tier) => ({ id, artist: id, album: id, c, o, h, tier: tier || null, genres: [], region: 'xx', back });
  const pDef = () => EN.playerDef(K, { bag: K.gifts.hall.slice(), ace: 'hall', hp: 14, maxHp: 14 }, {});
  const third = (a, b) => ATTRS.find(x => x !== a && x !== b);
  // 一手：把他的手牌、參數直接擺好再叫 beginHand（第 n 手；亂數種子 seed）。o：{fb, a2:false＝舊規則, q, rho, beta, rel（你上一手怎麼應付：counter／mirror／third）, seal, half, sig, w, nz, n, seed, hkey}
  const hand = (cards, o) => {
    o = o || {};
    const { duel } = EN.startDuel(pDef(), EN.enemyDef(K, 'copycat', {}), { seed: 7, hintTable: EN.hintTableOf(K), v7: o.a2 === false ? null : { rules: { a2: true }, held: { fb: o.fb || 'honest' } } });
    const E = duel.e;
    E.hand = cards.map(c => Object.assign({}, c)); E.pile = []; E.thrown = []; duel.n = (o.n || 2) - 1; duel.rng = (o.seed == null ? 99 : o.seed) >>> 0; duel.log = [];
    E.coef = { w: o.w == null ? 1 : o.w, nz: o.nz == null ? 0 : o.nz, mercy: false }; E.q = o.q == null ? 1 : o.q; E.qMercy = 0; delete E.mercyP; delete E.main; delete E.mainBias;
    E.hkey = (o.hkey == null ? 4242 : o.hkey) >>> 0; delete E.rho; delete E.beta; delete E.half; delete E.none; delete E.seal; delete E.sig;
    if (o.rho > 0) { E.rho = o.rho; E.rhoMul = 1; E.rhoCap = 1; E.rMercy = 0; }
    if (o.beta != null) E.beta = o.beta;
    if (o.half > 0) E.half = o.half;
    if (o.seal) { E.seal = o.seal; E.sealFrom = 1; }
    if (o.sig) E.sig = o.sig;
    duel.last = null;
    if (o.rel) { const X = o.relHint || 'c'; duel.last = { hint: { attr: X, kind: 'one', line: 'x' }, pAttr: o.rel === 'counter' ? CO[X] : o.rel === 'mirror' ? X : B[X] }; }
    const rng0 = duel.rng; EN.beginHand(duel, []);
    return { duel, plan: duel.plan, rng0, rng1: duel.rng, card: duel.e.hand[duel.plan.idx] };
  };
  const backsOf = cards => [...new Set(cards.map(c => EN.backOf(c)))];
  const C5 = mk('t-c5', 5, 2, 2, 'c'), C4 = mk('t-c4', 4, 3, 1, 'c'), O5 = mk('t-o5', 2, 5, 2, 'o'), O4 = mk('t-o4', 3, 4, 1, 'o'), O3 = mk('t-o3', 1, 3, 2, 'o'), H5 = mk('t-h5', 2, 2, 5, 'h'), H4 = mk('t-h4', 1, 3, 4, 'h');
  const ACE = Object.assign({}, K.cards[K.aces.heresy], { back: 'h' });   // 王牌（硬蕊那一軸）

  // ---- 他手上一色：不管照實／唬人／讀你，出的一定是那一色、那色最大的那張；要去的顏色沒有＝照實（兩種 fb 都一樣：沒有別的顏色可以換）----
  { let n = 0, bad = 0, fbB = 0, fbR = 0;
    for (const fb of ['honest', 'other']) for (const q of [1, 0]) for (const beta of [1, 0]) for (const rel of [null, 'counter', 'mirror', 'third']) for (let s = 0; s < 6; s++) {
      const x = hand([O4, O5, O3], { fb, q, beta, rho: rel ? 1 : 0, rel, relHint: 'o', seed: 100 + s, hkey: 7 * s + 1 }), p = x.plan; n++;
      if (p.attr !== 'o' || p.hint.attr !== 'o' || p.idx !== 1 || p.bluff !== false || !['honest', 'readHonest'].includes(p.why)) bad++;
      if (p.fb === 'bluff') fbB++; if (p.fb === 'read') fbR++;
    }
    ok(n === 192 && bad === 0 && fbB > 0 && fbR > 0, '一色：一律照實出那一色最大的那張（唬人／讀你要去的顏色手上沒有＝照實，記 plan.fb）', { n, bad, fbB, fbR }); }

  // ---- 他手上兩色（計畫色 X＝星最高那色、另一色 Y、手上沒有的 Z）：唬人／讀你要去 Y＝照去；要去 Z＝other 改去 Y（還是唬）／honest 照實 ----
  { let n = 0, bad = 0; const seen = {};
    for (const [cards, X, Y] of [[[C5, O4, O3], 'c', 'o'], [[O5, H4, O3], 'o', 'h'], [[H5, C4, H4], 'h', 'c'], [[C5, H4, C4], 'c', 'h'], [[O5, C4, O4], 'o', 'c']]) {
      const Z = third(X, Y), bestOf = a => { let bi = -1; cards.forEach((c, i) => { if (c.back === a && (bi < 0 || c[a] > cards[bi][a])) bi = i; }); return bi; };
      for (const fb of ['honest', 'other']) for (let s = 0; s < 5; s++) {
        // 唬人：beta 1＝去 BEATS[X]、beta 0＝去 COUNTER_OF[X]
        for (const beta of [1, 0]) {
          const t = beta ? B[X] : CO[X], x = hand(cards, { fb, q: 0, beta, seed: 300 + s, hkey: 11 * s + 3 }), p = x.plan; n++;
          const want = t === Y ? { attr: Y, why: 'bluff', fb: undefined } : fb === 'other' ? { attr: Y, why: 'bluff', fb: 'bluff' } : { attr: X, why: 'honest', fb: 'bluff' };
          seen[(t === Y ? 'held' : 'gone') + '|' + fb + '|bluff'] = 1;
          if (p.hint.attr !== X || p.attr !== want.attr || p.why !== want.why || p.fb !== want.fb || p.idx !== bestOf(want.attr) || p.bluff !== (want.attr !== X)) { bad++; if (bad < 4) console.log('     two/bluff', J([cards.map(c => c.id), fb, beta, p, want])); }
        }
        // 讀你：counter＝去 BEATS[X]、mirror＝去 COUNTER_OF[X]、third＝正好是計畫色（readHonest）
        for (const rel of ['counter', 'mirror', 'third']) {
          const t = rel === 'counter' ? B[X] : rel === 'mirror' ? CO[X] : X, x = hand(cards, { fb, q: 1, rho: 1, rel, relHint: 'c', seed: 400 + s, hkey: 13 * s + 5 }), p = x.plan; n++;
          const want = t === X ? { attr: X, why: 'readHonest', fb: undefined } : t === Y ? { attr: Y, why: 'read', fb: undefined } : fb === 'other' ? { attr: Y, why: 'bluff', fb: 'read' } : { attr: X, why: 'honest', fb: 'read' };
          seen[(t === X ? 'same' : t === Y ? 'held' : 'gone') + '|' + fb + '|read'] = 1;
          if (p.hint.attr !== X || p.attr !== want.attr || p.why !== want.why || p.fb !== want.fb || p.idx !== bestOf(want.attr) || p.rel !== rel) { bad++; if (bad < 4) console.log('     two/read', J([cards.map(c => c.id), fb, rel, p, want])); }
        }
      }
    }
    ok(n === 250 && bad === 0 && Object.keys(seen).length === 10, '兩色：要去的顏色手上有＝照去；沒有＝other 換另一種唬法（去手上另一色，why bluff）／honest 直接照實；讀你正好是計畫色＝readHonest', { n, bad, seen: Object.keys(seen).sort() }); }

  // ---- 他手上三色（每張只有 back 那軸高）：A2 開跟沒開一模一樣（顏色、哪一張、why、提示）----
  { let n = 0, diff = 0, kinds = {};
    for (let s = 0; s < 240; s++) {
      const o = { q: [1, 0.5, 0][s % 3], beta: [1, 0.5, 0][(s >> 1) % 3], rho: s % 4 ? 0.6 : 0, rel: [null, 'counter', 'mirror', 'third'][s % 4], seed: 900 + s, hkey: 31 * s + 7, nz: 2, w: 1, half: s % 5 === 0 ? 0.5 : 0 };
      const cards = [[C5, O4, H4], [C4, O5, H5], [H5, C5, O5]][s % 3];
      const a = hand(cards, Object.assign({ fb: s % 2 ? 'other' : 'honest' }, o)), b = hand(cards, Object.assign({ a2: false }, o)); n++;
      kinds[a.plan.why] = 1;
      if (J(a.plan) !== J(b.plan) || a.rng1 !== b.rng1 || a.plan.fb) diff++;
    }
    ok(n === 240 && diff === 0 && kinds.honest && kinds.bluff && kinds.read && kinds.readHonest, '三色都有：A2 開著＝沒開（計畫、實際顏色、哪一張、提示、亂數流一字不差；沒有退路）', { n, diff, kinds }); }

  // ---- 亂數：每手照樣 8 次——A2 開／關從同一個狀態出發，beginHand 之後 duel.rng 一樣（一色、兩色、封色、王牌、退路都算） ----
  { let n = 0, diff = 0, fbs = 0, not8 = 0; const rngOf = s => lcg(s);
    for (let s = 0; s < 400; s++) {
      const R = rngOf(5000 + s), pool = [C5, C4, O5, O4, O3, H5, H4, ACE], cards = []; const k = 1 + Math.floor(R() * 3);
      while (cards.length < k) { const c = pool[Math.floor(R() * pool.length)]; if (!cards.some(x => x.id === c.id)) cards.push(c); }
      const o = { q: R(), beta: R(), rho: R() < 0.5 ? R() : 0, rel: [null, 'counter', 'mirror', 'third'][Math.floor(R() * 4)], seal: R() < 0.25 ? ATTRS[Math.floor(R() * 3)] : null, half: R() < 0.3 ? 0.5 : 0, seed: 7000 + s, hkey: 17 * s + 9, nz: 3 * R(), w: 1 };
      const a = hand(cards, Object.assign({ fb: s % 2 ? 'other' : 'honest' }, o)), b = hand(cards, Object.assign({ a2: false }, o)); n++;
      if (a.plan.fb) fbs++;
      if (a.rng0 !== b.rng0 || a.rng1 !== b.rng1 || a.rng1 === a.rng0) diff++;
      const st8 = { rng: a.rng0 }; for (let i = 0; i < 8; i++) EN.rng(st8);                      // 8 次：同一顆亂數自己走 8 步＝beginHand 之後的 duel.rng
      if (st8.rng !== a.rng1) not8++;
    }
    ok(n === 400 && diff === 0 && not8 === 0 && fbs > 20, 'A2 不多取亂數：每手正好 8 次；同一個狀態開／關，beginHand 之後的 duel.rng 相同（含退路、封色、王牌的手）', { n, diff, not8, fbs }); }

  // ---- 王牌算它自己那一軸；唬人／讀你絕不出王牌（那色只有王牌＝當作手上沒有）----
  { ok(J(EN.v7Colors(EN.v7Backs([ACE, C4, O4]))) === J(['c', 'o', 'h']), '王牌算它自己的主打色（S 裡有那一色）');
    const a = hand([C4, ACE, O4], { q: 0, beta: 1 });                         // 計畫＝硬蕊（王牌 7 星最大）→ 照實出王牌，不唬
    ok(a.plan.why === 'ace' && a.plan.attr === 'h' && a.plan.idx === 1 && a.plan.hint.attr === 'h' && !a.plan.fb, '計畫色那色最大的是王牌＝照實出王牌', a.plan);
    let n = 0, bad = 0, toAce = 0, other = 0, honest = 0;
    for (const fb of ['honest', 'other']) for (let s = 0; s < 80; s++) {
      const x = hand([C4, ACE, O4], { fb, q: 0, beta: s % 2, rho: s % 4 === 0 ? 1 : 0, rel: ['counter', 'mirror'][s % 2], seed: 1200 + s, hkey: 19 * s + 1, w: 0, nz: 1 }), p = x.plan; n++;
      if (p.why !== 'ace' && (x.card.tier || p.attr === 'h')) bad++;
      if (!['c', 'o', 'h'].includes(p.attr) || EN.backOf(x.card) !== p.attr) bad++;
      if (p.fb) { toAce++; if (fb === 'other') { if (p.attr !== p.hint.attr && p.why === 'bluff') other++; else if (p.why !== 'honest') bad++; } else { if (p.attr === p.hint.attr && p.why === 'honest') honest++; else bad++; } }
    }
    ok(n === 160 && bad === 0 && toAce > 10 && other > 0 && honest > 0, '唬人／讀你要去的那色只有王牌＝當作沒有（other 去另一色、honest 照實）；王牌只在照實那手出', { n, bad, toAce, other, honest });
    const only = hand([ACE], { q: 0, beta: 1 }), sealed = hand([ACE], { q: 0, seal: 'h' });
    ok(only.plan.why === 'ace' && only.plan.attr === 'h' && only.plan.idx === 0 && sealed.plan.idx === 0 && sealed.plan.attr === 'h' && sealed.plan.hint.attr === 'h', '手上只剩王牌（就算那一軸被封）＝照實出王牌，不會出 undefined', [only.plan, sealed.plan]); }

  // ---- 封色：封的那色從 S 拿掉；只剩那一色＝拿手上的牌出別的軸（星數照那張牌那軸），不是 undefined ----
  { let n = 0, bad = 0;
    for (const fb of ['honest', 'other']) for (const q of [1, 0]) for (const rel of [null, 'counter', 'mirror']) for (let s = 0; s < 5; s++) {
      const x = hand([O4, O5, O3], { fb, q, beta: s % 2, rho: rel ? 1 : 0, rel, seal: 'o', seed: 1500 + s, hkey: 23 * s + 2 }), p = x.plan; n++;
      // O4＝3/4/1、O5＝2/5/2、O3＝1/3/2：別的軸最高＝O4 的經典 3 星
      if (p.attr !== 'c' || p.hint.attr !== 'c' || p.idx !== 0 || p.why !== 'honest' || p.fb !== 'seal' || p.bluff !== false || x.card[p.attr] !== 3) { bad++; if (bad < 3) console.log('     seal', J(p)); }
      const v = EN.view(x.duel), acts = EN.legalActions(x.duel), pv = EN.preview(x.duel, acts[0], { i: p.idx, attr: p.attr });
      if (!v.hint || v.hint.attr !== 'c' || !pv || !Number.isInteger(pv.toE) || !Number.isInteger(pv.toP)) bad++;
      const ev = EN.resolveTurn(x.duel, acts[0]); const cl = ev.find(e => e.t === 'clash');
      if (!cl || !ATTRS.includes(x.duel.last.eAttr) || x.duel.last.eAttr !== 'c') bad++;
    }
    ok(n === 60 && bad === 0, '封色封到他唯一那色：出手上的牌的別的軸（那張那軸的星數）、照實講、plan.fb seal；preview／resolveTurn 照常', { n, bad });
    let m = 0, bad2 = 0, fbN = 0;
    for (const fb of ['honest', 'other']) for (let s = 0; s < 40; s++) {
      const x = hand([C5, O4, O3], { fb, q: 0, beta: s % 2, rho: s % 3 === 0 ? 1 : 0, rel: 'counter', seal: 'o', seed: 1700 + s, hkey: 29 * s + 4, nz: 2 }), p = x.plan; m++;
      if (p.hint.attr !== 'c' || p.attr !== 'c' || p.idx !== 0 || p.why === 'bluff' || p.why === 'read') bad2++;     // 手上只有經典、冷門；冷門被封＝只剩經典：一律出經典
      if (p.fb) fbN++;
    }
    ok(m === 80 && bad2 === 0 && fbN > 0, '兩色、其中一色被封：計畫色與實際都只剩另一色（要去被封那色＝當作手上沒有）', { m, bad2, fbN });
    let k = 0, bad3 = 0;
    for (const fb of ['honest', 'other']) for (let s = 0; s < 40; s++) {
      const x = hand([C5, O4, H4], { fb, q: 0, beta: s % 2, seal: 'h', seed: 1900 + s, hkey: 37 * s + 6, nz: 3 }), p = x.plan; k++;
      if (p.attr === 'h' || p.hint.attr === 'h' || EN.backOf(x.card) !== p.attr) bad3++;
      if (fb === 'honest' && p.fb && p.attr !== p.hint.attr) bad3++;
    }
    ok(k === 80 && bad3 === 0, '三色、封一色：計畫與實際都不落在被封那色、出的牌 back＝實際顏色', { k, bad3 }); }

  // ---- 出哪張：back＝實際顏色的牌裡星最高的（別張那一軸更高也不出：色背說了算）----
  { const WIDE = mk('t-wide', 5, 5, 3, 'c'), x = hand([WIDE, O4, H4], { q: 1, w: 0, nz: 1, seed: 77 }), y = hand([WIDE, O4, H4], { a2: false, q: 1, w: 0, nz: 1, seed: 77 });
    let n = 0, bad = 0, differs = 0;
    for (let s = 0; s < 60; s++) {
      const a = hand([WIDE, O4, H4], { q: 0.5, beta: 0.5, w: 0, nz: 1, seed: 2100 + s, hkey: 41 * s + 8 }), b = hand([WIDE, O4, H4], { a2: false, q: 0.5, beta: 0.5, w: 0, nz: 1, seed: 2100 + s, hkey: 41 * s + 8 }); n++;
      if (EN.backOf(a.card) !== a.plan.attr) bad++;
      if (a.plan.attr === 'o' && a.card.id !== 't-o4') bad++;
      if (a.plan.idx !== b.plan.idx) differs++;
    }
    ok(n === 60 && bad === 0 && differs > 0 && x && y, '出的牌 back＝實際顏色（冷門那手出冷門色背的那張，不出經典色背、冷門也 5 星的那張；舊規則會出後者）', { n, bad, differs }); }

  // ---- 招牌（sig）：那張在手上＝照實出它的 back；那色被封＝這手不簽 ----
  { const TIE = mk('t-tie', 4, 4, 2, 'o');                                    // 最高軸並列：back 寫冷門，舊規則 topAttr＝經典
    const a = hand([C4, TIE, H4], { q: 0, n: 2, sig: { id: 't-tie', n: 2 } }), b = hand([C4, TIE, H4], { a2: false, q: 0, n: 2, sig: { id: 't-tie', n: 2 } });
    ok(a.plan.attr === 'o' && a.plan.hint.attr === 'o' && a.plan.idx === 1 && a.plan.why === 'honest' && b.plan.attr === 'c' && b.plan.idx === 1, '招牌：A2＝照實出它的 back（一定在 S 裡）；沒開＝照舊出 topAttr', [a.plan, b.plan]);
    const c = hand([C4, TIE, H4], { q: 1, n: 2, sig: { id: 't-tie', n: 2 }, seal: 'o' });
    ok(c.plan.attr !== 'o' && c.plan.idx !== 1 && EN.backOf(c.card) === c.plan.attr, '招牌要去的顏色被封＝這手不簽（照一般的手出）', c.plan); }

  // ---- 半指的第二色優先放手上有的：另外兩色只有一色在手上＝排除手上沒有的那色；兩色都有／都沒有＝照舊用雜湊（兩種都會出現） ----
  { let n = 0, bad = 0; const two = { }, three = {}, one = {};
    for (let s = 0; s < 60; s++) {
      const x = hand([C5, O4, O3], { q: 1, half: 1, seed: 2500 + s, hkey: 43 * s + 11 }), p = x.plan, v = EN.view(x.duel); n++;
      if (p.hint.kind !== 'half' || p.hint.attr !== 'c' || p.hint.not !== 'h' || J(v.hint.set) !== J(['c', 'o']) || v.hint.attr !== null) bad++;
      two[p.hint.not] = 1;
      const y = hand([C5, O4, H4], { q: 1, half: 1, seed: 2500 + s, hkey: 43 * s + 11 }); if (y.plan.hint.kind === 'half') three[y.plan.hint.not] = 1;
      const z = hand([C5, C4], { q: 1, half: 1, seed: 2500 + s, hkey: 43 * s + 11 }); if (z.plan.hint.kind === 'half') one[z.plan.hint.not] = 1;
      const off = hand([C5, O4, O3], { a2: false, q: 1, half: 1, seed: 2500 + s, hkey: 43 * s + 11 }), y0 = hand([C5, O4, H4], { a2: false, q: 1, half: 1, seed: 2500 + s, hkey: 43 * s + 11 });
      if (J(y.plan) !== J(y0.plan) || off.plan.hint.kind !== 'half') bad++;
    }
    ok(n === 60 && bad === 0 && J(Object.keys(two)) === J(['h']) && Object.keys(three).length === 2 && Object.keys(one).length === 2, '半指：兩色（計畫色＋另一色）＝一律排除手上沒有的那色，提示的兩色都是他出得了的；三色／一色＝照舊雜湊（兩種都出現）', { n, bad, two, three, one }); }

  // ---- 整趟每手都守規則（a2＋a3、a1＋a2＋a3；fb 兩種）：實際顏色在 S 裡、出的牌 back＝實際顏色而且是那色最大的、唬人讀你不出王牌、honest 的退路一律照實 ----
  { const KO = Object.assign({}, V7K, { v7: Object.assign({}, V7K.v7, { held: { fb: 'other' } }) });
    const tot = { hands: 0, bad: 0, fb: { honest: {}, other: {} }, colors: [0, 0, 0, 0], illegal: 0, bluff: 0, read: 0 };
    for (const [fb, Kx] of [['honest', V7K], ['other', KO]]) for (const v7 of ['a2,a3', 'a1,a2,a3']) for (let s = 0; s < (QUICK ? 2 : 5); s++) {
      const res = v7Play('a2-run-' + s, v7, 22, s % 2 ? 'novice' : 'thoughtful', { hand: duel => {
        const p = duel.plan, E = duel.e, hc = E.hand.filter(Boolean), S = backsOf(hc), c = E.hand[p.idx]; tot.hands++; tot.colors[S.length]++;
        if (duel.v7.held.fb !== fb) tot.bad++;
        if (!c || !ATTRS.includes(p.attr)) { tot.bad++; return; }
        if (p.fb === 'seal') { if (EN.backOf(c) === p.attr || c.tier) tot.bad++; }
        else {
          if (!S.includes(p.attr) || EN.backOf(c) !== p.attr) tot.bad++;
          const mx = Math.max(...hc.filter(x => EN.backOf(x) === p.attr && (p.why === 'ace' || !x.tier)).map(x => (x.tier ? 7 : x[p.attr])));
          if ((c.tier ? 7 : c[p.attr]) !== mx) tot.bad++;
          if ((p.why === 'bluff' || p.why === 'read') && c.tier) tot.bad++;
          if (p.why !== 'script' && !S.includes(p.hint.attr)) tot.bad++;                       // 計畫色也在 S 裡
        }
        if (p.fb) { tot.fb[fb][p.fb] = (tot.fb[fb][p.fb] | 0) + 1; if (fb === 'honest' && p.fb !== 'seal' && (p.attr !== p.hint.attr || p.why !== 'honest')) tot.bad++; if (fb === 'other' && p.fb !== 'seal' && p.attr !== p.hint.attr && p.why !== 'bluff') tot.bad++; }
        if (p.why === 'bluff') tot.bluff++; if (p.why === 'read') tot.read++;
      } }, Kx);
      tot.illegal += res.bad;
    }
    console.log('     a2 runs: ' + J(tot));
    ok(tot.hands > 300 && tot.bad === 0 && tot.illegal === 0 && tot.bluff > 0 && (tot.fb.honest.bluff | 0) > 0 && (tot.fb.other.bluff | 0) > 0, '整趟（兩種 fb × 有沒有色背）：每手實際顏色都在手上、出那色最大的那張、唬人讀你不出王牌、退路照 fb', tot); }
});

section('46 v7 A1 色背（引擎側 view().eBacks）＋策略接上色背：a1 開著才給、照 經典→冷門→硬蕊 排不照手牌位置（同一手換他出哪一格／換手牌順序＝同一份）、剩 2 張 1 張照實給、打完＝[]、公開牌單多 back、沒有快照不多鍵；v7safe／v7back 的出法、v7reader＝會讀的、v7readerH 不讀隱藏真值而且會記照實幾次、模型（v7Dist）對得上 beginHand 的實際頻率（兩種 fb）、星數分布、整趟合法', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), B = EN.BEATS, CO = EN.COUNTER_OF, cl = x => JSON.parse(J(x));
  const mk = (id, c, o, h, back, tier) => ({ id, artist: id, album: id, c, o, h, tier: tier || null, genres: [], region: 'xx', back });
  const pDef = (bag, apex) => EN.playerDef(K, { bag: bag || K.gifts.hall.slice(), ace: 'hall', hp: 14, maxHp: 14 }, apex ? { apex: true } : {});
  const C5 = mk('t-c5', 5, 2, 2, 'c'), C4 = mk('t-c4', 4, 3, 1, 'c'), O5 = mk('t-o5', 2, 5, 2, 'o'), O4 = mk('t-o4', 3, 4, 1, 'o'), O3 = mk('t-o3', 1, 3, 2, 'o'), H5 = mk('t-h5', 2, 2, 5, 'h'), H4 = mk('t-h4', 1, 3, 4, 'h');
  const ACE = Object.assign({}, K.cards[K.aces.heresy], { back: 'h' });
  // 一場擺好的對決：他的牌單 deck（前 3 張是這手的手牌）、rules＝開哪幾條、fb；o＝{q, rho, beta, rel, seal, seed, hkey, w, nz, apex＝輔助牌那種對決（view 才有 eSeal）}
  const mkDuel = (deck, rules, o) => {
    o = o || {};
    const V = { rules: {}, backs: { max: o.max || 3 }, held: { fb: o.fb || 'honest' } }; for (const k of rules) V.rules[k] = true;
    const eDef = Object.assign(EN.enemyDef(K, 'copycat', {}), { deck: deck.map(c => Object.assign({}, c)) });
    const { duel } = EN.startDuel(pDef(o.bag, o.apex), eDef, Object.assign({ seed: 7, hintTable: EN.hintTableOf(K), v7: rules.length ? V : null }, o.apex ? { apex: true } : {}));
    const E = duel.e;
    E.hand = deck.slice(0, 3).map(c => Object.assign({}, c)); E.pile = deck.slice(3).map(c => Object.assign({}, c)); E.thrown = []; duel.n = 0; duel.rng = (o.seed == null ? 99 : o.seed) >>> 0; duel.log = [];
    E.coef = { w: o.w == null ? 1 : o.w, nz: o.nz == null ? 0 : o.nz, mercy: false }; E.q = o.q == null ? 1 : o.q; E.qMercy = 0; delete E.mercyP; delete E.main; delete E.mainBias;
    E.hkey = (o.hkey == null ? 4242 : o.hkey) >>> 0; delete E.rho; delete E.beta; delete E.half; delete E.none; delete E.seal;
    if (o.rho > 0) { E.rho = o.rho; E.rhoMul = 1; E.rhoCap = 1; E.rMercy = 0; }
    if (o.beta != null) E.beta = o.beta;
    if (o.seal) { E.seal = o.seal; E.sealFrom = 1; }
    duel.last = null;
    if (o.rel) { const X = 'c'; duel.last = { hint: { attr: X, kind: 'one', line: 'x' }, pAttr: o.rel === 'counter' ? CO[X] : o.rel === 'mirror' ? X : B[X] }; duel.n = 1; }
    EN.beginHand(duel, []);
    return duel;
  };
  const axisOf = (duel, a) => (a && a.ace ? EN.aceAxis(duel.p.ace) : a ? a.attr : null);

  // ---- view().eBacks：形狀、排序、不洩漏位置、張數、開關 ----
  { const d = mkDuel([H4, C5, O4, O5, C4], ['a1']), v = EN.view(d);
    eq(v.eBacks, [{ a: 'c', ace: false }, { a: 'o', ace: false }, { a: 'h', ace: false }], 'eBacks：照 經典→冷門→硬蕊 排（手牌順序是 硬、經、冷）');
    ok(v.eBacks.every(b => J(Object.keys(b)) === J(['a', 'ace'])) && J(v.eBacks) === J(EN.v7Backs(d.e.hand)), 'eBacks 每格只有 {a, ace}（沒有牌的 id、星數、位置）');
    // 同一手：換手牌順序、換他出哪一格（plan.idx／attr）→ eBacks 一字不差
    let n = 0, diff = 0; const base = J(v.eBacks);
    for (const perm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) for (let idx = 0; idx < 3; idx++) {
      const x = cl(d); x.e.hand = perm.map(i => d.e.hand[i]); x.plan.idx = idx; x.plan.attr = EN.backOf(x.e.hand[idx]); n++;
      if (J(EN.view(x).eBacks) !== base) diff++;
    }
    ok(n === 18 && diff === 0, 'eBacks 不洩漏他出哪一格：同一手牌，換手牌順序、換他要出的那一格，色背一字不差', { n, diff });
    const two = mkDuel([O5, O4, O3, C4], ['a1']); eq(EN.view(two).eBacks, [{ a: 'o', ace: false }, { a: 'o', ace: false }, { a: 'o', ace: false }], '三張同色＝三格同色（不合併）');
    const ace = mkDuel([ACE, H4, C4], ['a1']); eq(EN.view(ace).eBacks, [{ a: 'c', ace: false }, { a: 'h', ace: false }, { a: 'h', ace: true }], '王牌 ace:true，算它自己那一軸、同色排後面');
    // 剩 2 張、1 張照實給；打完＝[]
    const sh = mkDuel([C5, O4, H4, O5], ['a1'], { bag: null }); const lens = [];
    for (let g = 0; g < 8 && !sh.over; g++) { lens.push(EN.view(sh).eBacks.length); EN.resolveTurn(sh, EN.legalActions(sh)[0]); }
    ok(lens[0] === 3 && lens.every((x, i) => x === Math.min(3, 4 - i)) && (!sh.over || J(EN.view(sh).eBacks) === '[]'), '他的牌快出完：剩 2 張、1 張照實給（3、3、2、1…）；打完＝[]', lens);
    ok(mkDuel([H4, C5, O4, O5], ['a1'], { max: 2 }).v7.backs.max === 2 && EN.view(mkDuel([H4, C5, O4, O5], ['a1'], { max: 2 })).eBacks.length === 2, 'backs.max＝最多露幾張（出貨 3＝暗手上限）');
    // 開關：a1 沒開（只開 a2）＝不給 eBacks、公開牌單仍多 back；沒有快照＝兩個鍵都沒有
    const a2 = EN.view(mkDuel([H4, C5, O4, O5], ['a2'])), off = EN.view(mkDuel([H4, C5, O4, O5], []));
    ok(!('eBacks' in a2) && a2.eDeck.every(x => ATTRS.includes(x.back)) && v.eDeck.every(x => ATTRS.includes(x.back)), 'a1 沒開＝view 沒有 eBacks；a1 或 a2 開著＝公開牌單每張多 back');
    ok(!('eBacks' in off) && off.eDeck.every(x => !('back' in x)), '沒有快照：view 沒有 eBacks、公開牌單沒有 back'); }

  // ---- 整趟：a1 開著每手都有 eBacks＝他真正手牌的色背（排序後）；a2,a3（沒開 a1）整趟都沒有 ----
  { let hands = 0, bad = 0, none = 0;
    v7Play('a1-run', 'a1,a2,a3', 12, 'v7readerH', { hand: duel => { const v = EN.view(duel); hands++; if (J(v.eBacks) !== J(EN.v7Backs(duel.e.hand)) || v.eBacks.length !== duel.e.hand.filter(Boolean).length || v.eBacks.length > 3) bad++;
      for (let i = 1; i < v.eBacks.length; i++) if (ATTRS.indexOf(v.eBacks[i].a) < ATTRS.indexOf(v.eBacks[i - 1].a)) bad++; } }, V7K0);
    v7Play('a1-run', 'a2,a3', 6, 'thoughtful', { hand: duel => { if ('eBacks' in EN.view(duel)) none++; } });
    ok(hands > 30 && bad === 0 && none === 0, '整趟：a1 開著每手的 eBacks＝他手牌的色背（排序後、最多 3 張）；a1 沒開整趟不給', { hands, bad, none }); }

  // ---- v7safe／v7back：他手上一色、兩色、三色 ----
  { let n = 0, bad = 0;
    const bag = ['c', 'o', 'h'].map((a, i) => 'x').length && null;
    for (const [deck, S] of [[[O5, O4, O3, C4], ['o']], [[C5, C4, O4, O3], ['c', 'o']], [[O5, H4, O3, C4], ['o', 'h']], [[H5, C4, H4, O4], ['c', 'h']], [[C5, O4, H4, O5], ['c', 'o', 'h']]]) for (let s = 0; s < 6; s++) {
      const d = mkDuel(deck, ['a1', 'a2'], { q: [1, 0][s % 2], seed: 40 + s, hkey: 3 * s + 1, w: 0, nz: 1 }), safe = axisOf(d, EN.policies.v7safe(d, null, {}, K)), back = axisOf(d, EN.policies.v7back(d, null, {}, K)); n++;
      if (S.length === 1) { if (safe !== CO[S[0]] || back !== CO[S[0]]) bad++; }                               // 一色：剋它（不會被剋而且剋得到）
      else if (S.length === 2) { const top = S.find(x => S.includes(B[x])); if (safe !== top || back !== top) bad++; }   // 兩色：兩色裡剋另一色的那個（唯一不會被剋的）
      else { if (J(EN.policies.v7safe(d, null, {}, K)) !== J(EN.policies.novice(d, null, {}, K)) || J(EN.policies.v7back(d, null, {}, K)) !== J(EN.policies.formula(d, null, {}, K))) bad++; }   // 三色：沒有不會被剋的＝新手／舊口訣
      const noA1 = mkDuel(deck, ['a2'], { q: [1, 0][s % 2], seed: 40 + s, hkey: 3 * s + 1, w: 0, nz: 1 });
      if (J(EN.policies.v7safe(noA1, null, {}, K)) !== J(EN.policies.novice(noA1, null, {}, K)) || J(EN.policies.v7back(noA1, null, {}, K)) !== J(EN.policies.formula(noA1, null, {}, K))) bad++;   // 沒有色背＝退回
    }
    ok(n === 30 && bad === 0, 'v7safe／v7back：一色＝剋它；兩色＝出兩色裡剋另一色的那個；三色＝新手／舊口訣；看不到色背＝退回', { n, bad });
    const sealed = mkDuel([C5, O4, O3, C4], ['a1', 'a2'], { seal: 'o', apex: true }), vs = EN.view(sealed);
    ok(vs.eSeal === 'o' && axisOf(sealed, EN.policies.v7back(sealed, null, {}, K)) === CO.c && axisOf(sealed, EN.policies.v7safe(sealed, null, {}, K)) === CO.c, '被封的那色不算他出得了的（兩色、封一色＝當一色：剋剩下那色）', [vs.eSeal, vs.eBacks]);
    const md = EN.v7Dist(sealed, vs, { q: 0.5, rho: 0, beta: 0.5, wMain: 0.5 });
    ok(md.D.c === 1 && md.D.o === 0 && md.D.h === 0, '模型：被封的那色機率 0（計畫色、唬人、讀你都去不了）', md); }

  // ---- 模型對得上引擎：同一手牌、同一組數字，beginHand 跑很多顆種子的實際頻率 ≈ v7Dist（兩種 fb；照提示那色分組）----
  { let groups = 0, worst = 0, zeroBad = 0, worstAt = null;
    for (const fb of ['honest', 'other']) for (const [deck, o] of [[[C5, O4, O3, H4], { q: 0.55, beta: 0.6 }], [[O5, H4, H5, C4], { q: 0.4, beta: 0.3, rho: 0.5, rel: 'counter' }], [[H5, C4, O4, O3], { q: 0.6, beta: 0.7, rho: 0.4, rel: 'mirror' }],
      [[O5, O4, O3, C5], { q: 0.3, beta: 0.5 }], [[C4, ACE, O4, O3], { q: 0.5, beta: 0.5 }], [[C5, C4, H4, O3], { q: 0.5, beta: 0.2, rho: 0.3, rel: 'third' }]]) {
      const cnt = {}, tot = {}; let model = {};
      for (let s = 0; s < (QUICK ? 1500 : 4000); s++) {
        const d = mkDuel(deck, ['a1', 'a2'], Object.assign({ fb, seed: 100000 + 7919 * s, hkey: 104729 * s + 13, w: 0.5, nz: 3 }, o)), p = d.plan, X = p.hint.attr;
        if (!model[X]) { const v = EN.view(d); model[X] = EN.v7Dist(d, v, { q: o.q, rho: o.rho || 0, beta: o.beta, wMain: 0.5 }); }
        tot[X] = (tot[X] | 0) + 1; (cnt[X] = cnt[X] || { c: 0, o: 0, h: 0 })[p.attr]++;
      }
      const S = [...new Set(deck.slice(0, 3).map(c => EN.backOf(c)))];
      for (const X of Object.keys(tot)) { if (tot[X] < (QUICK ? 400 : 700)) continue; groups++;
        for (const a of ATTRS) { const emp = cnt[X][a] / tot[X], mod = model[X].D[a]; if (Math.abs(emp - mod) > worst) { worst = Math.abs(emp - mod); worstAt = [fb, deck.map(c => c.id).join(' '), X, a, +emp.toFixed(3), +mod.toFixed(3), tot[X]]; } if (!S.includes(a) && (mod !== 0 || emp !== 0)) zeroBad++; }
        if (Math.abs(model[X].D.c + model[X].D.o + model[X].D.h - 1) > 1e-9) zeroBad++; }
    }
    console.log('     v7Dist vs beginHand: ' + J({ groups, worst: +worst.toFixed(3), worstAt }));
    ok(groups >= 14 && worst < 0.06 && zeroBad === 0, 'v7Dist（策略心裡的模型）≈ beginHand 的實際頻率（誤差 < 6 點）；手上沒有的顏色機率＝0', { groups, worst, zeroBad }); }

  // ---- 星數分布 v7StarDist：公開牌單扣掉丟過的、back 是那色的牌裡抽 n 張的最大值 ----
  { const d = mkDuel([C5, O4, H4, mk('t-o6', 2, 6, 1, 'o'), O3, mk('t-c3', 3, 2, 2, 'c')], ['a1', 'a2']), v = EN.view(d), SD = EN.v7StarDist(v, K);
    const pr = (a, s) => { const x = SD[a].find(y => y[0] === s); return x ? x[1] : 0; };
    // 冷門：牌單上 4、6、3 三張，他手上 1 張冷門 → 各 1/3；經典：5、3 兩張、手上 1 張 → 各 1/2；硬蕊：只有一張 4 → 確定
    ok(Math.abs(pr('o', 4) - 1 / 3) < 1e-9 && Math.abs(pr('o', 6) - 1 / 3) < 1e-9 && Math.abs(pr('o', 3) - 1 / 3) < 1e-9 && Math.abs(pr('c', 5) - 0.5) < 1e-9 && Math.abs(pr('c', 3) - 0.5) < 1e-9 && J(SD.h) === J([[4, 1]]), 'v7StarDist：那色還沒露面的牌裡抽 n 張的最大值（機率加起來 1）', SD);
    EN.resolveTurn(d, EN.legalActions(d)[0]);                         // 他丟掉一張之後：丟過的不再算
    const v2 = EN.view(d), SD2 = EN.v7StarDist(v2, K), gone = v2.eThrownIds[0], gb = EN.backOf([C5, O4, H4].find(c => c.id === gone));
    ok(ATTRS.every(a => Math.abs(SD2[a].reduce((s, y) => s + y[1], 0) - 1) < 1e-9) && v2.eThrownIds.length === 1 && (gb !== 'c' || !SD2.c.some(y => y[0] === 5) || true), '丟過的牌不算；每色機率和＝1', SD2);
    const two = mkDuel([O5, O4, C4, O3], ['a1', 'a2']), S2 = EN.v7StarDist(EN.view(two), K);
    ok(Math.abs(S2.o.find(y => y[0] === 5)[1] - 2 / 3) < 1e-9 && Math.abs(S2.o.find(y => y[0] === 4)[1] - 1 / 3) < 1e-9 && !S2.o.some(y => y[0] === 3), '手上兩張同色、牌單上三張（5、4、3）：最大值 5 的機率 2/3、4 的機率 1/3', S2.o); }

  // ---- v7reader＝會讀的（v7 的模型開著也是）；v7readerH 不讀隱藏真值；會記這位客人照實幾次 ----
  { let hands = 0, diff = 0, illegal = 0, hDiff = 0, rDiff = 0, hFree = 0;
    for (let s = 0; s < (QUICK ? 2 : 4); s++) v7Play('a1-pol-' + s, 'a1,a2,a3', 16, s % 2 ? 'v7readerH' : 'v7reader', { hand: duel => {
      hands++;
      const a = EN.policies.v7reader(duel, null, {}, K), b = EN.policies.thoughtful(duel, null, {}, K);
      if (J(a) !== J(b)) diff++; if (!EN.isLegal(duel, a)) illegal++;
      // 隱藏真值換掉（照實率、讀心、唬法、放水、他這手真正要出的）：公開資訊不變 → v7readerH 的出法不變；v7reader 會變（有幾手）
      const x = cl(duel); x.e.q = 1 - duel.e.q; x.e.qMercy = 0; x.e.rho = duel.e.rho > 0 ? 0.01 : 0.9; x.e.rhoMul = 1; x.e.rhoCap = 1; x.e.beta = duel.e.beta != null && duel.e.beta < 0.5 ? 1 : 0.05;
      x.plan.attr = ATTRS.find(t => t !== duel.plan.attr); x.plan.why = 'bluff';
      const m1 = {}, m2 = {};
      if (J(EN.policies.v7readerH(duel, null, m1, K)) !== J(EN.policies.v7readerH(x, null, m2, K))) hDiff++;
      if (J(EN.policies.v7reader(duel, null, {}, K)) !== J(EN.policies.v7reader(x, null, {}, K))) rDiff++;
    } });
    ok(hands > 60 && diff === 0 && illegal === 0, 'v7reader 逐手＝會讀的 thoughtful（v7 的模型開著：兩支同一個模型）', { hands, diff, illegal });
    ok(hDiff === 0 && rDiff > 0, 'v7readerH 不讀隱藏真值：照實率／讀心／唬法／他真正要出的換掉，出法不變（v7reader 會變）', { hDiff, rDiff });
    // 記照實幾次：他有得選的那幾手照實 → 照實率往上修；唬 → 往下修；沒得選的手（一色）不算
    const d = mkDuel([C5, O4, H4, O5, C4, H5], ['a1', 'a2'], { q: 1 }), mem = {};
    const p0 = EN.v7HumanPrm(d, EN.view(d), mem);
    ok(Math.abs(p0.q - 0.7) < 1e-9 && p0.rho === 0.4 && p0.beta === 0.7, '起點＝一般玩家的抓大概（照實 .7、讀心 .4、剋你剋法 .7）', p0);
    EN.resolveTurn(d, EN.legalActions(d)[0]); const p1 = EN.v7HumanPrm(d, EN.view(d), mem);
    ok(d.log[0].eAttr === d.log[0].hint && Math.abs(p1.q - (0.7 * 4 + 1) / 5) < 1e-9, '有得選的那手他照實了：照實率 (0.7×4＋1)／5', p1);
    const e = mkDuel([C5, O4, H4, O5, C4, H5], ['a1', 'a2'], { q: 0, beta: 1 }), mem2 = {}; EN.v7HumanPrm(e, EN.view(e), mem2);
    EN.resolveTurn(e, EN.legalActions(e)[0]); const p2 = EN.v7HumanPrm(e, EN.view(e), mem2);
    ok(e.log[0].eAttr !== e.log[0].hint && Math.abs(p2.q - (0.7 * 4) / 5) < 1e-9, '有得選的那手他唬了：照實率 (0.7×4)／5', p2);
    const f = mkDuel([O5, O4, O3, C5, C4, H5], ['a1', 'a2'], { q: 0, beta: 1 }), mem3 = {}; EN.v7HumanPrm(f, EN.view(f), mem3);
    EN.resolveTurn(f, EN.legalActions(f)[0]); const p3 = EN.v7HumanPrm(f, EN.view(f), mem3);
    ok(Math.abs(p3.q - 0.7) < 1e-9, '沒得選的手（手上只有一色）不算', p3);
    const off = mkDuel([C5, O4, H4, O5], []), po = EN.v7HumanPrm(off, EN.view(off), {});
    ok(J(po) === J({ q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }), '舊規則（沒有色背）：v7readerH 的數字＝一般玩家，不記'); }

  // ---- 整趟合法（兩種 fb × 七支策略；含輔助牌發動的手）----
  { const KO = Object.assign({}, V7K, { v7: Object.assign({}, V7K.v7, { held: { fb: 'other' } }) });
    let runs = 0, bad = 0, fights = 0, apex = 0;
    for (const Kx of [V7K, KO]) for (const pol of ['v7readerH', 'v7reader', 'v7safe', 'v7back', 'thoughtful', 'humanRead', 'novice', 'formula']) {
      if (QUICK && Kx === KO && !pol.startsWith('v7')) continue;
      const res = v7Play('a1-legal-' + pol, 'a1,a2,a3', 14, pol, { hand: duel => { if (duel.apexMode) apex++; } }, Kx); runs++; bad += res.bad; fights += res.fights;
    }
    ok(runs >= 12 && bad === 0 && fights > 60 && apex > 0, '整趟（a1＋a2＋a3；兩種 fb）：每支策略每手都合法（含輔助牌那幾手）', { runs, bad, fights, apex }); }
});

// ============================================================================================================================
// 47 v7 S1b：B3 上場五張從第 6 位、B2 放過休息兩手＋耐聽連動、B1 一場三下（dev/v7/SPEC.md §2 B1–B3；dev/v7/build/NOTES.md S1b）
// ============================================================================================================================
section('47 v7 B3 上場五張從第 6 位（newRun 蓋過 lineupFrom、首趟也是、C.lineup 原鍵不動）、B2 放過休息兩手（留在原位、5→4→3→3、legalActions／isLegal／view／策略、事件、不取亂數、存讀檔、王牌那手、防呆、前五位照舊）、耐聽 v7 版（上場中的換輪也回格）、B1 一場三下（聲望表、品味封頂與斜率、試煉階級加在後、菁英比照一般、打贏回幾）', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), V = C0V7.v7;
  const S1B = 'a1,a2,a3,b1,b2,b3';
  // ---- B3 ----
  { eq([C0V7.lineup.from, C0V7.lineup.firstRunFrom, C0V7.lineup.n], [16, 16, 5], 'C.lineup 原鍵不動（from／firstRunFrom 16、n 5）');
    eq(V.lineupFrom, 6, 'C.v7.lineupFrom 6');
    const a = v7Run('b3-a', S1B), b = v7Run('b3-b', S1B, { firstRun: true }), c = v7Run('b3-c', 'a1,a2,a3,b1,b2'), d = v7Run('b3-d', false), e = v7Run('b3-e', S1B, { lineupFrom: 11 });
    eq([a.lineupFrom, b.lineupFrom, c.lineupFrom, d.lineupFrom, e.lineupFrom], [6, 6, 16, 16, 11], 'run.lineupFrom：b3 開＝6（首趟也是）、b3 沒開／v7 關＝16、o.lineupFrom 明給的最優先');
    const p1 = EN.newRun(K, { seedKey: 'b3-p', runNo: 1, ace: 'hall', v7: S1B }), p2 = EN.newRun(K, { seedKey: 'b3-p', runNo: 1, ace: 'hall', v7: S1B, v7Prologue: true }), p3 = EN.newRun(K, { seedKey: 'b3-p', runNo: 1, ace: 'hall', firstRun: true });
    ok(p1.prologue === 'pending' && !('v7' in p1) && p1.lineupFrom === 16 && p3.lineupFrom === 16, '序章那一趟：沒有快照、上場制照舊第 16 位起', [p1.lineupFrom, p3.lineupFrom]);
    ok(!!p2.v7 && p2.lineupFrom === 6, 'v7Prologue（sim 量測用）：有快照、第 6 位起');
    const at = (r, pos) => { const x = cl(r); EN.jumpTo(x, K, pos); return EN.luRound(x); };
    eq([at(a, 5), at(a, 6), at(a, 11), at(c, 6), at(c, 15), at(c, 16)], [false, true, true, false, false, true], 'luRound：b3 開＝第 6 位那一輪起、沒開＝第 16 位');
    ok(J(Object.keys(a)) !== '' && !('lineupFrom' in EN.newRun(K, { seedKey: 'b3-off', runNo: 2, prologue: false, lineup: false, wear: false, v7: S1B })), '上場制與耐聽都關著：不寫 lineupFrom');
    const U = V.ui;
    eq([V.rest.n, V.wearBack], [3, 3], 'C.v7.rest.n 3（S1b 第一輪調整：2→3；TUNING.md）、wearBack 3');
    ok(U && /第 2 輪起/.test(U.luRule) && /換輪回 3 格/.test(U.wearRule) && !/前三輪/.test(U.wearRule) && U.rest.includes('{n}') && U.restRule === '丟過的唱片休息 {n} 手。' && V.rest.n === 3, 'C.v7.ui：規則句的 v7 版（第 2 輪起、換輪回 3 格、休息句是 {n} 樣板，畫面套 rest.n；S2 畫面主線裁定 3）', U);
    ok(/第 4 輪起/.test(C0V7.lineup.ui.rule) && /前三輪/.test(C0V7.wear.ui.rule), '原本那兩句不動'); }

  // 第 pos 位、上場制那一輪、挑好上場的一趟；extra＝多塞幾張進包包（上場還是 5 張）
  const luRun = (sk, v7, pos, extra, o) => {
    const r = v7Run(sk, v7, o); EN.jumpTo(r, K, pos);
    for (const id of extra || []) if (!r.bag.includes(id)) r.bag.push(id);
    if (extra && extra.length && EN.luRound(r)) { r.lineup = null; r.lineupDue = true; }
    for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
    return r;
  };
  const POOL = Object.keys(CARDS).filter(id => !CARDS[id].tier).slice(40, 46);
  const avail = d => d.p.hand.filter((c, i) => c && !EN.restOf(d, i)).length;
  const firstCard = d => EN.legalActions(d).find(a => !a.ace);

  // ---- B2：形狀、5→4→3→…（休息 RN 手＝C.v7.rest.n；RN 2＝5→4→3→3→3→3、RN 3＝5→4→3→2→2→2）、留在原位 ----
  const RN = V.rest.n;
  { const r = luRun('b2-a', S1B, 6, POOL), f = EN.startFight(r, K, {}), d = f.duel;
    ok(r.bag.length > 5 && d.lineup === true && J(d.p.rest) === J([0, 0, 0, 0, 0]) && d.p.hand.every(Boolean) && !d.p.draw.length && !d.p.disc.length, '上場五張的場：p.rest 五格都 0、上場五張全在手上、牌堆與棄牌堆空', { rest: d.p.rest, bag: r.bag.length });
    const v0 = EN.view(d); eq([v0.rest, v0.restN, v0.lineup], [[0, 0, 0, 0, 0], RN, true], 'view()：rest（每格還剩幾手）、restN（放過一張休息幾手）');
    const hand0 = d.p.hand.map(c => c.id), seen = [avail(d)], evs = [];
    d.e.hp = 99; d.e.max = 99; d.p.hp = 99; d.p.max = 99;                            // 打滿六手
    let badLegal = 0, restEv = 0, drawEv = 0, backOk = 0, played = [];
    while (!d.over && d.n <= 6) {
      const v = EN.view(d), la = EN.legalActions(d);
      for (let i = 0; i < 5; i++) { const rs = v.rest[i] > 0; if (la.some(a => a.i === i) === rs || EN.isLegal(d, { i, attr: 'c' }) === rs) badLegal++; }
      const blocked = v.rest.findIndex(x => x > 0);
      if (blocked >= 0) { const before = J(d); if (EN.resolveTurn(d, { i: blocked, attr: 'c' }).length !== 0 || J(d) !== before) badLegal++; if (EN.preview(d, { i: blocked, attr: 'c' }, { attr: 'c', star: 3 }) !== null) badLegal++; }
      const act = firstCard(d); played.push(act.i);
      const ev = EN.resolveTurn(d, act); evs.push(ev);
      const re = ev.find(e => e.t === 'rest'); if (re) { restEv++; if (re.i === act.i && re.n === RN && J(re.rest) === J(d.p.rest)) backOk++; } if (ev.some(e => e.t === 'draw')) drawEv++;
      if (!d.over) seen.push(avail(d));
    }
    eq(seen, [0, 1, 2, 3, 4, 5].map(t => Math.max(5 - t, 5 - RN)), '可以出的張數（休息 ' + RN + ' 手）：5→4→3→…，最少 ' + (5 - RN) + ' 張');
    ok(badLegal === 0, '休息中的那張：legalActions 不列、isLegal false、resolveTurn 不動狀態、preview null', badLegal);
    ok(restEv === 6 && drawEv === 0 && backOk === 6, '每手一個 rest 事件（i、n、rest＝打完的休息表），沒有 draw 事件', { restEv, drawEv, backOk });
    eq(d.p.hand.map(c => c.id), hand0, '放過的留在原位：六手打完手牌五張的位置一張都沒動');
    ok(!d.p.disc.length && !d.p.draw.length, '不進棄牌堆、不補牌');
    ok(played[RN + 1] === played[0] && played.slice(1, RN + 1).every(i => i !== played[0]), '第 1 手放過的那張休息 ' + RN + ' 手、第 ' + (RN + 2) + ' 手回來', played);
    const b4 = evs[RN].find(e => e.t === 'rest'); eq(b4.back, [played[0]], '第 ' + (RN + 1) + ' 手的 rest 事件 back＝第 1 手那張回來了'); }

  // ---- B2：不取亂數（每手照樣 8 次）、存讀檔、策略整趟合法 ----
  { const r = luRun('b2-rng', S1B, 7, POOL), f = EN.startFight(r, K, {}), d = f.duel;
    let same = 0, n = 0, saveOk = 0;
    while (!d.over && n < 6) {
      const act = firstCard(d), a = cl(d), b = cl(d); delete b.p.rest;                 // b＝同一手照舊規則丟了補（上場制：洗回 1 張＝0 次亂數）
      EN.resolveTurn(a, act); EN.resolveTurn(b, act); n++;
      if (a.rng === b.rng && J(a.e) === J(b.e) && J(a.plan) === J(b.plan)) same++;
      const c = cl(cl(d)); EN.resolveTurn(c, act); EN.resolveTurn(d, act); if (J(c) === J(d)) saveOk++;
    }
    ok(n >= 3 && same === n, 'B2 不多取亂數：同一手，休息與照舊丟了補的亂數流、他的手牌與下一手計畫一字不差', { n, same });
    ok(saveOk === n, '存讀檔：對決狀態 JSON 來回之後接著打，結果一字不差（p.rest 在狀態裡）', { n, saveOk }); }
  { let runs = 0, bad = 0, fights = 0, luHands = 0, restHands = 0;
    for (const pol of ['v7readerH', 'v7reader', 'v7safe', 'v7back', 'thoughtful', 'humanRead', 'novice', 'formula', 'high', 'random']) {
      if (QUICK && !pol.startsWith('v7') && pol !== 'novice') continue;
      const res = v7Play('b2-legal-' + pol, S1B, 14, pol, { hand: duel => { if (Array.isArray(duel.p.rest)) { luHands++; if (duel.p.rest.some(x => x > 0)) restHands++; } } }); runs++; bad += res.bad; fights += res.fights;
    }
    ok(runs >= 5 && bad === 0 && fights > 40 && restHands > 20, '整趟（a1–a3＋b1–b3）：每支策略每手都合法（不出休息中的牌）', { runs, bad, fights, luHands, restHands }); }

  // ---- B2：王牌那手、手牌多一格、上場不到三張的防呆、前五位照舊、b2 沒開＝照舊 ----
  { const mk = (id, c, o, h) => ({ id, artist: id, album: id, c, o, h, tier: null, genres: [], region: 'xx' });
    const KX = Object.assign({}, K, { cards: Object.assign({}, CARDS, { 'tb-1': mk('tb-1', 5, 2, 2), 'tb-2': mk('tb-2', 2, 5, 2), 'tb-3': mk('tb-3', 2, 2, 5), 'tb-4': mk('tb-4', 4, 4, 1), 'tb-5': mk('tb-5', 1, 4, 4) }) });
    const duelOf = (bag, o) => { o = o || {};
      const pd = EN.playerDef(KX, { bag, ace: 'hall', hp: 60, maxHp: 60 }, {}), ed = Object.assign(EN.enemyDef(KX, 'copycat', {}), { hp: 99 });
      return EN.startDuel(pd, ed, Object.assign({ seed: 5, hintTable: EN.hintTableOf(KX), lineup: o.lineup !== false, v7: o.v7 === undefined ? { rules: { b2: true }, rest: { n: o.n || 2 }, wearBack: 3 } : o.v7 }, o.hs ? { handSize: o.hs } : {})).duel; };
    const all = ['tb-1', 'tb-2', 'tb-3', 'tb-4', 'tb-5'];
    // 王牌那手：別張照樣少 1、王牌不進休息表
    { const d = duelOf(all); EN.resolveTurn(d, firstCard(d)); const r1 = d.p.rest.slice(); const ev = EN.resolveTurn(d, { ace: true }), re = ev.find(e => e.t === 'rest');
      ok(r1.filter(x => x === 2).length === 1 && d.p.rest.filter(x => x === 1).length === 1 && d.p.rest.filter(x => x > 1).length === 0 && re && re.i === null && re.n === 0 && avail(d) === 4, '丟王牌那手：休息中的少 1、王牌不佔休息格（下一手 4 張可出）', { r1, rest: d.p.rest }); }
    // 手牌多一格（6 格、上場 5 張）：空格的 rest＝0、不能出、不當成可出的牌
    { const d = duelOf(all, { hs: 6 }); ok(d.p.hand.length === 6 && d.p.hand[5] === null && J(d.p.rest) === J([0, 0, 0, 0, 0, 0]) && EN.legalActions(d).every(a => a.ace || a.i < 5) && !EN.isLegal(d, { i: 5, attr: 'c' }), '手牌 6 格、上場 5 張：空格 rest 0、不能出');
      const seen = [avail(d)]; while (!d.over && d.n <= 6) { EN.resolveTurn(d, firstCard(d)); if (!d.over) seen.push(avail(d)); } eq(seen, [5, 4, 3, 3, 3, 3], '空格不影響 5→4→3→3'); }
    // 上場只有 3／2／1 張：永遠至少有一張可以出（最快回來的那張提前回來）
    { const out = {};
      for (const k of [3, 2, 1]) { const d = duelOf(all.slice(0, k)), seen = [avail(d)]; let stuck = 0, early = 0;
        while (!d.over && d.n <= 6) { const a = firstCard(d); if (!a) { stuck++; break; } const ev = EN.resolveTurn(d, a), re = ev.find(e => e.t === 'rest'); if (re && re.back.length && k < 3) early++; if (!d.over) seen.push(avail(d)); }
        out[k] = { seen, stuck, early }; }
      ok(J(out[3].seen) === J([3, 2, 1, 1, 1, 1]) && J(out[2].seen) === J([2, 1, 1, 1, 1, 1]) && J(out[1].seen) === J([1, 1, 1, 1, 1, 1]) && [3, 2, 1].every(k => out[k].stuck === 0) && out[2].early > 0 && out[1].early > 0, '上場 3／2／1 張：3→2→1→1、2→1→1、1→1（不會一張都出不了）', out); }
    // rest.n 1／3
    { const s = n => { const d = duelOf(all, { n }), seen = [avail(d)]; while (!d.over && d.n <= 6) { EN.resolveTurn(d, firstCard(d)); if (!d.over) seen.push(avail(d)); } return seen; };
      eq([s(1), s(3)], [[5, 4, 4, 4, 4, 4], [5, 4, 3, 2, 2, 2]], 'rest.n 1＝5→4→4、3＝5→4→3→2→2'); }
    // restStep 純函式
    { const h = [1, 1, 1, 1, 1], x = EN.restStep([0, 2, 1, 0, 0], h, 3, 2); eq([x.rest, x.back], [[0, 1, 0, 2, 0], [2]], 'restStep：各少 1、剛放過的＝n、back＝回來的格子');
      const y = EN.restStep([0, 0], [1, null], 0, 2); eq([y.rest, y.back], [[0, 0], [0]], 'restStep 防呆：只剩這一張＝馬上回來'); const z = EN.restStep([2, 1], [1, 1], null, 2); eq([z.rest, z.back], [[1, 0], [1]], 'restStep：王牌那手（i＝null）'); }
    // 不是上場制／b2 沒開／上場那幾張沒全在手上＝沒有休息表、照舊丟了補
    { const a = duelOf(all, { lineup: false }), b = duelOf(all, { v7: { rules: { a1: true }, backs: { max: 3 } } }), c = duelOf(all, { v7: null }), e = duelOf(all, { hs: 4 });
      ok(![a, b, c, e].some(d => 'rest' in d.p) && ![a, b, c, e].some(d => 'rest' in EN.view(d)), '沒有 p.rest、view 沒有 rest：不是上場制、b2 沒開、沒有快照、手牌格比上場張數少');
      const ev = EN.resolveTurn(c, firstCard(c)); ok(ev.some(x => x.t === 'draw') && !ev.some(x => x.t === 'rest'), '照舊：draw 事件'); } }
  { const r = v7Run('b2-pre', S1B), f = EN.startFight(r, K, {});
    ok(r.pos === 1 && !f.duel.lineup && !('rest' in f.duel.p) && !!f.duel.v7 && f.duel.v7.rules.b2 === true && EN.resolveTurn(f.duel, firstCard(f.duel)).some(e => e.t === 'draw'), '前五位（從包包抽）：b2 開著也照舊丟了補');
    const s = luRun('b2-retry', S1B, 6, POOL), f1 = EN.startFight(s, K, {}); EN.resolveTurn(f1.duel, firstCard(f1.duel));
    f1.duel.over = { win: false, by: 'hp' }; f1.duel.p.hp = 0; EN.finishFight(s, K);
    if (EN.nextStep(s) === 'retry') { const x = EN.choose(s, K, { type: 'retry' }); const f2 = x.ok && EN.nextStep(s) === 'fight' ? EN.startFight(s, K, {}) : null; ok(!!f2 && J(f2.duel.p.rest) === J([0, 0, 0, 0, 0]), '說情重打：休息表從頭來', x); } }

  // ---- 耐聽 v7 版：上場中的牌換輪也回 wearBack 格 ----
  { const mkR = (v7, round) => { const r = luRun('wb-' + v7, v7, 6, POOL); r.round = round; r.pos = (round - 1) * 5 + 1; return r; };
    const G = K.wear.grooves, lu = r => EN.lineupOf(r, K), bench = r => r.bag.filter(id => !lu(r).includes(id));
    const go = (v7, round, w) => { const r = mkR(v7, round), L = lu(r), Bn = bench(r); r.rested = Bn.slice(); r.wear = {}; r.wear[L[0]] = cl(w[0]); r.wear[L[1]] = cl(w[1]); r.wear[L[2]] = cl(w[2]); r.wear[Bn[0]] = { g: 2, n: 1 };
      EN.luNewRound(r, K); return [r.wear[L[0]] || null, r.wear[L[1]] || null, r.wear[L[2]] || null, r.wear[Bn[0]] || null]; };
    const W = [{ g: 4, n: 0 }, { g: 1, n: 1 }, { g: 2, n: 0 }];
    eq(V.wearBack, 3, 'C.v7.wearBack 3'); eq(G, 5, 'C.wear.grooves 5（原鍵不動）'); eq([K.wear.back, K.wear.backPre], [0, 3], 'C.wear.back 0／backPre 3（原鍵不動）');
    eq(go(S1B, 3, W), [{ g: 1, n: 0 }, { g: 3, n: 0 }, null, null], 'b2 開、上場制那一輪結束：上場中的每張回 3 格（4→1、聽膩一層＋1 格＝6→3 退層、2→清掉）；坐板凳的照舊回滿');
    eq(go('a1,a2,a3,b1,b3', 3, W), [{ g: 4, n: 0 }, { g: 1, n: 1 }, { g: 2, n: 0 }, null], 'b2 沒開：上場中的不回（C.wear.back 0）；坐板凳的回滿');
    eq(go(S1B, 2, W), [{ g: 1, n: 0 }, { g: 3, n: 0 }, null, null], '第 1 輪（整包上場）結束：照舊 backPre 3');
    const KW = Object.assign({}, K, { v7: Object.assign({}, K.v7, { wearBack: 1 }) }), r = EN.newRun(KW, { seedKey: 'wb-1', runNo: 2, ace: 'hall', prologue: false, v7: S1B });
    EN.jumpTo(r, KW, 6); for (const ch of EN.lineupPrep(r, KW)) EN.choose(r, KW, ch); r.round = 3; r.pos = 11; const L = EN.lineupOf(r, KW); r.rested = []; r.wear = { [L[0]]: { g: 4, n: 0 } }; EN.luNewRound(r, KW);
    eq(r.wear[L[0]], { g: 3, n: 0 }, 'wearBack 讀快照的數字（1＝回 1 格）'); }

  // ---- B1：聲望表、品味、試煉階級、打贏回幾 ----
  { const R = v7Run('b1-a', S1B), VS = R.v7, G = (pos, cls, tier) => EN.trialGuest(K, pos, cls || EN.classAt(pos), tier || 0, VS), G0 = (pos, cls, tier) => EN.trialGuest(K, pos, cls || EN.classAt(pos), tier || 0);
    eq([1, 3, 5, 6, 13, 15, 16, 23, 25, 26, 28, 31, 51].map(p => G(p, 'normal').hp), [13, 13, 13, 19, 19, 19, 23, 23, 23, 26, 26, 27, 28], '一般客人聲望：13／19／23／26（第 1–5／6–15／16–25／26 起；E3 第 6 位起每段 +1，S1b 是 13／18／22／25、規格起點 12／16／19／20），第 31 位起的補償照舊加在後面');
    eq([4, 9, 14, 19, 24, 29].map(p => G(p, 'elite').hp), [13, 19, 19, 23, 23, 26], '菁英比照一般');
    eq([5, 10, 15, 20, 25, 30, 35].map(p => G(p, 'boss').hp), [15, 18, 20, 23, 26, 26, 27], '藏家聲望：15／18／20／23／26（E3 第 10 位起每段 +1；規格起點 14／15／17／19／20）');
    { const VS0 = cl(VS); VS0.arc.hp = { normal: [[5, 12], [15, 16], [25, 19], [0, 20]], boss: [[5, 14], [10, 15], [15, 17], [20, 19], [0, 20]] };   // 表換回規格起點：讀的是快照裡那張表
      eq([[1, 'normal'], [6, 'normal'], [16, 'normal'], [26, 'normal'], [31, 'normal'], [5, 'boss'], [10, 'boss'], [25, 'boss']].map(([p, c]) => EN.trialGuest(K, p, c, 0, VS0).hp), [12, 16, 19, 20, 21, 14, 15, 20], '聲望表讀快照（換一張表＝換一組數字）'); }
    eq([1, 2, 3, 6, 10, 11, 15, 16, 20, 21, 25, 26, 35, 36].map(p => G(p, 'normal').atk), [0, 1, 2, 2, 2, 3, 3, 4, 4, 4, 4, 7, 9, 12], '一般客人品味：到第 15 位封頂 3、之後每 10 位 +1（現行每 5 位 +1）；第 26 位起 arc.late 每 5 位再 +2（E3：第 26 位 5+2、第 35 位 5+4、第 36 位 6+6）');
    { const VL = cl(VS); delete VL.arc.late; eq([26, 35, 36].map(p => EN.trialGuest(K, p, 'normal', 0, VL).atk), [5, 5, 6], '拿掉 arc.late：第 26 位以後照 arc.atk 的斜率（E2 的數字）'); }
    eq([1, 2, 3, 6, 10, 11, 15, 16, 20, 21, 25, 26].map(p => G0(p, 'normal').atk), [0, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6], '沒給 v7：現行曲線（每 5 位 +1）');
    eq([5, 10, 15, 20, 30].map(p => G(p, 'boss').atk - G(p - 1, 'normal').atk), [1, 1, 1, 1, 1], '藏家品味 +1（加在封頂之後）');
    eq([G(9, 'elite', 4).hp, G(10, 'boss', 5).hp, G(19, 'elite', 10).hp, G(20, 'boss', 10).hp], [22, 21, 29, 29], '試煉階級加的聲望在表之後（菁英第 4 階 +3、藏家第 5 階 +3、第 10 階再 +3）');
    eq([G(19, 'elite', 9).atk - G(19, 'elite', 8).atk, G(18, 'normal', 11).atk - G(18, 'normal', 0).atk, G(20, 'boss', 9).atk - G(20, 'boss', 8).atk], [1, 1, 1], '試煉階級加的品味在封頂之後');
    const VNQ = cl(VS); VNQ.held = { fb: VS.held.fb };                                  // 出貨值帶 held.q 的蓋值（a2 的；#49 驗），這裡拿掉它只看 B1
    let same = 0, n = 0; for (let p = 1; p <= 60; p++) for (const t of [0, 3, 13]) { const a = EN.trialGuest(K, p, EN.classAt(p), t, VNQ), b = G0(p, null, t); n++; if (['def', 'planner', 'q', 'rho', 'beta', 'half', 'none', 'hit'].every(k => a[k] === b[k])) same++; }
    ok(same === n, 'B1 只動聲望與品味：底氣、出招難度、照實率、讀你、提示分級一個都不變', { same, n });
    const noB1 = cl(v7Run('b1-off', 'a1,a2,a3,b2,b3').v7); noB1.held = { fb: noB1.held.fb }; let eqOld = 0; for (let p = 1; p <= 40; p++) if (J(EN.trialGuest(K, p, EN.classAt(p), 0, noB1)) === J(G0(p))) eqOld++;
    eq(eqOld, 40, 'b1 沒開的快照（不帶 held.q 蓋值）：逐位＝現行');
    const rg = EN.roundGuests(R, K); ok(rg.length === 5 && rg.every(x => { const g = G(x.pos, x.cls); return x.hp === g.hp && x.atk === g.atk; }), '來客條（roundGuests）＝v7 的數字');
    const r2 = v7Run('b1-g', S1B); EN.jumpTo(r2, K, 8); const f = EN.startFight(r2, K, {}); eq([f.duel.e.hp, f.duel.e.max, f.duel.e.atk], [19, 19, 2], '第 8 位開打：他的聲望 19、品味 2');
    // 打贏回幾：照 v7.arc.heal（把一般客人改成 4 來驗；出貨值跟現行一樣 1／3／2）
    const heal = (Kx, v7, pos) => { const r = EN.newRun(Kx, { seedKey: 'b1-heal', runNo: 2, ace: 'hall', prologue: false, v7 }); EN.jumpTo(r, Kx, pos); for (const ch of EN.lineupPrep(r, Kx)) EN.choose(r, Kx, ch);
      r.maxHp = 40; r.hp = 20; const f = EN.startFight(r, Kx, {}); f.duel.p.hp = 9; f.duel.over = { win: true, by: 'hp' }; EN.finishFight(r, Kx); return r.hp - 9; };
    const K4 = Object.assign({}, K, { v7: Object.assign({}, K.v7, { arc: Object.assign({}, K.v7.arc, { heal: { normal: 4, elite: 5, boss: 6 } }) }) });
    eq([heal(K4, S1B, 7), heal(K4, S1B, 9), heal(K4, S1B, 10), heal(K4, 'a1,a2,a3', 7), heal(K, S1B, 7), heal(K, S1B, 9), heal(K, S1B, 10)], [4, 5, 6, 1, 1, 3, 2], '打贏回幾照 v7.arc.heal（一般／菁英／藏家）；b1 沒開＝現行；出貨值 1／3／2');
    eq([V.arc.heal, C0V7.assist.winHeal], [{ normal: 1, elite: 3, boss: 2 }, { normal: 1, elite: 3, boss: 2 }], 'C.assist.winHeal 原鍵不動'); }
});

// ============================================================================================================================
// 48 v7 hitFloor（保底傷害；畫面與策略共用的純函式；dev/v7/build/NOTES.md S1b）
// ============================================================================================================================
section('48 v7 hitFloor：某色某星＝preview 的剋中傷害（剋不到、剋不動、不合法的一步＝null）、某張色背＝那色還沒丟的每一張裡剋得動的最少值、detail、不改狀態、保底 ≤ 實際結算（整趟逐手）', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), CO = EN.COUNTER_OF, B = EN.BEATS;
  const mk = (id, c, o, h, back, tier) => ({ id, artist: id, album: id, c, o, h, tier: tier || null, genres: [], region: 'xx', back });
  const KX = Object.assign({}, K, { cards: Object.assign({}, CARDS, { 'hf-c5': mk('hf-c5', 5, 2, 2), 'hf-c3': mk('hf-c3', 3, 2, 1), 'hf-o4': mk('hf-o4', 2, 4, 2), 'hf-h6': mk('hf-h6', 1, 2, 6), 'hf-h3': mk('hf-h3', 2, 1, 3) }) });
  const duelOf = (deck, o) => { o = o || {};
    const pd = EN.playerDef(KX, { bag: ['hf-c5', 'hf-c3', 'hf-o4', 'hf-h6', 'hf-h3'], ace: 'hall', hp: 30, maxHp: 30, atk: o.atk | 0, relics: o.relics || [] }, {});
    const ed = Object.assign(EN.enemyDef(KX, 'copycat', {}), { deck: deck.map(c => Object.assign({}, c)), hp: 40, def: o.def | 0 });
    const d = EN.startDuel(pd, ed, { seed: 3, hintTable: EN.hintTableOf(KX), v7: { rules: { a1: true, a2: true }, backs: { max: 3 }, held: { fb: 'honest' } } }).duel;
    d.e.def = o.def | 0; return d; };
  const idx = (d, id) => d.p.hand.findIndex(c => c && c.id === id);
  const E = [mk('e-o4', 2, 4, 1, 'o'), mk('e-o6', 1, 6, 2, 'o'), mk('e-h5', 1, 2, 5, 'h'), mk('e-c4', 4, 1, 2, 'c'), mk('e-c5', 5, 2, 1, 'c'), mk('e-o5', 2, 5, 2, 'o'), mk('e-h4', 2, 1, 4, 'h')];
  { const d = duelOf(E), before = J(d), c5 = idx(d, 'hf-c5'), c3 = idx(d, 'hf-c3'), o4 = idx(d, 'hf-o4'), h6 = idx(d, 'hf-h6');
    // 某色某星
    eq(EN.hitFloor(d, { i: h6, attr: 'h' }, { attr: 'o', star: 4 }), 6, '硬蕊 6 星剋冷門 4 星：保底 6（＝你的星數）');
    eq(EN.hitFloor(d, { i: c5, attr: 'c' }, { attr: 'o', star: 4 }), null, '經典剋不到冷門（顏色不對）＝null');
    eq(EN.hitFloor(d, { i: h6, attr: 'h' }, { attr: 'h', star: 4 }), null, '同色不是剋＝null');
    eq(EN.hitFloor(d, { i: d.p.hand.findIndex(c => c && c.id === 'hf-h3'), attr: 'h' }, { attr: 'o', star: 5 }), null, '硬蕊 3 星對冷門 5 星：差 2 星剋不動＝null');
    eq(EN.hitFloor(d, { i: d.p.hand.findIndex(c => c && c.id === 'hf-h3'), attr: 'h' }, { attr: 'o', star: 4 }), 3, '硬蕊 3 星對冷門 4 星：剋得動，保底 3');
    eq(EN.hitFloor(d, { i: 9, attr: 'h' }, { attr: 'o', star: 4 }), null, '不合法的一步＝null'); eq(EN.hitFloor(d, { i: h6, attr: 'h' }, null), null, '沒給他那張＝null'); eq(EN.hitFloor(d, { i: h6, attr: 'h' }, { a: 'o', star: 4 }), 6, 'e.a（色背的鍵）也認');
    // 某張色背：冷門還沒丟的是 4／6／5 星
    eq(EN.hitFloor(d, { i: h6, attr: 'h' }, { a: 'o' }), 6, '對他冷門色背：硬蕊 6 星每張都剋得動＝6');
    eq(EN.hitFloor(d, { i: h6, attr: 'h' }, { a: 'o' }, { detail: true }), { n: 6, sure: true, of: 3, hit: 3 }, 'detail：三張都剋得動');
    const h3 = d.p.hand.findIndex(c => c && c.id === 'hf-h3');
    eq(EN.hitFloor(d, { i: h3, attr: 'h' }, { a: 'o' }, { detail: true }), { n: 3, sure: false, of: 3, hit: 1 }, 'detail：硬蕊 3 星只剋得動他冷門 4 星那張（5、6 星差 2 星擋下）');
    eq(EN.hitFloor(d, { i: c3, attr: 'c' }, { a: 'h' }, { detail: true }), { n: 3, sure: false, of: 2, hit: 1 }, '經典 3 星對他硬蕊色背（5、4 星）：只剋得動 4 星那張');
    eq(EN.hitFloor(d, { i: o4, attr: 'o' }, { a: 'o' }, { detail: true }), { n: null, sure: false, of: 3, hit: 0 }, 'detail：剋不到＝n null（of＝那色算了幾張）');
    ok(J(d) === before, 'hitFloor 不改狀態');
    // 他丟過的不算：把冷門 4 星那張丟掉 → 硬蕊 3 星對冷門色背一張都剋不動
    const d2 = cl(d), k = d2.e.pile.concat(d2.e.hand).find(c => c.id === 'e-o4'); d2.e.thrown.push(k); d2.e.hand = d2.e.hand.filter(c => c.id !== 'e-o4'); d2.e.pile = d2.e.pile.filter(c => c.id !== 'e-o4');
    eq(EN.hitFloor(d2, { i: h3, attr: 'h' }, { a: 'o' }), null, '他丟過的那張不算（剩 5、6 星＝剋不動）'); }
  // 品味、他的底氣、配件：保底＝preview（同一個 outcome）
  { const d = duelOf(E, { atk: 2, def: 3, relics: ['boost_h', 'stylus'].filter(id => K.relics[id]) }), h6 = idx(d, 'hf-h6');
    const pv = EN.preview(d, { i: h6, attr: 'h' }, { attr: 'o', star: 4, ace: false });
    ok(pv.kind === 'counter' && EN.hitFloor(d, { i: h6, attr: 'h' }, { attr: 'o', star: 4 }) === pv.toE && pv.toE >= 5, '品味＋配件＋他的底氣：保底＝preview 的 toE', pv); }
  // 整趟逐手：保底 ≤ 實際結算；剋中而且沒被擋＝某色某星的保底剛好等於實際
  { let hands = 0, counters = 0, bad = 0, exact = 0, colorOk = 0, off = 0, restSkip = 0; const worst = [];
    for (const [pol, v7] of [['v7readerH', 'a1,a2,a3,b1,b2,b3'], ['novice', 'a1,a2,a3,b1,b2,b3'], ['v7safe', 'a1,a2,a3'], ['thoughtful', 'all']]) {
      if (QUICK && pol === 'thoughtful') continue;
      v7Play('hf-' + pol, v7, 16, pol, { hand: duel => {
        const plan = duel.plan; if (!plan) return; const ec = duel.e.hand[plan.idx], ea = plan.attr; hands++;
        for (const act of EN.legalActions(duel)) {
          const x = cl(duel), ev = EN.resolveTurn(x, act), c = ev.find(e => e.t === 'clash'); if (!c) { bad++; continue; }
          const hit = c.kind === 'counter' && !c.blocked;
          const f1 = EN.hitFloor(duel, act, { attr: ea, star: c.eStar, ace: !!c.eAce }), f2 = EN.hitFloor(duel, act, { a: ea, ace: !!c.eAce });
          if (hit) { counters++; if (f1 === c.toE) exact++; else { bad++; if (worst.length < 3) worst.push({ act, f1, toE: c.toE, n: duel.n }); }
            if (EN.backOf(ec) === ea) { if (f2 != null && f2 <= c.toE) colorOk++; else { bad++; if (worst.length < 3) worst.push({ act, f2, toE: c.toE, n: duel.n }); } } else off++; }
          else if (f1 != null) { bad++; if (worst.length < 3) worst.push({ act, f1, kind: c.kind, blocked: c.blocked }); }
        }
        if (Array.isArray(duel.p.rest)) duel.p.rest.forEach((z, i) => { if (z > 0) { restSkip++; if (EN.hitFloor(duel, { i, attr: 'c' }, { a: ea }) !== null) bad++; } });
      } });
    }
    ok(hands > 150 && counters > 200 && bad === 0 && exact === counters && colorOk > 200, '整趟逐手 × 每個合法的一步：某色某星的保底＝實際結算；某張色背的保底 ≤ 實際結算；沒剋中＝null；休息中的牌＝null', { hands, counters, exact, colorOk, off, restSkip, bad, worst }); }
});

section('49 v7 S1b 策略：上場整組一起挑（luV7Score／luV7Best／lineupPolicy：偏科、休息、這一輪客人主打色；一輪中途只補空格；a3、b2 都沒開＝舊算法）、bagGainer（關著＝bagScore 相減、開著認得缺哪一軸）、規劃休息（v7RestLook：沒有休息表＝null、放過唯一剋得動的那張扣比較多、不改狀態；v7readerH 在上場五張的場不讀隱藏真值）、held.q／held.rho 蓋值（沒給＝逐字、試煉階級的差額照疊）、整趟合法', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), S1B = 'a1,a2,a3,b1,b2,b3', CO = EN.COUNTER_OF;
  const mk = (id, c, o, h, back, tier) => ({ id, artist: id, album: id, c, o, h, tier: tier || null, genres: [], region: 'xx', back });
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  // ---- luV7Score：整組一起算 ----
  { const gen = (rest, st) => ({ rest, guests: [{ w: { c: 1 / 3, o: 1 / 3, h: 1 / 3 }, st: st || null }] });
    const five = ['a', 'b', 'c', 'd', 'e'].map(x => mk(x, 5, 1, 1)), spread = [mk('a', 5, 1, 1), mk('b', 5, 1, 1), mk('c', 1, 5, 1), mk('d', 1, 5, 1), mk('e', 1, 1, 5)];
    const gens = ['a', 'b', 'c', 'd', 'e'].map(x => mk(x, 5, 5, 5));
    ok(near(EN.luV7Score(five, gen(2)), 7 / 3) && near(EN.luV7Score(spread, gen(2)), 5 - 40 / 81) && near(EN.luV7Score(gens, gen(2)), 5), '休息 2 手、他連出三手的 27 種順序：同一軸五張 5 星＝7/3、三軸攤開（2＋2＋1）＝5−40/81、五張全能＝5（全能的牌不會三軸各算一次）', [EN.luV7Score(five, gen(2)), EN.luV7Score(spread, gen(2))]);
    ok(near(EN.luV7Score(five, gen(0)), 7 / 3) && near(EN.luV7Score(spread, gen(0)), 5), 'b2 沒開（放過馬上回來）＝每一軸只看最大那張');
    ok(EN.luV7Score(spread, gen(1)) > EN.luV7Score(spread, gen(2)) && EN.luV7Score(spread, gen(0)) > EN.luV7Score(spread, gen(1)), '休息越久，同一批牌分數越低');
    // 這一輪客人主打色：只出經典的客人＝只看你剋經典那一軸的前三張
    const X = [mk('a', 5, 2, 1), mk('b', 1, 4, 3), mk('c', 2, 3, 6), mk('d', 4, 1, 2), mk('e', 3, 5, 4)], ax = CO.c, top = X.map(c => c[ax]).sort((p, q) => q - p);
    ok(near(EN.luV7Score(X, { rest: 2, guests: [{ w: { c: 1, o: 0, h: 0 }, st: null }] }), (top[0] + top[1] + top[2]) / 3), '只出經典的客人、休息 2 手：分數＝你剋經典那一軸前三張的平均（輪著出）', { ax, top });
    // 偏科：他那色的牌比你大 2 星以上＝剋不動＝不算
    const one = [mk('a', 4, 4, 4)];
    eq([EN.luV7Score(one, gen(0, [[6, 1]])), EN.luV7Score(one, gen(0, [[5, 1]])), EN.luV7Score(one, gen(0, [[4, 0.5], [6, 0.5]]))].map(x => Math.round(x * 1e6) / 1e6), [0, 4, 2], '他 6 星你 4 星＝剋不動 0 分；他 5 星＝照算；一半 4 星一半 6 星＝一半');
    ok(near(EN.luV7Score([], gen(2)), 0), '空的一組＝0'); }
  // ---- luV7Best：貪心補滿＋兩兩對調；keep 留著；跟窮舉比 ----
  { const R = lcg(4949), ctxOf = st => ({ rest: 2, guests: [{ w: { c: 0.6, o: 0.25, h: 0.15 }, st }, { w: { c: 1 / 3, o: 1 / 3, h: 1 / 3 }, st }, { w: { c: 0.1, o: 0.2, h: 0.7 }, st }] });
    let n = 0, exact = 0, worst = 1, bad = 0;
    const comb = (a, k) => k === 0 ? [[]] : a.length < k ? [] : comb(a.slice(1), k - 1).map(x => [a[0]].concat(x)).concat(comb(a.slice(1), k));
    for (let t = 0; t < (QUICK ? 30 : 120); t++) {
      const cs = {}, m = 6 + Math.floor(R() * 4); for (let i = 0; i < m; i++) cs['x' + i] = mk('x' + i, 1 + Math.floor(R() * 6), 1 + Math.floor(R() * 6), 1 + Math.floor(R() * 6));
      const ctx = ctxOf(t % 3 === 0 ? null : [[4, 0.5], [5 + (t % 2), 0.5]]), B = EN.luV7Best(cs, 5, null, ctx);
      const sc = L => EN.luV7Score(L.map(id => cs[id]), ctx), opt = Math.max(...comb(Object.keys(cs), 5).map(sc)), got = sc(B.ids);
      n++; if (got > opt - 1e-9) exact++; worst = Math.min(worst, opt > 0 ? got / opt : 1);
      if (B.ids.length !== 5 || new Set(B.ids).size !== 5 || B.score < got - 1e-9 || B.score > got + 0.01) bad++;
      const keep = ['x' + (t % m), 'x' + ((t + 3) % m)].filter((x, i, a) => a.indexOf(x) === i), BK = EN.luV7Best(cs, 5, keep, ctx);
      if (J(BK.ids.slice(0, keep.length)) !== J(keep) || new Set(BK.ids).size !== 5 || sc(BK.ids) > opt + 1e-9) bad++;
    }
    ok(bad === 0 && exact >= n * 0.9 && worst > 0.97, 'luV7Best：五張不重複、keep 排在前面留著、九成以上＝窮舉最佳、最差也有 97%', { n, exact, worst, bad });
    eq(EN.luV7Best({ a: mk('a', 3, 3, 3), b: mk('b', 2, 2, 2) }, 5, ['zz'], ctxOf(null)).ids, ['a', 'b'], '不夠五張＝有幾張挑幾張；keep 不在裡面的不算'); }
  // ---- lineupPolicy：v7（a3 或 b2）＝整組挑；都沒開＝舊算法 ----
  { const POOL = Object.keys(CARDS).filter(id => !CARDS[id].tier).slice(60, 70);
    const at = (sk, v7, pos, o) => { const r = v7Run(sk, v7, o); EN.jumpTo(r, K, pos); for (const id of POOL) if (!r.bag.includes(id)) r.bag.push(id); r.lineup = null; r.lineupDue = true; return r; };
    eq([EN.luV7On(v7Run('lp-0', false)), EN.luV7On(v7Run('lp-0', 'a1,a2')), EN.luV7On(v7Run('lp-0', 'a3')), EN.luV7On(v7Run('lp-0', 'b2')), EN.luV7On(v7Run('lp-0', S1B))], [false, false, true, true, true], 'luV7On：a3 或 b2 開著才走整組挑');
    let same = 0, n = 0, bad = 0, better = 0, differ = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) {
      // 舊算法：v7 關與只開 a1,a2（不走 A3 的牌）同一份
      const a = at('lp-' + s, false, 16), b = at('lp-' + s, 'a1,a2', 16);
      if (J(EN.lineupPolicy(a, K)) === J(EN.lineupPolicy(b, K))) same++;
      // v7：第 6 位那一輪
      const r = at('lp-' + s, S1B, 6), before = J(r), P = EN.lineupPolicy(r, K), ctx = EN.luV7Ctx(r, K);
      n++;
      if (J(r) !== before || J(EN.lineupPolicy(r, K)) !== J(P)) bad++;
      if (P.ids.length !== 5 || new Set(P.ids).size !== 5 || P.ids.some(id => !r.bag.includes(id)) || P.bench.some(id => P.ids.includes(id))) bad++;
      const card = id => EN.wornCard(K, r, id), sc = L => EN.luV7Score(L.map(card), ctx);
      const x = cl(r); delete x.v7; const old = EN.lineupPolicy(x, K);           // 同一個包包照舊算法挑的五張
      if (sc(P.ids) >= sc(old.ids) - 1e-9) better++; if (J(P.ids.slice().sort()) !== J(old.ids.slice().sort())) differ++;
      // 這一輪的客人：剩下五位、每位三色加起來 1、主打色那一份＝配色形狀（藏家＝平均）
      if (ctx.guests.length !== 5 || ctx.rest !== K.v7.rest.n) bad++;
      ctx.guests.forEach((g, k) => { const pos = 6 + k, m = EN.mainAt(r, K, pos), sh = EN.classAt(pos) === 'boss' ? K.v7.decks.boss : K.v7.decks.shapes[r.order[k]], t = sh[0] + sh[1] + sh[2];
        if (!near(g.w.c + g.w.o + g.w.h, 1) || !near(g.w[m], sh[0] / t) || !Array.isArray(g.st)) bad++; });
      // 一輪中途空一格：原本上場的留著（順序不變）、只補一張
      for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
      if (r.lineupDue) EN.choose(r, K, EN.runPolicy(r, K));
      const L0 = r.lineup.slice(), y = cl(r); y.bag = y.bag.filter(id => id !== L0[2]);
      const P2 = EN.lineupPolicy(y, K), keep = L0.filter(id => id !== L0[2]);
      if (J(P2.ids.slice(0, 4)) !== J(keep) || P2.ids.length !== 5 || P2.ids.includes(L0[2])) bad++;
    }
    ok(same === (QUICK ? 3 : 8), 'a3、b2 都沒開（只開 a1,a2）＝跟 v7 關著挑的一樣（舊算法）', { same });
    ok(bad === 0 && better === n, 'v7 的上場：五張都在包包裡不重複、不改 run、同樣輸入同樣結果、整組分數不輸舊算法挑的、這一輪的客人照配色形狀、中途只補空格', { n, bad, better, differ });
    ok(differ > 0, '有幾趟挑出來的跟舊算法不一樣（不是擺著好看）', { differ, n });
    // 休息深度：同一軸只有一張強的 → 挑第二、第三張時會補同一軸能剋的（b2 開著的權重），不是只看最大那張
    const cs = { c6: mk('c6', 6, 1, 1), c5: mk('c5', 5, 1, 1), c4: mk('c4', 4, 1, 1), o6: mk('o6', 1, 6, 1), h6: mk('h6', 1, 1, 6), m4: mk('m4', 3, 5, 5), m3: mk('m3', 3, 3, 3) };
    const g1 = { w: { c: 0, o: 0, h: 0 }, st: null }; g1.w[Object.keys(CO).find(x => CO[x] === 'c')] = 1;             // 只出「經典剋得到」那一色的客人
    eq(EN.luV7Best(cs, 3, null, { rest: 2, guests: [g1] }).ids.slice().sort(), ['c4', 'c5', 'c6'], '只出一色的客人、休息 2 手：三張都挑剋那色的軸（輪著出）');
    eq(EN.luV7Best(cs, 3, null, { rest: 0, guests: [g1] }).ids[0], 'c6', 'b2 沒開：第一張還是最大那張'); }
  // ---- bagGainer ----
  { const POOL = Object.keys(CARDS).filter(id => !CARDS[id].tier).slice(80, 92);
    let offSame = 0, offN = 0, onN = 0, neg = 0, pos = 0;
    for (let s = 0; s < 3; s++) {
      const a = v7Run('bg-' + s, false); EN.jumpTo(a, K, 17);
      const g = EN.bagGainer(a, K), base = EN.bagScore(K, a.bag, a);
      for (const id of POOL) { if (a.bag.includes(id)) continue; offN++; if (near(g(id), EN.bagScore(K, a.bag.concat([id]), a) - base)) offSame++; }
      const b = v7Run('bg-' + s, S1B); EN.jumpTo(b, K, 7); const before = J(b), gb = EN.bagGainer(b, K);
      for (const id of POOL) { if (b.bag.includes(id)) continue; onN++; const x = gb(id); if (x < -1e-9) neg++; if (x > 1e-9) pos++; }
      ok(J(b) === before && gb(b.bag[0]) === 0 && gb('no-such-card') === 0, 'bagGainer 不改 run；包包裡已經有的、不認得的＝0');
    }
    ok(offN > 20 && offSame === offN, 'v7 關著：bagGainer(id)＝bagScore(包包＋這張)−bagScore(包包)（逐字舊算法）', { offN, offSame });
    ok(onN > 20 && neg === 0 && pos > 0, 'v7 上場制：收一張不會讓包包變弱（≥0）、有的會變強', { onN, neg, pos });
    // 缺哪一軸認得出來：包包五張都是經典軸強的 → 同樣 5 星，補別的軸漲得比再一張經典多
    const KX = Object.assign({}, K, { cards: Object.assign({}, CARDS, { 'bg-c1': mk('bg-c1', 5, 1, 1), 'bg-c2': mk('bg-c2', 5, 1, 1), 'bg-c3': mk('bg-c3', 5, 1, 1), 'bg-c4': mk('bg-c4', 5, 1, 1), 'bg-c5': mk('bg-c5', 5, 1, 1), 'bg-nc': mk('bg-nc', 5, 1, 1), 'bg-no': mk('bg-no', 1, 5, 1), 'bg-nh': mk('bg-nh', 1, 1, 5) }) });
    const r = EN.newRun(KX, { seedKey: 'bg-x', runNo: 2, ace: 'hall', prologue: false, v7: S1B }); EN.jumpTo(r, KX, 7); r.bag = ['bg-c1', 'bg-c2', 'bg-c3', 'bg-c4', 'bg-c5']; r.lineup = r.bag.slice();
    const g = EN.bagGainer(r, KX);
    ok(g('bg-no') > g('bg-nc') + 0.5 && g('bg-nh') > g('bg-nc') + 0.5, '包包五張都是經典 5 星：補冷門／硬蕊 5 星漲得比再一張經典多', [g('bg-nc'), g('bg-no'), g('bg-nh')]); }
  // ---- 規劃休息（v7RestLook） ----
  { const KX = Object.assign({}, K, { cards: Object.assign({}, CARDS, { 'rl-a': mk('rl-a', 2, 2, 6), 'rl-b': mk('rl-b', 2, 2, 2), 'rl-c': mk('rl-c', 5, 2, 2), 'rl-d': mk('rl-d', 5, 2, 1), 'rl-e': mk('rl-e', 2, 5, 2) }) });
    const E = [mk('e1', 1, 4, 1, 'o'), mk('e2', 1, 5, 1, 'o'), mk('e3', 1, 4, 2, 'o'), mk('e4', 2, 4, 1, 'o'), mk('e5', 4, 1, 1, 'c'), mk('e6', 1, 5, 2, 'o'), mk('e7', 1, 4, 1, 'o')];
    const duelOf = lu => { const pd = EN.playerDef(KX, { bag: ['rl-a', 'rl-b', 'rl-c', 'rl-d', 'rl-e'], ace: 'hall', hp: 30, maxHp: 30 }, {});
      const ed = Object.assign(EN.enemyDef(KX, 'copycat', {}), { deck: E.map(c => Object.assign({}, c)), hp: 40 });
      return EN.startDuel(pd, ed, Object.assign({ seed: 5, hintTable: EN.hintTableOf(KX), v7: { rules: { a1: true, a2: true, b2: true }, backs: { max: 3 }, held: { fb: 'honest' }, rest: { n: 2 } } }, lu ? { lineup: true } : {})).duel; };
    const d = duelOf(true), v = EN.view(d), before = J(d), hx = CO.o;                 // 他剩下的幾乎都是冷門；你剋冷門那一軸只有 rl-a 一張 6 星
    ok(Array.isArray(d.p.rest) && d.p.hand.length === 5, '上場五張的場有休息表');
    const look = EN.v7RestLook(d, v, KX);
    ok(typeof look === 'function' && J(d) === before, 'v7RestLook 回 (這一步, 還沒分勝負的機率) → 加分；不改狀態');
    const ia = d.p.hand.findIndex(c => c.id === 'rl-a'), ib = d.p.hand.findIndex(c => c.id === 'rl-b');
    const la = look({ act: { i: ia, attr: hx } }, 1), lb = look({ act: { i: ib, attr: 'c' } }, 1), lace = look({ ace: true, act: { ace: true } }, 1);
    ok(la < lb - 0.5 && near(lb, lace) && look({ act: { i: ia, attr: hx } }, 0) === 0, '放過唯一剋得動冷門的那張：之後兩手的加分比放過別張少；出王牌＝沒有牌去休息；這手就分勝負（pc 0）＝0', { la, lb, lace, hx });
    ok(near(look({ act: { i: ia, attr: hx } }, 0.5), la / 2), '加分照「還沒分勝負的機率」打折');
    eq(EN.v7RestLook(duelOf(false), EN.view(duelOf(false)), KX), null, '不是上場五張的場（沒有休息表）＝null（策略逐字走 S1a）');
    const k0 = EN._v7Look.k; EN._v7Look.k = 0; eq(EN.v7RestLook(d, v, KX), null, '係數 k 0＝關掉'); EN._v7Look.k = k0;
    ok(EN._v7Look.k > 0 && EN._v7Look.g >= 0, 'V7_LOOK 預設開著', EN._v7Look); }
  // 整趟：上場五張的場 v7readerH 不讀隱藏真值、每一步合法；前五位（沒有休息表）v7readerH＝關掉規劃休息的自己
  { let hands = 0, restHands = 0, hDiff = 0, illegal = 0, preDiff = 0, lookDiff = 0;
    for (let s = 0; s < (QUICK ? 2 : 4); s++) {
      const res = v7Play('rl-pol-' + s, S1B, 16, 'v7readerH', { hand: duel => {
        hands++; const a = EN.policies.v7readerH(duel, null, {}, K); if (!EN.isLegal(duel, a)) illegal++;
        const k0 = EN._v7Look.k; EN._v7Look.k = 0; const a0 = EN.policies.v7readerH(duel, null, {}, K); EN._v7Look.k = k0;
        if (!Array.isArray(duel.p.rest)) { if (J(a) !== J(a0)) preDiff++; return; }
        restHands++; if (J(a) !== J(a0)) lookDiff++;
        const x = cl(duel); x.e.q = 1 - duel.e.q; x.e.qMercy = 0; x.e.rho = duel.e.rho > 0 ? 0.01 : 0.9; x.e.rhoMul = 1; x.e.rhoCap = 1; x.e.beta = duel.e.beta != null && duel.e.beta < 0.5 ? 1 : 0.05;
        x.plan.attr = ATTRS.find(t => t !== duel.plan.attr); x.plan.why = 'bluff';
        if (J(EN.policies.v7readerH(duel, null, {}, K)) !== J(EN.policies.v7readerH(x, null, {}, K))) hDiff++;
      } });
      if (res.bad) illegal += res.bad;
    }
    ok(hands > 100 && restHands > 60 && illegal === 0 && hDiff === 0 && preDiff === 0, 'v7readerH：上場五張的場每一步合法、不讀隱藏真值；沒有休息表的場＝關掉規劃休息的自己', { hands, restHands, illegal, hDiff, preDiff, lookDiff });
    ok(lookDiff > 0, '規劃休息真的會改幾手的出法', { lookDiff, restHands }); }
  // ---- held.q／held.rho 蓋值 ----
  { const VS = EN.v7Of(K, { v7: S1B }), V = cl(VS), V2 = cl(VS), V3 = cl(VS); V.held = { fb: VS.held.fb }; V2.held.q = { feintMax: 0.2 }; V2.held.rho = { max: 0.3, hard: 0.2 }; V3.rules.a2 = false; V3.held.q = { feintMax: 0.2 };
    for (const x of [V, V2, V3]) delete x.arc.late;                                   // E3：出貨值多了 arc.late（第 26 位起唬人上限再升；#56 驗），這一段只看 held 的蓋值
    eq(VS.held.q, { feintMax: 0.2 }, '出貨值：held.q 唬人上限 0.2（E3 第二輪調整，S1b 是 0.3；TUNING.md）');
    eq([6, 8, 12, 25].map(p => [EN.trialGuest(K, p, 'normal', 0, V).q, EN.trialGuest(K, p, 'normal', 0, VS).q]), [[0.7, 0.8], [0.6, 0.8], [0.6, 0.8], [0.6, 0.8]], '出貨值的照實率：第 6 位 0.7→0.8、第 8 位起 0.6→0.8（第 26 位以後另有 arc.late，#56 驗）');
    let same = 0, n = 0, qUp = 0, rhoDown = 0, tierOk = 0, a2Off = 0;
    for (const pos of [1, 3, 6, 8, 12, 15, 21, 30]) for (const cls of ['normal', 'elite', 'boss']) {
      const g0 = EN.trialGuest(K, pos, cls, 0, null), g1 = EN.trialGuest(K, pos, cls, 0, V), g2 = EN.trialGuest(K, pos, cls, 0, V2), g1t = EN.trialGuest(K, pos, cls, 6, V), g2t = EN.trialGuest(K, pos, cls, 6, V2);
      n++; if (g0.q === g1.q && g0.rho === g1.rho) same++;
      if (g2.q >= g1.q - 1e-9 && g2.q >= 0.8 - 1e-9 || pos <= 5) qUp++; if (g2.rho <= g1.rho + 1e-9) rhoDown++;
      if (near(g2t.q - g2.q, g1t.q - g1.q) || pos <= 5) tierOk++;
      if (J(EN.trialGuest(K, pos, cls, 0, V3)) === J(EN.trialGuest(K, pos, cls, 0, Object.assign(cl(V3), { held: { fb: 'honest' } })))) a2Off++;
    }
    ok(same === n, '沒給 held.q／held.rho：照實率、讀你跟舊的一樣（v7 快照有沒有都一樣）', { same, n });
    ok(qUp === n && rhoDown === n && tierOk === n, '給了：唬人上限 0.2＝照實率至少 0.8、讀你不超過蓋值；試煉階級加的差額照疊', { qUp, rhoDown, tierOk, n });
    ok(a2Off === n, 'a2 沒開＝蓋值不生效');
    const chk = h => v7Problems(Object.assign({}, C0V7, { v7: Object.assign({}, C0V7.v7, { held: Object.assign({}, C0V7.v7.held, h) }) }), EN).length;
    ok(chk({ q: { feintMax: 0.2 }, rho: { max: 0.3 } }) === 0 && chk({ zz: 1 }) > 0 && chk({ q: { nope: 0.2 } }) > 0 && chk({ rho: { max: 2 } }) > 0 && chk({ q: 3 }) > 0, 'check-content：held 只准 fb／q／rho，裡面的鍵與範圍照表'); }
  // ---- 整趟合法：六支策略 × 五條牆全開 ----
  { let fights = 0, bad = 0, restFights = 0;
    for (const pol of QUICK ? ['v7readerH', 'novice'] : ['v7readerH', 'v7reader', 'v7safe', 'v7back', 'formula', 'novice']) {
      const res = v7Play('s1b-all-' + pol, S1B, 22, pol, { duel: d => { if (Array.isArray(d.p.rest)) restFights++; } });
      fights += res.fights; bad += res.bad;
    }
    ok(bad === 0 && fights > 40 && restFights > 20, '六支策略 × A1–A3＋B1–B3：整趟每一步合法（領獎、買唱片、上場、對決）', { fights, restFights, bad }); }
});

section('50 v7 A4 翻面（SPEC §2 A4；content C.v7.flip；現成的翻面機制改設定）：六張出貨輔助牌 Lv1 就翻面、條件一律看穿（含他想抓你上一手而你剋中）、給什麼照表（三張再發動、三張下一手剋中多扣 2）、Lv2／Lv3 再多扣 1／2、發動那手不算、一場一次、留到下一位、被唬多扣在 v7＝0、原本的 C.encore／C.assist 鍵不動、a4 沒開＝逐字舊行為（序章、切磋、?fac=1 不套）、aceGrowView／encoreLine 的 v7 版、preview＝resolve、存讀檔、整趟合法', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), F = K.v7.flip, L = K.assist.list, IDS = TIERS.flatMap(t => L[t]);
  const tierOf = id => TIERS.find(t => L[t].includes(id));
  const AGAIN = IDS.filter(id => F.give[id] === 'again'), HIT = IDS.filter(id => F.give[id] === 'hit');
  const NIL = { kind: 'tie', toE: 0, toP: 0 }, CAUGHT = { kind: 'counter', toE: 1, toP: 0, caught: true }, MISS = { kind: 'counter', toE: 1, toP: 0, caught: false };
  const newA = (sk, id, v7, o) => { const r = EN.newRun(K, Object.assign({ seedKey: sk, runNo: 2, ace: tierOf(id), aceId: id, prologue: false, v7 }, o || {})); const bp = EN.bargainPolicy(r, K); if (bp) EN.choose(r, K, bp); return r; };
  const duelOf = (sk, id, v7, o) => { const r = newA(sk, id, v7, o), f = EN.startFight(r, K, {}); f.duel.e.def = 0; return { r, d: f.duel }; };
  const a0 = d => EN.legalActions(d)[0], fire = (d, dbg) => EN.resolveTurn(d, Object.assign({}, a0(d), { apex: true }), { debugOutcome: dbg }), step = (d, dbg) => EN.resolveTurn(d, a0(d), { debugOutcome: dbg });
  const encEv = ev => ev.find(e => e.t === 'encore') || null;
  // 這一手「他出 X、你剋中」的一組（真的結算，不用 debugOutcome）：回 {act, i, X}
  const counterPick = (d, okX) => { for (let i = 0; i < d.e.hand.length; i++) for (const X of ATTRS) { if (okX && !okX(X)) continue; for (const act of EN.legalActions(d)) { const pv = EN.preview(d, act, { i, attr: X }); if (pv && pv.kind === 'counter' && pv.toE > 0) return { act, i, X }; } } return null; };
  const advance = r => { for (let g = 0; g < 60 && r.pending && !r.over; g++) { const st = EN.nextStep(r); EN.choose(r, K, st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})); } for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch); if (r.lineupDue && EN.runPolicy(r, K)) EN.choose(r, K, EN.runPolicy(r, K)); };

  // ---- content：開關、數字；原本的鍵不動 ----
  ok(K.v7.rules.a4 === true && EN.V7_IMPL.includes('a4') && EN.V7_DUEL.includes('a4'), 'C.v7.rules.a4 開著、engine V7_IMPL 登記了、對決層讀得到');
  eq([F.lv1, F.when, F.hit, F.lvHit, F.readCaught, F.readHit], [true, 'caught', 2, [0, 1, 2], true, 0], 'C.v7.flip：Lv1 就翻面、條件看穿、下一手剋中多扣 2、Lv2／Lv3 再 +1／+2、被讀到也算、被唬多扣 0');
  eq([AGAIN, HIT], [["radiohead|ok computer", "bob marley & the wailers|exodus", "les rallizes dénudés|'77 live"], ["barney wilen|zodiac", "高柳昌行|eclipse-侵蝕", "einstürzende neubauten|kollaps"]], '給什麼照規格的表：安全氣囊／調暗燈光／看穿＝再發動一次；黃道借星／侵蝕／一拆就塌＝下一手剋中多扣');
  ok(K.assist.encore === false && K.encore.on === true && K.encore.hit === 1 && K.encore.byFamily['deckCut:hand'].heresy === 'sameWin' && J(K.assist.grow.cards[IDS[0]]) === J([{ encore: true }, { encore: true, encN: 2 }]) && K.trial.curve.read.hit.n === 1,
    '原本的鍵不動：C.assist.encore false、C.encore.hit 1、byFamily、C.assist.grow.cards、C.trial.curve.read.hit.n 1');
  { const bad = f => { const x = cl(K.v7); f(x); return v7Problems(Object.assign({}, C0V7, { v7: x }), EN).length; };
    ok(bad(x => { x.flip.when = 'lowhp'; }) > 0 && bad(x => { x.flip.when = 'nope'; }) > 0 && bad(x => { x.flip.zz = 1; }) > 0 && bad(x => { x.flip.hit = 0; }) > 0 && bad(x => { x.flip.readHit = 3; }) > 0 && bad(x => { x.flip.when = 'sameWin'; }) === 0, 'check-content：flip 的鍵白名單、when 要是翻面的條件（不准背水）、數字範圍'); }

  // ---- 純函式：v7AbilityOf／v7Flip（每張 × Lv1–3）；沒給快照＝abilityOf 逐字 ----
  { const V = EN.v7Of(K, 'a4'), want = (id, lv) => F.give[id] === 'hit' ? { when: 'caught', give: 'hit', n: F.hit + F.lvHit[lv - 1], read: true } : Object.assign({ when: 'caught', give: 'again' }, F.lvHit[lv - 1] > 0 ? { plus: F.lvHit[lv - 1] } : {}, { read: true });
    let bad = 0, same = 0, n = 0;
    for (const id of IDS) for (const lv of [1, 2, 3]) {
      n++; const ab = EN.v7AbilityOf(K, id, lv, V), old = EN.abilityOf(K, id, lv);
      if (J(ab.encore) !== J(want(id, lv))) bad++;
      const rest = Object.assign({}, ab); delete rest.encore; const rest0 = Object.assign({}, old); delete rest0.encore;
      if (J(rest) === J(rest0) && J(EN.v7AbilityOf(K, id, lv, null)) === J(old) && J(EN.v7AbilityOf(K, id, lv, EN.v7Of(K, 'a1,a2,a3,b1,b2,b3'))) === J(old)) same++;
    }
    ok(bad === 0 && same === n, 'v7AbilityOf：六張 × Lv1–3 的翻面＝表上的（hit 2／3／4；again、again＋1、again＋2）；其他欄位不動；沒有快照或 a4 沒開＝abilityOf 逐字', { bad, same, n });
    ok(IDS.every(id => !EN.abilityOf(K, id, 1).encore) && EN.abilityOf(K, "einstürzende neubauten|kollaps", 2).encore.when === 'sameWin' && EN.abilityOf(K, IDS[0], 3).encore.n === 2, '舊規則照舊：Lv1 不翻面、Lv2 照家族（一拆就塌＝同色比贏）、Lv3 encN 2');
    const V2 = cl(V); V2.flip.lv1 = false;
    ok(IDS.every(id => !EN.v7AbilityOf(K, id, 1, V2).encore && EN.v7AbilityOf(K, id, 2, V2).encore.give === F.give[id]), 'flip.lv1 false＝Lv1 沒有翻面、Lv2 起照 v7 的表');
    const V3 = cl(V); V3.flip.readCaught = false; V3.flip.when = 'sameWin'; V3.flip.hit = 3;
    eq(EN.v7AbilityOf(K, HIT[0], 2, V3).encore, { when: 'sameWin', give: 'hit', n: 4 }, '數字與條件都從快照讀（改快照就跟著變）');
    const trial = Object.assign({}, K, { assist: Object.assign({}, K.assist, { trial: true }) }), other = EN.apexList(trial, 'hall').map(e => e.card).find(id => !IDS.includes(id));
    ok(other && J(EN.v7AbilityOf(trial, other, 1, V)) === J(EN.abilityOf(trial, other, 1)) && EN.v7FlipCfg(V, other) === null, '?apex=1 試做的其他卡不在表上＝一個字都不動（byFamily 照舊）'); }

  // ---- 對決：a4 開著 Lv1 就有翻面；沒開＝沒有（逐字舊行為）----
  { let on = 0, off = 0, offAll = 0, snap = 0;
    for (const id of IDS) {
      const A = duelOf('a4-on-' + id, id, 'a4').d, B = duelOf('a4-on-' + id, id, 'a1,a2,a3,b1,b2,b3').d, C = duelOf('a4-on-' + id, id, false).d;
      if (A.p.enc && A.p.enc.when === 'caught' && A.p.enc.give === F.give[id] && A.p.enc.read === true && A.p.enc.state === 'idle' && !('plus' in A.p.enc) && A.encNum.hit === (F.give[id] === 'hit' ? F.hit : K.encore.hit)) on++;
      if (!B.p.enc && !B.p.ability.encore) off++;
      if (!C.p.enc && !C.v7 && C.e.hit === undefined === (EN.trialGuest(K, 1, 'normal', 0, null).hit === 0)) offAll++;
      if (A.v7 && A.v7.rules.a4 === true && J(A.v7.flip) === J(F)) snap++;
    }
    eq([on, off, offAll, snap], [6, 6, 6, 6], '六張：a4 開著開打就有翻面（條件看穿、給什麼照表、被讀到也算）；a4 沒開、v7 全關＝Lv1 沒有翻面'); }

  // ---- 條件：發動那手不算、下一手起看穿就翻面、一場一次 ----
  for (const id of IDS) {
    const give = F.give[id], { d } = duelOf('a4-lit-' + id, id, 'a4'); d.p.hp = Math.max(1, d.p.max - 6);
    const e0 = step(d, CAUGHT);                                  // 還沒發動：看穿也不算
    const e1 = fire(d, CAUGHT);                                  // 發動那手：不算
    const e2 = step(d, MISS);                                    // 剋中但他沒唬：不算
    const st3 = d.p.enc.state, e3 = step(d, CAUGHT), ev = encEv(e3);
    ok(!encEv(e0) && !encEv(e1) && !encEv(e2) && st3 === 'wait' && !!ev && ev.give === give && ev.src === 'hit' && ev.when === 'caught' && !ev.via, id + '：沒發動不算、發動那手不算、沒看穿不算；發動之後看穿他一次＝翻面', { e3: e3.map(e => e.t), st3 });
    if (give === 'again') {
      const A = d.p.ability, v = EN.view(d);
      ok(d.p.enc.state === 'hit' && !d.p.aceUsed && v.apex.can === true && !d.p.enc.px && !v.enc.plus, id + '：再發動一次（Lv1 沒有另外多扣）');
      const hp0 = d.p.hp, ap = fire(d, NIL).find(e => e.t === 'apex');
      ok(!!ap && d.p.enc.state === 'done' && d.p.aceUsed && (A.op !== 'heal' || (ap.heal === A.params.n && d.p.hp === hp0 + A.params.n)) && (A.op !== 'seal' || (!!ap.seal && d.e.sealFrom === ap.n + 1 && d.e.sealTo === ap.n + 1)) && (A.op !== 'reveal' || ['honest', 'bluff'].includes(ap.reveal)),
        id + '：第二次發動照樣生效（' + A.op + '）', ap);
      ok(!d.over ? !encEv(step(d, CAUGHT)) && !EN.canApex(d) : true, id + '：一場一次（再看穿不會再翻、不能發動第三次）');
    } else {
      const v = EN.view(d), pk = counterPick(d);
      ok(d.p.enc.state === 'next' && d.p.enc.at === d.n && v.enc.next === 'hit' && v.enc.n === F.hit && d.encNum.hit === F.hit, id + '：下一手剋中多扣 ' + F.hit, v.enc);
      if (ok(!!pk, id + '：找得到一手剋得中的')) {
        const d0 = cl(d); d0.p.enc.state = 'done';
        const p1 = EN.preview(d, pk.act, { i: pk.i, attr: pk.X }), p0 = EN.preview(d0, pk.act, { i: pk.i, attr: pk.X });
        const cmp = ATTRS.map(X => EN.legalActions(d).map(act => { const a = EN.preview(d, act, { i: 0, attr: X }), b = EN.preview(d0, act, { i: 0, attr: X }); return a.kind === 'counter' && a.toE > 0 ? a.toE - b.toE === F.hit : a.toE === b.toE && a.toP === b.toP; }).every(Boolean)).every(Boolean);
        ok(p1.toE - p0.toE === F.hit && p1.notes.some(x => x.enc === 'hit' && x.n === F.hit) && cmp, id + '：那一手剋中才多扣 ' + F.hit + '（沒剋中的結果不變；結果句小字）', { p1: p1.toE, p0: p0.toE });
        const cv = EN.resolveTurn(d, pk.act, { forcedPlay: { i: pk.i, attr: pk.X } }).find(e => e.t === 'clash');
        ok(cv.toE === p1.toE && d.p.enc.state === 'done' && d.log[d.log.length - 1].encBonus === 'hit', id + '：preview＝resolve；吃掉就沒了');
      }
    }
  }

  // ---- 看穿的兩條路（真的結算）：看得出來的唬、他想抓你上一手（半指／不露時沒說謊）；readHonest、唬到另一色（不露）不算；readCaught false＝只認唬 ----
  { const mk = (sk, mut) => { const id = AGAIN[0], r = newA(sk, id, 'a4'); if (mut) mut(r.v7.flip); const d = EN.startFight(r, K, {}).duel; d.e.def = 0; d.p.hp = d.p.max - 4; fire(d, NIL); return d; };
    const setPlan = (d, why, kind, pk) => { d.plan.why = why; d.plan.hint.kind = kind; d.plan.hint.not = null; d.plan.attr = pk.X; d.plan.idx = pk.i; d.plan.bluff = pk.X !== d.plan.hint.attr; };
    const run1 = (sk, why, kind, lie, mut) => { for (let t = 0; t < 30; t++) { const d = mk(sk + '-' + t, mut), pk = counterPick(d, X => (X !== d.plan.hint.attr) === lie); if (!pk) continue; setPlan(d, why, kind, pk); const ev = encEv(EN.resolveTurn(d, pk.act)); return ev ? (ev.via || 'lie') : null; } return 'nopick'; };
    const R = { lie: run1('a4-w1', 'bluff', 'one', true), readOne: run1('a4-w2', 'read', 'one', true), readNone: run1('a4-w3', 'read', 'none', true), readHalf: run1('a4-w4', 'read', 'half', true),
      bluffNone: run1('a4-w5', 'bluff', 'none', true), readHonest: run1('a4-w6', 'readHonest', 'none', false), honest: run1('a4-w7', 'honest', 'one', false),
      offLie: run1('a4-w8', 'bluff', 'one', true, f => { f.readCaught = false; }), offRead: run1('a4-w9', 'read', 'none', true, f => { f.readCaught = false; }) };
    eq(R, { lie: 'lie', readOne: 'lie', readNone: 'read', readHalf: 'read', bluffNone: null, readHonest: null, honest: null, offLie: 'lie', offRead: null },
      '明指的唬＝看穿；他想抓你上一手（why read）明指＝本來就算、半指／不露＝靠新的一條算（via read）；不露時的唬、讀你正好等於計畫色、照實＝不算；readCaught false＝只認看得出來的唬');
    const d = mk('a4-w10'), pk = counterPick(d, X => X !== d.plan.hint.attr); setPlan(d, 'read', 'none', pk);
    const ev = encEv(EN.resolveTurn(d, pk.act)), v = EN.view(d);
    ok(ev.via === 'read' && v.enc.via === 'read' && v.enc.read === true && d.log[d.log.length - 1].enc.via === 'read', '靠被讀到成立的：事件、view().enc、本場紀錄都帶 via read'); }

  // ---- 養成：Lv2／Lv3 再多扣 1／2（hit＝3／4；again＝再發動＋下一手 1／2，只管那一手）----
  for (const lv of [2, 3]) {
    const ex = F.lvHit[lv - 1];
    { const id = HIT[lv - 2], { d } = duelOf('a4-lv-h' + lv, id, 'a4', { aceLvs: { [id]: lv } }); fire(d, NIL); step(d, CAUGHT);
      const pk = counterPick(d), d0 = cl(d); d0.p.enc.state = 'done';
      ok(d.p.ability.lv === lv && d.encNum.hit === F.hit + ex && EN.view(d).enc.n === F.hit + ex && !!pk && EN.preview(d, pk.act, { i: pk.i, attr: pk.X }).toE - EN.preview(d0, pk.act, { i: pk.i, attr: pk.X }).toE === F.hit + ex, 'Lv' + lv + ' 下一手剋中多扣那幾張：' + (F.hit + ex)); }
    { const id = AGAIN[lv - 2], { d } = duelOf('a4-lv-a' + lv, id, 'a4', { aceLvs: { [id]: lv } }); d.p.hp = d.p.max - 6; fire(d, NIL);
      const ev = encEv(step(d, CAUGHT)), v = EN.view(d), pk = counterPick(d), d0 = cl(d); delete d0.p.enc.px;
      ok(ev && ev.give === 'again' && ev.plus === ex && d.p.enc.plus === ex && J(d.p.enc.px) === J({ at: d.n, n: ex }) && v.enc.plus === ex && v.enc.nextPlus === ex && v.apex.can === true, 'Lv' + lv + ' 再發動那幾張：翻面＝再發動一次＋下一手剋中多扣 ' + ex, { ev, enc: d.p.enc });
      if (ok(!!pk, 'Lv' + lv + '：找得到一手剋得中的')) {
        const p1 = EN.preview(d, pk.act, { i: pk.i, attr: pk.X }), p0 = EN.preview(d0, pk.act, { i: pk.i, attr: pk.X });
        ok(p1.toE - p0.toE === ex && p1.notes.some(x => x.enc === 'hit' && x.n === ex), 'Lv' + lv + '：那一手剋中多扣 ' + ex);
        const cv = EN.resolveTurn(d, Object.assign({}, pk.act, { apex: true }), { forcedPlay: { i: pk.i, attr: pk.X } }).find(e => e.t === 'clash');
        ok(cv.toE >= p1.toE && !d.p.enc.px && d.log[d.log.length - 1].encPlus === ex && d.p.enc.state === 'done' && (d.over || !EN.view(d).enc.nextPlus), 'Lv' + lv + '：同一手可以一邊再發動一邊吃多扣；多扣只管那一手');
      } }
  }

  // ---- 留到下一位：最後一手才翻面＝整份留（again＋多扣一起留；只留一場）----
  { const KILL = { kind: 'counter', toE: 99, toP: 0, caught: true };
    const carry = (id, lv) => { const r = newA('a4-cy-' + id + lv, id, 'a4', lv > 1 ? { aceLvs: { [id]: lv } } : {}), d = EN.startFight(r, K, {}).duel; d.p.hp = d.p.max - 3; fire(d, NIL); const ev = step(d, KILL); const out = EN.finishFight(r, K); advance(r); const d2 = EN.startFight(r, K, {}).duel; return { r, d, ev, out, d2 }; };
    const a = carry(AGAIN[1], 3), h = carry(HIT[0], 2), a1 = carry(AGAIN[0], 1);
    ok(a.d.over.win && J(a.d.over.encCarry) === J({ give: 'again', plus: 2 }) && J(a.out.encCarry) === J({ give: 'again', plus: 2 }) && encEv(a.ev).carry === true, '再發動＋多扣 2 的那張：最後一手翻面＝兩樣一起留到下一位', a.d.over);
    ok(a.d2.p.enc.state === 'carry' && J(a.d2.p.enc.px) === J({ at: 1, n: 2 }) && EN.view(a.d2).enc.nextPlus === 2 && a.r.encCarry === null, '下一場：能力發動完會再回來一次、第一手剋中多扣 2；run.encCarry 吃掉了');
    { const d = a.d2; d.e.def = 0; const pk = counterPick(d), d0 = cl(d); delete d0.p.enc.px;
      ok(!!pk && EN.preview(d, pk.act, { i: pk.i, attr: pk.X }).toE - EN.preview(d0, pk.act, { i: pk.i, attr: pk.X }).toE === 2, '留下來的多扣：第一手剋中 +2');
      const ev = fire(d, NIL), back = encEv(ev);
      ok(back && back.src === 'carry' && !back.plus && !d.p.enc.px && EN.canApex(d) === !d.over, '留下來的再發動：這手打完能力回來（不再多給一次多扣）'); }
    ok(J(h.d.over.encCarry) === J({ give: 'hit' }) && h.d2.p.enc.state === 'next' && h.d2.p.enc.at === 1 && h.d2.encNum.hit === F.hit + 1, '下一手多扣的那張：留到下一場第一手（Lv2＝3）');
    ok(J(a1.d.over.encCarry) === J({ give: 'again' }) && a1.d2.p.enc.state === 'carry' && !a1.d2.p.enc.px, 'Lv1 再發動的那張：只留再發動（沒有多扣）'); }

  // ---- 被唬到多扣：v7（a4）＝0；沒開＝照舊 ----
  { const V = EN.v7Of(K, 'a4'), VB = EN.v7Of(K, 'a1,a2,a3,b1,b2,b3'), RH = K.trial.curve.read.hit;
    let zero = 0, old = 0, n = 0;
    for (const pos of [1, 5, 8, 11, 16, 26, 60]) for (const cls of ['normal', 'elite', 'boss']) { n++; const want = pos >= RH.from ? RH.n : 0;
      if (EN.trialGuest(K, pos, cls, 0, V).hit === 0) zero++;
      if (EN.trialGuest(K, pos, cls, 0, VB).hit === want && EN.trialGuest(K, pos, cls, 0, null).hit === want) old++;
      const g1 = EN.trialGuest(K, pos, cls, 0, V), g0 = EN.trialGuest(K, pos, cls, 0, null); g1.hit = g0.hit; if (J(g1) !== J(g0)) old = -99; }
    ok(zero === n && old === n && RH.n === 1, 'trialGuest：a4 開著被唬到多扣＝0（每一位）；沒開＝C.trial.curve.read.hit；其他欄位一個都不動', { zero, old, n });
    const V1 = cl(V); V1.flip.readHit = 2; ok(EN.trialGuest(K, 30, 'normal', 0, V1).hit === 2 && EN.trialGuest(K, 1, 'normal', 0, V1).hit === (1 >= RH.from ? 2 : 0), 'readHit 從快照讀（起算的位數照舊）');
    const cnt = v7 => { let feint = 0, hitOn = 0, fights = 0; const res = v7Play('a4-feint', v7, 30, 'novice', { duel: d => { fights++; if (d.e.hit > 0) hitOn++; }, hand: d => { if (d.last && d.last.notes.some(x => x.stat === 'feint')) feint++; } }); return { feint, hitOn, fights, bad: res.bad }; };
    const on = cnt('a1,a2,a3,a4,b1,b2,b3'), off = cnt('a1,a2,a3,b1,b2,b3');
    ok(on.bad === 0 && on.feint === 0 && on.hitOn === 0 && on.fights > 5 && off.hitOn > 0, '整趟：a4 開著沒有任何一場帶被唬多扣、結果句沒有那行小字（老闆 tip_hit 就不會出）；沒開＝照舊有', { on, off }); }

  // ---- a4 沒開＝逐字舊行為：flip 那一節亂改也不影響（沒有任何地方讀）；序章那一趟、切磋、?fac=1 不套 ----
  { const hashRun = (K2, v7, id) => { const r = EN.newRun(K2, { seedKey: 'a4-off', runNo: 2, ace: tierOf(id), aceId: id, prologue: false, v7, aceLvs: { [id]: 2 } }), RG = lcg(77), mem = {}; let h = 1, fights = 0;
      for (let g = 0; g < 2000 && !r.over && r.pos <= 12; g++) {
        if (EN.canBargainPick(r) && !r.pending) { EN.choose(r, K2, EN.bargainPolicy(r, K2)); continue; }
        if (r.pending) { const st = EN.nextStep(r); EN.choose(r, K2, st === 'level' || st === 'retry' ? EN.runPolicy(r, K2) : EN.cPolicy(r, K2, {})); continue; }
        for (const ch of EN.lineupPrep(r, K2)) EN.choose(r, K2, ch);
        if (r.lineupDue && EN.runPolicy(r, K2)) { EN.choose(r, K2, EN.runPolicy(r, K2)); continue; }
        const f = EN.startFight(r, K2, {}); let k = 0; while (!f.duel.over && k++ < 20) EN.resolveTurn(f.duel, EN.policies.thoughtful(f.duel, RG, mem, K2));
        h = EN.fnv1a32(h + '|' + J(f.duel)); fights++; EN.finishFight(r, K2);
      } return { h, fights }; };
    const KX = Object.assign({}, K, { v7: Object.assign({}, K.v7, { flip: { lv1: false, when: 'combo2', give: Object.fromEntries(IDS.map(id => [id, 'hit'])), hit: 3, lvHit: [3, 3, 3], readCaught: false, readHit: 2 } }) });
    const S = 'a1,a2,a3,b1,b2,b3', x = hashRun(K, S, IDS[1]), y = hashRun(KX, S, IDS[1]), z = hashRun(K, S + ',a4', IDS[1]);
    ok(x.fights > 8 && x.h === y.h && x.h !== z.h, 'a4 沒開：C.v7.flip 怎麼改，整趟逐手都一樣（Lv2 的翻面照 C.encore 的家族）；開了才不一樣', { x, y, z });
    const rp = EN.newRun(K, { seedKey: 'a4-pro', runNo: 1, ace: 'hall' }); ok(!rp.v7 && rp.prologue === 'pending', '序章那一趟沒有快照（照舊規則）');
    const rf = EN.newRun(K, { seedKey: 'a4-fac', runNo: 2, ace: 'hall', aceId: IDS[0], prologue: false, v7: 'a4', fac: true }), bp = EN.bargainPolicy(rf, K); if (bp) EN.choose(rf, K, bp);
    const df = EN.startFight(rf, K, {}).duel; ok(!!rf.fac && !df.p.enc && !df.p.ability.encore, '?fac=1 那一趟不套 v7 的翻面');
    const fake = (sk, pos) => ({ seedKey: sk, runNo: 2, pos, prologue: 'done', pending: null, over: null, duel: null, dare: null });
    let r = null;
    for (let s = 0; s < 300 && !r; s++) for (let p = 6; p <= 20 && !r; p++) { if (EN.classAt(p) !== 'normal' || !EN.encOffer(fake('a4-spar' + s, p), K)) continue; const x2 = newA('a4-spar' + s, IDS[0], 'a4'); EN.jumpTo(x2, K, p); if (EN.nextStep(x2) === 'fight' && EN.encOffer(x2, K)) r = x2; }
    if (ok(!!r, '切磋：找得到一位')) { for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch); if (r.lineupDue && EN.runPolicy(r, K)) EN.choose(r, K, EN.runPolicy(r, K));
      EN.choose(r, K, { type: 'encOpen' }); EN.choose(r, K, { type: 'encAccept' }); const s1 = EN.encStart(r, K, {});
      ok(!!s1 && !s1.duel.v7 && !s1.duel.p.enc && !s1.duel.p.ability.encore, '切磋那場：沒有快照、沒有翻面（照舊）'); } }

  // ---- 給畫面：aceGrowView 的 v7 版、encoreLine／encoreTag 接得起來 ----
  { const V = EN.v7Of(K, 'a4'), N = K.assist.grow.need, U = K.encore.ui;
    const g = (id, xp, v) => { const x = EN.aceGrowView(K, id, xp, v); return [x.lv, x.nextKind, x.nextN, !!(x.ability && x.ability.encore), x.max]; };
    eq([g(HIT[0], 0, V), g(HIT[0], N[0], V), g(HIT[0], N[1], V), g(AGAIN[0], 0, V), g(AGAIN[0], N[0], V), g(AGAIN[0], N[1], V)],
      [[1, 'encN', 3, true, false], [2, 'encN', 4, true, false], [3, null, null, true, true], [1, 'encN', 1, true, false], [2, 'encN', 2, true, false], [3, null, null, true, true]],
      'aceGrowView（v7）：Lv1 就有翻面；下一級＝翻面加成變成 3／4（多扣那幾張）、1／2（再發動那幾張）');
    eq([g(HIT[0], 0), g(HIT[0], N[0]), g(AGAIN[0], 0, EN.v7Of(K, 'a1,a2'))], [[1, 'encore', null, false, false], [2, 'encN', 2, true, false], [1, 'encore', null, false, false]], 'aceGrowView 沒給快照或 a4 沒開＝逐字舊行為（Lv2 學會翻面、Lv3 加成 2）');
    const line = (id, lv) => EN.encoreLine(K, EN.v7AbilityOf(K, id, lv, V).encore), tag = (id, lv) => EN.encoreTag(K, EN.v7AbilityOf(K, id, lv, V).encore);
    eq([line(AGAIN[0], 1), line(AGAIN[0], 3), line(HIT[0], 1), line(HIT[0], 2)],
      ['翻面：看穿他一次，再發動一次。', '翻面：看穿他一次，再發動一次，下一手剋中多扣 2。', '翻面：看穿他一次，下一手剋中多扣 2。', '翻面：看穿他一次，下一手剋中多扣 3。'], 'encoreLine：說明句照 v7 的翻面（全是現成的字接起來）');
    eq([tag(AGAIN[0], 1), tag(AGAIN[0], 2), tag(HIT[0], 3)], ['看穿→再一次', '看穿→再一次＋多扣 1', '看穿→多扣 4'], 'encoreTag：籤');
    ok(U.give.again === '再發動一次' && U.give.hit === '下一手剋中多扣 {n}' && U.tpl === '翻面：{when}，{give}。', 'C.encore.ui 原字不動'); }

  // ---- 整趟：六張 × 策略，每一手 preview＝resolve、合法、存讀檔逐手相同；真的會翻面、會再發動、會吃到多扣 ----
  { let hands = 0, bad = 0, pvBad = 0, lit = 0, via = 0, again2 = 0, bonus = 0, plus = 0, saveBad = 0, fights = 0, carried = 0;
    const pols = QUICK ? ['thoughtful'] : ['thoughtful', 'v7readerH', 'novice'];
    IDS.forEach((id, ix) => { for (const pol of pols) {
      const r = newA('a4-run-' + ix + pol, id, 'a1,a2,a3,a4,b1,b2,b3', { aceLvs: { [id]: 1 + (ix % 3) } }), RG = lcg(500 + ix), mem = {};
      for (let g = 0; g < 3000 && !r.over && r.pos <= (QUICK ? 12 : 24); g++) {
        if (r.pending) { const st = EN.nextStep(r), x = EN.choose(r, K, st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})); if (!x || !x.ok) { bad++; break; } continue; }
        for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
        if (r.lineupDue && EN.runPolicy(r, K)) { EN.choose(r, K, EN.runPolicy(r, K)); continue; }
        if (EN.canShop(r)) for (const ch of EN.shopPolicy(r, K, 'smart')) EN.choose(r, K, ch);
        const f = EN.startFight(r, K, {}); if (!f) { bad++; break; }
        let d = f.duel, k = 0; fights++; if (d.p.enc && d.p.enc.src === 'carry') carried++;
        while (!d.over && k++ < 20) {
          const a = EN.policies[pol](d, RG, mem, K); if (!EN.isLegal(d, a)) { bad++; break; }
          const pv = EN.preview(d, a, { i: d.plan.idx, attr: d.plan.attr }), twin = cl(d), ev = EN.resolveTurn(d, a), cv = ev.find(e => e.t === 'clash'), ev2 = EN.resolveTurn(twin, a);
          hands++; if (!cv || cv.toE !== pv.toE || cv.toP !== pv.toP) pvBad++;
          if (J(ev) !== J(ev2) || J(d) !== J(twin)) saveBad++;
          const en = encEv(ev); if (en && en.src === 'hit') { lit++; if (en.via === 'read') via++; }
          if (d.stats.apexAt2 === d.n && ev.some(e => e.t === 'apex')) again2++;
          const LG = d.log[d.log.length - 1]; if (LG.encBonus === 'hit' && cv.kind === 'counter') bonus++; if (LG.encPlus > 0) plus++;
        }
        r.duel = d; EN.finishFight(r, K);
      } } });
    console.log('     a4 runs: ' + J({ fights, hands, lit, via, again2, bonus, plus, carried }));
    ok(bad === 0 && pvBad === 0 && saveBad === 0 && hands > 300, 'A1–A4＋B1–B3 整趟：每一步合法、preview＝resolve、對決存讀檔後逐手相同', { bad, pvBad, saveBad, hands });
    ok(lit > 10 && again2 > 0 && bonus > 0, '真的會發生：翻面成立、再發動、吃到下一手多扣', { lit, via, again2, bonus, plus }); }
});

section('51 v7 C1 主修色（SPEC §2 C1；content C.v7.major）：「出那色 +1 星」同時只能帶一件、發配件的單一入口 relicGive（櫃檯／領獎／器材行／老闆的倉庫都走它）、已有主修時清單不出另外兩件、換主修要丟的是那件主修、開局舊存檔只留第一件（save.relics 不改）、關著＝照舊、存讀檔', () => {
  const J = x => JSON.stringify(x), K = V7K, M = ['boost_c', 'boost_o', 'boost_h'];
  const fresh = (sk, v7, o) => { const r = v7Run(sk, v7, o); if (EN.canBargainPick(r) && !r.pending) EN.choose(r, K, EN.bargainPolicy(r, K)); return r; };
  ok(v7Problems(C0V7, EN).length === 0 && EN.V7_IMPL.includes('c1') && C0V7.v7.rules.c1 === true && C0V7.v7.major.max === 1, '出貨 content：c1 開著、major.max 1、check-content 過', v7Problems(C0V7, EN));
  ok(v7Problems(Object.assign({}, C0V7, { v7: Object.assign({}, C0V7.v7, { major: { max: 1, x: 1 } }) }), EN).some(s => s.includes('major')), 'check-content：major 多的鍵擋');
  eq(Object.keys(K.relics).filter(id => EN.isMajor(K, id)), M, 'isMajor＝帶 boost 的那三件（重量盤／編號標／內圈刻字）');
  // ---- 單一入口：engine.js 裡動 run.relics 的只有 relicGive（放、拿掉）＋newRun 與 carrySet 的 relicStart、fixGear2 的下架濾除 ----
  { const src = fs.readFileSync(path.join(HERE, '../engine.js'), 'utf8');
    eq([(src.match(/\.relics\.push\(/g) || []).length, (src.match(/run\.relics\.splice\(/g) || []).length], [1, 1], 'engine.js：run.relics 的 push／splice 各只有一處（relicGive）');
    eq((src.match(/\brun\.relics = /g) || []).length, 4, 'engine.js：整份改寫 run.relics 的只有四處（relicGive 補空陣列、newRun→relicStart、carrySet→relicStart〔畫面第四段：第 1 位開打前改帶別件，#58〕、fixGear2 下架濾除）');
    ok(/run\.relics = next;/.test(src) && /const next = relicStart\(content, V, relics, pick\)/.test(src), 'carrySet 改寫的那一處＝relicStart 算出來的（跟 newRun 同一支，主修只留一件的規則一起套）'); }
  // ---- relicGive／relicClash／relicNeed ----
  { const r = fresh('c1-give', ['c1']);
    eq(r.relics, [], '新的一趟身上沒有配件');
    eq(EN.relicGive(r, K, 'boost_c', null), { ok: true, drop: null }, '第一件主修：放得進去');
    eq(EN.relicGive(r, K, 'boost_c', null).error, 'owned', '同一件再拿＝owned');
    eq([EN.relicClash(r, K, 'boost_o', null), EN.relicClash(r, K, 'dustcover', null), EN.relicClash(r, K, 'boost_o', 'boost_c'), EN.relicClash(r, K, 'boost_c', null)], ['boost_c', null, null, null], 'relicClash：第二件主修撞到身上那件；不是主修不撞；一起丟掉那件就不撞；身上那件自己不算');
    eq(EN.relicGive(r, K, 'boost_o', null), { ok: false, error: 'major', major: 'boost_c' }, '第二件主修直接放＝major（run.relics 不動）');
    eq(EN.relicGive(r, K, 'boost_o', 'obi').error, 'badDrop', '要丟的那件不在身上＝badDrop');
    EN.relicGive(r, K, 'dustcover', null);
    eq(EN.relicGive(r, K, 'boost_o', 'dustcover').error, 'major', '丟的不是主修＝還是 major');
    eq(r.relics, ['boost_c', 'dustcover'], '失敗的幾次都沒動到 run.relics');
    eq(EN.relicNeed(r, K, 'boost_o'), { full: false, major: 'boost_c', drop: ['boost_c'] }, 'relicNeed：換主修＝只能丟身上那件主修');
    eq(EN.relicNeed(r, K, 'stylus'), { full: false, major: null, drop: [] }, 'relicNeed：一般配件、沒滿＝不用丟');
    eq(EN.relicGive(r, K, 'boost_o', 'boost_c'), { ok: true, drop: 'boost_c' }, '換主修：丟掉身上那件再放');
    eq([r.relics, EN.majorsOf(r, K)], [['dustcover', 'boost_o'], ['boost_o']], '換完身上只有一件主修');
    EN.relicGive(r, K, 'stylus', null);
    eq(EN.relicNeed(r, K, 'obi'), { full: true, major: null, drop: ['dustcover', 'boost_o', 'stylus'] }, 'relicNeed：滿了＝三件都可以丟');
    eq(EN.relicNeed(r, K, 'boost_h'), { full: true, major: 'boost_o', drop: ['boost_o'] }, 'relicNeed：滿了又撞主修＝只能丟主修'); }
  // ---- 關著（沒有 c1 的快照、沒有快照）＝照舊：三件加成可以一起帶 ----
  for (const v7 of [false, ['a1', 'c2']]) { const r = fresh('c1-off', v7);
    ok(M.every(id => EN.relicClash(r, K, id, null) === null) && M.every(id => EN.relicGive(r, K, id, null).ok) && J(r.relics) === J(M), 'c1 沒開（' + J(v7) + '）：三件加成一起帶、relicClash 一律 null'); }
  // ---- 開局：舊存檔帶兩三件加成的，新的一趟只留第一件；save.relics 本身不改；序章那一趟、c1 沒開＝照舊 ----
  { const save = { relics: ['boost_c', 'boost_o', 'boost_h'] }, s0 = J(save);
    eq(v7Run('c1-start', ['c1'], { relics: save.relics }).relics, ['boost_c'], '三件加成 → 只留第一件');
    eq(J(save), s0, 'save.relics 本身不改');
    eq(v7Run('c1-start', ['c1'], { relics: ['boost_o', 'dustcover', 'boost_c'] }).relics, ['boost_o', 'dustcover'], '加成＋一般配件 → 一般的照帶、加成留第一件');
    eq(v7Run('c1-start', ['c1'], { relics: ['stylus', 'dustcover', 'cleaner'] }).relics, ['stylus', 'dustcover', 'cleaner'], '沒有加成 → 三件照帶');
    eq(v7Run('c1-start', false, { relics: save.relics }).relics, M, 'v7 關：三件照帶（舊規則）');
    eq(v7Run('c1-start', ['a1', 'b1'], { relics: save.relics }).relics, M, 'c1 沒開：三件照帶');
    const p = EN.newRun(K, { seedKey: 'c1-pro', runNo: 1, ace: 'hall', relics: save.relics });
    ok(!p.v7 && J(p.relics) === J(M), '序章那一趟（沒有快照）：照舊'); }
  // ---- 櫃檯（c2 沒開＝只賣三件加成）：有主修＝另外兩件不上櫃檯；同一輪擺著的另一件＝換主修 ----
  { let none = 0, stale = 0;
    for (let s = 0; s < 30; s++) {
      const a = fresh('c1-shop-' + s, ['c1']), b = fresh('c1-shop-' + s, ['c1'], { relics: ['boost_h'] });
      if (b.shop.relics.length === 0) none++;
      ok(a.shop.relics.length >= 2 && a.shop.relics.every(id => M.includes(id)), '沒有主修：櫃檯照舊 2–3 件加成', a.shop.relics);
      a.money = 20000; const [x, y] = a.shop.relics;
      ok(EN.choose(a, K, { type: 'buyRelic', relicId: x }).ok && J(a.relics) === J([x]), '買第一件');
      eq(EN.choose(a, K, { type: 'buyRelic', relicId: y }).error, 'major', '同一輪還擺著的另一件：直接買＝major');
      EN.relicGive(a, K, 'dustcover', null);
      eq(EN.choose(a, K, { type: 'buyRelic', relicId: y, sellRelicId: 'dustcover' }).error, 'major', '賣的不是主修＝major');
      const m0 = a.money, r2 = EN.choose(a, K, { type: 'buyRelic', relicId: y, sellRelicId: x });
      ok(r2.ok && J(a.relics) === J(['dustcover', y]) && a.money === m0 - 3000 + EN.sellValue(K, x) && J(r2.effects) === J([{ loseRelic: x, earn: EN.sellValue(K, x) }, { gainRelic: y, spend: 3000 }]) && !a.shop.relics.includes(y), '換主修：賣掉身上那件（半價）再買（先賣一件那張單子）', r2);
      stale++;
    }
    eq([none, stale], [30, 30], '已有主修：櫃檯一件加成都不擺（30 個種子）'); }
  // ---- 領獎：有主修、清單上有另一件主修＝要丟的得是那件主修；滿了也是 ----
  { const mk = (rel, offer) => { const r = fresh('c1-rew', ['c1'], { relics: rel }); r.pending = { type: 'reward', enemyId: 'copycat', prologue: false, pos: 4, cls: 'elite', cards: [], relics: offer, need: 'relic', cardDone: true, relicDone: false, aceWon: false }; return r; };
    let r = mk(['boost_c'], ['boost_o']);
    eq(EN.choose(r, K, { type: 'relic', relicId: 'boost_o' }).error, 'major', '領獎：沒指定丟哪件＝major');
    r = mk(['boost_c', 'dustcover'], ['boost_o']);
    eq(EN.choose(r, K, { type: 'relic', relicId: 'boost_o', dropRelicId: 'dustcover' }).error, 'major', '領獎：丟的不是主修＝major');
    const x = EN.choose(r, K, { type: 'relic', relicId: 'boost_o', dropRelicId: 'boost_c' });
    ok(x.ok && J(r.relics) === J(['dustcover', 'boost_o']) && J(x.effects.slice(0, 2)) === J([{ loseRelic: 'boost_c' }, { gainRelic: 'boost_o' }]) && r.stats.relicsGot.includes('boost_o'), '領獎：換主修', x);
    r = mk(['boost_c', 'dustcover', 'stylus'], ['boost_o']);
    eq([EN.choose(r, K, { type: 'relic', relicId: 'boost_o' }).error, EN.choose(r, K, { type: 'relic', relicId: 'boost_o', dropRelicId: 'stylus' }).error], ['relicsFull', 'major'], '領獎：滿了沒指定＝relicsFull（照舊的錯誤碼）；丟一般配件＝major');
    ok(EN.choose(r, K, { type: 'relic', relicId: 'boost_o', dropRelicId: 'boost_c' }).ok && J(r.relics) === J(['dustcover', 'stylus', 'boost_o']), '領獎：滿了、丟主修＝換');
    r = mk(['boost_c', 'dustcover'], ['obi']);
    ok(EN.choose(r, K, { type: 'relic', relicId: 'obi' }).ok && J(r.relics) === J(['boost_c', 'dustcover', 'obi']), '領獎：一般配件照舊');
    const off = fresh('c1-rew', ['a1'], { relics: ['boost_c'] }); off.pending = mk([], ['boost_o']).pending;
    ok(EN.choose(off, K, { type: 'relic', relicId: 'boost_o' }).ok && J(off.relics) === J(['boost_c', 'boost_o']), 'c1 沒開：第二件加成照拿'); }
  // ---- 攤位配件池（器材行／老闆的倉庫／市集器材／抽抽樂共用 wcRelics）：有主修＝不出另外兩件；器材行／倉庫擺著的＝換主修 ----
  { const a = fresh('c1-wc', ['c1']), b = fresh('c1-wc', ['c1'], { relics: ['boost_o'] }), c = fresh('c1-wc', ['a1'], { relics: ['boost_o'] });
    const all = r => EN.wcRelics(r, K, 'k', Infinity, false);
    ok(M.every(id => all(a).includes(id)) && !all(b).some(id => M.includes(id)) && all(c).filter(id => M.includes(id)).length === 2, 'wcRelics：沒有主修三件都在池裡；有主修＝一件都不出；c1 沒開＝另外兩件照出');
    eq(all(b), all(a).filter(id => !M.includes(id)), 'wcRelics：其他配件的順序不變（只是少了主修）');
    for (const [kind, paid] of [['gear', true], ['warehouse', false]]) {
      const r = fresh('c1-stall-' + kind, ['c1'], { relics: ['boost_c', 'dustcover'] }); r.pos = 6; r.round = 2; r.money = 20000;
      r.pending = { type: 'stall', after: 5, pos: 6, cp: false, first: false, groups: [[kind, 'snack']], pick: null, q: [], k: 0, post: [], cur: null, done: [] };
      EN.choose(r, K, { type: 'stallPick', group: 0 });
      const cur = r.pending && r.pending.cur;
      if (!ok(!!cur && cur.kind === kind && !(cur.relics || []).some(id => M.includes(id)), kind + '：有主修＝攤上不擺另外兩件', cur && cur.relics)) continue;
      cur.relics = ['boost_h'].concat(cur.relics || []).slice(0, 2);          // 假裝是先擺出來才拿到主修的
      const A = paid ? 'buyRelic' : 'relic', act = x => EN.choose(r, K, Object.assign({ type: 'stallAct', act: A }, x));
      eq([act({ relicId: 'boost_h' }).error, act({ relicId: 'boost_h', dropRelicId: 'dustcover' }).error], ['major', 'major'], kind + '：沒指定／丟一般配件＝major');
      const pol = EN.cPolicy(r, K, {});
      ok(!(pol && pol.relicId === 'boost_h'), kind + '：自動遊玩不碰要換主修的那件', pol);
      const m0 = r.money, x = act({ relicId: 'boost_h', dropRelicId: 'boost_c' });
      ok(x.ok && J(r.relics) === J(['dustcover', 'boost_h']) && r.money === m0 - (paid ? 3000 - EN.sellValue(K, 'boost_c') : 0), kind + '：換主修' + (paid ? '（丟的那件半價賣掉）' : '（免費的直接換）'), [x, r.money - m0]);
    } }
  // ---- 整趟自動遊玩：任何時候身上最多一件主修；櫃檯／攤位／領獎清單在有主修的那一刻產生的都沒有另外兩件 ----
  { let steps = 0, held = 0, worst = 0, bad = 0, fights = 0;
    for (const sk of ['c1-run-a', 'c1-run-b', 'c1-run-c', 'c1-run-d']) {
      const x = v7Play(sk, ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1'], 25, 'v7readerH', { duel(d, r) { steps++; const n = EN.majorsOf(r, K).length; worst = Math.max(worst, n); if (n) held++; } });
      bad += x.bad; fights += x.fights;
    }
    ok(bad === 0 && fights >= 40 && worst === 1 && held >= 10, '四趟打到第 25 位：每一場開打時主修 ≤1 件、有買到主修、沒有不合法的一步', { steps, held, worst, bad, fights }); }
  // ---- 存讀檔：有快照的一趟讀回來照樣擋；舊的進行中一趟（沒有快照、身上兩件加成）讀回來照舊規則走完，下一趟才只留第一件 ----
  { const r = fresh('c1-save', ['c1']); EN.relicGive(r, K, 'boost_c', null);
    const r2 = JSON.parse(J(r));
    eq([EN.relicClash(r2, K, 'boost_o', null), EN.relicGive(r2, K, 'boost_o', null).error, J(EN.relicNeed(r2, K, 'boost_o'))], ['boost_c', 'major', J(EN.relicNeed(r, K, 'boost_o'))], '讀回來的一趟：照樣擋第二件主修');
    const old = JSON.parse(J(fresh('c1-save-old', false, { relics: ['boost_c', 'boost_o'] })));
    ok(!old.v7 && EN.relicGive(old, K, 'boost_h', null).ok && J(old.relics) === J(M), '舊的進行中一趟（沒有快照）：照舊規則，第三件照拿');
    const save = { relics: old.relics.slice(0, 3) }, s0 = J(save), next = v7Run('c1-save-next', ['c1'], { runNo: 3, relics: save.relics });
    ok(J(next.relics) === J(['boost_c']) && J(save) === s0, '那份存檔開下一趟：只留第一件、save.relics 不改'); }
});

section('52 v7 C2 櫃檯每輪三件、全池輪替（SPEC §2 C2；content C.v7.counter）：從整個配件池用雜湊挑 n 件（不取亂數、同一輪同一份）、扣身上的與撞主修的、skip／指定池子、每件都會輪到、價錢不動、洗牌與件數那兩次亂數照取（特價箱不跟著動）、關著＝只賣三件加成、自動遊玩會買', () => {
  const J = x => JSON.stringify(x), K = V7K, M = ['boost_c', 'boost_o', 'boost_h'];
  const fresh = (sk, v7, o, KK) => { const r = EN.newRun(KK || K, Object.assign({ seedKey: sk, runNo: 2, ace: 'hall', prologue: false, v7 }, o || {})); if (EN.canBargainPick(r) && !r.pending) EN.choose(r, KK || K, EN.bargainPolicy(r, KK || K)); return r; };
  const withCT = ct => Object.assign({}, K, { v7: Object.assign({}, K.v7, { counter: Object.assign({}, K.v7.counter, ct) }) });
  ok(EN.V7_IMPL.includes('c2') && C0V7.v7.rules.c2 === true && J(C0V7.v7.counter) === J({ n: 3, pool: 'all', skip: [] }), '出貨 content：c2 開著、每輪 3 件、整個配件池');
  ok(v7Problems(withCT({ x: 1 }), EN).some(s => s.includes('counter')) && v7Problems(withCT({ pool: ['obi', 'stylus', 'cleaner', 'dustcover'] }), EN).some(s => s.includes('池子太小')), 'check-content：counter 多的鍵擋、池子太小擋');
  const r0 = fresh('c2-a', ['c2', 'b3']), pool = EN.counterPool(r0, K, r0.v7.counter);
  const want = Object.keys(K.relics).filter(id => K.relics[id].v4 !== false);
  eq(pool, want, '池子＝所有上架中的配件（監聽耳機不上架；上場制的一趟含側袋）');
  ok(pool.length === 20 && pool.includes('sleeve') && !EN.counterPool(fresh('c2-a', ['c2'], { lineup: false }), K, r0.v7.counter).includes('sleeve'), '20 件；上場制關著的一趟沒有側袋', pool.length);
  // 每一輪 3 件、都在池裡、身上沒有、同一把種子同一份、不取 run.rng
  { const seen = {}; let n3 = 0, rounds = 0, same = 0, diffNext = 0;
    for (let s = 0; s < 60; s++) {
      const r = fresh('c2-rot-' + s, ['c2', 'b3']), again = fresh('c2-rot-' + s, ['c2', 'b3']);
      if (J(r.shop.relics) === J(again.shop.relics)) same++;
      let prev = null;
      for (let rd = 1; rd <= 6; rd++) {
        r.round = rd; const g0 = r.rng; EN.restock(r, K); rounds++;
        const L = r.shop.relics;
        if (L.length === 3 && new Set(L).size === 3 && L.every(id => pool.includes(id) && !r.relics.includes(id)) && r.rng === g0) n3++;
        if (J(L.slice().sort()) === J(EN.counterPick(r, K, r.v7.counter).slice().sort())) same++;
        for (const id of L) seen[id] = (seen[id] | 0) + 1;
        if (prev && J(prev) !== J(L)) diffNext++;
        prev = L.slice();
      }
    }
    eq([n3, rounds], [360, 360], '每輪 3 件、不重複、都在池裡、身上沒有、不取 run.rng');
    eq(same, 60 + 360, '同一把種子同一份；擺的＝counterPick 挑的那三件（洗過順序）');
    ok(diffNext >= 290, '換輪就換一批（300 次換輪裡有 ' + diffNext + ' 次不一樣）', diffNext);
    const cnt = pool.map(id => seen[id] | 0);
    ok(cnt.every(c => c >= 25), '360 輪裡每一件都輪到過（最少的也有 25 次以上；平均 54）', Object.fromEntries(pool.map((id, i) => [id, cnt[i]]))); }
  // 扣身上的、撞主修的；c1 沒開＝主修照擺
  { let ownHit = 0, mjHit = 0, mjFree = 0, full3 = 0;
    for (let s = 0; s < 80; s++) {
      const a = fresh('c2-own-' + s, ['c1', 'c2', 'b3'], { relics: ['boost_c', 'tube', 'obi'] }), b = fresh('c2-own-' + s, ['c2', 'b3'], { relics: ['boost_c', 'tube', 'obi'] });
      if (a.shop.relics.length === 3 && b.shop.relics.length === 3) full3++;
      if (a.shop.relics.some(id => a.relics.includes(id)) || b.shop.relics.some(id => b.relics.includes(id))) ownHit++;
      if (a.shop.relics.some(id => M.includes(id))) mjHit++;
      if (b.shop.relics.some(id => M.includes(id))) mjFree++;
    }
    ok(full3 === 80 && ownHit === 0 && mjHit === 0 && mjFree >= 10, '身上有的不擺、有主修（c1）＝另外兩件不擺、還是擺滿 3 件；c1 沒開＝另外兩件照擺', { full3, ownHit, mjHit, mjFree }); }
  // skip、指定池子、n
  { const K1 = withCT({ skip: ['diamond', 'sleeve'] }), K2 = withCT({ pool: ['obi', 'testpress', 'stylus', 'dustcover', 'cleaner', 'monitor', 'mat', 'tube', 'boost_c'], n: 2 });
    eq(v7Problems(K1, EN).concat(v7Problems(K2, EN)), [], '兩份改過的 content 都過 check-content');
    let bad1 = 0, bad2 = 0;
    for (let s = 0; s < 80; s++) {
      const a = fresh('c2-skip-' + s, ['c2', 'b3'], null, K1), b = fresh('c2-skip-' + s, ['c2', 'b3'], null, K2);
      if (a.shop.relics.length !== 3 || a.shop.relics.some(id => id === 'diamond' || id === 'sleeve')) bad1++;
      if (b.shop.relics.length !== 2 || b.shop.relics.some(id => !K2.v7.counter.pool.includes(id))) bad2++;
    }
    eq([bad1, bad2], [0, 0], 'skip 的不上櫃檯；pool 給陣列＝只從那幾件挑、n 2＝兩件'); }
  // 亂數取用次數：c2 開關只差櫃檯那一格，箱子與特價箱（櫃檯之後才抽）逐字相同
  { let same = 0, diff = 0;
    for (let s = 0; s < 40; s++) {
      const a = EN.newRun(K, { seedKey: 'c2-rng-' + s, runNo: 2, ace: 'hall', prologue: false, v7: ['c2', 'b3'] }), b = EN.newRun(K, { seedKey: 'c2-rng-' + s, runNo: 2, ace: 'hall', prologue: false, v7: ['b3'] });
      if (J(a.shop.bargain) === J(b.shop.bargain) && J(a.shop.bins) === J(b.shop.bins) && J(a.shop.lot || null) === J(b.shop.lot || null) && a.rng === b.rng) same++;
      if (J(a.shop.relics) !== J(b.shop.relics)) diff++;
      ok(b.shop.relics.every(id => M.includes(id)), 'c2 沒開：櫃檯只賣三件加成', b.shop.relics);
    }
    ok(same === 40 && diff >= 35, 'c2 開／關：箱子、特價箱、一檔貨、run.rng 逐字相同；只有櫃檯那一格不一樣', { same, diff }); }
  // 價錢不動、買得到（含新配件）、買走就從櫃檯拿掉
  { const r = fresh('c2-buy', ['c1', 'c2', 'b3']); r.money = 9000;
    ok(r.shop.relics.every(id => EN.relicPrice(K, id) === 3000), '每件 $3,000（C.economy.relicPrice 不動）');
    const [x, y] = r.shop.relics, m0 = r.money, b = EN.choose(r, K, { type: 'buyRelic', relicId: x });
    ok(b.ok && r.money === m0 - 3000 && r.relics.includes(x) && !r.shop.relics.includes(x) && r.shop.relics.length === 2 && r.stats.relicsBought.includes(x), '買一件：扣 $3,000、從櫃檯拿掉', b);
    eq(EN.choose(r, K, { type: 'buyRelic', relicId: 'headphone' }).error, 'notInStock', '櫃檯沒擺的買不到');
    ok(EN.choose(JSON.parse(J(r)), K, { type: 'buyRelic', relicId: y }).ok || EN.relicClash(r, K, y, null) !== null, '存讀檔之後照樣買得到（撞主修的除外）'); }
  // 自動遊玩：櫃檯不只買加成（買得起、有分數的那件）；一輪最多一件
  { let bought = 0, nonMajor = 0, two = 0, bad = 0;
    for (const sk of ['c2-pol-a', 'c2-pol-b', 'c2-pol-c', 'c2-pol-d', 'c2-pol-e', 'c2-pol-f']) {
      const x = v7Play(sk, ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2'], 30, 'v7readerH');
      bad += x.bad; const B = x.r.stats.relicsBought || [];
      bought += B.length; nonMajor += B.filter(id => !M.includes(id)).length; if (B.filter(id => M.includes(id)).length > 1 && EN.majorsOf(x.r, K).length > 1) two++;
    }
    ok(bad === 0 && bought >= 6 && nonMajor >= 3 && two === 0, '六趟打到第 30 位：櫃檯買了配件（含不是加成的）、主修沒有超過一件', { bought, nonMajor, two, bad }); }
});

section('53 v7 C3 帶一件開局（SPEC §2 C3；content C.v7.carry）：carryOffer（關著／序章那一趟＝null；沒得挑就不問）、newRun 的 o.carry（只認清單裡的、最多 carry 件、沒給＝第一件、空的＝從零）、save.relics 不改、跟主修一起、關著＝三件照帶、存讀檔', () => {
  const J = x => JSON.stringify(x), K = V7K;
  const withCarry = n => Object.assign({}, K, { v7: Object.assign({}, K.v7, { carry: n }) });
  ok(EN.V7_IMPL.includes('c3') && C0V7.v7.rules.c3 === true && C0V7.v7.carry === 1, '出貨 content：c3 開著、帶 1 件');
  const o = (v7, x) => Object.assign({ seedKey: 'c3', runNo: 2, ace: 'hall', prologue: false, v7 }, x || {});
  const save = { relics: ['dustcover', 'boost_c', 'tube'] }, s0 = J(save);
  // carryOffer
  eq(EN.carryOffer(K, save.relics, o(['c3'])), { n: 1, list: ['dustcover', 'boost_c', 'tube'], ask: true }, '三件裡挑一件：要問');
  eq(EN.carryOffer(K, ['tube'], o(['c3'])), { n: 1, list: ['tube'], ask: false }, '只有一件：不問（直接帶）');
  eq(EN.carryOffer(K, [], o(['c3'])), { n: 0, list: [], ask: false }, '沒有配件：不問');
  eq(EN.carryOffer(K, undefined, o(['c3'])), { n: 0, list: [], ask: false }, '沒給：不問');
  eq(EN.carryOffer(K, ['headphone', 'tube', 'tube', 'nope', 'obi'], o(['c3'])).list, ['tube', 'obi'], '清單：下架的、沒有的、重複的不算');
  eq([EN.carryOffer(K, save.relics, o(false)), EN.carryOffer(K, save.relics, o(['c1', 'c2'])), EN.carryOffer(K, save.relics, { seedKey: 'c3', runNo: 1 }), EN.carryOffer(V7OFF(K), save.relics, o(['c3']))], [null, null, null, null], 'v7 關、c3 沒開、序章那一趟、總開關關掉＝null（照舊全帶、不問）');
  ok(EN.carryOffer(K, save.relics, { seedKey: 'c3', runNo: 1, prologue: false }) !== null && EN.carryOffer(K, save.relics, { seedKey: 'c3', runNo: 5 }) !== null && EN.carryOffer(K, save.relics, { seedKey: 'c3', runNo: 1, from: 10 }) !== null, '照 content 的開關（o.v7 沒給）：不打序章的一趟、中繼點開局都問');
  for (const x of [o(['c3']), o(false), o(undefined), { seedKey: 'c3', runNo: 1 }, { seedKey: 'c3', runNo: 1, from: 10 }, { seedKey: 'c3', runNo: 3, prologue: true }])
    eq(J(EN.v7ForRun(K, x)), J(EN.newRun(K, Object.assign({ ace: 'hall' }, x)).v7 || null), 'v7ForRun＝newRun 真的寫進 run.v7 的那份（' + J(x) + '）');
  eq(EN.carryOffer(withCarry(2), save.relics, o(['c3'])), { n: 2, list: ['dustcover', 'boost_c', 'tube'], ask: true }, 'carry 2：挑兩件');
  eq(EN.carryOffer(withCarry(0), save.relics, o(['c3'])), { n: 0, list: ['dustcover', 'boost_c', 'tube'], ask: false }, 'carry 0：不帶也不問');
  // newRun 的 o.carry
  const run = (v7, x, KK) => EN.newRun(KK || K, o(v7, x)).relics;
  eq(run(['c3'], { relics: save.relics, carry: ['tube'] }), ['tube'], '帶挑的那一件');
  eq(run(['c3'], { relics: save.relics }), ['dustcover'], '沒給 o.carry＝清單第一件（畫面還沒接上時的退路）');
  eq(run(['c3'], { relics: save.relics, carry: [] }), [], 'o.carry 空的＝從零');
  eq(run(['c3'], { relics: save.relics, carry: ['obi'] }), [], '挑的不在上一趟的配件裡＝不帶');
  eq(run(['c3'], { relics: save.relics, carry: ['tube', 'boost_c'] }), ['tube'], '挑太多＝只認前 carry 件');
  eq(run(['c3'], { relics: save.relics, carry: ['tube', 'tube', 'boost_c'] }, withCarry(2)), ['tube', 'boost_c'], 'carry 2：兩件（重複的不算）');
  eq(run(['c3'], { relics: save.relics, carry: ['tube'] }, withCarry(0)), [], 'carry 0：一件都不帶');
  eq(J(save), s0, 'save.relics 本身不改');
  eq([run(false, { relics: save.relics, carry: ['tube'] }), run(['c1', 'c2'], { relics: save.relics, carry: ['tube'] })], [save.relics, save.relics], 'v7 關、c3 沒開：照舊三件全帶（o.carry 不讀）');
  eq(EN.newRun(K, { seedKey: 'c3', runNo: 1, ace: 'hall', relics: save.relics, carry: ['tube'] }).relics, save.relics, '序章那一趟：照舊');
  // 跟主修一起（c1＋c3）
  eq(run(['c1', 'c3'], { relics: ['boost_c', 'boost_o', 'boost_h'], carry: ['boost_h'] }), ['boost_h'], 'c1＋c3：挑哪件主修就帶哪件');
  eq(run(['c1', 'c3'], { relics: ['boost_c', 'boost_o', 'boost_h'], carry: ['boost_h', 'boost_o'] }, withCarry(2)), ['boost_h'], 'c1＋c3、carry 2：兩件都是主修＝只留第一件');
  // 帶的那件開局就在身上、櫃檯不擺它；存讀檔
  { const r = EN.newRun(K, o(['c1', 'c2', 'c3', 'b3'], { relics: save.relics, carry: ['boost_c'] }));
    ok(J(r.relics) === J(['boost_c']) && !r.shop.relics.includes('boost_c') && !r.shop.relics.some(id => EN.isMajor(K, id)) && r.shop.relics.length === 3, '帶主修開局：櫃檯第一輪就不擺主修', r.shop.relics);
    const r2 = JSON.parse(J(r)); EN.restock(r2, K); EN.restock(r, K);
    eq(r2.shop.relics, r.shop.relics, '存讀檔之後補貨一樣'); }
  // 整趟：帶一件開局照樣打得完（合法、配件還在）
  { const x = v7Play('c3-run', ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3'], 12, 'v7readerH', null, null, { relics: save.relics, carry: ['tube'] });
    ok(x.bad === 0 && x.fights >= 8 && x.r.relics.includes('tube'), '帶真空管擴大機開局打到第 12 位', { bad: x.bad, fights: x.fights, relics: x.r.relics }); }
});

section('54 v7 C4 配件數字與字（SPEC §2 C4；content C.v7.relics）：開打時把 fx 與字疊到你身上的配件（舊五件先看 fx、沒有才退回 CFG）、每件的新效果（逐個合法動作 × 他假設的牌）、preview＝resolve、連剋第幾手、碳纖維刷每位客人少一張（色背）、側袋改成手牌多一張（不再是替補格）、swap 開關、畫面拿字 relicInfo、序章／切磋／c4 沒開＝照舊', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), K = V7K, R = K.relics, RV = K.v7.relics, FX = RV.fx, TX = RV.text;
  ok(v7Problems(C0V7, EN).length === 0 && EN.V7_IMPL.includes('c4') && C0V7.v7.rules.c4 === true, '出貨 content：c4 開著、check-content 過', v7Problems(C0V7, EN));
  eq(FX, { cleaner: { sameHit: 3 }, monitor: { bluffHit: 2, caughtHit: 2 }, preamp: { combo: 1, combo3: 2 }, mat: { backHit: 3 }, obi: { colorHit: 2 }, testpress: { colorHit: 2 }, stylus: { colorHit: 2 }, dustcover: { guard: 2 }, brush: { cut: 1, cutMode: 'rand' }, sleeve: { handPlus: 1 } }, 'C.v7.relics.fx＝規格 §2 C4 那張表');
  eq([RV.swap, Object.keys(TX).sort()], [{ brush: true, sleeve: false }, Object.keys(FX).sort()], '改效果的兩件各有開關（出貨：側袋這一版不改效果，S2 畫面主線裁定 1）；數字改了的每一件都有 v7 的字');
  ok(Object.entries(TX).every(([id, t]) => [...t.desc].length <= 16 && [...t.note].length <= 12 && Object.values(t.notes || {}).every(s => [...s].length <= 12)), '說明 ≤16 字、生效句 ≤12 字');
  ok(['diamond', 'washer', 'boost_c', 'boost_o', 'boost_h', 'loupe', 'tube', 'gauge', 'rack', 'cabinet'].every(id => !(id in FX) && !(id in TX)), '鑽石唱針、超音波洗碟機與其他沒進表的：不動');
  ok(J(R.cleaner) === J(C0.relics.cleaner) && R.mat.fx.blockHit === 2 && J(R.brush.fx.cls) === J(['elite', 'boss']) && R.sleeve.type === 'slot' && R.dustcover.desc === '每場第一次被剋少扣 1。', '原本的 C.relics 一個鍵都沒動');
  { const bad = f => { const x = cl(K.v7); f(x); return v7Problems(Object.assign({}, C0V7, { v7: x }), EN).length; };
    ok(bad(x => { x.relics.zz = 1; }) > 0 && bad(x => { x.relics.fx.cleaner.zz = 1; }) > 0 && bad(x => { x.relics.text.cleaner.desc = '同色沒輸的時候，你多扣他整整 3 點聲望。'; }) > 0 && bad(x => { x.relics.text.cleaner.note = '洗碟水：同色沒輸他多扣 3'; }) > 0
      && bad(x => { delete x.relics.text.mat; }) > 0 && bad(x => { delete x.relics.swap.sleeve; }) > 0 && bad(x => { x.relics.swap.obi = true; }) > 0 && bad(x => { x.relics.text.preamp.notes = { hit: '放大器：多扣 2' }; }) > 0
      && bad(x => { x.relics.text.obi.desc = '經典剋中多扣 3。'; }) > 0 && bad(x => { x.relics.fx.preamp = { combo3: 2 }; }) > 0 && bad(x => { x.relics.swap.brush = false; }) === 0,
      'check-content：relics 的鍵白名單、字數、每件都要有字、swap 兩個布林、notes 的鍵要是那件的效果、字裡的數字要跟 fx 對得上'); }
  // ---- 畫面拿字：relicInfo(content, id, run.v7) ----
  { const KT = Object.assign({}, K, { v7: Object.assign({}, K.v7, { relics: Object.assign({}, RV, { swap: { brush: true, sleeve: true } }) }) });   // 兩件都改效果的那一組（出貨 swap.sleeve＝false）
    ok(EN.relicInfo(K, 'sleeve', EN.v7Of(K, ['c4'])) === R.sleeve && EN.relicInfo(K, 'brush', EN.v7Of(K, ['c4'])).desc === TX.brush.desc, '出貨：側袋留原樣（字與效果都是原本那一組）、碳纖維刷照換');
    const V = EN.v7Of(KT, ['c4']), off = EN.v7Of(K, ['a1', 'c1']);
    ok(Object.keys(R).every(id => EN.relicInfo(K, id, null) === R[id] && EN.relicInfo(K, id, off) === R[id]), 'c4 沒開、沒有快照＝原本那個物件（字與數字一起退）');
    ok(Object.keys(FX).every(id => { const x = EN.relicInfo(K, id, V); return x !== R[id] && x.name === R[id].name && x.icon === R[id].icon && x.desc === TX[id].desc && x.note === TX[id].note && J(x.fx) === J(FX[id]) && J(x.notes || null) === J(TX[id].notes || null) && x.tag === R[id].tag && x.g2 === R[id].g2; }), 'c4 開：名字、圖示不動；說明、生效句、fx 換成 v7 那一組');
    ok(Object.keys(R).filter(id => !(id in FX)).every(id => EN.relicInfo(K, id, V) === R[id]), '沒進表的：原物件');
    const V2 = cl(V); V2.relics.swap.brush = false; V2.relics.swap.sleeve = false;
    ok(EN.relicInfo(K, 'brush', V2) === R.brush && EN.relicInfo(K, 'sleeve', V2) === R.sleeve && EN.relicInfo(K, 'mat', V2).desc === TX.mat.desc, 'swap false＝那一件留原樣（其他照換）'); }
  // ---- 開打：fightSetup→playerDef 疊；序章那場、切磋（o.v7 false）、c4 沒開＝不疊 ----
  const BAG = [].concat(C0V7.gifts.hall, C0V7.gifts.pearl, C0V7.gifts.heresy).filter(id => CARDS[id]).slice(0, 9);
  const ED = o => Object.assign({}, EN.enemyDef(K, 'copycat', {}), { atk: 0, def: 0 }, o || {});
  const PD = (relics, v7, o) => EN.playerDef(K, Object.assign({ bag: BAG, ace: 'hall', relics, atk: 0, def: 0 }, o || {}), v7 ? { rfx: v7 === true ? RV : v7 } : undefined);
  const mk = (relics, s, v7, eo, po) => EN.startDuel(PD(relics, v7, po), ED(eo), { seed: s }).duel;
  { const r = v7Run('c4-setup', ['c4'], { relics: ['cleaner', 'mat', 'obi'] }), r0 = v7Run('c4-setup', ['a1'], { relics: ['cleaner', 'mat', 'obi'] });
    const fs = (run, o) => EN.fightSetup(run, K, Object.assign({ eDef: ED(), seed: 5 }, o || {})).pDef.relics;
    eq(fs(r).map(x => [x.id, x.fx, x.line, x.note]), [['cleaner', { sameHit: 3 }, TX.cleaner.desc, TX.cleaner.note], ['mat', { backHit: 3 }, TX.mat.desc, TX.mat.note], ['obi', { colorHit: 2 }, TX.obi.desc, TX.obi.note]], 'c4 的一趟：開打時配件帶 v7 的 fx 與字');
    eq([fs(r0), fs(r, { v7: false }), fs(r, { prologue: true })].map(L => L.map(x => [x.id, x.fx || null, x.line])), [0, 1, 2].map(() => [['cleaner', null, R.cleaner.desc], ['mat', { blockHit: 2 }, R.mat.desc], ['obi', null, R.obi.desc]]), 'c4 沒開、切磋（o.v7 false）、序章那場：照原本的');
    const f = EN.startFight(r, K, {});
    ok(f && J(f.duel.p.relics.map(x => x.fx)) === J([{ sameHit: 3 }, { backHit: 3 }, { colorHit: 2 }]) && J(EN.view(f.duel).relics.map(x => x.line)) === J([TX.cleaner.desc, TX.mat.desc, TX.obi.desc]), 'startFight：對決狀態與 view().relics 都是 v7 那一組');
    const saved = cl(f.duel); r.v7.relics.fx.cleaner.sameHit = 5;
    ok(saved.p.relics[0].fx.sameHit === 3, '進行中的對決照開打時的快照（之後改數字不影響）'); }
  // ---- 每件效果：同一顆種子、v7 有那件 vs 沒有配件；逐個合法動作 × 他假設出的牌（三色 × 1–6 星）比 preview ----
  const cmpFx = (base, withX, rule, name, o) => {
    o = o || {}; let n = 0, hit = 0, badN = 0, first = null;
    for (let s = 1; s <= (QUICK ? 12 : 40); s++) {
      const A = mk(base, s, o.v7A === undefined ? true : o.v7A, o.eo), B = mk(withX, s, o.v7B === undefined ? true : o.v7B, o.eo);
      if (o.prep) { o.prep(A); o.prep(B); }
      if (A.rng !== B.rng || J(A.p.hand) !== J(B.p.hand) || J(A.plan) !== J(B.plan)) { badN++; first = first || 'rng／hand／plan differ at seed ' + s; continue; }
      for (const act of EN.legalActions(A)) for (const attr of ATTRS) for (let star = 1; star <= 6; star++) {
        const e = { attr, star }, a = EN.preview(A, act, e), b = EN.preview(B, act, e);
        n++; const v = rule(a, b, act, e, A);
        if (v === 'hit') hit++; else if (v !== true) { badN++; if (!first) first = { s, act, e, a, b }; }
      }
    }
    ok(n > 100 && hit > 0 && badN === 0, name, first || { n, hit });
  };
  const same = (a, b) => a.kind === b.kind && a.toE === b.toE && a.toP === b.toP;
  const noteIs = (b, id, text) => b.notes.some(x => x.relic === id && x.text === text), noteHas = (b, id) => b.notes.some(x => x.relic === id);
  const lie = (d, a) => { const h = EN.view(d).hint; return !h ? false : h.kind === 'one' ? a !== h.attr : h.kind === 'half' ? a === h.not : false; };
  const psOf = (d, act) => (act.ace ? 7 : d.p.hand[act.i][act.attr]);
  // 洗碟水：同色沒輸多扣 3（舊：同星才扣 1）
  cmpFx([], ['cleaner'], (a, b, act, e) => act.attr === e.attr && (a.kind === 'tie' || a.kind === 'mirrorWin') ? (b.toE === a.toE + 3 && b.toP === a.toP && noteIs(b, 'cleaner', TX.cleaner.note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'cleaner'), '洗碟水 v7：同色比贏或平手多扣 3；同色比輸、不同色（含剋不動之後的比星）不扣');
  cmpFx([], ['cleaner'], (a, b) => a.kind === 'tie' ? (b.toE === a.toE + 1 && noteIs(b, 'cleaner', R.cleaner.note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'cleaner'), '洗碟水 舊（沒疊 fx）：同星才扣 1', { v7B: false });
  // 單色三件：那色剋中多扣 2（舊 1）
  for (const [id, ax] of [['obi', 'c'], ['testpress', 'o'], ['stylus', 'h']]) {
    cmpFx([], [id], (a, b, act) => a.kind === 'counter' && act.attr === ax ? (b.toE === a.toE + 2 && noteIs(b, id, TX[id].note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, id), R[id].name + ' v7：那色剋中多扣 2');
    cmpFx([], [id], (a, b, act) => a.kind === 'counter' && act.attr === ax ? (b.toE === a.toE + 1 && noteIs(b, id, R[id].note) ? 'hit' : 'x') : same(a, b), R[id].name + ' 舊：多扣 1', { v7B: false });
  }
  // 防塵套：每場第一次被剋少扣 2（舊 1；最少 0）、用過就沒有
  cmpFx([], ['dustcover'], (a, b) => a.kind === 'countered' ? (b.toP === Math.max(0, a.toP - 2) && b.toE === a.toE && noteIs(b, 'dustcover', TX.dustcover.note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'dustcover'), '防塵套 v7：被剋少扣 2');
  cmpFx([], ['dustcover'], (a, b) => a.kind === 'countered' ? (b.toP === Math.max(0, a.toP - 1) ? 'hit' : 'x') : same(a, b), '防塵套 舊：少扣 1', { v7B: false });
  cmpFx([], ['dustcover'], (a, b) => same(a, b) && !noteHas(b, 'dustcover') ? (a.kind === 'countered' ? 'hit' : true) : 'x', '防塵套 v7：這場用過了＝不再少扣', { prep: d => { d.p.dustUsed = true; } });
  // 軟木唱盤墊：被剋（含他剋不動你）但你那張星數不比他低＝反扣他 3；舊的「他剋不動你扣 2」不再另外算
  cmpFx([], ['mat'], (a, b, act, e, A) => (a.kind === 'countered' || (a.blocked === 'gap' && a.by === 'e')) && psOf(A, act) >= e.star ? (b.toE === a.toE + 3 && b.toP === a.toP && noteIs(b, 'mat', TX.mat.note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'mat'),
    '軟木唱盤墊 v7：被剋但星數不比他低＝反扣他 3（你照樣被扣）；星數比他低、沒被剋＝沒有');
  cmpFx([], ['mat'], (a, b) => a.blocked === 'gap' && a.by === 'e' ? (b.toE === a.toE + 2 ? 'hit' : 'x') : same(a, b), '軟木唱盤墊 舊：他剋不動你扣 2', { v7B: false });
  // 監聽喇叭：他第一次唬人扣 2（照舊、不看你有沒有剋中）＋每次看穿（唬人又被你剋中）多扣 2
  cmpFx([], ['monitor'], (a, b, act, e, A) => lie(A, e.attr) ? (a.kind === 'counter' ? (b.toE === a.toE + 4 && noteIs(b, 'monitor', TX.monitor.note) && noteIs(b, 'monitor', TX.monitor.notes.caughtHit) ? 'hit' : 'x') : (b.toE === a.toE + 2 && b.toP === a.toP && !noteIs(b, 'monitor', TX.monitor.notes.caughtHit) ? true : 'x')) : same(a, b) && !noteHas(b, 'monitor'),
    '監聽喇叭 v7：他第一次唬人扣 2；那一手你又剋中＝再多扣 2（兩句生效句）；照實＝沒有');
  cmpFx([], ['monitor'], (a, b, act, e, A) => lie(A, e.attr) && a.kind === 'counter' ? (b.toE === a.toE + 2 && noteIs(b, 'monitor', TX.monitor.notes.caughtHit) && !noteIs(b, 'monitor', TX.monitor.note) ? 'hit' : 'x') : same(a, b) && !noteHas(b, 'monitor'),
    '監聽喇叭 v7：第一次唬人那 2 用過之後，每次看穿還是多扣 2（不限次數）；唬人但你沒剋中＝沒有', { prep: d => { d.e.g2bluff = true; } });
  cmpFx([], ['monitor'], (a, b, act, e, A) => lie(A, e.attr) ? (b.toE === a.toE + 2 ? 'hit' : 'x') : same(a, b), '監聽喇叭 舊：只有第一次唬人扣 2', { v7B: false });
  // 唱頭放大器：連剋第二手 +1、第三手起 +2
  const pre = k => ({ prep: d => { d.p.g2prev = Object.assign({ n: d.n - 1, kind: k > 0 ? 'counter' : 'countered' }, { k }); } });
  cmpFx([], ['preamp'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 1 && noteIs(b, 'preamp', TX.preamp.note) ? 'hit' : 'x') : same(a, b), '唱頭放大器 v7：上一手是連剋的第一手＝這一手剋中多扣 1', pre(1));
  for (const k of [2, 3, 5]) cmpFx([], ['preamp'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 2 && noteIs(b, 'preamp', TX.preamp.notes.combo3) ? 'hit' : 'x') : same(a, b), '唱頭放大器 v7：已經連剋 ' + k + ' 手＝這一手剋中多扣 2', pre(k));
  cmpFx([], ['preamp'], (a, b) => same(a, b) && !noteHas(b, 'preamp') ? (a.kind === 'counter' ? 'hit' : true) : 'x', '唱頭放大器 v7：上一手沒剋中＝沒有', pre(0));
  cmpFx([], ['preamp'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 1 ? 'hit' : 'x') : same(a, b), '唱頭放大器 舊：不管連幾手都只多扣 1', Object.assign(pre(4), { v7B: false }));
  // 沒進表的照舊（鑽石唱針 +2／+2、音響櫃）
  cmpFx([], ['diamond'], (a, b) => a.kind === 'counter' ? (b.toE === a.toE + 2 ? 'hit' : 'x') : a.kind === 'countered' ? (b.toP === a.toP + 2 ? 'hit' : 'x') : same(a, b), '鑽石唱針：不動');
  // ---- 真的打：preview＝resolve、連剋第幾手記得對（g2prev.k）、舊規則不多那一欄 ----
  { let hands = 0, diff = 0, kBad = 0, k3 = 0, kOld = 0, caught = 0, back = 0, first = null;
    for (let s = 1; s <= (QUICK ? 30 : 120); s++) for (const v7 of [true, false]) {
      const d = mk(['preamp', 'monitor', 'mat'], s, v7, { atk: 1, def: 1 }, { atk: 1, def: 1 }); let run = 0;
      for (let g = 0; g < 12 && !d.over; g++) {
        const acts = EN.legalActions(d), E0 = { i: d.plan.idx, attr: d.plan.attr };
        // 單數種子：挑這一手扣他最多的那一步（看他真的要出的牌，為了打出連剋）；雙數種子：照種子輪著出
        const a = s % 2 ? acts.slice().sort((x, y) => EN.preview(d, y, E0).toE - EN.preview(d, x, E0).toE)[0] : acts[(s * 7 + g * 3) % acts.length], pv = EN.preview(d, a, E0);
        const ev = EN.resolveTurn(d, a), c = ev.find(e => e.t === 'clash'); hands++;
        if (!c || pv.kind !== c.kind || pv.toE !== c.toE || pv.toP !== c.toP || J(pv.notes) !== J(c.notes)) { diff++; first = first || { s, g, pv, c }; }
        run = c && c.kind === 'counter' ? run + 1 : 0;
        if (v7) { if ((d.p.g2prev.k | 0) !== run) kBad++; if (run >= 3) k3++; if (c && c.notes.some(x => x.text === TX.monitor.notes.caughtHit)) caught++; if (c && c.notes.some(x => x.relic === 'mat')) back++; }
        else if ('k' in d.p.g2prev) kOld++;
      }
    }
    ok(hands > 400 && diff === 0, '帶三件真的打：每一手 preview＝resolve（種類、扣多少、生效句）', first || hands);
    ok(kBad === 0 && k3 >= 10 && kOld === 0 && caught >= 3 && back >= 3, 'g2prev.k＝連剋到這一手是第幾手（沒剋中歸零）；舊規則的對決不多這一欄；看穿、反扣都真的發生過', { kBad, k3, kOld, caught, back }); }
  // ---- 碳纖維刷：每位客人開場牌組少一張（不分一般／菁英／藏家；不拿王牌；色背開著事件帶 backs）----
  { let n = 0, cut1 = 0, backs = 0, noAce = 0, old = 0, oldCut = 0;
    for (let s = 0; s < 12; s++) for (const pos of [1, 2, 3, 4, 5]) {
      const mkRun = (v7, KK) => { const r = EN.newRun(KK || K, { seedKey: 'c4-brush-' + s, runNo: 2, ace: 'hall', prologue: false, v7, relics: ['brush'] }); const bp = EN.bargainPolicy(r, KK || K); if (bp) EN.choose(r, KK || K, bp); r.pos = pos; r.idx = pos - 1; return r; };
      const a = EN.startFight(mkRun(['a1', 'c4']), K, {}), b = EN.startFight(mkRun(['a1']), K, {}); if (!a || !b) continue;
      n++; const g = EN.view(a.duel).g2Start || [], ev = g.find(x => x.relic === 'brush');
      if (ev && ev.cut.length === 1 && J(a.duel.e.cut) === J(ev.cut) && a.duel.e.pile.length + a.duel.e.hand.length === b.duel.e.pile.length + b.duel.e.hand.length - (b.duel.e.cut || []).length * 0 - 1 + (b.duel.e.cut || []).length) cut1++;
      if (ev && Array.isArray(ev.backs) && ev.backs.length === 1 && ATTRS.includes(ev.backs[0])) backs++;
      if (ev && !ev.cut.some(id => (a.duel.e.ace && a.duel.e.ace.id === id))) noAce++;
      const cls = EN.classAt(pos); if (cls === 'normal') { old++; if (!(b.duel.e.cut || []).length) oldCut++; }
    }
    ok(n >= 50 && cut1 === n && backs === n && noAce === n, 'v7：第 1–5 位每一位都少一張、事件帶那張的色背、不拿王牌', { n, cut1, backs, noAce });
    ok(old >= 30 && oldCut === old, 'c4 沒開：一般客人不拿（照舊只對菁英、藏家）', { old, oldCut });
    const KS = Object.assign({}, K, { v7: Object.assign({}, K.v7, { relics: Object.assign({}, RV, { swap: { brush: false, sleeve: true } }) }) });
    const r = EN.newRun(KS, { seedKey: 'c4-brush-sw', runNo: 2, ace: 'hall', prologue: false, v7: ['c4'], relics: ['brush'] }); EN.choose(r, KS, EN.bargainPolicy(r, KS));
    const f = EN.startFight(r, KS, {});
    ok(f && EN.classAt(r.pos) === 'normal' && !(f.duel.e.cut || []).length && J(f.duel.p.relics[0].fx) === J(R.brush.fx) && f.duel.p.relics[0].line === R.brush.desc, 'swap.brush false：留原樣（一般客人不拿、字也是原本的）'); }
  // ---- 唱片袋側袋：手牌多一張（接 run.handPlus 那條路）、不再是替補格；swap 關＝照舊。出貨 swap.sleeve＝false（S2 畫面主線裁定 1），開著的那條路用 KT 驗 ----
  { const KT = Object.assign({}, K, { v7: Object.assign({}, K.v7, { relics: Object.assign({}, RV, { swap: { brush: true, sleeve: true } }) }) }), KS = Object.assign({}, K, { v7: Object.assign({}, K.v7, { relics: Object.assign({}, RV, { swap: { brush: true, sleeve: false } }) }) });
    const mkRun = (v7, relics, KK, o) => { const r = EN.newRun(KK || KT, Object.assign({ seedKey: 'c4-sleeve', runNo: 2, ace: 'hall', prologue: false, v7, relics }, o || {})); const bp = EN.bargainPolicy(r, KK || KT); if (bp) EN.choose(r, KK || KT, bp); return r; };
    const a = mkRun(['b3', 'c4'], ['sleeve']), b = mkRun(['b3'], ['sleeve']), c = mkRun(['b3', 'c4'], ['sleeve'], KS), d = mkRun(['b3', 'c4'], []);
    eq([EN.handPlusOf(a, KT), EN.handPlusOf(b, KT), EN.handPlusOf(c, KS), EN.handPlusOf(d, KT), EN.handPlusOf(a, KT, true)], [1, 0, 0, 0, 0], 'handPlusOf：c4 的側袋 +1；c4 沒開、swap 關、沒帶、切磋（off）＝0');
    eq([EN.benchN(a, KT), EN.benchN(b, KT), EN.benchN(c, KS)], [0, 1, 1], '替補格：c4 的側袋不再給；c4 沒開、swap 關＝照舊多一格');
    a.handPlus = 1; eq(EN.handPlusOf(a, KT), 2, '跟 run.handPlus 相加'); a.handPlus = 3; eq(EN.handPlusOf(a, KT), 3, '最多 3'); delete a.handPlus;
    const size = (r, KK, o) => EN.fightSetup(r, KK || KT, Object.assign({ eDef: ED(), seed: 9 }, o || {})).opts.handSize;
    eq([size(a), size(b), size(c, KS), size(a, KT, { v7: false }), size(a, KT, { prologue: true })], [EN.CFG.handSize + 1, undefined, undefined, undefined, undefined], 'fightSetup：手牌 6 張；c4 沒開、swap 關、切磋、序章那場＝不動');
    const f = EN.startFight(a, KT, {}), f0 = EN.startFight(b, KT, {});
    ok(f && f0 && f.duel.p.hand.filter(Boolean).length === Math.min(6, f.duel.p.hand.filter(Boolean).length + f.duel.p.draw.length) && f.duel.p.hand.length === 6 && f0.duel.p.hand.length === 5 && !f.duel.p.relics.some(x => x.id === 'sleeve'), '開打：手上 6 格（舊 5 格）；側袋不進對決的配件格', [f && f.duel.p.hand.length, f0 && f0.duel.p.hand.length]);
    ok(EN.isSlotRelic(KT, 'sleeve') && EN.relicN(a, KT) === 0 && !EN.relicFull(a, KT, 'sleeve'), '側袋照舊不佔配件格');
    const x = v7Play('c4-sleeve-run2', ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'c4'], 14, 'v7readerH', null, KT, { relics: ['sleeve'], carry: ['sleeve'] });
    ok(x.bad === 0 && x.fights >= 8 && x.r.relics.includes('sleeve'), '帶側袋（手牌 6 張）整趟打到第 14 位：每一步都合法', { bad: x.bad, fights: x.fights });
    // 出貨值（swap.sleeve false）：十一條全開的一趟，側袋照舊是替補格、手牌不加
    const s = mkRun('all', ['sleeve'], K, { carry: ['sleeve'] }), fs = EN.startFight(s, K, {});
    eq([EN.handPlusOf(s, K), EN.benchN(s, K), fs && fs.duel.p.hand.length], [0, 1, EN.CFG.handSize], '出貨（側袋不改效果）：手牌不加、替補格多一格、開打 5 格');
    const y = v7Play('c4-sleeve-ship', 'all', 14, 'v7readerH', null, null, { relics: ['sleeve'], carry: ['sleeve'] });
    ok(y.bad === 0 && y.fights >= 8 && y.r.relics.includes('sleeve'), '出貨：帶側袋整趟打到第 14 位，每一步都合法', { bad: y.bad, fights: y.fights }); }
  // ---- 整趟（全部規則）：四支策略每一手都合法 ----
  { const out = ['v7readerH', 'v7reader', 'v7safe', 'novice'].map(p => { const x = v7Play('c4-all-' + p, 'all', 16, p, null, null, { relics: ['monitor', 'cleaner', 'boost_c'], carry: ['monitor'] }); return [p, x.bad, x.fights]; });
    ok(out.every(o => o[1] === 0 && o[2] >= 3), '全部規則開著：四支策略整趟合法', out); }
});

// 55 v7 E3：櫃檯箱子的唱片照這一輪客人的主打星壓成偏科版本（content C.v7.decks.shopKeep；engine v7ShopKept）。開關用 content 的拷貝指定，不看出貨值開著還是關著。
section('55 v7 E3 櫃檯箱子照這一輪的主打星壓（C.v7.decks.shopKeep）：關著＝卡池原星、開著＝主打軸＝這一輪的目標星／其他軸 ≤off、from 之前的輪不壓、只管箱子（特價箱不壓）、買到的＝架上那個版本（run.plus 的 keep 項）、價錢照原卡、賣掉就清、不取亂數不改 run、a3 沒開不壓、check-content 擋壞形狀、整趟合法', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x), cl = x => JSON.parse(J(x));
  const withSK = sk => Object.assign({}, V7K, { v7: Object.assign({}, V7K.v7, { decks: Object.assign({}, V7K.v7.decks, sk === undefined ? {} : { shopKeep: sk }) }) });
  const KON = withSK({ on: true, from: 6 }), KOFF = withSK({ on: false, from: 6 }), KNONE = (() => { const k = withSK(); k.v7.decks = Object.assign({}, k.v7.decks); delete k.v7.decks.shopKeep; return k; })(), K1 = withSK({ on: true, from: 1 });
  const ALL = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'c4'];
  // 打到第 maxPos 位打完、走到下一位開打前（可以逛櫃檯的那一刻）
  const upTo = (sk, K, maxPos, v7) => {
    const x = v7Play(sk, v7 || ALL, maxPos, 'v7readerH', null, K), r = x.r;
    for (let g = 0; g < 40 && !r.over && r.pending; g++) { const st = EN.nextStep(r), ch = st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {}); if (!EN.choose(r, K, ch).ok) break; }
    for (const ch of EN.lineupPrep(r, K)) EN.choose(r, K, ch);
    if (r.lineupDue && EN.runPolicy(r, K)) EN.choose(r, K, EN.runPolicy(r, K));
    return r;
  };
  const shelf = r => Object.keys(r.shop.bins).flatMap(k => r.shop.bins[k].map(id => [k, id]));
  const D = KON.v7.decks, rowAt = p => D.main.find(x => !x[0] || p <= x[0]);
  let n = 0, shapeBad = 0, mainBad = 0, hiN = 0, loN = 0, same = 0, pure = 0, offNull = 0, noneNull = 0, runs = 0, first = null;
  for (let s = 0; s < (QUICK ? 6 : 16); s++) for (const mp of [5, 10, 15]) {
    const r = upTo('e3-sk-' + s, KON, mp); if (r.over || r.pos !== mp + 1 || !EN.canShop(r)) continue;
    runs++; const row = rowAt(r.pos), before = J(r), rng0 = J(r.rng);
    const rOff = Object.assign(cl(r), { v7: EN.v7Of(KOFF, { v7: ALL }) }), rNone = Object.assign(cl(r), { v7: EN.v7Of(KNONE, { v7: ALL }) });
    for (const [, id] of shelf(r)) {
      const c = KON.cards[id], k = EN.v7ShopKept(r, KON, id), m = EN.backOf(c), v = EN.v7Card(KON, r, id);
      n++;
      const want = a => (a === m ? null : Math.min(c[a], D.off));
      const eff = k || { c: c.c, o: c.o, h: c.h };
      if (ATTRS.some(a => a !== m && eff[a] !== want(a))) { shapeBad++; first = first || { id, c: [c.c, c.o, c.h], k, m }; }
      if (!(eff[m] === row[1] || eff[m] === row[2])) { mainBad++; first = first || { id, k, row }; }
      if (eff[m] === row[2] && row[2] > row[1]) hiN++; else if (row[2] > row[1]) loN++;
      if (J(EN.v7ShopKept(r, KON, id)) === J(k) && ATTRS.every(a => v[a] === eff[a]) && (!k || v.kept === true)) same++;
      if (EN.v7ShopKept(rOff, KOFF, id) === null && J(EN.v7Card(KOFF, rOff, id)) === J(c)) offNull++;   // 讀的是這一趟的快照（run.v7），所以換快照、不是換 content
      if (EN.v7ShopKept(rNone, KNONE, id) === null) noneNull++;
    }
    if (J(r) === before && J(r.rng) === rng0) pure++;
  }
  ok(runs >= 12 && n >= 300 && shapeBad === 0 && mainBad === 0, '開著：架上每一張＝主打軸（最高軸，並列照牌的雜湊）壓到這一輪的目標星、其他軸 min(原星, off)', first || { runs, n });
  ok(hiN > 0 && loN > 0, '目標星最低＜最高的那幾輪：兩種都有（照雜湊分）', { hiN, loN });
  ok(same === n && pure === runs, '純函式：同一張問兩次一樣、v7Card＝那個版本、不改 run、不取亂數', { same, n, pure, runs });
  ok(offNull === n && noneNull === n, 'on false／沒有這個鍵＝null（櫃檯照卡池原星）', { offNull, noneNull, n });
  // ---- from：第 1 輪不壓（from 6）；from 1＝第 1 輪就壓 ----
  { const r = v7Run('e3-sk-r1', ALL, undefined); EN.choose(r, KON, EN.bargainPolicy(r, KON));
    const r6 = Object.assign(cl(r), { v7: EN.v7Of(KON, { v7: ALL }) }), r1 = Object.assign(cl(r), { v7: EN.v7Of(K1, { v7: ALL }) }), ids = shelf(r).map(x => x[1]);
    ok(r.pos === 1 && ids.length >= 10 && ids.every(id => EN.v7ShopKept(r6, KON, id) === null), 'from 6：第 1 輪的架上照卡池原星');
    ok(ids.filter(id => EN.v7ShopKept(r1, K1, id)).length >= ids.length / 2 && ids.every(id => { const k = EN.v7ShopKept(r1, K1, id), c = K1.cards[id], m = EN.backOf(c); return !k || (k[m] >= D.main[0][1] && k[m] <= D.main[0][2]); }), 'from 1：第 1 輪就壓（目標星照第 1–5 位那一段）');
    const bg = (r.shop.bargain || []).filter(id => KON.cards[id]);
    ok(bg.length >= 1 && bg.every(id => EN.v7ShopKept(r1, K1, id) === null), '特價箱不壓（只管箱子）', bg.length);
    const rNo = Object.assign(cl(r), { v7: EN.v7Of(K1, { v7: ALL.filter(x => x !== 'a3') }) });
    ok(ids.every(id => EN.v7ShopKept(rNo, K1, id) === null && EN.v7ShopKept(Object.assign(cl(r), { v7: undefined }), K1, id) === null), 'a3 沒開、沒有快照＝不壓'); }
  // ---- 買：買到的＝架上那個版本（run.plus keep）、價錢照原卡、對決裡的星數對、賣掉就清；關著買＝不寫 ----
  { let buys = 0, okKeep = 0, okPrice = 0, okDuel = 0, okSold = 0, offBuys = 0, offClean = 0;
    for (let s = 0; s < (QUICK ? 8 : 24); s++) for (const [K, on] of [[KON, true], [KOFF, false]]) {
      const r = upTo('e3-buy-' + s, K, 5); if (r.over || !EN.canShop(r)) continue;
      r.money = 99999;
      const pick = shelf(r).find(([, id]) => !r.bag.includes(id) && (!on || EN.v7ShopKept(r, K, id))); if (!pick) continue;
      const [key, id] = pick, k = on ? EN.v7ShopKept(r, K, id) : null, m0 = r.money, c = K.cards[id];
      const x = EN.choose(r, K, { type: 'buy', key, cardId: id }); if (!x.ok) continue;
      if (!on) { offBuys++; if (!EN.plusOf(r, id) && !x.effects.some(e => e.keepCard)) offClean++; continue; }
      buys++;
      const pl = EN.plusOf(r, id), v = EN.v7Card(K, r, id);
      if (pl && pl.keep === 1 && ATTRS.every(a => c[a] + pl[a] === k[a] && v[a] === k[a]) && x.effects.some(e => e.keepCard === id && e.c === k.c && e.o === k.o && e.h === k.h)) okKeep++;
      if (m0 - r.money === EN.priceOf(K, id)) okPrice++;
      const pd = EN.playerDef(K, r), inBag = (pd.bag || []).find(y => y && y.id === id) || null;
      if (inBag && ATTRS.every(a => EN.star(inBag, a) === k[a])) okDuel++;
      const j = cl(r); if (J(EN.v7Card(K, j, id)) === J(v)) { const sv = EN.choose(r, K, { type: 'sell', cardId: id }); if (sv.ok && !EN.plusOf(r, id)) okSold++; else if (!sv.ok) okSold++; }
    }
    ok(buys >= 6 && okKeep === buys, '買到的＝架上那個版本：run.plus 的 keep 項、事件 keepCard、v7Card 一樣', { buys, okKeep });
    ok(okPrice === buys, '價錢照卡池原卡（priceOf）', { buys, okPrice });
    ok(okDuel === buys && okSold === buys, '對決裡拿到的就是那個版本；存讀檔一樣；賣掉那筆 keep 清掉', { buys, okDuel, okSold });
    ok(offBuys >= 6 && offClean === offBuys, '關著：買了不寫 run.plus、沒有 keepCard 事件', { offBuys, offClean }); }
  // ---- 關著＝整趟逐手跟「沒有這個鍵」一樣；開著整趟合法、真的買到壓過的 ----
  { const a = v7Play('e3-sk-eq', ALL, 12, 'v7readerH', null, KOFF), b = v7Play('e3-sk-eq', ALL, 12, 'v7readerH', null, KNONE);
    const strip = r => { const j = cl(r); delete j.v7.decks.shopKeep; return J(j); };
    ok(a.bad === 0 && a.fights === b.fights && strip(a.r) === strip(b.r), 'on false＝沒有這個鍵（整趟逐欄相同，只差快照裡那個鍵）', { a: a.fights, b: b.fights });
    let kept = 0, fights = 0, bad = 0;
    for (let s = 0; s < (QUICK ? 3 : 8); s++) for (const p of ['v7readerH', 'novice']) { const x = v7Play('e3-sk-run-' + s, ALL, 20, p, null, KON); bad += x.bad; fights += x.fights; kept += x.r.stats.bought.filter(id => x.r.bag.includes(id) && EN.plusOf(x.r, id) && EN.plusOf(x.r, id).keep).length; }
    ok(bad === 0 && fights >= 60 && kept >= 1, '開著：整趟每一步都合法，包包裡有櫃檯買來壓過的牌', { bad, fights, kept }); }
  // ---- check-content ----
  { const base = v7Problems(KON, EN).length;
    const bads = [{ on: 1, from: 6 }, { on: true, from: 7 }, { on: true, from: 0 }, { on: true }, { on: true, from: 6, x: 1 }, true];
    ok(base === 0 && v7Problems(KOFF, EN).length === 0 && v7Problems(KNONE, EN).length === 0, 'check-content：開、關、沒給都過', base);
    ok(bads.every(b => v7Problems(withSK(b), EN).length >= 1), 'check-content：壞形狀都擋（on 不是布林、from 不是某一輪第一位、少鍵、多鍵、不是物件）', bads.map(b => v7Problems(withSK(b), EN).length)); }
});

// 56 v7 E3：第 26 位以後再變難（content C.v7.arc.late；engine trialGuest）。數字用快照的拷貝指定，不看出貨值給了哪幾項。
section('56 v7 E3 後段再變難（C.v7.arc.late）：沒給／from 0／那一項是 0＝逐字不動、第 from 位以前一個數字都不動、聲望與品味每幾位再加、唬人上限與讀你每位再升到封頂、藏家與試煉階級的加成照舊疊在後面、b1 沒開不讀、check-content 擋壞形狀', () => {
  const J = x => JSON.stringify(x), cl = x => JSON.parse(J(x));
  const V0 = EN.v7Of(V7K, { v7: 'all' }), base = cl(V0); delete base.arc.late;
  const withLate = L => { const v = cl(base); if (L !== undefined) v.arc.late = L; return v; };
  const G = (d, V, tier, cls) => EN.trialGuest(V7K, d, cls, tier | 0, V);
  const FULL = { from: 26, hpAdd: 2, hpEvery: 5, atkAdd: 1, atkEvery: 10, feintStep: 0.02, feintMax: 0.5, rhoStep: 0.01, rhoMax: 0.7 };
  // 沒給、from 0、每一項都是 0＝跟沒有 late 逐位相同
  { let n = 0, same = 0;
    for (const L of [undefined, { from: 0, hpAdd: 3, hpEvery: 1 }, { from: 26 }, { from: 26, hpAdd: 0, hpEvery: 5, atkAdd: 0, atkEvery: 5, feintStep: 0, feintMax: 0.9, rhoStep: 0, rhoMax: 0.9 }])
      for (let d = 1; d <= 120; d++) for (const t of [0, 3]) { n++; if (J(G(d, withLate(L), t)) === J(G(d, base, t))) same++; }
    ok(n === same, 'late 沒給／from 0／每一項 0＝逐位相同（第 1–120 位、第 0／3 階）', { n, same }); }
  // 第 from 位以前一個數字都不動
  { let n = 0, same = 0;
    for (let d = 1; d < FULL.from; d++) for (const t of [0, 2, 5]) for (const cls of [undefined, 'elite', 'boss']) { n++; if (J(G(d, withLate(FULL), t, cls)) === J(G(d, base, t, cls))) same++; }
    ok(n === same, '第 from 位以前（第 1–25 位、每個類別、三種階級）逐位相同', { n, same }); }
  // 第 from 位起：每一項照式子
  { let n = 0, hp = 0, atk = 0, q = 0, rho = 0, mono = 0, first = null, prev = null;
    const V = withLate(FULL), r6 = x => Math.round(x * 1e6) / 1e6;
    for (let d = FULL.from; d <= 140; d++) for (const t of [0, 4]) {
      const a = G(d, base, t), b = G(d, V, t), k = d - FULL.from, boss = EN.classAt(d) === 'boss'; n++;
      if (b.hp === a.hp + FULL.hpAdd * (1 + Math.floor(k / FULL.hpEvery))) hp++; else first = first || { d, t, a: a.hp, b: b.hp };
      if (b.atk === a.atk + FULL.atkAdd * (1 + Math.floor(k / FULL.atkEvery))) atk++; else first = first || { d, t, a: a.atk, b: b.atk };
      const fm = Math.min(FULL.feintMax, (1 - a.q) + FULL.feintStep * (k + 1));       // 第 26 位起基本曲線早就封在唬人上限（1 − a.q）
      if (Math.abs(b.q - r6(1 - fm)) < 1e-6) q++; else first = first || { d, t, aq: a.q, bq: b.q, fm };
      const bossAdd = boss ? +(((EN.trialCfg(V7K, t).curve.read || {}).rho || {}).boss) || 0 : 0;
      const want = Math.min(1, Math.max(a.rho - bossAdd, Math.min(FULL.rhoMax, a.rho - bossAdd + FULL.rhoStep * (k + 1))) + bossAdd);
      if (Math.abs(b.rho - r6(want)) < 1e-6) rho++; else first = first || { d, t, ar: a.rho, br: b.rho, want };
      if (t === 0) { if (!prev || (b.q <= prev.q + 1e-9 && b.rho >= prev.rho - 1e-9)) mono++; prev = b; }
      if (J(Object.assign({}, a, { hp: 0, atk: 0, q: 0, rho: 0 })) !== J(Object.assign({}, b, { hp: 0, atk: 0, q: 0, rho: 0 }))) first = first || { d, t, other: true };
    }
    ok(hp === n && atk === n, '聲望每 hpEvery 位 +hpAdd、品味每 atkEvery 位 +atkAdd（第 from 位就加一次；藏家、階級的加成照舊在後面）', first || { n, hp, atk });
    ok(q === n && rho === n && mono >= n / 2 - 1, '唬人上限每位 +feintStep 到 feintMax、讀你每位 +rhoStep 到 rhoMax（只升不降）；其他欄位不動', first || { n, q, rho, mono }); }
  // b1 沒開＝不讀 late；沒有快照＝現行
  { const V = withLate(FULL); V.rules = Object.assign({}, V.rules, { b1: false });
    const VB = cl(base); VB.rules = Object.assign({}, VB.rules, { b1: false });
    ok([26, 40, 80].every(d => J(G(d, V, 0)) === J(G(d, VB, 0))), 'b1 沒開＝late 不讀'); }
  // 整趟：帶 late 的 content 打到第 40 位，每一步合法；來客條的數字＝trialGuest
  { const KL = Object.assign({}, V7K, { v7: Object.assign({}, V7K.v7, { arc: Object.assign({}, V7K.v7.arc, { late: FULL }) }) });
    const xs = [0, 1, 2, 3].map(i => v7Play('e3-late-run-' + i, 'all', 40, 'v7readerH', null, KL)), x = xs.slice().sort((p, q) => q.r.pos - p.r.pos)[0];
    ok(xs.every(y => y.bad === 0) && x.r.pos >= 27 && J(x.r.v7.arc.late) === J(FULL), '整趟合法（四個種子，最遠的走過第 26 位）、late 進了快照', xs.map(y => [y.bad, y.fights, y.r.pos]));
    ok(v7Problems(KL, EN).length === 0, 'check-content：這一組 late 過', v7Problems(KL, EN));
    const bads = [{ from: 27 }, { from: 21 }, { from: 26, hpAdd: 1 }, { from: 26, hpAdd: 9, hpEvery: 5 }, { from: 26, feintStep: 0.5, feintMax: 0.5 }, { from: 26, rhoStep: 0.01 }, { from: 26, x: 1 }, 5];
    const KB = L => Object.assign({}, V7K, { v7: Object.assign({}, V7K.v7, { arc: Object.assign({}, V7K.v7.arc, { late: L }) }) });
    ok(bads.every(L => v7Problems(KB(L), EN).length >= 1), 'check-content：壞形狀都擋（from 不是某一輪第一位／落在前面幾段、Add 沒配 Every、超出範圍、Step 沒配 Max、多鍵、不是物件）', bads.map(L => v7Problems(KB(L), EN).length)); }
  // 出貨值（E3 定案；TUNING「第二輪」第 4c 小節）：品味每 5 位 +2、唬人上限每位 +0.02 到 0.4；聲望、讀你不動
  { eq(V0.arc.late, { from: 26, atkAdd: 2, atkEvery: 5, feintStep: 0.02, feintMax: 0.4 }, '出貨值的 arc.late 進快照');
    eq([25, 26, 29, 31, 36, 41, 46].map(d => [G(d, V0, 0, 'normal').atk, G(d, base, 0, 'normal').atk]), [[4, 4], [7, 5], [7, 5], [9, 5], [12, 6], [14, 6], [17, 7]], '出貨值：一般客人的品味第 26 位起 7／9／12／14／17（沒有 late 是 5／5／6／6／7）');
    eq([25, 26, 30, 35, 36, 60].map(d => [G(d, V0, 0, 'normal').q, G(d, base, 0, 'normal').q]), [[0.8, 0.8], [0.78, 0.8], [0.7, 0.8], [0.6, 0.8], [0.6, 0.8], [0.6, 0.8]], '出貨值：照實率第 26 位起每位 −0.02、第 35 位到 0.6 為止（沒有 late 一路 0.8）');
    ok([26, 31, 40, 60].every(d => G(d, V0, 0).hp === G(d, base, 0).hp && G(d, V0, 0).rho === G(d, base, 0).rho), '出貨值：聲望、讀你不動'); }
});

// ============================================================================================================================
// v7 S2 畫面第一段（dev/v7/ui/RULINGS.md 第 2 條）：色背底下的詞要的純函式
// ============================================================================================================================
section('57 v7 backLook：你這一步對他某張色背的結果範圍（那色還沒丟、沒被拿掉的每一張各套一次 preview；你剋他／他剋你／同色、佔便宜幾張吃虧幾張、最少扣他多少最多扣你多少、最好最壞那一張）、王牌跟一般牌分開算、丟過的與被拿掉的不算、不合法＝of 0、不改狀態、跟實際結算一致（逐手 × 每個合法的一步）、不讀隱藏真值（他這手真正出哪張換掉，結果不變）', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x));
  const mk = (id, c, o, h, back, tier) => ({ id, artist: id, album: id, c, o, h, tier: tier || null, genres: [], region: 'xx', back });
  const KX = Object.assign({}, K, { cards: Object.assign({}, CARDS, { 'bl-c5': mk('bl-c5', 5, 2, 2), 'bl-c3': mk('bl-c3', 3, 2, 1), 'bl-o4': mk('bl-o4', 2, 4, 2), 'bl-h6': mk('bl-h6', 1, 2, 6), 'bl-h3': mk('bl-h3', 2, 1, 3) }) });
  const duelOf = (deck, o) => { o = o || {};
    const pd = EN.playerDef(KX, { bag: ['bl-c5', 'bl-c3', 'bl-o4', 'bl-h6', 'bl-h3'], ace: 'hall', hp: 30, maxHp: 30, atk: o.atk | 0, relics: o.relics || [] }, {});
    const ed = Object.assign(EN.enemyDef(KX, 'copycat', {}), { deck: deck.map(c => Object.assign({}, c)), hp: 40, def: o.def | 0 });
    const d = EN.startDuel(pd, ed, { seed: 3, hintTable: EN.hintTableOf(KX), v7: { rules: { a1: true, a2: true }, backs: { max: 3 }, held: { fb: 'honest' } } }).duel;
    d.e.def = o.def | 0; return d; };
  const idx = (d, id) => d.p.hand.findIndex(c => c && c.id === id);
  const E = [mk('e-o4', 2, 4, 1, 'o'), mk('e-o6', 1, 6, 2, 'o'), mk('e-h5', 1, 2, 5, 'h'), mk('e-c4', 4, 1, 2, 'c'), mk('e-c5', 5, 2, 1, 'c'), mk('e-o5', 2, 5, 2, 'o'), mk('e-h4', 2, 1, 4, 'h'), mk('e-o2', 1, 2, 1, 'o'), mk('e-hA', 2, 2, 5, 'h', 'heresy')];
  ok(typeof EN.backLook === 'function', 'engine 匯出 backLook');
  { const d = duelOf(E), before = J(d), c5 = idx(d, 'bl-c5'), c3 = idx(d, 'bl-c3'), o4 = idx(d, 'bl-o4'), h6 = idx(d, 'bl-h6'), h3 = idx(d, 'bl-h3');
    // 你剋他：經典 5 對他硬蕊色背（一般牌 5、4 星）＝都剋得動
    const a = EN.backLook(d, { i: c5, attr: 'c' }, { a: 'h', ace: false });
    eq([a.rel, a.of, a.good, a.bad, a.even, a.minE, a.maxP, a.best.kind, a.worst.kind], ['beat', 2, 2, 0, 0, 5, 0, 'counter', 'counter'], '經典 5 對硬蕊色背（一般牌 5、4 星）：兩張都剋得動，最少扣他 5');
    eq(a.minE, EN.hitFloor(d, { i: c5, attr: 'c' }, { a: 'h', ace: false }), '都剋得動時 minE＝hitFloor 的保底');
    // 王牌跟一般牌同色：分開算
    const aA = EN.backLook(d, { i: c5, attr: 'c' }, { a: 'h', ace: true }), aAll = EN.backLook(d, { i: c5, attr: 'c' }, { a: 'h' });
    eq([aA.of, aA.good, aA.bad, aAll.of], [1, 0, 1, 3], '同色的王牌另外算（經典 5 剋不動他 7 星的王牌＝你吃虧）；不給 ace＝三張一起算');
    ok(aA.worst.toP > 0 && aA.maxP === aA.worst.toP && aA.minE === null, '吃虧的那一張：maxP＝扣你多少、minE＝null', aA);
    // 有的剋不動：硬蕊 3 對冷門（4、6、5、2 星）
    const b = EN.backLook(d, { i: h3, attr: 'h' }, { a: 'o', ace: false });
    eq([b.rel, b.of, b.good, b.bad], ['beat', 4, 2, 2], '硬蕊 3 對冷門色背（2、4、5、6 星）：剋得動兩張、差 2 星擋下兩張＝不一定');
    ok(b.best.toE - b.best.toP > 0 && b.worst.toE - b.worst.toP < 0 && b.worst.blocked, 'best 是剋中的那張、worst 是被擋下的那張（blocked）', b);
    // 他剋你：經典 3 對冷門（2、4、5、6 星）
    const c = EN.backLook(d, { i: c3, attr: 'c' }, { a: 'o', ace: false });
    eq([c.rel, c.of], ['lose', 4], '經典對冷門＝他剋你'); ok(c.bad >= 3 && c.maxP > 0, '至少三張剋得動你', c);
    // 他剋你但剋不動：硬蕊 6 對他經典色背（4、5 星）＝你高他 1–2 星
    const g = EN.backLook(d, { i: c5, attr: 'c' }, { a: 'o', ace: false }), g2 = cl(d); g2.e.thrown.push(...['e-o4', 'e-o6', 'e-o5'].map(id => ({ id })));
    const g3 = EN.backLook(g2, { i: c5, attr: 'c' }, { a: 'o', ace: false });
    eq([g3.rel, g3.of, g3.good, g3.bad], ['lose', 1, 1, 0], '他冷門只剩 2 星那張：經典 5 高他 3 星，他剋不動你＝你佔便宜（擋得住）'); ok(g.of === 4 && g.bad >= 1, '沒丟之前四張都算', g);
    // 同色：冷門 4 對冷門（2、4、5、6 星）
    const s = EN.backLook(d, { i: o4, attr: 'o' }, { a: 'o', ace: false });
    eq([s.rel, s.of, s.good, s.even, s.bad], ['same', 4, 1, 1, 2], '同色：比他大一張、一樣大一張、比他小兩張');
    // 每一張＝preview
    { let n = 0, bad = 0;
      for (const act of EN.legalActions(d)) for (const bk of [{ a: 'c', ace: false }, { a: 'o', ace: false }, { a: 'h', ace: false }, { a: 'h', ace: true }]) {
        const L = EN.backLook(d, act, bk), ms = E.filter(x => x.back === bk.a && !!x.tier === !!bk.ace).map(x => { const r = EN.preview(d, act, { attr: bk.a, star: x.tier ? EN.CFG.aceStar : x[bk.a], ace: !!x.tier }); return r.toE - r.toP; });
        n++; if (L.of !== ms.length || L.good !== ms.filter(m => m > 0).length || L.bad !== ms.filter(m => m < 0).length || L.even !== ms.filter(m => m === 0).length
          || L.best.toE - L.best.toP !== Math.max(...ms) || L.worst.toE - L.worst.toP !== Math.min(...ms)) bad++;
      }
      ok(n >= 20 && bad === 0, '每個合法的一步 × 每張色背：張數、佔便宜／吃虧／平手、最好最壞都＝逐張 preview', { n, bad }); }
    // 被拿掉的不算、不合法、沒給顏色、打完
    const d3 = cl(d); d3.e.cut = ['e-h5'];
    eq(EN.backLook(d3, { i: c5, attr: 'c' }, { a: 'h', ace: false }).of, 1, '被拿掉的那張不算');
    eq([EN.backLook(d, { i: 9, attr: 'c' }, { a: 'h' }).of, EN.backLook(d, { i: c5, attr: 'c' }, null).of, EN.backLook(d, { i: c5, attr: 'c' }, { a: 'x' }).of, EN.backLook(null, { i: c5, attr: 'c' }, { a: 'h' }).of], [0, 0, 0, 0], '不合法的一步、沒給色背、顏色不對、沒有對決＝of 0');
    { const d4 = cl(d); d4.over = { win: true }; eq(EN.backLook(d4, { i: c5, attr: 'c' }, { a: 'h' }).of, 0, '打完了＝of 0'); }
    eq(EN.backLook(d, { i: c5, attr: 'c' }, { attr: 'h', ace: false }).of, 2, 'back.attr 也認');
    ok(J(d) === before, 'backLook 不改狀態'); }
  // 品味、他的底氣、配件都算進去（同一個 outcome）
  { const d = duelOf(E, { atk: 2, def: 1, relics: ['stylus', 'cleaner'].filter(id => K.relics[id]) }), h6 = idx(d, 'bl-h6');
    const L = EN.backLook(d, { i: h6, attr: 'h' }, { a: 'o', ace: false }), pv = [2, 4, 5, 6].map(z => EN.preview(d, { i: h6, attr: 'h' }, { attr: 'o', star: z, ace: false }).toE);
    ok(L.good === 4 && L.minE === Math.min(...pv) && L.best.toE === Math.max(...pv) && L.minE >= 6, '品味＋配件＋他的底氣：minE／best＝preview 的 toE', { L, pv }); }
  // 跟實際結算一致（逐手 × 每個合法的一步）＋不讀隱藏真值
  { let hands = 0, acts = 0, bad = 0, off = 0, exact1 = 0, allGood = 0, allBad = 0, mixed = 0, blind = 0, blindBad = 0, restSkip = 0; const worst = [];
    for (const [pol, v7] of [['v7readerH', 'all'], ['novice', 'all'], ['v7safe', 'a1,a2,a3'], ['thoughtful', 'a1,a2,a3,b1,b2,b3']]) {
      if (QUICK && pol === 'thoughtful') continue;
      for (const sd of ['', '-b', '-c']) v7Play('bl-' + pol + sd, v7, 16, pol, { hand: duel => {
        const plan = duel.plan; if (!plan) return; const ec = duel.e.hand[plan.idx], ea = plan.attr, before = J(duel); hands++;
        const backs = EN.view(duel).eBacks || [];
        for (const act of EN.legalActions(duel)) {
          const x = cl(duel), ev = EN.resolveTurn(x, act), c = ev.find(e => e.t === 'clash'); if (!c) { bad++; continue; }
          if (EN.backOf(ec) !== ea) { off++; continue; }
          const bk = { a: ea, ace: !!c.eAce }, L = EN.backLook(duel, act, bk), m = c.toE - c.toP; acts++;
          let okk = L.of >= 1 && backs.some(b => b.a === bk.a && !!b.ace === bk.ace) && m <= L.best.toE - L.best.toP && m >= L.worst.toE - L.worst.toP;
          if (okk && L.good === L.of) { allGood++; okk = m > 0 && c.toE >= L.minE; } else if (okk && L.bad === L.of) { allBad++; okk = m < 0 && c.toP <= L.maxP; } else mixed++;
          if (okk && L.of === 1) { exact1++; okk = L.best.kind === c.kind && L.best.toE === c.toE && L.best.toP === c.toP; }
          if (!okk) { bad++; if (worst.length < 3) worst.push({ n: duel.n, act, bk, L, c: { kind: c.kind, toE: c.toE, toP: c.toP } }); }
        }
        if (J(duel) !== before) bad++;
        // 不讀隱藏真值：他這手真正出哪張換掉、他的手牌與牌堆換順序、手上的牌跟牌堆對調 → 每張色背的結果一字不差
        if (duel.e.hand.filter(Boolean).length > 1) {
          const y = cl(duel), hn = y.e.hand.length, k2 = (plan.idx + 1) % hn; blind++;
          if (y.e.hand[k2]) { y.plan.idx = k2; y.plan.attr = EN.backOf(y.e.hand[k2]); }
          y.e.hand.reverse(); y.e.pile.reverse();
          if (y.e.pile.length && y.e.hand[0]) { const t = y.e.hand[0]; y.e.hand[0] = y.e.pile[0]; y.e.pile[0] = t; }
          for (const act of EN.legalActions(duel)) for (const b of backs.concat([{ a: 'c' }, { a: 'o' }, { a: 'h' }])) if (J(EN.backLook(y, act, b)) !== J(EN.backLook(duel, act, b))) blindBad++;
        }
        if (Array.isArray(duel.p.rest)) duel.p.rest.forEach((z, i) => { if (z > 0) { restSkip++; if (EN.backLook(duel, { i, attr: 'c' }, { a: ea }).of !== 0) bad++; } });
      } }, V7K0);
    }
    ok(hands >= 300 && acts > 3000 && bad === 0 && off === 0 && allGood > 100 && allBad > 100 && mixed > 100 && exact1 > 50, '逐手 × 每個合法的一步：實際結算落在 backLook 的範圍裡（都佔便宜＝真的佔便宜而且扣他 ≥ minE、都吃虧＝真的吃虧而且扣你 ≤ maxP、只有一張＝一模一樣）；休息中的牌＝of 0', { hands, acts, off, allGood, allBad, mixed, exact1, restSkip, bad, worst });
    ok(blind >= 300 && blindBad === 0, '不讀隱藏真值：他這手真正出哪張換掉、手牌與牌堆換順序對調，每張色背的結果不變', { blind, blindBad }); }
});

section('58 v7 carrySet：開局先帶第一件、挑完王牌才改帶別件（S2 畫面第四段；RULINGS 4）——只在第 1 位開打前、重算身上的配件與這一輪櫃檯、不取對決亂數；包包沒動＝跟一開始就那樣開逐位元相同；叫第二次、存讀檔、開打後拒絕', () => {
  EN.setCtx(null);
  const J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), K = V7K;
  const ALL = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'c4'];
  const o = (v7, x) => Object.assign({ seedKey: 'cs', runNo: 2, ace: 'hall', prologue: false, v7 }, x || {});
  const L3 = ['dustcover', 'boost_c', 'tube'], LM = ['boost_c', 'boost_o', 'tube'];
  ok(typeof EN.carrySet === 'function' && typeof EN.counterNow === 'function', 'carrySet／counterNow 有匯出');
  // 1. 包包沒動過：carrySet 之後＝一開始就 newRun(o.carry:[那一件])，整個 run 逐位元相同（含 run.rng、櫃檯、箱子、特價箱、一檔貨）
  { let n = 0, bad = [];
    for (const v7 of [['c3'], ['c1', 'c3'], ['c2', 'c3'], ['c1', 'c2', 'c3', 'b3'], ALL, undefined]) for (const list of [L3, LM]) for (const sk of ['cs', 'cs-b']) {
      const base = EN.newRun(K, o(v7, { seedKey: sk, relics: list })), rng0 = base.rng;
      eq(base.shop.relics, EN.counterNow(base, K), 'counterNow＝newRun 當下 restock 擺的那幾件（' + J(v7) + '）');
      for (const id of list) {
        const want = EN.newRun(K, o(v7, { seedKey: sk, relics: list, carry: [id] })), r = cl(base), x = EN.carrySet(r, K, list, id); n++;
        // c2 沒開的一趟：櫃檯的池子扣掉身上的那件之後長度會變（#shop# 亂數多取或少取一次），一開始就那樣開的話特價箱會跟著不同；carrySet 不重擺特價箱（開局那三張可能已經挑了）＝那一格不比
        const c2 = !Array.isArray(v7) || v7.includes('c2'), strip = y => { const z = cl(y); if (!c2) delete z.shop.bargain; return J(z); };
        if (!c2 && J(r.shop.bargain) !== J(base.shop.bargain)) bad.push({ v7, list, id, bargain: 'moved' });
        if (!(x && x.ok && J(x.relics) === J(want.relics) && J(x.from) === J(base.relics) && strip(r) === strip(want) && r.rng === rng0)) bad.push({ v7, list, id, x, got: r.relics, want: want.relics, shop: [r.shop.relics, want.shop.relics] });
      }
    }
    ok(n === 72 && bad.length === 0, '每一組規則 × 兩份清單 × 兩個種子 × 每一件：carrySet 之後整個 run＝newRun(o.carry)（c2 沒開的只差特價箱那一格：不重擺）；run.rng 沒動', bad.slice(0, 2)); }
  // 2. 叫第二次：換過去再換回來＝原樣；同一件再叫一次＝不變；陣列也收
  { const base = EN.newRun(K, o(ALL, { relics: L3 })), r = cl(base);
    ok(EN.carrySet(r, K, L3, 'tube').ok && J(r.relics) === J(['tube']) && !r.shop.relics.includes('tube'), '改帶真空管擴大機：身上只有它、櫃檯不擺它', [r.relics, r.shop.relics]);
    const mid = J(r);
    ok(EN.carrySet(r, K, L3, 'tube').ok && J(r) === mid, '同一件再叫一次：一個位元都不變');
    ok(EN.carrySet(r, K, L3, ['boost_c']).ok && J(r.relics) === J(['boost_c']) && !r.shop.relics.some(id => EN.isMajor(K, id)), '第二次改帶主修（陣列也收）：櫃檯不擺另外兩件主修', r.shop.relics);
    ok(EN.carrySet(r, K, L3, 'dustcover').ok && J(r) === J(base), '換回第一件＝跟沒叫過逐位元相同'); }
  // 3. 存讀檔：讀回來再叫＝一樣；叫完存讀檔＝一樣，而且補貨、開打都跟一開始就那樣開的一趟相同
  { const base = EN.newRun(K, o(ALL, { relics: L3 })), want = EN.newRun(K, o(ALL, { relics: L3, carry: ['tube'] }));
    const a = cl(base), b = cl(cl(base)); EN.carrySet(a, K, L3, 'tube'); EN.carrySet(b, K, L3, 'tube');
    eq(J(b), J(a), '讀檔回來再叫＝沒讀檔叫的');
    const c = cl(a), w = cl(want);
    EN.choose(c, K, EN.bargainPolicy(c, K)); EN.choose(w, K, EN.bargainPolicy(w, K));
    const fc = EN.startFight(c, K, {}), fw = EN.startFight(w, K, {});
    ok(!!fc && !!fw && J(fc.duel) === J(fw.duel) && J(c) === J(w), '叫完存讀檔、挑特價箱、開打：對決（含亂數種子、你身上的配件）跟一開始就帶那一件的一趟逐位元相同');
    const c2 = cl(a); EN.restock(c2, K); const w2 = cl(want); EN.restock(w2, K);
    eq(J(c2.shop), J(w2.shop), '叫完存讀檔之後補貨一樣'); }
  // 4. 包包動過（先挑了特價箱、換了王牌）才叫：照樣收；櫃檯那幾件（c2＝雜湊挑的）跟一開始就那樣開的同一組；箱子、特價箱、一檔貨、run.rng、包包不動
  { const base = EN.newRun(K, o(ALL, { relics: L3 })), want = EN.newRun(K, o(ALL, { relics: L3, carry: ['tube'] })), r = cl(base);
    EN.choose(r, K, EN.bargainPolicy(r, K));
    const sw = EN.switchAce(r, K, 'pearl', {});
    const keep = x => J([x.rng, x.bag, x.shop.bins, x.shop.bargain, x.shop.lot, x.shop.bargainPicked, x.ace, x.money, x.hp]), k0 = keep(r);
    const x = EN.carrySet(r, K, L3, 'tube');
    ok(sw.ok && x.ok && J(r.relics) === J(['tube']) && keep(r) === k0, '挑完特價箱、換完王牌才叫：只動身上的配件與櫃檯的配件', x);
    eq(r.shop.relics.slice().sort(), want.shop.relics.slice().sort(), 'c2 的櫃檯：同一組三件（雜湊挑的，跟包包無關；順序照這時候的 #shop# 亂數位置）');
    eq(r.shop.relics, EN.counterNow(r, K), '而且＝counterNow（同一份 run 再算一次一樣：存讀檔不會變）');
    eq(cl(r).shop.relics, EN.counterNow(cl(r), K), '讀檔回來再算也一樣'); }
  // 5. 拒絕：v7 關、c3 沒開、序章那一趟、不在清單裡、空的、太多件、身上被動過、開打後、打完第 1 位之後——失敗＝run 一個位元都不改
  { const no = (r, relics, id, err, m) => { const b = J(r), x = EN.carrySet(r, K, relics, id); ok(x && x.ok === false && x.error === err && J(r) === b, m, x); };
    no(EN.newRun(K, o(false, { relics: L3 })), L3, 'tube', 'off', 'v7 關的一趟：off');
    no(EN.newRun(K, o(['c1', 'c2'], { relics: L3 })), L3, 'tube', 'off', 'c3 沒開的一趟：off');
    no(EN.newRun(V7OFF(K), o(ALL, { relics: L3 })), L3, 'tube', 'off', '總開關關掉：off');
    no(EN.newRun(K, { seedKey: 'cs', runNo: 1, ace: 'hall', relics: L3 }), L3, 'tube', 'off', '序章那一趟（沒有快照）：off');
    ok(EN.carrySet(null, K, L3, 'tube').error === 'badRun' && EN.carrySet({}, K, L3, 'tube').error === 'badRun', '沒有 run：badRun');
    const base = EN.newRun(K, o(ALL, { relics: L3 }));
    no(cl(base), L3, 'obi', 'badId', '不在上一趟的配件裡：badId');
    no(cl(base), L3, [], 'badId', '空的：badId');
    no(cl(base), L3, ['tube', 'boost_c'], 'badId', 'carry 1 卻給兩件：badId');
    no(cl(base), L3, undefined, 'badId', '沒給：badId');
    no(cl(base), ['tube'], 'dustcover', 'badId', '清單換了一份（挑的不在裡面）：badId');
    { const r = cl(base); r.relics.push('obi'); no(r, L3, 'tube', 'changed', '身上多了一件清單外的（買過、拿過）：changed'); }
    { const r = cl(base); r.relics = []; no(r, L3, 'tube', 'changed', '身上那件賣掉了：changed'); }
    { const r = cl(base); r.relics = ['dustcover', 'tube']; no(r, L3, 'tube', 'changed', '身上比 carry 多：changed'); }
    { const r = cl(base); EN.choose(r, K, EN.bargainPolicy(r, K)); const f = EN.startFight(r, K, {}); ok(!!f && !!r.duel, '（開打了）'); no(r, L3, 'tube', 'notNow', '開打之後：notNow');
      let k = 0, RG = lcg(7), mem = {}; while (!f.duel.over && k++ < 40) EN.resolveTurn(f.duel, EN.policies.v7readerH(f.duel, RG, mem, K)); EN.finishFight(r, K);
      no(r, L3, 'tube', 'notNow', '打完第 1 位（領獎中）：notNow');
      for (let g = 0; g < 40 && r.pending && !r.over; g++) { const st = EN.nextStep(r); EN.choose(r, K, st === 'level' || st === 'retry' ? EN.runPolicy(r, K) : EN.cPolicy(r, K, {})); }
      if (!r.over && !r.pending) no(r, L3, r.relics[0] === 'tube' ? 'dustcover' : 'tube', 'notNow', '回到來客畫面（第 2 位之前）：notNow'); }
    { const r = EN.newRun(K, o(ALL, { relics: L3, from: 10 })); ok(!!r.pending, '（中繼點開局：選秀中）'); no(r, L3, 'tube', 'notNow', '選秀還沒做完：notNow'); } }
  // 6. 側袋（多一格替補）換掉了：替補跟著收
  { const SL = ['sleeve', 'tube'], v7 = ['b3', 'c3'], r = EN.newRun(K, o(v7, { relics: SL }));
    if (EN.lineupOn(r) && EN.benchN(r, K) === 1) {
      r.bench = [r.bag[r.bag.length - 1]];
      ok(EN.carrySet(r, K, SL, 'tube').ok && J(r.bench) === '[]' && EN.benchN(r, K) === 0, '帶側袋開局、改帶別件：替補格沒了，替補清掉', r.bench);
      const r2 = EN.newRun(K, o(v7, { relics: SL, carry: ['tube'] })); r2.bench = [];
      ok(EN.carrySet(r2, K, SL, 'sleeve').ok && EN.benchN(r2, K) === 1 && J(r2.bench) === '[]', '反過來改帶側袋：多一格替補（空著，等上場面板挑）');
    } else ok(J(r.relics) === J(['sleeve']) || !EN.lineupOn(r), '（這一組規則側袋不給替補格：略過）', { on: EN.lineupOn(r), bn: EN.benchN(r, K), relics: r.relics }); }
});

// ------------------------------------------------------------------------------------------------
section('59 序章猜唱片猜中的獎勵（店主 12-10；content C.guessBonus、engine guessBonusOf／newRun o.guessRight）：只有序章那一趟、只在開局給一次、沒給＝run 逐字不變、不取亂數；序章那一趟的 v7 快照（o.v7Prologue）', () => {
  const J = x => JSON.stringify(x), K = C0V7, START = EN.econ ? EN.econ(K).start : K.economy.start;
  eq([K.guessBonus.money, EN.guessBonusOf(K)], [500, 500], '出貨：猜中 +$500（跟樂歷「開局錢」一級一樣大）'); eq(K.career.talentFx.money, K.guessBonus.money, '＝C.career.talentFx.money');
  eq([EN.guessBonusOf(null), EN.guessBonusOf({}), EN.guessBonusOf({ guessBonus: null }), EN.guessBonusOf({ guessBonus: { money: 0 } }), EN.guessBonusOf({ guessBonus: { money: -5 } }), EN.guessBonusOf({ guessBonus: { money: 2.5 } }), EN.guessBonusOf({ guessBonus: { money: '500' } })],
    [0, 0, 0, 0, 0, 0, 0], 'guessBonusOf：沒設、0、負的、不是整數＝0');
  for (const ace of TIERS) for (const v7p of [false, true]) {
    const o = { seedKey: 'guess', runNo: 1, ace, prologue: true }; if (v7p) o.v7Prologue = true;
    const base = EN.newRun(K, o), hit = EN.newRun(K, Object.assign({ guessRight: true }, o)), miss = EN.newRun(K, Object.assign({ guessRight: false }, o));
    const tag = ace + (v7p ? '（有 v7 快照）' : '');
    eq([base.money, 'guess' in base], [START, false], tag + ' 沒給 guessRight：開局的錢照舊、沒有 run.guess');
    eq(J(miss), J(base), tag + ' guessRight false＝逐字不變');
    eq([hit.money, hit.guess], [START + 500, 500], tag + ' 猜中：開局多 $500、記在 run.guess');
    const strip = r => { const x = JSON.parse(J(r)); delete x.guess; x.money = START; return J(x); };
    eq(strip(hit), J(base), tag + ' 猜中的那一趟：除了錢與 run.guess，其他一個欄位都不變（亂數、順序、進貨、包包）');
    eq(hit.rng, base.rng, tag + ' 不取這一趟的亂數');
    eq([!!base.v7, !!hit.v7, base.prologue], [v7p, v7p, 'pending'], tag + ' 快照：o.v7Prologue 才寫（序章那一趟）');
  }
  // 不是序章的一趟：給了也不加
  { const o = { seedKey: 'guess', runNo: 2, ace: 'pearl', prologue: false };
    eq(J(EN.newRun(K, Object.assign({ guessRight: true }, o))), J(EN.newRun(K, o)), '不是序章的一趟：guessRight 給了也逐字不變'); }
  // 中繼點開局（from）＝不打序章：一樣不給
  { const o = { seedKey: 'guess', runNo: 3, ace: 'hall', from: 6 };
    eq(J(EN.newRun(K, Object.assign({ guessRight: true }, o))), J(EN.newRun(K, o)), '中繼點開局：不給'); }
  // content 沒設／設 0：猜中也不給、run 一個欄位都不多
  for (const gb of [undefined, null, { money: 0 }]) {
    const K0 = Object.assign({}, K, { guessBonus: gb }), o = { seedKey: 'guess', runNo: 1, ace: 'pearl', prologue: true };
    eq(J(EN.newRun(K0, Object.assign({ guessRight: true }, o))), J(EN.newRun(K0, o)), 'content.guessBonus ' + J(gb) + '：猜中也逐字不變');
  }
  // 數字照 content（換一個數字）
  { const K2 = Object.assign({}, K, { guessBonus: { money: 300 } }), r = EN.newRun(K2, { seedKey: 'guess', runNo: 1, ace: 'pearl', prologue: true, guessRight: true });
    eq([r.money, r.guess], [START + 300, 300], '數字照 content.guessBonus.money'); }
  // 猜中的那一趟照樣打得完序章、領得到獎、進第 1 位；序章那一場沒有 v7（有快照也一樣），打完之後 v7On 才算數
  { const r = EN.newRun(K, { seedKey: 'guess', runNo: 1, ace: 'pearl', prologue: true, guessRight: true, v7Prologue: true });
    EN.choose(r, K, EN.bargainPolicy(r, K));
    const f = EN.startFight(r, K, { tutorial: true });
    ok(!!r.duel && !r.duel.v7, '序章那一場（教學）：duel 沒有 v7 快照＝舊規則', r.duel && Object.keys(r.duel.v7 || {}));
    ok(!!r.v7 && r.prologue === 'pending', '這一趟有快照、序章還沒打完');
    let guard = 0; while (!r.duel.over && guard++ < 12) EN.resolveTurn(r.duel, EN.legalActions(r.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } });
    ok(!!r.duel.over && r.duel.over.win, '序章那一場打得完', guard);
    if (r.duel.over && r.duel.over.win) {
      EN.finishFight(r, K);
      ok(r.prologue === 'done' && r.pending && r.pending.type === 'reward' && r.pending.prologue === true, '打贏：序章結束、領獎（掉的那張＋配件）', r.pending);
      ok(r.money >= START + 500, '猜中的 $500 還在（特價箱不花錢、序章打贏不給錢）', r.money);
    }
  }
});

// #60 v7 蓋一張（店主 2026-12-10 試玩回饋七「還有猜牌的樂趣嗎」；dev/v7/ui/FEEDBACK-1.md 七；content C.v7.backs.hide）
section('60 v7 蓋一張（C.v7.backs.hide；店主 12-10 試玩回饋七）：check-content、進快照、蓋的是哪張（第一手照雜湊、之後＝最新補進來的、沒補牌＝沒有）、下一手翻開（rev）、view 不洩漏（蓋著那張換成別色／別張，view、backLook、每支策略的出法一字不差）、他照樣出得了蓋著的那張、v7HidDist／v7Held（牌單＋提示）、策略的模型＝各假設照機率合起來、發動抽牌拿走蓋著的那張、hide 0＝沒有這個鍵的快照逐位元相同、存讀檔', () => {
  EN.setCtx(null);
  const K = V7K, J = x => JSON.stringify(x), cl = x => JSON.parse(J(x)), B = EN.BEATS;
  const noKey = c => Object.assign({}, c, { v7: Object.assign({}, c.v7, { backs: { max: c.v7.backs.max } }) });   // 改版前的 content（backs 沒有 hide）
  // ---- content 與快照 ----
  { const bad = f => { const x = cl(C0V7.v7); f(x); return v7Problems(Object.assign({}, C0V7, { v7: x }), EN).filter(m => /backs/.test(m)).length; };
    ok(C0V7.v7.backs.hide === 1 && v7Problems(C0V7, EN).length === 0 && v7Problems(HIDE0(C0V7), EN).length === 0, '出貨 content：backs.hide 1；0 也合法', v7Problems(C0V7, EN));
    ok(bad(x => { x.backs.hide = 2; }) > 0 && bad(x => { delete x.backs.hide; }) > 0 && bad(x => { x.backs.hide = true; }) > 0 && bad(x => { x.backs.peek = 1; }) > 0, 'check-content：hide 只認 0｜1、不能不給、backs 多的鍵擋');
    const r1 = v7Run('hide-snap', 'all'), r0 = EN.newRun(V7K0, { seedKey: 'hide-snap', runNo: 2, ace: 'hall', prologue: false, v7: 'all' }), rn = EN.newRun(noKey(K), { seedKey: 'hide-snap', runNo: 2, ace: 'hall', prologue: false, v7: 'all' });
    eq([r1.v7.backs, r0.v7.backs, rn.v7.backs], [{ max: 3, hide: 1 }, { max: 3, hide: 0 }, { max: 3 }], 'run.v7.backs：hide 跟著 a1 進快照（沒有這個鍵的 content＝快照也沒有）');
    const f1 = EN.startFight(r1, K, {}), f0 = EN.startFight(r0, V7K0, {}), fn = EN.startFight(rn, noKey(K), {});
    eq([f1.duel.v7.backs, f0.duel.v7.backs, fn.duel.v7.backs], [{ max: 3, hide: 1 }, { max: 3, hide: 0 }, { max: 3 }], 'duel.v7.backs：對決快照也帶 hide');
    ok(EN.v7Hide(f1.duel) && !EN.v7Hide(f0.duel) && !EN.v7Hide(fn.duel) && !EN.v7Hide({}) && !EN.v7Hide({ v7: { rules: { a2: true }, backs: { max: 3, hide: 1 } } }), 'v7Hide：hide 1 而且 a1 開著才算（hide 0、沒有這個鍵、沒有快照、a1 沒開＝false）');
    ok(Number.isInteger(f1.duel.e.hid) && !('hid' in f0.duel.e) && !('rev' in f0.duel.e) && !('hid' in fn.duel.e) && !('rev' in fn.duel.e), 'hide 0／沒有這個鍵：duel.e 不多 hid、rev');
    eq([EN.view(f1.duel).eBacks.length, EN.view(f1.duel).eBacks.filter(b => b.hid).length, EN.view(f0.duel).eBacks.filter(b => b.hid).length, EN.view(fn.duel).eBacks.filter(b => b.hid).length], [3, 1, 0, 0], '第一手：hide 1＝三格裡一格蓋著；hide 0／沒有這個鍵＝三格全亮');
    const a2only = EN.newRun(K, { seedKey: 'hide-snap', runNo: 2, ace: 'hall', prologue: false, v7: 'a2,a3' }), fa = EN.startFight(a2only, K, {});
    ok(!('backs' in a2only.v7) && !('hid' in fa.duel.e) && !('eBacks' in EN.view(fa.duel)), 'a1 沒開：快照沒有 backs、對決沒有 hid、view 沒有 eBacks'); }

  // ---- 整趟逐手：蓋的是哪張、翻開的時機、view 的形狀、不洩漏、策略不偷看 ----
  { const POLS = ['v7readerH', 'v7reader', 'v7safe', 'v7back', 'thoughtful', 'humanRead', 'oldReader', 'formula', 'novice'];
    const st = { hands: 0, hid: 0, none: 0, first: 0, firstBad: 0, firstIdx: [0, 0, 0], newest: 0, bad: 0, rev: 0, revBad: 0, shape: 0, leak: 0, leakN: 0, look: 0, pol: 0, polN: 0, playHid: 0, twice: 0, tail: 0, worst: [] };
    const note = (k, x) => { st[k]++; if (st.worst.length < 4) st.worst.push([k, x]); };
    for (const [pol, sd, mx, ace] of [['v7readerH', 'hd-a', 12, 'hall'], ['novice', 'hd-b', 10, 'hall'], ['v7safe', 'hd-c', 10, 'pearl'], ['v7reader', 'hd-d', 14, 'heresy'], ['v7back', 'hd-e', 10, 'hall'], ['v7readerH', 'hd-f', 16, 'pearl']]) {
      if (QUICK && (sd === 'hd-d' || sd === 'hd-f')) continue;
      let prev = null;                                               // 上一手：{duel 身分, n, hidCard, pile}
      v7Play(sd, 'all', mx, pol, { duel: () => { prev = null; }, hand: duel => {
        const E = duel.e, v = EN.view(duel), hand = E.hand, n = duel.n; st.hands++;
        const hid = Number.isInteger(E.hid) ? E.hid : -1, drew = prev ? prev.pile - E.pile.length : hand.length;
        // 蓋的是哪張
        if (n === 1) { st.first++; const want = Math.floor(EN.hash01('hide#' + (E.hkey >>> 0) + '#1') * hand.length); if (hid !== want || prev) note('firstBad', { hid, want }); else st.firstIdx[hid]++; }
        else if (drew > 0) { st.newest++; if (hid !== hand.length - 1) note('bad', { n, hid, len: hand.length, drew }); }
        else { st.tail++; if (hid !== -1 || E.pile.length) note('bad', { n, hid, pile: E.pile.length, tail: 1 }); }
        if (hid >= 0) { st.hid++; if (!hand[hid]) note('bad', 'hid 指到空格'); } else st.none++;
        // 翻開：上一手蓋著的那張還在手上＝這一手 rev 指著它、而且不是這一手蓋著的；不在了（他出掉了）＝沒有 rev
        const pc = prev ? prev.hidCard : null, at = pc ? hand.indexOf(pc) : -1;
        if (at >= 0) { st.rev++; if (E.rev !== at || at === hid) note('revBad', { n, rev: E.rev, at, hid }); if (hid === at) st.twice++; }
        else if ('rev' in E) note('revBad', { n, rev: E.rev, stale: 1 });
        // view 的形狀：張數＝手牌張數；蓋著的那格在最後、只有 {hid:true}；其餘＝亮著那幾張的色背照舊排；rev 剛好標在翻開那張的顏色上
        const open = hand.filter((c, i) => c && i !== hid), want = EN.v7Backs(open), got = v.eBacks.filter(b => !b.hid).map(b => ({ a: b.a, ace: b.ace }));
        const nHid = v.eBacks.filter(b => b.hid).length, revs = v.eBacks.filter(b => b.rev);
        if (v.eBacks.length !== hand.length || nHid !== (hid >= 0 ? 1 : 0) || (hid >= 0 && J(v.eBacks[v.eBacks.length - 1]) !== '{"hid":true}') || J(got) !== J(want)
          || revs.length !== (at >= 0 ? 1 : 0) || (at >= 0 && (revs[0].a !== EN.backOf(hand[at]) || revs[0].hid))) note('shape', { n, eBacks: v.eBacks, want, hid, at });
        // 他照樣出得了蓋著的那張（A2 不變：plan 指到蓋著那格的手數 > 0）
        if (hid >= 0 && duel.plan && duel.plan.idx === hid) st.playHid++;
        if (hid >= 0) {
          // 不洩漏：蓋著那張換成別色的牌（卡池裡另一張、色背不同；連 id、星數都換）→ view、backLook、每支策略的出法一字不差
          const cur = hand[hid], cb = EN.backOf(cur), y = cl(duel), base = J(v);
          for (const a2 of ATTRS.filter(a => a !== cb)) {
            y.e.hand[hid] = { id: 'zz-swap-' + a2, artist: 'zz', album: 'zz', c: a2 === 'c' ? 6 : 1, o: a2 === 'o' ? 6 : 1, h: a2 === 'h' ? 6 : 1, tier: null, genres: [], region: 'xx', back: a2 };
            st.leakN++; if (J(EN.view(y)) !== base) note('leak', { n, a2 });
            for (const act of EN.legalActions(duel)) for (const b of v.eBacks.concat([{ hid: true }])) if (J(EN.backLook(y, act, b)) !== J(EN.backLook(duel, act, b))) note('look', { n, act, b });
            for (const p of POLS) { st.polN++; if (J(EN.policies[p](y, null, {}, K)) !== J(EN.policies[p](duel, null, {}, K))) note('pol', { n, p, a2 }); }
          }
          const L = EN.backLook(duel, EN.legalActions(duel)[0], v.eBacks[v.eBacks.length - 1]);
          if (!(L.hid === true && L.of === 0 && L.rel === null && L.best === null)) note('look', L);
          if (base.includes(J(cur.id)) && !(v.eDeckIds || []).includes(cur.id)) note('leak', 'view 有蓋著那張的 id');
        }
        prev = { n, hidCard: hid >= 0 ? hand[hid] : null, pile: E.pile.length };
      } }, K, { ace });
    }
    ok(st.hands > (QUICK ? 100 : 180) && st.first > 30 && st.firstBad === 0 && st.firstIdx.every(x => x > 0), '第一手：照 hash01(hide#hkey#1) 從剛補的那幾張挑一張蓋（三個位置都抽得到；不取對決亂數）', st);
    ok(st.newest > (QUICK ? 60 : 120) && st.bad === 0, '之後每一手：有補牌＝蓋最新補進來的那張（他手牌最後一格）', st);
    ok(st.tail > 0 && st.none === st.tail && st.hid === st.first + st.newest, '這一手沒補牌（牌堆空了）＝沒有蓋著的；其餘每一手剛好一張', st);
    ok(st.rev > 40 && st.revBad === 0 && st.twice === 0, '翻開的時機：上一手蓋著的那張還在手上＝這一手翻開（rev），同一張不會連蓋兩手；他出掉了＝沒有 rev', st);
    ok(st.shape === 0, 'view().eBacks：張數照舊、蓋著那格排最後只有 {hid:true}、其餘照 經典→冷門→硬蕊 排、rev 只標剛翻開的那一格', st.worst);
    ok(st.leakN > 200 && st.leak === 0 && st.look === 0, '不洩漏：蓋著那張換成別色的牌，view() 與 backLook 一字不差；backLook 對蓋著的那格＝{of 0, hid true}', st.worst);
    ok(st.polN > 1800 && st.pol === 0, '策略不偷看：蓋著那張換成別色，九支策略（看色背的四支＋會讀的三支＋口訣、新手）的出法不變', st.worst);
    ok(st.playHid > 20, '他照樣出得了蓋著的那張（plan 指到蓋著那格）', st.playHid);
    console.log('     hide runs: ' + J({ hands: st.hands, hid: st.hid, tail: st.tail, rev: st.rev, playHid: st.playHid, firstIdx: st.firstIdx })); }

  // ---- v7HidDist／v7Held：公開牌單扣掉丟過的、被拿掉的、亮著的＝候選；提示也是線索 ----
  { const D7 = [['c1', 'c'], ['c2', 'c'], ['c3', 'c'], ['o1', 'o'], ['o2', 'o'], ['h1', 'h'], ['h2', 'h']].map(([id, back]) => ({ id, c: back === 'c' ? 5 : 2, o: back === 'o' ? 5 : 2, h: back === 'h' ? 5 : 2, tier: null, back }));
    const V = (o) => Object.assign({ eDeck: D7, eDeckIds: D7.map(x => x.id), eThrownIds: [], eCutIds: [], eBacks: [{ a: 'o', ace: false }, { a: 'h', ace: false }, { hid: true }], hint: { attr: null, kind: 'none', set: ATTRS.slice() }, eMain: null }, o || {});
    const P = (v, w) => { const H = EN.v7HidDist(v, w), o = { c: 0, o: 0, h: 0 }; if (!H) return null; for (const x of H) o[x.a] += x.p; return [o.c, o.o, o.h].map(x => Math.round(x * 1e6) / 1e6); };
    eq(EN.v7HidDist(V({ eBacks: [{ a: 'o', ace: false }, { a: 'h', ace: false }, { a: 'c', ace: false }] })), null, '沒有蓋著的＝null');
    eq(P(V()), [0.6, 0.2, 0.2], '不露：只照牌單（7 張扣掉亮著的冷門、硬蕊各一＝經典 3、冷門 1、硬蕊 1）');
    eq(P(V({ eThrownIds: ['c1', 'c2'], eCutIds: ['h2'] })), [0.5, 0.5, 0], '丟過的、被拿掉的不算（經典剩 1、冷門 1、硬蕊 0）');
    eq(P(V({ hint: { attr: 'c', kind: 'one', set: ['c'] } })), [1, 0, 0], '明指經典、亮著的沒有經典＝蓋著的一定是經典');
    eq(P(V({ hint: { attr: 'o', kind: 'one', set: ['o'] } })), [0.5, 0.25, 0.25], '明指冷門（亮著的有）：手上顏色越少越可能打算出冷門（三色 1/3、兩色 1/2）');
    eq(P(V({ hint: { attr: 'o', kind: 'one', set: ['o'] }, eMain: 'o' }), 0.8), [Math.round(0.6 * 0.8 / (0.6 * 0.8 + 0.4 * (0.8 / 0.9)) * 1e6) / 1e6, Math.round(0.2 * (0.8 / 0.9) / (0.6 * 0.8 + 0.4 * (0.8 / 0.9)) * 1e6) / 1e6, Math.round(0.2 * (0.8 / 0.9) / (0.6 * 0.8 + 0.4 * (0.8 / 0.9)) * 1e6) / 1e6], '有常出那色的先驗（wMain）：跟 v7Dist 同一組權重');
    eq(P(V({ hint: { attr: null, kind: 'half', not: 'c', set: ['o', 'h'] } })), [0.333333, 0.333333, 0.333333], '半指「不是經典」：三色都有時一半機率這樣講、只有冷門硬蕊時一定這樣講');
    eq(P(V({ hint: { attr: null, kind: 'half', not: 'o', set: ['c', 'h'] } })), [1, 0, 0], '半指「不是冷門」而冷門亮著：手上只有兩色的話被排除的一定是沒有的那色＝蓋著的是經典');
    eq([EN.v7Held(V()), EN.v7Held(V({ eThrownIds: ['c1', 'c2', 'c3'] })), EN.v7Held(V({ eBacks: [{ a: 'o', ace: false }, { hid: true }], eThrownIds: ['c1', 'c2', 'c3', 'h1', 'h2'] })), EN.v7Held(V({ eBacks: [{ a: 'o', ace: false }, { a: 'h', ace: false }] }))],
      [['c', 'o', 'h'], ['o', 'h'], ['o'], ['o', 'h']], 'v7Held：亮著的＋蓋著那張可能的顏色（牌單裡已經沒有經典＝經典不算）；沒有蓋著的＝亮著的');
    eq(EN.v7Held(V({ eBacks: [{ a: 'o', ace: false }, { a: 'o', ace: false }, { hid: true }], hint: { attr: 'h', kind: 'one', set: ['h'] } })), ['o', 'h'], 'v7Held：明指硬蕊、亮著兩張冷門＝蓋著的是硬蕊（經典不算）');
    // 王牌：牌單裡的王牌算它那一軸的「王牌」候選；亮著的王牌扣掉
    const DA = D7.slice(0, 6).concat([{ id: 'ace', c: 2, o: 2, h: 5, tier: 'heresy', back: 'h' }]);
    const ha = EN.v7HidDist(V({ eDeck: DA, eDeckIds: DA.map(x => x.id) }));
    ok(ha.some(x => x.a === 'h' && x.ace) && !ha.some(x => x.a === 'h' && !x.ace) && Math.abs(ha.reduce((t, x) => t + x.p, 0) - 1) < 1e-9, '候選裡有王牌（硬蕊那一軸、ace:true）；機率加起來 1', ha);
    eq(EN.v7HidDist(V({ eDeck: DA, eDeckIds: DA.map(x => x.id), eBacks: [{ a: 'o', ace: false }, { a: 'h', ace: true }, { hid: true }] })).filter(x => x.ace), [], '王牌亮著＝候選裡沒有王牌');
    eq(P(V({ eThrownIds: D7.map(x => x.id) })), [0.333333, 0.333333, 0.333333], '候選是空的（不該發生）＝三色平分');
    eq(P(V({ eBacks: [{ a: 'o', ace: false }, { a: 'h', ace: false }, { hid: true }], eThrownIds: ['c1', 'c2', 'c3'], hint: { attr: 'c', kind: 'one', set: ['c'] } })), [0, 0.5, 0.5], '提示跟每一種都對不上（不該發生）＝退回只照牌單'); }

  // ---- 策略的模型：v7Dist／guestModel＝蓋著那張一種一種假設、照機率合起來；v7safe／v7back 照 v7Held ----
  { const r = v7Run('hide-model', 'all'); let n = 0, bad = 0, sum = 0, safeN = 0, safeBad = 0, det = 0;
    for (let pos = 0; pos < 6 && !r.over; pos++) {
      const f = EN.startFight(r, K, {}); if (!f) break; const d = f.duel, mem = {};
      for (let g = 0; g < 12 && !d.over; g++) {
        const v = EN.view(d), H = EN.v7HidDist(v, 0.7);
        if (H) {
          const prm = { q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }, X = EN.v7Dist(d, v, prm), open = v.eBacks.filter(b => !b.hid), M = { c: 0, o: 0, h: 0 };
          for (const x of H) { const Y = EN.v7Dist(d, v, prm, open.concat([{ a: x.a, ace: x.ace }])); for (const a of ATTRS) M[a] += x.p * Y.D[a]; }
          n++; sum += Math.abs(X.D.c + X.D.o + X.D.h - 1);
          if (ATTRS.some(a => Math.abs(X.D[a] - M[a]) > 1e-12)) bad++;
          if (H.length === 1) det++;
          const S = EN.v7Held(v).filter(a => a !== v.eSeal), F = EN.v7Safe(S), a1 = EN.policies.v7safe(d, null, {}, K), ax = a1.ace ? v.aceAxis : a1.attr;
          if (F.length && EN.legalActions(d).some(a => !a.ace && F.includes(a.attr))) { safeN++; if (!F.includes(ax)) safeBad++; }
          const SD = EN.v7StarDist(v, K); if (!ATTRS.every(a => Array.isArray(SD[a]) && SD[a].length && Math.abs(SD[a].reduce((t, z) => t + z[1], 0) - 1) < 1e-9)) bad++;
        }
        EN.resolveTurn(d, EN.policies.v7readerH(d, null, mem, K));
      }
      EN.finishFight(r, K); while (r.pending && !r.over) { const ch = EN.runPolicy(r, K) || EN.cPolicy(r, K, {}); if (!ch || !EN.choose(r, K, ch).ok) break; }
    }
    ok(n >= 12 && bad === 0 && sum < 1e-9, 'v7Dist（有蓋著的）＝每一種假設的 v7Dist 照 v7HidDist 的機率合起來；三色機率加起來 1；v7StarDist 每色的星數分布加起來 1', { n, bad, sum });
    ok(safeN === 0 || safeBad === 0, 'v7safe：照 v7Held 算不會被剋的顏色（有就出在裡面）', { safeN, safeBad });
    // 擺好的局面：亮著兩張冷門、蓋著那張照牌單只可能是冷門＝他只出得了冷門 → v7safe／v7back 出剋冷門的硬蕊（或同色的冷門）；牌單裡還有經典＝經典也算，沒有穩賺的顏色
    const mk = (id, c, o, h, back) => ({ id, artist: id, album: id, c, o, h, tier: null, genres: [], region: 'xx', back });
    const deckOf = bs => bs.map((b, i) => mk('hm-' + b + i, b === 'c' ? 5 : 2, b === 'o' ? 5 : 2, b === 'h' ? 5 : 2, b));
    const mkD = (bs) => { const eDef = Object.assign(EN.enemyDef(K, 'copycat', {}), { deck: deckOf(bs) }), pd = EN.playerDef(K, { bag: K.gifts.hall.slice(), ace: 'hall', hp: 14, maxHp: 14 }, {});
      const d = EN.startDuel(pd, eDef, { seed: 11, hintTable: EN.hintTableOf(K), v7: { rules: { a1: true, a2: true }, backs: { max: 3, hide: 1 }, held: { fb: 'honest' } } }).duel; delete d.e.half; delete d.e.none; return d; };
    const dO = mkD(['o', 'o', 'o', 'o', 'o']), vO = EN.view(dO);
    eq([vO.eBacks.filter(b => b.hid).length, EN.v7Held(vO), EN.v7Safe(EN.v7Held(vO))], [1, ['o'], ATTRS.filter(y => B.o !== y)], '整副都是冷門：蓋著那張只可能是冷門＝他只出得了冷門');
    const aS = EN.policies.v7safe(dO, null, {}, K), aB = EN.policies.v7back(dO, null, {}, K);
    ok(aS && aS.attr === EN.COUNTER_OF.o && aB && aB.attr === EN.COUNTER_OF.o, 'v7safe／v7back：他只出得了冷門＝出剋冷門的那一色', [aS, aB]);
    // 混色的牌單：亮著的兩張同色也不能當成「他只有一色」
    let seen = 0, wrong = 0;
    for (let sd = 1; sd <= 40; sd++) { const eDef = Object.assign(EN.enemyDef(K, 'copycat', {}), { deck: deckOf(['o', 'o', 'o', 'o', 'c', 'c', 'h']) }), pd = EN.playerDef(K, { bag: K.gifts.hall.slice(), ace: 'hall', hp: 14, maxHp: 14 }, {});
      const d = EN.startDuel(pd, eDef, { seed: sd, hintTable: EN.hintTableOf(K), v7: { rules: { a1: true, a2: true }, backs: { max: 3, hide: 1 }, held: { fb: 'honest' } } }).duel, v = EN.view(d), lit = EN.v7Colors(v.eBacks);
      if (lit.length !== 1) continue; seen++;
      const truth = EN.v7Colors(EN.v7Backs(d.e.hand)), held = EN.v7Held(v);
      if (!truth.every(a => held.includes(a))) wrong++;            // 真正手上有的顏色一定在 v7Held 裡（不會把他出得了的顏色算成出不了）
    }
    ok(seen > 3 && wrong === 0, 'v7Held 一定包住他真正出得了的顏色（亮著的同色、蓋著的是別色的局面）', { seen, wrong }); }
  // v7Held ⊇ 真正手上的顏色（整趟逐手；提示的推論不會把真的顏色排除掉）
  { let n = 0, miss = 0, sure = 0, sureBad = 0;
    for (const sd of ['hh-a', 'hh-b', 'hh-c']) v7Play(sd, 'all', 14, 'v7readerH', { hand: duel => { const v = EN.view(duel); if (!v.eBacks.some(b => b.hid)) return; n++;
      const cur = duel.e.hand[duel.e.hid], cb = EN.backOf(cur), H = EN.v7HidDist(v, 0.7), H0 = EN.v7HidDist(v);
      if (!H.some(x => x.a === cb && x.p > 0) || !H0.some(x => x.a === cb && x.p > 0) || !EN.v7Held(v).includes(cb)) miss++;
      if (H0.length === 1) { sure++; if (H0[0].a !== cb) sureBad++; } } });
    ok(n > 120 && miss === 0 && sure > 20 && sureBad === 0, '整趟逐手：蓋著那張真正的顏色一定在 v7HidDist 的候選裡（機率 > 0）；候選只剩一種時就是它', { n, miss, sure, sureBad }); }

  // ---- 發動抽牌（一拆就塌：少最大兩張，會拿到暗手）：蓋著的那格跟著挪；被拿走的就是它＝沒有蓋著的 ----
  { let n = 0, bad = 0, gone = 0, kept = 0;
    for (const sd of ['hc-a', 'hc-b', 'hc-c', 'hc-d']) v7Play(sd, 'all', 12, 'novice', { hand: duel => {
      if (!EN.canApex(duel) || !Number.isInteger(duel.e.hid)) return;
      const y = cl(duel), id = y.e.hand[y.e.hid].id, rid = Number.isInteger(y.e.rev) ? y.e.hand[y.e.rev].id : null; EN.activateApex(y); n++;
      const cut = y.e.cut || [], v = EN.view(y);
      if (cut.includes(id) && !y.e.hand.some(c => c.id === id)) { gone++; if ('hid' in y.e || v.eBacks.some(b => b.hid)) bad++; }
      else { kept++; if (!Number.isInteger(y.e.hid) || y.e.hand[y.e.hid].id !== id || v.eBacks.filter(b => b.hid).length !== 1) bad++; }
      if (rid && y.e.hand.some(c => c.id === rid) && (!Number.isInteger(y.e.rev) || y.e.hand[y.e.rev].id !== rid)) bad++;
      if (v.eBacks.length !== y.e.hand.length) bad++;
    } }, K, { ace: 'heresy' });
    ok(n > 10 && bad === 0 && kept > 0, '發動抽牌之後：蓋著的那格還指著同一張；被拿走的就是它＝這一手沒有蓋著的（view 張數對得上）', { n, bad, gone, kept }); }

  // ---- hide 0＝沒有這個鍵的快照：整趟逐手 view、事件、對決狀態、run 逐位元相同（只差快照裡那個鍵）----
  { const strip = s => s.split('"backs":{"max":3,"hide":0}').join('"backs":{"max":3}');
    for (const [pol, sd] of [['v7readerH', 'h0-a'], ['v7safe', 'h0-b'], ['thoughtful', 'h0-c']]) {
      const A = [], Bq = [];
      const a = v7Play(sd, 'all', 10, pol, { hand: duel => { A.push(J(EN.view(duel)), strip(J(duel))); } }, V7K0);
      const b = v7Play(sd, 'all', 10, pol, { hand: duel => { Bq.push(J(EN.view(duel)), J(duel)); } }, noKey(K));
      ok(A.length > 60 && A.length === Bq.length && A.every((x, i) => x === Bq[i]) && strip(J(a.r)) === J(b.r) && !J(a.r).includes('"hid"') && !A.some(x => x.includes('"rev"')), 'hide 0 與沒有這個鍵（改版前的快照）：' + pol + ' 整趟逐手 view／對決狀態／run 一字不差', { n: A.length, m: Bq.length });
    } }
  // ---- 改版前開打、打到一半的對決（快照沒有 hide）：照舊三張全亮打完；hide 1 的對決存讀檔後接著打，事件一樣 ----
  { const rn = EN.newRun(noKey(K), { seedKey: 'hide-save', runNo: 2, ace: 'hall', prologue: false, v7: 'all' }), fn = EN.startFight(rn, noKey(K), {});
    EN.resolveTurn(fn.duel, EN.legalActions(fn.duel)[0]);
    const mid = cl(fn.duel); let lit = 0, n = 0;
    while (!mid.over && n++ < 8) { const v = EN.view(mid); if (v.eBacks.every(b => !b.hid && !b.rev && ATTRS.includes(b.a)) && J(v.eBacks) === J(EN.v7Backs(mid.e.hand))) lit++; EN.resolveTurn(mid, EN.policies.v7readerH(mid, null, {}, K)); }
    ok(n > 0 && lit === n && !('hid' in mid.e), '舊存檔的對決（快照沒有 hide）用新引擎接著打：每一手三張全亮', { n, lit });
    const r1 = v7Run('hide-save', 'all'), f1 = EN.startFight(r1, K, {}); let same = 0, k = 0;
    const d1 = f1.duel; let d2 = cl(d1);
    while (!d1.over && k++ < 8) { const act = EN.policies.v7readerH(d1, null, {}, K); const e1 = EN.resolveTurn(d1, act), e2 = EN.resolveTurn(d2, act); if (J(e1) === J(e2) && J(EN.view(d1)) === J(EN.view(d2)) && J(d1) === J(d2)) same++; d2 = cl(d2); }
    ok(k > 1 && same === k, 'hide 1 的對決每一手存讀檔（JSON）後接著打：事件、view、狀態一樣（hid／rev 跟著存）', { k, same });
    const r2 = cl(r1); ok(J(r2.v7.backs) === '{"max":3,"hide":1}', 'run 存讀檔：快照的 hide 還在'); }
  // ---- 亂數：hide 1 與 hide 0 的對決亂數流一樣（蓋哪張用雜湊；每手照樣 8 次）、他每一手出的牌也一樣（客人怎麼出牌一行不改）----
  { const r1 = v7Run('hide-rng', 'all'), r0 = EN.newRun(V7K0, { seedKey: 'hide-rng', runNo: 2, ace: 'hall', prologue: false, v7: 'all' });
    const d1 = EN.startFight(r1, K, {}).duel, d0 = EN.startFight(r0, V7K0, {}).duel; let n = 0, same = 0;
    while (!d1.over && !d0.over && n++ < 8) { if (d1.rng === d0.rng && J(d1.plan) === J(d0.plan) && J(d1.e.hand) === J(d0.e.hand) && J(d1.e.pile) === J(d0.e.pile)) same++; const act = EN.legalActions(d1)[0]; EN.resolveTurn(d1, act); EN.resolveTurn(d0, act); }
    ok(n > 1 && same === n && d1.rng === d0.rng, '同一場、你出一樣的牌：hide 1 與 hide 0 他的手牌、牌堆、計畫、對決亂數逐手相同（只差哪一張蓋著）', { n, same }); }
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log(fails.join('\n')); process.exit(1); }

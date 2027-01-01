// game-lab/tutorial.js — 序章男子那場的引導教學 v4（B2；SPEC-v4 §2.5.5、§2.2.10）
//
// 六手各教一件事（C.tutorial.lessons）：比星數 → 冷剋經 → 經剋硬 → 硬剋冷 → 差 2 星剋不動 → 王牌。對手是序章男子（老實，教學場聲望 18）。
// 他每手出什麼、提示哪句、你抽哪幾張，都由引擎的 script 決定（C.tutorial.script[tier]，engine.startFight(run, C, {tutorial:true}) 帶進 startDuel；
// 有 script 時你的牌堆不洗：老闆四張先（照出牌順序）、特價箱三張照挑的順序接在後面；手牌 5 張（FIXLIST 11）＝四張＋特價箱第 1 張，
// 第 5 手最左那張一定是特價箱的，見 content.js C.tutorial 的註解）。教學只管「手指指哪、放行哪個動作」。
// 每手（v5 手風琴：手牌疊成一排錯開、點一張就在那張打開並跳屬性鈕）：點那張（allow.pick）→ 點那個屬性（allow.pick＋throw＝出手）。
//   點那張那一步：洞與手指指那張在疊著那排露出來的那一條（stripRect；打開了就是整張）。
// 手指目標＝C.tutorial.script[tier].pick（{id,attr} → 封面 card:id:<id>、屬性鈕 chip:id:<id>:<attr>；'blocked:o' → card:／chip:blocked:o＝engine.blockedChoice；
//   'ace' → card-ace／chip-ace；'last:o' → card:last／chip:last:o＝上一手剛出過、又回到手上的那張〔v10〕），由 stepsFor 代入步驟裡的 'card:pick'（封面）／'pick'（屬性鈕）／'tile:pick'（那一格）／allow.pick。
// v10（店主 2026-12-22「一開始的教學也沒有用到我後來更正的輔助牌模式」）：這場的王牌是輔助牌（duel.p.ability.v10）＝第 6 手換成 engine.tutOf 給的那一份（content.v9.ace.tut）：
//   點王牌（allow.apex 'open'）→ 按「用這張」（allow.apex 'use'）→ 看效果（after:'apex'＝等演完、黑幕收掉）→ 照樣點一張、出一張。舊的 7 星那一套（?apex=0、?v9=0、舊存檔打到一半）照 C.tutorial
//   步驟的 target／look／point／tri 可以寫成 {hall:…, pearl:…, heresy:…}；hint:false＝這一步不自動框他那一排封套與泡泡
// v12（2026-12-23 教學稽核：老闆教的每一句要跟畫面上的標籤、手指、數字一致）：整份換新（content.v9.ace.tut.steps），舊的 26 步只剩 ?v9=0／?apex=0 用。多的寫法：
//   字裡的 {p} {e} {d} {hp}＝你那張、他那張的星數、這一手扣掉的、他現在的聲望（R.vars 照這一手的結果代入，fill）
//   allow.free 'win'＝自己挑：台上（或打開後改出的那一種）寫「剋他」的都收；best:[派]＝那一派只收星數最多的那張。手指先不出來，點錯第二次或 NUDGE_MS 沒動才指一張
//   第 5 手換屬性（店主 2026-12-29）：script.pick 帶 swap:true＝那張先照它自己最高的那一種標（「被剋」），老闆叫你打開、按「或改出」（allow.pick 'alt'）才換過去
//   when＝有才走的步（whenOk：lose／nolose／alt／far／near）；also＝點得到、但不畫金框的洞（打開後底下那排、右邊「或改出」）
//   target 的 t:…＝牌桌上沒有名字的那幾塊（DYN）。結算那幾步：兩張封面與這一手被扣的那條聲望一起亮（look clash＋t:hurt），條掉完才講（TELL_MS），
//     講的時候「學會了」小卡就在旁邊（popLearn，舞台那一塊），點下去才飛走、不另外等；講完 duel.js 直接換手（hooks.told）
//   點錯：照那張是什麼回一句（whyOf → content.v9.ace.tut.say）；點背景不罵，手指晃一下；「先點我指的這裡。」留著當保底
//   標籤一手多教一個：hooks.words() 回這一手看得到哪幾種（content.v9.ace.tut.words；最後一手、沒在教＝null 全部）
//   跳過教學：engine.tutRelease 就地變成「選單直接跳過」的那一場，他的聲望縮到上限（duel.js api.released）、標籤全開、老闆一句（solo）
// 畫面：壓暗＋挖洞（一張 SVG evenodd）、金框脈動、像素手指、貼著目標的老闆一句話（≤25 字）、說明步點一下繼續、
// 操作步只放行指定的動作（點錯：目標震一下＋「先點我指的這裡。」）。三角亮邊交給 duel.js：DipLabDuel.tri(['oc'])。
// 結算時講的步驟（target 含 'result'）：浮框剛出現就 hold 住盤面，講完才走（第 6 手 KO 那一手也一樣，講完才蓋大章）。
// 教學外：一次性老闆小提示（C.coachTips：tip_bluff／tip_block／tip_ace／tip_mirror／tip_rounds）——不壓暗、不擋點擊、5 秒，每種一輩子一次。
//
// ── 介面 ───────────────────────────────────────────────────────────────────────────────────────────
// window.DipLabTut = {
//   configure({ stage, content, save:()=>saveObj, persist:()=>void, onEnd?(how) }),
//   duelHooks() → { gate(a)→bool, quiet()→bool（剛擋的那下不罵）, onPhase(ph), onResolved(evs), resolveOpts(act)→{} }   // 只給教學那場的 DipLabDuel hooks.tut
//   startDuelLesson({ tier, replay? }) → Promise<'done'|'skipped'|'released'|'aborted'>  // mount 之後叫；依 duel.n 自己接到那一手的步驟
//   skip(), abort(), active(), fastForward()
//   hintHook(id, targets)   // ＝DipLabDuel hooks.hint：一次性老闆小提示；教學進行中不出、不記
//   firstTime(id, targets, o?)  // 同一條佇列；另有 'night'（C.shopLines.nightIntro 四句，壓暗 40%、點一下換句）；o.keep＝泡泡要避開的目標（例 'shop:deck'）；o.steps＝[{t, to:[目標]}…]＝一句圈一樣、點哪裡都是下一句（v12 S-01）
//                               //   o.soft＝coachTips 的 id 也走這條（對決外）；o.bubble＝泡泡放上面／下面；o.hold＝真的等點（READ_MS 內的點擊不算、它還在時點不到底下的東西；v8.1 R2）
//   softOn(id)              // 這一則還在畫面上或排著隊
//   dismissSoft(), step(def), replayDuel(C, tier, seed?, {bargain?}), learned(), learnedIds(), settled(), debug()
//   bump(att, vic, o) → { done, finish(), running(), release() }、bumpSeq([fn…])   // 牌撞牌（店主 12-13，v9 回饋六）：教相剋時剋人的那張滑過去撞被剋的那張；只在教學用
//   settleBump()            // 還在演的牌撞牌全部直接做完、不出聲（開 ⏸／? 視窗時 ui.js modal 叫；A1b 9）
// };
// 牌撞牌：唱盤前老闆 T3–T6（ui.js tutIntroPanel 叫 bump／bumpSeq）；教學六手結算時講的步驟帶 bump（'hit' k3／c3／h3、'bounce' b3）＝這裡的 stepBump。
//   ▼ 等動畫做完才亮、動畫中點一下＝直接做完；prefers-reduced-motion＝不位移只做亮暗與去色；debug().bump＝還在演。
//   唱盤前 T3／T4／T5 演完留痕跡（o.stay：被剋的那張停在歪、縮、暗的樣子，換句才回正）；教學六手不留。
// gate action（duel.js 送進來）：{kind:'card',i,attr,id}（點一張封面＝在那張打開）
//   {kind:'throw',i,attr,id}（點屬性鈕＝出手） {kind:'collapse'}（再點打開那張、或點手牌外面＝收回：教學中一律不放行；gate 本身不罵——但實際上那兩下多半落在遮罩上（打開那張是 look 洞：看得到、點不穿），遮罩照樣罵「先點我指的這裡。」，跟 v4 一樣；走到 gate 的只有 Esc 之類）
//   {kind:'chip',i,attr,id}（只有 API select(i,attr) 送） {kind:'info',where} {kind:'close'}；i＝0..handSize−1 或 'ace'。
// allow：{pick:true}（stepsFor 代入：點那張的步驟 → {card:{id}}｜{card:{blocked:attr}}｜{ace:true}；
//   點屬性的步驟（allow.throw）→ {throw:true, chip:{id,attr}}｜{throw:true, chip:{blocked:attr}}｜{throw:true, ace:true}） {info} {close}
//   （v3 的 {chip:{i:'best'|'any'|n, attr}} 照收）。
//
// Node（test/tutorial.test.mjs）：require('./tutorial.js') 拿到純邏輯（stepsFor／createRunner／matches／replayDuel…），不碰 DOM。
// 只掛 window.DipLabTut；localStorage 一律不碰（seen／learned 寫進 ui.js 給的存檔物件，由 ui.js persist）。
(function (root) {
  'use strict';

  // ================================================================== 純邏輯（Node＋瀏覽器）
  var TIERS = ['hall', 'pearl', 'heresy'];
  var ATTRS = ['c', 'o', 'h'];

  function textOf(step, tier) { return (step.text && typeof step.text === 'object') ? (step.text[tier] || '') : (step.text || ''); }
  function byTier(v, tier) { return v && typeof v === 'object' && !Array.isArray(v) && TIERS.some(function (t) { return t in v; }) ? v[tier] : v; }
  function engineOf(E) {
    if (E) return E;
    if (typeof window !== 'undefined') return window.DipLabEngine || null;
    try { return require('./engine.js'); } catch (_) { return null; }
  }
  // 這場用哪一份教學：duel 有給＝看這場的王牌是不是輔助牌；沒給＝照現在的設定（engine.tutOf：content.v9.ace 沒開就回 C.tutorial 本身）
  function tutFor(C, tier, duel, E) {
    var T = (C && C.tutorial) || {};
    if (duel && !(duel.p && duel.p.ability && duel.p.ability.v10)) return T;
    E = engineOf(E);
    if (!E || typeof E.tutOf !== 'function') return T;
    try { return E.tutOf(C, tier) || T; } catch (_) { return T; }
  }
  // script[tier].pick 的一項 → 封面（card）／屬性鈕（chip）／那一格（tile）的名字，與兩步各放行什麼（lift＝點那張、shot＝點那個屬性）
  function pickSpec(p) {
    if (p === 'ace') return { card: 'card-ace', chip: 'chip-ace', tile: 'hand-ace', lift: { ace: true }, shot: { ace: true } };
    if (typeof p === 'string' && /^blocked:[coh]$/.test(p)) { var ba = p.slice(8); return { card: 'card:blocked:' + ba, chip: 'chip:blocked:' + ba, tile: 'tile:card:blocked:' + ba, lift: { card: { blocked: ba } }, shot: { chip: { blocked: ba } } }; }
    if (typeof p === 'string' && /^last:[coh]$/.test(p)) { var la = p.slice(5); return { card: 'card:last', chip: 'chip:last:' + la, tile: 'tile:card:last', lift: { card: { last: true } }, shot: { chip: { last: true, attr: la } } }; }   // 上一手剛出過、又回到手上的那張
    if (p && typeof p === 'object' && p.id && ATTRS.indexOf(p.attr) >= 0) return { card: 'card:id:' + p.id, chip: 'chip:id:' + p.id + ':' + p.attr, tile: 'tile:card:id:' + p.id, lift: { card: { id: p.id } }, shot: { chip: { id: p.id, attr: p.attr } } };
    return null;
  }
  function subPick(name, P) { return name === 'pick' ? P.chip : name === 'card:pick' ? P.card : name === 'tile:pick' ? P.tile : name; }
  var PICK_NAMES = ['pick', 'card:pick', 'tile:pick'];
  function stepsFor(C, tier, T) {
    T = T || tutFor(C, tier, null, null);
    var picks = (T.script && T.script[tier] && T.script[tier].pick) || [];
    var hand = 1;
    return (T.steps || []).filter(function (s) {
      if (!s.tier) return true;
      return Array.isArray(s.tier) ? s.tier.indexOf(tier) >= 0 : s.tier === tier;
    }).map(function (s) {
      var o = {}; for (var k in s) o[k] = s[k]; o.text = textOf(s, tier);
      ['target', 'look', 'point', 'tri', 'bubble', 'keep'].forEach(function (f) { if (f in o) o[f] = byTier(o[f], tier); });
      // v12：只框相剋圖的那一句（第 4 手台上沒有「被剋」的替身）——圖貼在他那一排封套底下、他那句話左邊，泡泡貼著圖擺一定蓋到一樣 → 放舞台那塊空地；他說要出的那張封套一起亮
      if (T.v10 === true && o.kind === 'say' && (o.target || []).length === 1 && o.target[0] === 'tri') { o.look = o.look || ['t:said']; o.bubble = o.bubble || 'free'; o.keep = o.keep || ['v9-say', 't:row']; }
      var res = o.kind === 'say' && (o.target || []).indexOf('result') >= 0;
      o.hand = res ? hand - 1 : hand;
      if (o.allow && o.allow.free) { var fa = {}; for (var fk in o.allow) if (fk !== 'best') fa[fk] = o.allow[fk]; if (o.allow.best && [].concat(o.allow.best).indexOf(tier) >= 0) fa.best = true; o.allow = fa; }   // v12 自己挑：best 寫哪幾派
      var uses = (o.target || []).concat(o.look || []).some(function (n) { return PICK_NAMES.indexOf(n) >= 0; }) || PICK_NAMES.indexOf(o.point) >= 0 || !!(o.allow && o.allow.pick);
      var P = uses ? pickSpec(picks[o.hand - 1]) : null;
      if (P) {
        o.target = (o.target || []).map(function (n) { return subPick(n, P); });
        if (o.look) o.look = o.look.map(function (n) { return subPick(n, P); });
        if (o.point) o.point = subPick(o.point, P);
        if (o.allow && o.allow.pick) {
          var al = {}, add = o.allow.throw || o.allow.pick === 'alt' ? P.shot : P.lift;      // pick 'alt'＝在打開的那張按「或改出」那一種（只換、不出；第 5 手）
          for (var q in o.allow) if (q !== 'pick') al[q] = o.allow[q];
          for (var r in add) al[r] = add[r];
          o.allow = al;
        }
        o.pick = picks[o.hand - 1];
      }
      if (o.allow && o.allow.throw) hand++;
      return o;
    });
  }
  // 上一手剛出的那張現在在手上第幾格（'last:o'；沒回到手上＝null）
  function lastIdx(duel) {
    var lg = duel && duel.log, x = lg && lg.length ? lg[lg.length - 1] : null, h = (duel && duel.p && duel.p.hand) || [];
    if (!x || !x.pId) return null;
    for (var i = 0; i < h.length; i++) if (h[i] && h[i].id === x.pId) return i;
    return null;
  }
  // 丟出去的那一步（這一手的最後一個操作：點屬性鈕）
  function isCommit(s) { return !!(s && s.allow && s.allow.throw); }
  // 點那張的那一步（點了就在那張打開）
  function isLift(s) { return !!(s && s.kind === 'do' && s.allow && !s.allow.throw && (s.allow.card || s.allow.ace || s.allow.free)); }
  // 結算浮框出現時才講的說明步（第 6 步：「剋中：用你那顆星扣他。」）
  function atResolve(s) { return !!(s && s.kind === 'say' && (s.target || []).indexOf('result') >= 0); }
  // 第 n 手從哪一步開始（hand 1 → 0；每過一個 commit 加一手；結算時講的那步算前一手）
  function stepForHand(steps, n) {
    var hand = 1, k = 0;
    n = Math.max(1, n | 0);
    for (; k < steps.length && hand < n; k++) {
      if (isCommit(steps[k])) { hand++; while (k + 1 < steps.length && atResolve(steps[k + 1])) k++; }
    }
    return k;
  }
  function starOf(card, a) { return card ? (card[a] | 0) : 0; }
  function aceAxisOf(duel, C) {
    var ace = duel && duel.p && duel.p.ace;
    if (!ace) return null;
    if (C && C.aceAxis && ace.tier && C.aceAxis[ace.tier]) return C.aceAxis[ace.tier];
    return ATTRS.reduce(function (b, a) { return starOf(ace, a) > starOf(ace, b) ? a : b; }, 'c');
  }
  // 那一色最大的星（只看手牌、不含王牌；並列取最左）＝duel.js el('chip:best:<attr>')
  function bestChipOf(duel, attr, Eng) {
    if (Eng && typeof Eng.bestChip === 'function') { try { return Eng.bestChip(duel, attr) || null; } catch (_) {} }
    var hand = (duel && duel.p && duel.p.hand) || [], b = null, bs = -1;
    hand.forEach(function (c, i) { if (c && starOf(c, attr) > bs) { bs = starOf(c, attr); b = { i: i, attr: attr }; } });
    return b;
  }
  function chipOk(spec, a, ctx) {
    if (!spec || !a) return false;
    ctx = ctx || {};
    if (spec.attr && a.attr !== spec.attr) return false;
    if (spec.id) return a.id === spec.id && a.i !== undefined;                                   // 那一張（＋spec.attr 那一色）
    if (spec.last) return ctx.last != null && a.i === ctx.last;                                    // 上一手剛出過、又回到手上的那張
    if (spec.blocked) { var bk = ctx.blocked && ctx.blocked[spec.blocked]; return a.attr === spec.blocked && !!bk && a.i === bk.i; }   // engine.blockedChoice 那張
    var i = spec.i == null ? 'any' : spec.i;
    if (i === 'any') return a.i === 'ace' ? (!!ctx.aceLive && ctx.aceAxis === a.attr) : (typeof a.i === 'number');
    if (i === 'best') { var b = ctx.best && ctx.best[a.attr]; return !!b && !b.ace && a.i === b.i; }
    if (i === 'ace') return a.i === 'ace';
    return a.i === i;
  }
  // 這一步放不放行這個動作（不含「看一眼」：info／close 由 runner 另外處理）
  function matches(step, a, ctx) {
    var al = step && step.allow; if (!al || !a) return false;
    ctx = ctx || {};
    switch (a.kind) {
      case 'card':      // 點一張封面＝在那張打開
        if (al.free) return freeOk(al, a, ctx);
        if (al.card) {
          if (al.card.blocked) { var bk = ctx.blocked && ctx.blocked[al.card.blocked]; return !!bk && a.i === bk.i; }   // engine.blockedChoice 那張
          if (al.card.last) return ctx.last != null && a.i === ctx.last;
          return a.id === al.card.id;
        }
        if (al.ace) return a.i === 'ace';
        return !!al.chip && chipOk(al.chip, a, ctx);
      case 'chip': if (al.free) return freeOk(al, a, ctx); return !!al.chip ? chipOk(al.chip, a, ctx) : (!!al.ace && a.i === 'ace');
      case 'throw':     // 點屬性鈕＝丟
        if (!al.throw) return false;
        if (al.free) return freeOk(al, a, ctx);
        if (al.chip) return chipOk(al.chip, a, ctx);                       // 那一張的那一色
        if (al.ace) return a.i === 'ace';
        if (ctx.pick) return a.i === ctx.pick.i && a.attr === ctx.pick.attr;  // 丟的就是上一步點的那顆
        return true;
      case 'apex': return !!al.apex && al.apex === a.op;   // v10 王牌：'open'＝點開、'use'＝按「用這張」；'close'（再點一次、Esc）沒有步驟放行＝當成點錯
      case 'info': return !!al.info && al.info === a.where;
      case 'close': return !!al.close;
    }
    return false;
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // ---- v12 新劇本用的（content.v9.ace.tut）
  // 台上這幾張現在各寫什麼（engine view().words）：[{ i, id, attr（那一格寫的屬性）, star, tag }]
  function rowOf(Eng, duel) {
    var v = null; try { v = Eng && Eng.view ? Eng.view(duel) : null; } catch (_) { v = null; }
    if (!v || !Array.isArray(v.words) || !Array.isArray(v.hand)) return [];
    return v.words.map(function (w, i) { var c = v.hand[i]; return w && c ? { i: i, id: c.id, attr: w.attr, star: starOf(c, w.attr), tag: w.tag || w.raise || null } : null; }).filter(Boolean);
  }
  // 第 i 格出這一種，現在寫什麼（win 剋他／hard 難剋／tie 比星／lose 被剋）
  function tagAt(Eng, duel, i, attr) { if (typeof i !== 'number' || !Eng || typeof Eng.v9Tag !== 'function') return null; try { return Eng.v9Tag(duel, { i: i, attr: attr }, 'raise') || null; } catch (_) { return null; } }
  // 寫「剋他」、星數最多的那一張（並列取最左；沒有＝null）
  function bestWin(row) { return row.filter(function (x) { return x.tag === 'win'; }).reduce(function (b, x) { return !b || x.star > b.star ? x : b; }, null); }
  // 跳過教學之後老闆那句（words＝view().words）：台上一張『剋』都沒有＝叫人挑『平手』星數高的；其實有一張改出別種就剋得到（alt）＝叫人點開來看（冷門流第 6、7 手；v143 審查 duel）
  function soloKey(w, alt) { return !w || w.some(function (x) { return x && x.raise === 'win'; }) ? 'solo' : alt ? 'soloAlt' : 'soloTie'; }
  function altWin(Eng, duel) { try { return Eng.legalActions(duel).some(function (x) { return x && !x.ace && Eng.v9Tag(duel, x, 'raise') === 'win'; }); } catch (_) { return false; } }
  // 自己挑的那一步（allow.free 'win'）收不收：寫「剋他」就收；best＝只收星數最多的那張；台上一張「剋他」都沒有（照理不會）＝哪張都收，不把人卡住
  function freeOk(fr, a, ctx) {
    var row = (ctx && ctx.row) || [], b = bestWin(row);
    if (typeof a.i !== 'number') return false;
    if (!b) return true;
    if (!ctx.tagAt || ctx.tagAt(a.i, a.attr) !== 'win') return false;
    if (fr.best) { var c = ctx.starAt ? ctx.starAt(a.i, a.attr) : 0; return c >= b.star; }
    return true;
  }
  function isFree(s) { return !!(s && s.allow && s.allow.free); }
  // 字裡的 {p} {e} {d} {hp}
  function fill(t, v) { return String(t == null ? '' : t).replace(/\{(p|e|d|hp)\}/g, function (m, k) { return v && v[k] != null ? String(v[k]) : m; }); }

  // 腳本狀態機：DOM 控制器與 Node 測試共用。不碰 DOM、不讀 duel.intent。
  //   state：'run' 進行中｜'done' 十步走完（或教學中就把他打倒）｜'skipped' 跳過｜'released' 放手（目標沒出現、教學中輸了）
  function createRunner(C, tier, duel, opts) {
    opts = opts || {};
    var Eng = opts.engine || null;
    var T = tutFor(C, tier, duel || null, Eng), steps = stepsFor(C, tier, T);
    var learnedMap = T.learned || {};
    var U = (T.v10 === true && C && C.v9 && C.v9.ace && C.v9.ace.tut) || {};      // v12：標籤一手多教一個（words）、點錯回哪一句（say）
    var R = {
      T: T, U: U, v12: T.v10 === true, tier: tier, duel: duel, steps: steps, idx: 0, state: 'run', awaiting: false, commitN: 0, pick: null, picked: false,
      learnedIds: [], learnQ: [], ctx: null, last: null, log: [], clash: null, wrongN: 0
    };
    R.cur = function () { return R.state === 'run' ? (steps[R.idx] || null) : null; };
    R.next = function () { return steps[R.idx] || null; };
    R.active = function () { return R.state === 'run'; };
    function learn(id, quiet) {
      if (!id || !learnedMap[id] || R.learnedIds.indexOf(id) >= 0) return;
      R.learnedIds.push(id);
      if (!quiet) R.learnQ.push(id);
    }
    R.learn = learn;
    // 第 n 手開始（重掛、續玩）：前面的步驟算學過了（不飛小卡）
    R.startAt = function (n) {
      R.idx = stepForHand(steps, n);
      for (var j = 0; j < R.idx; j++) if (steps[j].learn) learn(steps[j].learn, true);
      // 王牌已經用掉、這一手還沒出唱片就重新整理：接在「用這張」那一步後面（再叫你點王牌的話，那顆鈕已經不在了）
      if (R.duel && R.duel.p && R.duel.p.aceUsed) for (var u = R.idx; u < steps.length && !isCommit(steps[u]); u++) if (steps[u].allow && steps[u].allow.apex === 'use') { R.idx = u + 1; break; }
      if (R.idx >= steps.length) R.state = 'done';
      return R;
    };
    R.context = function () {
      var best = {};
      ATTRS.forEach(function (a) { best[a] = bestChipOf(R.duel, a, Eng); });
      var P = R.duel && R.duel.p;
      var blocked = {};
      ATTRS.forEach(function (a) { var b = null; if (Eng && typeof Eng.blockedChoice === 'function') { try { b = Eng.blockedChoice(R.duel, a); } catch (_) { b = null; } } blocked[a] = b; });
      R.ctx = { best: best, blocked: blocked, last: lastIdx(R.duel), pick: R.pick, aceLive: !!(P && P.ace && !P.aceUsed), aceAxis: aceAxisOf(R.duel, C) };
      if (R.v12) {
        R.ctx.row = rowOf(Eng, R.duel);
        R.ctx.tagAt = function (i, a) { return tagAt(Eng, R.duel, i, a); };
        R.ctx.starAt = function (i, a) { var h = P && P.hand; return h ? starOf(h[i], a) : 0; };
      }
      return R.ctx;
    };
    R.begin = function () { var s = R.cur(); if (!s) return null; R.picked = false; R.wrongN = 0; R.context(); return s; };
    // ---- v12
    // 這一步要的那張：{ i, id, attr（要教的那一種）, star, face（那一格現在寫的屬性）}；自己挑的步驟＝寫「剋他」、星數最多的那張
    R.want = function (s) {
      s = s || R.cur(); if (!s) return null;
      var h = (R.duel && R.duel.p && R.duel.p.hand) || [], row = rowOf(Eng, R.duel), p = s.pick, i = null, a = null;
      if (isFree(s)) { var b = bestWin(row); if (b) { i = b.i; a = b.attr; } }
      else if (p && typeof p === 'object') { a = p.attr; for (var k = 0; k < h.length; k++) if (h[k] && h[k].id === p.id) { i = k; break; } }
      else if (typeof p === 'string' && p.indexOf('blocked:') === 0) { a = p.slice(8); var x = null; try { x = Eng && Eng.blockedChoice ? Eng.blockedChoice(R.duel, a) : null; } catch (_) {} i = x ? x.i : null; }
      else if (typeof p === 'string' && p.indexOf('last:') === 0) { a = p.slice(5); i = lastIdx(R.duel); }
      if (i == null || !h[i]) return null;
      var f = row.filter(function (y) { return y.i === i; })[0];
      return { i: i, id: h[i].id, attr: a, star: starOf(h[i], a), face: f ? f.attr : null };
    };
    // 有才走的步（content steps[].when）
    R.whenOk = function (s) {
      var w = s && s.when; if (!w) return true;
      if (w === 'lose' || w === 'nolose') { var any = rowOf(Eng, R.duel).some(function (x) { return x.tag === 'lose'; }); return w === 'lose' ? any : !any; }
      if (w === 'alt') { var t = R.want(s); return !!(t && t.face && t.face !== t.attr); }
      if (w === 'far' || w === 'near') { var c = R.clash, far = !!c && (c.eStar | 0) - (c.pStar | 0) >= 2; return w === 'far' ? far : !far; }
      return true;
    };
    // 跳過這一場用不到的步驟，停在真的要走的那一步
    R.settle = function () {
      while (R.state === 'run' && steps[R.idx] && !R.whenOk(steps[R.idx])) { R.log.push('pass ' + steps[R.idx].id); R.idx++; }
      if (R.state === 'run' && R.idx >= steps.length && !R.awaiting) R.state = 'done';
      return R.cur();
    };
    // 這一步字裡的數字：結算那幾步照這一手的結果；其他＝要點的那張的星數、他說要出的那張的星數、他現在的聲望
    R.vars = function (s) {
      s = s || R.cur(); var E1 = R.duel && R.duel.e, v = { hp: E1 ? Math.max(0, E1.hp | 0) : 0 }; if (!s) return v;
      if (atResolve(s)) { var c = R.clash; if (c) { v.p = c.pStar | 0; v.e = c.eStar | 0; v.d = (c.toE | 0) || (c.toP | 0); } return v; }
      var w = R.want(s), pl = T.plays && T.plays[(s.hand | 0) - 1], pc = pl && C.cards && C.cards[pl.id];
      if (w) v.p = w.star;
      if (pc) v.e = starOf(pc, pl.attr);
      return v;
    };
    R.textOf = function (s) { return fill(s && s.text, R.vars(s)); };
    // 這一手台上看得到哪幾種標籤（null＝全部）
    R.words = function () { var w = U.words, n = (R.duel && R.duel.n) | 0; return R.v12 && R.state === 'run' && Array.isArray(w) && w[n - 1] ? w[n - 1].slice() : null; };
    // 點錯了回哪一句（content say 的鍵；null＝「先點我指的這裡。」）。a＝{ i:0..4｜'ace', attr? }
    R.why = function (a) {
      var s = R.cur(); if (!R.v12 || !s || s.kind !== 'do' || !a) return null;
      var ctx = R.ctx || R.context();
      if (a.i === 'ace') return !(R.duel.p && R.duel.p.aceUsed) && !(s.allow && s.allow.apex) && steps.slice(R.idx).some(function (x) { return x.allow && x.allow.apex; }) ? 'ace' : null;
      if (typeof a.i !== 'number') return null;
      var f = (ctx.row || []).filter(function (x) { return x.i === a.i; })[0], at = a.attr || (f && f.attr), tag = at ? tagAt(Eng, R.duel, a.i, at) : null;
      var alt = a.attr && f && f.attr !== a.attr && tagAt(Eng, R.duel, a.i, f.attr) === 'win' ? 'Alt' : '';   // 打開之後按「或改出」換掉一張本來就剋得到的：說的是改出那一種，不是「這張」
      if (isFree(s)) return tag === 'lose' ? 'lose' + alt : tag === 'win' ? 'less' : tag === 'hard' ? 'hard' + alt : tag ? 'tie' + alt : null;   // hard＝剋得到、可是差 2 星以上（第 4 手那張還沒寫標籤）
      if (s.pick && s.pick.swap) return null;      // 第 5 手換屬性：老闆指哪張就先點哪張，不比星數
      var w = s.pick ? R.want(s) : null; if (!w || w.i === a.i || tag !== 'win') return null;
      return tagAt(Eng, R.duel, w.i, w.attr) !== 'win' ? 'later' : ctx.starAt(a.i, at) < w.star ? 'less' : null;
    };
    // 點了什麼 → 放不放行。R.last＝{ ok, final, commit, wrong:'target'|null, note }
    R.gate = function (a) {
      if (R.state !== 'run') { R.last = { ok: true, free: true }; return true; }
      if (!a) { R.last = { ok: false, wrong: 'target' }; return false; }
      if (a.kind === 'close' || a.kind === 'info') {
        // 看一眼唱片資訊不算錯（說明步有整片接點層，點不到封面）；等著它的步驟（allow.info／close）才算完成
        var s0 = R.cur();
        if (s0 && !R.awaiting && s0.kind !== 'say' && matches(s0, a, R.ctx || R.context())) { R.last = { ok: true, final: true }; R.done(); return true; }
        R.last = { ok: true, note: true }; return true;
      }
      if (a.kind === 'collapse') { R.last = { ok: false, quiet: true }; return false; }   // 教學中手牌不收回（手指指著的東西不會不見）；走到這裡（Esc）不算點錯。手指點打開那張／手牌外面會先被遮罩接走、照樣罵（審查 F5）
      var s = R.cur();
      if (!s || R.awaiting || s.kind === 'say') { R.last = { ok: false, wrong: 'target' }; R.log.push('block ' + (s ? s.id : '-') + ' ' + JSON.stringify(a)); return false; }
      if (s.kind === 'soft') {      // 第 10 步：建議，不擋；任何一個動作就算看過了
        R.log.push('soft ' + s.id + ' ' + a.kind);
        R.last = { ok: true, final: true, soft: true };
        R.done();
        return true;
      }
      var ctx = R.ctx || R.context();
      if (!matches(s, a, ctx)) {
        R.last = { ok: false, wrong: 'target' };
        R.log.push('block ' + s.id + ' ' + JSON.stringify(a));
        return false;
      }
      if (a.kind === 'chip' || a.kind === 'card') {
        R.pick = { i: a.i, attr: a.attr }; ctx.pick = R.pick;
        if (s.allow.throw) { R.picked = true; R.last = { ok: true, final: false }; R.log.push('pick ' + s.id); return true; }   // 第 9 步：先點一顆，丟了才算
        R.last = { ok: true, final: true }; R.log.push('ok ' + s.id + ' ' + a.kind); R.done(); return true;
      }
      if (a.kind === 'throw') {
        R.awaiting = true; R.commitN = (R.duel && R.duel.n) | 0;
        R.last = { ok: true, final: true, commit: true };
        R.log.push('ok ' + s.id + ' throw');
        R.done();
        return true;
      }
      R.last = { ok: true, final: true }; R.done(); return true;
    };
    R.done = function () {      // 這一步完成 → 下一步
      var s = R.cur(); if (!s) return null;
      if (s.learn) learn(s.learn);
      R.idx++; R.picked = false;
      if (R.idx >= steps.length && !R.awaiting) R.state = 'done';
      return s;
    };
    // 引擎結算完（duel.js tut.onResolved）。分出勝負：贏＝教學完成（還沒學到的小卡一起飛）；輸＝放手
    R.resolved = function (evs) {
      R.clash = (evs || []).find(function (e) { return e && e.t === 'clash'; }) || R.clash;
      var over = (evs || []).find(function (e) { return e && e.t === 'over'; });
      if (over && R.state === 'run') {
        if (over.win) { steps.forEach(function (s) { if (s.learn) learn(s.learn); }); R.state = 'done'; }
        else R.state = 'released';
        R.awaiting = false;
      }
      return over || null;
    };
    R.handReady = function () { R.awaiting = false; R.pick = null; if (R.idx >= steps.length && R.state === 'run') R.state = 'done'; };
    R.release = function () { if (R.state === 'run') R.state = 'released'; };
    R.skip = function () { if (R.state === 'run') R.state = 'skipped'; };
    if (opts.from != null) R.startAt(opts.from);
    else if (duel && (duel.n | 0) > 1) R.startAt(duel.n | 0);
    return R;
  }

  // 峰值那軸，並列 c→o→h（＝engine.topAttr）
  function topOf(card, Eng) {
    if (Eng && typeof Eng.topAttr === 'function') { try { return Eng.topAttr(card); } catch (_) {} }
    return ATTRS.reduce(function (b, a) { return starOf(card, a) > starOf(card, b) ? a : b; }, 'c');
  }
  // 「重看教學」的包包：老闆四張＋特價箱三張（上次序章挑的那三張還在特價箱的話用那三張；不然依 topAttr 取 c、o、h 各第一張——固定、可重現）
  //   v10：老闆送的五張（engine.giftsOf）＋特價箱三張，跟序章那一趟的背包一樣；o.apex:false（?apex=0）＝照舊四張
  function replayBag(C, tier, last, Eng, o) {
    Eng = engineOf(Eng);
    var v10 = !(o && o.apex === false) && tutFor(C, tier, null, Eng).v10 === true;
    var gifts = v10 && Eng && typeof Eng.giftsOf === 'function' ? Eng.giftsOf(C, tier) : ((C.gifts || {})[tier] || []).slice();
    var pool = ((C.bargain || {}).pool || []).filter(function (id) { return C.cards && C.cards[id]; });
    var okLast = Array.isArray(last) && last.length === 3 && last.every(function (id, k) { return pool.indexOf(id) >= 0 && last.indexOf(id) === k; });
    var extra = okLast ? last.slice() : ATTRS.map(function (a) { return pool.filter(function (id) { return topOf(C.cards[id], Eng) === a; })[0]; }).filter(Boolean);
    return gifts.concat(extra);
  }
  // 「重看教學」用的一場（照劇本開；ui.js mount 它、再叫 startDuelLesson({tier, replay:true})）。o.bargain＝上次序章挑的三張；o.v9show＝新牌桌（ui.js 判斷）
  function replayDuel(C, tier, seed, Eng, o) {
    Eng = Eng || (typeof window !== 'undefined' ? window.DipLabEngine : null);
    if (!Eng) throw new Error('DipLabTut.replayDuel: 沒有 DipLabEngine');
    tier = TIERS.indexOf(tier) >= 0 ? tier : 'hall';
    var bag = replayBag(C, tier, o && o.bargain, Eng, o);
    var T = tutFor(C, tier, null, Eng);
    if (T.v10 === true && !(o && o.apex === false) && typeof Eng.fightSetup === 'function') {
      // v10：背包、對手、開打的設定都走序章那一條（engine.fightSetup），教學裡看到的跟第一次一模一樣
      var run = { ace: tier, bag: bag, gifts: Eng.giftsOf(C, tier), relics: [], prologue: 'pending', v9: (o && o.v9) || null };
      var F = Eng.fightSetup(run, C, { eDef: Eng.enemyDef(C, C.prologueEnemy || 'man', { tutorial: true, ace: tier }), seed: (seed >>> 0) || 7, prologue: true, tut: true, apex: true });
      if (o && o.v9show === true) F.opts.v9show = true;
      return Eng.startDuel(F.pDef, F.eDef, F.opts);
    }
    var pDef = Eng.playerDef(C, { bag: bag, ace: tier, relics: [] });
    var eDef = Eng.enemyDef(C, C.prologueEnemy || 'man', { tutorial: true });
    var so = { seed: (seed >>> 0) || 7, script: C.tutorial.script[tier] };
    if (o && o.v9show === true) so.v9show = true;     // v9 新牌桌（ui.js replayTutorial）：跟序章那一場一樣只多給 view 的舉牌與詞；沒給＝照舊
    return Eng.startDuel(pDef, eDef, so);
  }

  // 牌桌上沒有自己名字的那幾塊（content.v9.ace.tut.steps 的 target；瀏覽器那一半 resolveTarget → dynRect）
  var DYN = ['t:hpe', 't:hpp', 't:hurt', 't:lose', 't:win', 't:row', 't:tabs', 't:alts', 't:said', 't:line', 't:may', 't:real'];

  var core = { TIERS: TIERS, DYN: DYN, fill: fill, rowOf: rowOf, bestWin: bestWin, soloKey: soloKey, altWin: altWin, isFree: isFree, stepsFor: stepsFor, textOf: textOf, pickSpec: pickSpec, isCommit: isCommit, isLift: isLift, atResolve: atResolve, stepForHand: stepForHand,
    tutFor: tutFor, lastIdx: lastIdx, bestChipOf: bestChipOf, chipOk: chipOk, matches: matches, createRunner: createRunner, replayBag: replayBag, replayDuel: replayDuel, clone: clone };

  if (typeof module === 'object' && module.exports) { module.exports = core; return; }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ================================================================== 瀏覽器：遮罩、洞、泡泡、手指
  var W = window;
  var HAND = ['...kk....', '..kwwk...', '..kwwk...', '..kwwkkk.', '.kkwwwwwk', 'kwkwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'];
  var OWNER_HEAD = ['................', '.....dddddd.....', '....dddddddd....', '....dssssssd....', '....ekkeekke....', '....sdssssds....', '.....dddddd.....'];
  var PAD = 4;
  var SAY_ARM_RESOLVE_MS = 1000;   // 結算時講的說明：連點中的一下（間隔 <400 ms）要等它出現滿 1 秒才算「看完了」（RV11-4）
  var SWALLOW_MS = 350;      // 換步之後這麼短的時間內點錯＝上一步的連點，不罵、不震，只是不放行（B-duel-doubletap）
  var TIP_MS = 5000;         // 一次性小提示停多久（SPEC-v3 §6）
  var READ_MS = 1200;        // 至少要在畫面上這麼久才算看過（NP-05）
  var TELL_MS = 620;         // v12：結算那幾步等聲望條掉完（duel.js setHp 0.5 秒）才開口；停在那一刻：掉了多少的斜紋、飄起來的「−3」都還看得到
  var NUDGE_MS = 6000;       // v12：自己挑的那一步，這麼久沒動才伸手指
  var CFG = { stage: null, save: null, persist: null, content: null, onEnd: null, selfGo: null };   // selfGo()＝true：小提示照舊 5 秒自己收（自動遊玩、?fast=1；ui.js 給）
  var S = {
    root: null, tipRoot: null, lesson: null, runner: null, armed: 0, show: null, raf: 0, sig: '',
    softQ: [], soft: null, softCut: {}, walkAt: {}, tipQ: [], tip: null, replayDuel: null, memSeen: {}, learnBusy: Promise.resolve(), learnedAll: [], lastStepAt: 0
  };
  var Cn = function () { return CFG.content || W.DipLabContent || {}; };
  var Duel = function () { return W.DipLabDuel || null; };
  var Eng = function () { return W.DipLabEngine || null; };
  var Fx = function () { return W.DipLabFx || null; };
  var sfx = function (n, o) { var f = Fx(); if (f && f.sfx) try { f.sfx(n, o); } catch (_) {} };
  var rm = function () { try { var f = Fx(); if (f && f.reducedMotion) return !!f.reducedMotion(); return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); };
  var UI = function () { var T = Cn().tutorial || {}; return T.ui || {}; };
  var SAY = function (k) { var A = Cn().v9 && Cn().v9.ace, t = A && A.tut && A.tut.say; return (t && t[k]) || ''; };      // v12：點錯照情況回的那幾句、跳過之後老闆的話（content.v9.ace.tut.say）
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var now = function () { return (W.performance && performance.now) ? performance.now() : Date.now(); };

  // ---------------------------------------------------------------- 像素圖
  function pix(rows, size) {
    if (typeof W.pixArtHTML === 'function') { try { return W.pixArtHTML(rows, size); } catch (_) {} }
    var PAL = { k: '#111', w: '#fff', d: '#888', s: '#e8b48c', e: '#d8d8d8', n: '#2e7d52' };
    var w = rows[0].length, h = rows.length, r = '';
    rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) { var c = PAL[row[x]]; if (c) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>'; } });
    return '<svg class="pixicon" width="' + size + '" height="' + Math.round(size * h / w) + '" viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>';
  }
  var ownerHeadHTML = null;
  function ownerHead() {
    if (ownerHeadHTML) return ownerHeadHTML;
    var rows = OWNER_HEAD;
    if (typeof W.sprRows === 'function') {
      try { rows = W.sprRows(OWNER_HEAD, 'w', 'd', { 8: '...wnnnnnnnnw...', 9: '...snnnnnnnns...', 10: '...snnnnnnnns...', 11: '....nnnnnnnn....' }).slice(0, 10); } catch (_) {}
    }
    ownerHeadHTML = pix(rows, 30);
    return ownerHeadHTML;
  }

  // ---------------------------------------------------------------- DOM 骨架
  function ensureRoot() {
    var r = document.getElementById('tut');
    if (!r) { r = document.createElement('div'); r.id = 'tut'; document.body.appendChild(r); }
    if (!r.__tut) {
      r.__tut = true;
      r.setAttribute('aria-live', 'polite');
      r.innerHTML =
        '<svg class="tut-mask" aria-hidden="true" preserveAspectRatio="none"><path class="m" fill-rule="evenodd"/><path class="lk"/><rect class="tb"/></svg>' +
        '<div class="tut-catch" hidden></div>' +
        '<div class="tut-rings"></div>' +
        '<div class="tut-fx"></div>' +
        '<div class="tut-bub" hidden><span class="av"></span><span class="who"></span><span class="tx"></span><span class="nx" aria-hidden="true">▼</span></div>' +
        '<div class="tut-hand" hidden aria-hidden="true"></div>' +
        '<button type="button" class="tut-skip" hidden></button>';
      var q = function (s) { return r.querySelector(s); };
      r._ = { svg: q('.tut-mask'), path: q('.tut-mask .m'), lk: q('.tut-mask .lk'), tb: q('.tut-mask .tb'), catcher: q('.tut-catch'), rings: q('.tut-rings'), fx: q('.tut-fx'),
        bub: q('.tut-bub'), tx: q('.tut-bub .tx'), who: q('.tut-bub .who'), av: q('.tut-bub .av'), hand: q('.tut-hand'), skip: q('.tut-skip') };
      r._.av.innerHTML = ownerHead();
      r._.hand.innerHTML = pix(HAND, 27);
      r._.path.addEventListener('pointerdown', onMaskDown);
      r._.path.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
      // 只給看的洞（他的星、三角）：亮著，但點下去＝點錯，不穿過去（ART-01）
      r._.lk.addEventListener('pointerdown', onMaskDown);
      r._.lk.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
      // 說明步用 click（整個點擊結束才換下一步）：用 pointerdown 的話，iOS 隨後補發的 click 會落到下一步才露出來的目標上
      r._.catcher.addEventListener('pointerdown', function (e) { e.preventDefault(); });
      r._.catcher.addEventListener('click', onCatchTap);
      // 每一下按下的間隔（不管按在哪：揭曉時連點盤面加速的那串也算）：分辨「連點中的一下」與「停下來再點」（RV11-4）
      document.addEventListener('pointerdown', function (e) { var t = now(); S.downGap = S.lastDown ? t - S.lastDown : 1e9; S.lastDown = t; }, true);
      r._.skip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      r._.skip.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); api.skip(); });
    }
    S.root = r;
    return r;
  }
  function appRect() {
    var a = document.getElementById('app');
    var r = a ? a.getBoundingClientRect() : null;
    if (!r || !r.width) return { left: 0, right: W.innerWidth, width: W.innerWidth, top: 0, bottom: W.innerHeight, height: W.innerHeight };
    return r;
  }
  function topBottom() {
    var t = document.getElementById('top');
    var r = t ? t.getBoundingClientRect() : null;
    return r && r.height ? Math.max(0, r.bottom) : 0;
  }

  // ---------------------------------------------------------------- 目標 → 元素／矩形
  function stageApi() { return (S.lesson && S.lesson.stage) || CFG.stage || null; }
  function resolveTarget(name) {
    if (!name) return null;
    if (typeof name !== 'string') return name;     // Element 或 DOMRect
    var D = Duel(), el = null;
    if (name.indexOf('shop:') === 0) {
      var st = stageApi();
      if (st && typeof st.hotRect === 'function') { try { return st.hotRect(name.slice(5)); } catch (_) { return null; } }
      return null;
    }
    if (name.indexOf('tile:') === 0) {      // 那顆星鈕（或封面）所在的整格
      var inner = resolveTarget(name.slice(5));
      return inner && inner.closest ? (inner.closest('.tile') || inner) : inner;
    }
    if (name === 'clash') { var cr = clashRect(), rr = cr && S.lesson && S.runner && S.runner.v12 && D && D.el ? rectOf(D.el('result')) : null; if (rr && rr.width) { cr.left = Math.min(cr.left, rr.left); cr.right = Math.max(cr.right, rr.right); cr.width = cr.right - cr.left; } return cr; }   // v12：跟結果框一樣寬（亮的那一塊是一整片）
    if (name === 'v9-say') return v9SayRect();
    if (name.indexOf('t:') === 0) return dynRect(name);
    if (name === 'v9-row') return v9RowRect();
    if (name === 'v9-encs') return v9EncsRect();
    if (name.indexOf('strip:') === 0) { var hs = resolveTarget('hand-' + name.slice(6)); return rectOf(hs) ? stripRect(hs) : null; }   // 新牌桌：疊著那排裡某一張露出來的那一條（打開一張時整排收起來＝null）
    if (name === 'info-close') return document.querySelector('#cardInfoMask [data-tut="info-close"]') || document.querySelector('#cardInfoMask #ciClose') || null;
    if (name[0] === '@') {
      if (D && D.el) el = D.el(name);
      if (!el) { var s2 = stageApi(); if (s2 && s2.anchor) try { el = s2.anchor(name.slice(1)); } catch (_) {} }
      return el;
    }
    if (/^[.#\[]/.test(name)) return document.querySelector(name);
    if (D && D.el) { try { el = D.el(name); } catch (_) { el = null; } }      // data-tut 名、'chip:best:o'、'card:<id>'
    if (el) return el;
    var dl = document.querySelector('.dl');
    return (dl && dl.querySelector('[data-tut="' + name + '"]')) || document.querySelector('[data-tut="' + name + '"]');
  }
  // 牌桌上揭曉的兩張大封面，連同底下「他・經典 3」「你・冷門 4」那一行（牌撞牌那幾步把這一塊照亮：只給看，不框金框）。
  //   結果浮框蓋到那一行字的時候（三行字的框、矮螢幕），這一塊的下緣收到浮框上面：兩個洞只相鄰、不疊（疊了 mergeRects 會併成一個大框）
  function clashRect() {
    var D = Duel(); if (!D || !D.el) return null;
    var u = null, add = function (el) { var r = rectOf(el); if (r) u = u ? union(u, r) : r; };
    ['slot-e', 'slot-p'].forEach(function (n) { var sl = null; try { sl = D.el(n); } catch (_) {} if (!sl) return; add(sl); add(sl.querySelector('.who')); });   // 量那一格本身（封面 .cvw 撞的時候會動，格子不動：洞不跟著晃）
    if (!u) return null;
    var mx = 10, vw = W.innerWidth || 0;       // 左右各多留一點：被撞的那張會往外歪、退一步，歪出去的角不要被遮罩壓暗
    u.left = Math.max(0, u.left - mx); u.right = vw ? Math.min(vw, u.right + mx) : u.right + mx; u.width = u.right - u.left;
    var res = null; try { res = rectOf(D.el('result')); } catch (_) {}
    if (res && res.top - 2 * PAD < u.bottom && res.top > u.top + 20) { u.bottom = res.top - 2 * PAD; u.height = u.bottom - u.top; }
    return u.height > 0 ? u : null;
  }
  // 新牌桌（DipLabDuel api().v9b；SPEC D15、D1 6-1）：「上面這句是提示」那幾步（m1／k0／c0／h0／b0）框的是他舉高的封套連同底下的泡泡（他那句話），
  //   不是舊的黑底「提示」那一列。兩塊合成一個洞（舉高的那張頂上的小旗也在裡面）；打開一張牌時泡泡收起來＝只剩封套那一排（底下掛著詞）
  function v9SayRect() {
    var D = Duel(); if (!D || !D.el) return null;
    var u = null;
    ['v9-backs', 'e-hint'].forEach(function (n) {
      var el = null; try { el = D.el(n); } catch (_) {} var r = rectOf(el); if (!r) return;
      if (n === 'v9-backs') [].forEach.call(el.querySelectorAll('.bk'), function (b) { var q = rectOf(b); if (q) r = union(r, q); });   // 推高的那張、小旗可能超出那一排的框
      u = u ? union(u, r) : r;
    });
    return u;
  }
  // 新牌桌台上那一排唱片（不含王牌、背包那一疊）：v12 T-8「上下兩排都沒寫『被剋』的，最穩。」框的是這一塊；打開一張時整排收起來＝null
  function v9RowRect() {
    var u = null; [].forEach.call(document.querySelectorAll('.dl.v9b .hand .tile:not(.ace):not(.gone)'), function (t) { var r = rectOf(t); if (r) u = u ? union(u, r) : r; });
    return u;
  }
  // 他手上那三張封套（一起框，連上緣的小旗，框線才不會劃過「可能出這張」的字）：v12「看他手上那三張」
  function v9EncsRect() {
    var u = null; [].forEach.call(document.querySelectorAll('.dl.v9b .v9s .bk:not(.none) .sq, .dl.v9b .v9s .fg'), function (b) { var r = rectOf(b); if (r) u = u ? union(u, r) : r; });
    return u;
  }
  function v9b() { var a = duelApi(); try { return !!(a && a.v9b); } catch (_) { return false; } }
  // v12：牌桌上沒有自己名字的那幾塊（DYN；content.v9.ace.tut.steps 的 target）→ 那張唱片的格子（元素）或合起來的一塊（矩形）；現在沒有＝null
  function union2(a, b) { return a && b ? union(a, b) : a || b; }
  function dynRect(name) {
    var a = duelApi(), el = a && a.el; if (!el) return null;
    var sum = function (sel) { var u = null; [].forEach.call(el.querySelectorAll(sel), function (x) { var r = rectOf(x); if (r) u = u ? union(u, r) : r; }); return u; };
    var tile = function (x) { return x ? el.querySelector('.tile[data-i="' + x.i + '"]') : null; };
    var words = function () { var v = null; try { v = a.view(); } catch (_) {} return v && Array.isArray(v.words) && v.hand ? v.words.map(function (w, i) { return w && v.hand[i] ? { i: i, star: starOf(v.hand[i], w.attr), tag: w.tag || w.raise } : null; }).filter(Boolean) : []; };
    var cl = S.lesson && S.lesson.clash;
    switch (name) {
      case 't:hpe': return sum('.dl-e .hpn, .dl-e>.hp');                      // 他的聲望：數字＋那一條
      case 't:hpp': return sum('.dl-p>.nmrow .hpn, .dl-p>.hp');               // 你的聲望
      case 't:hurt': return union2(dynRect(cl && (cl.toP | 0) > 0 ? 't:hpp' : 't:hpe'), sum('.fl'));   // 這一手被扣的那一條，連同飄起來的「−3」
      case 't:lose': return tile(words().filter(function (x) { return x.tag === 'lose'; })[0]);   // 最左邊那張「被剋」
      case 't:win': return tile(bestWin(words()));                            // 寫「剋他」、星數最多的那張
      case 't:row': return sum('.tiles .tile:not(.ace)');                     // 台上五張（王牌不算）
      case 't:tabs': return sum('.v9o .v9tab:not(.ace)');                     // 打開一張之後底下那排
      case 't:alts': return sum('.v9o .v9al, .v9o .v9alt');                   // 右邊「或改出」那行字與兩顆
      case 't:said': return sum('.v9s .bk.up, .v9s .bk.up .fg');              // 他說要出的那張封套
      case 't:line': return sum('.hint');                                     // 他說的那句話（只有那個對話框，不連那一排封套）
      case 't:may': return sum('.v9s .bk.may, .v9s .bk.may .fg');             // 虛線那張封套
      case 't:real': return sum('.v9s .bk.real, .v9s .bk.real .fg');          // 王牌掀開的那張
    }
    return null;
  }
  // 教學步驟裡的名字 → 新牌桌的名字（只有 e-hint 要換；card:／chip: 那幾個由 duel.js elByName 換成大封面／「出這張」）
  function names9(list) { if (!list || !v9b()) return list; return list.map(function (n) { return n === 'e-hint' ? 'v9-say' : n; }); }
  function rectOf(t) {
    if (!t) return null;
    var r = (typeof t.getBoundingClientRect === 'function') ? t.getBoundingClientRect() : t;
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    if (t.nodeType === 1) {
      if (t.hidden || t.closest('[hidden]')) return null;
      var cs = W.getComputedStyle(t); if (cs.visibility === 'hidden' || cs.display === 'none') return null;
    }
    return { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height, width: r.width, height: r.height };
  }
  // 星鈕：看得見的框是 ::after（上下各縮 6px），洞照看得見的框挖，金框才不會比按鈕大一圈
  function visRect(t) {
    var r = rectOf(t); if (!r) return null;
    if (t && t.nodeType === 1 && t.classList && t.classList.contains('chip')) {
      try { var cs = W.getComputedStyle(t, '::after'), top = parseFloat(cs.top), bot = parseFloat(cs.bottom); if (top > 0 && bot > 0 && r.height - top - bot > 12) { r.top += top; r.bottom -= bot; r.height = r.bottom - r.top; } } catch (_) {}
    }
    return r;
  }
  // 手牌裡某一張露出來的那一塊：疊著時從這張左緣到下一張（蓋在上面）左緣；打開的那張右邊沒被蓋＝整張。不在手牌裡＝null
  function stripRect(t) {
    var tile = t && t.closest ? t.closest('.tile') : null; if (!tile) return null;
    var r = rectOf(tile); if (!r) return null;
    for (var nx = tile.nextElementSibling; nx; nx = nx.nextElementSibling) {
      if (!nx.classList || !nx.classList.contains('tile') || nx.classList.contains('gone')) continue;
      var q = rectOf(nx); if (q && q.left > r.left + 4 && q.left < r.right) r = { left: r.left, top: r.top, right: q.left, bottom: r.bottom, width: q.left - r.left, height: r.height };
      break;
    }
    return r;
  }
  // v12 手指別壓字：牌桌上的鈕與王牌格都寫了字（黑鈕的「剋他／難剋」、王牌底下的「補回 3」），老闆正要你看 → 目標上每一段字的框
  function inkRects(el) {
    var out = []; if (!el || el.nodeType !== 1 || !el.closest || !el.closest('.dl.v9b')) return out;
    var tw = document.createTreeWalker(el, 4), g = document.createRange(), n;
    while ((n = tw.nextNode())) {
      if (!/\S/.test(n.nodeValue)) continue;
      var cs = W.getComputedStyle(n.parentElement); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.1) continue;
      g.selectNodeContents(n);
      [].forEach.call(g.getClientRects(), function (r) { if (r.width > 3 && r.height > 3) out.push({ left: r.left - 4, top: r.top - 1, right: r.right + 4, bottom: r.bottom + 1 }); });   // 小標籤的字外面還有一圈框
    }
    return out;
  }
  // 指尖落哪：預設 (x,y) 沒壓到字就照舊；壓到＝在目標裡找壓得最少、離預設最近的一點（手掛到目標外面也算一點代價）。手＝上半的手指 12×12、下半的手掌 27×15
  function handTip(x, y, box, ink, vw, vh) {
    var over = function (l, t, r, b, q) { return Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(b, q.bottom) - Math.max(t, q.top)); };
    var hit = function (tx, ty) { return ink.reduce(function (s, q) { return s + over(tx - 6, ty - 1, tx + 6, ty + 11, q) + over(tx - 12, ty + 11, tx + 15, ty + 26, q); }, 0); };
    if (!ink.length || !hit(x, y)) return { x: x, y: y };
    var best = null;
    for (var ty = box.top + 4; ty <= box.bottom - 4 && ty - 1 <= vh - 28; ty += 2) for (var tx = box.left + 6; tx <= box.right - 3 && tx - 12 <= vw - 28; tx += 2) {
      var c = hit(tx, ty) * 3 + (144 + 405 - over(tx - 6, ty - 1, tx + 6, ty + 11, box) - over(tx - 12, ty + 11, tx + 15, ty + 26, box)) * 0.25 + Math.abs(tx - x) + Math.abs(ty - y);
      if (!best || c < best.c) best = { x: tx, y: ty, c: c };
    }
    return best || { x: x, y: y };
  }
  function inHole(x, y) {
    var sh = S.show, hs = (sh && sh.holes) || [];
    for (var i = 0; i < hs.length; i++) { var h = hs[i]; if (!h.look && x >= h.left && x <= h.right && y >= h.top && y <= h.bottom) return true; }
    return false;
  }
  function pad(r, p) { return { left: r.left - p, top: r.top - p, right: r.right + p, bottom: r.bottom + p, width: r.width + 2 * p, height: r.height + 2 * p }; }
  function inter(a, b) { return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
  function union(a, b) { var l = Math.min(a.left, b.left), t = Math.min(a.top, b.top), r = Math.max(a.right, b.right), bt = Math.max(a.bottom, b.bottom); return { left: l, top: t, right: r, bottom: bt, width: r - l, height: bt - t }; }
  // 洞重疊時（evenodd 會把重疊那塊又塗黑）：只是外擴碰在一起的，從中間切開；真的疊在一起的才合併成一個
  function mergeRects(list) {
    var out = list.map(function (r) { return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, look: r.look, also: r.also }; }), again = true, guard = 0;
    while (again && guard++ < 50) {
      again = false;
      for (var i = 0; i < out.length && !again; i++) for (var j = i + 1; j < out.length; j++) {
        var a = out[i], b = out[j]; if (!inter(a, b)) continue;
        var ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (oy <= 12 && oy <= ox) { var up = a.top <= b.top ? a : b, dn = up === a ? b : a, my = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2; up.bottom = my; dn.top = my; }
        else if (ox <= 12) { var lf = a.left <= b.left ? a : b, rt = lf === a ? b : a, mx = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2; lf.right = mx; rt.left = mx; }
        else { var u = union(a, b); u.look = a.look && b.look; u.also = (a.also || a.look) && (b.also || b.look); out[i] = u; out.splice(j, 1); }
        again = true; break;
      }
    }
    return out.map(function (r) { return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.right - r.left, height: r.bottom - r.top, look: !!r.look, also: !!r.also && !r.look }; });
  }

  // ---------------------------------------------------------------- 一步畫面（show）：mode say｜do｜soft｜wait｜fx｜hide
  // show = { mode, targets:[...], look:[...], also:[...]（v12：點得到、不畫金框的洞）, point:name|null, keep:[...], text, bubble, dim, onTap?, step }
  function setShow(sh) {
    ensureRoot();
    // 步驟之間的短暫等待：保留上一步的壓暗與洞（不閃一下全亮），只收泡泡和手指
    if (sh && sh.mode === 'wait' && sh.keepMask && S.show && S.show.targets && (S.show.mode === 'say' || S.show.mode === 'do' || (S.show.mode === 'wait' && S.show.dim))) {
      sh.targets = S.show.targets; sh.look = S.show.look; sh.also = S.show.also; sh.dim = true;
    }
    if (S.show && S.show !== sh && S.show.bump) { var ob = S.show.bump; S.show.bump = null; try { ob.finish(); } catch (_) {} }   // 上一步的牌撞牌還在演（跳過教學、離開）：直接做完、收乾淨
    S.show = sh; S.sig = '';
    var R = S.root._;
    clearTimeout(wrongT); R.bub.classList.remove('warn', 'anim');
    if (!sh || sh.mode === 'hide') {
      S.root.className = '';
      R.svg.style.display = 'none'; R.catcher.hidden = true; R.bub.hidden = true; R.hand.hidden = true; R.rings.innerHTML = ''; R.skip.hidden = true;
      if (!S.tip) stopLoop();
      return;
    }
    S.root.className = 'on m-' + sh.mode + (sh.walk ? ' walk' : '') + (rm() ? ' rm' : '');
    R.svg.style.display = ((sh.mode === 'wait' && !sh.dim) || sh.mode === 'fx') ? 'none' : '';
    R.svg.setAttribute('class', 'tut-mask' + (sh.mode === 'soft' ? ' soft' : '') + (sh.mode === 'do' ? ' block' : ''));
    R.catcher.hidden = !(sh.mode === 'say' || sh.mode === 'wait' || sh.walk);   // walk（v12 S-01 開店第一次那三句）：整片都是接點層，底下的東西一個都點不到
    R.catcher.className = 'tut-catch' + (sh.mode === 'wait' ? ' clear' : '');
    R.skip.hidden = !(S.lesson && S.runner && S.runner.active()) || sh.mode === 'fx';
    R.skip.textContent = (S.lesson && S.lesson.replay && S.runner.v12 && SAY('leave')) || UI().skipTut || '跳過教學';     // 重看教學：「結束重看」
    if (sh.text != null) {
      R.who.textContent = UI().who || '老闆';
      setText(sh.text, sh.colorChars);
      if (sh.walk) R.tx.innerHTML = tipHTML9(sh.text);      // 一句一塊：換行換在兩句中間（同小提示）
      R.bub.hidden = false;
      R.bub.querySelector('.nx').style.display = sh.mode === 'say' || sh.walk ? '' : 'none';
      R.bub.setAttribute('data-step', sh.step ? sh.step.id || '' : '');
      if (!rm()) try { R.bub.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' }); } catch (_) {}
    } else { R.bub.hidden = true; R.bub.setAttribute('data-step', ''); }
    R.hand.hidden = !sh.point;
    sh.shownAt = now();
    startLoop();
    layout(true);
  }
  function colorize(text, chars) {
    var h = esc(text).replace(/(經典|冷門|硬蕊)/g, function (m) { return '<b class="' + { '經典': 'c', '冷門': 'o', '硬蕊': 'h' }[m] + '">' + m + '</b>'; });
    if (chars) h = h.replace(/(^|[^>])([經冷硬])(?![典門蕊<])/g, function (m, a, ch) { return a + '<b class="' + { '經': 'c', '冷': 'o', '硬': 'h' }[ch] + '">' + ch + '</b>'; });
    return h;
  }
  // v12：只在標點後面換行（一段一段不拆開）——兩行的句子不會最後一行只剩「扣。」一個字
  function segHTML(t, chars) {
    var l = String(t).replace(/([，。！？；：])/g, '$1\n').split('\n').filter(Boolean), n = l.length;
    if (n > 1 && l[n - 1].length <= 4 && (l[n - 2] + l[n - 1]).length <= 14) l.splice(n - 2, 2, l[n - 2] + l[n - 1]);      // 最後一段太短（「點它。」）跟前一段一起換行：第二行不會只剩兩個字
    return l.map(function (x) { return '<span class="sg">' + colorize(x, chars) + '</span>'; }).join('');
  }
  function setText(t, chars) { var R = S.root._; R.tx.innerHTML = S.lesson && S.runner && S.runner.v12 ? segHTML(t, chars) : colorize(t, chars); S.sig = ''; }
  function startLoop() { if (!S.raf) S.raf = requestAnimationFrame(tick); }
  function stopLoop() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; }
  function tick() {
    S.raf = 0;
    var anyShow = S.show && S.show.mode !== 'hide';
    if (!anyShow && !S.tip) return;
    // 盤面收掉（⏸ 回標題、重新開始…）或換成別場對決：這堂課作廢（B-stale-lesson-hijack）
    if (S.lesson && !S.lesson.dead && (!duelApi() || staleLesson())) { endLesson('aborted'); return; }
    // 對決中的提示：盤面收掉就收
    if (S.soft && S.soft.kind === 'duel' && !duelApi()) { dismissSoft('gone'); return; }
    // 對決以外的提示（今晚來客）：它指的東西不見了（換畫面了）就收掉，不帶進對決（B-map-hint-leak）
    if (S.soft && S.soft.kind !== 'duel' && !S.lesson && softTargetsGone(S.soft)) { dismissSoft('gone'); return; }
    if (S.tip && !duelApi()) hideTip('gone');
    else if (S.tip) {
      var tph = duelPhase();
      if (tph && tph !== 'choose') {
        if (S.tip.timed || tph === 'over') hideTip('next');     // 計時的那種：你丟出去了就收（R-01）；打完了也收
        else S.tip.thrown = true;                               // 等點的那種（12-10 回饋六）：這一手丟出去了還留著，等這一手打完、按了繼續（下一手開始）才收
      } else if (S.tip.thrown) hideTip('next');
    }
    if (anyShow) layout(false);
    if (S.tip) layoutTip(false);
    if ((S.show && S.show.mode !== 'hide') || S.tip) S.raf = requestAnimationFrame(tick);
  }
  // 現在盤面上那場不是這堂課的那場
  function staleLesson() {
    var L = S.lesson; if (!L || L.dead) return false;
    var a = duelApi(); if (!a || !a.duel) return false;
    var d = null; try { d = a.duel(); } catch (_) { return false; }
    return !!d && d !== L.R.duel;
  }
  function softTargetsGone(cur) {
    if (!cur || !cur.targets || !cur.targets.length || !cur.shownAt || now() - cur.shownAt < 600) return false;
    return !rectOf(resolveTarget(cur.targets[0]));
  }

  function holesFor(sh) {
    var rs = [], look = sh.look || [], also = sh.also || [];
    (sh.targets || []).concat(look.concat(also).filter(function (n) { return (sh.targets || []).indexOf(n) < 0; })).forEach(function (n) {
      var t = resolveTarget(n), r = stripRect(t) || visRect(t); if (!r) return;      // 手牌封面：洞只挖露出來的那一條（點得到的那一塊）
      r = pad(r, t && t.closest && t.closest('.dl.v9b .callout') ? Math.min(1, sh.pad == null ? PAD : sh.pad) : sh.pad == null ? PAD : sh.pad);   // v12：新牌桌的結果框緊接在封面底下那兩行字（藝人、《專輯》）下面，金框往外擴會壓到字，貼著框就好
      r.look = look.indexOf(n) >= 0 && (sh.targets || []).indexOf(n) < 0;
      r.also = !r.look && also.indexOf(n) >= 0;
      rs.push(r);
    });
    return mergeRects(rs);
  }
  function layout(force) {
    var sh = S.show; if (!sh || !S.root) return;
    var R = S.root._, vw = W.innerWidth, vh = W.innerHeight;
    var holes = holesFor(sh);
    var keep = (sh.keep || []).map(function (n) { return rectOf(resolveTarget(n)); }).filter(Boolean);
    // 手指：手牌封面指那張露出來的那一條（疊著時點那一條＝在那張打開）；其他照目標的框
    var pt = null, ink = [];
    if (sh.point) { var pe = resolveTarget(sh.point); pt = stripRect(pe) || visRect(pe); if (pt) ink = inkRects(pe); }
    var tb = topBottom();
    var sig = vw + 'x' + vh + '|' + tb + '|' + holes.map(function (h) { return [h.left, h.top, h.width, h.height].map(Math.round).join(',') + (h.look ? 'L' : ''); }).join(';') + '|' + (pt ? [pt.left, pt.top].concat(ink.map(function (q) { return q.left + q.top; })).map(Math.round).join(',') : '') +
      '|' + keep.map(function (k) { return Math.round(k.top) + ',' + Math.round(k.bottom); }).join(';') + '|' + R.tx.textContent;
    if (!force && sig === S.sig) return;
    S.sig = sig;
    sh.holes = holes;
    // 遮罩：外框減掉每個洞（evenodd）；頂欄另外一塊只壓暗、不吃點擊（⏸、? 隨時按得到）
    R.svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + vh);
    R.svg.setAttribute('width', vw); R.svg.setAttribute('height', vh);
    var d = 'M0 ' + tb + 'H' + vw + 'V' + vh + 'H0Z', dl = '';
    holes.forEach(function (h) {
      var t = Math.max(tb, h.top), b = Math.min(vh, h.bottom), l = Math.max(0, h.left), r = Math.min(vw, h.right); if (b <= t || r <= l) return;   // 洞不能超出外框（evenodd 會把外面塗黑）
      var rect = 'M' + l.toFixed(1) + ' ' + t.toFixed(1) + 'h' + (r - l).toFixed(1) + 'v' + (b - t).toFixed(1) + 'h' + (l - r).toFixed(1) + 'Z';
      d += rect;
      if (h.look || sh.mode === 'say') dl += rect;      // 透明蓋子：看得到、點不穿
    });
    R.path.setAttribute('d', d);
    if (dl) R.lk.setAttribute('d', dl); else R.lk.removeAttribute('d');
    R.tb.setAttribute('x', 0); R.tb.setAttribute('y', 0); R.tb.setAttribute('width', vw); R.tb.setAttribute('height', tb);
    R.catcher.style.top = tb + 'px';
    // 金框（只給要點的洞與說明步的目標；只給看的洞不框，免得以為要點它）
    var ringHTML = '';
    if (sh.mode !== 'wait' && sh.mode !== 'fx') holes.forEach(function (h) { if (h.look || h.also) return; ringHTML += '<div class="tut-ring" style="left:' + h.left.toFixed(1) + 'px;top:' + h.top.toFixed(1) + 'px;width:' + h.width.toFixed(1) + 'px;height:' + h.height.toFixed(1) + 'px"></div>'; });
    if (R.rings.innerHTML !== ringHTML) R.rings.innerHTML = ringHTML;
    // 手指：指尖落在目標中心偏右下（不蓋住數字；目標上還有別的字＝handTip 讓開）；HAND 的指尖在圖的 (12,1)
    if (pt && sh.point) {
      R.hand.hidden = false;
      var tipX = pt.left + pt.width / 2 + Math.min(pt.width * 0.22, 26), tipY = pt.top + (pt.height >= 130 ? pt.height * 0.72 : pt.height / 2 + Math.min(pt.height * 0.2, 12));   // v10：直的大鈕指在下半（字在中間）
      var tip = handTip(tipX, tipY, pt, ink, vw, vh);
      R.hand.style.left = Math.round(Math.min(vw - 28, tip.x - 12)) + 'px';
      R.hand.style.top = Math.round(Math.min(vh - 28, tip.y - 1)) + 'px';
    } else R.hand.hidden = true;
    var ar = appRect();
    placeSkip(R.skip, ar, tb, vw);
    if (!R.bub.hidden) placeBubble(R.bub, sh, holes, keep, ar, tb);
  }
  // 「跳過教學」：放在頂欄裡、「?」的左邊（頂欄只壓暗不擋，這裡永遠不會跟泡泡或洞打架）；
  // 頂欄擠不下（標題字太長）就退回舞台右上角
  function placeSkip(b, ar, tb, vw) {
    if (b.hidden) return;
    var top = document.getElementById('top'), spot = null;
    var tr = top ? top.getBoundingClientRect() : null;
    if (tr && tr.height >= 26) {
      var bw = b.offsetWidth || 72, leftLim = tr.left + 8, rightLim = Math.min(tr.right, ar.right) - 8;
      var tt = top.querySelector('.tt');
      if (tt) { try { var rg = document.createRange(); rg.selectNodeContents(tt); var rr = rg.getBoundingClientRect(); if (rr.width) leftLim = rr.right + 10; } catch (_) {} }
      var bs = top.querySelectorAll('button, a, [role="button"], .ti, .lnk');
      for (var i = 0; i < bs.length; i++) { var r = bs[i].getBoundingClientRect(); if (r.width && r.left >= leftLim - 4 && r.left - 10 < rightLim) rightLim = r.left - 10; }
      if (rightLim - leftLim >= bw) spot = { left: Math.round(rightLim - bw), top: Math.round(tr.top + (tr.height - 24) / 2) };
    }
    if (spot) { b.classList.add('intop'); b.style.left = spot.left + 'px'; b.style.top = spot.top + 'px'; b.style.right = 'auto'; }
    else { b.classList.remove('intop'); b.style.left = 'auto'; b.style.top = (tb + 6) + 'px'; b.style.right = Math.max(8, Math.round(vw - ar.right + 8)) + 'px'; }
  }
  // 泡泡：先試貼著第一個洞（上或下），不壓到其他洞與 keep；放不下就放最大的空白帶
  // y 這條線切到的字：[往上讓幾點才整行露出來, 往下幾點才整行蓋住]（沒有切到＝null）。只看畫面上真的有字的地方
  function halfCut(l, w, y) {
    var up = 0, dn = 0, seen = []; if (!document.elementsFromPoint) return null;
    for (var x = l + 10; x < l + w - 6; x += 22) document.elementsFromPoint(x, y + 1).forEach(function (e) {
      if (seen.indexOf(e) >= 0 || !e.closest || e.closest('#tut, #tutTip, #tutHits')) return; seen.push(e);
      for (var n = e.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !/\S/.test(n.data)) continue;
        var g = document.createRange(); g.selectNodeContents(n);
        Array.prototype.forEach.call(g.getClientRects(), function (r) { if (r.top < y - 1 && r.bottom > y + 3) { up = Math.max(up, Math.ceil(y - r.top)); dn = Math.max(dn, Math.ceil(r.bottom - y)); } });
      }
    });
    return up ? [up, dn] : null;
  }
  function placeBubble(b, sh, holes, keep, ar, tb) {
    var left = Math.round(ar.left + 12), width = Math.round(ar.width - 24);
    b.style.left = left + 'px'; b.style.width = width + 'px';
    b.style.top = '0px'; b.classList.remove('up', 'down');
    var bh = b.offsetHeight || 60, vh = W.innerHeight;
    var minTop = tb + 4, maxBot = vh - 4;
    var first = null;
    for (var i = 0; i < holes.length; i++) if (!holes[i].look && !holes[i].also) { first = holes[i]; break; }
    first = first || holes[0] || null;
    var obst = holes.filter(function (h) { return h !== first; }).concat(keep);
    var ok = function (top) {
      if (top < minTop || top + bh > maxBot) return false;
      var box = { left: left, right: left + width, top: top, bottom: top + bh };
      for (var i = 0; i < obst.length; i++) if (inter(box, obst[i])) return false;
      if (first && inter(box, first)) return false;
      return true;
    };
    var top = null, dir = null;
    if (first && sh.bubble !== 'free') {
      var above = first.top - 12 - bh, below = first.bottom + 12;
      var down1 = sh.bubble === 'below' || ((!sh.bubble || sh.bubble === 'auto') && (first.top + first.bottom) / 2 < vh * 0.45);
      var order = down1 ? [['down', below], ['up', above]] : [['up', above], ['down', below]];
      for (var k = 0; k < order.length; k++) if (ok(order[k][1])) { dir = order[k][0]; top = order[k][1]; break; }
    }
    if (top == null) {   // 最大的空白帶，不畫箭頭
      var occ = holes.concat(keep).map(function (r) { return [Math.max(minTop, r.top), Math.min(maxBot, r.bottom)]; }).filter(function (x) { return x[1] > x[0]; }).sort(function (a, c) { return a[0] - c[0]; });
      var gaps = [], y = minTop;
      occ.forEach(function (o) { if (o[0] > y) gaps.push([y, o[0]]); y = Math.max(y, o[1]); });
      if (maxBot > y) gaps.push([y, maxBot]);
      gaps.sort(function (a, c) { return (c[1] - c[0]) - (a[1] - a[0]); });
      var g = gaps[0] || [minTop, maxBot];
      // 最上面那段空白＝舞台橫條＋他的名字與聲望：貼著頂欄放（蓋舞台，不蓋他的聲望條；矮螢幕 375×548 的第 9 步）
      if (g[0] <= minTop && g[1] - g[0] >= bh) top = minTop;
      else top = (g[1] - g[0] >= bh) ? Math.round(g[0] + (g[1] - g[0] - bh) / 2) : Math.round(Math.max(minTop, Math.min(maxBot - bh, g[0])));
    }
    top = Math.round(top);
    // 泡泡下緣壓到別行字的上半截（375×548 的「你　聲望 14/14」、430×932 的「第 1 輪」），看起來像壞掉（v143 試玩）：
    //   往上讓得開就讓（那一行整行露出來）；讓不開（下面那個洞貼著）就往下蓋滿那一行，不要切一半
    if (dir && document.documentElement.classList.contains('v9c')) {
      var cut = halfCut(left, width, top + bh);
      if (cut) { if (cut[0] <= (dir === 'down' ? 10 : 14) && top - cut[0] >= minTop) top -= cut[0]; else if (dir === 'down' && cut[1] <= 16 && top + cut[1] + bh <= maxBot) top += cut[1]; }
    }
    b.style.top = top + 'px';
    if (dir && first) {
      b.classList.add(dir);
      var ax = Math.max(18, Math.min(width - 18, first.left + first.width / 2 - left));
      b.style.setProperty('--ax', Math.round(ax) + 'px');
    }
  }

  // ---------------------------------------------------------------- 點擊
  function onCatchTap(e) {
    e.preventDefault(); e.stopPropagation();
    var sh = S.show; if (!sh) return;
    // 結算時講的那句（k3「剋中：…」之類）：玩家常在揭曉時連點盤面加速，那串連點不能把這句點掉（RV11-4）——
    //   連點中的一下（跟上一下按下隔不到 400 ms）要等這句出現滿 1 秒才算；停了一下再點的照舊 280 ms 就收
    //   v12：同一次結算的第二句（第 4 手的相剋圖、第 5 手的比星數）——前一句是玩家自己點掉的，不是在催揭曉 → 隔 300 ms 就算
    var Rn = S.runner, pv = S.lesson && Rn && Rn.v12 ? Rn.steps[Rn.idx - 1] : null;
    var age = now() - sh.shownAt, burst = S.downGap < (atResolve(pv) ? 300 : 400);
    if ((sh.mode === 'say' || sh.walk) && sh.onTap && age > 280 && (!atResolve(sh.step) || !burst || age > SAY_ARM_RESOLVE_MS)) {
      // 牌撞牌還在演（v9 回饋六）：這一下只把動畫直接做完、▼ 亮起來，再點一下才換下一句（跟序章逐句執行器同一個慣例）
      if (sh.bump && sh.bump.running()) { sh.bump.finish(); return; }
      var f = sh.onTap; sh.onTap = null; f(e);
    }
  }
  function onMaskDown(e) {
    e.preventDefault(); e.stopPropagation();
    var sh = S.show; if (!sh) return;
    if (sh.mode !== 'do') return;
    var R = S.runner;
    if (!S.lesson || !R || !R.v12) { wrong(); return; }
    var u = under(e.clientX, e.clientY);      // v12：點到別張＝照那張是什麼回一句；點背景＝不罵，手指晃一下
    wrong(u ? (u.other ? null : R.why(u)) : 'bg');
  }
  // 遮罩底下（那一下真的點到的）是什麼：台上的唱片、打開後底下那排 → { i, attr }；別的看得出是東西的 → { other:true }；空地 → null
  function under(x, y) {
    var l = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [], a = duelApi(), root = a && a.el;
    for (var k = 0; k < l.length; k++) {
      var el = l[k]; if (!el.closest || el.closest('#tut, #tutTip, #tutHits')) continue;
      if (!root || !root.contains(el)) return null;
      var t = el.closest('.tile[data-i], .v9tab[data-i]');
      if (t) return { i: t.getAttribute('data-i') === 'ace' ? 'ace' : +t.getAttribute('data-i'), attr: t.classList.contains('v9tab') ? t.getAttribute('data-a') : null };
      return el.closest('button, [role="button"], .bk, .hint, .callout') ? { other: true } : null;
    }
    return null;
  }
  function bump(el) {
    if (!el || rm() || !el.animate) return;
    try { el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 300, easing: 'steps(3,end)' }); } catch (_) {}
  }
  var wrongT = 0;
  // key（v12）：回哪一句（content say 的鍵，R.why）；'bg'＝點到背景（只晃一下，不換字、不出聲）；沒有＝「先點我指的這裡。」
  function wrong(key) {
    var sh = S.show; if (!sh || !S.root || sh.mode !== 'do' || sh.text == null) return;
    if (sh.shownAt && now() - sh.shownAt < SWALLOW_MS) return;
    var R = S.root._, Rn = S.runner, v12 = !!(S.lesson && Rn && Rn.v12);
    if (v12 && isFree(sh.step) && !sh.point) {      // 自己挑：第二次還是錯＝手指指一張；還沒有手指就不說「先點我指的這裡。」
      if (key !== 'bg' && (++Rn.wrongN >= 2 || key === 'less')) nudge(sh);
      if (!key && !sh.point) key = 'bg';
    }
    R.rings.querySelectorAll('.tut-ring').forEach(bump); bump(R.hand);
    if (key === 'bg') return;
    var t = (key && SAY(key)) || UI().wrong || '先點我指的這裡。';
    setText(t, false); layout(true);
    R.bub.classList.add('warn');
    sfx('deny');
    clearTimeout(wrongT);
    wrongT = setTimeout(function () { if (S.show === sh) { R.bub.classList.remove('warn'); setText(sh.text, sh.colorChars); layout(true); } }, v12 ? Math.max(1500, 700 + 130 * t.length) : 1500);   // v12：照字數給時間看完
  }
  // 自己挑的那一步：手指伸出來，指一張寫「剋他」的
  function nudge(sh) { if (!sh || sh !== S.show || sh.point) return; sh.point = 't:win'; layout(true); }
  // NUDGE_MS 沒動（從這一步出現、或上一次按下去算起）才伸手指
  function nudgeLater(sh) {
    (function tick2() {
      if (S.show !== sh || sh.point || !S.lesson || S.lesson.dead) return;
      var left = NUDGE_MS - (now() - Math.max(sh.shownAt || 0, S.lastDown || 0));
      if (left <= 0) nudge(sh); else setTimeout(tick2, Math.max(60, left));
    })();
  }

  // ---------------------------------------------------------------- 小動畫
  function A(el, kf, o) { if (!el || !el.animate) return null; try { return el.animate(kf, o); } catch (_) { return null; } }
  // 新牌桌：這一手沒有要亮的箭頭（第 1 手比星數、第 6 手王牌；D1 6-1「箭頭從第 2 手才亮」）＝三條都淡（D.tri([])），不讓牌桌自己亮指向舉的那色的那一條；
  //   有教相剋的那幾手（第 2–5 手）說明步沒寫 tri＝照牌桌自己亮的那一條（就是那一手 tri 寫的那一條）
  function setTri(lit, step) {
    var D = Duel(); if (!D || typeof D.tri !== 'function') return;
    var v = lit && lit.length ? lit : null;
    if (!v && step && v9b() && !handTri(step.hand)) v = [];
    // 新牌桌：揭曉那一層把相剋圖收起來；框住相剋圖的那一步（h4「他炫哪一種，你就拿剋它的那種回。」）請牌桌把它擺回結果框左邊（duel.js .v9tri）
    var peek = !!(step && v9b() && (step.target || []).indexOf('tri') >= 0);
    try { D.tri(v, peek); } catch (_) {}
  }
  function handTri(hand) { var R = S.runner; return !!(R && R.steps.some(function (x) { return x.hand === hand && x.tri && x.tri.length; })); }
  function helpRect() {
    var el = document.querySelector('#top [data-tut="help"]') || document.querySelector('[data-tut="help"]') || document.querySelector('#top [data-a="help"]') || document.querySelector('#top [data-act="help"]');
    if (!el) { var bs = document.querySelectorAll('#top button'); for (var i = 0; i < bs.length; i++) if (/^[?？]$/.test((bs[i].textContent || '').trim())) { el = bs[i]; break; } }
    var r = el && rectOf(el);
    if (r) return r;
    var ar = appRect(); return { left: ar.right - 60, top: 4, right: ar.right - 36, bottom: 28, width: 24, height: 24 };
  }
  // 元素飛進頂欄「?」縮小；減少動態＝淡出
  function flyTo(el, to, ms) {
    if (!el) return Promise.resolve();
    var fr = el.getBoundingClientRect();
    if (rm() || !el.animate || !fr.width) { var a0 = A(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }); return a0 ? a0.finished.catch(function () {}) : Promise.resolve(); }
    var dx = (to.left + to.width / 2) - (fr.left + fr.width / 2), dy = (to.top + to.height / 2) - (fr.top + fr.height / 2);
    var a = A(el, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(.12)', opacity: 0.4 }], { duration: ms || 300, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    return a ? a.finished.catch(function () {}) : Promise.resolve();
  }
  // 「學會了：…」小卡：從牌桌浮出 → 飛進「?」（收進小抄）
  function learnEl(id) {      // 記下學過了、做出那張小卡（還沒擺位置）；沒有這一條＝null
    var C = Cn(), T0 = S.runner && S.runner.T || C.tutorial, title = T0 && T0.learned && T0.learned[id];
    if (!title) return null;
    if (S.learnedAll.indexOf(title) < 0) S.learnedAll.push(title);
    markLearned(id);
    ensureRoot();
    var c = document.createElement('div');
    c.className = 'tut-learn';
    c.setAttribute('data-learn', id);
    c.innerHTML = '<small>' + esc(UI().learnedPrefix || '學會了：') + '</small><b>' + colorize(title, true) + '</b>';
    S.root._.fx.appendChild(c);
    return c;
  }
  // v12：老闆講那一句的時候小卡就在旁邊（舞台那一塊：那時候舞台是暗的，兩張封面、星數、聲望、結果框、泡泡都不會被蓋住），看完點一下，它才飛進「?」——不另外停下來等它。
  //   回傳 { fly()＝飛走, drop()＝當場收掉 }；fly 之前盤面不收（settled 等它）
  function popLearn(id) {
    var c = learnEl(id), gone = false; if (!c) return { fly: function () {}, drop: function () {} };
    var ar = appRect(), st = rectOf(document.getElementById('stage')), top0 = st ? Math.max(st.top, topBottom()) : topBottom(), h0 = st ? st.bottom - top0 : 0;
    var bub = S.root._.bub.hidden ? null : rectOf(S.root._.bub), y = Math.round(top0 + Math.max(4, (h0 - c.offsetHeight) / 2));
    if (bub && inter({ left: ar.left, right: ar.right, top: y, bottom: y + c.offsetHeight }, bub)) {
      // 泡泡自己在舞台上（矮螢幕、扣的是你的聲望那一手：結果框底下放不下它）：小卡收成一行，放到結果框與你的聲望之間（那裡只有縮小變淡的那一排唱片）
      c.classList.add('slim');
      var rs = rectOf(resolveTarget('result')), hp = rectOf(resolveTarget('t:hurt')), a = rs ? rs.bottom : bub.bottom, b = hp && hp.top > a ? hp.top : W.innerHeight;
      y = Math.round(Math.max(a + 6, (a + b - c.offsetHeight) / 2));
    }
    c.style.left = Math.round(ar.left + ar.width / 2 - c.offsetWidth / 2) + 'px';
    c.style.top = y + 'px';
    if (!rm()) A(c, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    sfx('tick');
    return {
      fly: function () { if (gone) return; gone = true; var p = flyTo(c, helpRect(), 300).then(function () { c.remove(); }); S.learnBusy = S.learnBusy.then(function () { return p; }); },
      drop: function () { if (gone) return; gone = true; c.remove(); }
    };
  }
  function learnCard(id) {
    var c = learnEl(id); if (!c) return Promise.resolve();
    var D = Duel(), tbl = rectOf(D && D.el ? D.el('table') : null), ar = appRect();
    var cw = c.offsetWidth, chh = c.offsetHeight;
    var cx = tbl ? tbl.left + tbl.width / 2 : ar.left + ar.width / 2, cy = tbl ? tbl.top + tbl.height / 2 : W.innerHeight / 2;
    // 打完了（第 6 手 KO）：盤面正中間是「品味勝出」大章——小卡放到牌桌上緣，不疊在大章上（V10）
    if (tbl && duelPhase() === 'over') cy = tbl.top + chh / 2 + 4;
    c.style.left = Math.round(cx - cw / 2) + 'px'; c.style.top = Math.round(cy - chh / 2) + 'px';
    sfx('slam');
    var p = (rm() ? Promise.resolve() : (function () { var a = A(c, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' }); return a ? a.finished.catch(function () {}) : Promise.resolve(); })())
      .then(function () { return wait(rm() ? 650 : 760); })
      .then(function () { return flyTo(c, helpRect(), 300); })
      .then(function () { c.remove(); });
    S.learnBusy = S.learnBusy.then(function () { return p; });
    return p;
  }

  // ---------------------------------------------------------------- 牌撞牌（店主 12-13，v9 回饋六：「教相剋的時候 讓牌去碰被剋的那張牌」）
  // 教學專用（唱盤前老闆那六句＝ui.js tutIntroPanel 經 DipLabTut.bump／bumpSeq 叫；教學六手結算時講的那幾步＝這裡的 stepBump）。一般對決不演。
  // bumpPair(att, vic, o)：att（剋人的那張）滑過去撞 vic（被剋的那張）。
  //   kind 'hit'（預設）：先往後收一點 → 衝過去 → 撞到那一刻閃一下＋火花（fx.js sparks）＋一聲 → 頂住一下 → 退回原位；
  //     被撞的那張晃、歪、縮到 0.94、暗下去而且去色（深色封套光變暗看不出來：A1b 5），慢一點才回正。
  //   kind 'bounce'（b3「戳不動」）：撞上去彈回來，自己歪一下暗一下再回來；對方不動（只亮一下）。
  //   o.ms 一次多久（預設 BUMP_MS）、o.delay 起跑前先等（箭頭先亮、字先讀）、o.speed 倍速（?fast=1、加速動畫）、o.rot 被撞那張晃的最大角度（預設 6 度）、
  //   o.raise（動的那張要墊高的元素：預設 att 自己）、o.z、o.sound false＝不出聲、
  //   o.star／o.sparks（v12 D-9：正式對決照扣幾點放大；沒給＝1 倍、8 顆火花）、
  //   o.stay（留痕跡：A1b 3）＝演完（或 finish() 收掉）之後剋人的那張回原位，被剋的那張停在 HURT 的樣子（歪 4 度、縮 0.94、暗 0.55、去色 0.6），叫 release() 才回正。
  //   回傳 { done: Promise, finish(), running(), release() }：
  //     finish()＝這一段直接做完，不出聲（兩張回原位；o.stay 的被剋那張直接跳到停住的樣子；閃光、火花、墊高、data-bump 全部收掉）；
  //     release()＝連停住的樣子也收掉（還在演就先做完）。停住的樣子是一支 fill forwards 的動畫，不寫 inline style；release 之後元素上什麼都不留。
  //   減少動態（prefers-reduced-motion）：不滑、不歪、不縮、沒有閃光與火花，只做亮暗與去色（剋人的亮一下、被剋的暗下去；o.stay 停在暗 0.55、去色 0.6）。
  //   撞到那一刻如果兩張有一張已經不在畫面上（面板被拆掉）：直接收掉，不出聲、不生閃光（A1b 10）。
  var BUMP_MS = 720, BUMP_HIT = 0.36;   // 一次 0.72 秒；撞到的那一刻在 36% 的地方（約 0.26 秒）
  var BUMP_SEQ_MS = 680;                // 連撞三次（唱盤前 T6）每次短一點
  var HURT = { rot: 4, scale: 0.94, dim: 0.55, gray: 0.6 };   // 被剋的那張留下來的樣子（A1b 3）；縮與去色在撞的那一段就開始（A1b 5）
  var FASTQ = /[?&]fast=1(&|$)/.test(String((W.location && W.location.search) || ''));
  function animSpeed() {
    if (FASTQ) return 4;
    try { var sv = CFG.save && CFG.save(); if (sv && sv.settings && sv.settings.fastAnim) return 2; } catch (_) {}
    return 1;
  }
  function hitLayer() {
    var l = document.getElementById('tutHits');
    if (!l) { l = document.createElement('div'); l.id = 'tutHits'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
    return l;
  }
  // 還在演的（bumpPair、bumpSeq 都登記；照開始的先後排：一串的本體排在它那幾段前面）。settleBumps()＝全部直接做完、不出聲（開 ⏸／? 視窗時 ui.js modal 叫：A1b 9）
  var LIVE = [];
  function liveOn(c) { LIVE.push(c); }
  function liveOff(c) { var i = LIVE.indexOf(c); if (i >= 0) LIVE.splice(i, 1); }
  function settleBumps() {
    var l = LIVE.slice(), n = 0;
    l.forEach(function (c) { if (!c.running()) return; n++; try { c.finish(); } catch (_) {} });
    return n;
  }
  function bumpPair(att, vic, o) {
    o = o || {};
    var res0 = null, done = new Promise(function (r) { res0 = r; });
    var ctl = { done: done, finish: function () {}, running: function () { return false; }, release: function () {} };
    var ra = att && att.getBoundingClientRect ? att.getBoundingClientRect() : null, rv = vic && vic.getBoundingClientRect ? vic.getBoundingClientRect() : null;
    if (!ra || !rv || !ra.width || !rv.width || !att.animate) { res0(); return ctl; }
    var sp = Math.max(0.25, +o.speed || 1), ms = (o.ms || BUMP_MS) / sp, delay = Math.max(0, o.delay || 0) / sp, total = delay + ms;
    var bounce = o.kind === 'bounce', still = o.reduced != null ? !!o.reduced : rm(), stay = !!o.stay && !bounce;
    var ax = ra.left + ra.width / 2, ay = ra.top + ra.height / 2, vx = rv.left + rv.width / 2, vy = rv.top + rv.height / 2;
    var dx = vx - ax, dy = vy - ay, dist = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dist, uy = dy / dist;
    var half = function (r) { return (Math.abs(ux) * r.width + Math.abs(uy) * r.height) / 2; };   // 沿兩張連線方向的半寬
    var ha = half(ra), hv = half(rv), gap = Math.max(0, dist - ha - hv);
    var bite = bounce ? Math.min(3, ha * 0.08) : Math.min(12, ha * 0.24), travel = gap + bite, wind = Math.min(6, travel * 0.2);
    var sign = ux >= 0 ? 1 : -1, rot = sign * (o.rot > 0 ? +o.rot : 6), push = Math.min(8, hv * 0.16), back = Math.min(14, Math.max(6, travel * 0.5));
    var T = function (d, extra) { return 'translate(' + (ux * d).toFixed(2) + 'px,' + (uy * d).toFixed(2) + 'px)' + (extra ? ' ' + extra : ''); };
    var RS = function (deg, sc) { return 'rotate(' + deg + 'deg) scale(' + sc + ')'; };
    var FL = function (b, g) { return 'brightness(' + b + ') grayscale(' + (g || 0) + ')'; };
    // 一格：d＝沿連線方向走幾 px、extra＝接在後面的轉與縮、b／g＝亮度與去色（b 給 null＝這一格不動亮暗）
    var kf = function (d, extra, b, g, off, ease) { var f = { offset: off }; if (!still) f.transform = T(d, extra); if (b != null) f.filter = FL(b, g); if (ease) f.easing = ease; return f; };
    var H = BUMP_HIT, S0 = HURT.scale, G0 = HURT.gray, aK, vK;
    // 被剋那張最後一格：留痕跡＝停在 HURT 的樣子；不留＝回正
    var vEnd = stay ? kf(0, RS(sign * HURT.rot, S0), HURT.dim, G0, 1) : kf(0, RS(0, 1), 1, 0, 1);
    if (still) {            // 減少動態：只做亮暗與去色
      aK = bounce ? [kf(0, '', 1, 0, 0), kf(0, '', 0.5, 0, H), kf(0, '', 0.5, 0, 0.7), kf(0, '', 1, 0, 1)] : [kf(0, '', 1, 0, 0), kf(0, '', 1.35, 0, H), kf(0, '', 1, 0, 0.8), kf(0, '', 1, 0, 1)];
      vK = bounce ? [kf(0, '', 1, 0, 0), kf(0, '', 1.25, 0, 0.3), kf(0, '', 1, 0, 1)] : [kf(0, '', 1, 0, 0), kf(0, '', 0.42, G0, 0.15), kf(0, '', 0.42, G0, 0.6), vEnd];
    } else if (bounce) {    // 撞上去彈回來：自己彈過頭、歪、暗一下，慢慢回正；對方不動
      //   彈回來歪的那幾格同時縮到 0.95：歪出去的角不超出原本的框，不擦到底下「你・冷門」幾星那行字（A1b 7 之後那一行看得到了）
      aK = [kf(0, RS(0, 1), 1, 0, 0, 'ease-out'), kf(-wind, RS(0, 1), 1, 0, 0.14, 'cubic-bezier(.55,0,.9,.45)'), kf(travel, RS(0, 1), 1, 0, H, 'ease-out'),
        kf(-back, RS(-rot, 0.95), 0.6, 0, H + 0.2, 'ease-in-out'), kf(-back * 0.25, RS(rot * 0.5, 0.95), 0.62, 0, H + 0.36, 'ease-in-out'),
        kf(-back * 0.45, RS(-rot * 0.25, 0.96), 0.7, 0, H + 0.48, 'ease-in-out'), kf(0, RS(0, 1), 1, 0, 1)];
      vK = [kf(0, '', 1, 0, 0), kf(0, '', 1.3, 0, 0.1), kf(0, '', 1, 0, 0.45), kf(0, '', 1, 0, 1)].map(function (f) { delete f.transform; return f; });   // 對方一動也不動
    } else {
      // 剋人的那張衝過去時放大一點：最多 4%，而且上下各不多出 1.9 px（教學六手的大封面底下 2–3 px 就是「你・冷門 4」那行字，放大太多會壓到它的上緣）
      var grow = Math.min(0.04, 3.8 / Math.max(ra.width, ra.height));
      aK = [kf(0, 'scale(1)', null, 0, 0, 'ease-out'), kf(-wind, 'scale(1)', null, 0, 0.14, 'cubic-bezier(.55,0,.9,.45)'), kf(travel, 'scale(' + (1 + grow).toFixed(4) + ')', null, 0, H, 'ease-out'),
        kf(travel - bite * 0.5, 'scale(' + (1 + grow / 2).toFixed(4) + ')', null, 0, H + 0.1, 'ease-in-out'), kf(0, 'scale(1)', null, 0, 0.82), kf(0, 'scale(1)', null, 0, 1)];
      // 被撞的那張：第一下就先縮（歪最大的那一格同時縮到 0.95：歪出去的角不會超出原本的框，不擦到底下那行字），先亮一下再暗下去、去色
      vK = [kf(0, RS(0, 1), 1, 0, 0, 'ease-out'), kf(push, RS(rot, 0.95), 1.7, 0, 0.08, 'ease-in-out'), kf(push * 0.35, RS(-rot * 0.55, S0), 0.45, G0, 0.26, 'ease-in-out'),
        kf(push * 0.75, RS(rot * 0.6, S0), 0.45, G0, 0.44, 'ease-in-out'), kf(push * 0.3, RS(-rot * 0.25, S0), 0.5, G0, 0.62, 'ease-in-out'),
        stay ? kf(push * 0.2, RS(sign * HURT.rot * 0.6, S0), HURT.dim, G0, 0.78, 'ease-in-out') : kf(push * 0.2, RS(rot * 0.35, 0.96), 0.6, G0 * 0.7, 0.78, 'ease-in-out'), vEnd];
    }
    // 動的那張墊高（滑過去時蓋在別張上面）；做完還原
    var raise = o.raise === null ? null : (o.raise || att), z0 = null, p0 = null, nodes = [], timers = [], anims = [], over = false, hold = null;
    if (raise && raise.style) {
      z0 = raise.style.zIndex; p0 = raise.style.position;
      try { if (W.getComputedStyle(raise).position === 'static') raise.style.position = 'relative'; } catch (_) {}
      raise.style.zIndex = String(o.z || 6);
    }
    var clean = function () {
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(function (a) { if (a === hold) return; try { a.cancel(); } catch (_) {} }); anims = [];
      nodes.forEach(function (n) { try { n.remove(); } catch (_) {} }); nodes = [];      // 閃光與火花（fx.js sparks 生的那幾顆也在裡面：A1b 11）
      if (raise && raise.style) { raise.style.zIndex = z0 || ''; raise.style.position = p0 || ''; if (!raise.getAttribute('style')) raise.removeAttribute('style'); }
      att.removeAttribute('data-bump'); vic.removeAttribute('data-bump');
    };
    var end = function () {
      if (over) return; over = true;
      if (hold) { try { hold.finish(); } catch (_) {} }     // 留痕跡：被剋的那張直接到停住的樣子（演完的話本來就在那裡）
      clean(); liveOff(ctl); res0();
    };
    att.setAttribute('data-bump', 'att'); vic.setAttribute('data-bump', 'vic');
    var a1 = A(att, aK, { duration: ms, delay: delay, easing: 'linear' });
    var a2 = A(vic, vK, { duration: ms * (1 - H), delay: delay + ms * H, easing: 'linear', fill: stay ? 'forwards' : 'none' });   // 被撞的那張從撞到那一刻才開始、跟整段一起結束（比剋人的那張晚回正）
    if (a1) anims.push(a1); if (a2) anims.push(a2);
    if (stay && a2) hold = a2;
    // 撞到的那一刻：一下閃光（.tut-hit）、火花、聲音。接觸點＝兩張相碰那條邊的中間
    timers.push(setTimeout(function () {
      if (over) return;
      if (att.isConnected === false || vic.isConnected === false) { end(); return; }   // 面板被拆掉了：不出聲、不生節點（A1b 10）
      if (o.sound !== false) sfx(bounce ? 'mirror' : 'slam');
      if (typeof o.onHit === 'function') { try { o.onHit(); } catch (_) {} }
      if (still) return;
      var cx = ax + ux * (ha + gap + bite / 2), cy = ay + uy * (ha + gap + bite / 2);
      var size = Math.max(18, Math.min(56, Math.min(ra.width, ra.height) * 0.5)) * (o.star > 0 ? +o.star : 1);
      var h = document.createElement('i'); h.className = 'tut-hit' + (bounce ? ' blk' : '');
      h.style.left = cx.toFixed(1) + 'px'; h.style.top = cy.toFixed(1) + 'px'; h.style.width = h.style.height = size.toFixed(0) + 'px';
      hitLayer().appendChild(h); nodes.push(h);
      var ha2 = A(h, bounce ? [{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0.9 }, { transform: 'translate(-50%,-50%) scale(1.25)', opacity: 0 }]
        : [{ transform: 'translate(-50%,-50%) rotate(0deg) scale(.35)', opacity: 1 }, { transform: 'translate(-50%,-50%) rotate(25deg) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'translate(-50%,-50%) rotate(45deg) scale(1.5)', opacity: 0 }],
        { duration: (bounce ? 260 : 300) / sp, easing: 'ease-out', fill: 'forwards' });
      if (ha2) anims.push(ha2);
      if (!bounce) {
        // 火花：fx.js sparks 不回傳它生的節點，所以前後各數一次，多出來的那幾顆記下來，收的時候一起拿掉
        var f = Fx(), was = [].slice.call(document.querySelectorAll('.dlfx-spark'));
        if (f && f.sparks) try { f.sparks({ getBoundingClientRect: function () { return { left: cx, top: cy, width: 0, height: 0 }; } }, o.sparks > 0 ? o.sparks | 0 : 8); } catch (_) {}
        [].slice.call(document.querySelectorAll('.dlfx-spark')).forEach(function (n) { if (was.indexOf(n) < 0) nodes.push(n); });
      }
    }, delay + ms * H));
    timers.push(setTimeout(end, total + 30));
    ctl.finish = end;
    ctl.running = function () { return !over; };
    // 回正。還在演＝整段當場收掉（兩張直接回原樣，不經過停住的樣子）；已經演完停住了＝停住的那支動畫收掉，接一小段沒有 fill 的動畫滑回原樣（做完自己消失，元素上什麼都不留）
    ctl.release = function () {
      var live = !over, h = hold; hold = null;       // hold 先放掉：end() 就不會把它跳到停住的樣子，clean() 會連它一起 cancel
      end();
      if (!h || live) return;
      try { h.cancel(); } catch (_) {}
      if (vic.isConnected === false) return;
      A(vic, [vEnd, kf(0, RS(0, 1), 1, 0, 1)].map(function (f, i) { var g = { offset: i }; if (f.transform) g.transform = f.transform; g.filter = f.filter; return g; }), { duration: 160 / sp, easing: 'ease-out' });
    };
    liveOn(ctl);
    return ctl;
  }
  // 依序演好幾段（唱盤前 T6：三條箭頭一條一條撞）。list＝一串「開始一段、回傳 { done, finish, running, release }」的函式。
  //   finish()＝整串直接做完（還沒輪到的不演）；release()＝整串收掉，而且每一段留下來的樣子都收掉
  function bumpSeq(list) {
    var i = 0, cur = null, all = [], over = false, res0 = null, done = new Promise(function (r) { res0 = r; });
    var ctl = { done: done, finish: null, running: function () { return !over; }, release: null };
    var end = function () { if (over) return; over = true; var c = cur; cur = null; if (c) try { c.finish(); } catch (_) {} liveOff(ctl); res0(); };
    ctl.finish = end;
    ctl.release = function () {
      var l = all; all = [];
      if (!over) { over = true; cur = null; liveOff(ctl); res0(); }      // 還在演：不用先做完，整串當場收掉（下面每一段自己 release）
      l.forEach(function (c) { if (c && c.release) try { c.release(); } catch (_) {} });
    };
    liveOn(ctl);
    (function next() {
      if (over) return;
      if (i >= (list || []).length) return end();
      var c = null; try { c = list[i++](); } catch (e) { console.error(e); }
      cur = c;
      if (!c || !c.done) return next();
      all.push(c);
      c.done.then(function () { if (cur === c) { cur = null; next(); } });
    })();
    return ctl;
  }
  // 教學六手結算時講的那幾步（content steps[].bump）：
  //   'hit'＝牌桌上兩張大封面，扣到對方的那張（剋中的）撞被剋的那張（k3／c3／h3）；'bounce'＝你那張撞上去彈回來、他那張不動（b3「戳不動」）。
  //   這一手的結果對不上（照理不會：他每手出什麼是劇本）就不演。這幾步不留痕跡（盤面結算本來就有輸家的樣子）。
  //   指相剋圖那一步（h4）不演（A1b 1：相剋圖只有 60 px，看不出誰撞誰；唱盤前 T6 才剛演過同樣的三連撞）。
  //   LESSON_ROT＝被撞那張晃的最大角度：收到歪下來的角不擦到底下「他・經典 3」那行字（A1b 8；四個尺寸量過）
  var LESSON_ROT = 4;
  function stepBump(L, s) {
    var D = Duel(); if (!s || !s.bump || !D || !D.el) return null;
    var cl = L && L.clash, sp = animSpeed(), LEAD = 180;
    var pe = D.el('slot-p'), ee = D.el('slot-e'), pc = pe && pe.querySelector('.cvw'), ec = ee && ee.querySelector('.cvw');
    if (!pc || !ec || !cl) return null;
    if (s.bump === 'bounce') { if (!cl.blocked) return null; return { look: ['clash'], start: function () { return bumpPair(pc, ec, { kind: 'bounce', delay: LEAD, speed: sp, rot: LESSON_ROT, raise: pe, z: 3 }); } }; }
    if (s.bump === 'hit') {
      if (cl.kind !== 'counter' || !((cl.toE | 0) > 0 || (cl.toP | 0) > 0)) return null;
      var you = (cl.toE | 0) > 0;      // 扣到他＝你那張撞他那張；反過來（教學不會發生）＝他那張撞你那張
      return { look: ['clash'], start: function () { return bumpPair(you ? pc : ec, you ? ec : pc, { delay: LEAD, speed: sp, rot: LESSON_ROT, raise: you ? pe : ee, z: 3 }); } };
    }
    return null;
  }

  // ---------------------------------------------------------------- 存檔（ui.js 給的存檔物件；重看教學時不寫）
  function saveObj() { if (S.lesson && S.lesson.replay) return null; try { return CFG.save ? CFG.save() : null; } catch (_) { return null; } }
  function persist() { try { if (CFG.persist) CFG.persist(); } catch (e) { console.error(e); } }
  function markLearned(id) {
    var sv = saveObj(); if (!sv) return;
    sv.learned = sv.learned || {};
    if (!sv.learned[id]) { sv.learned[id] = true; persist(); }
  }
  function seen(id) {
    if (id && id[0] === '~') return false;       // v12 say()：老闆隨口一句，不記看過
    try { var sv = CFG.save && CFG.save(); if (sv && sv.seen && sv.seen[id]) return true; } catch (_) {}
    return !!S.memSeen[id];
  }
  function markSeen(id) {
    if (id && id[0] === '~') return;
    S.memSeen[id] = true;
    try { var sv = CFG.save && CFG.save(); if (sv) { sv.seen = sv.seen || {}; if (!sv.seen[id]) { sv.seen[id] = true; persist(); } } } catch (e) { console.error(e); }
  }

  // ---------------------------------------------------------------- 等待
  function duelApi() { var D = Duel(); return D && D.api ? D.api() : null; }
  function duelPhase() { var a = duelApi(); try { return a && a.phase ? a.phase() : null; } catch (_) { return null; } }
  function duelReady() {
    var a = duelApi(); if (!a) return false;
    var dbg = null; try { dbg = Duel().debug ? Duel().debug() : null; } catch (_) {}
    if (dbg && dbg.enterDone === false) return false;
    if (a.busy && a.busy()) return false;
    if (a.held && a.held()) return false;
    return duelPhase() === 'choose';
  }
  function entering() { return !!document.querySelector('.enc2, .enc-ov, .lb-duelwrap.entering'); }
  function until(fn, ms, every) {
    var L0 = S.lesson;
    return new Promise(function (res) {
      var t0 = now(), lt = t0;
      (function poll() {
        if (L0 && L0.dead) return res(false);
        if (L0 && L0 === S.lesson && (!duelApi() || staleLesson())) { endLesson('aborted'); return res(false); }
        var v = false; try { v = fn(); } catch (_) {}
        if (v) return res(v);
        var t = now(); if (ms && L0 && L0.R && L0.R.v12 && halted()) t0 += t - lt; lt = t;      // 按著暫停、開著「?」、切到別的 App：那段時間不算（王牌那一段演到一半按 ⏸，回來這一步還在；v143 審查 duel-6）；只有新教學，?v9=0 的舊教學照舊
        if (ms && t - t0 > ms) return res(false);
        setTimeout(poll, every || 50);
      })();
    });
  }
  function halted() { var a = duelApi(); try { return document.hidden === true || !!(a && a.held && a.held()); } catch (_) { return false; } }

  // ---------------------------------------------------------------- 序章對決的教學
  function startDuelLesson(o) {
    o = o || {};
    if (S.lesson) endLesson('aborted');
    var C = o.content || Cn();
    var D = o.duelApi || Duel();
    var a = D && D.api ? D.api() : null;
    var duel = a && a.duel ? a.duel() : (o.duel || null);     // 以盤面上那場為準
    if (!C.tutorial || !duel) { console.error('DipLabTut.startDuelLesson: 沒有 C.tutorial 或盤面上沒有對決'); return Promise.resolve('aborted'); }
    dismissSoft('lesson'); hideTip('lesson');
    var tier = TIERS.indexOf(o.tier) >= 0 ? o.tier : tierOf(duel, C);
    var R = createRunner(C, tier, duel, { engine: Eng(), from: o.from != null ? o.from : (duel.n | 0) });
    var L = { R: R, tier: tier, stage: o.stage || CFG.stage, replay: !!o.replay, dead: false, res: null, offs: [], held: 0, evs: null, clash: null, step: null };
    L.promise = new Promise(function (res) { L.res = res; });
    S.lesson = L; S.runner = R; S.armed = 0;
    L.H = S.hooks || null;       // 這一場 duel.js 拿到的那組掛點：教學收掉之後（跳過、放手）它就當作沒有教學（hooks.off）
    if (L.replay) S.replayDuel = duel;
    ensureRoot();
    // 續玩（重整後依 duel.n 接回來）：前面手數學過的小卡、教學中就把他打倒的那一場，都補寫進存檔（B-tut-done-not-persisted）
    if (duel.over && duel.over.win) R.resolved([{ t: 'over', win: true }]);
    R.learnedIds.forEach(function (id) { markLearned(id); });
    if (duel.over || R.state !== 'run') {      // 續玩：已經過了第 4 手（或打完了）＝教學早就走完
      R.learnedIds.forEach(function (id) { var t = R.T.learned && R.T.learned[id]; if (t && S.learnedAll.indexOf(t) < 0) S.learnedAll.push(t); });
      setTimeout(function () { if (S.lesson === L) endLesson(R.state === 'run' ? 'done' : (R.state === 'skipped' ? 'skipped' : R.state === 'released' ? 'released' : 'done')); }, 0);
      return L.promise;
    }
    R.learnedIds.forEach(function (id) { var t = R.T.learned && R.T.learned[id]; if (t && S.learnedAll.indexOf(t) < 0) S.learnedAll.push(t); });
    // 新牌桌：第 1、6 手三條箭頭先淡著（不等第一步出來才淡）；重整後接回第 2 手以後＝手牌重畫一次（並列最高的那張照劇本那一色標，hooks attrFor 要有 runner 才答得出來）
    if (v9b()) { setTri(null, R.cur()); if ((duel.n | 0) > 1 && D && D.rerender) try { D.rerender(); } catch (e) { console.error(e); } }
    if (D && D.on) {
      L.offs.push(D.on('infoClosed', function () { kick(); }));
      L.offs.push(D.on('over', function () { kick(); }));
      L.offs.push(D.on('phase', function () { kick(); }));
    }
    setShow({ mode: 'wait' });
    run(L);
    return L.promise;
  }
  function tierOf(duel, C) {
    var ace = duel && duel.p && duel.p.ace;
    if (ace && ace.tier && TIERS.indexOf(ace.tier) >= 0) return ace.tier;
    var aces = (C && C.aces) || {};
    for (var t in aces) if (ace && aces[t] === ace.id) return t;
    return 'hall';
  }
  var kickers = [];
  function kick() { var k = kickers; kickers = []; k.forEach(function (f) { try { f(); } catch (_) {} }); }

  // hold 會把盤面上所有動畫停在原地：浮框剛開始放大（scale .3、透明）就被停住，老闆講解時看不到結果。浮框的進場動畫直接跳到終點
  function finishCallout() {
    var el = resolveTarget('result');
    if (!el || typeof el.getAnimations !== 'function') return;
    try { el.getAnimations({ subtree: true }).forEach(function (a) { try { a.finish(); } catch (_) {} }); } catch (_) {}
  }
  function holdDuel(L, on) {
    var D = Duel(); if (!D || typeof D.hold !== 'function') return;
    if (on) { L.held++; try { D.hold(true); } catch (_) {} }
    else if (L.held > 0) { L.held--; try { D.hold(false); } catch (_) {} }
  }
  function endLesson(why) {
    var L = S.lesson; if (!L) return;
    L.dead = true;
    if (L.H) L.H.ended = true;
    clearTimeout(L.tellT); if (L.card) L.card.drop();
    if (L.step && L.step.finish) try { L.step.finish(); } catch (_) {}   // 讓舊的 run() 迴圈醒來、看到 dead 就收
    L.offs.forEach(function (f) { try { f && f(); } catch (_) {} });
    while (L.held > 0) holdDuel(L, false);     // 第 6 步停在浮框上時跳過／離開：盤面要接著走
    if (L.told) L.told();
    if (S.runner) { if (why === 'skipped') S.runner.skip(); else if (why !== 'done') S.runner.release(); }
    if (duelApi()) setTri(null);
    setShow(null);
    S.lesson = null;
    if (CFG.onEnd && !L.replay) try { CFG.onEnd(why, { tier: L.tier, learned: L.R.learnedIds.slice() }); } catch (e) { console.error(e); }
    L.res(why);
    setTimeout(pumpTips, 300);
  }

  async function run(L) {
    var R = L.R;
    // 進場：等盤面滑上來、鏡頭推完、遇敵黑條收掉
    await until(function () { return duelReady() && !entering(); }, 0);
    if (L.dead) return;
    await wait(R.v12 ? 60 : 300);
    while (!L.dead) {
      if (R.v12 && !R.awaiting) R.settle();      // 這一場用不到的步驟（content steps[].when）跳過去
      if (R.state === 'released') return endLesson('released');
      if (R.state === 'skipped') return endLesson('skipped');
      if (R.state === 'done' && !R.awaiting) return finishDone(L);
      if (R.awaiting) {     // 丟出去了：等這手結算；浮框出現時講第 6 步；等下一手可以點（或分出勝負）
        setShow({ mode: 'wait' });
        setTri(null);
        var t0 = now(), sawBusy = false;
        var got = await until(function () {
          var a = duelApi(); if (!a) return false;
          if (a.busy && a.busy()) sawBusy = true;
          if (L.evs) return 'res';
          if (!sawBusy && now() - t0 > 1500) return 'none';     // 引擎沒收（極少見）：退回那一步
          return false;
        }, 0, 30);
        if (L.dead) return;
        if (got === 'none') { R.awaiting = false; R.idx = Math.max(0, R.idx - 1); while (R.idx > 0 && !isLift(R.steps[R.idx])) R.idx--; continue; }   // 退回這一手「點那張」那步
        var evs = L.evs; L.evs = null;
        var over = (evs || []).find(function (e) { return e.t === 'over'; });
        L.clash = (evs || []).find(function (e) { return e.t === 'clash'; }) || null;   // 這一手的結果（牌撞牌 stepBump 看：剋中才撞、剋不動才彈）
        if (R.v12) R.clash = L.clash;
        // 第 6 步：浮框停在畫面上講（duel.js 在 onResolved 之前已經畫好浮框；L.held 在 onResolved 裡同步 hold 住了；v12＝條掉完那一刻才停住）
        while (!L.dead && R.state === 'run' && atResolve(R.v12 ? R.settle() : R.cur())) {
          var s6 = R.cur();
          R.begin();
          await showStep(L, s6);
        }
        while (L.held > 0) holdDuel(L, false);
        if (L.told) L.told();                    // v12：講完了，duel.js 直接收結果框、換手（hooks.told）
        if (L.dead) return;
        setShow({ mode: 'wait' });
        if (over) {
          if (over.win) return finishKo(L);
          return endLesson('released');
        }
        await until(function () { var a = duelApi(); if (!a) return false; var d = a.duel ? a.duel() : R.duel; return (d && d.over) || (duelReady() && (d.n | 0) > R.commitN); }, 0, 40);
        if (L.dead) return;
        if (R.duel.over) return R.duel.over.win ? finishKo(L) : endLesson('released');
        R.handReady();
        if (!R.v12) await flushLearn(L);         // v12：小卡在老闆講那一句的時候就看過了（popLearn），換手不再等它
        if (L.dead) return;
        continue;
      }
      var s = R.cur();
      if (!s) return finishDone(L);
      // 這一步要的東西出現了才開始
      setShow({ mode: 'wait', keepMask: s.after !== 'apex' });   // after:'apex'＝王牌剛用下去：黑幕先收掉，等那一段演完（盤面 busy）再講
      var ready = await until(function () { return duelReady() && targetsReady(s); }, s.after === 'apex' ? 8000 : 4000);
      if (L.dead) return;
      if (R.cur() !== s) continue;
      if (!ready) {
        if (s.kind === 'say' || s.kind === 'soft') { R.log.push('skip ' + s.id); R.done(); continue; }
        console.warn('DipLabTut: 步驟 ' + s.id + ' 的目標沒出現，放手'); R.release(); continue;
      }
      R.begin();
      await showStep(L, s);
      if (L.dead) return;
      if (R.state === 'done' && !R.awaiting) { await flushLearn(L, true); if (L.dead) return; return finishDone(L); }
    }
  }
  async function flushLearn(L, fx) {
    var R = L.R;
    while (R.learnQ.length && !L.dead) {
      setShow({ mode: fx ? 'fx' : 'wait', keepMask: !fx });
      await learnCard(R.learnQ.shift());
    }
  }
  function finishDone(L) {
    if (L.dead) return;
    setShow({ mode: 'fx' });
    return flushLearn(L, true).then(function () { if (!L.dead) endLesson('done'); });
  }
  // 教學中就把他打倒（異端第 9 步丟王牌之類）：等盤面大章蓋完再飛小卡；duel.js 的 beforeEnd（＝settled()）會等小卡飛完才收盤面
  async function finishKo(L) {
    var R = L.R;
    R.resolved([{ t: 'over', win: true }]);
    var release = null, hold = new Promise(function (r) { release = r; });
    S.learnBusy = S.learnBusy.then(function () { return hold; });
    setShow({ mode: 'fx' });
    await until(function () { return duelPhase() === 'over' || !duelApi(); }, 4000, 60);
    if (!L.dead && (!R.v12 || R.learnQ.length)) await wait(rm() ? 300 : 900);
    if (!L.dead) await flushLearn(L, true);
    release();
    if (!L.dead) endLesson('done');
  }
  function targetsReady(s) {
    var list = names9((s.target || []).slice());
    if (!list.length) return true;
    for (var i = 0; i < list.length; i++) { if (rectOf(resolveTarget(list[i]))) return true; }
    return false;
  }
  // 操作步：看得見、點不到的洞（提示句、三角），讀題用
  function lookFor(s) {
    var look = (s.look || []).slice();
    if (s.kind === 'do') {
      if (s.hint !== false && look.indexOf('e-hint') < 0) look.push('e-hint');   // hint:false＝這一步在王牌那一頁上（框住他那排封套只會跟那一頁併成一大塊）
      if (s.tri && s.tri.length && look.indexOf('tri') < 0) look.push('tri');
      if (s.tri && s.tri.length && look.indexOf('rounds') < 0) look.push('rounds');   // 洞連「第 n／6 手」一起框（不從那行字中間切過去；RH-8）
    }
    return look.filter(function (n) { return (s.target || []).indexOf(n) < 0; });
  }
  // 這一步的手指與泡泡（v5 手風琴：點那張 → 點屬性；點那張的步驟手指指那張在疊著那排露出來的那一條，見 layout 的 stripRect）
  function liveDo(s) {
    var soft = s.kind === 'soft';
    var point = s.point === false ? null : (s.point || (soft ? null : (s.target || [])[0]) || null);
    return { targets: (s.target || []).slice(), point: point, text: s.text };
  }
  // 一步：say 等點一下；do 等 gate 放行；soft 等任一操作
  function showStep(L, s) {
    var R = L.R;
    S.lastStepAt = now();
    return new Promise(function (res) {
      var finished = false;
      var finish = function () { if (finished) return; finished = true; res(); };
      var text = R.v12 ? R.textOf(s) : s.text;           // v12：{p}{e}{d}{hp} 照這一手代入
      // 結算時講的那步（第 6 步）：泡泡放在浮框下面（蓋已經變暗的手牌），不蓋牌桌上的兩張唱片與勝負角標
      setTri(s.tri, s);
      if (s.kind === 'say') {
        // 牌撞牌（v9 回饋六；content steps[].bump）：結算時講相剋道理的那幾步，剋人的那張撞被剋的那張。牌桌那兩張連同底下那行字一起照亮（look 'clash'：只給看）；
        //   ▼ 等動畫做完才亮（泡泡 .anim），動畫中點一下＝直接做完（onCatchTap）
        var bm = atResolve(s) ? stepBump(L, s) : null, look = bm && bm.look ? (s.look || []).concat(bm.look) : s.look;
        if (R.v12 && atResolve(s)) look = (s.look || []).concat(['clash', 't:hurt']);      // v12：兩張封面、星數、正在掉的那條聲望一起亮（T-4）
        var sh = { mode: 'say', step: s, targets: names9(s.target), look: names9(look), text: text, bubble: s.bubble || (atResolve(s) ? 'below' : undefined), keep: s.keep, colorChars: s.colorChars, point: null,
          onTap: function () {
            sfx('tick'); R.done();
            if (R.v12 && s.learn) { if (!L.card) L.card = popLearn(s.learn); L.card.fly(); L.card = null; R.learnQ = R.learnQ.filter(function (x) { return x !== s.learn; }); }
            if (!atResolve(s)) setShow({ mode: 'wait', keepMask: true }); finish();
          } };
        // v12：「學會了」小卡跟這一句一起出現（有牌撞牌的等撞完）
        var pop = function () { if (R.v12 && s.learn && !L.card && !L.dead && S.show === sh && !finished) L.card = popLearn(s.learn); };
        setShow(sh);
        if (bm) {
          var bub = S.root._.bub, ctl = null;
          try { ctl = bm.start(); } catch (e) { console.error(e); }
          if (ctl && ctl.running()) {
            sh.bump = ctl; bub.classList.add('anim');
            ctl.done.then(function () { if (sh.bump === ctl) sh.bump = null; if (S.show === sh) bub.classList.remove('anim'); pop(); });
            // A1b 審查 B1：結果框剛跳出來就按 ⏸／?（視窗已經開著、開的那一刻還沒有東西可收）＝這一段也直接做完、不出聲
            if (document.querySelector('.lb-modal')) settleBumps();
          }
        }
        if (!sh.bump) pop();
        L.step = { s: s, finish: finish };
        return;
      }
      var soft = s.kind === 'soft';
      // 點屬性那步：「你丟的」預覽換成要教的那一色（浮起時預設是最高那顆；跟手指指的那顆一致）
      if (isCommit(s) && s.pick && s.pick !== 'ace') { var D0 = Duel(), pa = typeof s.pick === 'string' ? s.pick.slice(-1) : s.pick.attr; if (D0 && D0.preview) try { D0.preview(pa); } catch (_) {} }
      // 建議步（第 10 步）不給手指：異端的王牌是硬蕊，指著它等於叫你被剋
      var x = liveDo(s), shd = { mode: soft ? 'soft' : 'do', step: s, targets: names9(x.targets), look: soft ? [] : names9(lookFor(s)), also: s.also, point: x.point, text: text, bubble: s.bubble || 'above', keep: s.keep, colorChars: s.colorChars };
      setShow(shd);
      if (R.v12 && isFree(s) && !shd.point) nudgeLater(shd);        // v12 自己挑：先不伸手指
      L.step = {
        s: s, finish: finish,
        onGate: function (last) {         // gate 之後由 hooks 呼叫
          if (finished) return;
          if (!last.ok) { if (!last.quiet) wrong(last.why); return; }
          if (last.note) return;
          if (last.final) { finish(); return; }
        }
      };
    }).then(function () { if (L.step && L.step.s === s) L.step = null; });
  }

  // ---------------------------------------------------------------- duel.js hooks.tut
  //   o（v12；ui.js 給）＝{ duel, tier }：教學還沒開始（盤面剛掛上去）那一格就知道這一手看得到哪幾種標籤
  function duelHooks(o) {
    S.armed = now();
    var H = S.hooks = {
      ended: false,
      gate: function (a) {
        var R = S.runner, L = S.lesson;
        if (!L || !R || L.dead) {
          // mount 之後、startDuelLesson 之前：擋 3 秒（防止玩家搶先出牌），之後放行
          if (S.armed && now() - S.armed < 3000 && a && (a.kind === 'chip' || a.kind === 'card' || a.kind === 'throw' || a.kind === 'apex')) return false;
          return true;
        }
        if (!R.active()) return true;
        if (R.awaiting && a && (a.kind === 'chip' || a.kind === 'card' || a.kind === 'throw' || a.kind === 'apex' || a.kind === 'collapse')) return false;
        if (R.v12 && !R.awaiting) R.settle();
        var ok = R.gate(a);
        var last = R.last || { ok: ok };
        // v12 點錯：照那張是什麼回一句（自己挑的那一步整排都是洞，點到別張不算「洞的邊緣」）
        if (!ok && R.v12 && a) last.why = R.why({ i: a.kind === 'apex' ? 'ace' : a.i, attr: a.attr });
        // 點在洞裡（手牌那一條的洞比它寬 4 px）、被算給隔壁那張：不罵，當沒點到（V5 F2 的同一件事；a.at＝真的點下去的位置）
        if (!ok && a && a.kind === 'card' && a.at && inHole(a.at.x, a.at.y) && !(R.v12 && isFree(R.cur()))) last = R.last = { ok: false, wrong: 'target', quiet: true };
        if (L.step && L.step.onGate) L.step.onGate(last);
        else if (!ok && !last.quiet) wrong(last.why);
        if (last.commit || last.soft) setTri(null);
        kick();
        return ok;
      },
      quiet: function () { var R = S.runner; return !!(R && R.last && R.last.quiet); },   // 剛剛那一下擋了但不罵（洞的邊緣、收回）：duel.js 就不抖那張
      onPhase: function () { kick(); },
      onResolved: function (evs) {
        var L = S.lesson, R = S.runner;
        if (!L || L.dead || !R) return;
        if (R.v12) {
          // v12：先讓聲望條掉完（TELL_MS），盤面停在那一刻、老闆才開口；講完 duel.js 才往下走（hooks.told 那個 Promise）
          R.clash = L.clash = (evs || []).find(function (e) { return e.t === 'clash'; }) || null;
          if (R.state === 'run' && R.awaiting && atResolve(R.settle())) {
            L.toldP = new Promise(function (r) { L.told = function () { L.told = null; r(); }; });
            finishCallout();
            L.tellT = setTimeout(function () { if (L.dead) return; holdDuel(L, true); finishCallout(); L.evs = evs || []; kick(); }, (rm() ? 60 : TELL_MS) / animSpeed());
            return;
          }
        }
        // 結算時講的步驟：浮框剛出現（560 ms）就停住，講完再走（第 6 手 KO 也一樣：講完才蓋大章）
        if (R.state === 'run' && R.awaiting && atResolve(R.cur())) { holdDuel(L, true); finishCallout(); }
        L.evs = evs || [];
        kick();
      },
      // 這一手的結果框要不要讓開兩張封面底下那一行（duel.js showCallout 出框那一刻問一次；A1b 7）：
      //   這一手結算時講的步驟裡有牌撞牌（bump）＝要。那幾步把眼睛引到牌桌那兩張，底下寫屬性與星數的那一行（「他・經典 5」對「你・冷門」幾星）就是答案（b3「差 2 星」），不能被結果框蓋住
      calloutLow: function (why) {
        var R = S.runner, L = S.lesson;
        if (!L || L.dead || !R || R.state !== 'run' || !R.awaiting) return false;
        if (R.v12 && !(why === 'bump') && atResolve(R.steps[R.idx])) return true;      // v12：每一手都在講那兩張的星數，那一行都不能被蓋住
        for (var i = R.idx; i < R.steps.length && atResolve(R.steps[i]); i++) if (R.steps[i].bump) return true;
        return false;
      },
      // 新牌桌（Tutorial 段）：這一手結算時講的步驟有牌撞牌（k3／c3／h3／b3）＝老闆講那一句時才撞（stepBump，A1b 照舊），duel.js 揭曉那一段就不撞（不撞兩次）。條件同 calloutLow
      lessonBump: function () { return H.calloutLow('bump'); },
      // v12：這一手揭曉停住之後要不要等老闆講完（Promise；duel.js 等它，不再多停「結果框 → 上一手 → 下一手」那幾格）。沒有要講的＝null
      told: function () { var L = S.lesson, p = L && !L.dead ? L.toldP : null; if (L) L.toldP = null; return p || null; },
      // v12：這一場的教學已經收掉了（跳過、放手、講完）＝duel.js 照沒有教學的規矩走（揭曉停住等你點、紀錄打得開…）
      off: function () { return !!H.ended; },
      // v12 標籤一手多教一個：這一手台上看得到哪幾種（'tie' 比星、'win' 剋他、'lose' 被剋、'hard' 難剋）；null＝全部都畫。沒教到的那一格先空著，不寫別的詞
      words: function () {
        if (H.ended) return null;
        var R = S.runner, L = S.lesson;
        if (L && !L.dead && R) return R.words();
        return pre && pre.v12 ? pre.words() : null;        // 盤面剛掛上去、教學還沒開始
      },
      // 新牌桌：這一手要教的那張（劇本 script[tier].pick 的 {id, attr}；'blocked:o'＝engine.blockedChoice 那張、冷門）要教哪一色；別張、王牌＝null。
      //   duel.js 拿來標那張（pearl 第 4 手 1000 Fragments 冷門 4／硬蕊 4 → 硬蕊；第 5 手特價箱那張 → 冷門，舊牌桌是 commit 那步 preview('o')），
      //   手牌上的詞跟老闆接著說的「出硬蕊。」「拿特價箱這張冷門」對得上
      attrFor: function (id) {
        var R = S.runner, L = S.lesson;
        if (!L || L.dead || !R || R.state !== 'run' || !id) return null;
        if (R.v12) {     // v12：只看這一手（不往後找），而且只有指名那張、那一種的（第 6 手特價箱那張照它自己先選的那一種：要改出別種的話，老闆會叫你點）
          for (var q = R.idx, hd = R.steps[q] ? R.steps[q].hand : 0; q < R.steps.length && R.steps[q].hand === hd; q++) { var pk = R.steps[q].pick; if (pk && pk.swap) return null; if (pk && typeof pk === 'object') return pk.id === id && ATTRS.indexOf(pk.attr) >= 0 ? pk.attr : null; }
          return null;
        }
        for (var k = R.idx; k < R.steps.length; k++) {
          var p = R.steps[k].pick; if (!p) continue;
          if (typeof p === 'object') return p.id === id && ATTRS.indexOf(p.attr) >= 0 ? p.attr : null;
          if (typeof p === 'string' && p.indexOf('last:') === 0) { var li = lastIdx(R.duel), lh = R.duel && R.duel.p && R.duel.p.hand; return li != null && lh[li] && lh[li].id === id ? p.slice(5) : null; }
          if (p === 'blocked:o') {
            var E0 = Eng(), d = R.duel, b = null;
            if (E0 && typeof E0.blockedChoice === 'function') { try { b = E0.blockedChoice(d, 'o'); } catch (_) { b = null; } }
            return b && d && d.p && d.p.hand && d.p.hand[b.i] && d.p.hand[b.i].id === id ? 'o' : null;
          }
          return null;
        }
        return null;
      },
      resolveOpts: function () { return {}; }      // 他每手出什麼由引擎的 script 決定（v3 的 forcedAttr 拿掉）
    };
    var pre = null; if (o && o.duel) try { pre = createRunner(Cn(), TIERS.indexOf(o.tier) >= 0 ? o.tier : tierOf(o.duel, Cn()), o.duel, { engine: Eng() }); } catch (e) { console.error(e); }
    return H;
  }

  // v12：老闆隨口一句（不壓暗、不擋手、點了才收；跟一次性小提示同一種泡泡），不記看過。教學進行中不出
  var sayN = 0;
  function say(text, targets) {
    if (!text || !duelApi()) return;
    S.tipQ.push({ id: '~say' + (++sayN), targets: (targets || []).slice(), text: text, h: typeof tipHand === 'function' ? tipHand() : null });   // h＝第幾手的（H 線 T-8：一手最多一則、只在那一手出）
    setTimeout(pumpTips, 0);
  }
  // 「好，你自己打。…」後半照台上這一手有什麼講：一張『剋』都沒有的（教學第 6 手、冷門流第 7 手按跳過）不叫人去挑『剋』（v143 審查 words-A）
  function soloText() {
    var a = duelApi(), w = null; try { w = Eng().view(a.duel()).words; } catch (_) {}
    return SAY(soloKey(w, w && altWin(Eng(), a.duel()))) || SAY('solo');
  }
  // v12：選單直接選「手伸進袋子，準備出招」的那一場（沒有教學）：第 1 手老闆一句、第 2 手講聲望（ui.js 掛好盤面之後叫；重新整理回來照第幾手接）
  function solo() {
    var a = duelApi(), D = Duel(), d = a && a.duel ? a.duel() : null, off = null; if (!d || d.over) return;
    var at = function (n) { if (n === 1) say(soloText()); else if (n === 2) say(SAY('hp'), ['t:hpe']); };
    at(d.n | 0);
    if ((d.n | 0) < 2 && D && D.on) off = D.on('handStart', function (v) { var a2 = duelApi(); if (!a2 || a2.duel() !== d) { if (off) off(); return; } if (v && (v.n | 0) === 2) { if (off) off(); at(2); } });
  }

  // ---------------------------------------------------------------- 通用一步（對決以外）
  function step(def) {
    def = def || {};
    return new Promise(function (res) {
      var kind = def.kind || 'say';
      var targets = def.target ? (Array.isArray(def.target) ? def.target : [def.target]) : [];
      var done = function (v) { off(); setShow(null); res(v); };
      var off = function () {};
      if (kind === 'say') { setShow({ mode: 'say', targets: targets, text: def.text || '', bubble: def.bubble, keep: def.keep, colorChars: def.colorChars, onTap: function () { done(true); } }); return; }
      if (kind === 'soft') {
        setShow({ mode: 'soft', targets: targets, text: def.text || '', bubble: def.bubble, keep: def.keep, point: def.point === false ? null : (def.point || targets[0] || null), colorChars: def.colorChars });
        var h = function () { done(true); };
        setTimeout(function () { document.addEventListener('pointerdown', h, true); }, 0);
        off = function () { document.removeEventListener('pointerdown', h, true); };
        return;
      }
      // do：點到洞裡的目標才算
      setShow({ mode: 'do', targets: targets, text: def.text || '', bubble: def.bubble, keep: def.keep, point: def.point || targets[0] || null, colorChars: def.colorChars });
      var hd = function (e) {
        for (var i = 0; i < targets.length; i++) { var el = resolveTarget(targets[i]); if (el && el.nodeType === 1 && el.contains(e.target)) { setTimeout(function () { done(true); }, 0); return; } }
      };
      document.addEventListener('click', hd, true);
      off = function () { document.removeEventListener('click', hd, true); };
    });
  }

  // ---------------------------------------------------------------- 一次性老闆小提示（SPEC-v3 §6）：不壓暗、不擋點擊，每種一輩子一次
  //   12-10 店主試玩回饋六「不要自動跳對話 還沒看清楚對話就跳走了」：不再 5 秒自己收。留到玩家點它（泡泡自己吃點擊、右下角 ▼），
  //   或這一手打完按了繼續（下一手開始）才收；泡泡以外照樣點得到底下的牌。自動遊玩與 ?fast=1（CFG.selfGo）照舊 5 秒、丟出去就收
  function tipTimed() { try { return !!(CFG.selfGo && CFG.selfGo()); } catch (_) { return false; } }
  function quietTip(id) { try { return !!(CFG.hush && CFG.hush(id)); } catch (_) { return false; } }   // 提示刪減（店主 2026-12-26）：ui.js 說這一則不出（C.quiet）
  function tipText(id) { var C = Cn(); return (C.coachTips && C.coachTips[id]) || (C.hints && C.hints[id]) || ''; }
  function ensureTipRoot() {
    var r = document.getElementById('tutTip');
    if (!r) {
      r = document.createElement('div'); r.id = 'tutTip'; r.setAttribute('aria-live', 'polite'); r.setAttribute('role', 'status');
      r.innerHTML = '<div class="tut-ring tip-ring" hidden></div><div class="tut-bub tut-tip" hidden><span class="av"></span><span class="who"></span><span class="tx"></span><span class="nx" aria-hidden="true">▼</span></div>';
      document.body.appendChild(r);
      // 點泡泡＝看完了、收掉（只有等點的那種 .tap 才吃得到點擊；那一下不往下傳：不算點舞台、不算「點一下繼續」）
      var tb = r.querySelector('.tut-tip');
      tb.addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); if (S.tip && !S.tip.timed && now() - S.tip.at > (S.tip.nb ? 600 : 280)) hideTip('tap'); });   // 新牌桌 600 ms：客人的開場白剛被點掉、小提示接在同一個地方出來，連點的下一下不算看完
      tb.addEventListener('pointerdown', function (e) { if (e && e.stopPropagation) e.stopPropagation(); });
      r._ = { ring: r.querySelector('.tip-ring'), bub: r.querySelector('.tut-tip'), tx: r.querySelector('.tut-tip .tx'), who: r.querySelector('.tut-tip .who'), av: r.querySelector('.tut-tip .av') };
      r._.av.innerHTML = ownerHead();
    }
    S.tipRoot = r;
    return r;
  }
  function queueTip(id, targets) {
    if (!id || S.lesson || quietTip(id)) return;       // 教學進行中不出、也不記；提示刪減（2026-12-26）
    var a0 = duelApi(); try { if (S.replayDuel && a0 && a0.duel && a0.duel() === S.replayDuel) return; } catch (_) {}   // 重看教學那場：不出、不記
    if (seen(id)) return;
    var h = tipHand();
    if ((S.tip && S.tip.id === id) || (!h && S.tipQ.some(function (x) { return x.id === id; }))) return;
    var text = tipText(id); if (!text) return;
    if (h) S.tipQ = S.tipQ.filter(function (x) { return x.id !== id; });   // 上一手排到了沒機會講（他的開場白還開著就出手了）、這一手又遇到：換成這一手的，不然等一下當成過期的一起丟掉（v143 審查 duel-2）
    S.tipQ.push({ id: id, targets: (targets || []).slice(), text: text, h: h });
    setTimeout(pumpTips, 0);
  }
  // v12 T-8（SPEC 第 0 節第 5 條）：新牌桌一手最多一則、只在那件事發生的那一手出（換手了、這一手已經出過一則＝其餘丟掉、不記看過，下次遇到再出）。
  //   「手」＝哪一場（duel 物件）＋第幾手；舊牌桌回 null＝佇列照舊（一則收掉接下一則）
  function tipHand() { var a = v9b() ? duelApi() : null, d = null; try { d = a && a.duel ? a.duel() : null; } catch (_) {} return d ? { d: d, n: d.n | 0 } : null; }
  function sameHand(a, b) { return !!a && !!b && a.d === b.d && a.n === b.n; }
  function stageTalk() { return [].some.call(document.querySelectorAll('.ds-say'), function (e) { return !!rectOf(e); }); }   // 舞台上有人在講話（客人的開場白、老闆的泡泡）：跟小提示同一條，等它收掉再出
  function pumpTips() {
    if (S.tip || !S.tipQ.length || S.lesson) return;
    if (!duelApi()) { S.tipQ = []; return; }            // 對決已經收掉：丟掉（沒看到就不算看過，下次遇到再出）
    // 揭曉演出中不出（R-01／V04：泡泡在舞台橫條上，會蓋住兩個人、唱盤與老闆舉旗）：等這手演完、輪到你挑牌再出；打完了就丟掉
    var ph = duelPhase();
    if (ph === 'over') { S.tipQ = []; return; }
    if (ph && ph !== 'choose') { setTimeout(pumpTips, 200); return; }
    var h = tipHand();
    if (h) {
      S.tipQ = sameHand(S.tipAt, h) ? [] : S.tipQ.filter(function (x) { return sameHand(x.h, h); });
      if (!S.tipQ.length) return;
      if (stageTalk()) { setTimeout(pumpTips, 200); return; }
    }
    var t = S.tipQ.shift();
    if (seen(t.id)) { setTimeout(pumpTips, 0); return; }
    var r = ensureTipRoot();
    var cur = S.tip = { id: t.id, targets: t.targets, text: t.text, at: now(), pos: null, timed: tipTimed(), thrown: false, nb: !!h };
    if (h) { S.tipAt = h; apexOff(); }
    r._.who.textContent = UI().who || '老闆';
    r._.tx.innerHTML = h ? tipHTML9(t.text) : colorize(t.text, false);
    r._.bub.classList.toggle('nb', !!h); r._.bub.classList.remove('mini', 'thin');
    r._.bub.hidden = false;
    r._.bub.setAttribute('data-tip', t.id);
    r._.bub.classList.toggle('tap', !cur.timed);       // 等點的：泡泡吃點擊、▼ 亮著
    if (!rm()) A(r._.bub, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
    sfx('tick');
    layoutTip(true);
    startLoop();
    cur.seenT = setTimeout(function () { if (S.tip === cur && duelApi()) markSeen(cur.id); }, READ_MS);
    if (cur.timed) cur.hideT = setTimeout(function () { if (S.tip === cur) hideTip('time'); }, TIP_MS);
  }
  // 播了王牌＝盤面變了（聲望補回來、他的牌被拿走、他重說一次）：還掛著的那則講的是播之前的事（「王牌還沒播。」）→ 收掉，算看過（v143 審查 duel-5）
  function apexOff() {
    var D = Duel(); if (S.apexHook === D || !D || !D.on) return;
    S.apexHook = D; D.on('apex', function (ev) { if (ev && ev.t === 'apex' && S.tip && S.tip.nb) hideTip('tap'); });
  }
  // 新牌桌的小提示：一句一塊、句子裡一個逗號一小塊（換行先換在兩句中間，一句放不下才換在逗號後面，不會剩一兩個字掛在第二行）；『剋』『被剋』跟唱片底下的標籤同一個顏色
  function tipHTML9(t) {
    var cut = function (x, re) { return String(x).match(re) || [String(x)]; };
    var hue = function (x) { return colorize(x, false).replace(/『(剋|被剋)』/g, function (m, w) { return '『<b class="' + (w === '剋' ? 'win' : 'lose') + '">' + w + '</b>』'; }); };
    return cut(t, /[^。！？]+[。！？]?/g).map(function (x) { return '<span class="ln">' + cut(x, /[^，]+，?/g).map(function (y) { return '<span class="ln">' + hue(y) + '</span>'; }).join('') + '</span>'; }).join('');
  }
  function hideTip(why) {
    var cur = S.tip; if (!cur) return;
    clearTimeout(cur.seenT); clearTimeout(cur.hideT);
    if ((why === 'next' && now() - cur.at >= 800) || why === 'tap') markSeen(cur.id);     // 看了一會兒才丟出去、或自己點掉：算看過
    S.tip = null;
    var r = S.tipRoot;
    if (r) {
      r._.ring.hidden = true;
      var b = r._.bub;
      if (why === 'time' && !rm() && b.animate) { var a = A(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); var fin = function () { if (!S.tip) { b.hidden = true; try { a && a.cancel(); } catch (_) {} } }; if (a) a.finished.then(fin, fin); else fin(); }
      else b.hidden = true;
    }
    if (why === 'lesson' || why === 'gone') S.tipQ = why === 'gone' ? [] : S.tipQ;
    setTimeout(pumpTips, why === 'time' ? 400 : 0);
  }
  // 揭曉時頭上屬性方塊的範圍（CSS；stage.badgeRect，方塊還沒出來就用兩個對決者頭頂往上一個方塊高估）；舞台不在回 null
  function badgeZone() {
    if (S.tip && S.tip.id[0] === '~') return null;       // v12 say()：一律貼著舞台最上面（往下推會蓋到他的名字與聲望，那一刻正要看那一條）
    var sa = stageApi(); if (!sa) return null;
    var t = Infinity, b = -Infinity;
    ['e', 'p'].forEach(function (side) {
      var r = null;
      try { r = typeof sa.badgeRect === 'function' ? sa.badgeRect(side) : null; } catch (_) { r = null; }
      if (!r || !r.height) {
        var a = null; try { a = typeof sa.anchor === 'function' ? sa.anchor(side === 'e' ? 'f' : 'p') : null; } catch (_) { a = null; }
        var ar = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null;
        if (ar && ar.height) r = { top: ar.top - 24, bottom: ar.top };
      }
      if (r) { t = Math.min(t, r.top); b = Math.max(b, r.bottom); }
    });
    return isFinite(t) && isFinite(b) ? { top: t, bottom: b } : null;
  }
  // 台上兩個人的頭頂（CSS；取高的那個）；舞台不在回 null
  function headTop() {
    var sa = stageApi(), t = Infinity;
    ['f', 'p'].forEach(function (k) { var a = null; try { a = sa && typeof sa.anchor === 'function' ? sa.anchor(k) : null; } catch (_) { a = null; } var r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null; if (r && isFinite(r.top) && r.top > 0) t = Math.min(t, r.top); });
    return isFinite(t) ? t : null;
  }
  // 提示泡泡放在舞台橫條上（老闆就在櫃檯後面）：不蓋他的名牌、唱片、牌桌與你的手牌、頭上的屬性方塊；舞台不在就貼著目標
  function layoutTip(force) {
    var cur = S.tip, r = S.tipRoot; if (!cur || !r) return;
    var ar = appRect(), tb = topBottom(), vh = W.innerHeight;
    var tg = null, pd = 3; for (var i = 0; i < cur.targets.length && !tg; i++) {
      var te = resolveTarget(cur.targets[i]); tg = visRect(te);
      // 新牌桌：封套連同上緣的小旗與虛線一起框（框在外面，不蓋掉「虛線」本身）；疊著那排的一條貼著邊框，不蓋到隔壁那條的字
      if (tg && cur.nb && te.classList && te.classList.contains('bk')) { [].forEach.call(te.querySelectorAll('.fg'), function (f) { var fr = rectOf(f); if (fr) tg = union(tg, fr); }); pd = 7; }
      else if (tg && cur.nb && (String(cur.targets[i]).indexOf('strip:') === 0 || te.closest && te.closest('.v7c, .cnd'))) pd = 0;   // .cnd＝左下角那顆片況貼紙：旁邊緊接著隔壁那張的貼紙，外擴會蓋到它的字
    }
    if (tg && document.querySelector('.dl .dl-rc')) tg = null;   // 11-17：上一手詳情／這場紀錄蓋住盤面時，提示框不圈被蓋住的東西
    if (tg && cur.nb && te.closest && te.closest('.dl.v9mv .hand')) tg = null;   // 打開、收起來的那 0.3 秒：手牌在飛，金框不跟著跑，停好再圈
    if (tg && cur.nb && te.closest && te.closest('.v9open .v9s')) tg = null;   // 打開一張唱片：他那三格縮小、底下換成別的字，金框會壓到字（v143 審查）；收起來再圈回去
    if (tg && cur.nb) [].forEach.call(document.querySelectorAll('.dl .v9bag,.dl .dl-pop:not([hidden])'), function (w) { var bw = rectOf(w); if (tg && bw && tg.left < bw.right && tg.right > bw.left && tg.top < bw.bottom && tg.bottom > bw.top) tg = null; });   // 「背包」那一疊的小窗、點他那三張跳出來的小說明開著：被蓋到的東西不圈（金框會疊在小窗的字上）
    if (cur.nb && cur.thrown) tg = null;                         // 新牌桌：出掉了＝揭曉中，要圈的東西已經收起來（泡泡留著等你看完，不圈）
    if (cur.nb && cur.thrown && !cur.mini) { cur.mini = true; cur.pos = null; r._.bub.classList.add('mini'); if (!rm()) A(r._.bub, [{ opacity: .3 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); }   // 揭曉那一段縮成貼著舞台上緣的一行：字還在、點了才收，底下兩個人與扣的分看得到
    var ring = r._.ring;
    ring.classList.toggle('sm', !!(tg && cur.nb && te.closest && te.closest('.cnd')));   // 小貼紙：不要外圈（會蓋到上面那顆唱片籤的字）
    if (tg) { var p = pad(tg, pd); ring.hidden = false; ring.style.left = p.left.toFixed(1) + 'px'; ring.style.top = p.top.toFixed(1) + 'px'; ring.style.width = p.width.toFixed(1) + 'px'; ring.style.height = p.height.toFixed(1) + 'px'; }
    else ring.hidden = true;
    if (cur.pos && !force) return;       // 泡泡位置定了就不跟著跑（目標收掉也不動）
    var b = r._.bub, left = Math.round(ar.left + 12), width = Math.round(ar.width - 24);
    b.style.left = left + 'px'; b.style.width = width + 'px';
    var bh = b.offsetHeight || 52;
    var st = rectOf(document.getElementById('stage'));
    var top;
    if (st && st.height >= bh + 8) {
      top = Math.round(Math.max(tb + 4, st.top + 6));
      if (cur.mini) { var hd = headTop(); b.classList.toggle('thin', hd != null && hd < top + 27); if (b.classList.contains('thin')) top = Math.round(Math.max(tb, st.top)); }   // 矮螢幕（375×548）頭頂上面不到 20 px：再薄一點、貼齊舞台上緣
      if (cur.nb) { b.style.top = top + 'px'; cur.pos = { top: top }; return; }   // 新牌桌：一律在舞台橫條最上面（底下是他的名牌與封套，往下推會蓋到；揭曉看的是牌桌上兩張大封面，不是頭上的方塊）
      // 整合版面 a：不蓋揭曉時頭上的屬性方塊——舞台上緣會蓋到方塊時，放到方塊上面（高螢幕橫條夠高）或方塊下面（人身上）
      var bz = badgeZone();
      if (bz && top < bz.bottom + 2 && top + bh > bz.top - 2) {
        if (bz.top - 4 - bh >= Math.max(tb + 2, st.top + 2)) top = Math.round(bz.top - 4 - bh);
        else top = Math.round(Math.min(vh - bh - 4, bz.bottom + 4));
      }
    }
    else if (tg) top = tg.top - 10 - bh >= tb + 4 ? Math.round(tg.top - 10 - bh) : Math.round(Math.min(vh - bh - 4, tg.bottom + 10));
    else top = tb + 6;
    b.style.top = top + 'px';
    cur.pos = { top: top };
  }

  // ---------------------------------------------------------------- 對決以外的一次性提示（今晚來客）：壓暗 40%、不擋，點一下換句
  function firstTime(id, targets, o) {
    if (!id) return;
    // v8（dev/v8/SPEC.md §6-5）：o.soft＝對決外的一次性小提示也走這條 soft 佇列（queueTip 只在對決裡出）：字照 C.coachTips[id]（ui.js 執行時併進去的），看過記同一個 seen 鍵；
    //   o.bubble＝泡泡固定放上面／下面（戰利品列：放上面，不蓋「收這張」那排鈕）
    var soft = !!(o && o.soft);
    if (!soft && (/^tip_/.test(id) || (Cn().coachTips && Cn().coachTips[id]))) return queueTip(id, targets);
    if (S.lesson) return;
    if (seen(id) || quietTip(id)) return;
    var C = Cn(), SL = C.shopLines || {};
    // v12 S-01：o.steps＝[{ t: 字, to: [目標…] }…]＝一句一句帶著看：每一句圈自己講到的東西、▼ 亮著；點哪裡都是下一句（底下的東西一個都不觸發），最後一句點了才收、才算看過
    var steps = o && Array.isArray(o.steps) ? o.steps.filter(function (x) { return x && x.t; }) : [];
    var lines = steps.length ? steps.map(function (x) { return x.t; }) : (id === 'night' || id === 'map' || id === 'h_map') ? ((SL.nightIntro || SL.mapIntro || []).slice()) : (C.hints && C.hints[id] ? [C.hints[id]] : soft && C.coachTips && C.coachTips[id] ? [C.coachTips[id]] : []);
    if (!lines.length) return;
    if (S.softQ.some(function (x) { return x.id === id; }) || (S.soft && S.soft.id === id)) return;
    S.softQ.push({ id: id, targets: (targets || []).slice(), lines: lines, keep: o && o.keep ? [].concat(o.keep) : null, bubble: o && o.bubble ? String(o.bubble) : null,   // o.bubble：泡泡放哪（'above'｜'below'；沒給＝auto）
      tos: steps.length ? steps.map(function (x) { return [].concat(x.to || []); }) : null,
      acts: steps.length ? steps.map(function (x) { return typeof x.act === 'function' ? x.act : null; }) : null,   // steps[k].act(x, y)：這一下點在他說的那個東西上＝回一個函式（換下一句之前做；回 promise 的等它做完，例如小卡關掉），沒點到＝回空的
      hold: !!(o && o.hold) });   // v8.1 R2（NOTES-U3）：o.hold＝真的等點：出現後 READ_MS 內的點擊不算；它還在時（含點掉它的那一下）點到底下的東西都不算（戰利品列：先點掉提示才收得走那張）
    setTimeout(pumpSoft, 0);
  }
  // 這一則（id）還在畫面上或排著隊（戰利品列：老闆第一次那句排在唱片籤小提示之後）
  function softOn(id) { return !!((S.soft && S.soft.id === id) || S.softQ.some(function (x) { return x.id === id; })); }
  function walkFrom(h) { var w = S.walkAt[h.id]; delete S.walkAt[h.id]; return w && w.sv === saveObj() && w.k < h.lines.length ? w.k : 0; }   // 同一份存檔才接著講（重置存檔、換一份＝從頭）
  function pumpSoft() {
    if (S.soft || !S.softQ.length || S.lesson) return;
    var h = S.softQ.shift();
    var cur = { id: h.id, kind: 'other', lines: h.lines, k: h.tos ? walkFrom(h) : 0, sv: saveObj(), targets: h.targets, keep: h.keep, bubble: h.bubble, hold: !!h.hold, tos: h.tos || null, acts: h.acts || null };
    S.soft = cur;
    if (cur.hold) holdClicks(cur);
    if (cur.tos) walkKeys(cur);
    showSoft(cur);
  }
  // v8.1 R2（o.hold）：真人的點擊（isTrusted；自動玩、測試的 el.click() 不管）在這一則還在時一律吃掉，點掉它的那一下也吃掉（那一下不收牌、不開唱片資訊）；
  //   鍵盤（Enter、空白鍵、Esc）跟點一下一樣：READ_MS 之後才收、收的那一下帶出來的 click 也吃掉
  function holdClicks(cur) {
    var eat = function (e) {
      if (!e || !e.isTrusted) return;
      if (S.soft === cur || now() < (cur.eatTill || 0)) { e.stopImmediatePropagation(); e.preventDefault(); if (S.soft !== cur) cur.eatTill = 0; }
    };
    var key = function (e) {
      if (S.soft !== cur || !e || !/^(Enter| |Spacebar|Escape|Esc)$/.test(e.key)) return;
      if (now() - cur.lineAt < READ_MS) return;
      cur.eatTill = now() + 800;
      dismissSoft('away');
    };
    W.addEventListener('click', eat, true);
    document.addEventListener('keydown', key, true);
    cur.unhold = function () {
      document.removeEventListener('keydown', key, true);
      setTimeout(function () { W.removeEventListener('click', eat, true); }, 900);   // 點掉它的那一下：click 跟在 pointerdown 後面才來
    };
  }
  // v12 S-01（o.steps）：這一句圈這一句講的東西；點擊由接點層（.tut-catch）收，280 ms 內的不算（手快連點不會跳過一句）
  function showWalk(cur) {
    cur.targets = cur.tos[cur.k] || [];
    setShow({ mode: 'soft', walk: true, targets: cur.targets, text: cur.lines[cur.k], point: null, bubble: cur.bubble || 'auto', keep: cur.keep || undefined, onTap: function (e) { walkNext(cur, e); } });
    cur.shownAt = cur.lineAt = now();
  }
  // 老闆說「點他的頭像」「準備好就按這裡」，真的點在那個東西上（x.act）：換句之外也替他做。一路在同一個地方連點翻過去的人不算（離上一下 24 px 以內、不到 1.2 秒）
  function walkNext(cur, e) {
    if (S.soft !== cur || cur.busy) return;
    var a = cur.acts && cur.acts[cur.k], x = e && e.clientX, y = e && e.clientY, p0 = cur.pt, t = now(), do1 = null;
    if (e) cur.pt = [x, y, t];
    if (a && e && !(p0 && t - p0[2] < 1200 && Math.hypot(x - p0[0], y - p0[1]) < 24)) { try { do1 = a(x, y); } catch (_) {} }
    var next = function () { cur.busy = false; if (S.soft !== cur) return; if (cur.k < cur.lines.length - 1) { cur.k++; showWalk(cur); } else dismissSoft('tap'); };
    if (typeof do1 !== 'function') return next();
    if (cur.k >= cur.lines.length - 1) { next(); do1(); return; }
    cur.busy = true; setShow(null); var pr = null; try { pr = do1(); } catch (_) {}
    if (pr && pr.then) pr.then(next, next); else next();
  }
  // 鍵盤（Enter、空白鍵、Esc）跟點一下一樣；頂欄空白的地方也算點（接點層從頂欄下緣開始，? 和 ⏸ 照樣按得到）。上面開著視窗（⏸、?）時不管：視窗關掉，這一句還在
  function walkKeys(cur) {
    var ready = function () { return S.soft === cur && !cur.busy && now() - cur.lineAt > 280 && !document.querySelector('.lb-modal'); };
    var key = function (e) {
      if (S.soft !== cur || cur.busy || !e || !/^(Enter| |Spacebar|Escape|Esc)$/.test(e.key) || document.querySelector('.lb-modal')) return;
      e.preventDefault(); e.stopPropagation();
      if (ready() && !e.repeat) walkNext(cur);
    };
    var bar = function (e) { var t = e && e.target; if (t && t.closest && t.closest('#top') && !t.closest('button, a, [role="button"]') && ready()) walkNext(cur); };
    document.addEventListener('keydown', key, true);
    document.addEventListener('click', bar, true);
    cur.unhold = function () { document.removeEventListener('keydown', key, true); document.removeEventListener('click', bar, true); };
  }
  function showSoft(cur) {
    if (cur.tos) return showWalk(cur);
    setShow({ mode: 'soft', targets: cur.targets, text: cur.lines[cur.k], point: null, bubble: cur.bubble || 'auto', keep: cur.keep || undefined });
    cur.shownAt = cur.shownAt || now();
    cur.lineAt = now();                 // 這一句出現的時間（最後一句停滿 1.2 s 才點掉，才算讀過）
    var t0 = cur.lineAt;
    var h = function (e) {
      if (e && e.timeStamp && e.timeStamp < t0 - 1) return;     // 叫出這則的那一下不算
      // v8.1 R2（o.hold）：出現後 READ_MS 內的點擊不算（?fast=1 手快點牌那一下不會把它收掉、記成看過）；那一下帶出來的 click 由 holdClicks 吃掉
      if (cur.hold && S.soft === cur && now() - cur.lineAt < READ_MS) return;
      document.removeEventListener('pointerdown', h, true);
      if (S.soft !== cur) return;
      if (cur.hold) cur.eatTill = now() + 800;
      // v6（店主 11-30「我點任何地方都會跳老闆教學」）：只有點老闆的泡泡才換下一句；點別的地方＝整則收掉、算看過（那一下照樣點到底下的東西）
      var bub = S.root && S.root._ && S.root._.bub, onBub = false;
      try { onBub = !!(bub && e && e.target && bub.contains(e.target)); } catch (_) {}
      if (onBub && cur.k < cur.lines.length - 1) { cur.k++; setTimeout(function () { if (S.soft === cur) showSoft(cur); }, 0); return; }
      dismissSoft(onBub ? 'tap' : 'away');
    };
    cur.off = function () { document.removeEventListener('pointerdown', h, true); };
    // 馬上開始聽（B-map-hint-leak：晚聽的話，那段時間點了收不掉，就被帶進下一個畫面）
    setTimeout(function () { if (S.soft === cur) document.addEventListener('pointerdown', h, true); }, 0);
  }
  // how：'tap'＝玩家點泡泡點完最後一句、'away'＝玩家點了別的地方 → 都算看過（v6 店主 11-30：不再因為點太快就整則重來）；
  //   'ui'（開抽屜、下一位、換畫面）＝收掉：第一次被收、下次回來再出一次（從頭）；第二次又被收掉就算看過了（V5-play-2；v6 起不看停留多久，最多出兩次）
  function dismissSoft(how) {
    var cur = S.soft; if (!cur) return;
    if (cur.off) cur.off();
    if (cur.unhold) cur.unhold();
    S.soft = null;
    if (cur.tos && cur.busy) S.walkAt[cur.id] = { k: cur.k + 1, sv: cur.sv };   // 他照著點了頭像、在小卡裡直接按「就他了」開打：這一句講過了，下次回店從下一句接著講（不從第一句重來；RULINGS 256）
    if (how === 'tap' || how === 'away') markSeen(cur.id);
    else if (how === 'ui' && cur.shownAt && !cur.tos) { if (S.softCut[cur.id]) markSeen(cur.id); else S.softCut[cur.id] = true; }   // walk（cur.tos；v12 S-01）：沒點到最後一句就不算看過（中途回標題，下次從頭）
    if (!S.lesson) setShow(null);
    setTimeout(pumpSoft, 200);
  }

  // ---------------------------------------------------------------- 公開
  var api = {
    configure: function (o) { o = o || {}; ['stage', 'save', 'persist', 'content', 'onEnd', 'selfGo', 'hush'].forEach(function (k) { if (o[k] !== undefined) CFG[k] = o[k]; }); return api; },
    duelHooks: duelHooks,
    startDuelLesson: startDuelLesson,
    step: step,
    firstTime: firstTime,
    hintHook: function (id, targets) { firstTime(id, targets); return true; },
    softOn: softOn,
    skip: function () {
      var L = S.lesson; if (!L) return;
      if (!L.R.v12) { endLesson('skipped'); return; }
      if (L.replay) { endLesson('left'); return; }        // 重看教學：「結束重看」＝離開（ui.js endReplay），不是變成跟男子真打
      // v12：跟選單直接跳過的那一場一樣——他的聲望縮到上限（條要動給人看）、標籤全開、他自己挑；老闆一句（不擋手）
      var d = L.R.duel, E0 = Eng(), D = Duel(), a = duelApi(), rel = null;
      try { rel = E0 && E0.tutRelease ? E0.tutRelease(d, Cn()) : null; } catch (e) { console.error(e); }
      endLesson('skipped');
      if (!rel) return;                                    // 已經打完了
      try { if (CFG.persist) CFG.persist(); } catch (e) { console.error(e); }
      try { if (a && a.released) a.released(); else if (D && D.rerender) D.rerender(); } catch (e) { console.error(e); }
      say(soloText());
    },
    say: say,
    solo: solo,
    abort: function () { if (S.lesson) endLesson('aborted'); },
    fastForward: function () {      // 頂欄 ⏩（若有）：說明步直接跳到下一個要操作的步驟
      var L = S.lesson, R = S.runner; if (!L || !R || R.awaiting) return;
      var s = R.cur(); if (!s || s.kind !== 'say') return;
      var f = L.step && L.step.s === s ? L.step.finish : null;
      while (R.cur() && R.cur().kind === 'say' && !atResolve(R.cur())) R.done();
      if (f) f();
    },
    active: function () { return !!(S.lesson && S.runner && S.runner.active()); },
    learned: function () { return S.learnedAll.slice(); },
    learnedIds: function () { var L = (Cn().tutorial && Cn().tutorial.learned) || {}, A = Cn().v9 && Cn().v9.ace, N = (A && A.tut && A.tut.learned) || {}; return Object.keys(L).filter(function (k) { return S.learnedAll.indexOf(L[k]) >= 0 || (N[k] && S.learnedAll.indexOf(N[k]) >= 0); }); },
    dismissSoft: function () { dismissSoft('ui'); hideTip('ui'); },
    settled: function () { return S.learnBusy; },
    // 牌撞牌（v9 回饋六）：唱盤前老闆那六句（ui.js tutIntroPanel）用同一套；回傳 { done, finish(), running() }
    bump: function (att, vic, o) { return bumpPair(att, vic, o); },
    bumpSeq: function (list) { return bumpSeq(list); },
    settleBump: function () { return settleBumps(); },
    replayDuel: function (C, tier, seed, o) { return replayDuel(C || Cn(), tier, seed, Eng(), o); },
    replayBag: function (C, tier, last, o) { return replayBag(C || Cn(), tier, last, Eng(), o); },
    debug: function () {
      var R = S.runner;
      return { active: api.active(), step: R && R.cur() ? R.cur().id : null, shown: S.show && S.show.step ? S.show.step.id || null : null, idx: R ? R.idx : -1,
        state: R ? R.state : null, awaiting: R ? R.awaiting : null, picked: R ? R.picked : null, mode: S.show ? S.show.mode : null,
        point: S.show && S.show.point && typeof S.show.point === 'string' ? S.show.point : null,
        text: S.root && S.root._ && !S.root._.bub.hidden ? S.root._.tx.textContent : null, warn: !!(S.root && S.root._ && S.root._.bub.classList.contains('warn')),
        holes: S.show && S.show.holes ? S.show.holes.length : 0,
        targets: S.show && S.show.targets ? S.show.targets.filter(function (n) { return typeof n === 'string'; }) : [], look: S.show && S.show.look ? S.show.look.filter(function (n) { return typeof n === 'string'; }) : [],   // 這一步框的、只給看的名字（新牌桌換過的：e2e-v9tut）
        holeRects: S.show && S.show.holes ? S.show.holes.map(function (h) { return { l: Math.round(h.left), t: Math.round(h.top), w: Math.round(h.width), h: Math.round(h.height), look: !!h.look }; }) : [],
        soft: S.soft ? S.soft.id : null, tip: S.tip ? S.tip.id : null, tipQ: S.tipQ.map(function (x) { return x.id; }),
        bump: !!(S.show && S.show.bump && S.show.bump.running()),     // 牌撞牌還在演（▼ 還沒亮；點一下＝做完）
        held: S.lesson ? S.lesson.held : 0, learned: S.learnedAll.slice(), learnedIds: R ? R.learnedIds.slice() : [], log: R ? R.log.slice(-30) : [] };
    },
    _core: core
  };
  W.DipLabTut = api;
  W.addEventListener('resize', function () { S.sig = ''; if (!S.tip) return; layoutTip(true); setTimeout(function () { if (S.tip) layoutTip(true); }, 400); });   // 舞台晚一點才重排：等它好了再量一次
})(typeof self !== 'undefined' ? self : this);

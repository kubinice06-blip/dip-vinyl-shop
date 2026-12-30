/* game-lab/stalls.js：第 C 波 店內攤位二選一＋中繼點開局（scratchpad v5/wave-c SPEC-C §4.3–§4.7；介面代理 B）。
 *
 * window.DipLabStalls = {
 *   configure(host)   // ui.js boot 接一次（host 見下）
 *   night(o)          // SCREENS.night 遇到 pending stall：o = { r, slot（「第 n 輪」底下那格）, box }。底部換成「今天的攤位」兩列；選完走到站、開各站面板；逛完 host.done()
 *   busy(action)      // 攤位中點了箱子／收音機／櫃檯／對戰台：回 true＝這裡處理掉了（C 波都回 false，ui.js 出「先逛完今天的攤位。」；市集：點島台對到攤位格那一箱＝進那一攤）
 *   cpPick()          // 開店「從哪裡開始？」→ Promise<N>（只有第 1 位＝直接 1，不出面板）
 *   draft(o)          // 中繼點開局快速選秀（pending draft）→ Promise（選完＝pending 不是 draft）。o = { sc }（場景：撿盤後重畫包包條）
 *   state()           // 測試用：{ phase:'pick'|'walk'|'station'|'leave'|'studio'|null, sel, kind, flipped }；市集多 mode:'market'、phase 'grid'|'station'|'hold'|'leave'、hold
 *   isle()            // 第 I 波 I-3a：市集攤位格 ↔ 島台那一格（[{kind, hot, went}]；舞台小道具、導演 market 模式用）
 *   station(kind)     // 第 I 波 I-3a：進市集的某一攤（＝點攤位格；攤位格以外的入口、測試用）；回 true＝進了
 * }
 *   state() 第 I 波 I-3b 多：doc {id（清潔墊上那張）, ax（選軸中）, msg, fx}、gacha {phase 'idle'|'spin'|'egg'|'open', cell, n, fx}、ask（算命攤打開前那一題）、moodQ（現在問的題目 id）、
 *     mood {mood, id, want}（翻滿三張的心情結果）、moodSt（題庫：0 沒抓、1 抓中、2 好了、-1 抓不到、'off'＝?mood=0）
 *
 * 第 I 波 I-3a 市集（pending.mode === 'market'；SPEC-I §6.2–§6.4；引擎契約 scratchpad v5/wave-i/build3/CONTRACT.md）：分流一律看 pending.mode（不看 content），
 *   'pick'（C 波二選一）下面每一行照舊。市集＝底部攤位格（頂列月亮＋錢＋樂歷細條；一列 3 格 ≥100×64；收攤鈕是格子最後一格）＋點一攤升起攤位面板（≤55%、只放鈕與數字）；
 *   進攤 choose stallEnter（不扣）、那攤第一個動作扣 1 個時段（月亮少一顆）、做完自動回攤位格；算命翻滿 3 張引擎自動關 → 畫面停住等點「記下了」（hold）；
 * 第 I 波 I-3b（引擎契約 wave-i/build3b/CONTRACT.md；檔尾那一段）：?newstalls=1＝唱片醫生、飲料攤三杯、小物攤轉蛋機；算命攤接主站心情選歌題庫（不看開關；?mood=0＝不接）。
 *   挖寶攤不自己翻（等點）；錄音室沒有試錄格＝進去就錄 demo（C 波那句吐司）。小人只走一次到島台（browse）。施工期間 ?market=1 開（configure 時改 content）。
 *
 * host（ui.js 給；交易一律走 ui 的 doChoose）：
 *   content, engine, run(), persist(), choose(ch) → res, alive()（還在來客畫面）, stg(...) / stgP(...)（舞台）, cam(name, screen, ms, panelMin),
 *   sheet(html, cls) → el, closeSheet(el), naturalH(el), vh(), say(id, text, ms), toast(text, cls), sfx(n, o), cashRise(from, to),
 *   after(fn, ms)（換畫面清掉；ms 不再除速度）, anim() → { fast, k, rm }, auto(fn, ms)（自動玩登記）, autoOn(), policy() → choice（engine.cPolicy）,
 *   coverHTML(c, o), starsHTML(c, o), tileHTML(c, o), relicButtonsHTML(ids, attr), relicName(id), relicOf(id), relicIcon(id, size), pix(rows, size, cls),
 *   relicPanel(choices, opts) → Promise<id|null>, levelPanel(r, { title, offer }) → Promise<pick>, play(c)（試聽）,
 *   refresh()（錢、包包那條重畫）, done()（逛完：回來客畫面）, setSpot(name)（你站的位置，來客畫面重畫時不走回去）,
 *   enemySpr(id), log(k)（save.wcLog 計數）, checkpoints() → [N…], renderStrip(sc)
 *
 * 擺法（SPEC-C §4.3、§4.5；定稿：店裡不加家具、不動走道）：選組在底部面板（兩列，每列 ≥44 px、整列可點）；點一列＝預覽（那列亮、另一列暗、店裡兩站的角落亮），
 *   再點一次（或「就這組」）＝選定；小人沿既有走道走到站的角落（spots），站主用 f；小面板（lb-sheet）從底部升起，鏡頭對焦那個角落。錄音室不出面板（0.8 秒自動 ok）。
 *   「今天不逛了」選組前、選組後、市集裡都在，按了先確認。重新整理：pick null＝回選組；有 cur＝人直接站在那一站、面板打開（不重走）。
 * 前綴 st-；樣式在 stalls.css。只掛 window.DipLabStalls；不碰 localStorage。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var H = null;           // host
  var S = null;           // 這一場攤位的畫面狀態（同時只有一場）

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(s, o) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function C() { return H.content; }
  function E() { return H.engine; }
  function WC() { return (C().waveC) || {}; }
  function U(k, o) { var u = WC().ui || {}; return fill(u[k] == null ? '' : u[k], o); }
  // v16 鑑定攤（run.v16.ap；dev/v16/SPEC.md §3）：頂替市集裡算命攤那一格（kind 還是 'fortune'），名字、圖示、站主、每一頁都換；沒有這一套的一趟＝照舊算命
  function AP() { return !!(S && S.mk && N9() && E().apOn && E().apOn(run())); }
  function UA(k, o) { var u = (((C().v16) || {}).ui || {}).ap || {}; return fill(u[k] == null ? '' : u[k], o); }
  function NM(kind) { if (kind === 'fortune' && AP()) return UA('name'); return (S && S.mk && (WC().fairStations || {})[kind]) || (WC().stations || {})[kind] || kind; }   // 市集模式：算命攤、飲料攤、小物攤、黑膠特賣（fairStations）
  function LN(kind, cur) {
    if (kind === 'warehouse' && cur && N9() && (cur.cards || []).length && !(cur.relics || []).length && Q('whRec')) return Q('whRec');   // 配件滿三件：擺出來的是唱片，不說「挑一件」
    if (kind === 'fortune' && AP()) { var A0 = (cur || S.cur || S.hold || {}).ap || {}; return UA(S.apGot ? 'line3' : A0.id ? 'line2' : 'line'); }
    if (kind === 'fortune' && S && S.moodA && !S.flipAsk && N9() && Q('flipHeard')) return Q('flipHeard', { a: S.moodA });   // 答完題：阿姨先接你剛剛那句（v143 試玩：認真答了，一句回應都沒有就翻）
    var K = S && S.mk && (kind === 'doctor' || kind === 'snack') ? CN() : null, kt = K ? K.ui(kind === 'doctor' ? 'docLine' : 'teaLine') : '';   // 片況：醫生不洗片（找老闆洗）、冬瓜茶只補聲望
    return kt || (S && S.mk && (WC().fairLines || {})[kind]) || (WC().stationLines || {})[kind] || '';
  }
  function CFG() { return E().wcCfg ? E().wcCfg(C()) : WC(); }
  function ST() { return CFG().stall || {}; }
  function card(id) { return (C().cards && C().cards[id]) || null; }
  function mt(n) { return E().moneyText ? E().moneyText(n) : String(n); }
  function money(n) { return fill((C().shopUi && C().shopUi.money) || '${n}', { n: mt(n) }); }
  function run() { try { return H.run(); } catch (_) { return null; } }
  // 片況（2026-12-24；dev/v13/SPEC-cond.md §1-6、§1-14）：貼紙與字在 cond.js（window.DipLabCond）、等級照引擎。沒有片況的一趟 CN()＝null＝下面每一處照舊、一個字都不變
  function CN() { var K = W.DipLabCond, r = run(); return K && r && K.on(r) ? K : null; }
  // 背包最少留幾張、那一句怎麼寫（engine bagKeep：片況的一趟 8 張；沒有片況＝台上那五張，字一樣）
  function keepN() { var r = run(); return r && E().bagKeep ? E().bagKeep(r) : (E().CFG && E().CFG.bagMin) || 5; }
  function minTx() { var K = CN(), n = { n: keepN() }; return K ? K.ui('sellMin', n) : fill((C().shopUi && C().shopUi.bagSellMin) || '', n); }
  // 這一頁擺的都同一級＝寫一次就好（「都是 NEW，全新」；where 照 engine condOffer）。t＝那一頁原本的說明：接在後面；沒有片況＝原本那句
  function allCN(where, t) { var K = CN(), x = K ? K.allAre(where, run()) : ''; return !x ? t || '' : t ? t + x + '。' : x; }
  function P() { var r = run(); return r && r.pending && r.pending.type === 'stall' ? r.pending : null; }
  function stg() { try { return H.stg.apply(null, arguments); } catch (e) { console.error(e); return null; } }
  function stgP() { var a = arguments; return Promise.resolve().then(function () { return H.stgP.apply(null, a); }).catch(function (e) { console.error(e); }); }
  function sfx(n, o) { try { H.sfx(n, o); } catch (e) { console.error(e); } }
  function A() { var a = {}; try { a = H.anim() || {}; } catch (_) {} return { fast: !!a.fast, k: a.k > 0 ? a.k : 1, rm: !!a.rm }; }
  // 時間（毫秒，正常速度）：動畫加速＝自己翻 1.5→0.6 秒、站之間 0.6→0.3 秒；?fast=1 再除 k
  var T0 = { autoflip: 1500, between: 600, studio: 800, flipGap: 150, turn: 110, digShow: 1400 };   // digShow：C 波二選一（緊急退回）盲挑挑完翻開那張停多久再走
  function ms(key) { var a = A(), v = T0[key]; if (a.fast) v = key === 'autoflip' ? 600 : v / 2; return Math.round(v / a.k); }
  function after(fn, t) { var tok = S; return H.after(function () { if (S !== tok || !S) return; fn(); }, t); }
  function qs(sel, root) { return (root || D).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
  function ok(fn) { if (H && H.content && H.engine) return true; console.error('[stalls] ' + fn + '：先呼叫 DipLabStalls.configure()'); return false; }

  // ------------------------------------------------------------------ 站牌圖示（12×12 像素；dip-character PIX_PAL 的色）
  var ICON = {
    dig: ['............', '............', '..tttttttt..', '.tuuuuuuuut.', '.tkkkkkkkkt.', '.tkwwkkwwkt.', '.tttttttttt.', '.tuuuuuuuut.', '.tuuuuuuuut.', '.tttttttttt.', '............', '............'],
    trade: ['............', '..kkk..kkk..', '.kyyyk.kwwk.', '.kyyyk.kwwk.', '.kyyyk.kwwk.', '..kkk..kkk..', '............', '..k.....k...', '.kkkkkkkkk..', '..k.....k...', '............', '............'],
    gear: ['............', '.........kk.', '........kk..', '.......kk...', '......kk....', '.....kk.....', '....kk......', '...kk.......', '..kk........', '.kkk........', '.kkd........', '............'],
    snack: ['....d..d....', '.....d..d...', '....d..d....', '............', '.kkkkkkkkkk.', '.kyyyyyyyyk.', '.kyoyyoyyyk.', '..kyyyyyyk..', '...kkkkkk...', '....kkkk....', '............', '............'],
    gig: ['............', '.kkkkkkkkkk.', '.kmmmmmmmmk.', '.kmwwmmwwmk.', '..kmmmmmmk..', '..kmmmmmmk..', '.kmwwmmwwmk.', '.kmmmmmmmmk.', '.kkkkkkkkkk.', '............', '............', '............'],
    promo: ['.........k..', '........k...', '.kkkkkkkkkk.', '.kwwwwkdddk.', '.kwkkwkdkdk.', '.kwwwwkdddk.', '.kwkkwkdkdk.', '.kwwwwkdddk.', '.kkkkkkkkkk.', '..k......k..', '............', '............'],
    fortune: ['............', '....kkkk....', '...kccwck...', '..kccccwck..', '..kcccccck..', '..kcccccck..', '...kcccck...', '....kkkk....', '...kppppk...', '..kppppppk..', '..kkkkkkkk..', '............'],
    consign: ['............', '..kkkkkkkk..', '..kwwwwwwk..', '..kwkkkkwk..', '..kwwwwwwk..', '..kwkkkwwk..', '..kwwwwwwk..', '..kwkkkkwk..', '..kwwwwwwk..', '..kkkkkkkk..', '............', '............'],
    home: ['............', '.kkkkkkkkkk.', '.kdddddddkk.', '.kdkkkkkdkk.', '.kdkkwkkdkk.', '.kdkkkkkdkk.', '.kdddddddkk.', '.kkkkkkkkkk.', '.k........k.', '............', '............', '............'],
    dare: ['............', '.kkkkkkkkkk.', '.kkwwwwwwkk.', '.kwkwwwwkwk.', '.kwwkwwkwwk.', '.kwwwkkwwwk.', '.kwwwwwwwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '.....rr.....', '............', '............'],
    warehouse: ['............', '.kkkkkkkkkk.', '.kttttttttk.', '.kkkkkkkkkk.', '.kuuuuuuuuk.', '.kuuukkuuuk.', '.kuuukkuuuk.', '.kuuuuuuuuk.', '.kkkkkkkkkk.', '............', '............', '............'],
    market: ['............', '.rwrwrwrwrw.', '.rwrwrwrwrw.', '.kkkkkkkkkk.', '.k........k.', '.k.kk..kk.k.', '.k.kk..kk.k.', '.kkkkkkkkkk.', '.k........k.', '.k........k.', '............', '............'],
    studio: ['....kkkk....', '...kddddk...', '...kdwddk...', '...kddddk...', '...kddddk...', '....kkkk....', '..k..kk..k..', '...kkkkkk...', '.....kk.....', '...kkkkkk...', '............', '............']
  };
  ICON.consignGet = ICON.consign;
  // 第 I 波 I-3a 市集模式：算命攤（籤）、飲料攤（冬瓜茶）換新圖示（shop-props.js MK_ICON；島台小道具、來客條同一張）；C 波一行不變
  //   第 I 波 I-3b：唱片醫生（MK_ICON.doctor）、小物攤有轉蛋機（newStalls 開著）＝轉蛋機圖示（MK_ICON.gacha）
  function icon(kind, size) { if (kind === 'gear' && S && S.mk && NS()) kind = 'gacha'; if (kind === 'fortune' && AP()) kind = 'appr'; var MK = S && S.mk && W.DipPropsO && W.DipPropsO.MK_ICON, rows = (MK && MK[kind]) || ICON[kind]; var h = ''; try { h = rows ? H.pix(rows, size || 16, 'st-ic') : ''; } catch (_) {} return h || '<span class="st-ic tx" aria-hidden="true"></span>'; }

  // ------------------------------------------------------------------ 店裡對應（SPEC-C §4.5）：亮哪裡（熱點 id）、小人走到哪（spot 名或 [x,y]）、站主
  var SPOT = { trade: 'pay', gear: 'radio', snack: 'listen', gig: 'mid', promo: 'radio', fortune: 'leaving', consign: 'pay', consignGet: 'pay',
    home: 'pay', dare: 'atdoor', warehouse: 'pay', market: 'browse', studio: 'listen' };
  var HOT = { trade: ['counter'], gear: ['radio'], snack: ['booth'], gig: ['bin:picks'], promo: ['radio'], fortune: ['bin:blues'], consign: ['counter'],
    consignGet: ['counter'], home: ['counter', 'now'], dare: ['door'], warehouse: ['counter'], studio: ['booth'],
    market: ['bin:rock', 'bin:elec', 'bin:soul', 'bin:hiphop', 'bin:citypop', 'bin:classical', 'bin:world', 'bin:folk', 'bin:jazz', 'bin:tw'] };
  var DIG_PREVIEW = ['bin:jazz', 'bin:tw'];
  function binsOf() { var b = stg('bins'); return Array.isArray(b) ? b : []; }
  // 挖寶攤：攤名對到的箱（content digNames.lit 的 prop id）→ 熱點；前排爵士／台灣站 dig1／dig2，島台照那一箱的 stand
  function digPlace(cur) {
    var lit = (cur && cur.lit) || [], bs = binsOf(), hots = [], stand = null;
    lit.forEach(function (pid) { var b = bs.filter(function (x) { return x.propId === pid; })[0]; if (b) { hots.push(b.hotId); if (!stand) stand = pid === 'crate-jazz' ? 'dig1' : pid === 'crate-tw' ? 'dig2' : (b.stand ? b.stand.slice(0, 2) : null); } });
    if (!hots.length) hots = ['bin:new'];
    return { hots: hots, spot: stand || 'dig1' };
  }
  function placeOf(kind, cur) {
    if (kind === 'dig') return cur ? digPlace(cur) : { hots: DIG_PREVIEW, spot: 'dig1' };
    return { hots: HOT[kind] || [], spot: SPOT[kind] || 'browse' };
  }
  function lightUp(hots) { stg('highlight', hots && hots.length ? [{ ids: hots }] : []); }

  // ------------------------------------------------------------------ 價位（站牌第三行；SPEC-C §4.3-1：免費／$n 起／樂歷）
  function from9(kind) {                                            // v143：新牌桌的市集＝今晚這攤真的最便宜的那一樣（engine stallFrom；同一格不重算）
    if (!N9() || (kind !== 'trade' && kind !== 'market') || !E().stallFrom || !S) return null;
    var r = run(), M = S.from9 = S.from9 || {}, k = kind + '#' + r.bag.length + '#' + (r.road || []).length; if (!(k in M)) { M[k] = null; try { M[k] = E().stallFrom(r, C(), kind); } catch (e) { console.error(e); } }
    return M[k];
  }
  function priceTag(kind) {
    var st = ST(), pr = (C().economy && C().economy.price) || {}, f9 = from9(kind); if (f9 != null) return U('priceFrom', { n: mt(f9) });
    if (kind === 'trade' || (kind === 'market' && S && S.mk)) { var lo = Math.min.apply(null, ['common', 'rare', 'uncommon', 'epic', 'legendary'].map(function (k) { return pr[k] || 1e9; })); return U('priceFrom', { n: mt(lo < 1e9 ? lo : 800) }); }
    if (kind === 'gear') return U('priceFrom', { n: mt(st.gearPrice || 3000) });
    if (kind === 'gig') { var r = run(); return U('priceFrom', { n: mt(r && E().gigPrice ? E().gigPrice(r, C(), 1) : ((st.gig || {}).base || 3000)) }); }
    if (kind === 'promo' || kind === 'home') return U('priceLexp');
    if (kind === 'snack') { var rs = run(); if (rs && rs.hp >= rs.maxHp) return U('snackFullTag'); }   // 聲望滿了：選之前就看得出今天去宵夜沒用
    return U('priceFree');
  }
  function isBlue(kind) { return (ST().blue || []).indexOf(kind) >= 0; }

  // ------------------------------------------------------------------ 選組（底部兩列）
  function rowHTML(g, kinds, i) {
    var sel = S.sel === i, dim = S.sel != null && S.sel !== i;
    return '<button type="button" class="st-row' + (sel ? ' on' : '') + (dim ? ' dim' : '') + '" data-g="' + i + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
      '<span class="sd">' + esc(U(i ? 'right' : 'left')) + '</span>' +
      kinds.map(function (k) {
        return '<span class="st-tile' + (isBlue(k) ? ' blue' : '') + (k === 'dare' ? ' dare' : '') + '">' + icon(k, 16) + '<span class="nm">' + esc(NM(k)) + '</span><span class="pr">' + esc(priceTag(k)) + '</span></span>';
      }).join('') +
      '<span class="go" aria-hidden="' + (sel ? 'false' : 'true') + '">' + esc(U('pickThis')) + '</span></button>';
  }
  function leaveBtn() { return '<button type="button" class="st-leave" data-a="leave">' + esc(U('leave', { n: mt(ST().leaveCash || 1000) })) + '</button>'; }
  function postLine(p) {
    var post = (p.post || []).map(NM);
    return post.length ? '<span class="st-post">' + esc(U('then', { list: post.join('・') })) + '</span>' : '';
  }
  function renderPick() {
    var p = P(); if (!p || !S.slot) return;
    S.phase = 'pick';
    var h = '<div class="st-pick" role="group" aria-label="' + esc(U('stallTitle')) + '">' +
      '<div class="st-hd"><b>' + esc(U('stallTitle')) + '</b>' + postLine(p) + '</div>' +
      p.groups.map(function (g, i) { return rowHTML(p, g, i); }).join('') + leaveBtn() + '</div>';
    S.slot.innerHTML = h;
    fitPick();
  }
  // 選組那塊量出來多高，舞台就讓出多高（full 鏡頭：矮螢幕從牆頂往下裁，門、窗、收音機那排照樣看得到）
  //   cn＝鏡頭名（市集＝'market'：dip.json 還沒有這個鏡頭時舞台照 full）
  function fitPick(cn) {
    if (!S || !S.box) return;
    var need = Math.max(170, Math.ceil(H.naturalH(S.box) + 6));
    try { H.cam(cn || 'full', 'map', S.camMs != null ? S.camMs : 600, need); } catch (e) { console.error(e); }
    S.camMs = 300;
  }
  function preview(i) {
    var p = P(); if (!p || !p.groups[i]) return;
    S.sel = i;
    renderPick();
    var hots = [];
    p.groups[i].forEach(function (k) { placeOf(k, null).hots.forEach(function (h) { if (hots.indexOf(h) < 0) hots.push(h); }); });
    lightUp(hots);
  }
  function pickGroup(i) {
    var p = P(); if (!p || p.pick != null) return;
    var res = H.choose({ type: 'stallPick', group: i });
    if (!res || !res.ok) { console.warn('[stalls] stallPick', res && res.error); return; }
    sfx('select');
    S.sel = null;
    next(true);
  }

  // ------------------------------------------------------------------ 進行中那一行（走路、站與站之間）
  function renderProgress() {
    var p = P(); if (!p || !S.slot) return;
    var steps = p.q.map(function (k, i) { return '<span class="' + (i < p.k ? 'done' : i === p.k ? 'cur' : '') + '">' + esc(NM(k)) + '</span>'; }).join('<i aria-hidden="true">›</i>');
    S.slot.innerHTML = '<div class="st-pick st-prog"><div class="st-hd"><b>' + esc(U('stallTitle')) + '</b></div><p class="st-steps">' + steps + '</p>' +
      (p.cur && p.cur.kind === 'studio' ? '' : leaveBtn()) + '</div>';
  }

  // ------------------------------------------------------------------ 流程
  //   next(walk)：照 pending 決定下一步——逛完＝收尾；選組前（寄賣領完）＝回選組；有 cur＝走過去（walk）或直接站好（重新整理）、開面板
  function next(walk) {
    if (!S) return;
    var r = run(), p = P();
    closeStation();
    if (!p) return finish();
    if (!p.cur && p.k < p.q.length && E().stallResume) { try { E().stallResume(r, C()); H.persist(); } catch (e) { console.error(e); } p = P(); if (!p) return finish(); }
    if (!p.cur) {
      if (p.pick == null) { S.phase = 'pick'; restoreNpc(); lightUp([]); renderPick(); stallHint(); autoPick(); return; }
      return finish();
    }
    goStation(p.cur, walk);
  }
  function stallHint() {
    if (S.hinted) return;
    S.hinted = true;
    after(function () { try { H.say('o', U('stallHint'), 2600); } catch (e) { console.error(e); } }, 350);
  }
  function autoPick() {
    H.auto(function () {
      var ch = null; try { ch = H.policy(); } catch (_) {}
      if (ch && ch.type === 'stallPick') pickGroup(ch.group);
      else if (ch && ch.type) act(ch);
    }, 260);
  }
  function finish() {
    if (!S) return;
    var spot = S.spot;
    closeStation(); restoreNpc(); lightUp([]);
    if (S.mk) stg('labels', null);
    if (S.mk) crowd('market', false);                            // 第 I 波 I-3a：活店導演收起 market 模式（導演有這個入口才叫）
    if (spot) try { H.setSpot(spot); } catch (_) {}
    S.phase = null;
    var tok = S; S = null;
    try { H.done(tok); } catch (e) { console.error(e); }
  }
  // 走到站（SPEC-C §4.3-3）：小人沿既有走道走到那一站的角落；站主出現；到了開面板。走路途中點底部＝直接走到
  function goStation(cur, walk) {
    var kind = cur.kind, pl = placeOf(kind, cur), tok = S;
    S.kind = kind; S.spot = typeof pl.spot === 'string' ? pl.spot : null; S.phase = 'walk';
    renderProgress();
    lightUp(pl.hots);
    var arrive = function () {
      if (S !== tok || !S) return;
      var pc = P(); if (!pc || pc.cur !== cur) return;
      faceTo(pl.hots[0]);
      npcFor(cur);
      if (kind === 'studio') return studio(cur);
      openStation(cur);
    };
    var p = stg('pos', 'p'), sp = typeof pl.spot === 'string' ? stg('spot', pl.spot) : pl.spot;
    if (sp) crowd('yield', sp);                                 // 活店（SPEC-H §4.3）：停在那一站的客人先讓開
    if (!walk || A().rm || !p || p.hidden || p.outside || !sp || H.autoOn()) {
      if (sp) stg('put', 'p', pl.spot); stg('hide', 'p', false);
      return after(arrive, walk ? 120 : 0);
    }
    if (Math.round(p.x) === Math.round(sp[0]) && Math.round(p.y) === Math.round(sp[1])) return after(arrive, ms('between'));
    stg('pose', 'p', null);
    after(function () { stgP('walk', 'p', [pl.spot], 110).then(arrive); }, S.walked ? ms('between') : 0);
    S.walked = true;
  }
  function centerOf(hid) {
    var hs = stg('hotspots') || [];
    for (var i = 0; i < hs.length; i++) if (hs[i].id === hid) { var r = hs[i].rect; return [r[0] + r[2] / 2, r[1] + r[3] / 2]; }
    return null;
  }
  function faceTo(hid) { var c = hid && centerOf(hid); if (c) stg('faceTo', 'p', c); }
  // 站主（f；這時客人還在門外）：同業老闆站櫃檯前（spots.regular＝活店結帳點 c-pay）、算命阿姨站窗邊、遞帖的（這一輪帶頭那位）站門口；宵夜＝老闆端麵線過來
  //   活店（SPEC-H §3.1）：店裡的客人原地照翻（導演 still）；站主要站的那格、老闆要走的路先讓開（Crowd.clearSpot／clearRoute）
  function crowd(m) {
    var K = W.DipLabCrowd; if (!K || typeof K[m] !== 'function') return null;
    try { return K[m].apply(K, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.error(e); return null; }
  }
  var APPR_AV = { skin: 's', hair: 'bald', hairColor: 'd', glasses: 'monocle', glassesColor: 'y', facial: 'mustache', facialColor: 'd', top: 'sweater', topColor: 'mustard', bottom: 'pants', bottomColor: 'char', shoesColor: 'k' };   // v16 鑑定攤：看刻字的老先生
  var FORTUNE_AV = { head: 'long', hair: 'p', shirt: 'p', pants: 'k', skin: 'v' };
  function npcFor(cur) {
    var k = cur.kind;
    restoreNpc();
    if (k === 'trade') { crowd('clearSpot', 'regular'); stg('put', 'f', 'regular', 'e4'); show('f'); S.npc = true; }
    else if (k === 'fortune') { stg('put', 'f', 'stFortune', AP() ? APPR_AV : FORTUNE_AV); show('f'); stg('faceTo', 'f', 'p'); S.npc = true; }
    else if (k === 'dare' && cur.lead) { var sp = null; try { sp = H.enemySpr(cur.lead); } catch (_) {} stg('door', 'open', { quiet: true }); stg('put', 'f', 'door', sp || 'e0'); show('f'); stg('faceTo', 'f', 'p'); S.npc = true; }
    else if (k === 'snack') { crowd('clearRoute', stg('route', 'o', 'stSnack'), { who: 'o' }); crowd('clearSpot', 'stSnack'); stgP('walk', 'o', ['stSnack'], 90).then(function () { stg('faceTo', 'o', 'p'); }); S.ownerOut = true; }
  }
  function show(id) { stg('hide', id, false); stg('sil', id, false); }
  function restoreNpc() {
    if (!S) return;
    if (S.npc) { stg('hide', 'f', true); stg('door', 'close'); S.npc = false; }
    if (S.ownerOut) { crowd('clearRoute', stg('route', 'o', 'counter'), { who: 'o' }); stgP('walk', 'o', ['counter'], 90).then(function () { stg('pose', 'o', 'busy'); }); S.ownerOut = false; }
  }
  // 錄音室（C 波）：不出面板，浮一行「錄了一段 demo。樂歷 +15」（第 D 波：入帳了，不寫之後開放）0.8 秒後自己送 ok（SPEC-C §4.3-4、CRITIQUE 6.3）
  function studio(cur) {
    S.phase = 'studio';
    var n = ST().demoLexp || 15;
    try { H.toast(U('demo', { n: n }), 'gold'); } catch (e) { console.error(e); }
    sfx('pocket');
    after(function () {
      var pc = P(); if (!pc || pc.cur !== cur) return;
      act({ type: 'stallAct', act: 'ok' });
    }, ms('studio'));
  }

  // ------------------------------------------------------------------ 各站面板（SPEC-C §4.4）
  function closeStation() {
    if (S && S.sheet) { try { H.closeSheet(S.sheet); } catch (_) {} S.sheet = null; }
    if (S) S.confirm = false;
  }
  function headHTML(cur) {
    var r = run(), kind = cur.kind, sub = cur.kind === 'dig' && cur.name ? ((WC().digTitles || {})[cur.name] || '') : '';
    // 標題列右邊＝「今天不逛了」小字鈕（面板底那條只放一兩顆大鈕：375×548 面板只有 290 px 高）；錢放在站主那句的右邊
    return '<div class="hd st-shd"><h3>' + icon(kind, 18) + '<span>' + esc(NM(kind)) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h3>' +
      (S.confirm || bagOpen(cur) ? '' : leaveBtn()) + '</div>' +
      '<p class="st-line"><span>' + (LN(kind) ? '「' + esc(LN(kind)) + '」' : '') + '</span><span class="mn">' + esc(money(r.money)) + '</span></p>';
  }
  // 市集的福袋開了還沒挑：要挑一張才能走（不然 $2,500 白花）
  function bagOpen(cur) { var r = run(); return !!(cur && cur.kind === 'market' && cur.bag && r && cur.bag.some(function (id) { return card(id) && r.bag.indexOf(id) < 0; })); }
  function lexpLine(n) { return '<p class="note st-lx">' + esc(U('lexpLater', { n: n })) + '</p>'; }
  // 演唱會（第 D 波 SPEC-D §2.1、§2.8；CONTRACT §3.1-9）：買票當下就寫「這一趟還能算幾張」（照現在的基本樂歷算＝下限，越往後走越多）；0＝已到上限、買票只算聽歌
  function gigRoomLine() {
    var U2 = (C().career && C().career.ui) || {}, r = run();
    if (!r || !E().gigRoom || !U2.gigRoom) return null;
    var n = 0; try { n = E().gigRoom(r, C()); } catch (_) { return null; }
    var per = ((ST().gig || {}).lexp) || 20;
    return '<p class="note st-lx' + (n > 0 ? '' : ' full') + '">' + esc(n > 0 ? fill(U2.gigRoom, { per: per, n: n }) : U2.gigFull) + '</p>';
  }
  var GAIN_ATTR = { 'data-take': 1, 'data-buy': 1, 'data-bagtake': 1, 'data-dpick': 1 };
  function ownedLabel() { return (C().shopUi && C().shopUi.owned) || '背包裡有了'; }
  function cardBtn(id, attr, label, o) {
    var c = card(id); if (!c) return '';
    o = o || {};
    // 收／買進包包的鈕：包包裡已經有這張（舊存檔的貨、買過了）＝寫「包包裡有了」、按不下去（不讓鈕變成按了沒反應的死鈕）
    if (GAIN_ATTR[attr]) { var r = run(); if (r && Array.isArray(r.bag) && r.bag.indexOf(id) >= 0) { label = ownedLabel(); o = Object.assign({}, o, { disabled: true }); } }
    return H.tileHTML(c, { cls: 'st-c' + (o.cls ? ' ' + o.cls : ''), extra: (o.tag ? '<span class="st-tag">' + esc(o.tag) + '</span>' : '') +
      '<button type="button" class="lb-pickb key" ' + attr + '="' + esc(id) + '"' + (o.disabled ? ' disabled' : '') + '>' + esc(label) + '</button>' });
  }
  function gridHTML(inner, n) { return '<div class="lb-rgrid st-grid n' + Math.max(2, Math.min(4, n)) + '">' + inner + '</div>'; }
  // 面板底那條（黏在底）：一兩顆鈕（「今天不逛了」在標題列右邊）
  function footHTML(btns) {
    return '<div class="foot st-foot"><div class="st-btns' + (btns.length > 1 ? ' two' : '') + '">' + btns.join('') + '</div></div>';
  }
  function btn(attr, label, o) { o = o || {}; return '<button type="button" class="lb-btn' + (o.pri ? ' pri' : '') + (o.cls ? ' ' + o.cls : '') + '" ' + attr + (o.disabled ? ' disabled' : '') + '>' + esc(label) + '</button>'; }
  function canAfford(n) { var r = run(); return !!r && r.money >= n; }
  function buyLabel(id) { var pr = E().priceOf(C(), id); return fill((C().shopUi && C().shopUi.buy) || '買 ${n}', { n: mt(pr) }); }

  // 挖寶攤：三張蓋牌、背面露顏色（經／冷／硬各一）；點翻，1.5 秒沒點自己翻；有金邊那張先有金邊
  function digTile(cur, i) {
    var id = cur.cards[i], c = card(id); if (!c) return '';
    var gold = cur.gold === id, up = !!S.flipped[i];
    if (!up) return '<div class="lb-ct st-c st-down ax-' + E().topAttr(c) + (gold ? ' gold' : '') + '" data-k="' + i + '"><button type="button" class="st-back" data-flip="' + i + '" aria-label="' + esc(U('lootFlip')) + '"><i class="rec" aria-hidden="true"></i></button>' +
      '<div class="ar">&nbsp;</div><div class="al">&nbsp;</div><span class="stars">&nbsp;</span><button type="button" class="lb-pickb key" disabled>' + esc(U('take')) + '</button></div>';
    var r = run();
    return cardBtn(id, 'data-take', U('take'), { cls: (gold ? 'gold' : ''), disabled: r.bag.indexOf(id) >= 0 });
  }
  // v6 第 7 條 挖寶攤盲挑（店主 11-28「只能抽一張，選定後才揭曉」；cur.blind＝引擎發牌時 content waveC.stall.blind 開著）：
  //   三張蓋著、背面露顏色＋那色星數（金邊那張有金邊），點背面或「挑這張」＝收那張（不能反悔、不能再翻）；挑完只翻那張（got），其他留在箱底不翻（st-left，沒有鈕）
  function blindTile(cur, i, got) {
    var id = cur.cards[i], c = card(id); if (!c) return '';
    var gold = cur.gold === id, a = E().topAttr(c), lab = U('digBack', { attr: ZHA(a), n: c[a] | 0 }), cls = 'lb-ct st-c st-down ax-' + a + (gold ? ' gold' : '');
    if (got === i) return H.tileHTML(c, { cls: 'st-c st-got' + (gold ? ' gold' : '') + (A().rm ? '' : ' st-turn'), data: 'data-k="' + i + '"', extra: '<span class="st-tag">' + esc(U('digGot')) + '</span>' });
    if (got != null) return '<div class="' + cls + ' st-left" data-k="' + i + '"><span class="st-back" aria-hidden="true"><i class="rec"></i></span><div class="ar st-dcol">' + esc(lab) + '</div></div>';
    return '<div class="' + cls + '" data-k="' + i + '"><button type="button" class="st-back" data-dig="' + i + '" aria-label="' + esc(U('digPickAria', { attr: ZHA(a), n: c[a] | 0 })) + '"><i class="rec" aria-hidden="true"></i></button>' +
      '<div class="ar st-dcol">' + esc(lab) + '</div><div class="al">&nbsp;</div><button type="button" class="lb-pickb key" data-dig="' + i + '">' + esc(U('digPickBtn')) + '</button>' +
      (gold && N9() ? '<span class="st-tag gd">' + esc(Q('digGold')) + '</span>' : '') + '</div>';   // v12 S-09：金框那張寫「好貨」（以前只有金框，看不出是什麼意思）
  }
  function blindGrid(cur, got) { return gridHTML(cur.cards.map(function (_, i) { return blindTile(cur, i, got); }).join(''), cur.cards.length); }
  function blindNote(t) { return '<p class="note st-dtap">' + esc(t) + '</p>'; }
  function digBody(cur) {
    if (cur.blind) return S.digShow ? blindGrid(cur, S.digGot) + blindNote(U('digLeft', { n: cur.cards.length - 1 }))   // C 波二選一：挑完翻開那張、停一下就走（act）
      : blindGrid(cur, null) + blindNote(U('digPick')) + footHTML([btn('data-a="skip"', U('skip', { n: mt(ST().skipCash || 400) }))]);
    var j = cur.rolls + 1, cost = (ST().reroll || 500) * j;
    return gridHTML(cur.cards.map(function (_, i) { return digTile(cur, i); }).join(''), cur.cards.length) +
      footHTML([btn('data-a="reroll"', U('reroll', { n: mt(cost) }), { disabled: !canAfford(cost) }), btn('data-a="skip"', U('skip', { n: mt(ST().skipCash || 400) }))]);
  }
  function digArm(cur) {
    if (cur.blind) return;                                                     // v6 盲挑：不自己翻、重新整理回來也不翻
    if (A().rm || S.resumed) { S.flipped = cur.cards.map(function () { return true; }); return; }
    after(function () { autoFlip(cur); }, ms('autoflip'));
  }
  function autoFlip(cur) {
    var k = 0;
    cur.cards.forEach(function (_, i) { if (!S.flipped[i]) { k++; after(function () { flipOne(cur, i); }, (k - 1) * ms('flipGap')); } });
  }
  function flipOne(cur, i) {
    if (!S || S.flipped[i] || !S.sheet) return;
    var pc = P(); if (!pc || pc.cur !== cur) return;
    S.flipped[i] = true;
    sfx(cur.gold === cur.cards[i] ? 'ding' : 'flip');
    var t = qs('.st-c[data-k="' + i + '"]', S.sheet);
    if (t) { var d = D.createElement('div'); d.innerHTML = digTile(cur, i); var n = d.firstChild; if (n) { if (!A().rm) n.classList.add('st-turn'); t.parentNode.replaceChild(n, t); } }
    var tip = qs('.st-dtap', S.sheet); if (tip) tip.hidden = true;  // 市集挖寶「點一張翻開」：翻了一張就收掉
  }

  // 同業調貨、市集的唱片：三（六）張好貨＋價；「賣一張給他」＝櫃檯同一套（sellCore）
  function buyGrid(cur, ids) {
    var r = run();
    return gridHTML(ids.map(function (id) {
      var have = r.bag.indexOf(id) >= 0, pr = E().priceOf(C(), id);
      return cardBtn(id, 'data-buy', have ? ownedLabel() : buyLabel(id), { tag: cur.rare === id ? U('rareTag') : '', disabled: have || r.money < pr });
    }).join(''), ids.length > 4 ? 3 : ids.length);
  }
  function sellGrid() {
    var r = run(), ids = r.bag.slice();
    if (r.v9) ids = ids.filter(function (id) { return !E().isGift(r, C(), id) && !E().isSeed(r, C(), id); });   // v12 S-03：老闆送的、櫃裡帶來的不列在這裡（以前點一下就白白還掉）；?v9=0 照舊
    var tiles = ids.map(function (id) {
      var q = E().sellCore(r, C(), id);
      if (!q.ok && q.error !== 'bagMin') return '';
      var label = !q.ok ? U('sellFor', { n: mt(0) }) : q.reclaim ? ((C().shopUi && C().shopUi.reclaimGo) || '交還老闆') : U('sellFor', { n: mt(q.earn) });
      return cardBtn(id, 'data-sell', label, { tag: q.ok && q.found ? U('foundTag') : '', disabled: !q.ok });
    }).join('');
    var min = keepN();
    return '<p class="note">' + esc(minTx()) + '</p>' + gridHTML(tiles, 4) +
      footHTML([btn('data-a="sellBack"', (C().shopUi && C().shopUi.sellNo) || '算了')]);
  }
  function tradeBody(cur) {
    if (S.sub === 'sell') return sellGrid();
    return buyGrid(cur, cur.cards || []) + footHTML([btn('data-a="sell"', U('sellOne')), btn('data-a="done"', U('done'), { pri: true })]);
  }
  // 器材行：兩件配件 $3,000；配件滿 3 件先選一件半價賣掉（relicPanel）
  //   price＝買的（器材行、市集器材）：每件一列（圖示、名字、說明）＋一顆明寫價錢的「買 $3,000」鈕，錢不夠變灰（跟櫃檯配件櫃同一種做法）；
  //   滿 3 件時算上半價賣掉最貴那件的錢（按了先問賣哪件）。沒有 price（老闆的倉庫，免費）＝照舊整張是鈕
  function relicGrid(ids, attr, price) {
    if (!ids.length) return '';
    if (!price) return '<div class="lb-opts st-relics">' + H.relicButtonsHTML(ids, attr) + '</div>';
    // 第 I 波 I-2 修正棒：唱片袋側袋（slot）不佔配件格＝買它不用先賣（relicFull／isSlotRelic；上場制關著沒有側袋＝照舊）
    var r = run(), slot = function (x) { return !!(E().isSlotRelic && E().isSlotRelic(C(), x)); }, full = r.relics.filter(function (x) { return !slot(x); }).length >= ((E().CFG && E().CFG.relicMax) || 3), back = 0;
    if (full) r.relics.forEach(function (x) { var v = !slot(x) && E().sellValue ? E().sellValue(C(), x) : 0; if (v > back) back = v; });
    var lbl = fill((C().shopUi && C().shopUi.buy) || '買 ${n}', { n: mt(price) });
    // v7 c1 的一趟：撞主修＝一定先賣身上那件主修（engine relicNeed），錢夠不夠照賣它算（格子沒滿也可以先賣它；格子滿了也只能賣它，不是賣最貴的那件）
    var mjOf = function (id) { var n = E().v7On && E().v7On(r, 'c1') && E().relicNeed ? E().relicNeed(r, C(), id) : null; return n && n.major ? n.major : null; };
    return '<div class="st-rrows">' + ids.map(function (id) {
      var mj = mjOf(id);
      var can = r.money + (mj ? (E().sellValue ? E().sellValue(C(), mj) : 0) : full && !slot(id) ? back : 0) >= price;
      var x = null; try { x = H.relicOf(id); } catch (_) {} if (!x) return '';
      var ic = '', more = [], dot = ''; try { ic = H.relicIcon(id, 30); } catch (_) {}
      try { more = H.relicMore ? H.relicMore(id) || [] : []; dot = H.relicDot ? H.relicDot(id) || '' : ''; } catch (_) {}   // v6 第 4 段 gear2：削弱類小紅點、灰字（削弱對手／有代價、唱片架進度）
      return '<div class="st-rrow"><span class="pix">' + ic + dot + '</span><span class="tx"><b class="nm">' + esc(x.name) + '</b><span class="ds">' + esc(x.desc) + '</span>' +
        more.map(function (t) { return '<span class="g2t">' + esc(t) + '</span>'; }).join('') + '</span>' +
        '<button type="button" class="lb-btn pri" ' + attr + '="' + esc(id) + '"' + (can ? '' : ' disabled') + '>' + esc(lbl) + '</button></div>';
    }).join('') + '</div>';
  }
  function gearBody(cur) {
    return relicGrid(cur.relics || [], 'data-relic', ST().gearPrice || 3000) + footHTML([btn('data-a="done"', U('done'), { pri: true })]);
  }
  function warehouseBody(cur) {
    var inner = (cur.relics || []).length ? relicGrid(cur.relics, 'data-wrelic') : gridHTML((cur.cards || []).map(function (id) { return cardBtn(id, 'data-take', U('take')); }).join(''), (cur.cards || []).length);
    return inner + footHTML([btn('data-a="pass"', U('pass'))]);
  }
  function snackBody() {
    var r = run(), n = Math.max(0, Math.min(ST().snackHp || 3, r.maxHp - r.hp));
    return '<p class="note">' + esc(fill(((C().trial || {}).ui || {}).hp || '聲望 {n}/{max}', { n: r.hp, max: r.maxHp })) + '</p>' +
      footHTML([btn('data-a="ok"', n > 0 ? U('snackBtn', { n: n }) : U('snackFull'), { pri: true })]);
  }
  // 演唱會：「買 N 張」步進器、總價；第 D 波：「每張樂歷 +20・這一趟還能算 n 張」（gigRoomLine）；價錢梯整趟累計；多一顆「買到剩 $4,000」（0 張不畫）
  function gigBody(market) {
    var r = run(), G = ST().gig || {}, n = Math.max(1, S.gigN || 1), pr = E().gigPrice(r, C(), n), keep = E().gigKeepN(r, C());
    var h = '<div class="st-gig"><button type="button" class="lb-btn st-step" data-a="gigMinus" aria-label="−"' + (n <= 1 ? ' disabled' : '') + '>−</button>' +
      '<button type="button" class="lb-btn pri st-gigbuy" data-a="gigBuy"' + (r.money < pr ? ' disabled' : '') + '>' + esc(U('gigBuy', { k: n, n: mt(pr) })) + '</button>' +
      '<button type="button" class="lb-btn st-step" data-a="gigPlus" aria-label="+">+</button></div>' + (gigRoomLine() || lexpLine((G.lexp || 20) * n));
    if (keep > 0) h += '<div class="st-keep">' + btn('data-a="gigKeep"', U('gigKeepN', { n: mt(G.keep || 4000), k: keep })) + '</div>';
    return h + (market ? '' : footHTML([btn('data-a="gigNone"', U('gigNone'))]));
  }
  function promoBody(cur) {
    return gridHTML((cur.cards || []).map(function (id) { var c = card(id); return c ? H.tileHTML(c, { cls: 'st-c' }) : ''; }).join(''), (cur.cards || []).length) +
      '<p class="note">' + esc(U('promoNote')) + '</p>' + lexpLine(ST().promoLexp || 10) + footHTML([btn('data-a="ok"', U('promoOk'), { pri: true })]);
  }
  function fortuneBody(cur) {
    var b = cur.boss, ace = b && card(b.ace);
    var h = b ? '<div class="st-fortune">' + (ace ? '<div class="ace">' + H.coverHTML(ace) + '<span class="cap">' + esc(U('fortuneAce')) + '</span></div>' : '') +
      '<p class="ratio">' + esc(U('fortuneRatio', { c: b.ratio.c | 0, o: b.ratio.o | 0, h: b.ratio.h | 0 })) + '</p></div>' : '';
    return h + footHTML([btn('data-a="ok"', U('fortuneOk'), { pri: true })]);
  }
  // 寄賣：從包包挑一張（送的、種子不行；包包留 ≥5 張）；兩輪後的攤位開頭先領
  function consignBody() {
    var r = run(), min = keepN();
    var ids = r.bag.filter(function (id) { return !E().isGift(r, C(), id) && !E().isSeed(r, C(), id) && !wall16(id); });
    var full = r.bag.length - 1 < min;
    return '<p class="note">' + esc(U('consignPick')) + '</p>' + gridHTML(ids.map(function (id) { return cardBtn(id, 'data-consign', NM('consign'), { disabled: full }); }).join(''), 4) +
      footHTML([btn('data-a="pass"', U('consignNone'))]);
  }
  function consignGetBody(cur) {
    return '<p class="note">' + esc(U('consignBack')) + '</p>' + gridHTML((cur.cards || []).map(function (id) { return cardBtn(id, 'data-take', U('take'), { cls: 'gold' }); }).join(''), 3) +
      footHTML([btn('data-a="pass"', U('pass'))]);
  }
  function homeBody() {
    var r = run();
    return '<p class="note">' + esc(U('homePick')) + '</p>' + lexpLine(ST().homeLexp || 30) + gridHTML(r.bag.map(function (id) { return cardBtn(id, 'data-home', U('homePut')); }).join(''), 4) +
      footHTML([btn('data-a="ok"', U('homeNone'))]);
  }
  function dareBody() {
    var D0 = ST().dare || {}, X = CFG().chest || {};
    return '<p class="note st-dnote">' + esc(U('dareReward', { k: X.dareN || 4, n: mt(X.dareCash || 5000) })) + '</p>' +
      '<div class="lb-opts st-dare">' + btn('data-dare="tough"', U('dareTough', { n: (D0.tough || {}).atk || 1 }), { pri: true, cls: 'big' }) + btn('data-dare="tank"', U('dareTank', { n: (D0.tank || {}).hp || 4 }), { cls: 'big' }) + '</div>' +
      footHTML([btn('data-a="decline"', U('dareNo'))]);
  }
  // 黑膠市集：一頁四分頁（唱片／器材／門票／福袋）；可出清（賣一張給他）。doneLabel＝市集模式的黑膠特賣寫「回攤位」（沒給＝C 波「逛完了」）
  function marketBody(cur, doneLabel) {
    if (S.sub === 'sell') return sellGrid();
    var tabs = U('marketTabs'); tabs = (WC().ui || {}).marketTabs || ['唱片', '器材', '門票', '福袋'];
    var t = S.tab || 0, B = (ST().market || {}).bag || {};
    var h = '<div class="lb-filters st-tabs" role="tablist">' + tabs.map(function (x, i) { return '<button type="button" class="lb-btn' + (i === t ? ' on' : '') + '" role="tab" aria-selected="' + (i === t) + '" data-tab="' + i + '">' + esc(x) + '</button>'; }).join('') + '</div>';
    if (t === 0) h += buyGrid(cur, cur.cards || []);
    else if (t === 1) h += relicGrid(cur.relics || [], 'data-relic', ST().gearPrice || 3000) || '<p class="note">—</p>';
    else if (t === 2) h += gigBody(true);
    else if (cur.bag && cur.bag.length) h += '<p class="note st-bagnote">' + esc(U('bagPick')) + '</p>' + gridHTML(cur.bag.map(function (id) { return cardBtn(id, 'data-bagtake', U('take'), { cls: cur.bagApex === id ? 'gold' : '' }); }).join(''), cur.bag.length);
    else h += '<div class="st-bag"><p class="note">' + esc(U('bagNote', { k: B.n || 3, m: B.max || 1 })) + '</p>' +
      btn('data-a="bag"', (cur.bags | 0) >= (B.max || 1) ? U('bagSold') : U('bagBuy', { n: mt(B.price || 2500) }), { pri: true, disabled: (cur.bags | 0) >= (B.max || 1) || !canAfford(B.price || 2500) }) + '</div>';
    var open = bagOpen(cur);
    return h + footHTML([btn('data-a="sell"', U('sellOne'), { disabled: open }), btn('data-a="done"', open ? U('bagFirst') : (doneLabel || U('done')), { pri: true, disabled: open })]);
  }
  function bodyHTML(cur) {
    switch (cur.kind) {
      case 'dig': return digBody(cur);
      case 'trade': return tradeBody(cur);
      case 'gear': return gearBody(cur);
      case 'warehouse': return warehouseBody(cur);
      case 'snack': return snackBody(cur);
      case 'gig': return gigBody(false);
      case 'promo': return promoBody(cur);
      case 'fortune': return fortuneBody(cur);
      case 'consign': return consignBody(cur);
      case 'consignGet': return consignGetBody(cur);
      case 'home': return homeBody(cur);
      case 'dare': return dareBody(cur);
      case 'market': return marketBody(cur);
    }
    return footHTML([btn('data-a="ok"', U('done'), { pri: true })]);
  }
  function confirmHTML() {
    return '<div class="st-ask" role="alertdialog" aria-label="' + esc(U('leaveYes')) + '"><p>' + esc(U('leaveAsk', { n: mt(ST().leaveCash || 1000) })) + '</p>' +
      '<div class="foot two">' + btn('data-a="leaveNo"', U('leaveNo')) + btn('data-a="leaveYes"', U('leaveYes'), { pri: true }) + '</div></div>';
  }
  function openStation(cur) {
    S.phase = 'station'; S.cur = cur;
    if (S.curKey !== cur.key) { S.curKey = cur.key; S.flipped = (cur.cards || []).map(function () { return false; }); S.sub = null; S.tab = 0; S.gigN = 1; if (cur.kind === 'dig') digArm(cur); }
    renderStation(true);
    S.resumed = false;                                   // 重新整理回來那一站：挖寶攤直接翻開（只這一次）
    try { if (cur.kind === 'promo' && cur.cards && cur.cards[0]) H.play(card(cur.cards[0])); } catch (e) { console.error(e); }
    H.auto(function () { var ch = null; try { ch = H.policy(); } catch (_) {} if (ch && ch.type) act(ch); }, 260);
  }
  function renderStation(first) {
    var cur = S && S.cur; if (!cur) return;
    var html = headHTML(cur) + (S.confirm ? confirmHTML() : bodyHTML(cur));
    if (S.sheet && S.sheet.isConnected && !first) { S.sheet.innerHTML = html; }
    else {
      S.sheet = H.sheet(html, 'stall st-k-' + cur.kind);
      S.sheet.addEventListener('click', onSheetClick);
    }
    if (cur.kind === 'dig' && (A().rm || S.resumed)) S.flipped = cur.cards.map(function () { return true; });
    fitStation(first);
  }
  // 面板量出來要多高，鏡頭就對焦那個角落、讓出放得下的高（econ 抽屜同一招：stage.focus）
  function fitStation(first) {
    if (!S || !S.sheet) return;
    var vh = H.vh(), nat = Math.ceil(H.naturalH(S.sheet) + 4), need = Math.min(Math.round(vh * 0.72), Math.max(200, nat));
    if (!first && S.need != null && Math.abs(need - S.need) < 2) return;
    S.need = need;
    var hot = (placeOf(S.cur.kind, S.cur).hots || [])[0];
    if (hot && S.cur.kind !== 'market') stg('focus', hot, { panelMin: need, ms: first ? 300 : 150 });
    else try { H.cam('full', 'map', 300, need); } catch (e) { console.error(e); }
  }

  // ------------------------------------------------------------------ 點擊
  function onSheetClick(e) {
    if (S && S.mk) return mkSheetClick(e);                     // 第 I 波 I-3a 市集（下面 C 波逐字）
    if (!S || !S.cur) return;
    var t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) return;
    var cur = S.cur, a = t.getAttribute('data-a');
    if (t.hasAttribute('data-flip')) { flipOne(cur, +t.getAttribute('data-flip')); return; }
    if (a === 'leave') { askLeave(); return; }
    if (a === 'leaveNo') { sfx('tick'); S.confirm = false; renderStation(); return; }
    if (a === 'leaveYes') { doLeave(); return; }
    if (a === 'sell') { sfx('tick'); S.sub = 'sell'; renderStation(); return; }
    if (a === 'sellBack') { sfx('tick'); S.sub = null; renderStation(); return; }
    if (t.hasAttribute('data-tab')) { sfx('tick'); S.tab = +t.getAttribute('data-tab'); renderStation(); return; }
    if (a === 'gigMinus') { S.gigN = Math.max(1, (S.gigN || 1) - 1); sfx('tick'); renderStation(); return; }
    if (a === 'gigPlus') { S.gigN = (S.gigN || 1) + 1; sfx('tick'); renderStation(); return; }
    var X = function (o) { return Object.assign({ type: 'stallAct' }, o); };
    if (t.hasAttribute('data-dig')) return act(X({ act: 'take', cardId: (cur.cards || [])[+t.getAttribute('data-dig')] }));   // v6 盲挑：點背面＝收那張
    if (t.hasAttribute('data-take')) return act(X({ act: 'take', cardId: t.getAttribute('data-take') }));
    if (t.hasAttribute('data-buy')) return act(X({ act: 'buy', cardId: t.getAttribute('data-buy') }));
    if (t.hasAttribute('data-sell')) return act(X({ act: 'sell', cardId: t.getAttribute('data-sell') }));
    if (t.hasAttribute('data-bagtake')) return act(X({ act: 'bagTake', cardId: t.getAttribute('data-bagtake') }));
    if (t.hasAttribute('data-consign')) return act(X({ act: 'consign', cardId: t.getAttribute('data-consign') }));
    if (t.hasAttribute('data-home')) return act(X({ act: 'ok', cardId: t.getAttribute('data-home') }));
    if (t.hasAttribute('data-dare')) return act(X({ act: 'accept', mode: t.getAttribute('data-dare') }));
    if (t.hasAttribute('data-wrelic')) return freeRelic(t.getAttribute('data-wrelic'), act);
    if (t.hasAttribute('data-relic')) return buyRelic(t.getAttribute('data-relic'));
    if (a === 'gigBuy') return act(X({ act: 'tickets', n: Math.max(1, S.gigN || 1) }));
    if (a === 'gigKeep') return act(X({ act: 'tickets', n: E().gigKeepN(run(), C()) }));
    if (a === 'gigNone') return act(X({ act: 'tickets', n: 0 }));
    if (a === 'reroll') return act(X({ act: 'reroll' }));
    if (a === 'bag') return act(X({ act: 'bag' }));
    if (a === 'skip') return act(X({ act: 'skip' }));
    if (a === 'pass') return act(X({ act: cur.kind === 'consign' || cur.kind === 'consignGet' || cur.kind === 'warehouse' ? 'skip' : 'ok' }));
    if (a === 'decline') return act(X({ act: 'decline' }));
    if (a === 'done') return act(X({ act: 'done' }));
    if (a === 'ok') return act(X({ act: 'ok' }));
  }
  // 器材（器材行、市集）：滿 3 件先選一件半價賣掉（ui relicPanel，「算了」＝不買）
  function buyRelic(id) {
    var r = run(), max = (E().CFG && E().CFG.relicMax) || 3;
    var go = S && S.mk ? mkAct : act;                          // 第 I 波 I-3a：市集模式走 mkAct
    var need = E().v7On && E().v7On(r, 'c1') && E().relicNeed ? E().relicNeed(r, C(), id) : null;
    if (need && need.major) return buyRelicMajor(id, need, go);
    if (!(E().relicFull ? E().relicFull(r, C(), id) : r.relics.length >= max)) return go({ type: 'stallAct', act: 'buyRelic', relicId: id });   // 側袋不佔格（修正棒 11-22）
    var cur = S.cur;
    S.busy = true;
    H.relicPanel(r.relics.filter(function (x) { return !(E().isSlotRelic && E().isSlotRelic(C(), x)); }), { prompt: U('relicFull'), cancel: (C().shopUi && C().shopUi.sellNo) || '算了', swap: { id: id, price: ST().gearPrice || 3000, sell: true } }).then(function (drop) {
      if (!S) return; S.busy = false; S.sheet = null;
      var pc = P(); if (!pc || pc.cur !== cur) return;
      if (drop) go({ type: 'stallAct', act: 'buyRelic', relicId: id, dropRelicId: drop });
      else if (S.mk) mkRenderStation(true); else renderStation(true);
    });
  }
  // 老闆的倉庫（免費的配件；engine stallRelic paid=false：滿了／撞主修要指定換掉哪件，直接換、不算錢）。
  //   舊的一趟照舊直接送（滿了引擎不收，原本就這樣）；v7 c1 的一趟改問 E.relicNeed：滿了或撞主修＝先出「放一件回去」那張單子（字用老闆那句，這裡不是賣）
  function freeRelic(id, go) {
    var r = run(), need = E().v7On && E().v7On(r, 'c1') && E().relicNeed ? E().relicNeed(r, C(), id) : null;
    if (!need || !(need.full || need.major) || !(need.drop || []).length) return go({ type: 'stallAct', act: 'relic', relicId: id });
    var cur = S.cur, V = (C().v7 && C().v7.ui) || {}, fullTx = ((C().lines || {}).owner || {}).relicFull || U('relicFull');
    S.busy = true;
    H.relicPanel(need.drop, { prompt: need.major && !need.full ? V.relicMajorNote || '' : fullTx, note: need.major && need.full ? V.relicMajorNote || '' : '', major: need.major || null, cancel: (C().shopUi && C().shopUi.sellNo) || '算了', swap: { id: id } }).then(function (drop) {
      if (!S) return; S.busy = false; S.sheet = null;
      var pc = P(); if (!pc || pc.cur !== cur) return;
      if (drop) go({ type: 'stallAct', act: 'relic', relicId: id, dropRelicId: drop });
      else if (S.mk) mkRenderStation(true); else renderStation(true);
    });
  }
  // v7 C1（c1 的一趟：加星的配件＝主修，一次只能帶一件；engine relicNeed）：撞主修＝同一張「先賣一件」的單子，只列換得掉的那一件、標「換主修」；
  //   「加星的配件一次只能帶一件。」在單子上剛好一次（格子也滿了＝標題照舊、小字換成它；沒滿＝標題就是它）
  function buyRelicMajor(id, need, go) {
    var cur = S.cur, V = (C().v7 && C().v7.ui) || {};
    S.busy = true;
    H.relicPanel(need.drop, { prompt: need.full ? U('relicFull') : V.relicMajorNote || '', note: need.full ? V.relicMajorNote || '' : '', major: need.major, cancel: (C().shopUi && C().shopUi.sellNo) || '算了', swap: { id: id, price: ST().gearPrice || 3000, sell: true } }).then(function (drop) {
      if (!S) return; S.busy = false; S.sheet = null;
      var pc = P(); if (!pc || pc.cur !== cur) return;
      if (drop) go({ type: 'stallAct', act: 'buyRelic', relicId: id, dropRelicId: drop });
      else if (S.mk) mkRenderStation(true); else renderStation(true);
    });
  }
  // 做一個動作：成功＝錢跳數字；做完這一站（cur 換了）＝收面板、0.6 秒後走到下一站；沒做完（重翻、買、賣、福袋）＝面板重畫
  function act(ch) {
    if (!S || S.busy) return;
    var r = run(), p = P(); if (!p) return;
    var cur0 = p.cur, k0 = p.k, m0 = r.money;
    var res = H.choose(ch);
    if (!res || !res.ok) {
      var er = res && res.error;
      if (er === 'money') H.toast(((C().shopUi || {}).noMoney) || '錢不夠。');
      else if (er === 'bagMin') H.toast(minTx());
      else if (er === 'bagOpen') H.toast(U('bagFirst'));
      else console.warn('[stalls] choose', er, ch);
      return;
    }
    sfx(ch.act === 'take' || ch.act === 'bagTake' ? 'pocket' : 'select');
    if (r.money !== m0) { try { H.cashRise(m0, r.money); } catch (e) { console.error(e); } }
    (res.effects || []).forEach(function (f) {
      if (f.hp > 0) H.toast(fill(((C().trial || {}).ui || {}).heal || '聲望 +{n}', { n: f.hp }), 'gold');
      else if (f.hp === 0 && cur0 && cur0.kind === 'snack') H.toast(U('snackFullToast'));
      if (f.gainRelic) H.toast(fill('拿到「{n}」', { n: H.relicName(f.gainRelic) }));
      if (f.nowPlaying) { try { if (H.bgmFront) H.bgmFront(f.nowPlaying); else H.play(card(f.nowPlaying)); } catch (e) { console.error(e); } }   // 第 I 波：插到背景音樂佇列最前面、馬上放
      if (f.dare) H.toast(f.dare === 'tough' ? U('dareToughOn', { n: ((ST().dare || {}).tough || {}).atk || 1 }) : U('dareTankOn', { n: ((ST().dare || {}).tank || {}).hp || 4 }), 'gold');
    });
    if (ch.act === 'sell') S.sub = null;
    try { H.refresh(); } catch (_) {}
    var p2 = P();
    if (cur0 && cur0.kind === 'dig' && cur0.blind && ch.act === 'take' && S.sheet && S.sheet.isConnected) {   // v6 盲挑：先翻開挑的那張（其他留在箱底），停一下才走
      S.digShow = true; S.digGot = cur0.cards.indexOf(ch.cardId); S.busy = true;
      if (cur0.gold === ch.cardId) sfx('ding');
      S.sheet.innerHTML = headHTML(cur0) + digBody(cur0);
      var lb = qs('[data-a=leave]', S.sheet); if (lb) lb.parentNode.removeChild(lb);
      after(function () { S.busy = false; S.digShow = false; S.digGot = null; S.cur = null; closeStation(); lightUp([]); restoreNpc(); next(true); }, ms('digShow'));
      return;
    }
    if (!p2 || p2.k !== k0 || p2.cur !== cur0) { S.cur = null; closeStation(); lightUp([]); restoreNpc(); return next(true); }
    if (ch.act === 'reroll') { S.flipped = cur0.cards.map(function () { return false; }); S.curKey = cur0.key; digArm(cur0); }
    renderStation();
  }

  // ------------------------------------------------------------------ 今天不逛了（SPEC-C §4.3-5；CRITIQUE 1.7）：先確認；確定＝stallLeave（錄音室照走、寄賣領取照領）
  function askLeave() {
    sfx('tick');
    // 第 I 波 I-2 修正棒（11-22）：上場制開著的一趟，確認框只在這一趟第一次收攤出（SPEC-I §6.2-5／CRITIQUE 6-4 提前到這裡）——
    //   收攤之後還要按一下「就這五張」，每輪都確認＝一般輪必點 3 下（L3／P3 ≤2）。上場制關著＝逐字照舊（每次都確認）
    //   v9 整包輪流的一趟（deckOn）：沒有那一下了，確認框照樣只出第一次（跟換規則前一樣，不多按一下）
    var r = run();
    if (r && ((E().lineupOn && E().lineupOn(r)) || (E().deckOn && E().deckOn(r))) && ((((r.stats || {}).c) || {}).leave | 0) > 0) { doLeave(); return; }
    if (S.phase === 'station' && S.sheet) { S.confirm = true; renderStation(); return; }
    if (!S.slot) return;
    S.phase = 'leave';
    S.slot.innerHTML = '<div class="st-pick">' + confirmHTML() + '</div>';
    fitPick();
  }
  function doLeave() {
    var r = run(), m0 = r ? r.money : 0;
    var res = H.choose({ type: 'stallLeave' });
    if (!res || !res.ok) { console.warn('[stalls] stallLeave', res && res.error); return; }
    try { H.log('leave'); } catch (_) {}
    sfx('select');
    if (r && r.money !== m0) { try { H.cashRise(m0, r.money); } catch (e) { console.error(e); } }
    try { H.refresh(); } catch (_) {}
    S.confirm = false; S.sel = null;
    var p = P();
    if (p && p.cur && S.cur && p.cur === S.cur) { renderStation(); return; }   // 寄賣領取那站正開著：照原貨留著
    S.cur = null; closeStation(); lightUp([]); restoreNpc();
    next(true);
  }

  // ------------------------------------------------------------------ 底部（選組那塊）的點擊
  function onSlotClick(e) {
    if (!S) return;
    if (S.mk) return mkSlotClick(e);                           // 第 I 波 I-3a 市集
    var t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) return;
    if (S.phase === 'walk') { stg('finish', 'p'); return; }       // 走路途中點一下＝直接走到
    var a = t.getAttribute('data-a');
    if (a === 'leave') { askLeave(); return; }
    if (a === 'leaveNo') { sfx('tick'); S.phase = 'pick'; renderPick(); if (S.sel != null) preview(S.sel); return; }
    if (a === 'leaveYes') { doLeave(); return; }
    if (t.hasAttribute('data-g') && S.phase === 'pick') {
      var g = +t.getAttribute('data-g');
      if (S.sel === g) pickGroup(g);
      else { sfx('tick'); preview(g); }
    }
  }

  // ------------------------------------------------------------------ 入口
  function night(o) {
    if (!ok('night')) return;
    var p = P(); if (!p) { H.done(); return; }
    if (p.mode === 'market') return mkNight(o, p);              // 第 I 波 I-3a 市集（看 pending，不看 content：舊存檔的 pick pending 照 C 波跑完那一輪）
    S = { r: o.r, slot: o.slot, box: o.box, sel: null, phase: null, sheet: null, cur: null, curKey: null, flipped: [], camMs: 600, resumed: !!p.cur, walked: false };
    // wcLog 的 sessions（攤位開出來那一下）、resumeInStall（標題「繼續試煉」回到攤位）在 ui.js 記；這裡重畫幾次都不算
    if (S.slot) S.slot.addEventListener('click', onSlotClick);
    // 重新整理回來、有 cur：人直接站在那一站（不重走）；選組前：站在平常的位置
    if (p.cur) { var pl = placeOf(p.cur.kind, p.cur); if (pl.spot) { stg('put', 'p', pl.spot); stg('hide', 'p', false); } }
    next(!p.cur);
  }
  // 攤位中點了店裡的東西（ui 只轉來箱子／收音機、櫃檯、對戰台）：C 波一律 false（ui 出「先逛完今天的攤位。」）。
  //   市集（第 I 波 I-3a）：點島台上對到攤位格的那一箱＝進那一攤（跟點格子一樣；攤開著＝不理）；其他照 false
  function busy(action) {
    if (!S || !S.mk) return false;
    var m = /^(?:crate|bin):(.+)$/.exec(action || ''), p = P();
    if (!m || !p || !Array.isArray(p.tiles)) return false;
    var i = ISLE.indexOf('bin:' + m[1]); if (i < 0 || i >= p.tiles.length) return false;
    if (S.phase === 'grid') station(p.tiles[i]);
    return true;
  }
  // 進市集的某一攤（＝點攤位格；給舞台熱點、測試用）：去過了＝「去過了」、時段用完＝「今晚的時段用完了。」
  function station(kind) {
    var p = P(); if (!S || !S.mk || S.phase !== 'grid' || !p || p.tiles.indexOf(kind) < 0) return false;
    if (p.went[kind]) { sfx('tick'); T(U('mkWent')); return false; }
    enterTile(kind);
    return true;
  }
  function state() {
    if (!S) return null;
    var o = { phase: S.phase, sel: S.sel, kind: S.cur ? S.cur.kind : (S.kind || null), flipped: (S.flipped || []).slice(), sub: S.sub || null, confirm: !!S.confirm };
    if (S.digShow || (S.hold && S.hold.kind === 'dig')) o.digGot = S.digGot;   // v6 盲挑：挑完翻開的是第幾張（C 波停一下／市集停住等點）
    if (S.mk) { o.mode = 'market'; o.hold = !!S.hold; if (S.hold) o.kind = S.hold.kind; o.pour = S.pour || null;
      // 第 I 波 I-3b：清潔墊上那張（doc）、轉蛋機（gacha）、算命心情題（ask：還沒進攤的那一題；moodQ：現在問的題目 id；mood：結果）
      var dc = S.hold && S.hold.kind === 'doctor' ? S.hold : S.cur && S.cur.kind === 'doctor' ? S.cur : null;
      if (dc) o.doc = { id: S.hold ? (S.docLast || docSel(dc)) : docSel(dc), ax: S.docAx || null, msg: S.docMsg || null, fx: S.docFx || null, ask: S.docAsk || null };   // ask：v8.1 R1 整新先問的那張
      var gc = S.hold && S.hold.kind === 'gear' ? S.hold : S.cur && S.cur.kind === 'gear' ? S.cur : null;
      if (gc && gc.gacha) { var gu = S.gacha && S.gacha.key === gc.key ? S.gacha : null; o.gacha = { phase: gu ? gu.phase : 'idle', cell: gu && gu.eff ? gu.eff.cell : null, n: gc.gacha.n | 0, fx: S.gFx || null }; }
      if (S.ask) { o.ask = true; o.kind = 'fortune'; }
      if (S.moodQ) o.moodQ = S.moodQ.id;
      if (S.moodR && S.moodR.res) o.mood = { mood: S.moodR.res.mood, id: S.moodR.res.id, want: S.moodR.want };
      o.moodSt = MOOD.off ? 'off' : MOOD.st; }
    return o;
  }

  // ================================================================== 第 I 波 I-3a 市集（pending.mode 'market'；SPEC-I §6.2–§6.4；引擎契約 wave-i/build3/CONTRACT.md）
  //   店主 11-20：「中間的市集什麼的 不要分兩邊跑 然後不要只有選項 要有現場可以互動的」
  //   底部攤位格（來客畫面「第 n 輪」底下那塊）：頂列＝月亮（時段）＋錢＋樂歷細條（ui 畫的 .cx-live 搬進來，月亮那列右邊、不另起一行）；
  //     攤位格一列 3 格（≥100×64：圖示、攤名、價錢起點；藍框＝樂歷攤；免費攤右上角「免費」；去過的灰、打勾）；收攤鈕＝格子最後一格（那一列剩幾格就佔幾格，整列滿就另起一列 ≥44 px）
  //   點一攤＝choose stallEnter（不扣時段）→ 攤位面板（lb-sheet，≤ 可視高 55%：只放鈕與數字；標題右邊月亮）；那攤第一個動作扣 1 個時段（月亮暗一顆）；
  //     做完自動回攤位格；「回攤位」＝act back（還沒做動作＝不扣、還能再進）。算命翻滿 3 張引擎自動關 → 畫面停住（hold）等點「記下了」
  //   收攤：這一趟第一次而且剩 ≥2 個時段才問一次（run.stats.c.leave；C 波攤位每次都問），其他直接收；收完 → host.done()（上場制那幾輪 ui 開上場面板）
  //   島台：每一格對到島台一個箱（ISLE；照 tiles 的順序）。攤位格時亮還沒去的那幾格、開一攤只亮那一格。小人只走一次到 browse，之後不走
  //   活店：導演有 market(on) 入口就叫（下一棒做；沒有＝不叫）
  var ISLE = ['bin:rock', 'bin:elec', 'bin:soul', 'bin:hiphop', 'bin:citypop', 'bin:classical', 'bin:world', 'bin:folk', 'bin:jazz', 'bin:tw'];
  ICON.tea = ['............', '............', '..k.k.k.....', '...k.k.k....', '............', '.kkkkkkkkk..', '.kyyyyyyykkk', '.kyyyyyyyk.k', '.kyyyyyyykkk', '..kyyyyyk...', '...kkkkk....', '............'];
  function FAIR() { return (E().fairCfg ? E().fairCfg(C()) : ST().fair) || {}; }
  function isleOf(kind) { var p = P(), i = p && p.tiles ? p.tiles.indexOf(kind) : -1; return i >= 0 ? ISLE[i % ISLE.length] : null; }
  function isleLit() {                                             // 還能去的攤才亮（去過的、時段用完的扣時段攤不亮；修正棒：原本只看去過沒，跟攤位格的灰不一致）
    var p = P(); if (!p || !p.tiles) return [];
    var free = p.free || [];
    return p.tiles.map(function (k, i) { return p.went[k] || (free.indexOf(k) < 0 && !(p.left > 0)) ? null : ISLE[i % ISLE.length]; }).filter(Boolean);
  }
  // 市集裡的吐司靠右上（跟錢那顆一樣，不蓋島台；style.css .lb-toast.mk）
  function T(text, cls) { try { H.toast(text, (cls ? cls + ' ' : '') + 'mk'); } catch (e) { console.error(e); } }
  // 月亮（時段）：亮的＝還剩、暗的＝用掉；drop＝剛用掉那顆（暗下去的動畫一次）
  var MOON = ['...kkkkk....', '.kkyyyyyk...', '.kyyyyyk....', 'kyyyyyk.....', 'kyyyyk......', 'kyyyyk......', 'kyyyyk......', 'kyyyyk......', 'kyyyyyk.....', '.kyyyyyk....', '.kkyyyyyk...', '...kkkkk....'];
  var MOON_OFF = MOON.map(function (r) { return r.replace(/k/g, 'd').replace(/y/g, 'e'); });
  function moonsHTML(p) {
    var n = Math.max(0, p.slots | 0), left = Math.max(0, p.left | 0), h = '';
    for (var i = 0; i < n; i++) {
      var px = ''; try { px = H.pix(i < left ? MOON : MOON_OFF, 16, 'st-mpx') || ''; } catch (_) {}
      h += '<i class="st-moon' + (i < left ? '' : ' off') + (S.drop === i ? ' drop' : '') + (px ? ' px' : '') + '" aria-hidden="true">' + px + '</i>';
    }
    return '<span class="st-moons" role="img" aria-label="' + esc(U('mkSlots', { n: left, m: n })) + '">' + h + '</span>';
  }
  // 攤位格第二行（市集）：算命＝打開就翻一張；扣時段但不花錢的＝「不花錢」（「免費」只留給不用時段的攤）；飲料攤聲望滿了＝聲望已滿
  function mkPrice(k) {
    if (k === 'fortune') return U('mkFortuneTile');
    // 第 I 波 I-3b（newStalls）：唱片醫生＝洗的價錢起；小物攤＝轉蛋第一顆起；飲料攤有熱美式／高粱（第 2 個市集起）、聲望滿了＝熱美式的價錢起
    if (k === 'doctor') return U('priceFrom', { n: mt(docFrom() || ((FAIR().doctor || {}).wash) || 800) });
    if (k === 'gear' && NS()) { var gp = ((FAIR().gacha || {}).price || [])[0]; return U('priceFrom', { n: mt(Math.min(gp > 0 ? gp : 1e9, ST().gearPrice || 3000)) }); }
    // v6 第 2 段（C.repWear）冬瓜茶 wash：聲望滿了但有唱片聽膩（喝了會洗到）＝冬瓜茶照樣有用 → 照寫「不花錢」，不寫「聲望已滿」
    if (k === 'snack') { var r = run(), pp = P(), cf = NS() && pp && !pp.first ? ((FAIR().drinks || {}).coffee || {}).price : 0; return r && r.hp >= r.maxHp && !teaWashId(r) ? (cf > 0 ? U('priceFrom', { n: mt(cf) }) : U('mkHpFull')) : U('mkNoCost'); }
    var t = priceTag(k); return t === U('priceFree') ? U('mkNoCost') : t;
  }
  function mkTileHTML(t) {
    if (N9()) return mkTile9(t);                                     // v12 S-08：新牌桌那一趟＝名字下面寫會得到什麼、再一行價錢
    var k = t.kind, off = !t.went && !t.can;
    var pr = t.went ? U('mkWent') : t.free ? U('mkFreeNote') : mkPrice(k);
    // 扣時段的攤：右上角一顆小月亮（＝用 1 個時段；時段用完＝灰）；不用時段的攤：右上角「免費」
    var mo = ''; if (!t.free && !t.went) { try { mo = H.pix(off ? MOON_OFF : MOON, 11, 'st-mpx') || ''; } catch (_) {} mo = '<span class="mo' + (off ? ' off' : '') + '" role="img" aria-label="' + esc(U('mkSlotCost')) + '">' + mo + '</span>'; }
    return '<button type="button" class="st-mt' + (t.blue ? ' blue' : '') + (k === 'dare' ? ' dare' : '') + (t.free ? ' free' : '') + (t.went ? ' went' : '') + (off ? ' off' : '') + '" data-k="' + esc(k) + '"' +
      (t.went ? ' disabled' : '') + (off ? ' aria-disabled="true"' : '') + '>' + icon(k, 16) + '<span class="nm">' + esc(NM(k)) + '</span><span class="pr">' + esc(pr) + '</span>' +
      (t.free && !t.went ? '<span class="fr">' + esc(U('priceFree')) + '</span>' : '') + mo + (t.went ? '<span class="ck" aria-hidden="true">✓</span>' : '') + '</button>';
  }
  function renderMarket() {
    var p = P(), v = p && E().marketView ? E().marketView(run(), C()) : null;
    if (!p || !v || !S.slot) return;
    S.phase = 'grid'; S.cur = null; S.hold = null;
    if (S.live && S.live.parentNode) S.live.parentNode.removeChild(S.live);
    if (N9()) {                                                      // v12：樂歷那行每次回攤位都重算（錄音室、門票剛加的看得到、跨級的金色閃也在這裡出）；頭上小籤寫攤位名
      if (H.liveNode && S.shown9) { var ln = H.liveNode(); if (ln) S.live = ln; }
      S.shown9 = true;
      var lb = {}; v.tiles.forEach(function (t, i) { lb[ISLE[i % ISLE.length]] = NM(t.kind); }); stg('labels', lb);
    }
    var rest = 3 - (v.tiles.length % 3);                             // 收攤鈕佔那一列剩下的格（整列滿＝另起一列）
    var h = '<div class="st-pick st-mk" role="group" aria-label="' + esc(U('mkTitle')) + '"><div class="st-mtop"><span class="st-sw" aria-hidden="true">' + esc(U('mkSlotWord')) + '</span>' + moonsHTML(p) +
      '<span class="mn">' + esc(money(run().money)) + '</span><span class="st-lxs"></span></div>' +
      '<div class="st-mgrid">' + v.tiles.map(mkTileHTML).join('') +
      '<button type="button" class="st-mleave' + (v.left > 0 ? '' : ' pri') + (rest === 3 ? ' row' : '') + '" data-a="leave" style="grid-column:span ' + rest + '">' +
      (N9() && v.left > 0 ? leave9(v) : esc(v.left > 0 ? U('mkLeave', { n: mt(v.leaveCash) }) : U('mkLeaveNone'))) + '</button></div></div>';
    S.slot.innerHTML = h;
    if (N9()) S.slot.firstChild.classList.add('n9');                 // v12 S-08（樣式只給新牌桌那一趟）
    S.drop = null;
    var lx = qs('.st-lxs', S.slot); if (S.live && lx) lx.appendChild(S.live);
    // 跨過一級那一刻的字在頂列放不下（中繼點 4 顆月亮＋錢）：市集頂列換短的（照樣寫「樂歷」；點了收回原本那行照 ui）
    if (S.live && S.live.classList.contains('up') && U('mkLiveUp') && !S.live.hasAttribute('data-plain')) { var lt = qs('.t', S.live); if (lt) { lt.textContent = U('mkLiveUp', { n: S.live.getAttribute('data-lv') }); if (N9() && U('mkLiveUpS') && lt.scrollWidth > lt.clientWidth + 1) lt.textContent = U('mkLiveUpS', { n: S.live.getAttribute('data-lv') }); } }
    lightUp(isleLit());
    fitPick('market');
    H.auto(function () {
      if (!S || S.phase !== 'grid') return;
      var ch = null; try { ch = H.policy(); } catch (_) {}
      if (!ch) return;
      if (ch.type === 'stallEnter') enterTile(ch.kind);
      else if (ch.type === 'stallLeave') mkLeave();
      else if (ch.type === 'stallAct') mkAct(ch);
    }, 260);
  }
  function mkHint() {
    if (S.hinted) return;
    S.hinted = true;
    //   v8.2 S3（NOTES-U6）：一位一則「第一次」的話，市集那句問 host.first（v8 關、舊的 host＝一律講）；輪不到＝這一位不講
    after(function () { try { if (typeof H.first === 'function' && !H.first('mkHint')) return; H.say('o', U('mkHint'), 2600); if (N9()) moons9(); } catch (e) { console.error(e); } }, 350);
  }
  // 小人只走一次到島台（browse）；走路途中照樣可以點攤位格。活店：browse 上的客人先讓開
  function mkWalkIn() {
    var p = stg('pos', 'p'), sp = stg('spot', 'browse');
    if (sp) crowd('yield', sp);
    var face = function () { if (S && S.mk) faceTo('bin:classical'); };
    if (A().rm || !p || p.hidden || p.outside || !sp || H.autoOn()) { if (sp) stg('put', 'p', 'browse'); stg('hide', 'p', false); return face(); }
    if (Math.round(p.x) === Math.round(sp[0]) && Math.round(p.y) === Math.round(sp[1])) return face();
    stg('pose', 'p', null);
    stgP('walk', 'p', ['browse'], 110).then(face);
  }
  function mkNight(o, p) {
    S = { r: o.r, slot: o.slot, box: o.box, mk: true, sel: null, phase: null, sheet: null, cur: null, curKey: null, flipped: [], flipMem: {}, camMs: 600, resumed: !!p.cur,
      walked: false, spot: 'browse', hold: null, drop: null, fresh: null, live: o.box ? qs('.cx-live', o.box) : null };
    if (S.slot) { S.slot.addEventListener('click', onSlotClick); var nb = S.slot.closest && S.slot.closest('.st-night'); if (nb) nb.classList.add('mk'); }   // .mk：市集那塊收窄上下邊（stalls.css）
    crowd('market', true);                                         // 活店導演 market 模式（下一棒；沒有這個入口＝不叫）
    if (p.cur) { stg('put', 'p', 'browse'); stg('hide', 'p', false); faceTo('bin:classical'); }   // 重新整理回來、攤開著：人直接站在島台、面板打開
    else mkWalkIn();
    renderMarket();
    if (p.cur) openMk(p.cur); else if (p.first) mkHint();          // 老闆那句只在這一趟第一個市集說（修正棒：每個市集都說＝9 格時泡泡蓋住島台上排 2.6 秒）
  }
  function enterTile(kind, o) {
    if (!S || S.busy || S.phase !== 'grid') return;
    o = o || {};
    if (kind === 'fortune' && N9() && !o.direct && !o.ans && (P().left | 0) <= 0 && (P().free || []).indexOf(kind) < 0) { T(U('mkNoSlot')); return; }   // 點島台那一箱：時段用完了就先講，不要答完題才說
    // 第 I 波 I-3b 店主 11-23：算命攤先問一題（題庫抓到才問；自動玩不問）；選了＝帶 ans 打開（翻第一張）
    if (kind === 'fortune' && !AP() && !o.direct && !H.autoOn() && P() && !(P().seen || {}).fortune && moodOpen()) return;
    var r = run(), m0 = r.money;
    var res = H.choose(o.ans ? { type: 'stallEnter', kind: kind, ans: o.ans } : { type: 'stallEnter', kind: kind });
    if (!res || !res.ok) { S.keepSheet = false; if (S.sheet) closeStation(); if (res && res.error === 'noSlot') T(U('mkNoSlot')); else console.warn('[stalls] stallEnter', res && res.error, kind); return; }
    sfx('select');
    var p = P(); if (!p) return finish();
    S.fresh = null;
    mkEffects(res.effects, p.cur);                                 // 算命：打開就翻第一張（扣時段）
    if (r.money !== m0) { try { H.cashRise(m0, r.money); } catch (e) { console.error(e); } }
    try { H.refresh(); } catch (_) {}
    if (!p.cur) return renderMarket();
    openMk(p.cur);
  }
  function openMk(cur) {
    S.phase = 'station'; S.cur = cur; S.hold = null; S.kind = cur.kind;
    if (N9() && cur.kind === 'dig' && W.DipLabEcon && W.DipLabEcon.preload) W.DipLabEcon.preload(cur.cards);   // v12（MERGED 26）：挑之前先把三張封面抓好，翻開才不會先空白
    if (cur.kind === 'studio' && !(cur.nodes || []).length && N9() && !H.autoOn()) return studio9(cur);   // v12 S-09：兩秒的小演出（點一下直接做完）
    if (cur.kind === 'studio' && !(cur.nodes || []).length) return mkAct({ type: 'stallAct', act: 'ok' });   // 沒有試錄格＝C 波錄 demo（一行吐司，不出面板）
    if (S.curKey !== cur.key) {
      S.curKey = cur.key; S.sub = null; S.tab = N9() && cur.kind === 'market' && bagOpen(cur) ? 3 : 0;   // 福袋拆開還沒挑就重新整理：直接停在福袋那頁（其他三頁那時是灰的）
      S.gigN = 1; S.pk = null; S.pks = []; S.apGot = null; S.got9 = {}; S.need9 = 0; S.docDo = null; S.docAxis = null; S.flipAsk = false;
      S.doc = null; S.docAx = null; S.docAsk = null; S.docMint = null; S.docMsg = null; S.docLast = null; S.moodR = null; S.moodWait = false;   // 第 I 波 I-3b（醫生的清潔墊、心情結果：每一攤重來；v8.1 R1 整新先問那一下）
      S.flipped = S.flipMem[cur.key] || (S.flipMem[cur.key] = (cur.cards || []).map(function () { return !!S.resumed; }));   // 挖寶不自己翻；重新整理回來＝直接翻開
    }
    lightUp([isleOf(cur.kind)].filter(Boolean));
    mkRenderStation(true);
    S.resumed = false;
    if (cur.kind === 'fortune' && !moodReady() && !MOOD.off && MOOD.st >= 0 && (cur.n | 0) < (cur.order || []).length) { var tk = S; moodLoad().then(function () { if (S === tk && S.cur === cur && moodReady()) mkRenderStation(); }); }   // 重新整理回到算命攤：題庫抓到就換成問題
    try { if (cur.kind === 'promo' && cur.cards && cur.cards[0]) H.play(card(cur.cards[0])); } catch (e) { console.error(e); }
  }
  function backBtn(pri) { return btn('data-a="back"', U('mkBack'), { pri: !!pri }); }
  // 片況：買唱片的兩攤（同業調貨、黑膠特賣的唱片頁與福袋頁）寫在攤名旁邊那格小字：格子四個角都滿了，另起一行會把第一排的價錢擠到底下那條後面；「賣唱片給他」那頁不寫
  function headCN(cur) { var k = cur.kind; return !S.sub && !S.hold && (k === 'trade' || (k === 'market' && (S.tab | 0) % 3 === 0)) ? allCN(k) : ''; }
  function mkHeadHTML(cur) {
    var r = run(), p = P(), kind = cur.kind, sub = kind === 'dig' && cur.name ? ((WC().digTitles || {})[cur.name] || '') : headCN(cur);
    // 標題列：攤名（挖寶攤名）＋錢＋月亮；站主一句另一行（矮螢幕收掉：面板 ≤55%，鈕與數字優先）
    return '<div class="hd st-shd"><h3>' + icon(kind, 18) + '<span>' + esc(NM(kind)) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h3>' +
      '<span class="mn">' + esc(money(r.money - (S.moneyHide | 0))) + '</span>' + (p ? moonsHTML(p) : '') + '</div>' +
      (LN(kind) ? '<p class="st-line st-mq' + (kind === 'fortune' && S.moodA && !S.flipAsk && N9() ? ' hr' : '') + '"><span>「' + esc(LN(kind, cur) + docLineV8(cur)) + '」</span></p>' : '');
  }
  // v8.2 S5（dev/v8/build/MAIN.md 第三輪；NOTES-U6）：v8 整新開著（cur.mint 在）＝醫生那句後面接半句「要上場的也能整新。」（C.v8.ui.docLine；原句不動）。其他攤、v8 關＝空字串
  function docLineV8(cur) {
    if (!(cur && cur.kind === 'doctor' && mintOn(cur)) || CN()) return '';      // 片況：整新已經寫在前半句（C.cond.ui.docLine）
    var r = run(), u = C().v9 && C().v9.duel && C().v9.duel.ui;                 // v9 整包輪流：沒有「上場」可以挑，改說常出的
    return (r && E().deckOn && E().deckOn(r) && u && u.deckDoc) || V8('docLine');
  }
  // 算命攤翻籤（SPEC-I §6.3）：三張封套（一列一張）；翻開的照實寫籤、停住；下一張＝封套＋「翻下一張（$n）」；第 3 張先寫「可能是凶籤」
  function slipHTML(sl, fresh) {
    var vis = '', tx = '', ex = '', omen = sl.slip === 'omen';
    if (omen) { vis = '<span class="st-sleeve omen" aria-hidden="true">' + esc(U('mkOmenTag')) + '</span>'; tx = U('mkOmen', { pos: sl.pos, n: sl.atk }); }
    else if (sl.slip === 'boss' || sl.slip === 'elite') {
      var q = sl.ratio || {}, a = sl.ace ? card(sl.ace) : null;
      tx = U(sl.slip === 'boss' ? 'mkSlipBoss' : 'mkSlipElite', { c: q.c | 0, o: q.o | 0, h: q.h | 0 });
      if (a) { vis = '<span class="st-sleeve cv">' + H.coverHTML(a) + '</span>'; ex = '<small>' + esc(U('fortuneAce')) + '</small>'; }
    } else if (sl.slip === 'aces') {
      var L = sl.list || [], Z = E().ZH || {};
      tx = L.length ? U('mkSlipAces', { list: L.map(function (x) { return U('mkSlipAce', { pos: x.pos, attr: Z[x.attr] || '' }); }).join('、') }) : U('mkSlipAcesNone');
    } else if (sl.slip === 'top') {
      var c = sl.card ? card(sl.card) : null;
      tx = c && N9() ? (Q('slipTop') && E().slipAce && E().slipAce(run(), C(), sl) ? Q('slipTop', { album: c.album }) : U('mkSlipTopIs', { album: c.album })) : U('mkSlipTop');   // v12：寫出是哪一張；他也帶王牌＝講明是王牌以外最大的（v143 試玩：小卡同時寫「帶 7 星」跟「最大一張」卻是 6 星）
      if (c) { vis = '<span class="st-sleeve cv" data-st="' + [sl.c | 0, sl.o | 0, sl.h | 0].join(',') + '">' + H.coverHTML(c) + '</span>'; ex = H.starsHTML({ c: sl.c | 0, o: sl.o | 0, h: sl.h | 0 }, { cls: 'st-slst' }); }
    }
    if (!vis) vis = '<span class="st-sleeve up" aria-hidden="true">' + icon('fortune', 16) + '</span>';
    return '<div class="st-slip up' + (omen ? ' omen' : '') + (fresh && !A().rm ? ' st-turn' : '') + '">' + vis + '<div class="tx"><span>' + esc(tx).replace(/第 \d+ 位（[^）]+）/g, '<i class="nb">$&</i>') + '</span>' + ex + '</div></div>';   // nb：「第 8 位（硬蕊）」不從中間斷行
  }
  function fortuneMkBody(cur, hold) {
    var r = run(), n = cur.n | 0, h = '<div class="st-slips">';
    for (var i = 0; i < (cur.order || []).length; i++) {
      var sl = (cur.slips || [])[i];
      if (sl) { h += slipHTML(sl, S.fresh === i); continue; }
      var warn = i === 2 ? '<small class="warn">' + esc(U('mkOmenWarn')) + '</small>' : '';
      if (!hold && i === n) {
        var pr = ((cur.price || [])[i]) | 0, can = r.money >= pr;
        h += '<div class="st-slip next"><button type="button" class="st-sleeve back" data-a="flip" aria-label="' + esc(U('mkFlipTap')) + '"' + (can ? '' : ' disabled') + '><i class="rec" aria-hidden="true"></i></button>' +
          '<div class="tx">' + btn('data-a="flip"', pr > 0 ? U('mkFlip', { n: mt(pr) }) : U('mkFlipFree'), { pri: true, disabled: !can }) + warn + '</div></div>';
      } else h += '<div class="st-slip down"><span class="st-sleeve back" aria-hidden="true"><i class="rec"></i></span><div class="tx"><span class="q">？</span>' + warn + '</div></div>';
    }
    if (hold && mkNothingLeft()) return h + '</div>' + footHTML([btn('data-a="notedLeave"', U('mkNotedLeave'), { pri: true })]);   // 時段用完、沒別的攤能逛：記下了就收攤（少按一下；M5）
    return h + '</div>' + footHTML([btn(hold ? 'data-a="noted"' : 'data-a="back"', U('fortuneOk'), { pri: hold || n >= (cur.order || []).length })]);
  }
  // 攤位格上已經沒有能進的攤（去過的、時段用完的扣時段攤；免費攤也都去過了）
  function mkNothingLeft() {
    var v = E().marketView ? E().marketView(run(), C()) : null; if (!v) return false;
    return v.tiles.every(function (t) { return t.went || (!t.free && !(v.left > 0)); });
  }
  // 飲料攤（I-3a 只有冬瓜茶：聲望 +fair.drinks.tea.hp〔sim 棒定 2〕、免費、只花時段）；按了島台倒一杯（S.pour → ui isleNow → shop-props teaCup）
  function snackMkBody(cur) {
    var r = run();
    if ((cur.drinks || []).length > 1) return snackCupsBody(cur);   // 第 I 波 I-3b：一排三杯（冬瓜茶、熱美式、高粱）；只有冬瓜茶＝下面 I-3a 逐字
    var wl = '', cups = (cur.drinks || []).map(function (d) {
      var n = Math.max(0, Math.min(d.hp | 0, r.maxHp - r.hp));
      var label = d.kind === 'tea' ? (n > 0 ? U('mkTea', { n: n }) : U('mkTeaFull')) : d.kind;
      if (d.kind === 'tea' && d.wash) wl = teaWashLine(r);              // v6 第 2 段（C.repWear）：冬瓜茶順便洗哪張，寫在杯子下面一行
      return '<button type="button" class="lb-btn pri big st-cup" data-drink="' + esc(d.kind) + '"' + (r.money < (d.price | 0) ? ' disabled' : '') + '>' + icon('snack', 16) + '<span>' + esc(label) + '</span></button>';   // 圖示＝攤位格那個冬瓜茶手搖杯（MK_ICON.snack；修正棒：原本反白成藍色熱飲杯）
    }).join('');
    return '<p class="note">' + esc(fill(((C().trial || {}).ui || {}).hp || '聲望 {n}/{max}', { n: r.hp, max: r.maxHp })) + '</p><div class="lb-opts st-cups">' + cups + '</div>' +
      (wl ? '<p class="note st-wsh">' + esc(wl) + '</p>' : '') + footHTML([backBtn()]);
  }
  // 錄音室試錄（SPEC-D §3.8；?fac=1 有得試）：三條路線各自的下一格，挑一格這一趟有效；也可以照舊錄 demo
  function studioMkBody(cur) {
    var r = run(), tn = (r.fac && r.fac.trialNodes) || {}, used = Object.keys(tn).filter(function (k) { return tn[k] > 0; }).length;
    var left = Math.max(0, (FAIR().studioMax | 0) - used), LV = ['', 'I', 'II', 'III'];
    return '<p class="note">' + esc(U('mkStudio')) + '</p><p class="note st-lx">' + esc(U('mkStudioLeft', { n: left })) + '</p><div class="lb-opts st-nodes">' +
      (cur.nodes || []).map(function (N) {
        return '<button type="button" class="lb-btn st-node" data-node="' + esc(N.id) + '"><b>' + (LV[N.layer] ? '<i>' + LV[N.layer] + '</i>' : '') + esc(N.name) + '</b><span>' + esc(N.text) + '</span></button>';
      }).join('') + '</div>' + footHTML([btn('data-a="ok"', U('mkStudioDemo', { n: ST().demoLexp || 15 })), backBtn()]);   // 回攤位（修正棒：先看看、不錄也能走，不用時段）
  }
  function mkBodyHTML(cur) {
    var r = run(), b9 = N9() ? body9(cur) : null;                    // v12 M 線：新牌桌那一趟，要付錢的頁＝點一下選、再按一次才付（檔尾那一段）；回 null＝這一攤照舊
    if (b9 != null) return b9;
    switch (cur.kind) {
      case 'dig': { if (cur.blind) return blindGrid(cur, null) + blindNote(allCN('dig', C().quiet && C().quiet.on && CN() ? '' : U('digPick'))) + footHTML([backBtn()]);   // v6 盲挑：只能挑一張、沒有再翻
        var cost = (ST().reroll || 500) * (cur.rolls + 1), none = !(S.flipped || []).some(Boolean);
        return gridHTML(cur.cards.map(function (_, i) { return digTile(cur, i); }).join(''), cur.cards.length) +
          '<p class="note st-dtap"' + (none ? '' : ' hidden') + '>' + esc(U('mkDigTap')) + '</p>' +   // 挖寶不自己翻：還沒翻＝寫出來要點（修正棒）
          footHTML([btn('data-a="reroll"', U('reroll', { n: mt(cost) }), { disabled: !canAfford(cost) }), backBtn()]); }
      case 'trade': return S.sub === 'sell' ? sellGrid() : buyGrid(cur, cur.cards || []) + footHTML([btn('data-a="sell"', U('sellOne')), backBtn(true)]);
      case 'gear': if (cur.gacha) return gearGachaBody(cur, false);   // 第 I 波 I-3b：小物攤右半轉蛋機（newStalls）
        return (relicGrid(cur.relics || [], 'data-relic', ST().gearPrice || 3000) || '<p class="note">—</p>') + footHTML([backBtn()]);
      case 'doctor': return doctorBody(cur, false);                  // 第 I 波 I-3b：唱片醫生（清潔墊）
      case 'warehouse': return ((cur.relics || []).length ? relicGrid(cur.relics, 'data-wrelic') : gridHTML((cur.cards || []).map(function (id) { return cardBtn(id, 'data-take', U('take')); }).join(''), (cur.cards || []).length)) + footHTML([backBtn()]);
      case 'snack': return snackMkBody(cur);
      case 'gig': return gigBody(true) + footHTML([backBtn()]);
      case 'promo': return gridHTML((cur.cards || []).map(function (id) { var c = card(id); return c ? H.tileHTML(c, { cls: 'st-c' }) : ''; }).join(''), (cur.cards || []).length) +
        '<p class="note">' + esc(U('promoNote')) + '</p>' + lexpLine(ST().promoLexp || 10) + footHTML([btn('data-a="ok"', U('promoOk'), { pri: true }), backBtn()]);
      case 'fortune': return moodReady() && (cur.n | 0) < (cur.order || []).length ? moodAskBody(cur, cur.n | 0) : fortuneMkBody(cur, false);   // I-3b：每翻一張先問一題（題庫抓到才問）
      case 'consign': {
        var min = keepN(), ids = r.bag.filter(function (id) { return !E().isGift(r, C(), id) && !E().isSeed(r, C(), id) && !wall16(id); }), full = r.bag.length - 1 < min || !!r.consign;   // 上一張還沒領回＝寄不了（修正棒）
        return '<p class="note">' + esc(r.consign ? U('mkConsignBusy') : U('consignPick')) + '</p>' + gridHTML(ids.map(function (id) { return cardBtn(id, 'data-consign', NM('consign'), { disabled: full }); }).join(''), 4) + footHTML([backBtn()]);
      }
      case 'consignGet': return '<p class="note">' + esc(U('consignBack')) + '</p>' + gridHTML((cur.cards || []).map(function (id) { return cardBtn(id, 'data-take', U('take'), { cls: 'gold' }); }).join(''), 3) + footHTML([backBtn()]);
      case 'home': return '<p class="note">' + esc(U('homePick')) + '</p>' + lexpLine(E().mkHomeLexp ? E().mkHomeLexp(C()) : ST().homeLexp || 30) + gridHTML(r.bag.map(function (id) { return cardBtn(id, 'data-home', U('homePut')); }).join(''), 4) + footHTML([backBtn()]);
      case 'dare': {                                                  // 踢館帖面板一行不動（SPEC-H §7.8）；市集多一顆「回攤位」（修正棒：先看看、翻完籤再回來接）
        var dh = dareBody(), di = dh.lastIndexOf('<div class="foot st-foot">');
        return (di >= 0 ? dh.slice(0, di) : dh) + footHTML([btn('data-a="decline"', U('dareNo')), backBtn()]);
      }
      case 'market': return marketBody(cur, U('mkBack'));
      case 'studio': return studioMkBody(cur);
    }
    return footHTML([backBtn(true)]);
  }
  function mkRenderStation(first) {
    var cur = S && (S.ask || S.hold || S.cur); if (!cur) return;
    var html = mkHeadHTML(cur) + (S.ask ? moodAskBody(null, 0) : S.hold ? holdBody(cur) : mkBodyHTML(cur));
    var row0 = S.sheet && qs('.st-drow', S.sheet), x0 = row0 ? row0.scrollLeft : 0;
    if (S.sheet && S.sheet.isConnected && (!first || S.keepSheet)) S.sheet.innerHTML = html;
    else { S.sheet = H.sheet(html, 'stall st-mk st-k-' + cur.kind + (N9() ? ' n9' : '')); S.sheet.addEventListener('click', onSheetClick); if (N9()) S.sheet.addEventListener('keydown', key9); }
    S.keepSheet = false;
    S.drop = null; S.fresh = null;
    var row1 = N9() && S.sheet && qs('.st-drow', S.sheet), on1 = row1 && qs('.st-dmini.on', row1);                                      // v143：唱片醫生那排可以左右滑，選了右邊那張整排不要跳回最左邊
    if (row1) { row1.scrollLeft = x0; if (on1) { var a1 = on1.offsetLeft - row1.offsetLeft, b1 = a1 + on1.offsetWidth; if (a1 < row1.scrollLeft) row1.scrollLeft = Math.max(0, a1 - 12); else if (b1 > row1.scrollLeft + row1.clientWidth) row1.scrollLeft = b1 - row1.clientWidth + 12; } }
    // 面板 ≤55%（放不下面板自己捲）；至少跟底下攤位格那塊一樣高（修正棒：面板比攤位格矮＝底下那塊被擠出畫面、整個店溢出；e2e-market #10）
    var vh = H.vh(), nat = Math.ceil(H.naturalH(S.sheet) + 4), grid = S.box ? Math.ceil(H.naturalH(S.box) + 6) : 0, need = Math.min(Math.round(vh * 0.55), Math.max(200, nat, grid));
    if (N9()) need = S.need9 = Math.max(S.need9 | 0, Math.min(Math.round(vh * 0.62), Math.max(200, nat, grid)));          // v12 S-14：同一攤裡切分頁、換「賣唱片給他」那頁，面板高度取看過最高的（分頁那列不跳）
    if (first || S.need == null || Math.abs(need - S.need) >= 2) { S.need = need; try { H.cam('market', 'map', first ? 300 : 150, need); } catch (e) { console.error(e); } }
    H.auto(function () {
      if (!S) return;
      if (S.ask) { var mo = S.sheet && qs('[data-mo]', S.sheet); if (mo) mo.click(); return; }   // I-3b 心情題（自動玩：選第一個）
      if (S.hold) { var b = S.sheet && qs('[data-a=egg],[data-a=noted],[data-a=notedLeave]', S.sheet); if (b) b.click(); return; }   // I-3b：轉蛋停住＝先點蛋
      var ch = null; try { ch = H.policy(); } catch (_) {}
      if (ch && ch.type === 'stallAct') mkAct(ch);
    }, 260);
  }
  // 效果 → 畫面（月亮、翻籤、吐司）；回 { close, flip }
  function mkEffects(list, cur0) {
    var o = { close: false, flip: false };
    (list || []).forEach(function (f) {
      if (f.gacha != null) {                                         // 第 I 波 I-3b 轉蛋：結果先不畫（蛋打開才揭曉；聲望、錢、進包包都等那一下）
        S.gacha = { key: cur0 ? cur0.key : '', phase: A().rm || A().fast ? 'egg' : 'spin', eff: f, n: (f.gacha | 0) + 1, fresh: true };
        S.moneyHide = f.cash | 0; S.gFx = { n: ((S.gFx || {}).n | 0) + 1, kind: 'spin' }; o.gacha = true; sfx('coin');
        if (f.slot != null) { S.drop = f.slot; sfx('pop'); }
        return;
      }
      // v6 第 2 段（C.repWear）冬瓜茶 teaWash：聲望那句後面接「《專輯》耐聽回滿了。」（聲望滿了、只洗到唱片＝不說「聲望本來就滿了」）
      var tw = f.teaWash && card(f.teaWash) ? U('mkTeaWashed', { album: card(f.teaWash).album }) : '';
      if (f.hp > 0) T(fill(((C().trial || {}).ui || {}).heal || '聲望 +{n}', { n: f.hp }) + (tw ? '・' + tw : ''), 'gold');
      else if (tw) T(tw, 'gold');
      else if (f.hp === 0 && cur0 && cur0.kind === 'snack') T(U('snackFullToast'));
      if (f.drink) S.pour = { n: (S.pour ? S.pour.n : 0) + 1, kind: f.drink };   // 島台倒一杯（ui isleNow → stage → shop-props isleDraw）
      if (f.drink && f.drink !== 'tea') {                            // 第 I 波 I-3b 熱美式／高粱：吐司一句（接下來幾位）；來客條頭像下會畫杯子＋剩幾位
        var DD = (FAIR().drinks || {})[f.drink] || {};
        T(DN(f.drink) + '：' + (f.drink === 'coffee' ? U('mkCoffeeHint', { n: f.left | 0, d: DD.def | 0 }) : U('mkSorghumHint', { n: f.left | 0, a: DD.atk | 0, pen: DD.pen | 0 })), 'gold');
      }
      if (f.wash) { S.docMsg = U('mkWashed'); S.docLast = f.wash; S.doc = null; S.docAx = null; S.docFx = { n: ((S.docFx || {}).n | 0) + 1, kind: 'wash', id: f.wash }; o.doc = true; sfx('pocket'); }   // 唱片醫生（停住：字留在面板上）
      if (f.press) { S.docMsg = U('mkPressed', { attr: ZHA(f.attr), n: f.n | 0 }); S.docLast = f.press; S.doc = f.press; S.docAx = null; S.docFx = { n: ((S.docFx || {}).n | 0) + 1, kind: 'press', id: f.press, attr: f.attr }; o.doc = true; sfx('ding'); }
      // v8.1 R1 整新（effects {mint, from, spend}）：面板那行＋一句吐司（帶近全新的效果）；島台清潔墊照「洗」那一下演（泡泡掃過、亮一下）
      if (f.mint) { var mc = card(f.mint), kc = f.cond && f.cond.from !== f.cond.to ? CN() : null; S.docMsg = kc ? kc.ui('docMinted', { from: f.cond.from, to: f.cond.to, tag: v8tagName('mint') }) : V8('docMinted', { tag: v8tagName('mint') }); S.docLast = f.mint; S.doc = null; S.docMint = f.mint; S.docAx = null; S.docAsk = null;
        S.docFx = { n: ((S.docFx || {}).n | 0) + 1, kind: 'wash', id: f.mint }; o.doc = true; sfx('ding');
        if (mc) T(kc ? kc.ui(f.from === 'mint' ? 'washDone' : 'docMintDone', { album: mc.album, tag: v8tagName('mint'), g: f.cond.to }) : V8('docMintDone', { album: mc.album, tag: v8tagName('mint'), fx: mintFx() }), 'gold long v8mint'); }   // long：帶效果那半句，多留一下；v8mint：兩行平分（stalls.css）
      if (f.gainRelic) T(fill('拿到「{n}」', { n: H.relicName(f.gainRelic) }));
      if (f.nowPlaying) { try { if (H.bgmFront) H.bgmFront(f.nowPlaying); else H.play(card(f.nowPlaying)); } catch (e) { console.error(e); } }
      if (f.dare) T(f.dare === 'tough' ? U('dareToughOn', { n: ((ST().dare || {}).tough || {}).atk || 1 }) : U('dareTankOn', { n: ((ST().dare || {}).tank || {}).hp || 4 }), 'gold');
      // 收攤自動錄 demo：接著就換畫面，吐司帶 keep（修正棒：原本換畫面那一下就被清掉＝玩家看不到）
      if (f.lexp > 0) { if (f.demo) H.toast(U('mkDemoAuto', { n: f.lexp }), 'gold keep'); else T(cur0 && cur0.kind === 'studio' ? U('demo', { n: f.lexp }) : U('lexpLater', { n: f.lexp }), 'gold'); }
      if (f.record) { var N = ((cur0 && cur0.nodes) || []).filter(function (x) { return x.id === f.record; })[0]; T(U('mkRecord', { name: N ? N.name : f.record }), 'gold'); }
      if (f.appr) { S.apGot = null; S.apFx = f.appr; sfx('ding'); }   // v16 鑑定攤：他拿起來看（放大鏡轉一圈、兩樣才冒出來）
      if (f.apprGot) { S.apGot = { id: f.apprGot, k: f.k, from: f.from }; sfx(f.k ? 'slam' : 'pocket'); }
      if (f.slot != null) { S.drop = f.slot; sfx('pop'); }
      if (f.flip != null) { S.fresh = f.flip; o.flip = true; sfx(f.slip && f.slip.slip === 'omen' ? 'hurt' : 'flip'); }
      if (f.close) o.close = true;
    });
    return o;
  }
  function mkAct(ch) {
    if (!S || S.busy) return;
    var r = run(), p = P(); if (!p) return;
    var cur0 = p.cur, m0 = r.money;
    var res = H.choose(ch);
    if (!res || !res.ok) {
      var er = res && res.error;
      if (er === 'money') T(((C().shopUi || {}).noMoney) || '錢不夠。');
      else if (er === 'bagMin') T(minTx());
      else if (er === 'bagOpen') T(U('bagFirst'));
      else if (er === 'noSlot') T(U('mkNoSlot'));
      else if (er === 'consignBusy') T(U('mkConsignBusy'));
      else if (er === 'badCond' && CN()) T(CN().ui('noConsign'));
      else console.warn('[stalls] choose', er, ch);
      return;
    }
    if (N9() && cur0.kind === 'dig' && cur0.blind && ch.act === 'take') { /* 挖寶：聲音照翻牌那一段（digReveal9） */ }
    else if (ch.act !== 'flip' && ch.act !== 'gacha' && ch.act !== 'wash' && ch.act !== 'press' && ch.act !== 'mint') sfx(ch.act === 'take' || ch.act === 'bagTake' ? 'pocket' : ch.act === 'back' ? 'tick' : 'select');
    var gx = (res.effects || []).filter(function (f) { return f && f.gacha != null; })[0], m1 = gx ? m0 - (gx.spend | 0) : r.money;   // 轉蛋：錢只跳扣的那一下（塞的錢等蛋打開）
    if (m1 !== m0) { try { H.cashRise(m0, m1); } catch (e) { console.error(e); } }
    var o = mkEffects(res.effects, cur0);
    if (ch.act === 'sell') S.sub = null;
    if (N9()) did9(ch, res, cur0);                                         // v12 M 線：選取清掉、「收進背包了」記一筆、買唱片一句吐司
    try { H.refresh(); } catch (_) {}
    var p2 = P();
    if (!p2) return finish();
    if (o.close || !p2.cur) {
      if (cur0 && cur0.kind === 'dig' && cur0.blind && ch.act === 'take') { S.hold = cur0; S.cur = null; S.phase = 'hold'; S.digGot = cur0.cards.indexOf(ch.cardId); if (N9()) return digReveal9(cur0, S.digGot); if (cur0.gold === ch.cardId) sfx('ding'); return mkRenderStation(); }   // v6 盲挑：翻開挑的那張、停住等點（v12 S-09：新規則慢慢翻、有聲音）
      if (cur0 && cur0.ap && S.apGot) { S.hold = cur0; S.cur = null; S.phase = 'hold'; return mkRenderStation(); }   // v16 鑑定攤：最後一張貼好了，停住等點
      if (cur0 && cur0.kind === 'fortune' && o.flip) { S.hold = cur0; S.cur = null; S.phase = 'hold'; return mkRenderStation(); }   // 第 3 張：停住等點「記下了」
      if (cur0 && ((cur0.kind === 'doctor' && o.doc) || (cur0.kind === 'gear' && o.gacha))) { S.hold = cur0; S.cur = null; S.phase = 'hold'; gachaArm(); return mkRenderStation(); }   // I-3b：洗／壓完、轉完，停住等點
      return mkBackToGrid();
    }
    if (ch.act === 'reroll') { S.flipped = cur0.cards.map(function () { return false; }); S.flipMem[cur0.key] = S.flipped; S.curKey = cur0.key; }
    if (o.gacha) gachaArm();
    mkRenderStation();
  }
  // 轉蛋機晃完（約 0.65 秒）蛋掉出來：等點（動畫加速／減少動態＝直接掉出來）
  function gachaArm() {
    var gs = S && S.gacha; if (!gs || gs.phase !== 'spin') return;
    after(function () { if (S && S.gacha === gs && gs.phase === 'spin') { gs.phase = 'egg'; mkRenderStation(); } }, 650);
  }
  function mkBackToGrid() { S.cur = null; S.hold = null; S.ask = null; S.moodQ = null; S.need = null; S.moneyHide = 0; closeStation(); renderMarket(); }
  function mkSheetClick(e) {
    if (!S) return;
    if (N9() && S.hold && skip9()) return;                           // v12 S-09：挖寶在翻、錄音室在錄＝點一下直接做完
    if (N9() && S.cur && !S.hold && !S.ask) { var pk9 = e.target.closest && e.target.closest('[data-pk]'); if (pk9) { pick9(pk9); return; } }   // v12 M 線：整格＝選
    var t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-a');
    if (S.ask) {                                                     // 第 I 波 I-3b：打開算命攤之前那一題（還沒進攤、不扣時段）
      if (t.hasAttribute('data-mo')) return moodPick(+t.getAttribute('data-mo'));
      if (a === 'back') { sfx('tick'); mkBackToGrid(); }
      return;
    }
    if (S.hold) {
      if (a === 'egg') { eggOpen(); return; }                        // 轉完攤子關了：蛋還沒開＝先開
      if (a === 'noted') { sfx('tick'); mkBackToGrid(); }
      else if (a === 'notedLeave') { S.hold = null; S.cur = null; closeStation(); mkLeave(); }   // 記下了，收攤（時段用完、沒別的攤；不用確認：剩 0 個時段）
      return;
    }
    var cur = S.cur; if (!cur) return;
    if (N9() && a && act9(cur, a)) return;                           // v12 M 線：付錢那顆、賣那顆
    if (N9() && t.hasAttribute('data-do')) { var k9 = t.getAttribute('data-do'); S.docDo = S.docDo === k9 ? null : k9; S.docAxis = null; S.docMsg = null; sfx(S.docDo ? 'select' : 'tick'); mkRenderStation(); return; }
    if (N9() && t.hasAttribute('data-axp')) { var x9 = t.getAttribute('data-axp'); S.docAxis = S.docAxis === x9 ? null : x9; sfx(S.docAxis ? 'select' : 'tick'); mkRenderStation(); return; }
    if (N9() && t.hasAttribute('data-doc')) { sfx('tick'); S.doc = t.getAttribute('data-doc'); S.docDo = null; S.docAxis = null; S.docMsg = null; mkRenderStation(); return; }
    var X = function (o) { return Object.assign({ type: 'stallAct' }, o); };
    if (t.hasAttribute('data-dig')) return mkAct(X({ act: 'take', cardId: (cur.cards || [])[+t.getAttribute('data-dig')] }));   // v6 盲挑：點背面＝收那張（選了才翻）
    if (t.hasAttribute('data-flip')) { flipOne(cur, +t.getAttribute('data-flip')); return; }    // 挖寶攤：點一張翻一張（不自己翻）
    if (a === 'sell') { sfx('tick'); S.sub = 'sell'; S.pk = null; S.pks = []; mkRenderStation(); if (N9() && S.sheet) S.sheet.scrollTop = 0; return; }
    if (a === 'sellBack') { sfx('tick'); S.sub = null; S.pks = []; mkRenderStation(); if (N9() && S.sheet) S.sheet.scrollTop = 0; return; }
    if (t.hasAttribute('data-tab')) { sfx('tick'); S.tab = +t.getAttribute('data-tab'); S.pk = null; mkRenderStation(); if (N9() && S.sheet) S.sheet.scrollTop = 0; return; }
    if (a === 'gigMinus') { S.gigN = Math.max(1, (S.gigN || 1) - 1); sfx('tick'); mkRenderStation(); return; }
    if (a === 'gigPlus') { S.gigN = (S.gigN || 1) + 1; sfx('tick'); mkRenderStation(); return; }
    if (t.hasAttribute('data-take')) return mkAct(X({ act: 'take', cardId: t.getAttribute('data-take') }));
    if (t.hasAttribute('data-buy')) return mkAct(X({ act: 'buy', cardId: t.getAttribute('data-buy') }));
    if (t.hasAttribute('data-sell')) return mkAct(X({ act: 'sell', cardId: t.getAttribute('data-sell') }));
    if (t.hasAttribute('data-bagtake')) return mkAct(X({ act: 'bagTake', cardId: t.getAttribute('data-bagtake') }));
    if (t.hasAttribute('data-consign')) return mkAct(X({ act: 'consign', cardId: t.getAttribute('data-consign') }));
    if (t.hasAttribute('data-home')) return mkAct(X({ act: 'ok', cardId: t.getAttribute('data-home') }));
    if (t.hasAttribute('data-dare')) return mkAct(X({ act: 'accept', mode: t.getAttribute('data-dare') }));
    if (t.hasAttribute('data-wrelic')) return freeRelic(t.getAttribute('data-wrelic'), mkAct);
    if (t.hasAttribute('data-relic')) return buyRelic(t.getAttribute('data-relic'));
    if (t.hasAttribute('data-drink')) return mkAct(X({ act: 'drink', kind: t.getAttribute('data-drink') }));
    if (t.hasAttribute('data-node')) return mkAct(X({ act: 'record', node: t.getAttribute('data-node') }));
    // 第 I 波 I-3b：唱片醫生（換清潔墊上那張、洗、重壓先選軸）、轉蛋機（搖桿、蛋）、算命心情題（選一個＝翻那張）
    if (t.hasAttribute('data-doc')) { sfx('tick'); S.doc = t.getAttribute('data-doc'); S.docAx = docPressOnly(cur, S.doc) ? S.doc : null; S.docAsk = null; S.docMsg = null; mkRenderStation(); return; }   // 只能壓的那張（新到、沒聽膩、壓得了）＝點了直接挑軸（M5：少按「重壓」那一下）
    if (a === 'wash') return mkAct(X({ act: 'wash', cardId: docSel(cur) }));
    if (a === 'press') { sfx('tick'); S.docAx = docSel(cur); S.docMsg = null; mkRenderStation(); return; }
    if (a === 'axNo') { sfx('tick'); S.docAx = null; mkRenderStation(); return; }
    // v8.1 R1 整新：這張是首版／簽名＝先問（E.mintQuote from）；其他直接做（引擎擋的錯照 mkAct：錢不夠吐司）
    //   v8.2 S6（BUGS L；NOTES-U6）：那張的 id 叫 mid（原本叫 ms，var 提升會蓋掉模組的 ms() 計時函式）
    if (a === 'mint') { var mq = null, mid = docSel(cur); try { mq = E().mintQuote ? E().mintQuote(run(), C(), mid) : null; } catch (_) { mq = null; }
      if (mq && mq.ok && mq.from) { sfx('tick'); S.docAsk = mid; S.docAx = null; S.docMsg = null; mkRenderStation(); return; }
      return mkAct(X({ act: 'mint', cardId: mid })); }
    if (a === 'mintNo') { sfx('tick'); S.docAsk = null; mkRenderStation(); return; }
    if (a === 'mintGo') { var mg = S.docAsk || docSel(cur); S.docAsk = null; return mkAct(X({ act: 'mint', cardId: mg })); }
    if (t.hasAttribute('data-ax')) return mkAct(X({ act: 'press', cardId: S.docAx || docSel(cur), attr: t.getAttribute('data-ax') }));
    if (a === 'gacha') return gachaSpin(cur);
    if (a === 'egg') return eggOpen();
    if (t.hasAttribute('data-mo')) return moodPick(+t.getAttribute('data-mo'));
    if (a === 'flip') return mkAct(X({ act: 'flip' }));
    if (a === 'gigBuy') return mkAct(X({ act: 'tickets', n: Math.max(1, S.gigN || 1) }));
    if (a === 'gigKeep') return mkAct(X({ act: 'tickets', n: E().gigKeepN(run(), C()) }));
    if (a === 'reroll') return mkAct(X({ act: 'reroll' }));
    if (a === 'bag') return mkAct(X({ act: 'bag' }));
    if (a === 'decline') return mkAct(X({ act: 'decline' }));
    if (a === 'done') return mkAct(X({ act: 'done' }));
    if (a === 'ok') return mkAct(X({ act: 'ok' }));
    if (a === 'back') return mkAct(X({ act: 'back' }));
  }
  // 收攤：這一趟第一次而且剩 ≥2 個時段才問（SPEC-I §6.2-5；CRITIQUE 6-4），其他直接收
  function mkAskLeave() {
    sfx('tick');
    var r = run(), p = P(); if (!p || !S.slot) return;
    var left = p.left | 0;
    if (N9() && !(H.hush && H.hush('teaAsk')) && teaAsk9(left)) return;                               // v12 S-08：聲望不到六成、冬瓜茶還沒喝就要收攤＝先問一聲
    if (left < 2 || ((((r.stats || {}).c) || {}).leave | 0) > 0) return mkLeave();
    S.phase = 'leave';
    if (S.live && S.live.parentNode) S.live.parentNode.removeChild(S.live);
    S.slot.innerHTML = '<div class="st-pick st-mk"><div class="st-ask" role="alertdialog" aria-label="' + esc(U('mkLeaveYes')) + '"><p>' + esc(U('mkLeaveAsk', { k: left, n: mt(FAIR().slotCash || 300) })) + '</p>' +
      '<div class="foot two">' + btn('data-a="leaveNo"', U('mkLeaveNo')) + btn('data-a="leaveYes"', U('mkLeaveYes'), { pri: true }) + '</div></div></div>';
    fitPick('market');
    H.auto(function () { var b = S && S.slot && qs('[data-a=leaveYes]', S.slot); if (b) b.click(); }, 260);
  }
  function mkLeave() {
    if (!S || S.busy) return;
    var r = run(), m0 = r ? r.money : 0, cur0 = (P() || {}).cur || null;
    var res = H.choose({ type: 'stallLeave' });
    if (!res || !res.ok) { console.warn('[stalls] stallLeave', res && res.error); return; }
    try { H.log('leave'); } catch (_) {}
    sfx('coin');
    if (r && r.money !== m0) { try { H.cashRise(m0, r.money); } catch (e) { console.error(e); } }
    mkEffects(res.effects, cur0);                                  // 錄音室沒去：收攤前順手錄了 demo（樂歷 +15）
    try { H.refresh(); } catch (_) {}
    S.cur = null; S.hold = null;
    finish();
  }
  function mkSlotClick(e) {
    var lx = e.target.closest && e.target.closest('.st-lxs .cx-live');   // 樂歷細條放不下會截：點一下吐司寫整句（修正棒）
    if (lx && !lx.classList.contains('up')) { var tx = qs('.t', lx), lv = qs('.lv', lx); if (tx) { sfx('tick'); T(tx.textContent + (lv && lv.textContent ? '・' + lv.textContent : '')); } return; }
    var t = e.target.closest && e.target.closest('button'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-a');
    if (a === 'leave' && S.phase === 'grid') { mkAskLeave(); return; }
    if (a === 'leaveNo') { sfx('tick'); renderMarket(); return; }
    if (a === 'leaveYes') { mkLeave(); return; }
    if (a === 'leaveTea') { renderMarket(); enterTile('snack'); return; }
    if (t.hasAttribute('data-k') && S.phase === 'grid') {
      if (t.getAttribute('aria-disabled') === 'true') { sfx('tick'); T(U('mkNoSlot')); return; }
      enterTile(t.getAttribute('data-k'));
    }
  }
  // ================================================================== 第 I 波 I-3b 市集新攤（SPEC-I §6.3、§6.4-5；引擎契約 wave-i/build3b/CONTRACT.md）
  //   開關＝content fair.newStalls（E.nsOn；?newstalls=1 試玩）：唱片醫生（清潔墊：洗／重壓）、飲料攤一排三杯（冬瓜茶、熱美式、高粱）、小物攤右半轉蛋機。
  //   關著＝這一段的函式都不會被叫（攤子不會抽到醫生、cur 沒有 gacha、drinks 只有冬瓜茶）＝I-3a 逐字。
  //   算命攤心情題（店主 11-23；不看開關）：進算命攤才抓 ../mood-quiz.json（快取）、翻滿三張前抓 ../mood-bank.json；抓不到＝照 I-3a 翻籤。
  //   每翻一張先問一題（E.moodAsk；點選項＝翻那張，choose 帶 ans）；翻滿三張＝第 3 張那一行＋阿姨講心情、唸一段（E.moodResult，原文一字不改）、那張進想要清單（host.want）。
  //   翻籤、轉蛋、洗唱片一律停住等點：做完攤子自動關的那一下＝hold（面板留著、點「回攤位」才回攤位格）。
  function NS() { try { return !!(E().nsOn && E().nsOn(C())); } catch (_) { return false; } }
  function DN(k) { return ((WC().ui || {}).drinkNames || {})[k] || k; }
  // v6 第 2 段（C.repWear）冬瓜茶 wash：喝了會洗哪張（engine teaWashPick：最膩那張、上場的優先；null＝沒有聽膩紀錄）與那一行字
  function teaWashId(r) { var T = (FAIR().drinks || {}).tea || {}; try { return T.wash && r && E().teaWashPick && E().wearOn && E().wearOn(r) ? E().teaWashPick(r, C()) : null; } catch (_) { return null; } }
  function teaWashLine(r) { var id = teaWashId(r), c = id && card(id); return c ? U('mkTeaWash', { album: c.album }) : U('mkTeaNoWash'); }
  //   三杯那排（窄）：專輯名太長只截專輯名（.wa 一行省略），「耐聽回滿」一定看得到；字照全文在 DOM 裡（讀屏）
  function teaWashHTML(r) {
    var id = teaWashId(r), c = id && card(id); if (!c) return esc(U('mkTeaNoWash'));
    var t = U('mkTeaWash', { album: '\u0001' }).split('\u0001');
    return t.length === 2 ? esc(t[0]) + '<span class="wa">' + esc(c.album) + '</span>' + esc(t[1]) : esc(U('mkTeaWash', { album: c.album }));
  }
  function ZHA(a) { return (E().ZH || {})[a] || a; }
  function noMoney() { return ((C().shopUi || {}).noMoney) || '錢不夠'; }
  // 醫生壓過的那一筆（run.plus[id]）。v7 A3 戰利品保留星數的那一筆（keep）不是醫生壓的：還沒讓醫生壓過（沒有 press）＝當成沒壓過（不掛「壓」、醫生照樣可以壓一次；engine pressFree 同一個判斷）
  function plusOf(id) { var r = run(); try { var pl = r && E().plusOf ? E().plusOf(r, id) : null; return pl && pl.keep && ['c', 'o', 'h'].indexOf(pl.press) < 0 ? null : pl; } catch (_) { return null; } }
  // v7 a3 的一趟：這一趟手上的星數（保留星數的那張＝壓過的版本，不算聽膩；engine v7Card）。重壓選軸那一列「幾星 → 幾星」照它寫（engine press 也照它算）；其他的一趟＝null
  function keptOf(id) { var r = run(); try { return r && E().v7On && E().v7On(r, 'a3') && E().v7Card ? E().v7Card(C(), r, id) : null; } catch (_) { return null; } }
  function effOf(id) { var r = run(); try { return (r && E().effCard && E().effCard(C(), r, id)) || card(id); } catch (_) { return card(id); } }
  function pressTagHTML() { return '<span class="st-ptag" aria-hidden="true">' + esc(U('mkPressTag')) + '</span>'; }
  // 做完攤子自動關（醫生做滿、轉蛋轉滿）停住那一下的鈕：還有別的攤＝回攤位；什麼都不能逛了＝收攤回店（少按一下）
  function holdBtn() { return mkNothingLeft() ? btn('data-a="notedLeave"', U('mkLeaveNone'), { pri: true }) : btn('data-a="noted"', U('mkBack'), { pri: true }); }
  function holdBody(cur) {
    if (N9() && cur.kind === 'studio') return studioHold9();
    if (N9() && cur.kind === 'dig' && S.digFx && !S.digFx.done) return digFx9(cur) + blindNote('\u00a0') + '<div class="foot st-foot"><div class="st-btns n1 wait">' + holdBtn() + '</div></div>';   // 還在翻：鈕先看不到（點哪裡都是直接翻完）
    if (cur.kind === 'dig') return blindGrid(cur, S.digGot != null ? S.digGot : -1) + blindNote(U('digLeft', { n: cur.cards.length - 1 })) + footHTML([holdBtn()]);   // v6 盲挑：只翻挑的那張
    if (cur.kind === 'doctor') return doctorBody(cur, true);
    if (cur.kind === 'gear' && cur.gacha) return gearGachaBody(cur, true);
    if (cur.kind === 'fortune' && cur.ap) return apGot9(cur, true);
    if (cur.kind === 'fortune') { var mr = moodRes(cur); if (mr) return moodResultBody(cur, mr); }
    return fortuneMkBody(cur, true);
  }

  // ---------------- 唱片醫生（清潔墊）：預設放最膩那張（cur.pick）；上方一列可換（聽膩／耐聽用過的＋這一輪新到的）；洗／重壓（重壓先選軸）；一次最多 cur.max 個動作
  //   v8.1 R1（dev/v8/build/MAIN.md 第二輪；施工筆記 dev/v8/build/NOTES-U4.md）：第三個動作「整新」＝清潔墊上那張變近全新（$＝cur.mintPrice＝重壓的價；一次市集 cur.mintMax 張）。
  //     cur.mint（engine doctorGoods；這一趟 v8 doc＋tag 開著才有）＝包包裡能整新的（不是王牌、還不是近全新）：上方那一列接在聽膩／新到的後面（這一攤還能整新才接）。
  //     換掉首版／簽名先問一句（E.mintQuote 的 from；字＝C.v8.ui.askSwap／askSwapGo）；整新完一句吐司（docMintDone，帶近全新的效果）、面板那行 docMinted。
  //     鈕亮不亮＝E.mintCan（錢不夠、沒候選、這一攤整新過＝灰，寫原因）；做完之後還能不能留在攤上＝引擎 doctorCan（不能＝自動收攤、停住等點，照洗／壓）。
  //     沒有 cur.mint（v8 關、舊存檔）＝這一段一個字都不畫＝I-3b 逐字
  function V8(k, o) { var u = (C().v8 && C().v8.ui) || {}; return fill(u[k] == null ? '' : u[k], o); }
  function mintOn(cur) { return !!cur && Array.isArray(cur.mint); }
  function mintLeft(cur) { return mintOn(cur) && (cur.mintN | 0) < (cur.mintMax | 0); }
  function mintCanNow(cur) { try { return !!(mintOn(cur) && E().mintCan && E().mintCan(run(), cur)); } catch (_) { return false; } }
  // 包包那張的唱片籤（照這一趟的快照；沒有＝null：封面不畫籤）
  function v8tag(id) { var r = run(); try { return r && r.prologue !== 'pending' && E().v8On && E().v8On(r, 'tag') && E().tagOf ? E().tagOf(r, id) || null : null; } catch (_) { return null; } }
  function v8tagName(k) { var T = ((C().v8 || {}).ui || {}).tag || {}; return (k && E().tagZh && E().tagZh(run(), C(), k)) || (k && T[k]) || ''; }   // 片況的一趟「近全新」叫「平整」（engine tagZh）；其他的一趟同一個字
  // 近全新的效果句（照這一趟快照的數字；C.v8.ui.fx.mint）。v8.3 T2（dev/v8/build/MAIN.md 第四輪；NOTES-U7）：店裡的吐司一律通用效果句＝engine v8TagInfo {plain:true}（跟盲選拆開、委託換籤、戰利品收下同一條）；
  //   沒有引擎那條＝照舊自己代（近全新本來就沒有狀態，兩條字一樣）
  function mintFx() {
    var r = run(); try { var ti = r && E().v8TagInfo ? E().v8TagInfo(r, C(), 'mint', { plain: true }) : null; if (ti && ti.fx) return ti.fx; } catch (e) { console.error(e); }
    var T = (r && r.v8 && r.v8.tag && r.v8.tag.mint) || {}, F = ((C().v8 || {}).ui || {}).fx || {}; return fill(F.mint || '', { cut: T.cut | 0, pen: T.pen | 0 });
  }
  function docIds(cur) {
    var a = (CN() && mintLeft(cur) ? cur.mint : cur.worn || []).filter(card); (cur.fresh || []).forEach(function (id) { if (a.indexOf(id) < 0 && card(id)) a.push(id); });
    if (mintLeft(cur)) cur.mint.forEach(function (id) { if (a.indexOf(id) < 0 && card(id)) a.push(id); });   // v8.1 R1：能整新的接在後面
    //   剛整新的那張留在列上（封面那行「近全新」看得到）；清潔墊回到預設那張（還有事能做的：不停在三顆都灰的那頁），做滿收攤時停住那頁放它
    if (mintOn(cur) && S && S.docMint && a.indexOf(S.docMint) < 0 && card(S.docMint) && (run().bag || []).indexOf(S.docMint) >= 0) a.push(S.docMint);
    return a;
  }
  // 點新到那張直接挑軸（M5：每攤 ≤7 下）。v8.1 R1「不能吃掉整新」：那張也能整新的時候，挑軸那頁多一顆「整新」（doctorBody 的 mAx），一下就按得到、M5 不多一下
  function docPressOnly(cur, id) {
    var r = run(), full = (cur.n | 0) >= (cur.max | 0);
    return (cur.worn || []).indexOf(id) < 0 && (cur.fresh || []).indexOf(id) >= 0 && !plusOf(id) && (cur.pressLeft | 0) > 0 && !full && r.money >= (cur.press | 0);
  }
  function docSel(cur) { var ids = docIds(cur), K = CN(); if (S.doc && ids.indexOf(S.doc) >= 0) return S.doc; if (K && ids[0] && K.kind(K.g(ids[0], run())) && mintLeft(cur)) return ids[0]; return cur.pick && ids.indexOf(cur.pick) >= 0 ? cur.pick : ids[0] || null; }
  // 片況的一趟：醫生沒有「洗」（找老闆洗），名牌寫重壓、整新裡便宜的那個價；清潔墊那張寫「[VG] 有雜音・洗過 1 次・這一輪新到的」（這一支回 HTML）
  function docNone() { return CN() ? CN().ui('docNone') : U('mkDocNone'); }
  function docFrom() { if (!CN()) return 0; var a = (FAIR().doctor || {}).press | 0, b = ((run().v8 || {}).doc || {}).price | 0; return a > 0 && b > 0 ? Math.min(a, b) : a || b; }
  function docCond(cur, id) {
    var K = CN(), q = K && K.of(id, run()); if (!q) return '';
    return K.stk(q.g, { cls: 'in' }) + esc([K.zh(q.g), K.washedTx(q, true), plusOf(id) ? Q('docPressed') : (cur.fresh || []).indexOf(id) >= 0 ? Q('docFresh') : ''].filter(Boolean).join('・'));
  }
  // 整新會洗到哪一級：現在能到的最好（run.cond.k.caps[洗過幾次]，engine condMint 同一條）；本來就更好＝不變
  function docTo(id) {
    var K = CN(), r = run(), q = K && K.of(id, r); if (!q) return '';
    var G = r.cond.k.grades, cap = r.cond.k.caps[q.washed], i = G.findIndex(function (x) { return cap >= x.at; });
    return i >= 0 && i < q.i ? G[i].k : q.g;
  }
  function wearTx(id) {
    var r = run(), w = r && r.wear && r.wear[id], WU = ((C().wear || {}).ui) || {}, WC0 = (E().wearCfg ? E().wearCfg(C()) : C().wear) || {}, G = Math.max(1, WC0.grooves | 0 || 5);
    if (!w || !((w.g | 0) > 0 || (w.n | 0) > 0)) return '';
    var out = [fill(WU.ear || '', { n: Math.max(0, G - (w.g | 0)), max: G })];
    if ((w.n | 0) > 0) out.push(fill(WU.worn || '', { n: w.n | 0 }));
    return out.join('・');
  }
  function docMini(cur, id, on) {
    var c = card(id), r = run(), w = r.wear && r.wear[id], fresh = (cur.fresh || []).indexOf(id) >= 0, K = CN(), g = K ? K.g(id, r) : '';   // 片況：封面左下角貼紙（「−n」不會有）
    var tag = w && (w.n | 0) > 0 ? '<b class="wn">' + esc('−' + (w.n | 0)) + '</b>' : fresh ? '<b class="nw' + (g ? ' rt' : '') + '">' + esc(K ? K.ui0('fresh') : U('mkFreshTag')) + '</b>' : '';
    return '<button type="button" class="st-dmini' + (on ? ' on' : '') + '" data-doc="' + esc(id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(c.artist + '《' + c.album + '》' + (g ? K.aria(g) : '')) + '">' +
      H.coverHTML(c, { info: false, badge: false, tag: v8tag(id), cnd: g, cndf: !!g && K.isFresh(id, r) }) + tag + (plusOf(id) ? pressTagHTML() : '') + '</button>';   // v8.1 R1：帶籤的封面左下角那行小字（首版／簽名要先問）
  }
  function matHTML(cur, id) {
    var c = card(id); if (!c) return '';
    var e = effOf(id) || c, pl = plusOf(id), fresh = (cur.fresh || []).indexOf(id) >= 0;
    var st = [wearTx(id), pl ? U('mkPressDone') : fresh ? U('mkDocFresh') : ''].filter(Boolean).join('・');
    return '<div class="st-mat"><span class="cvw">' + H.coverHTML(c, { badge: false, tag: v8tag(id) }) + (pl ? pressTagHTML() : '') + '</span><div class="tx"><b>' + esc(c.album) + '</b>' +
      H.starsHTML(e, { cls: 'st-dst', worn: e.wornAxis, pressed: e.pressed, v7: !!keptOf(id) }) + (CN() ? '<small>' + docCond(cur, id) + '</small>' : st ? '<small>' + esc(st) + '</small>' : '') + '</div></div>';
  }
  function dbtn(a, label, sub, o) { o = o || {}; return '<button type="button" class="lb-btn st-dbtn' + (o.pri ? ' pri' : '') + '" data-a="' + a + '"' + (o.disabled ? ' disabled' : '') + '><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></button>'; }
  function doctorBody(cur, hold) {
    var r = run(), D = FAIR().doctor || {}, ids = docIds(cur), full0 = (cur.n | 0) >= (cur.max | 0);
    var lft = !hold && (cur.n | 0) > 0 && !full0 ? '<small>' + esc(U('mkDocLeft', { n: (cur.max | 0) - (cur.n | 0) })) + '</small>' : '';   // 這一次還能做幾件（跟在做完那句後面）
    var mc3 = mintOn(cur) && !hold ? 'st-dmsg m3' : 'st-dmsg';   // v8.1 R1：三顆鈕那一版那行上緣收一點（375×548 面板上限）
    var msg = S.docMsg ? '<p class="' + mc3 + '">' + esc(S.docMsg) + lft + '</p>' : lft ? '<p class="' + mc3 + '">' + lft + '</p>' : '';
    if (hold) { var last = S.docLast && card(S.docLast) ? S.docLast : docSel(cur); return msg + (last ? matHTML(cur, last) : '') + footHTML([holdBtn()]); }
    var sel = docSel(cur);
    if (!sel) return msg + '<p class="note">' + esc(docNone()) + '</p>' + footHTML([backBtn(true)]);
    var row = ids.length > 1 ? '<div class="st-drow" role="group">' + ids.map(function (id) { return docMini(cur, id, id === sel); }).join('') + '</div>' : '';
    var full = (cur.n | 0) >= (cur.max | 0), c = card(sel);
    if (S.docAx === sel) {                                           // 重壓：先選軸（那軸已經 cap 星＝灰）
      var cap = D.cap || 5, k = D.star || 1;
      // v8.1 R1：這張也能整新（cur.mint 裡、E.mintCan）＝軸下面多一列「整新」（點新到那張直接到這頁，整新不能被吃掉）；不能整新＝這一列不畫（I-3b 逐字）
      var mAx = mintCanNow(cur) && cur.mint.indexOf(sel) >= 0 ? '<div class="st-dact one">' + dbtn('mint', V8('docMintBtn', { n: mt(cur.mintPrice | 0) }), V8('docMintSub', { tag: v8tagName('mint') })) + '</div>' : '';
      return matHTML(cur, sel) + '<p class="st-dq' + (mAx ? ' m1' : '') + '">' + esc(U('mkPressAxis')) + '</p><div class="lb-opts st-dax">' +
        ['c', 'o', 'h'].map(function (a) { var s0 = (keptOf(sel) || c)[a] | 0; return btn('data-ax="' + a + '"', U('mkPressTo', { attr: ZHA(a), a: s0, b: Math.min(cap, s0 + k) }), { cls: 'ax-' + a, disabled: s0 >= cap }); }).join('') + '</div>' + mAx +
        footHTML([btn('data-a="axNo"', (C().shopUi || {}).sellNo || '算了'), backBtn()]);
    }
    if (S.docAsk === sel) {                                          // v8.1 R1 整新：這張已經是首版／簽名＝先問一句（算了／換成近全新）
      var q = null; try { q = E().mintQuote ? E().mintQuote(r, C(), sel) : null; } catch (_) { q = null; }
      if (q && q.ok && q.from) return matHTML(cur, sel) + '<p class="st-dq st-dmq">' + esc(V8('askSwap', { from: v8tagName(q.from), tag: v8tagName('mint') })) + '</p><div class="st-dact">' +
        btn('data-a="mintNo"', (C().shopUi || {}).sellNo || '算了', { cls: 'st-dbtn' }) + btn('data-a="mintGo"', V8('askSwapGo', { tag: v8tagName('mint') }), { pri: true, cls: 'st-dbtn' }) + '</div>' + footHTML([backBtn()]);
      S.docAsk = null;                                               // 不用問了（別的地方換過、錢不夠…）：回到三顆鈕那頁
    }
    var inW = (cur.worn || []).indexOf(sel) >= 0, inF = (cur.fresh || []).indexOf(sel) >= 0, pl = plusOf(sel);
    var wOk = inW && !full && r.money >= (cur.wash | 0), pOk = !pl && inF && (cur.pressLeft | 0) > 0 && !full && r.money >= (cur.press | 0);
    var wWhy = !inW ? U('mkNotWorn') : r.money < (cur.wash | 0) ? noMoney() : U('mkWashHint');
    var pWhy = pl ? U('mkPressDone') : !inF ? U('mkPressOnlyNew') : !((cur.pressLeft | 0) > 0) ? U('mkPressMax', { n: D.pressMax | 0 || 3 }) : r.money < (cur.press | 0) ? noMoney() : U('mkPressHint', { k: D.star || 1 });
    // v8.1 R1 第三顆「整新」：候選（cur.mint）裡、引擎 mintCan 說可以＝亮；灰的寫原因（已經是近全新／王牌／這一攤整新過／錢不夠）
    var mOn = mintOn(cur), inM = mOn && cur.mint.indexOf(sel) >= 0, mOk = inM && mintCanNow(cur), mBtn = '';
    if (mOn) {
      var mWhy = !inM ? (v8tag(sel) === 'mint' ? V8('docMintHas', { tag: v8tagName('mint') }) : V8('docMintAce')) : !mintLeft(cur) ? V8('docMintMax', { n: cur.mintMax | 0 }) :
        r.money < (cur.mintPrice | 0) ? noMoney() : V8('docMintSub', { tag: v8tagName('mint') });
      mBtn = dbtn('mint', V8('docMintBtn', { n: mt(cur.mintPrice | 0) }), mWhy, { pri: !inW && !inF && inM, disabled: !mOk });
    }
    return msg + row + matHTML(cur, sel) + '<div class="st-dact' + (mOn && !CN() ? ' three' : '') + '">' + (CN() ? '' : dbtn('wash', U('mkWash', { n: mt(cur.wash | 0) }), wWhy, { pri: inW, disabled: !wOk })) +
      dbtn('press', U('mkPress', { n: mt(cur.press | 0) }), pWhy, { pri: !inW && inF, disabled: !pOk }) + mBtn + '</div>' + footHTML([backBtn()]);
  }

  // ---------------- 飲料攤一排三杯（冬瓜茶免費回聲望；熱美式／高粱＝接下來幾位；同時只有一杯在作用，新點的換掉舊的）
  function cupIcon(kind, size) { var MK = W.DipPropsO && W.DipPropsO.MK_ICON, rows = MK && MK[kind === 'tea' ? 'snack' : kind]; var h = ''; try { h = rows ? H.pix(rows, size || 16, 'st-ic') : ''; } catch (_) {} return h || icon('snack', size); }
  //   v6 第 2 段（C.repWear）冬瓜茶 wash／plus：冬瓜茶那杯多一行「《專輯》耐聽回滿／唱片都還不膩」；喝過（cur.teaDone）＝那杯灰掉寫「喝過了」、上面那行補「還能再點一杯」
  function snackCupsBody(cur) {
    var r = run(), dk = E().drinkOf ? E().drinkOf(r, C()) : null, hpU = ((C().trial || {}).ui || {}).hp || '聲望 {n}/{max}', done = !!cur.teaDone;
    var now = fill(hpU, { n: r.hp, max: r.maxHp }) + (dk ? '・' + U('mkDrinkNow', { name: DN(dk.kind), left: U('mkDrinkLeft', { n: dk.left }) }) : '') + (done && U('mkTeaMore') ? '・' + U('mkTeaMore') : '');
    var cups = (cur.drinks || []).map(function (d) {
      var pr = d.price | 0, can = r.money >= pr, sub, sw = '';
      if (d.kind === 'tea' && done) { sub = U('mkTeaDone'); can = false; }
      else if (d.kind === 'tea') { var n = Math.max(0, Math.min(d.hp | 0, r.maxHp - r.hp)); sub = n > 0 ? fill(((C().trial || {}).ui || {}).heal || '聲望 +{n}', { n: n }) : U('mkHpFull');
        if (d.wash) sw = '<small class="wsh">' + teaWashHTML(r) + '</small>'; }
      else if (d.kind === 'coffee') sub = U('mkCoffeeHint', { n: d.n | 0, d: d.def | 0 });
      else sub = U('mkSorghumHint', { n: d.n | 0, a: d.atk | 0, pen: d.pen | 0 });
      if (dk && d.kind !== 'tea') sw = '<small class="sw">' + esc(U('mkDrinkSwap', { name: DN(dk.kind) })) + '</small>';
      return '<button type="button" class="lb-btn st-cup3 k-' + esc(d.kind) + '" data-drink="' + esc(d.kind) + '"' + (can ? '' : ' disabled') + '>' + '<span class="ic">' + cupIcon(d.kind, 18) + '</span>' +
        '<b>' + esc(DN(d.kind)) + '</b><span class="pr">' + esc(pr > 0 ? money(pr) : U('priceFree')) + '</span><small>' + esc(can || N9() || (d.kind === 'tea' && done) ? sub : noMoney()) + '</small>' + sw + '</button>';   // 新牌桌：買不起也看得到它做什麼（價錢橘色、付的那顆寫還差多少）
    }).join('');
    return '<p class="note">' + esc(now) + '</p><div class="st-cups3">' + cups + '</div>' + footHTML([backBtn()]);
  }

  // ---------------- 小物攤：左＝兩件配件（照 I-3a）、右＝轉蛋機（投幣：點搖桿轉一顆 → 蛋掉出來 → 點蛋打開，停住等點）
  //   引擎在點搖桿那一下就決定、扣錢、生效（cur.gacha.last）；畫面先不畫結果：錢的跳字只跳扣的那一下、蛋打開才跳進帳（S.moneyHide＝頂列先扣掉還沒揭曉的錢）
  var GACHA_EGG = ['r', 'b', 'y', 'n', 'm', 'c'];
  function gachaUi(cur) {
    var g = cur.gacha || {};
    if (!S.gacha || S.gacha.key !== cur.key) S.gacha = { key: cur.key, phase: g.last ? 'open' : 'idle', eff: g.last || null, n: (g.n | 0) };   // 重新整理回來：上一顆照開好的畫
    return S.gacha;
  }
  function gachaResHTML(f) {
    if (!f) return '';
    var t = '', vis = '', ds = '';   // ds＝轉到的那件配件做什麼（v143：原本只有名字）
    if (f.cell === 'gold' && f.card && card(f.card)) { t = U('mkGachaGold'); vis = H.coverHTML(card(f.card), { badge: false }); var K = CN(), kg = K ? K.offer('gear', f.card, run()) : ''; if (kg) ds = K.ui('open', { g: kg, zh: K.zh(kg) }); }   // 片況：只有一張，寫「VG+ 有細紋」
    else if (f.cell === 'gold' || f.cell === 'cash') t = U('mkGachaCash', { n: mt(f.cash | 0) });
    else if (f.cell === 'heal') t = U('mkGachaHeal');
    else if (f.cell === 'relic' && f.relic) { var x = null; try { x = H.relicOf(f.relic); } catch (_) {} t = U('mkGachaRelic') + (x ? '「' + x.name + '」' : ''); if (N9() && x && x.desc) ds = x.desc; try { vis = H.relicIcon(f.relic, 28); } catch (_) {} }
    else if (f.cell === 'relic') t = U('mkGachaRelicCash', { n: mt(f.cash | 0) });
    else if (f.cell === 'bump' && f.bump) t = U('mkGachaBump', { pos: f.bump.pos, n: f.bump.atk });
    else if (f.cell === 'ouch') t = U('mkGachaOuch', { n: Math.abs(f.hp | 0) });
    return '<div class="st-gres c-' + esc(f.cell) + (kg ? ' cnd1' : '') + '">' + (vis ? '<span class="v">' + vis + '</span>' : '') + '<span class="t">' + esc(t) + (ds ? '<small class="ds9">' + esc(ds) + '</small>' : '') + '</span></div>';
  }
  // 轉到配件（relic）的那句長，新板子放到整排寬的那一列（gacha9 接在兩欄下面），窄欄只留機器與「轉一顆」——五種手機才都不用捲
  function gachaWide(gs) { return !!(N9() && gs && gs.phase === 'open' && gs.eff && gs.eff.cell === 'relic' && gs.eff.relic); }
  function gachaHTML(cur, gs, hold) {
    var g = cur.gacha, i = g.n | 0, n = (g.price || []).length, pr = (g.price || [])[i] | 0, r = run();
    var egg = GACHA_EGG[Math.floor((E().hash01 ? E().hash01(cur.key + '#egg#' + Math.max(0, (gs.eff ? gs.eff.gacha : i))) : 0) * GACHA_EGG.length) % GACHA_EGG.length];
    var MKI = W.DipPropsO && W.DipPropsO.GACHA_ROWS, px = ''; try { px = MKI ? H.pix(MKI, 56, 'st-gpx') : ''; } catch (_) {}
    var showEgg = gs.phase === 'egg';
    var m = '<div class="st-gm' + (gs.phase === 'spin' ? ' spin' : '') + '">' + (px || '<span class="st-gbox" aria-hidden="true"></span>') + (gs.phase === 'spin' ? '<i class="st-coin" aria-hidden="true"></i>' : '') +
      (showEgg ? '<button type="button" class="st-egg e-' + egg + (gs.fresh && !A().rm ? ' drop' : '') + '" data-a="egg" aria-label="' + esc(U('mkEggTap')) + '"><i aria-hidden="true"></i></button>' : '') + '</div>';
    var ctl;
    if (gs.phase === 'spin' || gs.phase === 'egg') ctl = '<p class="st-gtip on">' + esc(gs.phase === 'egg' ? U('mkEggTap') : '…') + '</p>';
    else {
      ctl = gs.phase === 'open' && (hold || !gachaWide(gs)) ? gachaResHTML(gs.eff) : '';
      if (hold || i >= n) ctl += hold ? '' : '<p class="st-gtip">' + esc(U('mkGachaMax')) + '</p>';
      else ctl += '<button type="button" class="lb-btn pri st-lever" data-a="gacha"' + (r.money < pr ? ' disabled' : '') + '><span class="kn" aria-hidden="true"></span><span>' + esc(U('mkGacha', { n: mt(pr) })) + '</span></button>' +
        '<p class="st-gtip">' + esc(r.money < pr ? noMoney() : i > 0 ? U('mkGachaLeft', { n: n - i }) : U('mkGachaTap')) + '</p>';
    }
    return m + '<div class="st-gc">' + ctl + '</div>';
  }
  function gearGachaBody(cur, hold) {
    var gs = gachaUi(cur), wait = gs.phase === 'spin' || gs.phase === 'egg';
    if (hold) return '<div class="st-gacha solo">' + gachaHTML(cur, gs, true) + '</div>' + (wait ? '' : footHTML([holdBtn()]));
    var rl = relicGrid(cur.relics || [], 'data-relic', ST().gearPrice || 3000);
    if (cur.bought && rl) rl = rl.replace(/<button type="button" class="lb-btn pri" data-relic=/g, '<button type="button" class="lb-btn pri" disabled data-relic=');   // 一次進攤只買一件（引擎 relicOnce）
    return '<div class="st-gear2"><div class="st-gl">' + (rl || '<p class="note">—</p>') + '</div><div class="st-gacha">' + gachaHTML(cur, gs, false) + '</div></div>' + footHTML([btn('data-a="back"', U('mkBack'), { disabled: wait })]);
  }
  // 點搖桿：投幣（扣錢那一下）→ 機器晃 → 蛋掉出來（等點）
  function gachaSpin(cur) {
    var gs = gachaUi(cur); if (gs.phase === 'spin' || gs.phase === 'egg') return;
    mkAct({ type: 'stallAct', act: 'gacha' });
  }
  function eggOpen() {
    var gs = S && S.gacha; if (!gs || gs.phase !== 'egg') return;
    gs.phase = 'open'; gs.fresh = false;
    var f = gs.eff || {}, r = run(), hide = S.moneyHide | 0;
    sfx(f.cell === 'ouch' ? 'hurt' : f.cell === 'gold' || f.cell === 'relic' ? 'ding' : 'pocket');
    S.moneyHide = 0;
    if (hide && r) { try { H.cashRise(r.money - hide, r.money); } catch (e) { console.error(e); } }
    try { H.refresh(); } catch (_) {}
    S.gFx = { n: ((S.gFx || {}).n | 0) + 1, kind: 'open', cell: f.cell };
    mkRenderStation();
  }

  // ---------------- 算命攤心情題（店主 11-23）：題庫在 repo 根目錄（主站心情選歌）；進算命攤才抓、快取；抓不到＝照 I-3a
  var MOOD = { off: false, st: 0, quiz: null, bank: null, p: null, pb: null };
  function moodGet(u) { return fetch(u).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); }); }
  function moodLoad() {
    if (MOOD.off) return Promise.resolve(null);
    if (MOOD.p) return MOOD.p;
    MOOD.st = 1;
    var to = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 5000); });
    MOOD.p = Promise.race([moodGet('../mood-quiz.json'), to]).then(function (q) {
      if (!(E().moodPrep && E().moodPrep(q) && E().moodPrep(q).rows.length)) throw new Error('quiz shape');
      MOOD.quiz = q; MOOD.st = 2;
      MOOD.pb = moodGet('../mood-bank.json').then(function (b) { MOOD.bank = b && b.passages && typeof b.passages === 'object' ? b : null; return MOOD.bank; })
        .catch(function (e) { console.warn('[stalls] mood-bank', e && e.message); return null; });
      return q;
    }).catch(function (e) { console.warn('[stalls] mood-quiz', e && e.message); MOOD.st = -1; return null; });
    return MOOD.p;
  }
  function moodReady() { return !MOOD.off && MOOD.st === 2 && !!MOOD.quiz && !!E().moodAsk; }
  // 答案鈕的字（v143）：照標點斷行；一段太長的先給好斷的地方（「的」後面、「那、就、但、會、是…」前面；都沒有＝中間），這樣就不用硬拆，逗號不會自己掉到第二行。字一個都沒改
  function softBr(t) {
    return String(t).split(/([，。？！、；：…」』）]+)/).map(function (s, i, A) {
      if (i % 2 || s.length + (A[i + 1] ? 1 : 0) < 11) return esc(s);   // 一行放得下的那一段不加斷點：瀏覽器自己會照逗號斷
      var at = [], ST = '那就還再先把但也才會有是沒算或比讓什屬', k;
      for (k = 4; k <= s.length - 3; k++) if (s[k - 1] === '的' || (ST.indexOf(s[k]) >= 0 && ST.indexOf(s[k - 1]) < 0)) at.push(k);
      if (!at.length) at.push(Math.ceil(s.length / 2));
      return at.concat(s.length).map(function (e, j) { return esc(s.slice(j ? at[j - 1] : 0, e)); }).join('<wbr>');
    }).join('');
  }
  // 問第 i 張（0 起）之前那一題。cur＝null：還沒進攤（打開算命攤之前問第一題；不扣時段）
  function moodAskBody(cur, i) {
    var r = run(), q = null; try { q = E().moodAsk(r, MOOD.quiz, i); } catch (e) { console.error(e); }
    S.moodQ = q || null;
    if (!q) return cur ? fortuneMkBody(cur, false) : '<p class="note">' + esc(U('mkMoodLoad')) + '</p>' + footHTML([backBtn()]);
    var pr = cur ? ((cur.price || [])[i]) | 0 : 0, can = r.money >= pr, h = '';
    if (cur && i > 0) { var sl = (cur.slips || [])[i - 1]; if (sl) h += '<div class="st-slips one">' + slipHTML(sl, S.fresh === i - 1) + '</div>'; }
    var lead = !cur ? U('mkMoodAsk') : pr > 0 ? U('mkMoodFlip', { i: i + 1, n: mt(pr) }) : U('mkMoodFlipFree', { i: i + 1 });
    h += '<div class="st-mood"><p class="ld"><span>' + esc(lead) + '</span>' + (i === 2 ? '<small class="warn">' + esc(U('mkOmenWarn')) + '</small>' : '') + '</p><p class="qq">' + esc(q.q) + '</p>' +
      '<div class="st-mopts">' + (q.o || []).map(function (t, k) { return '<button type="button" class="lb-btn st-mo" data-mo="' + k + '"' + (can ? '' : ' disabled') + '>' + (N9() ? softBr(t) : esc(t)) + '</button>'; }).join('') + '</div>' +
      (can ? '' : '<p class="note warn">' + esc(noMoney()) + '</p>') + '</div>';
    if (cur && N9()) return h + foot9([btn('data-a="back"', ((C().shop12 || {}).ask || {}).prev || Q('flipNo'))]);   // v12 S-09：第二、三題那頁＝不翻了、回到翻開的那幾張（v143：寫「上一步」；原本兩頁都是「不用了」，要按兩次才走得掉）
    return h + footHTML([cur ? btn('data-a="back"', U('fortuneOk')) : backBtn()]);
  }
  // 點算命攤格子：題庫好了＝先問第一題（還沒進攤）；在抓＝面板先寫「阿姨在洗籤」，抓到就換成題目；抓不到／?mood=0＝照 I-3a 直接打開（翻第一張）
  function moodOpen() {
    if (MOOD.off || MOOD.st < 0) return false;
    S.ask = { kind: 'fortune', key: 'ask' }; S.phase = 'station'; S.cur = null; S.kind = 'fortune'; S.moodQ = null;
    lightUp([isleOf('fortune')].filter(Boolean));
    mkRenderStation(true);
    if (!moodReady()) {
      var tok = S;
      moodLoad().then(function () {
        if (S !== tok || !S.ask) return;
        if (moodReady()) return mkRenderStation();
        S.ask = null; closeStation(); S.phase = 'grid'; enterTile('fortune', { direct: true });   // 抓不到：照 I-3a
      });
    }
    return true;
  }
  function moodPick(k) {
    var q = S.moodQ; if (!q || S.busy) return;
    var ans = { q: q.id, o: k };
    S.moodA = String((q.o || [])[k] || '').split(/[，。,]/)[0].replace(/^[「『](.*?)[」』]?$/, '$1');   // 答案整句都在引號裡：切在逗號會少半邊，開頭的引號跟配對的尾巴一起拿掉（只有結尾有引號的那種答案不動）
    sfx('tick');
    if (S.ask) { S.ask = null; S.moodQ = null; S.phase = 'grid'; S.keepSheet = true; return enterTile('fortune', { direct: true, ans: ans }); }
    S.moodQ = null;
    mkAct({ type: 'stallAct', act: 'flip', ans: ans });
  }
  // 三題答完（翻滿三張）：心情＋一張專輯＋一段原文（每一場算命攤算一次、存在 S.moodR；那張進想要清單只加一次）
  function moodRes(cur) {
    if (!moodReady()) return null;
    if (S.moodR && S.moodR.key === cur.key) return S.moodR.res ? S.moodR : null;
    if (!MOOD.bank) {
      if (MOOD.pb && !S.moodWait) { S.moodWait = true; var tok = S; MOOD.pb.then(function () { if (S === tok && S.hold === cur && MOOD.bank) mkRenderStation(); }); }
      return null;
    }
    var r = run(), res = null;
    try { res = E().moodResult(r, C(), MOOD.quiz, MOOD.bank, { owned: function (id) { try { return !!H.owned(id); } catch (_) { return false; } }, want: (H.wantList ? H.wantList() : []) }); } catch (e) { console.error(e); }
    var w = null; if (res && res.id && card(res.id)) { try { w = H.want ? H.want(res.id) : null; } catch (e) { console.error(e); } }
    S.moodR = { key: cur.key, res: res && res.id && card(res.id) ? res : null, want: w };
    return S.moodR.res ? S.moodR : null;
  }
  function moodResultBody(cur, M) {
    var R = M.res, c = card(R.id), sl = (cur.slips || [])[2];
    var wt = M.want === 'had' ? U('mkMoodWantHad') : M.want === 'full' ? U('mkMoodWantFull') : M.want === 'add' ? U('mkMoodWant') : '';
    var h = sl ? '<div class="st-slips one cmp">' + slipHTML(sl, S.fresh === 2) + '</div>' : '';   // 第 3 張那一行收成一行（整句在來客條頭像上看得到）
    h += '<div class="st-moodr"><p class="is">' + esc(U('mkMoodIs', { name: R.name })) + '</p><div class="pk">' + H.coverHTML(c, { badge: false }) +
      '<span class="tx"><b>' + esc(U('mkMoodPick', { album: c.album })) + '</b>' + (wt ? '<small>' + esc(wt) + '</small>' : '') + '</span></div><p class="ps">' + esc(R.passage) + '</p></div>';
    var leave = mkNothingLeft();
    return h + footHTML([btn(leave ? 'data-a="notedLeave"' : 'data-a="noted"', leave ? U('mkNotedLeave') : U('fortuneOk'), { pri: true })]);
  }

  function isle() {
    var p = P(); if (!p || p.mode !== 'market' || !Array.isArray(p.tiles)) return [];
    return p.tiles.map(function (k, i) { return { kind: k, hot: ISLE[i % ISLE.length], went: !!(p.went || {})[k] }; });
  }

  // ------------------------------------------------------------------ 中繼點開局（SPEC-C §4.7）
  //   「從哪裡開始？」：第 1 位＋打到過的中繼點（打到就永久開）；只有第 1 位時不出現
  // v12（MERGED 37；新牌桌才有，H.cp12()＝null 照舊）：每顆鈕第二行寫從那裡開會怎樣，數字照引擎的 draftPlan
  function cpBtn12(n, x) {
    var T = (C().shop12 || {}).start || {}, X = E(), pl = n > 1 && X.draftPlan ? X.draftPlan(C(), n) : null;
    var no = pl && x.shut && n > (X.TRIAL_OPEN_FROM || 10) ? T.shut : '';
    return '<button type="button" class="lb-btn big cp12' + (n === 1 ? ' pri' : '') + '" data-cp="' + n + '"><b>' + esc(n === 1 ? U('cpFirst') : U('cpAt', { n: n })) + '</b>' +
      '<small>' + esc(pl ? fill(T.at, { k: pl.k, m: pl.m }) : T.first) + '</small>' + (no ? '<small class="no">' + esc(no) + '</small>' : '') + '</button>';
  }
  function cpPick() {
    if (!ok('cpPick')) return Promise.resolve(1);
    var cps = []; try { cps = (H.checkpoints() || []).filter(function (x) { return x > 1; }); } catch (_) {}
    if (!cps.length) return Promise.resolve(1);
    return new Promise(function (res) {
      var x12 = null; try { x12 = H.cp12 ? H.cp12() : null; } catch (e) { console.error(e); }
      var html = '<div class="hd"><h3>' + esc(U('cpTitle')) + '</h3></div><div class="lb-opts st-cps">' +
        [1].concat(cps).map(function (n) { return x12 ? cpBtn12(n, x12) : btn('data-cp="' + n + '"', n === 1 ? U('cpFirst') : U('cpAt', { n: n }), { pri: n === 1, cls: 'big' }); }).join('') + '</div>' +
        (x12 ? '<p class="st-cpn">' + esc(((C().shop12 || {}).start || {}).note || '') + '</p>' : '');
      var s = H.sheet(html, 'st-cp');
      try { H.room(s); } catch (_) {}
      var done = false;
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-cp]'); if (!b || done) return;
        done = true; sfx('select'); H.closeSheet(s); res(+b.getAttribute('data-cp') || 1);
      });
      H.auto(function () { var b = qs('[data-cp="1"]', s); if (b) b.click(); }, 260);
    });
  }
  // 快速選秀：撿盤 k 次（兩張二選一，戰力池）、升級 m 次（levelPanel 換標題「補到第 N 位：升級 i/m」）；每題做完就存（重新整理照存好的那一題）
  function draft(o) {
    if (!ok('draft')) return Promise.resolve();
    o = o || {};
    var step = function () {
      var r = run(), p = r && r.pending;
      if (!p || p.type !== 'draft' || !p.offer) return Promise.resolve();
      var N = r.cpFrom || 1, of = p.offer;
      if (of.kind === 'level') {
        return H.levelPanel(r, { title: U('draftLevel', { n: N, i: (p.cm | 0) + 1, m: p.m }), offer: of.offer || [] }).then(function (pick) {
          var res = H.choose({ type: 'draft', pick: pick });
          if (res && res.ok) H.toast(((C().trial || {}).levelUp || {})[pick] || '', 'gold');
          return step();
        });
      }
      return draftCard(r, p, N).then(function (id) {
        var res = H.choose({ type: 'draft', cardId: id });
        if (res && res.ok && o.sc) { try { H.renderStrip(o.sc); } catch (_) {} }
        return step();
      });
    };
    return step();
  }
  function draftCard(r, p, N) {
    return new Promise(function (res) {
      var ids = (p.offer.cards || []).filter(card);
      var cn = allCN('draft'), html = '<div class="hd"><h3>' + esc(U('draftCard', { n: N, i: (p.ck | 0) + 1, k: p.k })) + '</h3>' + (cn ? '<span class="sub">' + esc(cn) + '</span>' : '') + '</div>' +   // 片況：兩張都同一級，寫在標題旁邊
        gridHTML(ids.map(function (id) { return cardBtn(id, 'data-dpick', U('take')); }).join(''), 2);
      var s = H.sheet(html, 'st-draft');
      try { H.room(s); } catch (_) {}
      var done = false;
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-dpick]'); if (!b || done) return;
        done = true; sfx('pocket'); H.closeSheet(s); res(b.getAttribute('data-dpick'));
      });
      H.auto(function () { var ch = null; try { ch = H.policy(); } catch (_) {} var b = (ch && ch.cardId && qs('[data-dpick="' + ch.cardId + '"]', s)) || qs('[data-dpick]', s); if (b) b.click(); }, 260);
    });
  }

  // ================================================================== v12 M 線（dev/v9/build/NEWTEXT-shop.md；只有新牌桌那一趟 run.v9、市集模式）
  //   試玩回來的話：同業調貨把老闆送的唱片白白送走、點一下就付錢、付完才知道做什麼。這一段＝要付錢的每一頁同一套：
  //     點一下＝選（整格都能點；金框＋勾），封面右下角 ⓘ＝唱片資訊；底下那顆寫清楚價錢的再按一次才付。買不起的照樣點得到、看得到它做什麼，只有付的那顆灰著、寫還差多少。
  //     這一下會用掉時段＝付的那顆字後面畫一顆小月亮（跟攤位格右上角同一顆）。?v9=0＝這一段一個字都不畫
  function N9() { var r = run(); return !!(S && S.mk && r && r.v9); }
  function Q(k, o) { var u = ((C().shop12) || {}).ui || {}; return fill(u[k] == null ? '' : u[k], o); }
  // 這一攤第一次動作會不會用掉時段（engine marketAct first；免費攤不用）
  function firstUse(cur) { var p = P(); return !!(p && cur && !((p.acts || {})[cur.kind] > 0) && (p.free || []).indexOf(cur.kind) < 0); }
  function moonTx() { var h = ''; try { h = H.pix(MOON, 11, 'st-mpx') || ''; } catch (_) {} return h ? '<span class="st-pm" role="img" aria-label="' + esc(U('mkSlotCost')) + '">' + h + '</span>' : ''; }
  // 付錢那顆（一頁只有一顆）：o = { label, sub, off }
  function payBtn(cur, o) {
    return '<button type="button" class="lb-btn pri st-pay' + (o.sub ? ' col' : '') + '" data-a="pay9"' + (o.off ? ' disabled' : '') + '><span class="l">' + esc(o.label) + (!o.off && firstUse(cur) ? moonTx() : '') + '</span>' +
      (o.sub ? '<span class="sub">' + esc(o.sub) + '</span>' : '') + '</button>';
  }
  // 價錢那一頁共用：沒選＝灰「先點一張」；買不起＝灰「還差 $n」；買得起＝label（沒給＝「買 $n」）
  function payFor(cur, price, o) {
    o = o || {};
    if (price == null) return payBtn(cur, { label: Q(o.none || 'pickOne'), off: true });
    var lack = (price | 0) - (o.back | 0) - (run().money | 0);
    return lack > 0 ? payBtn(cur, { label: Q((o.back | 0) > 0 ? 'lackSell' : 'lack', { n: mt(lack) }), off: true }) : payBtn(cur, { label: o.label || Q('buy', { n: mt(price) }), sub: o.sub });
  }
  function foot9(btns, fx) { return '<div class="foot st-foot">' + (fx ? '<p class="st-fx">' + fx + '</p>' : '') + '<div class="st-btns n' + btns.length + '">' + btns.join('') + '</div></div>'; }
  // 一張唱片（整格＝選）：星數照這一趟手上的樣子（重壓、保留星數、聽膩都算）；o = { on, off, price, sub, low, tag }
  function pkTile(id, o) {
    var c = card(id); if (!c) return '';
    var r = run(), tg = v8tag(id), k7 = !!(E().v7On && E().v7On(r, 'a3')), K = o.own ? CN() : null, g = K ? K.g(id, r) : '';   // o.own＝從自己背包挑：封面左下角片況貼紙
    var lab = c.artist + '《' + c.album + '》' + (g ? K.aria(g) : '') + (tg ? '・' + v8tagName(tg) : '') + (o.price ? '：' + o.price : '') + (o.sub ? '，' + o.sub : '');
    return H.tileHTML(c, { cls: 'st-c st-pk' + (o.on ? ' on' : '') + (o.off ? ' off' : '') + (o.cls ? ' ' + o.cls : ''), info: false, tag: tg, cnd: g, cndf: !!g && K.isFresh(id, r), starCard: effOf(id), v7: k7,
      data: 'data-pk="' + esc(id) + '" role="button" tabindex="' + (o.off ? '-1' : '0') + '" aria-pressed="' + (o.on ? 'true' : 'false') + '"' + (o.off ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(lab) + '"',
      extra: (o.tag ? '<span class="st-tag">' + esc(o.tag) + '</span>' : '') + '<span class="st-cvx"><span class="st-ck" aria-hidden="true">✓</span>' +
        '<button type="button" class="st-inf" data-info="1" data-cid="' + esc(id) + '" aria-label="' + esc(Q('info')) + '"><i aria-hidden="true">i</i></button></span>' +
        '<span class="st-pr' + (o.low ? ' low' : '') + '">' + esc(o.price || '') + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span>' });
  }
  // 一件配件（整列＝選）：圖示、名字、說明整句；右邊價錢
  function pkRow(id, o) {
    var x = null; try { x = H.relicOf(id); } catch (_) {} if (!x) return '';
    var ic = '', more = [], dot = ''; try { ic = H.relicIcon(id, 30); } catch (_) {}
    try { more = H.relicMore ? H.relicMore(id) || [] : []; dot = H.relicDot ? H.relicDot(id) || '' : ''; } catch (_) {}
    return '<div class="st-rrow st-pk' + (o.on ? ' on' : '') + (o.off ? ' off' : '') + '" data-pk="' + esc(id) + '" role="button" tabindex="' + (o.off ? '-1' : '0') + '" aria-pressed="' + (o.on ? 'true' : 'false') + '"' + (o.off ? ' aria-disabled="true"' : '') +
      ' aria-label="' + esc(x.name + '：' + x.desc + (o.price ? '，' + o.price : '')) + '"><span class="pix">' + ic + dot + '</span><span class="tx"><b class="nm">' + esc(x.name) + '</b><span class="ds">' + (H.ds12 ? H.ds12(x.desc) : esc(x.desc)) + '</span>' +
      more.map(function (t) { return '<span class="g2t">' + esc(t) + '</span>'; }).join('') + '</span>' + (o.price ? '<span class="st-pr' + (o.low ? ' low' : '') + '">' + esc(o.price) + '</span>' : '') + '<span class="st-ck" aria-hidden="true">✓</span></div>';
  }
  // ---------------- 攤位格（S-08）：名字下面一行寫會得到什麼（照引擎、照現在的聲望），要花錢的再一行價錢；收攤寫剩幾個時段
  function low9() { var r = run(); return !!r && r.hp * 2 <= r.maxHp; }   // 聲望剩一半以下：冬瓜茶那一格亮
  function gets9(k) {
    var r = run(), G = ((C().shop12) || {}).gets || {}, st = ST(), tea = ((FAIR().drinks || {}).tea || {});
    if (k === 'snack') { var n = Math.max(0, Math.min(tea.hp | 0, r.maxHp - r.hp)); return n > 0 ? fill(G.snack, { n: n }) : teaWashId(r) ? G.snackWash : G.snackFull; }
    if (k === 'fortune' && AP()) return UA('gets');
    if (k === 'gear' && !NS()) return G.gear0;
    if (k === 'doctor' && CN()) return CN().ui('docGets');                // 片況：沒有「洗」
    if (k === 'gig' && gigLeft9() <= 0) return G.gigFull;                 // 同一個市集裡先逛了別的藍框攤，樂歷滿了：不用走進去才知道
    if (k === 'warehouse' && (E().relicN ? E().relicN(r, C()) : r.relics.length) >= ((E().CFG && E().CFG.relicMax) || 3)) return G.warehouseRec;   // 配件滿了：引擎給的是兩張唱片挑一張（engine warehouse 那一段同一個條件）
    var lx = k === 'promo' ? st.promoLexp || 10 : k === 'home' ? (E().mkHomeLexp ? E().mkHomeLexp(C()) : st.homeLexp || 30) : k === 'studio' ? st.demoLexp || 15 : 0;
    return fill(G[k] || '', { n: lx });
  }
  // 花錢的寫價錢；要用時段、不花錢的寫「不花錢」（v143 試玩：挖寶攤整頁沒說要不要錢，不敢按）；飲料攤有要錢的也有不要錢的＝不寫；不用時段的角落已經寫「免費」
  function cost9(k, free) { var t = mkPrice(k); return k === 'snack' || (k === 'gig' && gigLeft9() <= 0) ? '' : /\$/.test(t) ? t : free ? '' : ['dig', 'fortune', 'promo', 'home', 'consignGet'].indexOf(k) >= 0 ? U('mkNoCost') : ''; }
  function mkTile9(t) {
    var k = t.kind, off = !t.went && !t.can, hot = k === 'snack' && !t.went && !off && low9(), mo = '';
    if (!t.free && !t.went) { try { mo = H.pix(off ? MOON_OFF : MOON, 11, 'st-mpx') || ''; } catch (_) {} mo = '<span class="mo' + (off ? ' off' : '') + '" role="img" aria-label="' + esc(U('mkSlotCost')) + '">' + mo + '</span>'; }
    var c = t.went ? '' : cost9(k, t.free);
    return '<button type="button" class="st-mt' + (t.blue && !(k === 'gig' && gigLeft9() <= 0) ? ' blue' : '') + (k === 'dare' ? ' dare' : '') + (t.free ? ' free' : '') + (t.went ? ' went' : '') + (off ? ' off' : '') + (hot ? ' hot9' : '') + '" data-k="' + esc(k) + '"' +
      (t.went ? ' disabled' : '') + (off ? ' aria-disabled="true"' : '') + '><span class="t9">' + icon(k, 16) + '<span class="nm">' + esc(NM(k)) + '</span></span><span class="get">' + esc(t.went ? U('mkWent') : gets9(k)) + '</span>' +
      (c ? '<span class="pr">' + esc(c) + '</span>' : '') + (t.free && !t.went ? '<span class="fr">' + esc(U('priceFree')) + '</span>' : '') + mo + (t.went ? '<span class="ck" aria-hidden="true">✓</span>' : '') + '</button>';
  }
  function leave9(v) { var t = Q('leave', { n: v.left | 0, m: mt(v.leaveCash) }), i = t.indexOf('（'); return i > 0 ? esc(t.slice(0, i)) + '<span class="lv9">' + esc(t.slice(i)) + '</span>' : esc(t); }
  // 第一次進市集：上一句點掉之後再一句「三個月亮逛三攤…」（等點；這個存檔一次）。那一下直接點進某一攤＝等回到攤位格再講
  function moons9() {
    if (!H.seen || H.seen('mkMoons') || H.autoOn() || (H.hush && H.hush('mkMoons'))) return;
    var tok = S, go = function () {
      after(function () {
        if (S !== tok || !S.mk || !P()) return;
        if (H.saying() || S.phase !== 'grid' || S.sheet) return go();
        var n = P().slots | 0;
        H.seen('mkMoons', true); H.say('o', Q('moons', { z: '零一二三四五六七八九'.charAt(n) || n, n: mt(FAIR().slotCash || 300) }), 2600);
        var el = D.querySelector('.ds-say.owner'); if (el) el.classList.add('ln9');   // 字裡的 \n＝兩句分兩行（錢不要自己掉到下一行）
      }, 200);
    };
    go();
  }
  // 收攤之前：聲望不到六成、冬瓜茶那攤還沒去、還有時段＝問一聲（這一場市集一次）；回 true＝問了
  function teaAsk9(left) {
    var r = run(), v = E().marketView ? E().marketView(r, C()) : null; if (!v || S.teaAsked || !(left > 0) || r.hp * 10 >= r.maxHp * 6) return false;
    var t = v.tiles.filter(function (x) { return x.kind === 'snack'; })[0]; if (!t || t.went || !t.can) return false;
    S.teaAsked = true; S.phase = 'leave';
    if (S.live && S.live.parentNode) S.live.parentNode.removeChild(S.live);
    S.slot.innerHTML = '<div class="st-pick st-mk n9"><div class="st-ask" role="alertdialog" aria-label="' + esc(U('mkLeaveYes')) + '"><p>' + esc(Q('teaAsk', { k: left, hp: r.hp, max: r.maxHp })) + '</p>' +
      '<div class="foot two">' + btn('data-a="leaveYes"', U('mkLeaveYes')) + btn('data-a="leaveTea"', Q('teaGo'), { pri: true }) + '</div></div></div>';
    fitPick('market');
    H.auto(function () { var b = S && S.slot && qs('[data-a=leaveYes]', S.slot); if (b) b.click(); }, 260);
    return true;
  }
  // ---------------- 買唱片（同業調貨、黑膠特賣的唱片頁）
  function buyGrid9(cur, ids) {
    var r = run();
    return gridHTML(ids.map(function (id) {
      var have = r.bag.indexOf(id) >= 0, pr = E().priceOf(C(), id) | 0;
      return pkTile(id, { on: S.pk === id, off: have, cls: have ? 'have' : '', tag: cur.rare === id ? U('rareTag') : '', price: have ? ((S.got9 || {})[id] ? Q('got') : ownedLabel()) : money(pr), low: !have && r.money < pr });
    }).join(''), ids.length > 4 ? 3 : ids.length);
  }
  // ---------------- 賣唱片給他（S-03：老闆送的、櫃裡帶來的不列；一次可以挑好幾張，錢一次算）
  function wall16(id) { return (!!E().wallGot && E().wallGot(run(), id)) || E().tagOf(run(), id) === 'promo'; }   // v16 牆上買的頂點名盤：只賣給老闆（照你付的一半），不寄賣；v18 見本盤也不寄賣（engine 'badConsign'）
  function sellIds9() { var r = run(); return r.bag.filter(function (id) { return card(id) && !E().isGift(r, C(), id) && !E().isSeed(r, C(), id) && E().tagOf(r, id) !== 'promo'; }); }
  function sellRoom9() { return Math.max(0, run().bag.length - keepN()); }   // 還能賣幾張（除了王牌至少留 keepN() 張）
  function sellGrid9() {
    var r = run(), ids = sellIds9(), room = sellRoom9(), min = keepN();
    S.pks = (S.pks || []).filter(function (id) { return ids.indexOf(id) >= 0; }).slice(0, room);
    var note = !ids.length ? Q('sellNone') : room < 1 ? minTx() : Q('sellWho');
    var K = CN(), low = false, grid = ids.length ? gridHTML(ids.map(function (id) {
      var q = E().sellCore(r, C(), id), n = q.earn; if (!q.ok) { q = E().sellCore(Object.assign({}, r, { bag: r.bag.concat(r.bag, r.bag) }), C(), id); n = q.ok ? q.earn : 0; }   // 只剩五張、現在不能賣的時候照寫原價（v143：原本變成 $0）
      if (K && q.low) low = true;                                      // 片況：有雜音的、洗過的壓到 $200（engine sellCore 的 low、cond），格子上寫是哪一種
      return pkTile(id, { own: true, on: S.pks.indexOf(id) >= 0, off: room < 1, price: money(n), sub: K && q.low ? K.ui(K.kind(q.cond) ? 'lowTag' : 'washedTag') : q.ok && q.found ? U('foundTag') : '' });
    }).join(''), 4) : '';
    return '<p class="note st-q9">' + esc(note + (low && room > 0 ? K.ui('sellLow', { n: mt(r.cond.k.sellCap) }) : '')) + '</p>' + grid;
  }
  function sellSum9() { var r = run(); return (S.pks || []).reduce(function (s, id) { var q = E().sellCore(r, C(), id); return s + (q.ok ? q.earn | 0 : 0); }, 0); }
  function sellFoot9(cur) {
    var k = (S.pks || []).length, n = mt(sellSum9()), no = btn('data-a="sellBack"', (C().shopUi && C().shopUi.sellNo) || '算了');
    if (!sellIds9().length || sellRoom9() < 1) return foot9([no]);   // 沒得賣：只留「算了」
    return foot9([no, payBtn(cur, k ? { label: k > 1 ? Q('sellGoN', { k: k, n: n }) : Q('sellGo', { n: n }) } : { label: Q('pickOne'), off: true })]);
  }
  function sell9() {
    var ids = (S.pks || []).slice(), r = run(), m0 = r.money, cur0 = S.cur, fx = [], sold = [];
    if (!ids.length || S.busy) return;
    ids.forEach(function (id) {
      if (E().isGift(r, C(), id) || E().isSeed(r, C(), id)) return;    // 保險：送的、帶來的一張都不會從這裡出去
      var res = H.choose({ type: 'stallAct', act: 'sell', cardId: id });
      if (res && res.ok) { sold.push(id); fx = fx.concat(res.effects || []); } else console.warn('[stalls] sell9', res && res.error, id);
    });
    S.pks = [];
    if (!sold.length) { mkRenderStation(); return; }
    if (r.money !== m0) { try { H.cashRise(m0, r.money); } catch (e) { console.error(e); } }
    mkEffects(fx.filter(function (f) { return f.slot != null; }), cur0);
    T(sold.length > 1 ? Q('soldN', { k: sold.length, n: mt(r.money - m0) }) : fill((C().shopUi || {}).sold || '', { album: card(sold[0]).album, n: mt(r.money - m0) }));
    S.sub = null; S.pk = null;
    try { H.refresh(); } catch (_) {}
    var p2 = P(); if (!p2) return finish(); if (!p2.cur) return mkBackToGrid();
    mkRenderStation(); if (S.sheet) S.sheet.scrollTop = 0;
  }
  // ---------------- 買配件（小物攤、黑膠特賣的器材頁）：滿 3 件＝付的那顆多一行「先賣一件舊的」（按了照舊先問賣哪件）
  function gearNeed9(id) {
    var r = run(), slot = !!(E().isSlotRelic && E().isSlotRelic(C(), id)), full = !slot && (E().relicFull ? E().relicFull(r, C(), id) : r.relics.length >= 3), back = 0, mj = null;
    var need = E().v7On && E().v7On(r, 'c1') && E().relicNeed ? E().relicNeed(r, C(), id) : null;
    if (need && need.major) { mj = need.major; back = E().sellValue(C(), mj) | 0; }
    else if (full) r.relics.forEach(function (x) { var v = E().isSlotRelic && E().isSlotRelic(C(), x) ? 0 : E().sellValue(C(), x) | 0; if (v > back) back = v; });
    return { drop: !!(mj || full), back: back };
  }
  function gearRows9(cur, off) {
    var r = run(), price = ST().gearPrice || 3000;
    return '<div class="st-rrows">' + (cur.relics || []).map(function (id) { return pkRow(id, { on: S.pk === id, off: off, price: money(price), low: r.money + gearNeed9(id).back < price }); }).join('') + '</div>';
  }
  function gearPay9(cur, off) {
    var id = off ? null : S.pk, price = ST().gearPrice || 3000; if (!id) return payFor(cur, null, { none: 'pickItem' });
    var nd = gearNeed9(id); return payFor(cur, price, { back: nd.back, sub: nd.drop ? Q('buyDrop') : '' });
  }
  // 一頁的內容（回 null＝這一攤照舊畫）
  function body9(cur) {
    var back = backBtn(), r = run();
    switch (cur.kind) {
      case 'trade': return S.sub === 'sell' ? sellGrid9() + sellFoot9(cur) : buyGrid9(cur, cur.cards || []) + foot9([back, btn('data-a="sell"', Q('sellOpen')), payFor(cur, S.pk ? E().priceOf(C(), S.pk) : null)]);
      case 'market': return S.sub === 'sell' ? sellGrid9() + sellFoot9(cur) : market9(cur);
      case 'gear': return cur.gacha ? gacha9(cur) : ((cur.relics || []).length ? gearRows9(cur) : '<p class="note">—</p>') + foot9([back, gearPay9(cur)]);
      case 'snack': {
        if ((cur.drinks || []).length > 1) return cups9(cur);
        var one = snackMkBody(cur);                                    // 第一場市集只有免費冬瓜茶：鈕上就寫聲望 +幾，按一下就喝（什麼都不會發生的時候灰著，不讓人白白用掉一個時段）
        if (teaIdle9(cur)) one = one.replace('data-drink="tea"', 'data-drink="tea" disabled');
        else if (firstUse(cur)) one = one.replace(/<\/span><\/button>/, moonTx() + '</span></button>');
        return one;
      }
      case 'doctor': return doctor9(cur);
      case 'fortune': return cur.ap ? appr9(cur) : fortune9(cur);
      case 'warehouse': return (cur.relics || []).length ? '<div class="st-rrows">' + cur.relics.map(function (id) { return pkRow(id, { on: S.pk === id }); }).join('') + '</div>' + foot9([back, payBtn(cur, { label: S.pk ? Q('takeItem') : Q('pickItem'), off: !S.pk })])
        : (CN() ? '<p class="note st-q9">' + esc(allCN('warehouse')) + '</p>' : '') + gridHTML((cur.cards || []).map(function (id) { return pkTile(id, { on: S.pk === id }); }).join(''), (cur.cards || []).length) + foot9([back, payBtn(cur, { label: S.pk ? U('take') : Q('pickOne'), off: !S.pk })]);
      case 'consign': {
        var min = keepN(), full = r.bag.length - 1 < min || !!r.consign, ids = sellIds9().filter(function (id) { return !wall16(id); });
        // 片況：有雜音的、洗過的他不收（engine condWorse）＝灰的、寫「不收」、排到後面；一張都不收＝底下那顆直接寫
        var K = full ? null : CN(), bad = K ? ids.filter(function (id) { return E().condWorse(r, id); }) : []; if (bad.length) ids = ids.filter(function (id) { return bad.indexOf(id) < 0; }).concat(bad);
        var none = !!bad.length && bad.length === ids.length;
        return '<p class="note st-q9">' + esc(r.consign ? U('mkConsignBusy') : full ? minTx() : Q('consignWhy') + (bad.length ? K.ui('noConsign') : '')) + '</p>' + gridHTML(ids.map(function (id) { var no = bad.indexOf(id) >= 0; return pkTile(id, { own: true, on: S.pk === id, off: full || no, sub: no ? K.ui('noTag') : '' }); }).join(''), 4) +
          foot9([back, payBtn(cur, { label: none ? K.ui('consignNone') : S.pk ? Q('consignGo') : Q('pickOne'), off: !S.pk || full })]);
      }
      case 'gig': return '<p class="note st-q9">' + esc(Q('gigWhy')) + '</p>' + gig9(cur) + foot9([back, gigPay9(cur)]);
      case 'promo': return gridHTML((cur.cards || []).map(function (id) { var c = card(id); return c ? H.tileHTML(c, { cls: 'st-c' }) : ''; }).join(''), (cur.cards || []).length) +
        '<p class="note st-q9">' + esc(Q('promoWhy')) + '</p>' + lexpLine(ST().promoLexp || 10) + foot9([back, '<button type="button" class="lb-btn pri st-pay" data-a="ok"><span class="l">' + esc(U('promoOk')) + (firstUse(cur) ? moonTx() : '') + '</span></button>']);
      // 寄賣領回（三張挑一張，挑了就定）、店裡唱盤（挑一張放上去）：一樣點一下是選、再按一次才算
      case 'consignGet': return '<p class="note st-q9">' + esc(allCN('consignGet', U('consignBack'))) + '</p>' + gridHTML((cur.cards || []).map(function (id) { return pkTile(id, { on: S.pk === id, cls: 'gold' }); }).join(''), 3) + foot9([back, payBtn(cur, { label: S.pk ? U('take') : Q('pickOne'), off: !S.pk })]);
      case 'home': return '<p class="note st-q9">' + esc(CN() && CN().ui('home') || U('homePick')) + '</p>' + lexpLine(E().mkHomeLexp ? E().mkHomeLexp(C()) : ST().homeLexp || 30) + gridHTML(r.bag.map(function (id) { return pkTile(id, { own: true, on: S.pk === id }); }).join(''), 4) + foot9([back, payBtn(cur, { label: S.pk ? U('homePut') : Q('pickOne'), off: !S.pk })]);
    }
    return null;
  }
  // ---------------- 門票：加減幾張、底下那顆寫總價；一句做什麼用（拿掉看不懂的「買到剩 $4,000」那顆）
  function gigLeft9() { var r = run(); try { return E().gigRoom ? E().gigRoom(r, C()) : 99; } catch (_) { return 99; } }
  function gigN9() { return Math.max(1, Math.min(S.gigN || 1, Math.max(1, gigLeft9()))); }   // v143：最多買到還能算樂歷的那幾張（原本可以一直加，錢花了、樂歷不算）
  function gig9(cur) {
    var n = S.gigN = gigN9(), G = ST().gig || {}, room = gigLeft9(), per = G.lexp || 20;
    return '<div class="st-gig"><button type="button" class="lb-btn st-step" data-a="gigMinus" aria-label="−"' + (n <= 1 ? ' disabled' : '') + '>−</button><b class="st-gn">' + n + '</b>' +
      '<button type="button" class="lb-btn st-step" data-a="gigPlus" aria-label="+"' + (n >= room ? ' disabled' : '') + '>+</button></div>' +
      '<p class="note st-lx' + (room > 0 ? '' : ' full') + '">' + esc(room > 0 ? Q('gigRoom', { per: per, n: room }) : Q('gigFull')) + '</p>';
  }
  function gigPay9(cur) { var n = gigN9(), pr = E().gigPrice(run(), C(), n), l = U('gigBuy', { k: n, n: mt(pr) }); return gigLeft9() > 0 ? payFor(cur, pr, { label: l }) : payBtn(cur, { label: l, off: true }); }
  // ---------------- 飲料攤三杯：一杯一格（照舊寫會怎樣），點了＝選
  function teaIdle9(cur) { var r = run(); return r.hp >= r.maxHp && !teaWashId(r); }   // 聲望滿、唱片也都不膩：喝了什麼都不會發生
  function cups9(cur) {
    var h = snackCupsBody(cur), i = h.lastIndexOf('<div class="foot st-foot">');
    h = (i >= 0 ? h.slice(0, i) : h).replace(/<button type="button" class="lb-btn st-cup3 k-(\w+)" data-drink="(\w+)"( disabled)?>/g, function (m, k, k2, dis) {
      var d = (cur.drinks || []).filter(function (x) { return x.kind === k; })[0] || {}, gone = k === 'tea' && !!cur.teaDone;
      return '<button type="button" class="lb-btn st-cup3 st-pk k-' + k + (S.pk === k ? ' on' : '') + (gone ? ' off' : '') + (run().money < (d.price | 0) ? ' low' : '') + '" data-pk="' + k + '" aria-pressed="' + (S.pk === k) + '"' + (gone ? ' aria-disabled="true"' : '') + '><span class="st-ck" aria-hidden="true">✓</span>';
    });
    // 杯子窄，說明照意思換行（以前「底氣」跟「+1」被拆成兩行）
    h = h.replace(/<small>([^<]+)<\/small>/g, function (m, t) { return '<small>' + t.replace(/接下來 \d+ 位，?|(?:品味|底氣) \+\d+，?|每位第一次|被剋多扣 \d+|耐聽回滿/g, '<i class="ph12">$&</i>') + '</small>'; });
    var d = (cur.drinks || []).filter(function (x) { return x.kind === S.pk; })[0], pr = d ? d.price | 0 : null;
    if (S.pk === 'tea' && teaIdle9(cur)) return h + foot9([backBtn(), payBtn(cur, { label: Q('teaIdle'), off: true })]);
    return h + foot9([backBtn(), pr === 0 ? payBtn(cur, { label: Q('drink') }) : payFor(cur, pr, { none: 'pickCup', label: Q('drinkN', { n: mt(pr) }) })]);
  }
  // ---------------- 小物攤：左＝配件（點了＝選，底下付錢）、右＝轉蛋機（搖桿上寫著價錢）；投錢之前寫裡面有什麼
  function gacha9(cur) {
    var gs = gachaUi(cur), wait = gs.phase === 'spin' || gs.phase === 'egg', G = FAIR().gacha || {}, off = !!cur.bought || wait;
    if (off) S.pk = null;
    // 搖桿那顆就是付錢的鈕（只有一樣東西，不用先選）：兩行「轉一顆／$1,000」，會用掉時段的也畫小月亮
    var g = cur.gacha || {}, gp = ((g.price || [])[g.n | 0]) | 0;
    var mh = gachaHTML(cur, gs, false).replace(/(data-a="gacha"[^>]*>.*?<\/span><span>)([^<]*)(<\/span><\/button>)/, function (m, a, t, z) { return a + esc(Q('gacha')) + '<span class="ln">' + esc(money(gp)) + (firstUse(cur) ? moonTx() : '') + '</span>' + z; });
    return '<div class="st-gear2"><div class="st-gl">' + ((cur.relics || []).length ? gearRows9(cur, off) : '<p class="note">—</p>') + '</div><div class="st-gacha">' + mh + '</div></div>' +
      (gachaWide(gs) ? '<div class="st-gwide">' + gachaResHTML(gs.eff) + '</div>' : '<p class="note st-gin"><span>' + esc(Q('gachaGood', { n: mt(G.cash | 0) })) + '</span><span>' + esc(Q('gachaBad', { h: G.ouch | 0, a: G.bumpAtk | 0 })) + '</span></p>') +
      foot9([btn('data-a="back"', U('mkBack'), { disabled: wait })].concat(cur.bought || !(cur.relics || []).length ? [] : [gearPay9(cur, off)]), cur.bought && (cur.relics || []).length ? esc(Q('gearOnce')) : '');
  }
  // ---------------- 唱片醫生：上面一列挑唱片 → 清潔墊 → 三件事（洗／重壓／整新）點一件 → 底下那行寫付了會怎樣，再按一次才付
  function wear9(id) { var r = run(), w = r.wear && r.wear[id], W0 = (E().wearCfg ? E().wearCfg(C()) : C().wear) || {}; return { n: w ? w.n | 0 : 0, g: w ? w.g | 0 : 0, G: Math.max(1, W0.grooves | 0 || 5) }; }
  function docStat9(cur, id) {
    var w = wear9(id);
    return [w.n > 0 ? Q('docWorn', { n: w.n }) : w.g > 0 ? Q('docWear', { n: Math.max(1, w.G - w.g) }) : '', plusOf(id) ? Q('docPressed') : (cur.fresh || []).indexOf(id) >= 0 ? Q('docFresh') : ''].filter(Boolean).join('・');
  }
  // 這張做這件事會怎樣：{ fx 付之前那行, price, ok（引擎收不收）, from（會換掉的籤） }
  function docDo9(cur, id, k) {
    var D0 = FAIR().doctor || {}, w = wear9(id), star = D0.star || 1;
    if (k === 'wash') { var inW = (cur.worn || []).indexOf(id) >= 0; return { price: cur.wash | 0, ok: inW, fx: !inW ? Q('washNo') : w.n > 0 ? Q('washFx', { n: w.n, g: w.G }) : Q('washFx0', { g: w.G }), go: 'washGo' }; }
    if (k === 'press') {
      var pl = !!plusOf(id), inF = (cur.fresh || []).indexOf(id) >= 0, room = (cur.pressLeft | 0) > 0;
      return { price: cur.press | 0, ok: !pl && inF && room, fx: pl ? Q('pressDone') : !inF ? Q('pressNo', { k: star }) : !room ? Q('pressMax', { n: D0.pressMax | 0 || 3 }) : CN() ? CN().ui('docPressFx', { k: star }) : Q('pressFx', { k: star }), go: 'pressGo' };
    }
    var inM = mintOn(cur) && cur.mint.indexOf(id) >= 0, left = mintLeft(cur), tg = v8tag(id), nm = v8tagName('mint'), K = CN();
    if (K) {                                                         // 片況：整新會一起洗乾淨——按之前就寫洗到哪一級、再貼平整；整新過的一張只做一次
      var q9 = K.of(id, run()), to = docTo(id), did = ((run().cond.c || {})[id] || {}).m === 1, ok9 = inM && left, w9 = q9 && q9.g !== to, t9 = !ok9 || !w9 ? '' : esc(K.ui(tg === 'mint' ? 'docFxHas' : 'docFx', { from: '\u0001', to: '\u0002', tag: nm, fx: mintFx() })).replace('\u0001', K.stk(q9.g, { cls: 'in' })).replace('\u0002', K.stk(to, { cls: 'in' }));
      return { price: cur.mintPrice | 0, ok: ok9, html: t9, fx: did ? K.ui('docDid') : !inM ? (tg === 'mint' ? Q('mintHas', { tag: nm }) : V8('docMintAce')) : !left ? Q('mintMax', { n: cur.mintMax | 0 }) : Q('mintFx', { tag: nm, fx: mintFx() }), warn: ok9 && tg && tg !== 'mint' ? Q('mintFrom', { from: v8tagName(tg) }) : '', go: 'mintGo' };
    }
    return { price: cur.mintPrice | 0, ok: inM && left, fx: !inM ? (tg === 'mint' ? Q('mintHas', { tag: nm }) : V8('docMintAce')) : !left ? Q('mintMax', { n: cur.mintMax | 0 }) : Q('mintFx', { tag: nm, fx: mintFx() }), warn: inM && left && tg ? Q('mintFrom', { from: v8tagName(tg) }) : '', go: 'mintGo' };
  }
  function doctor9(cur) {
    var ids = docIds(cur), full = (cur.n | 0) >= (cur.max | 0), sel = docSel(cur), r = run(), K = CN();
    var lft = (cur.n | 0) > 0 && !full ? '<small>' + esc(U('mkDocLeft', { n: (cur.max | 0) - (cur.n | 0) })) + '</small>' : '', msg = S.docMsg || lft ? '<p class="st-dmsg m3">' + esc(S.docMsg || '') + lft + '</p>' : '';
    if (!sel) return msg + '<p class="note">' + esc(docNone()) + '</p>' + foot9([backBtn(true)]);
    var c = card(sel), e = effOf(sel) || c, pl = plusOf(sel), tg = v8tag(sel), k = S.docDo || null, d = k ? docDo9(cur, sel, k) : null, ax = k === 'press' && d.ok ? S.docAxis || null : null, st = docStat9(cur, sel);
    var row = ids.length > 1 ? '<div class="st-drow" role="group">' + ids.map(function (id) { return docMini(cur, id, id === sel); }).join('') + '</div>' : '';
    // 選了「重壓」：墊子上那張的三個屬性變成三顆鈕（加哪一種就點哪一種；滿 5 星的灰、寫滿了）
    var axs = '';
    if (k === 'press' && d.ok) {
      var cap = (FAIR().doctor || {}).cap || 5, s1 = (FAIR().doctor || {}).star || 1, base = keptOf(sel) || c;
      axs = '<div class="lb-opts st-dax">' + ['c', 'o', 'h'].map(function (a) { var v = base[a] | 0, off = v >= cap, up9 = Math.min(cap, v + s1) - v; if (K && !off) v = e[a] | 0; return '<button type="button" class="lb-btn st-pk ax-' + a + (ax === a ? ' on' : '') + '" data-axp="' + a + '" aria-pressed="' + (ax === a) + '"' + (off ? ' disabled' : '') + '>' + esc(off ? Q('pressCap', { attr: ZHA(a), a: v }) : Q('pressAx', { attr: ZHA(a), a: v, b: v + up9 })) + '</button>'; }).join('') + '</div>';
    }
    var mat = '<div class="st-mat' + (axs ? ' ax' : '') + '"><span class="cvw">' + H.coverHTML(c, { badge: false, tag: tg }) + (pl ? pressTagHTML() : '') + '</span><div class="tx"><b>' + esc(c.album) + '</b>' +
      (axs || H.starsHTML(e, { cls: 'st-dst', worn: e.wornAxis, pressed: e.pressed, v7: !!keptOf(sel) }) + (K ? '<small>' + docCond(cur, sel) + '</small>' : st ? '<small>' + esc(st) + '</small>' : '')) + '</div></div>';
    var acts = (K ? [['press', 'docPress']] : [['wash', 'docWash'], ['press', 'docPress']]).concat(mintOn(cur) ? [['mint', 'docMint']] : []).map(function (x) {
      var y = docDo9(cur, sel, x[0]);
      return '<button type="button" class="lb-btn st-dbtn st-pk' + (k === x[0] ? ' on' : '') + (y.ok ? r.money < y.price ? ' low' : '' : ' no') + '" data-do="' + x[0] + '" aria-pressed="' + (k === x[0]) + '"><b>' + esc(Q(x[1])) + '</b><small>' + esc(money(y.price)) + '</small><span class="st-ck" aria-hidden="true">✓</span></button>';
    }).join('');
    var can = K ? Math.min(cur.max | 0, Math.min((cur.fresh || []).length, cur.pressLeft | 0) + (mintLeft(cur) && cur.mint.length ? (cur.mintMax | 0) - (cur.mintN | 0) : 0)) : cur.max | 0;   // 片況：沒有「洗」，常常只剩整新一件能做＝不要寫能做 2 件
    var many = !(cur.n | 0) && can > 1;                               // 一次能做幾件，一進來就寫（v143 試玩：做完一件才冒出「這一次還能做 1 件事」，有人先走了）
    var pay = !k ? payBtn(cur, { label: many ? Q('docPickN', { n: can }) : Q('docPick'), off: true }) : !d.ok || full ? payBtn(cur, { label: Q(d.go, { n: mt(d.price) }), off: true }) :
      r.money < d.price ? payFor(cur, d.price) : k === 'press' && !ax ? payBtn(cur, { label: Q('pressPick'), off: true }) : payBtn(cur, { label: Q(d.go, { n: mt(d.price) }) });
    return msg + row + mat + '<div class="st-dact' + (mintOn(cur) && !K ? ' three' : '') + '">' + acts + '</div>' + foot9([lft ? btn('data-a="back"', Q('docLeave', { n: (cur.max | 0) - (cur.n | 0) })) : backBtn(), pay], d ? (d.html || esc(d.fx)) + (d.warn ? '<b class="wn9">' + esc(d.warn) + '</b>' : '') : '');
  }
  // ---------------- 算命：翻完停住；「再翻一張（$n）」按了才出下一題（題庫抓不到＝按了直接翻），「不用了」＝回攤位
  function fortune9(cur) {
    var n = cur.n | 0, N = (cur.order || []).length; if (n >= N) return null;
    if (S.flipAsk && moodReady()) return moodAskBody(cur, n);
    var h = '<div class="st-slips">'; for (var i = 0; i < N; i++) { var sl = (cur.slips || [])[i]; h += sl ? slipHTML(sl, S.fresh === i) : '<div class="st-slip down"><span class="st-sleeve back" aria-hidden="true"><i class="rec"></i></span><div class="tx"><span class="q">？</span></div></div>'; }
    var pr = ((cur.price || [])[n]) | 0, O = FAIR().fortune || {};
    return h + '</div>' + foot9([btn('data-a="back"', Q('flipNo')), pr > 0 ? payFor(cur, pr, { label: Q('flipMore', { n: mt(pr) }) }) : payBtn(cur, { label: Q('flipMoreFree') })], esc(n === 2 && O.omen > 0 ? Q('flipOmen', { n: O.omenAtk | 0 }) : Q('flipWhy')));
  }
  // ---------------- v16 鑑定攤：挑一張（第 1 張不花錢）→ 他拿放大鏡看內圈刻字、說出兩樣 → 挑一樣貼上去 → 停住看貼好的樣子（還能再看一張）
  function apFx9(k) { var r = run(), t = null; try { t = E().v8TagInfo ? E().v8TagInfo(r, C(), k, { plain: true }) : null; } catch (e) { console.error(e); } return t && t.fx || ''; }
  function apPay9(cur, o) { var A = cur.ap, pr = A.price[A.n]; return pr > 0 ? payFor(cur, pr, { label: UA('more', { n: mt(pr) }) }) : payBtn(cur, { label: UA('go') }); }
  function appr9(cur) {
    var A = cur.ap, r = run();
    if (A.id) {
      var c = card(A.id), fx = S.apFx === A.id && !still9() && !H.autoOn(); S.apFx = null;
      return '<div class="st-ap' + (fx ? ' go' : '') + '"><span class="dk" aria-hidden="true"><i class="lb"></i><i class="rg"></i><i class="ln"></i></span><span class="cv">' + H.coverHTML(c, { badge: false, tag: A.was }) + '</span>' +
          '<div class="tx"><b>' + esc(c.album) + '</b><small>' + esc(c.artist) + '</small>' + (A.was ? '<small class="nw9">' + esc(UA('now', { t: v8tagName(A.was) })) + '</small>' : '') + '</div></div>' +
        '<div class="st-apo' + (fx ? ' go' : '') + '" role="group">' + A.opts.map(function (k, i) {
          return '<button type="button" class="st-apk st-pk' + (S.pk === k ? ' on' : '') + '" data-pk="' + k + '" aria-pressed="' + (S.pk === k) + '" style="--i:' + i + '"><span class="v8t ' + k + '">' + esc(v8tagName(k)) + '</span><span class="rd">「' + esc((((C().v16 || {}).ui || {}).ap || {}).read[k]) + '」</span><span class="fx">' + esc(apFx9(k)) + '</span><span class="st-ck" aria-hidden="true">✓</span></button>';
        }).join('') + '</div>' +
        foot9((A.was ? [btn('data-a="apKeep"', UA('keep', { t: v8tagName(A.was) }))] : []).concat([payBtn(cur, S.pk ? { label: UA('stick', { t: v8tagName(S.pk) }) } : { label: UA('pick'), off: true })]));
    }
    if (S.apGot) return apGot9(cur, false);
    var ids = E().apList(r, C());
    if (!ids.length) return '<p class="note st-q9">' + esc(UA('none')) + '</p>' + foot9([backBtn(true)]);
    if (S.pk && ids.indexOf(S.pk) < 0) S.pk = null;
    return '<p class="note st-q9">' + esc(UA('why')) + '</p>' + gridHTML(ids.map(function (id) { return pkTile(id, { own: true, on: S.pk === id }); }).join(''), 4) +
      foot9([backBtn(), S.pk ? apPay9(cur) : payBtn(cur, { label: Q('pickOne'), off: true })]);
  }
  function still9() { var a = A(); return a.rm || a.fast || a.k > 1; }   // 減少動態、動畫加速、?fast=1：不演
  function apGot9(cur, hold) {
    var g = S.apGot, c = g && card(g.id), k = g && (g.k || g.from), A1 = cur.ap; if (!c) return foot9([hold ? holdBtn() : backBtn(true)]);
    var pop = !g.shown && !!g.k && !still9(); g.shown = 1;
    return '<div class="st-ap got' + (pop ? ' pop' : '') + '"><span class="cv">' + H.coverHTML(c, Object.assign({ badge: false, tag: k }, k === 'seal' && E().condOf(run(), g.id) ? { cnd: E().condOf(run(), g.id).g } : null)) + '</span><div class="tx"><b>' + esc(c.album) + '</b><strong class="' + k + '">' + esc(UA(g.k ? 'got' : 'kept', { t: v8tagName(k) })) + '</strong><small>' + esc(apFx9(k)) + '</small></div></div>' +
      foot9(hold ? [holdBtn()] : [backBtn(), btn('data-a="apMore"', A1.price[A1.n] > 0 ? UA('more', { n: mt(A1.price[A1.n]) }) : UA('more0'), { pri: true, cls: 'st-pay', disabled: run().money < A1.price[A1.n] })]);
  }
  // 黑膠特賣：四個分頁；分頁那列黏在上面、面板高度取這一攤看過最高的那一頁（切分頁不會跳）
  function market9(cur) {
    var tabs = (WC().ui || {}).marketTabs || [], t = S.tab | 0, B = (ST().market || {}).bag || {}, open = bagOpen(cur), sold = (cur.bags | 0) >= (B.max || 1), pay = '', h = '';
    if (t === 0) { h = buyGrid9(cur, cur.cards || []); pay = payFor(cur, S.pk ? E().priceOf(C(), S.pk) : null); }
    else if (t === 1) { h = (cur.relics || []).length ? gearRows9(cur) : '<p class="note">—</p>'; pay = gearPay9(cur); }
    else if (t === 2) { h = '<p class="note st-q9">' + esc(Q('gigWhy')) + '</p>' + gig9(cur); pay = gigPay9(cur); }
    else if (open) { h = '<p class="note st-bagnote">' + esc(U('bagPick')) + '</p>' + gridHTML(cur.bag.map(function (id) { return pkTile(id, { on: S.pk === id, cls: cur.bagApex === id ? 'gold' : '', price: '' }); }).join(''), cur.bag.length); pay = payBtn(cur, { label: S.pk ? U('take') : Q('pickOne'), off: !S.pk }); }
    else { h = '<div class="st-bag"><p class="note">' + esc(U('bagNote', { k: B.n || 3, m: B.max || 1 })) + '</p></div>'; pay = sold ? payBtn(cur, { label: U('bagSold'), off: true }) : payFor(cur, B.price || 2500, { label: U('bagBuy', { n: mt(B.price || 2500) }) }); }
    return '<div class="lb-filters st-tabs" role="tablist">' + tabs.map(function (x, i) { return '<button type="button" class="lb-btn' + (i === t ? ' on' : '') + '" role="tab" aria-selected="' + (i === t) + '" data-tab="' + i + '"' + (open && i !== 3 ? ' disabled' : '') + '>' + esc(x) + '</button>'; }).join('') + '</div>' + h +
      foot9([btn('data-a="done"', open ? U('bagFirst') : U('mkBack'), { disabled: open })].concat(open ? [] : [btn('data-a="sell"', Q('sellOpen'))], pay ? [pay] : []));
  }
  // ---------------- 挖寶翻牌（S-09）：抖兩下 → 翻過去 → 停半拍、叮、放那張的音樂 → 蓋「收進背包了」；點一下直接翻完；動畫加速、減少動態＝直接翻開
  function at9(fx, t, fn) { var k = A().k; after(function () { if (S && (S.digFx === fx || S.rec === fx) && !fx.done) fn(); }, Math.round(t / k)); }
  function digReveal9(cur, i) {
    var a = A(), gold = cur.gold === cur.cards[i], c = card(cur.cards[i]), fx = S.digFx = { i: i, gold: gold, done: !!(a.fast || a.rm || H.autoOn()) };
    mkRenderStation();
    var song = function () { try { H.play(c); } catch (e) { console.error(e); } };
    if (fx.done) { sfx(gold ? 'ding' : 'flip'); song(); return; }
    sfx('tick'); at9(fx, 210, function () { sfx('tick'); }); at9(fx, 440, function () { sfx('flip'); });
    at9(fx, 900, function () { sfx(gold ? 'ding' : 'pop'); song(); });
    at9(fx, 1500, function () { sfx('pocket'); fx.done = true; mkRenderStation(); });
  }
  function digFx9(cur) {
    var fx = S.digFx;
    return gridHTML(cur.cards.map(function (id, i) {
      var c = card(id); if (!c) return ''; if (i !== fx.i) return blindTile(cur, i, fx.i);
      return H.tileHTML(c, { cls: 'st-c st-got st-rev' + (fx.gold ? ' gold' : ''), info: false, data: 'data-k="' + i + '"', extra: '<span class="st-rvb st-down ax-' + E().topAttr(c) + (fx.gold ? ' gold' : '') + '" aria-hidden="true"><span class="st-back"><i class="rec"></i></span></span>' });
    }).join(''), cur.cards.length);
  }
  // 點一下直接做完（挖寶在翻、錄音室在錄）；回 true＝這一下吃掉了
  function skip9() {
    var fx = S.hold.kind === 'dig' ? S.digFx : S.hold.kind === 'studio' ? S.rec : null; if (!fx || fx.done) return false;
    fx.done = true;
    if (S.hold.kind === 'dig') { sfx(fx.gold ? 'ding' : 'pocket'); try { H.play(card(S.hold.cards[fx.i])); } catch (e) { console.error(e); } } else sfx('ding');
    mkRenderStation(); return true;
  }
  // ---------------- 錄音室（S-09）：兩秒的小演出——你的小人對著麥克風、音符飄出來、樂歷條往前跑；做完停住寫錄到什麼
  function lex9() { var L = null; try { L = H.lexpNow ? H.lexpNow() : null; } catch (_) {} return L ? { lv: L.level | 0, p: L.need > 0 ? Math.max(0, Math.min(100, Math.round(L.into * 100 / L.need))) : 100 } : null; }
  function studio9(cur) {
    var b = lex9(), res = H.choose({ type: 'stallAct', act: 'ok' });
    if (!res || !res.ok) { console.warn('[stalls] studio9', res && res.error); return mkBackToGrid(); }
    var a = A(), n = 0; (res.effects || []).forEach(function (f) { n += f.lexp | 0; if (f.slot != null) S.drop = f.slot; });
    try { H.refresh(); } catch (_) {}
    if (!P()) return finish();
    S.hold = cur; S.cur = null; S.phase = 'hold';
    var fx = S.rec = { n: n, b: b, a: lex9(), done: !!(a.fast || a.rm) };
    lightUp([isleOf('studio')].filter(Boolean));
    mkRenderStation(true);
    if (fx.done) { sfx('ding'); return; }
    [['c', 150], ['o', 650], ['c', 1150]].forEach(function (x) { at9(fx, x[1], function () { sfx('chime', { attr: x[0] }); }); });
    at9(fx, 2000, function () { fx.done = true; sfx('ding'); mkRenderStation(); });
  }
  function studioHold9() {
    var R = S.rec || {}, on = !R.done, av = '', mic = ''; try { av = H.avatar ? H.avatar(84) || '' : ''; mic = H.pix(ICON.studio, 48, 'st-mic') || ''; } catch (_) {}
    var L = R.a, B = R.b || R.a, up = !!(L && B && L.lv > B.lv), p1 = up && on ? 100 : L ? L.p : 0;
    return '<div class="st-rec' + (on ? ' on' : '') + '"><span class="av" aria-hidden="true">' + av + '</span><span class="mic" aria-hidden="true">' + mic + '</span>' + (on ? '<span class="nt" aria-hidden="true"><i>♪</i><i>♫</i><i>♪</i><i>♫</i></span>' : '') +
      '<span class="lp"><i aria-hidden="true"></i>' + esc(on ? Q('recNow') : 'demo') + '</span></div>' +
      (L ? '<div class="st-lbar"><span>' + esc(U('priceLexp')) + ' Lv ' + (on ? B.lv : L.lv) + '</span><span class="bar"><i class="' + (on ? 'run' : '') + '" style="--p0:' + (up && !on ? 0 : B.p) + '%;--p1:' + p1 + '%"></i></span></div>' : '') +
      '<p class="st-recgot"' + (on ? ' style="visibility:hidden"' : '') + '>' + esc(Q('recGot', { n: R.n | 0 })) + '</p><div class="foot st-foot"><div class="st-btns n1' + (on ? ' wait' : '') + '">' + holdBtn() + '</div></div>';
  }
  // 選／取消（只換那一格與底下那排，不整頁重畫：封面不閃、捲到哪留在哪）
  function pick9(x) {
    var id = x.getAttribute('data-pk'), off = x.getAttribute('aria-disabled') === 'true', cur = S.cur;
    if (off || S.busy) return;
    if (S.sub === 'sell') {
      var i = (S.pks = S.pks || []).indexOf(id);
      if (i >= 0) S.pks.splice(i, 1);
      else if (S.pks.length >= sellRoom9()) { sfx('tick'); T(minTx()); return; }
      else S.pks.push(id);
      sfx(i >= 0 ? 'tick' : 'select');
    } else { S.pk = S.pk === id ? null : id; sfx(S.pk ? 'select' : 'tick'); }
    sync9(cur);
  }
  function sync9(cur) {
    if (!S.sheet) return;
    var on = S.sub === 'sell' ? S.pks || [] : S.pk ? [S.pk] : [];
    qsa('[data-pk]', S.sheet).forEach(function (x) { var y = on.indexOf(x.getAttribute('data-pk')) >= 0; x.classList.toggle('on', y); x.setAttribute('aria-pressed', y ? 'true' : 'false'); });
    var d = D.createElement('div'); d.innerHTML = mkBodyHTML(cur);
    [].concat(qsa('.st-foot', d)).forEach(function (f, i) { var old = qsa('.st-foot', S.sheet)[i]; if (old) old.parentNode.replaceChild(f, old); });
  }
  function key9(e) { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.hasAttribute && e.target.hasAttribute('data-pk') && S && S.cur && !S.hold) { e.preventDefault(); pick9(e.target); } }
  // 底下那排的鈕；回 true＝這裡處理掉了
  function act9(cur, a) {
    if (cur.ap && a === 'apMore') { sfx('tick'); S.apGot = null; mkRenderStation(); if (S.sheet) S.sheet.scrollTop = 0; return true; }
    if (cur.ap && a === 'apKeep') { mkAct({ type: 'stallAct', act: 'apprPick', k: null }); return true; }
    if (a === 'back' && cur.kind === 'fortune' && S.flipAsk) { sfx('tick'); S.flipAsk = false; mkRenderStation(); return true; }   // 第二、三題那頁的「不用了」＝回到翻開的那幾張，不離開
    if (a !== 'pay9') return false;
    var X = function (o) { return Object.assign({ type: 'stallAct' }, o); }, id = S.pk, t = S.tab | 0;
    if (S.sub === 'sell') { sell9(); return true; }
    if (cur.ap) { if (id) mkAct(X(cur.ap.id ? { act: 'apprPick', k: id } : { act: 'appr', cardId: id })); return true; }
    if (cur.kind === 'fortune') { if (moodReady() && !H.autoOn()) { sfx('select'); S.flipAsk = true; mkRenderStation(); } else mkAct(X({ act: 'flip' })); return true; }
    if (cur.kind === 'doctor') {
      var did = docSel(cur), k = S.docDo, ax = S.docAxis;
      if (k === 'wash') mkAct(X({ act: 'wash', cardId: did })); else if (k === 'mint') mkAct(X({ act: 'mint', cardId: did })); else if (k === 'press' && ax) mkAct(X({ act: 'press', cardId: did, attr: ax }));
      return true;
    }
    if (cur.kind === 'gig' || (cur.kind === 'market' && t === 2)) { mkAct(X({ act: 'tickets', n: gigN9() })); return true; }
    if (cur.kind === 'gear' && id) { buyRelic(id); return true; }
    if (cur.kind === 'snack' && id) { mkAct(X({ act: 'drink', kind: id })); return true; }
    if (cur.kind === 'warehouse' && id) { if ((cur.relics || []).length) freeRelic(id, mkAct); else mkAct(X({ act: 'take', cardId: id })); return true; }
    if (cur.kind === 'consign' && id) { mkAct(X({ act: 'consign', cardId: id })); return true; }
    if (cur.kind === 'consignGet' && id) { mkAct(X({ act: 'take', cardId: id })); return true; }
    if (cur.kind === 'home' && id) { mkAct(X({ act: 'ok', cardId: id })); return true; }
    if ((cur.kind === 'trade' || (cur.kind === 'market' && t === 0)) && id) mkAct(X({ act: 'buy', cardId: id }));
    else if (cur.kind === 'market' && t === 1 && id) buyRelic(id);
    else if (cur.kind === 'market' && t === 3) { if (bagOpen(cur)) { if (id) mkAct(X({ act: 'bagTake', cardId: id })); } else mkAct(X({ act: 'bag' })); }
    return true;
  }
  // 做完一件事：選取清掉；買到的那張記起來（格子寫「收進背包了」）＋一句吐司
  function did9(ch, res, cur0) {
    S.pk = null; S.docDo = null; S.docAxis = null; S.flipAsk = false;
    if (ch.act === 'consign' && card(ch.cardId)) T(Q('consigned', { album: card(ch.cardId).album }));
    var got9 = card(ch.cardId), k9 = (cur0 || {}).kind;                 // v143：不花錢拿的（倉庫、福袋、寄賣領回）、放上唱盤的＝講一句是哪一張
    if (got9 && (ch.act === 'bagTake' || (ch.act === 'take' && (k9 === 'warehouse' || k9 === 'consignGet')))) T(Q('gotRec', { album: got9.album }));
    if (got9 && k9 === 'home' && ch.act === 'ok') T(Q('homeDone', { album: got9.album }), 'gold');
    if (ch.act !== 'buy' && ch.act !== 'bagTake') return;
    (S.got9 = S.got9 || {})[ch.cardId] = 1;
    var pr = 0; (res.effects || []).forEach(function (f) { pr += f.spend | 0; });
    var c = card(ch.cardId); if (c && pr) T(fill((C().shopUi || {}).bought || '', { album: c.album, n: mt(pr) }));
  }

  W.DipLabStalls = {
    configure: function (host) {
      H = host || null;
      // 第 I 波 I-3a 施工期間：?market=1＝市集模式試玩、?market=0＝C 波二選一（＝sim --market on|off；只改 content 的開關，之後一切照 pending.mode）
      try { var m = /[?&]market=([01])(?:&|$)/.exec(W.location.search || ''), st = H && H.content && H.content.waveC && H.content.waveC.stall; if (m && st) st.mode = m[1] === '1' ? 'market' : 'pick'; } catch (_) {}
      // 第 I 波 I-3b 施工期間：?newstalls=1＝唱片醫生、熱美式／高粱、轉蛋機一起開（＝sim --newstalls on；只改 content 的開關 fair.newStalls）；?newstalls=0＝關。
      //   ?mood=0＝算命攤不接心情題庫（＝題庫抓不到：照 I-3a 翻籤；e2e 測 I-3a 那條路用）
      try { var ns = /[?&]newstalls=([01])(?:&|$)/.exec(W.location.search || ''), fa = H && H.content && H.content.waveC && H.content.waveC.stall && H.content.waveC.stall.fair; if (ns && fa) fa.newStalls = ns[1] === '1'; } catch (_) {}
      try { if (/[?&]mood=0(?:&|$)/.test(W.location.search || '')) MOOD.off = true; } catch (_) {}
    },
    night: night, busy: busy, state: state, cpPick: cpPick, draft: draft, isle: isle, station: station,
    // 測試：底部那塊的鈕（e2e 用真點；這裡只給測試讀狀態）
    _icons: ICON, _soft: softBr,
    // v16 店裡的「！」老闆問你一題（events.js）：同一份題庫、同一份快取；mood()＝{ quiz, bank, st }（抓不到＝quiz null）
    moodLoad: function () { return moodLoad().then(function (q) { return q && MOOD.pb ? MOOD.pb.then(function () { return q; }) : q; }); }, mood: function () { return MOOD; }
  };
})();

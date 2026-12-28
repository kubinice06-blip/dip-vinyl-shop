/* game-lab/ui.js：品味對決 v4：外殼與所有非對決畫面。SPEC-v3 §9、§10.5；v4＝SPEC-v4 §2.5.2–§2.5.7（B2）：
 *   逐句執行器（beat runner：步驟依序、點一下只快轉正在做的那一步、▼ 在動作做完才亮、⏩ 快轉到下一個選擇）、
 *   v4 劇本（content.js C.script：原版 25 句（第一句 11-10 改成開頭旁白 C.intro）＋店主改的句子；猜歌、挑王牌、老闆翻箱、特價區三張、八張入袋、後走道嗆聲、兩顆接受對決）、
 *   每個人都用走的（劇情裡不瞬移；翻箱在箱子前）、序章藏起熟客、存檔 v5（錢、這一輪的貨、聲望與等級）、經濟介面接點（DipLabEcon，econ.js）。
 *
 * 版面：#app ＝ #top（32px 頂欄）＋ #stage（常駐像素店舞台，整個 session 只 mount 一次）＋ #panel（每個畫面的面板）。
 *   go(screen) 只做三件事：換 #top、stage.camera(鏡頭)＋擺小人、換 #panel。舞台不重建，所以門、雨、正在放的唱片、店裡的人都連續。
 * 無限試煉（v5，店主 11-12；SPEC 無限試煉 §0）：標題（像素店）→ 序章劇本（店主定稿句）→ 猜歌／挑王牌 → 教學對決 → 收尾（掉出來的盤、發燒配件三選一）
 *   → 來客（這一輪五顆頭像：第 n 位、一般 3、菁英、傳說藏家）→ 對決（無縫推近；黑條只蓋在舞台上）→ 贏了挑他一張唱片（菁英／藏家：唱片或配件）
 *   → 升級三選一（有升級才有）→ 下一位 → 傳說藏家（打倒＝他的王牌收進唱片櫃）→ 下一輪新面孔 → …打到輸為止 → 結算（走到第幾位、最多連贏、收了幾張）→ 再挑戰一趟。
 *   沒有時間、沒有打烊；頂欄只寫「第 n 位」。聲望帶到下一場、打贏回 3；老闆說情每輪一次（輸了重打同一位）；
 *   架上唱片每位客人之間從這一輪的「一檔貨」換一批、打完藏家整檔換新（第 B 波 SPEC-B §3）；櫃檯配件、特價箱每輪。
 * 對決交給 duel.js（DipLabDuel.mount 在 #panel 裡）；規則全在 engine.js（newRun／startFight／finishFight／choose）。
 * 唱片資訊：cardinfo.js（DipLabCardInfo.open）。畫面上每一張封面點一下就開。
 * 規則：
 *  - 只寫 localStorage 'dipGameLab_v1'（存檔版本 7；另有小鍵 .bringKey、今日推薦 .daily、升級前備份 .bak6；v4 存檔照 §1 裁定 12 遷移：留唱片櫃、偏好、小人、配件，丟掉一晚的 run；更舊的安全丟掉）；不用 Firebase；不 DipPlayer.mount。
 *  - 從唱片櫃挑牌開局（店主 11-13；SPEC 從唱片櫃挑牌開局）：唱片櫃分「擁有」（save.shelf[id].own＋src：'gift' 老闆送的／'run' 一趟留一張（店內取得金框）／'boss' 藏家王牌）
 *    與「認識」（照舊）；第二趟起老闆那句說完、走去特價箱之前挑種子（最多 3 張）；打贏客人領獎前念掉落旁白（C.script.drop）；結算「這一趟帶走一張」。
 *    存檔 v5 → v6：原本的唱片櫃都留成「認識」；挑過的王牌那幾組送的四張、打倒藏家拿到的王牌算擁有（migrate5）。
 *  - 整支包在 IIFE 裡，只掛 window.DipLabUI（＋?debug=1 的 window.__lab；v6 試玩捷徑（預覽站、?try=1）也掛）。
 *  - UI 不算傷害、不讀 intent：所有數字都來自 DipLabEngine。
 *  - 浮層（泡泡、章、飛卡、吐司、標題牌）pointer-events:none；只有面板、彈窗、教學遮罩、藏家登場卡吃點擊。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var E = null, C = null;
  var KEY = 'dipGameLab_v1';
  var SAVE_V = 8;                                   // v2 是 1、v3 是 3、v4 是 4（一晚版）；v5＝無限試煉：v4 遷移（丟 run、nights → runs、best → 最遠），更舊的整份丟掉（只留聲音偏好與小人）
                                                    // v8＝第 C 波（SPEC-C §2.4）：只改版號（舊分頁讀到 stall／draft 的 pending 會判壞丟整趟；升版後舊頁 s.v > SAVE_V＝唯讀），升級前原字串留 .bak7
                                                    // v6＝從唱片櫃挑牌開局：唱片櫃多「擁有」（own／src）；v5 → v6 照裁定 10 遷移（migrate5），v4 先遷到 v5 再接著遷
                                                    // v7＝卡片 id 改主站 catalogId（SPEC-B §2）：v4–v6 先 migrateIds 再照舊 migrate4／5
  var QS = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { QS[k] = v; }); } catch (_) {}
  var DEBUG = QS.debug === '1';
  // v7（dev/v7/SPEC.md §1）：網址 ?v7=0 全關、?v7=a1,a2 只開列出的、?v7=all 全開（engine v7Parse 解析）；沒帶＝null＝照 content C.v7。只在開新的一趟時傳進 newRun，進行中的那一趟照它自己的快照
  var V7Q = QS.v7 != null ? QS.v7 : null;
  // v8（dev/v8/SPEC.md §1）：網址 ?v8=0 全關、?v8=tag,blind 只開列出的、?v8=all 全開（engine v8Parse 解析）；沒帶＝null＝照 content C.v8。只在開新的一趟時傳進 newRun，進行中的那一趟照它自己的快照
  var V8Q = QS.v8 != null ? QS.v8 : null;
  // v9（dev/v9/SPEC.md 總則 4）：網址 ?v9=0 全關、?v9=duel.raise,tal 只開列出的（名字帶命名空間；只寫 duel＝那一整塊）、?v9=all 全開（engine v9Parse 解析）；沒帶＝null＝照 content C.v9。只在開新的一趟時傳進 newRun，進行中的那一趟照它自己的快照
  var V9Q = QS.v9 != null ? QS.v9 : null;
  // 片況（dev/v13/SPEC-cond.md；2026-12-24）：網址 ?cond=0＝新開的這一趟不要片況、照舊用聽膩；沒帶＝null＝照 content C.cond。進行中的那一趟照它自己的快照（run.cond）
  var CONDQ = QS.cond != null ? QS.cond : null;
  // v15（dev/v15/SPEC.md §0）：網址 ?v15=0＝新開的這一趟不要（片況舊數字、沒有對手之間的獎勵與新的結算）；沒帶＝null＝照 content C.v15。進行中的那一趟照它自己的快照（run.v15）
  var V15Q = QS.v15 != null ? QS.v15 : null;
  // v16（dev/v16/SPEC.md §0）：網址 ?v16=0＝新開的這一趟不要（開打前畫面、店裡的「！」、牆上的名盤、鑑定攤）；?v16=up,ev＝只開那幾塊；沒帶＝照 content C.v16。進行中的那一趟照它自己的快照（run.v16）；改版前開的（v15 有、v16 沒有）讀檔時換成現在的（fixRun）
  var V16Q = QS.v16 != null ? QS.v16 : null;
  var V18Q = QS.v18 != null ? QS.v18 : null;                          // v18 標籤、配件、店長私藏釋出（?v18=0 關；沒帶＝照 C.v18）
  var V17Q = QS.v17 != null ? QS.v17 : null;                          // v17 每場中間（?v17=0 關；?v17=sup,cat 只開哪幾塊；沒帶＝照 C.v17）
  // v6 試玩捷徑（店主 11-28）：預覽站（*.pages.dev）或本機網址帶 ?try=1 才有左上角「試玩」小鈕（?try=0 關）；正式站 dipvinyl.tw 帶 ?try=1 也看不到、不動存檔（tryKit）
  var TRY = QS['try'] !== '0' && (function () { try { var h = W.location.hostname || ''; return /\.pages\.dev$/i.test(h) || (QS['try'] === '1' && !/(^|\.)dipvinyl\.tw$/i.test(h)); } catch (_) { return false; } })();
  var FAST = QS.fast === '1';
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' }, ZH1 = { c: '經', o: '冷', h: '硬' };
  var ATTRS = ['c', 'o', 'h'];
  var TIERS = ['hall', 'pearl', 'heresy'];

  // ======================================================================= 小工具
  function FX() { return W.DipLabFx || null; }
  function CI() { return W.DipLabCardInfo || null; }
  function TUT() { return W.DipLabTut || null; }
  function DUEL() { return W.DipLabDuel || null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  // 屬性選擇器的值（catalogId 可能有 "；SPEC-B §1.6）
  function cssEsc(s) { s = String(s == null ? '' : s); return W.CSS && CSS.escape ? CSS.escape(s) : s.replace(/["\\]/g, '\\$&'); }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function qs(sel, root) { return (root || D).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
  function now() { return Date.now(); }
  function speed() { return FAST ? 4 : (save && save.settings && save.settings.fastAnim ? 2 : 1); }
  // 對話不自動跳（12-10 店主試玩回饋六）：老闆、客人說的字與旁白，真玩家一律等點（▼），不用計時器收掉或換下一句。
  //   selfGo()＝照舊自己走的兩種情況：自動遊玩（__lab.autoplay／UI.auto：自己點掉）、?fast=1（測試用的加速；跟「揭曉後停住等點」同一個例外）
  function selfGo() { return !!UI.auto || FAST; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms / speed())); }); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pickR(a) { return a[rnd(a.length)]; }
  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function card(id) { return w16c((C && id && C.cards[id]) || null); }
  // v16 牆上的頂點名盤：這一趟牆上掛的、買過的那幾張不是王牌（engine wallCard 拿掉 tier、多一個 wall）。別的卡、沒有這一套的一趟＝原卡，一個字都不變
  function w16c(c) { return c && c.tier && E && E.wallIs && save && save.run && E.wallIs(save.run, c.id) ? E.wallCard(C, c.id) : c; }
  function sfx(n, o) { var f = FX(); if (f && f.sfx) try { f.sfx(n, o); } catch (e) { console.error(e); } }
  function stopEv(e) { if (e) e.stopPropagation(); }
  function rm() { var f = FX(); try { return !!(f && f.reducedMotion && f.reducedMotion()); } catch (_) { return false; } }
  function soundOn() { var f = FX(); try { return !!(f && f.soundOn && f.soundOn()); } catch (_) { return false; } }
  function line(k, sub) { var L = C && C.shopLines; var v = L && L[k]; if (sub != null && v && typeof v === 'object' && !Array.isArray(v)) v = v[sub]; return typeof v === 'string' ? v : ''; }
  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function seedKey() { return UI.seedOverride || (QS.seed ? String(QS.seed) : todayKey()); }
  function fill(s, o) { return String(s || '').replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  // 無限試煉的畫面字（content.js C.trial.ui；{x} 由這裡代入）
  function TU(k, o) { var U = (C && C.trial && C.trial.ui) || {}; return fill(U[k] || '', o); }
  // v143 S 線（一趟的流程；C.flow.ui）：只有新牌桌（ace10）給字，?v9=0／?apex=0＝空字串 → 叫的人照舊用原本那一句。flowT＝整塊（物件、陣列）
  function flowT(k) { var U = C && C.flow && C.flow.ui; return U && ace10() ? U[k] || null : null; }
  function FLU(k, o) { var t = flowT(k); return typeof t === 'string' ? fill(t, o) : ''; }
  // 提示刪減（店主 2026-12-26「整體不用這麼多提示」）：自動跳出來教你怎麼做的話，只出 C.quiet.keep 那幾則；其他一律不出（不記看過，開關關掉就回來）。
  //   點了才說的（點老闆、點封套、？規則頁）照舊。?hints=1＝舊的全部照出（舊測試用）
  function hush(k) { var Q = C && C.quiet; if (Q && Q.on && QS.hints === '1') Q.on = false; return !!(Q && Q.on) && (Q.keep || []).indexOf(k) < 0; }   // 其他檔直接讀 content.quiet.on（?hints=1 第一次問就關掉）
  function seenQ(k) { return !!(save && save.seen && save.seen[k]) || hush(k); }
  // 第 C 波畫面字（C.waveC.ui）：{n} 是錢就先 moneyText（${n} 的 $ 是字面錢號）
  function WU(k, o) { var U = (C && C.waveC && C.waveC.ui) || {}; return fill(U[k] || '', o); }
  // v7 畫面第三段（dev/v7/ui/PLAN.md §0-1）：一律照這一趟的快照（run.v7.rules），不照 content 的開關。序章那一趟、舊存檔、?v7=0＝沒有快照＝每一條都是 false＝舊畫面一行不改。
  //   v7r(r, 'a3')＝這一趟有沒有開這一條；V7U＝C.v7.ui 的字
  //   店主 12-10（FEEDBACK-1 一）：新帳號序章那一趟也有快照了（createRun 給 v7Prologue：序章打完同一趟接著打第 1 位，那裡起就是 v7）；
  //   序章那一場進行中（run.prologue 'pending'：挑特價箱、教學那一場、它的規則卡）一律舊畫面 → 這裡回 false。打完（'done'）＝照快照
  function v7r(r, id) { return !!(r && r.prologue !== 'pending' && E && typeof E.v7On === 'function' && E.v7On(r, id)); }
  function V7U(k, o) { var U = (C && C.v7 && C.v7.ui) || {}; return fill(U[k] || '', o); }
  // v8 唱片籤（dev/v8/SPEC.md §6-1；施工筆記 dev/v8/build/NOTES-U1.md）：一律照這一趟的快照（run.v8.rules.tag），不照 content 的開關；沒有快照（?v8=0、序章那一場進行中、舊存檔）＝一個籤都不畫。
  //   v8TagOf(r, id)＝包包裡那張帶的籤（'first'|'mint'|'sign'｜null）；v8TagHTML(k)＝封面左下角那一行小字（.v8t；aria-hidden，讀屏字由呼叫端接在 aria-label）
  function v8r(r, id) { return !!(r && r.prologue !== 'pending' && E && typeof E.v8On === 'function' && E.v8On(r, id)); }
  // 這一趟有沒有 v8 快照（任何一條開著）：v8.6 Y4（dev/v8/build/MAIN.md 第七輪；NOTES-U11b）老闆「聊聊」等點、冷知識的 v8 數值只在這時候
  function v8Any(r) { return !!r && ['tag', 'blind', 'ask', 'doc', 'loot'].some(function (k) { return v8r(r, k); }); }
  // v9（dev/v9/SPEC.md 總則 4；底座筆記 dev/v9/build/NOTES-BASE.md）：一律照這一趟的快照（run.v9），不照 content 的開關。v9r(r, 'duel.raise')＝這一趟有沒有開這一條（名字帶命名空間）。
  //   沒有快照（?v9=0、舊存檔、規則一條都沒開）＝false＝現在的畫面一行不改。序章那一場進行中（run.prologue 'pending'）照 v7r／v8r 回 false；
  //   對決畫面裡要看「這一場」的規則時直接問 E.v9On(duel, id)（duel.v9＝開打時帶進去的那幾塊）。盆栽是畫面類，不走這裡：看 C.v9.plant.on
  // v15（dev/v15/SPEC.md）：這一趟是不是 v15 的（開局快照 run.v15）；沒有＝原本的流程一個字都不變。引擎有 v15On 就問引擎
  function v15r(r) { return !!(r && r.v15 && (typeof E.v15On !== 'function' || E.v15On(r))); }
  function EP() {                                      // 一趟結束那一頁（endpage.js；沒載到＝照原本那一頁）。第一次用到才接上
    var P = W.DipLabEndPage; if (!P) return null;
    if (!UI.ep15) { UI.ep15 = true; P.configure({ content: function () { return C; }, engine: function () { return E; }, save: function () { return save; }, card: card, cover: coverHTML, head: function (k) { return headHTML(k, 48); }, album: albTx, ed: ED, best: keepBest, keepN: function (r) { return keepIds(r).length; } }); }
    return P;
  }
  function v9r(r, id) { return !!(r && r.prologue !== 'pending' && E && typeof E.v9On === 'function' && E.v9On(r, id)); }
  // 片況（畫面共用＝cond.js 的 DipLabCond；2026-12-24）：一律問這兩支，不自己看 run.v9、網址、C.cond.on。
  //   cdOn(r)＝這一趟有沒有片況（舊的一趟、?v9=0、?cond=0、序章那一場進行中＝沒有＝下面每一處都走原本那一條，一個字都不變）。
  //   cdRule()＝規則頁寫「片況」還是「聽膩」：有進行中的一趟照那一趟；沒有（標題畫面）＝現在新開一趟會不會有
  function CD() { return W.DipLabCond || null; }
  function WT() { return W.DipLabWant || null; }                      // v15「打贏他，你要哪一樣？」（want.js；沒有這一套的一趟每一支都回空的）
  function EV() { return W.DipLabEv || null; }                        // v16 店裡的「！」（events.js）
  function PR() { return W.DipLabPre || null; }                       // v16 開打前畫面（pre.js）
  function v16r(r, k) { return !!(r && r.prologue !== 'pending' && E && typeof E.v16Has === 'function' && E.v16Has(r, k)); }   // v16 哪一塊開著：up 開打前畫面＋挑戰、ev 店裡的「！」、wall 牆上的名盤、ap 鑑定攤
  function V16U(k, o) { var u = C && C.v16 && C.v16.ui, x = u && u[k]; return typeof x === 'string' ? fill(x, o) : x || ''; }
  function EV7() { return W.DipLabEv17 || null; }                      // v17 每場中間的補給、留下來的人、三張換一張、櫃子、店貓、調轉速、你來放（events17.js）
  function v17r(r, k) { return !!(r && r.prologue !== 'pending' && E && typeof E.v17Has === 'function' && EV7() && E.v17Has(r, k)); }   // 哪一塊開著：sup spin dj stay tri lock cat
  function V17U(k, o) { var x = String(k).split('.').reduce(function (u, p) { return u == null ? u : u[p]; }, C && C.v17 && C.v17.ui); return typeof x === 'string' ? fill(x, o) : x || ''; }
  function baseId(id) { return E && E.baseId ? E.baseId(id) : id; }    // 補給「同一張再來一張」：後來那張的 id 後面多 ~2；唱片櫃（存檔）一律記原本那張
  function cdOn(r) { var q = CD(); return !!(q && r && q.on(r)); }
  function cdRule() { var q = CD(), r = save && save.run; return !!q && (r && !r.over ? q.on(r) : CONDQ !== '0' && dkOn(null) && q.live()); }
  function V8U(k) { var U = (C && C.v8 && C.v8.ui) || {}; return U[k] == null ? '' : U[k]; }
  function v8TagName(k) { return (k && E && E.tagZh && E.tagZh(save && save.run, C, k)) || ''; }   // 引擎給名字：有片況的一趟「近全新」叫「平整」（近全新就是 NM 的中文，跟片況撞名；2026-12-24）；其他照 C.v8.ui.tag
  function v8TagOf(r, id) { return v8r(r, 'tag') && E.tagOf ? E.tagOf(r, id) : null; }
  // 唱片資訊那一行（cardinfo v8tag）：{k, name, line}｜null。對決裡（from 'duel:…'）照這一場的 duel.pTag 與 duel.v8 的數字；其他照 run.tag（包包）或戰利品列翻開的那張（pending.tags）與 run.v8。
  //   他的牌（slot-e／last-e／recap-e）、別人的唱片（切磋）一律不出。效果句的 {hit}{pen}{cut} 代入快照的數字（不照 content 現在的）
  // v12（MERGED 21）：新牌桌那一趟，「簽名」的效果句換成 C.shop12.tag.sign。引擎照給它的 content 取字 → 給一份只換那一句的（其他鍵都是同一份物件）；?v9=0 給原本的 C
  var V8C12 = null;
  function v8C(r) {
    var T = C.shop12 && C.shop12.tag, U = C.v8 && C.v8.ui; if (!(r && r.v9 && T && T.sign && U && U.fx)) return C;
    if (!V8C12 || V8C12.v8.ui.tag !== U.tag) V8C12 = Object.assign({}, C, { v8: Object.assign({}, C.v8, { ui: Object.assign({}, U, { fx: Object.assign({}, U.fx, { sign: T.sign }) }) }) });
    return V8C12;
  }
  function v8InfoTag(id, o) {
    var from = String((o && o.from) || ''), r = save && save.run;
    if (!r || !id || /-e$/.test(from)) return null;
    var k = null, V = null, d = r.duel, w18 = null;
    if (/^duel:/.test(from)) {
      if (!d || !d.pTag || !(E.v8On && E.v8On(d, 'tag'))) return null;
      k = d.pTag[id] || null; V = d.v8;
    } else {
      if (E.wallIs && E.wallIs(r, id) && !v8TagOf(r, id)) { var W8 = E.wallOf(r); w18 = W8 && W8.list.filter(function (x) { return x.id === id; })[0]; }
      var hg = E.wallIs && E.wallIs(r, id) && !v8TagOf(r, id) ? (w18 && w18.tag) || 'full' : null;   // v16 牆上還沒買的那幾張：點開也寫得出三種籤的效果
      if (!hg && !v8TagOf(r, id) && !(UI.screen === 'reward' && r.pending && r.pending.tags && r.pending.tags[id] && v8r(r, 'tag'))) return null;
      k = hg || v8TagOf(r, id) || r.pending.tags[id]; V = r.v8;
    }
    var nm = v8TagName(k), fx = V8U('fx'), T = (V && V.tag && V.tag[k]) || {};
    if (!nm || !fx || !fx[k] && !E.tagGood(k)) return null;
    // v8.1 R5（VERIFY2 B6）：簽名那一行照實寫：這場王牌已經翻過／王牌不會翻面就換句（engine v8TagInfo 照 v8SignState：content ui.signDone／signNone）。
    //   對決裡（duel:）照那一場的 Q.state；其他（包包、戰利品列、盲選、委託）照這一趟開打時會怎麼建（apex 旗標＝開打帶的 UI.apex）。首版、近全新照舊
    //   v8.3 T2（dev/v8/build/MAIN.md 第四輪；NOTES-U7）：o.plain＝店裡的吐司與戰利品列星數下面那一行（gotText、v8Line）＝通用效果句（engine v8TagInfo {plain:true}：簽名一律 fx.sign，不看王牌翻過沒）；
    //     長按唱片資訊（cardinfo 不帶 plain）、對決照舊
    if (!/^(first|mint)$/.test(k) && E.v8TagInfo) { var ti = null; try { ti = E.v8TagInfo(/^duel:/.test(from) ? d : r, v8C(r), k, { v8: V, apex: !!UI.apex, plain: !!(o && o.plain === true) }); } catch (e) { console.error(e); ti = null; } if (ti && ti.line) return ti.parts ? { k: k, name: nm, line: ti.line, parts: ti.parts } : { k: k, name: nm, line: ti.line }; }
    return { k: k, name: nm, line: fill(V8U('infoLine'), { name: nm, fx: fill(fx[k], { hit: T.hit | 0, pen: T.pen | 0, cut: T.cut | 0 }) }) };
  }
  function v8TagHTML(k) { var g = !!(k && E.tagGood && E.tagGood(k)), n = g ? C.v18.ui.tags3 : v8TagName(k); return n ? '<span class="v8t ' + (g ? 'full' : esc(k)) + '" data-v8t="' + esc(k) + '" aria-hidden="true">' + esc(n) + '</span>' : ''; }
  // 蓋一張（12-10 回饋七）：這一趟／這一場的快照有沒有 backs.hide 1（引擎的 E.v7Hide 同一條；沒有快照、舊快照＝沒有）
  function v7Hide(x) { return !!(x && E && typeof E.v7Hide === 'function' && E.v7Hide(x)); }
  // v7 a4 的一趟（PLAN 裁定 37；CRITIQUE M5）：王牌的翻面與養成那幾行改讀 v7 的查法（Lv1 就會翻面）。回這一趟的快照｜null（沒有進行中的 v7 的一趟、a4 沒開、帶派別的一趟＝照舊查法）
  //   正在打的這一場沒有快照（v7 的一趟裡去切磋：那一場照舊規則，王牌 Lv1 不翻面）＝也照舊查法，規則卡與王牌說明才跟那一場對得上（PLAN §2-3）
  function v7RuleRun() { var r = save && save.run, d = r && r.duel; return r && r.v7 && r.prologue !== 'pending' && !(d && !d.v7) ? r : null; }   // 序章那一場進行中＝舊規則卡（v7r 同一條）
  function v7a4() { var r = v7RuleRun(); return r && !r.fac && v7r(r, 'a4') && typeof E.v7AbilityOf === 'function' ? r.v7 : null; }
  function aceAbOf(id, lv) { var V = v7a4(); return (V ? E.v7AbilityOf(C, id, lv, V) : E.abilityOf(C, id, lv)) || null; }
  // 客人稱號的寫法（第 A 波 3；審查 A-6）：「○○級」（C.trial.ui.titleFmt）——稱號多半就是別的客人的名字，照原字掛會看成兩個人名；null＝不顯示
  function titleTx(t) { return t ? (TU('titleFmt', { t: t }) || t) : ''; }
  // 來客條的說情（SPEC-D §2.8-7）：有樂歷的備用說情＝「說情剩 1・備用 1」（這一輪的用完也照出）；沒有＝照舊「老闆說情 剩 1 次」
  function pleaText(r) {
    if (flowT('retryLeft')) {                       // v143 S-04（新牌桌）：「老闆說情 剩 1 次」→ 說它是什麼；這一輪用掉了也照講（輸了就結束，不能悶著不說）
      var n0 = r.retryLeft | 0, m0 = r.plea | 0;
      return n0 > 0 ? FLU('retryLeft', { n: n0 }) + (m0 > 0 ? FLU('retrySpare', { n: m0 }) : '') : m0 > 0 ? FLU('retryPlea', { n: m0 }) : FLU('retryNone');
    }
    var U = (C && C.career && C.career.ui) || {};
    if ((r.plea | 0) > 0 && U.pleaLeft) return fill(U.pleaLeft, { n: r.retryLeft | 0 }) + fill(U.pleaSpare || '', { n: r.plea | 0 });
    return r.retryLeft > 0 ? TU('retryLeft', { n: r.retryLeft }) : '';
  }
  // 從唱片櫃挑牌開局的畫面字（content.js C.seeds.ui）
  function SU(k, o) { var U = (C && C.seeds && C.seeds.ui) || {}; return fill(U[k] || '', o); }
  // 頂欄（店主 11-12：只寫第幾位，不寫時間）：還沒有 run＝「品味對決」；序章（含收尾）＝「序章」；之後「第 n 位<small>第 R 輪</small>」，對決時小字加「・菁英／傳說藏家」
  function inPrologue(r) { return !r || !Number.isInteger(r.pos) || r.prologue === 'pending' || !!(r.pending && r.pending.prologue); }
  // hands（v9 新牌桌，J-ux 5-3 頂欄）：給了＝小字的「第 R 輪」換成「第 n 手」（duelHooks.rounds；菁英／傳說藏家、第 k 階照舊接在後面）
  function posLabel(r, cls, hands) {
    if (!r) return esc(TU('game'));                 // 還沒有這一趟（標題、序章開頭、再挑戰一趟挑王牌前）：「品味對決」（沒有日期、沒有雨夜；審查 #14）
    if (inPrologue(r)) return esc(TU('prologue')) + (hands ? '<small>' + esc(hands) + '</small>' : '');
    if (r.pending && r.pending.type === 'draft' && r.cpFrom > 1) return esc(WU('cpFrom', { n: r.cpFrom }));   // 第 C 波：中繼點開局選秀中（pos 還是 1）＝「這一趟從第 N 位開始」
    var sub = (hands || TU('round', { r: r.round })) + (cls === 'elite' ? '・' + TU('elite') : cls === 'boss' ? '・' + TU('boss') : '') +
      (r.tier > 0 ? '・' + TU('tierTag', { k: r.tier | 0 }) : '');   // 第 D 波棒三（SPEC-D §5.4）：試煉第 k 階那一趟，頂欄小字多「第 k 階」
    var nb = toRecordN(r);                          // 離最遠紀錄 3 位內：「再贏 N 位破紀錄」（第 A 波 4；打的當下就亮）
    if (!nb) return esc(TU('pos', { n: r.pos })) + '<small>' + esc(sub) + '</small>';
    // 有「再贏 N 位破紀錄」：整列 flex，放不下先切「第 R 輪・傳說藏家」那段（省略號），破紀錄那句一定完整（審查 A-14：三位數位數的藏家對決，375 寬被切成「破紀…」）
    return '<span class="tw">' + esc(TU('pos', { n: r.pos })) + '<small class="sb">' + esc(sub) + '</small><small class="rec" data-tut="to-record">' + esc(TU('toRecord', { n: nb })) + '</small></span>';
  }
  // 第一次來客的四句（tutorial firstTime 'night'）：泡泡避開對戰台（客人走過去站在那裡等你、到了說開場那句；night 鏡頭貼底，對戰台在店景最下面一條，
  //   原本泡泡放在名單正上方剛好蓋住，審查 A-11）→ 放不下就放到店景上面那段空白
  var NIGHT_INTRO_O = { keep: ['shop:deck'] };
  // v12 S-01、S-02（C.v9.duel.ui.shop；只有新牌桌的一趟用）：店裡老闆當場講的字
  // v143：聲望小卡最後一行。上限第一行就寫了（6/18），聲望沒滿時這行改說怎麼補：打贏下一位回幾（rxHeal，跟規則頁同一份）、市集的冬瓜茶回幾；市集就在眼前、還沒去飲料攤＝只講那一杯。試玩時聲望剩 6，點開只看到「歸零就輸」，不知道該去哪
  function fix12(r) {
    if (!v9r(r, 'duel.board') || inPrologue(r) || !(r.hp < r.maxHp)) return '';
    var F = E.fairCfg(C) || {}, st = E.wcCfg(C).stall || {}, tea = st.on && st.mode === 'market' && (F.always || []).indexOf('snack') >= 0 ? ((F.drinks || {}).tea || {}).hp | 0 : 0; if (!tea) return '';
    var V = E.nextStep(r) === 'stall' && E.isMarket(r) && !(r.pending && r.pending.cur) ? E.marketView(r, C) : null;
    if (V && V.tiles.some(function (t) { return t.kind === 'snack' && t.can; })) return sh12('fixMk', { m: tea });
    var n = rxHeal(r)[{ elite: 'e', boss: 'b' }[E.classAt(r.pos)] || 'n'];
    if (V) return n > 0 ? sh12('heal', { n: n }) : '';                    // 人在市集、那杯已經喝過（或時段用完）：不要再叫人去喝，只講打贏回幾（一點都不回＝照舊寫聲望上限）
    return n > 0 ? sh12('fix', { n: n, m: tea }) : sh12('fix0', { m: tea });
  }
  function zero12(r) { var n = (r.retryLeft | 0) + (r.plea | 0); return n > 0 ? sh12('zeroN', { n: n }) : sh12('zero'); }   // 聲望小卡那行灰字：說情還有就寫還能再打幾次（一趟的）
  function S12U(k, o) { var u = C && C.shop12 && C.shop12.ui, x = u && u[k]; return typeof x === 'string' ? fill(x, o) : ''; }   // v12 市集、配件的字
  function sh12(k, o) { var u = C && C.v9 && C.v9.duel && C.v9.duel.ui, x = u && u.shop && u.shop[k]; return typeof x === 'string' ? fill(x, o) : x || ''; }
  // 開店第一次老闆講的（tutorial firstTime 'night'）：新牌桌的一趟＝三句，各自圈著講到的東西（這一位的頭像、錢、「下一位」），點哪裡都是下一句，最後一句才收、才算看過；舊的一趟照原來四句
  //   UI.nightDue＝這幾句排好了、還沒出來（到什麼時候）：走到唱盤台的客人先不開口（tableIntro）
  //   v15：頭像底下那一行「打贏他，老闆免費幫你洗一張」（.wt-h）也要讓開（舊的一趟沒有這一行＝位置照舊）
  function nightFirst(r) {
    UI.nightDue = 0;
    var T = TUT(), L = v9r(r, 'duel.board') ? sh12('night') : null, i = -1; if (!T || !T.firstTime) return;
    var one = Array.isArray(L) && hush('night3') ? L[C.quiet.night | 0] : '';                  // 提示刪減（2026-12-26）：三句縮成一句（C.quiet.night＝留第幾句），老闆在櫃檯講，不蓋暗、不擋手
    if (one) { save.seen.night = true; persist(); stageSay('o', one, 'owner', 4200); return; }
    if (!Array.isArray(L)) { T.firstTime('night', ['night-box', 'night-next'], NIGHT_INTRO_O); return; }
    E.roundGuests(r, C).forEach(function (g, k) { if (g.cur) i = k; });
    var to = [i >= 0 ? 'night-' + i : 'night', 'money', 'night-next'];
    // 他說「點他的頭像」就真的打開那張小卡（關掉再講下一句）、「準備好就按這裡」就真的開打（審查 play2 C1；RULINGS 240）
    var on = function (sel, x, y) { var b = qs(sel, UI.panel), q = b && b.getBoundingClientRect(); return !!(q && q.width && x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6); };
    var shut = function () { return new Promise(function (res) { (function f() { if (UI.screen !== 'night' || save.run !== r || !nightCovered()) return res(); setTimeout(f, 120); })(); }); };
    var act = [i >= 0 ? function (x, y) { return on('.nrow [data-i="' + i + '"]', x, y) && !nightCovered() ? function () { sfx('tick'); guestSheet(i); return shut(); } : null; } : null, null,
      function (x, y) { return nightCovered() ? null : on('[data-tut=night-next]', x, y) ? function () { nextGuest(); } : on('.wt-b[data-want="1"]', x, y) ? function () { nextGuest(1); } : null; }];   // v15：兩顆鈕的右邊那顆也算
    T.firstTime('night', [to[0]], { keep: NIGHT_INTRO_O.keep.concat('.wt-h'), steps: L.map(function (t, k) { return { t: t, to: [to[k] || 'night-box'], act: act[k] || null }; }) });
  }
  function nightCovered() { var ci = CI(), X = econ(); return !!(UI.going || UI.modal || UI.page || (ci && ci.isOpen()) || (X && X.isOpen && X.isOpen()) || qs('.lb-sheet', app())); }
  // 剛進來到第一句出來之前（約 0.7 秒）：上一頁連點帶進來的那幾下不算（不然一進店就點開別位客人的小卡、箱子）；? 和 ⏸ 照樣按得到，它們開著時不管
  function nightGuard() {
    var t0 = Date.now(), evs = ['pointerdown', 'mousedown', 'click'], off = function () { evs.forEach(function (k) { W.removeEventListener(k, eat, true); }); };
    var eat = function (e) {
      if (!UI.nightDue || UI.screen !== 'night' || Date.now() - t0 > 2500 || nightCovered()) return off();
      if (!e.isTrusted || (e.target && e.target.closest && e.target.closest('#top'))) return;
      e.stopPropagation(); if (e.type === 'click') e.preventDefault();
    };
    evs.forEach(function (k) { W.addEventListener(k, eat, true); });
    UI.offs.push(off);
  }
  function nightFirstOn() { var T = TUT(); return (UI.nightDue || 0) > Date.now() || !!(T && T.softOn && T.softOn('night')); }
  // 再贏幾位破紀錄（＝走到第 最遠＋1 位）：1–3 才回（離紀錄 3 位內）；沒有紀錄（第一趟）、已經破了、這一趟結束了＝0
  var REC_NEAR = 3;
  function toRecordN(r) {
    var far = r ? r.farBefore | 0 : 0;
    if (!r || far <= 0 || r.over || !Number.isInteger(r.pos)) return 0;
    var n = far + 1 - r.pos;
    var pd = r.pending && r.pending.type;
    if (pd === 'reward' || pd === 'level') n -= 1;   // 這一位剛打贏、還在領獎／升級（r.pos 還沒往前）：已經贏了，少算一位（審查 A-5）
    return n >= 1 && n <= REC_NEAR ? n : 0;
  }
  function dt(k, o) { var T = (C && C.duelText) || {}; return fill(T[k] || '', o); }
  // 經典／冷門／硬蕊 三個字上屬性色（esc 之後再換）
  // 相剋寫全名（店主 11-12）：屬性第一個字照屬性色、第二個字黑；「剋」灰（牌桌小抄同一套，duel.js cheatHTML）
  function tintBeats(s) {
    var one = function (w) { return '<b class="' + ({ 經典: 'c', 冷門: 'o', 硬蕊: 'h' })[w] + '">' + w.charAt(0) + '</b>' + w.charAt(1); };
    // 只染「A剋B」那三組（整組不斷行）；「剋中」的剋照常黑
    return esc(s).replace(/(經典|冷門|硬蕊)剋(經典|冷門|硬蕊)/g, function (m, a, b) { return '<span class="pr">' + one(a) + '<span class="kx">剋</span>' + one(b) + '</span>'; });
  }
  function colorZh(s) { return esc(s).replace(/經典|冷門|硬蕊/g, function (w) { var a = w === '經典' ? 'c' : w === '冷門' ? 'o' : 'h'; return '<b class="' + a + '">' + w + '</b>'; }); }

  // ======================================================================= 存檔
  var save = null;
  function defSave() {
    return { v: SAVE_V, seen: {}, learned: {}, settings: { fastAnim: false, sound: null, autoNext: false, bgm: null, musicVol: 0.5, bgmSrc: 'bag' }, player: null, run: null, runs: [], runSeq: {},
      best: { far: 0, checkpoints: [], bestStreak: 0 }, shelf: {}, relics: [],
      tutorialDone: false, prologueDone: false, lastAce: null, lastBargain: null, bring: null,   // bring：主站「帶去店裡對決」帶來的那張（{id, at}；下一趟開局挑種子排第一、預設勾好，用一次就清）
      want: [],
      // 第 C 波（SPEC-C §2.4）：樂歷記帳（C 波只記、D 波一次入帳；base＝15×實際打過的位數＋8×最多連贏）、寶箱保底計數（跨趟）、上線後記的本機計數（只記不讀）
      lexpBank: { base: 0, gig: 0, home: 0, promo: 0, packet: 0, demo: 0, runs: 0 }, chestDry: 0,
      wcLog: { ground: 0, lootRows: 0, leave: 0, sessions: 0, resumeInStall: 0 },
      // 第 D 波（SPEC-D §2.5；SAVE_V 不升，維持 8：只多 career、trial 兩個鍵，C 版頁面讀到照留）：樂歷（等級、點數由 xp／spent 算、不存）、試煉階級（棒三才用）
      career: { key: '', xp: 0, spent: {}, off: false, prof: { hall: 0, pearl: 0, heresy: 0 }, tree: { hall: {}, pearl: {}, heresy: {} }, drawn: [], got: [], banked: false, lastGain: null },
      trial: { open: 0, pick: 0, best: {} },
      // 活店（SPEC-H §8；SAVE_V 不升：只多 regulars 一個頂層鍵）：n＝總共聊過幾段（輪替雜湊）、met＝見過的熟客（talks、againAt、每一類最近講過的句子）、
      //   seen＝路人共用環與老闆按類、enc＝一輩子切磋戰績（第二階段；只給台詞條件用）
      //   aceXp：v6 第 3 段王牌養成（SAVE_V 不升：只多一個頂層鍵；舊存檔沒有＝每張 Lv1）：{頂點卡 id: 立功次數}
      regulars: { v: 1, n: 0, met: {}, seen: { passer: [], owner: {} }, enc: { offered: 0, fought: 0, won: 0, lost: 0 } },
      aceXp: {} };   // want：想要清單（你家的控制台在星圖上挑到、還沒擁有的；v5 第六項第三期，先只記、不影響進貨；不用升存檔版本：舊存檔缺這個鍵就補空的）
  }
  var posInt = function (x) { return typeof x === 'number' && Math.floor(x) === x && x >= 1; };
  function validRun(r) {
    try {
      if (!r || typeof r !== 'object' || r.v !== E.RUN_V) return false;
      if (!Array.isArray(r.bag) || !Array.isArray(r.order) || !r.order.length || !Array.isArray(r.relics) || !r.stats || TIERS.indexOf(r.ace) < 0) return false;
      // v4：錢（有限、非負整數）與這一輪的貨（§2.1.6）
      if (typeof r.money !== 'number' || !isFinite(r.money) || r.money < 0 || Math.floor(r.money) !== r.money) return false;
      var sh = r.shop;
      if (!sh || typeof sh !== 'object' || !sh.bins || typeof sh.bins !== 'object' || !Array.isArray(sh.relics) || !Array.isArray(sh.bargain) || typeof sh.bargainPicked !== 'boolean') return false;
      if (Object.keys(sh.bins).some(function (k) { return !Array.isArray(sh.bins[k]); })) return false;
      if (r.order.some(function (id) { return !C.enemies[id]; })) return false;
      if (r.bag.some(function (id) { return !card(id); })) return false;
      // v5 無限試煉：第幾位／第幾輪／輪內第幾位對得上，聲望 1..上限，等級、品味、底氣是整數
      if (!posInt(r.pos) || !posInt(r.round) || r.round !== E.roundOf(r.pos) || r.idx !== (r.pos - 1) % E.TRIAL.classes.length || r.idx >= r.order.length) return false;
      if (!posInt(r.maxHp) || !posInt(r.hp) || r.hp > r.maxHp || !posInt(r.level) || !(r.atk >= 0) || !(r.def >= 0) || !Array.isArray(r.checkpoints)) return false;
      var p = r.pending;
      if (p && !/^(reward|retry|level|stall|draft)$/.test(p.type)) return false;
      // 第 I 波 I-3a 市集（SPEC-I §6.6、§10；引擎契約 wave-i/build3/CONTRACT.md §5）：run.fortune（null｜C 波物件｜陣列）、樂歷三格的鍵、run.fac.lv3、市集 pending 的新鍵只驗型別；
      //   不對＝交給 engine fixMarket 修（壞到修不了＝當作收攤：pending null），不判整趟不合法、不升 RUN_V。C 波四鍵（退路形狀）下面照驗
      if (E.fixMarket && !marketShapeOk(r)) { try { E.fixMarket(r, C); } catch (e) { console.error(e); } p = r.pending; }
      if (p && p.type === 'reward' && (!Array.isArray(p.cards) || !Array.isArray(p.relics))) return false;
      // 第 C 波（SPEC-C §2.4）：戰利品列／寶箱（reward 有 kind）、今天的攤位、中繼點開局選秀
      if (p && p.type === 'reward' && p.kind && !Array.isArray(p.src)) return false;
      if (p && p.type === 'stall' && !(Array.isArray(p.groups) && Array.isArray(p.q) && Number.isInteger(p.k) && Array.isArray(p.post) && (p.pick === null || p.pick === undefined || [0, 1, -1].indexOf(p.pick) >= 0))) return false;
      if (p && p.type === 'draft' && !(p.offer && typeof p.offer === 'object')) return false;
      if (r.found != null && !Array.isArray(r.found)) return false;
      if (p && p.type === 'level' && (!Array.isArray(p.offer) || !p.offer.length)) return false;
      if (r.duel && (!r.duel.e || !r.duel.p)) return false;
      // 從唱片櫃挑牌開局：種子、這一趟進過包包／客人掉落的記錄（舊的 run 沒有：引擎自己補）
      if (['seeds', 'gifts', 'entered', 'drops'].some(function (k) { return r[k] != null && !Array.isArray(r[k]); })) return false;
      if (r.kept != null && typeof r.kept !== 'string') return false;
      // 第 D 波（SPEC-D §2.5；CONTRACT §1）：樂歷帶進局的欄位只驗型別（舊 run 沒有＝照舊）
      if (r.talent != null && !(r.talent && typeof r.talent === 'object' && !Array.isArray(r.talent))) return false;
      if (r.plea != null && !(Number.isInteger(r.plea) && r.plea >= 0)) return false;
      if (['xpMul', 'xpFrac', 'payMul', 'goldAdd'].some(function (k) { return r[k] != null && !(typeof r[k] === 'number' && isFinite(r[k])); })) return false;
      if (r.relicPick != null && !Number.isInteger(r.relicPick)) return false;
      // 第 I 波 I-1 翻面（CONTRACT §5、§7）：留到下一位的 run.encCarry 只收 null 或 {give: again|star|hit}；壞的設 null（不判整趟不合法、不升 RUN_V）
      // 第 I 波 I-2（SPEC-I §10；CONTRACT §1）：上場／耐聽的鍵只驗型別；不對＝交給 fixRun（engine fixLineup）修，不判整趟不合法、不升 RUN_V
      var arr = function (k) { return r[k] == null || Array.isArray(r[k]); }, int = function (k) { return r[k] == null || Number.isInteger(r[k]); };
      if (!(r.lineup === null || arr('lineup')) || !arr('bench') || !arr('lineupFresh') || !arr('rested') || !(r.lineupDue == null || typeof r.lineupDue === 'boolean') ||
        !int('lineupFrom') || !int('lineupBonus') || !int('tableSwap') || !int('wearPos') || !(r.wear == null || (r.wear && typeof r.wear === 'object' && !Array.isArray(r.wear) &&
          Object.keys(r.wear).every(function (k) { var w = r.wear[k]; return w && Number.isInteger(w.g) && Number.isInteger(w.n) && w.g >= 0 && w.n >= 0; })))) fixRun(r);
      if ('encCarry' in r && !(r.encCarry === null || (r.encCarry && typeof r.encCarry === 'object' && ['again', 'star', 'hit'].indexOf(r.encCarry.give) >= 0))) r.encCarry = null;
      // SPEC-B §2.3 寬鬆：run.want 壞＝清空（loadSave 會重同步）、shop.lot 壞＝拿掉（fixLot 重抽），不判整趟不合法
      if (r.want != null && !(Array.isArray(r.want) && r.want.every(function (x) { return typeof x === 'string'; }))) r.want = [];
      var rd = r.retryDeck;
      if (rd != null && !(rd && typeof rd === 'object' && posInt(rd.pos) && typeof rd.id === 'string' && Array.isArray(rd.ids) && rd.ids.length && rd.ids.every(function (x) { return typeof x === 'string' && card(x); }))) delete r.retryDeck;
      var lt = sh.lot;
      if (lt != null && !(lt && typeof lt === 'object' && lt.bins && typeof lt.bins === 'object' && !Array.isArray(lt.bins) &&
          Object.keys(lt.bins).every(function (k) { return Array.isArray(lt.bins[k]) && lt.bins[k].every(function (x) { return typeof x === 'string'; }); }) &&
          lt.cur && typeof lt.cur === 'object' && Object.keys(lt.cur).every(function (k) { return Number.isInteger(lt.cur[k]) && lt.cur[k] >= 0; }) &&
          Array.isArray(lt.gone) && lt.gone.every(function (x) { return typeof x === 'string'; }))) delete sh.lot;
      if (!r.over && !E.nextStep(r)) return false;
      return true;
    } catch (_) { return false; }
  }
  // 這一趟有市集的東西（翻籤陣列、市集 pending、樂歷三格）。試錄第 III 層（fac.lv3）不算（修正棒：只看它會讓 pick＋?fac=1 的 C 波算命被轉成陣列）
  function marketish(r) {
    if (!r || typeof r !== 'object') return false;
    return Array.isArray(r.fortune) || !!(r.pending && r.pending.mode === 'market') || ['marketTiles', 'fortuneFree', 'digN'].some(function (k) { return k in r; });
  }
  // 第 I 波 I-3a 市集（validRun 用）：形狀對＝true
  function marketShapeOk(r) {
    var plain = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); }, strs = function (a) { return Array.isArray(a) && a.every(function (k) { return typeof k === 'string'; }); };
    var nn = function (x) { return Number.isInteger(x) && x >= 0; };
    if (!(r.fortune == null || plain(r.fortune) || (Array.isArray(r.fortune) && r.fortune.every(plain)))) return false;
    if (['marketTiles', 'fortuneFree', 'digN'].some(function (k) { return r[k] != null && !Number.isInteger(r[k]); })) return false;
    if (plain(r.fac) && r.fac.lv3 != null && typeof r.fac.lv3 !== 'boolean') return false;
    // 第 I 波 I-3b（build3b/CONTRACT.md §1）：重壓 plus、這一趟壓了幾張 pressN、飲料 drink、問過的心情題 moodSeen、市集 pending 的 moodAns（不對＝fixMarket 修）
    if (!(r.plus == null || plain(r.plus)) || !(r.pressN == null || nn(r.pressN)) || !(r.drink == null || plain(r.drink)) || !(r.moodSeen == null || Array.isArray(r.moodSeen))) return false;
    var p = r.pending; if (!p || p.type !== 'stall' || p.mode !== 'market') return true;
    if (p.moodAns != null && !Array.isArray(p.moodAns)) return false;
    return strs(p.tiles) && strs(p.free) && nn(p.slots) && nn(p.left) && plain(p.went) && plain(p.acts) && plain(p.seen) && (p.cur == null || (plain(p.cur) && typeof p.cur.kind === 'string'));
  }
  // v4（一晚版）→ v5（SPEC 無限試煉 §1 裁定 12）：留唱片櫃、看過的、學會的、偏好、小人、教學／序章做過沒、上次的王牌與特價三張、配件；
  //   一晚的 run 丟掉；nights → runs（舊的一晚記成 legacy，只拿來數「同一天第幾趟」）；best → { far, checkpoints, bestStreak }（一晚版沒有位數，從 0 起）
  function migrate4(s) {
    var d = defSave(), o = { v: 5 };                  // 先遷成 v5，再交給 migrate5 遷到 v6
    ['seen', 'learned', 'settings', 'shelf'].forEach(function (k) { o[k] = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? s[k] : d[k]; });
    o.player = s.player && typeof s.player === 'object' ? s.player : null;
    ['tutorialDone', 'prologueDone'].forEach(function (k) { o[k] = s[k] === true; });
    o.lastAce = TIERS.indexOf(s.lastAce) >= 0 ? s.lastAce : null;
    o.lastBargain = s.lastBargain || null;
    o.relics = Array.isArray(s.relics) ? s.relics : [];
    o.run = null;
    o.runs = (Array.isArray(s.nights) ? s.nights : []).filter(function (n) { return n && typeof n === 'object'; }).map(function (n) {
      return { seedKey: String(n.seedKey || ''), runNo: n.nightNo | 0, ace: n.ace || null, result: n.result || null, reached: 0, bestStreak: 0, taken: Array.isArray(n.taken) ? n.taken.length : 0, wins: n.wins | 0, legacy: true };
    });
    // 同一天開過幾趟（只增不減的計數器；舊的一晚也算，新的一趟從下一號開始）
    o.runSeq = {};
    o.runs.forEach(function (n) { if (n.seedKey) o.runSeq[n.seedKey] = Math.max(o.runSeq[n.seedKey] | 0, n.runNo | 0, runsIn(o.runs, n.seedKey)); });
    o.best = d.best;
    UI.migrated = true;
    return o;
  }
  // v5（無限試煉）→ v6（從唱片櫃挑牌開局 §1 裁定 10）：原本的唱片櫃都留成「認識」；「擁有」給——
  //   挑過的王牌那幾組老闆送的四張（src 'gift'；看 runs[]、lastAce、進行中的 run）、
  //   打倒藏家拿到的王牌（src 'boss'；runs[] 走到第 6 位以後＝打倒過第 5 位的藏家，那一趟藏家帶的王牌照 engine.bossAceFor 算；進行中的 run 看 aceWon）。
  //   一晚版遷過來的（legacy）沒有位數：result 'clear'（v4 打烊＝打倒藏家、clearFlow 把他的王牌收進唱片櫃）才算，王牌看唱片櫃——
  //   那一晚（at＝seedKey#runNo）第一次認識、又不是自己挑的那張王牌的頂點卡；剛好一張才給（v4 newRun 的亂數順序不同，bossAceFor 算不出來；審查 #2）。
  //   進行中的 run 照留（引擎自己補種子／記錄的欄位）
  function migrate5(s) {
    var o = {}; Object.keys(s).forEach(function (k) { o[k] = s[k]; }); o.v = 6;     // v7 那步在 loadSave
    var src = s.shelf && typeof s.shelf === 'object' && !Array.isArray(s.shelf) ? s.shelf : {}, sh = {};
    Object.keys(src).forEach(function (id) { var e = src[id]; sh[id] = { at: e && typeof e.at === 'string' ? e.at : '', seen: !!(e && e.seen) }; });
    var own = function (id, from, at) {
      if (!card(id)) return;
      var e = sh[id] || (sh[id] = { at: at || '', seen: true });
      if (!e.own) { e.own = true; e.src = from; }
    };
    var runs = Array.isArray(s.runs) ? s.runs.filter(function (n) { return n && typeof n === 'object'; }) : [];
    var r = s.run && typeof s.run === 'object' ? s.run : null;
    var aces = [];
    runs.map(function (n) { return n.ace; }).concat([s.lastAce, r && r.ace]).forEach(function (t) { if (TIERS.indexOf(t) >= 0 && aces.indexOf(t) < 0) aces.push(t); });
    aces.forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { own(id, 'gift'); }); });   // 遷舊存檔（v5 → v6）：那時只送四張（第 5 張 v6 第 3 段才有）
    var aceIds = TIERS.map(function (t) { return C.aces[t]; });
    runs.forEach(function (n) {
      if (TIERS.indexOf(n.ace) < 0 || !n.seedKey) return;
      var tag = n.seedKey + '#' + (n.runNo || 1);
      if (n.legacy) {
        if (n.result !== 'clear') return;
        var won = aceIds.filter(function (id) { return id && id !== C.aces[n.ace] && sh[id] && sh[id].at === tag; });
        if (won.length === 1) own(won[0], 'boss', tag);
        return;
      }
      if ((n.reached | 0) <= 5) return;
      own(C.aces[E.bossAceFor(n.seedKey, n.runNo || 1, n.ace)], 'boss', tag);
    });
    if (r && r.aceWon && TIERS.indexOf(r.bossAce) >= 0) own(C.aces[r.bossAce], 'boss');
    o.shelf = sh;
    UI.migrated6 = true;
    return o;
  }
  // ---- v7：舊 slug → catalogId（SPEC-B §2.2）。表＝C.legacyIds()；走訪＝engine mapIds（只換整個字串剛好是舊 slug 的鍵與值→可重入）；
  //   player、settings 以外全走（含 run 與打到一半的對決）；唱片櫃鍵撞在一起用 mergeShelf 合
  function migrateIds(s) {
    var L = C.legacyIds(), o = {};
    Object.keys(s).forEach(function (k) {
      o[k] = (k === 'player' || k === 'settings') ? s[k] : E.mapIds(s[k], L, k === 'shelf' ? mergeShelf : undefined);
    });
    return o;
  }
  // seedKey#runNo 比早晚（趟數照數字）；空的不算
  function tagCmp(x, y) { var a = String(x).split('#'), b = String(y).split('#'); if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1; return (parseInt(a[1], 10) || 0) - (parseInt(b[1], 10) || 0); }
  function earlierTag(x, y) { x = typeof x === 'string' ? x : ''; y = typeof y === 'string' ? y : ''; if (!x) return y; if (!y) return x; return tagCmp(y, x) < 0 ? y : x; }
  // 同一張舊、新兩格合一：own 或、src 取擁有（都有取早的）、at／ownAt 取早的、seen 或
  function mergeShelf(a, b) {
    var ok = function (e) { return e && typeof e === 'object' && !Array.isArray(e); };
    if (!ok(a)) return b; if (!ok(b)) return a;
    var ao = a.own === true, bo = b.own === true, x = { at: earlierTag(a.at, b.at), seen: !!(a.seen || b.seen) };
    if (ao || bo) {
      var oa = earlierTag(ao ? a.ownAt : '', bo ? b.ownAt : ''), w = ao && bo ? (oa && oa === b.ownAt && oa !== a.ownAt ? b : a) : ao ? a : b;
      x.own = true; x.src = w.src; if (oa) x.ownAt = oa;
    }
    return x;
  }
  // 升級前原字串留在 .bak6（v4–6 → 7；SPEC-B §2.5）／.bak7（v7 → 8；SPEC-C §2.4）：沒有才寫；程式不讀，回滾手動救
  function backupOnce(raw, k) {
    k = KEY + '.' + (k || 'bak6');
    try { if (typeof raw === 'string' && raw && W.localStorage.getItem(k) == null) W.localStorage.setItem(k, raw); } catch (_) { /* 寫不進去：照樣升級 */ }
  }
  // 升級失敗／比這版新：唯讀，只帶不含卡 id 的身分欄位（不被當新玩家；SPEC-B §2.1 B1）
  function keepShell(d, s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return d;
    try { if (s.player && typeof s.player === 'object' && !Array.isArray(s.player) && s.player.avatar && typeof s.player.avatar === 'object') d.player = Object.assign({}, s.player); } catch (_) {}
    try { if (s.settings && typeof s.settings.sound === 'boolean') d.settings.sound = s.settings.sound; } catch (_) {}
    if (s.prologueDone === true) d.prologueDone = true;
    if (s.tutorialDone === true) d.tutorialDone = true;
    if (TIERS.indexOf(s.lastAce) >= 0) d.lastAce = s.lastAce;
    return d;
  }
  function loadSave() {
    var s = null, raw = null;
    try { raw = W.localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); } catch (_) { s = null; }
    var d = defSave();
    // cards-pool.js 沒載到：照玩但不存（不然新卡的格子、想要、包包會被濾掉再寫回；SPEC-B G3）
    if (!C.poolLoaded) { UI.saveReadOnly = true; UI.poolMissing = true; }
    if (s && typeof s === 'object' && typeof s.v === 'number' && s.v > SAVE_V) { UI.saveReadOnly = true; return keepShell(d, s); }   // 比這版新：不覆寫
    // 換 id 先跑（migrate4／5 拿 catalogId 比存檔裡的 id）
    var oldV = s && typeof s === 'object' && (s.v === 4 || s.v === 5 || s.v === 6);
    if (oldV) {
      backupOnce(raw);
      try { s = migrateIds(s); } catch (e) { console.error(e); UI.saveReadOnly = true; UI.migrateFail = true; return keepShell(d, s); }
    }
    if (s && typeof s === 'object' && s.v === 4) s = migrate4(s);
    if (s && typeof s === 'object' && s.v === 5) s = migrate5(s);
    if (s && typeof s === 'object' && s.v === 6) { s.v = 7; UI.migrated7 = true; }   // boot 寫回一次
    // v7 → 8（第 C 波，SPEC-C §2.4）：只改版號；原字串留 .bak7（v6 以前遷上來的不寫：那份原字串在 .bak6）
    if (s && typeof s === 'object' && s.v === 7) { if (!oldV) backupOnce(raw, 'bak7'); s.v = SAVE_V; UI.migrated8 = true; }
    if (!s || typeof s !== 'object' || s.v !== SAVE_V) {
      // 舊版（v1／v2 的 v:1、v3）：規則與資料形狀都不一樣，整份丟掉；只帶走聲音偏好與小人（不是遊戲狀態）
      if (s && typeof s === 'object') {
        try { if (s.settings && typeof s.settings.sound === 'boolean') d.settings.sound = s.settings.sound; } catch (_) {}
        try { if (s.player && s.player.avatar && typeof s.player.avatar === 'object') d.player = { name: '你', avatar: s.player.avatar }; } catch (_) {}
        UI.discardedOld = true;
      }
      return d;
    }
    // 第 D 波（SPEC-D §2.5）：C 波的 v8 存檔第一次建 career（沒有這個鍵）：原字串留 .bak8（只是備份，程式不讀；v7 以前遷上來的原字串已經在 .bak6／.bak7）
    if (!oldV && !UI.migrated8 && raw && !(s.career && typeof s.career === 'object' && !Array.isArray(s.career))) backupOnce(raw, 'bak8');
    // 型別不對就換回預設；預設是 null 的欄位（player、run、lastAce、lastBargain）可以存 null 以外的值（審查 #1：lastAce 'hall' 不再被洗成 null），下面各自驗
    for (var k in d) {
      if (s[k] === undefined) { s[k] = d[k]; continue; }
      if (d[k] === null) continue;
      if (s[k] === null || typeof s[k] !== typeof d[k] || Array.isArray(s[k]) !== Array.isArray(d[k])) s[k] = d[k];
    }
    if (TIERS.indexOf(s.lastAce) < 0) s.lastAce = null;
    if (s.player != null && (typeof s.player !== 'object' || Array.isArray(s.player))) s.player = null;
    if (s.run != null && typeof s.run !== 'object') s.run = null;
    // 同一天第幾趟的計數器（審查 #5）：只留正整數
    var rq = {}; Object.keys(s.runSeq).forEach(function (k2) { if (posInt(s.runSeq[k2])) rq[k2] = s.runSeq[k2]; }); s.runSeq = rq;
    // 上次序章挑的特價箱三張（重看教學用；不合法就當沒有）
    if (s.lastBargain != null && !(Array.isArray(s.lastBargain) && s.lastBargain.length === 3 && s.lastBargain.every(function (id) { return typeof id === 'string' && card(id); }))) s.lastBargain = null;
    // 主站帶來的那張（v5 第六項第一期）：不是 {id}、卡不在了、是王牌（帶不進來）就當沒有
    if (s.bring != null && !validBring(s.bring)) s.bring = null;
    bringSeen = bringKey(s.bring);
    s.settings = Object.assign({}, d.settings, s.settings || {});
    var b = s.best && typeof s.best === 'object' ? s.best : {};
    s.best = { far: Math.max(0, b.far | 0), bestStreak: Math.max(0, b.bestStreak | 0),
      checkpoints: (Array.isArray(b.checkpoints) ? b.checkpoints : []).filter(posInt).filter(function (x) { return !E.isCheckpoint || E.isCheckpoint(x, C); })   // 第 C 波：打到就永久開＝只留真的中繼點（舊版本記到的別的位數丟掉；CRITIQUE 4.4）
        .filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (x, y) { return x - y; }) };
    // 第 C 波（SPEC-C §2.4）：樂歷記帳、寶箱保底、上線後記——數字不對就歸零
    var nn = function (x) { return typeof x === 'number' && isFinite(x) && x > 0 ? Math.floor(x) : 0; };
    var lb = s.lexpBank && typeof s.lexpBank === 'object' && !Array.isArray(s.lexpBank) ? s.lexpBank : {};
    s.lexpBank = {}; Object.keys(d.lexpBank).forEach(function (k2) { s.lexpBank[k2] = nn(lb[k2]); });
    s.chestDry = nn(s.chestDry);
    var wl = s.wcLog && typeof s.wcLog === 'object' && !Array.isArray(s.wcLog) ? s.wcLog : {};
    s.wcLog = {}; Object.keys(d.wcLog).forEach(function (k2) { s.wcLog[k2] = nn(wl[k2]); });
    if (!Array.isArray(s.runs)) s.runs = [];
    if (!Array.isArray(s.relics)) s.relics = [];
    s.relics = s.relics.filter(function (id) { return C.relics && C.relics[id]; }); s.relics = s.relics.slice(0, s.relics.some(function (id) { return C.relics[id].type === 'slot'; }) ? 4 : 3);   // 側袋不佔三件的位子（keepRel）
    s.cat17 = Math.min(100, nn(s.cat17));              // v17 店貓：0–100
    fixRun(s.run, s);                                 // 第 I 波 I-2（SPEC-I §10）：上場／耐聽的鍵先整理（型別錯的修、不在包包的拿掉；開關關著＝整組拿掉），不判整趟不合法
    if (s.run && !validRun(s.run)) {
      // 不過＝先丟打到一半的對決再驗；還不過才丟整趟（SPEC-B §2.2）
      var r0 = s.run;
      if (r0 && typeof r0 === 'object' && !Array.isArray(r0) && (r0.duel || r0.duelEnemy)) { r0.duel = null; r0.duelEnemy = null; if (posInt(r0.hpIn)) r0.hp = r0.hpIn; }
      if (!validRun(r0)) s.run = null;
    }
    // 主屬性（第 A 波 6）以前存的進行中 run：這一輪開打過＝照舊牌組打完這一輪（說情重打＝同一副牌），下一輪起才照主屬性組牌（engine fixMain；合併審查 11-16）
    if (s.run && E.fixMain) { try { E.fixMain(s.run); } catch (_) {} }
    // 這一輪的貨跟現在的箱子對不上（v5 店面改版前存的：有 pop、沒有 citypop／indierock／indiepop）：只補缺的區、丟掉沒有的區（同種子，每次載入一樣）
    if (s.run && E.fixBins) { try { E.fixBins(s.run, C); } catch (_) { /* 補不了就照舊：那一區點了說賣完 */ } }
    // 停在「開局特價箱還沒挑」的舊存檔（店主 11-16 換特價箱之前存的）：箱子還擺換下來的舊牌（三軸加起來 6–7）→ 用現在的池子重擺（同種子，每次載入一樣）
    if (s.run && E.fixBargain) { try { E.fixBargain(s.run, C); } catch (_) { /* 重擺不了就照舊 */ } }
    // 收音機（v5 第六項第二期）：舊存檔沒有 shop.radio＝這一輪還沒轉；壞掉的（不是 {cell, id}、格子或卡不在了）當作沒轉
    if (s.run && s.run.shop) { var rd = s.run.shop.radio; if (rd != null && !(rd && typeof rd === 'object' && card(rd.id) && C.tunes && C.tunes.colors && C.tunes.colors[rd.cell])) s.run.shop.radio = null; if (rd === undefined) s.run.shop.radio = null; }
    // 唱片櫃（v6）：每一格 {at, seen, own?, src?}；擁有的 src 只認 gift／run／boss
    var shf = {};
    Object.keys(s.shelf).forEach(function (id) {
      var e = s.shelf[id]; if (!e || typeof e !== 'object' || Array.isArray(e)) return;
      var x = { at: typeof e.at === 'string' ? e.at : '', seen: !!e.seen };
      if (e.own === true) { x.own = true; x.src = SHELF_SRC.indexOf(e.src) >= 0 ? e.src : 'gift'; if (typeof e.ownAt === 'string') x.ownAt = e.ownAt; }
      shf[id] = x;
    });
    s.shelf = shf;
    // 解鎖制（店主 11-16；scratchpad v5/unlock BRIEF 第 6 條）：已解鎖的派＝save.lastAce ∪ 唱片櫃擁有頂點卡的派；?apex=1 擁有的試做卡＝唱片櫃擁有的（只認識的不算）。
    //   lastAce 那派預設那張補記成擁有（src 'start'）：之後換到別派，那派也不會鎖回去。每次載入都跑（新規則的存檔不會有要補的）；有補＝UI.migratedUnlock
    if (E.unlockMigrate && TIERS.indexOf(s.lastAce) >= 0) {
      try {
        E.unlockMigrate(C, function (id) { return !!(shf[id] && shf[id].own); }, s.lastAce).own.forEach(function (id) {
          var e = shf[id] || (shf[id] = { at: '', seen: true });
          if (!e.own) { e.own = true; e.src = 'start'; UI.migratedUnlock = true; }
        });
      } catch (_) { /* 補不了就照舊：lastAce 那派照樣算解鎖（unlockedTiers 的 start） */ }
    }
    // 進行中的舊 run（沒有 run.unlock）：補上開局快照（之後換王牌只能換解鎖的、藏家照被剋鏈帶卡）
    if (s.run && E.fixUnlock) { try { E.fixUnlock(s.run, C, unlockArgs(s)); } catch (_) {} }
    // 升版前停在待說情／打到一半的對決：照舊卡池釘住這位的牌單（說情重打＝同一副牌；engine pinOldDeck）
    if (s.run && oldV && E.pinOldDeck) { try { E.pinOldDeck(s.run, C, C.legacyIds()); } catch (_) {} }
    // 今日推薦自癒（SPEC-B B2）：daily.log 收過的卡唱片櫃沒擁有（舊碼分頁蓋掉）→ 補成擁有 src daily；要在想要清理之前
    (UI.daily && Array.isArray(UI.daily.log) ? UI.daily.log : []).forEach(function (x) {
      var c = x && card(x.id); if (!c || c.tier) return;
      var e = shf[x.id] || (shf[x.id] = { at: x.day || '', seen: true });
      if (!e.own) { e.own = true; e.src = 'daily'; e.ownAt = x.day || ''; UI.migrated7 = true; }
    });
    // 想要清單：卡還在、不重複、已經擁有的拿掉（收進唱片櫃了就不用想要了）；最多 200 張
    s.want = s.want.filter(function (id, i, a) { return typeof id === 'string' && card(id) && a.indexOf(id) === i && !(shf[id] && shf[id].own); }).slice(-200);
    // run.want 照清理過的重同步，再 fixLot（它讀 run.want；SPEC-B B6）
    if (s.run) { s.run.want = s.want.slice(-200); if (E.fixLot) { try { E.fixLot(s.run, C); } catch (_) { /* 抽不了就照舊：下一位照舊補貨 */ } } }
    // 第 C 波（SPEC-C §2.2、§2.4；CONTRACT §6）：舊 run 補欄位；不在卡池的卡 id 濾掉（站的貨濾光＝重進那一站、選秀題 <2 張＝重出）
    if (s.run && E.fixWaveC) { try { E.fixWaveC(s.run, C, { bestFar: s.best.far, chestDry: s.chestDry }); } catch (e) { console.error(e); } }
    // 第 I 波 I-3a 市集（CONTRACT §5）：fortune 物件→陣列、樂歷三格的鍵、市集 pending 形狀（不在卡池的貨拿掉、壞到修不了＝當作收攤）。
    //   C 波二選一（content stall.mode 'pick'）而且這一趟沒有市集的東西＝不碰（C 波算命那份物件照舊，pick 逐字）
    if (s.run && E.fixMarket && ((E.fairOn && E.fairOn(C)) || marketish(s.run))) { try { E.fixMarket(s.run, C); } catch (e) { console.error(e); } }
    // 活店第二階段（切磋，CONTRACT §6）：run.spar／run.stats.spar 形狀不對就刪；'offer' 但不是這一位＝刪；'fighting' 留著給來客畫面判作廢
    if (s.run && E.fixEnc) { try { E.fixEnc(s.run, C); } catch (e) { console.error(e); } }
    // v6 第 4 段 gear2 退回開關（C.gear2.on false／?gear2=0）：身上、領獎框、攤位這一格的新配件拿掉（開著不動）；帶到下一趟的 save.relics 同一條
    if (E.fixGear2 && !g2On()) {
      if (s.run) { try { E.fixGear2(s.run, C); } catch (e) { console.error(e); } }
      s.relics = (s.relics || []).filter(function (id) { return !(C.relics && C.relics[id] && C.relics[id].g2); });
    }
    // 第 D 波棒二（CONTRACT §1）：帶派別的 run 整理（形狀、不認得的本派選項、待選升級裡不認得或拿過的本派格）；沒有 run.fac＝不動
    if (s.run && s.run.fac != null && E.fixFac) { try { E.fixFac(s.run, C); } catch (e) { console.error(e); } }
    // 第 D 波（SPEC-D §2.5；CONTRACT §3.1-1）：樂歷整理（型別、spent 截上限、點數不夠全退、prof／tree／drawn）；抽盤雜湊的 key 空的就補（＝seedKey()）
    if (E.careerFix) { try { s.career = E.careerFix(C, s.career); } catch (e) { console.error(e); s.career = d.career; } }
    if (!s.career.key) s.career.key = seedKey();
    // 樂歷 Lv 3「開打換一張台上的唱片」（店主 2026-12-23）上線前開的這一趟：等級只在一趟結束才動，現在到了＝開局時就到了，補上（序章那一趟、關樂歷那一趟照舊不給）。正在打的那一場照舊打完，下一場起有
    if (s.run && !s.run.over && !s.run.prologue && !s.run.careerOff && !((s.run.tableSwap | 0) > 0) && E.talentArgs && E.deckOn && E.deckOn(s.run)) {
      try { var ts3 = E.talentArgs(C, s.career, { v9: V9Q }).tableSwap | 0; if (ts3 > 0) s.run.tableSwap = ts3; } catch (e) { console.error(e); }
    }
    // 退版期間（C 版頁面的 SHELF_SRC 沒有 'lexp'）被洗成「老闆送的」的樂歷盤：照 career.got 補回來源（抽的時候一定是還沒擁有，所以原本就是 lexp）
    (s.career.got || []).forEach(function (id) { var e = shf[id]; if (e && e.own && e.src === 'gift') e.src = 'lexp'; });
    var tr = s.trial && typeof s.trial === 'object' && !Array.isArray(s.trial) ? s.trial : {};
    // 第 D 波棒三（CONTRACT §1）：試煉階級整理照引擎 trialFix（open 夾在 0…階數、pick 夾在 0…open、best 只留 0…階數的非負整數；其他鍵照留）
    if (E.trialFix) { try { s.trial = E.trialFix(C, tr); } catch (e) { console.error(e); s.trial = { open: 0, pick: 0, best: {} }; } }
    else {
      var tOpen = nn(tr.open), tb = {};
      if (tr.best && typeof tr.best === 'object' && !Array.isArray(tr.best)) Object.keys(tr.best).forEach(function (k2) { if (nn(tr.best[k2])) tb[k2] = nn(tr.best[k2]); });
      s.trial = { open: tOpen, pick: Math.min(nn(tr.pick), tOpen), best: tb };
    }
    s.regulars = fixRegulars(s.regulars);                     // 活店（SPEC-H §8）：形狀不對的欄位換回預設
    try { s.aceXp = E.fixAceXp ? E.fixAceXp(C, s.aceXp) : {}; } catch (_) { s.aceXp = {}; }   // v6 第 3 段王牌養成：只留頂點卡、正整數
    // v9 盆栽養成：開關開著、存檔裡有那一塊才檢查（壞的欄位換預設）；關著＝原樣留著、不補也不刪（沒有就不會多這個鍵）
    if ('plant' in s && plantOn()) { try { s.plant = PLC().fix(s.plant, plantCfg()); } catch (_) { delete s.plant; } }
    return s;
  }
  // 今日推薦存獨立鍵 .daily（舊碼整份寫回碰不到；SPEC-B §4.1）。UI.daily；改之前先 loadDaily() 重讀
  var DAILY_KEY = KEY + '.daily', DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  function loadDaily() {
    var o = null;
    try { var raw = W.localStorage.getItem(DAILY_KEY); if (raw) o = JSON.parse(raw); } catch (_) { o = null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return (UI.daily = null);
    var nn = function (x) { return typeof x === 'number' && Math.floor(x) === x && x >= 0 ? x : 0; };
    var c = typeof o.id === 'string' ? card(o.id) : null;
    return (UI.daily = { day: typeof o.day === 'string' && DAY_RE.test(o.day) ? o.day : '', id: c && !c.tier ? o.id : null, took: !!o.took,
      stamps: nn(o.stamps), claimed: nn(o.claimed),
      log: (Array.isArray(o.log) ? o.log : []).filter(function (x) { return x && typeof x === 'object' && typeof x.id === 'string'; }).map(function (x) {
        return { day: typeof x.day === 'string' && DAY_RE.test(x.day) ? x.day : '', id: x.id, k: x.k === 'claim' ? 'claim' : 'take' };
      }).slice(-60) });
  }
  function saveDaily() {
    if (UI.saveReadOnly || UI.noSave || !UI.daily) return;
    try { W.localStorage.setItem(DAILY_KEY, JSON.stringify(UI.daily)); } catch (_) { /* 寫不進去不影響遊戲 */ }
  }
  // 今日推薦集點卡（SPEC-B §4）：序章做完、不唯讀才有；日期只往前（晚 >2 天＝壞值）；改之前先 loadDaily() 重讀
  function dailyOn() { return !!(save && save.prologueDone && !UI.saveReadOnly); }
  function dayNum(k) { var m = DAY_RE.test(k || '') && k.split('-'); return m ? Date.UTC(+m[0], m[1] - 1, +m[2]) / 864e5 : NaN; }
  function dailyTunes() {   // 擁有最常見的兩個頻率（不到 5 張＝[]）
    var n = {}, k = 0;
    ownedIds().forEach(function (id) { var c = card(id); if (!c || c.tier) return; k++; if (c.tune) n[c.tune] = (n[c.tune] | 0) + 1; });
    return k < 5 ? [] : Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }).slice(0, 2);
  }
  function dailyTick() {
    if (!dailyOn() || !E.dailyPick) return false;
    var day = todayKey(), d = loadDaily() || (UI.daily = { day: '', id: null, took: false, stamps: 1, claimed: 0, log: [] });
    if (dayNum(d.day) - dayNum(day) > 2) d.day = '';
    if (!(day > d.day)) return false;
    try { d.id = E.dailyPick(C, { day: day, known: function (id) { return !!save.shelf[id]; }, owned: ownFn(), want: save.want, tunes: dailyTunes() }); } catch (e) { console.error(e); d.id = null; }
    d.day = day; d.took = false; UI.dailyNew = true; UI.dailyNagged = false;   // 新的一張（含跨午夜沒重新整理）：重新提醒一次
    saveDaily();
    return true;
  }
  function dailyCard() { var d = dailyOn() && UI.daily; return d && d.day === todayKey() && d.id && !d.took ? card(d.id) : null; }   // 今天的、還沒收
  function dropWant(id) { var i = save.want.indexOf(id); if (i < 0) return; save.want.splice(i, 1); if (save.run) save.run.want = save.want.slice(-200); }
  function dailyLog(d, id, k) { d.log.push({ day: todayKey(), id: id, k: k }); d.log = d.log.slice(-60); }
  function dailyTake() {
    var d = dailyOn() && loadDaily();
    if (!d || !d.id || d.took || !card(d.id)) return false;
    shelfOwn(d.id, 'daily'); dropWant(d.id);
    d.took = true; d.stamps++; dailyLog(d, d.id, 'take');
    saveDaily(); persist();
    return true;
  }
  function dailyRewards(d) { try { return E.dailyReward ? E.dailyReward(C, { n: d.claimed, owned: ownFn() }) : []; } catch (e) { console.error(e); return []; } }
  function dailyClaim(id) {
    var d = dailyOn() && loadDaily();
    if (!d || d.stamps < 7 || dailyRewards(d).indexOf(id) < 0) return false;   // 別的分頁剛換過：三張不一樣了
    shelfOwn(id, 'daily'); dropWant(id);
    d.stamps -= 7; d.claimed++; dailyLog(d, id, 'claim');
    saveDaily(); persist();
    return true;
  }
  function persist() {
    if (UI.saveReadOnly || UI.noSave) return;
    syncBring();
    try {
      W.localStorage.setItem(KEY, JSON.stringify(save)); bringSeen = bringKey(save.bring);
      W.localStorage.setItem(BRING_KEY, bringSeen);
    } catch (_) { /* 寫不進去不影響遊戲 */ }
  }
  // 主站帶來的那張（save.bring）跨分頁同步（審查：遊戲 A →「在頻率光譜找它」→ 光譜分頁 →「帶去店裡對決」開出遊戲分頁 C；
  //   C 收下寫進存檔，A 還開著、記憶體裡是舊的。A 一存檔整份寫回去就把它蓋掉）。bringSeen＝這個分頁上次讀到／寫進去的那張；
  //   存檔裡的跟它不一樣＝別的分頁收了新的（或用掉了）→ 改用存檔裡的。只同步 bring，其他欄位照舊（同一份存檔兩個分頁都在玩，後存的贏）
  //   小鍵 .bringKey＝上次 persist 的 bringKey：等於 bringSeen＝沒人動過，不 parse 整份（SPEC-B C6；舊碼分頁不寫它，接受）
  var bringSeen = '', BRING_KEY = KEY + '.bringKey';
  // 帶得進來＝卡在、不是頂點、不是傳奇（主線 M2：帶傳奇讓新手前三位太好打；史詩照帶）
  function bringOk(id) { var c = card(id); return !!c && E.canSeed(C, id) && E.rarity(c) !== 'legendary'; }
  function validBring(b) { return !!(b && typeof b === 'object' && typeof b.id === 'string' && bringOk(b.id)); }
  function bringKey(b) { return b ? b.id + '@' + b.at : ''; }
  function syncBring() {
    if (!save || UI.saveReadOnly || UI.noSave) return;
    var s = null;
    try {
      var bk = W.localStorage.getItem(BRING_KEY);
      if (bk !== null && bk === bringSeen) return;
      var raw = W.localStorage.getItem(KEY); if (!raw) return; s = JSON.parse(raw);
    } catch (_) { return; }
    if (!s || typeof s !== 'object' || s.v !== SAVE_V) return;
    var b = validBring(s.bring) ? { id: s.bring.id, at: s.bring.at } : null;
    if (bringKey(b) === bringSeen) return;               // 沒有別的分頁動過：這個分頁的（可能剛收下、剛用掉）照舊
    save.bring = b; bringSeen = bringKey(b);
  }
  // 唱片櫃：at＝哪一趟第一次認識（seedKey#runNo）；seen＝打開唱片櫃看過了沒（NEW 只標「這一趟新認識、還沒看過」的，ART-17）
  function runTag(r) { r = r || save.run; return r ? r.seedKey + '#' + (r.runNo || 1) : seedKey(); }
  function shelfAdd(id) {
    id = baseId(id); if (!id || !card(id) || save.shelf[id]) return false;
    save.shelf[id] = { at: runTag(), seen: false };
    return true;
  }
  function isNewOnShelf(id) { var s = save.shelf[baseId(id)]; return !!(s && !s.seen && s.at === runTag()); }
  // 擁有（從唱片櫃挑牌開局 §1 裁定 4）：src 'gift' 老闆送的（挑過那個王牌，那四張）、'run' 一趟留一張（店內取得：金框）、'boss' 打倒藏家拿到的王牌
  //   'start' 初始流派那張頂點卡（解鎖制，店主 11-16：新玩家第一次挑的那派；舊存檔＝save.lastAce 那派，loadSave 補）。
  //   已經擁有的不改來源。回傳這次是不是剛擁有
  //   'daily' 今日推薦（不是金框）
  //   'lexp' 樂歷升級抽到的（第 D 波 SPEC-D §2.2；不是金框、可當種子）
  //   'enc' 切磋贏來的（活店第二階段 SPEC-H §7.5、§8；唱片櫃模式收下的；不是金框、可當種子）
  var SHELF_SRC = ['gift', 'run', 'boss', 'start', 'daily', 'lexp', 'enc'];
  function shelfOwn(id, src) {
    id = baseId(id); if (!id || !card(id)) return false;
    shelfAdd(id);
    var e = save.shelf[id];
    if (e.own) return false;
    e.own = true; e.src = SHELF_SRC.indexOf(src) >= 0 ? src : 'gift'; e.ownAt = runTag();
    return true;
  }
  function isOwned(id) { var e = save.shelf[baseId(id)]; return !!(e && e.own); }
  function isStore(id) { var e = save.shelf[baseId(id)]; return !!(e && e.own && e.src === 'run'); }     // 店內取得（金框）
  function isLexp(id) { var e = save.shelf[id]; return !!(e && e.own && e.src === 'lexp'); }     // 第 D 波：樂歷升級抽到的
  function isEncSrc(id) { var e = save.shelf[id]; return !!(e && e.own && e.src === 'enc'); }    // 活店：切磋贏來的
  function ownedIds() { return Object.keys(save.shelf).filter(function (id) { return card(id) && isOwned(id); }); }
  // 可以當種子的＝擁有、而且不是頂點卡（頂點卡只展示）
  function seedableIds() { return ownedIds().filter(function (id) { return E.canSeed(C, id); }); }
  // ---- 解鎖制（店主 11-16「流派的頂點卡要透過遊戲蒐集才能解鎖」；scratchpad v5/unlock CONTRACT）：引擎從唱片櫃的「擁有」算（引擎不碰存檔）
  //   sv 沒給＝目前的 save（loadSave 裡還沒設好 save，傳正在讀的那份）
  function ownFn(sv) { sv = sv || save; return function (id) { var e = sv && sv.shelf && sv.shelf[id]; return !!(e && e.own); }; }
  function lastTier(sv) { sv = sv || save; return sv && TIERS.indexOf(sv.lastAce) >= 0 ? sv.lastAce : null; }
  // 已解鎖的派（擁有那派任一張頂點卡＋目前在玩的那派 lastAce）；一派都沒有＝新玩家，第一次挑的那派是初始流派
  function unlockedNow(sv) { return E.unlockedTiers ? E.unlockedTiers(C, ownFn(sv), { start: lastTier(sv) }) : TIERS.slice(); }
  // 擁有的頂點卡（?apex=1 挑王牌只能挑這些）：唱片櫃擁有的＋已解鎖各派預設那張
  function apexOwnedNow(sv) { return E.ownedApex ? own2(E.ownedApex(C, ownFn(sv), { tiers: unlockedNow(sv) }), sv) : []; }
  // v10：同一派第二張還沒給的先拿掉（ace2Left）
  function own2(ids, sv) { return ace10() ? ids.filter(function (id) { var t = E.tierOfApex(C, id); return id !== ace2nd(t) || !(ace2Left(t, sv) > 0); }) : ids; }
  // newRun／fixUnlock 的解鎖參數：已解鎖的派、初始流派、旗標開時擁有的頂點卡（旗標只看網址，每次載入照現在的旗標同步進 run）
  function unlockArgs(sv, start) { var o = { unlocked: unlockedNow(sv), start: start || lastTier(sv) }; if (UI.apex) o.apexOwned = apexOwnedNow(sv); return o; }
  // 介面棒（scratchpad v5/unlock CONTRACT 第 4 節）：流派名稱的代入值。第 D 波（SPEC-D §3.1）：名字＝經典流／冷門流／異端流（本身就帶軸），多給一字圖示 {icon}（比／借／拆）
  function tierVars(t) { return { title: (C.aceTitle || {})[t] || '', axis: ZH[(C.aceAxis || {})[t]] || '', icon: (C.aceIcon || {})[t] || '' }; }
  // 這一趟能換的（引擎 aceChoices：已解鎖的派；旗標開＝擁有的頂點卡）。沒有解鎖制的舊引擎＝三派都能換
  function choicesOf(r) {
    var ch = r && E.aceChoices ? E.aceChoices(r, C) : null;
    return { tiers: ch && Array.isArray(ch.tiers) && ch.tiers.length ? ch.tiers : TIERS.slice(), apex: ch && Array.isArray(ch.apex) ? own2(ch.apex) : null };
  }
  // 點老闆有沒有東西可以換：別的派解鎖了，或（旗標開）同一派收到別張
  function canSwapAny(r) {
    var ch = choicesOf(r);
    if (ch.tiers.length > 1 && (!ace10() || E.canSwitchAce(r, C))) return true;   // v10：兩位客人之間只能換同一派那張
    return !!(UI.apex && ch.apex && ch.apex.filter(function (id) { return E.tierOfApex ? E.tierOfApex(C, id) === r.ace : true; }).length > 1);
  }
  // 解鎖進度一行（標題、唱片櫃、樂歷頁）：「流派 1／3・下一派：經典流」；?apex=1 再加「頂點卡 n／45」。新玩家（一派都沒有）＝空字串
  function unlockLine() {
    var un = unlockedNow(); if (!un.length) return '';
    var out = [TU('unlockProg', { n: un.length })];
    var nx = E.nextUnlock ? E.nextUnlock(un) : null;
    if (nx) out.push(TU('unlockNext', tierVars(nx)));
    if (UI.apexTrial && E.apexCards) out.push(TU('apexProg', { n: apexOwnedNow().length, total: E.apexCards(C).length }));
    return out.join('・');
  }

  // ======================================================================= 樂歷（第 D 波棒一；scratchpad v5/wave-d SPEC-D §2、build1/CONTRACT.md）
  //   save.career＝{key, xp, spent, off, prof, tree, drawn, banked, lastGain}；等級、點數由引擎 Career 段算（careerLevel／careerPoints），畫面只寫回 xp／spent／off／prof／drawn。
  //   入口：標題第二行（Lv2 起）、結算頁那一行（明細 modal 裡「看樂歷頁」）、唱片櫃頁頭「樂歷」。過場卡（升級、抽盤、開階）在結算主鈕之後、開機入帳之後
  function CU(k, o) { var U = (C && C.career && C.career.ui) || {}; return fill(U[k] || '', o); }
  function careerOk() { return !!(E && E.careerLevel && E.talentArgs && E.careerGain && C && C.career && save && save.career); }
  function careerLv() { return careerOk() ? E.careerLevel(C, save.career.xp) : { level: 1, into: 0, need: 100, total: 0 }; }
  function careerPts() { return careerOk() ? E.careerPoints(C, save.career) : { level: 1, total: 0, spent: 0, left: 0 }; }
  // 下一趟開局帶進 newRun 的（talentArgs：Lv8 前只有錢類；關樂歷＝{}）
  //   v9：createRun 帶這一趟的 ?v9（nro.v9）＝talentArgs 照這一趟用不用板子給（板子＝board、舊七條不給）；沒帶＝照 content
  function careerArgs(v9) { if (!careerOk()) return {}; try { return E.talentArgs(C, save.career, { v9: v9 }) || {}; } catch (e) { console.error(e); return {}; } }
  function seedMaxNow() { return careerArgs().seedMax || E.CFG.seedMax; }
  function ladderHow(k) { var t = ((C.career && C.career.ui && C.career.ui.ladderHow) || {})[k]; return t ? '<p class="cx-open tr">' + esc(t) + '</p>' : ''; }   // 升級過場卡：怎麼用
  function ladderName(k) { return ((C.career && C.career.ui && C.career.ui.ladder) || {})[k] || ''; }
  // 細進度條（這一級 into／need）
  function careerBar(lv, cls) {
    var p = lv && lv.need > 0 ? Math.max(0, Math.min(100, Math.round(lv.into * 100 / lv.need))) : 100;
    return '<span class="cx-bar' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><i style="width:' + p + '%"></i></span>';
  }
  // 升級（from → to）：每一級 n（≥2、沒抽過）抽一張盤進唱片櫃（擁有、src 'lexp'；沒得抽就跳過、不補），記進 career.drawn（沒抽到也記，免得重抽）。
  //   回 [{lv, id（抽到的｜null）, lad:[剛好這一級開的階梯 key]}]（過場卡用）
  function careerUps(from, to) {
    var c = save.career, out = [];
    if (!Array.isArray(c.drawn)) c.drawn = [];
    for (var n = Math.max(2, (from | 0) + 1); n <= (to | 0); n++) {
      var id = null;
      if (c.drawn.indexOf(n) < 0) {
        try { id = E.careerDraw(C, c.key, n, ownFn()); } catch (e) { console.error(e); }
        if (!(id && card(id) && shelfOwn(id, 'lexp'))) id = null;
        c.drawn.push(n);
        if (id) { if (!Array.isArray(c.got)) c.got = []; if (c.got.indexOf(id) < 0) c.got.push(id); }   // 退版到 C 版頁面會把 src 'lexp' 洗成 'gift'：loadSave 照這張單補回
      }
      var lad = []; try { lad = (E.ladderAt(C, n, V9Q) || []).filter(ladOk).map(function (L) { return L.key; }).filter(ladderName); } catch (_) {}
      out.push({ lv: n, id: id, lad: lad });
    }
    return out;
  }
  // 開機入帳（SPEC-D §2.6；CONTRACT §3.1-2）：C 波 lexpBank 有非 0＝C 版頁面記的（升級前、退版期間）→ 照總額截、熟練度分派、lexpBank 金額鍵歸零（runs 計數照留）。
  //   先寫 career、再清 lexpBank、最後 persist 一次（中途當機＝下次再入）；入過帳的 runs[k] 標 banked（退版期間又記的下次只算沒標的）。吐司＋升級過場在標題畫面
  //   第 I 波 I-0 審查：曲線補級（careerRecurveBoot）在入帳之前跑——用入帳前的 xp 算舊曲線等級（＝drawn 抽到的那級）；入帳之後才算的話，
  //   入帳的 from 是新曲線等級、補級的 from 是入帳後的舊曲線等級，「舊曲線等級＋1…新曲線等級」那幾級兩邊都算進 from、永遠不抽
  function careerBoot() {
    if (!careerOk() || !E.careerDeposit || UI.saveReadOnly) return;
    careerRecurveBoot();
    var d = null; try { d = E.careerDeposit(C, save); } catch (e) { console.error(e); }
    if (!d) return;
    var c = save.career;
    c.xp = d.xp; c.prof = d.prof;
    (d.runs || []).forEach(function (k) { if (save.runs[k] && typeof save.runs[k] === 'object') save.runs[k].banked = 1; });
    ['base'].concat(E.LEXP_ROUTE || ['gig', 'home', 'promo', 'packet', 'demo']).forEach(function (k) { save.lexpBank[k] = 0; });
    UI.careerDeposit = { n: d.total, from: d.from, to: d.to, first: !!d.first };
    c.banked = true;
    UI.careerQ = (UI.careerQ || []).concat(careerUps(d.from, d.to));   // 補級的過場卡（低的那幾級）排在前面
    persist();
  }
  // 曲線改了（第 I 波 I-0；SPEC-I §7.5）：同樣的 xp 在新曲線可能高一級（2,000 從 Lv6 變 Lv7）——跨過、還沒抽過盤的那幾級補抽（careerUps 照 drawn 跳過抽過的），
  //   標題吐司「樂歷算法改了，補你 n 級。」＋過場卡。補完 drawn 就有 → 下次開機 missing 空、不再吐司（不用旗標）。點數由 xp 算、自動多
  function careerRecurveBoot() {
    if (!careerOk() || !E.careerRecurve || UI.saveReadOnly) return;
    var rc = null; try { rc = E.careerRecurve(C, save.career); } catch (e) { console.error(e); }
    if (!rc || !rc.missing || !rc.missing.length) return;
    var ups = careerUps(rc.from, rc.to).filter(function (x) { return rc.missing.indexOf(x.lv) >= 0; });
    UI.careerRecurve = { n: rc.missing.length };
    UI.careerQ = (UI.careerQ || []).concat(ups);
    persist();
  }
  // 一趟結束（recordRun）：這一趟的樂歷直接入帳（SPEC-D §2.1、§2.6-6；不再寫 lexpBank），熟練度記那派（落後 ×2），升級抽盤；明細留在 career.lastGain（at＝這一趟）
  function careerRecord(r, sum, ent, why) {
    var c = save.career, g;
    // 放棄（重新推門）：沒有新手 ×2；站著的那一位還沒打完就不算那一位（棒一審查：放棄刷樂歷）
    var quit = why === 'abandon', open = quit && !(E.posFought && E.posFought(r));
    // 第 I 波 I-0（SPEC-I §7.3 a）：新帳號第一趟（save.runs 還沒有任何一趟；這一趟 push 進去之前判）樂歷保底到 lexp.firstLv（放棄也給：一個帳號只有一次）
    var first = !(save.runs || []).some(function (e) { return e && typeof e === 'object'; });
    try { g = E.careerGain(C, sum, { best: r.farBefore | 0, tier: r.tier | 0, quit: quit, open: open, first: first }); } catch (e) { console.error(e); return; }
    ent.gain = { base: g.base, record: g.record, route: g.route, cut: g.cut, mul: g.mul, total: g.total };
    if (quit) ent.gain.quit = 1;
    if (g.first > 0) ent.gain.first = g.first;
    if (r.tier) ent.tier = r.tier | 0;
    if (r.careerOff) ent.off = 1;
    var lv0 = careerLv().level;
    c.xp = (+c.xp || 0) + g.total;
    var pg = { prof: c.prof, add: 0, lag: false, stamps: 0, levelUps: 0 };
    try { pg = E.profGain(C, c.prof, r.ace, g.total); c.prof = pg.prof; } catch (e) { console.error(e); }
    var lv1 = careerLv().level;
    // v9 天賦：本命履歷（這一趟有本命＝那一箱「最遠走到第幾位」取大的；只是紀錄）
    if (E.boardRecord && sum && sum.board) { try { var br = E.boardRecord(C, c, sum); if (br && br.up) save.career = c = br.career; } catch (e) { console.error(e); } }
    c.lastGain = Object.assign({ at: runTag(r), ace: r.ace, off: !!r.careerOff, prof: { add: pg.add, lag: !!pg.lag, stamps: pg.stamps | 0, levelUps: pg.levelUps | 0 } }, g);
    var ups = careerUps(lv0, lv1), q = ups.slice();
    if ((pg.levelUps | 0) > 0) q.push({ prof: r.ace, n: E.profLevel(C, c.prof[r.ace]).level, up: pg.levelUps | 0 });   // up：升了幾級（?fac=1＝派點 +up）
    if (why === 'abandon') { if (lv1 > lv0) toastAfter(CU('lvUp', { n: lv1 }), 'gold'); return; }   // 放棄（重新推門）：接著就開新的一趟，不演過場卡，吐司說一聲
    UI.careerQ = (UI.careerQ || []).concat(q);
  }
  // 這一趟的明細：剛結束那趟＝career.lastGain；舊的（重新整理、看上一趟結算）照 runSummary 重算（沒有熟練那行）。
  //   C 版頁面打完、記進 lexpBank 的那一趟（runs 裡那筆有 lexp 沒 gain）：開機入帳是一筆總額（照總額截、沒有破紀錄與 ×2），沒有這一趟自己的數字 → null（結算頁不出那一行）
  function gainOf(r) {
    var L = save.career && save.career.lastGain, tag = runTag(r), o = { best: r.farBefore | 0, tier: r.tier | 0 };
    if (L && L.at === tag && typeof L.total === 'number') return L;
    for (var i = save.runs.length - 1; i >= 0; i--) {
      var e = save.runs[i];
      if (e && typeof e === 'object' && e.seedKey + '#' + (e.runNo || 1) === tag) {
        if (!e.gain) return null;
        if (e.gain.quit) { o.quit = true; o.open = !(E.posFought && E.posFought(r)); }   // 放棄的那一趟照 careerRecord 的算法重算（沒有 ×2、沒打完的那位不算）
        if (e.gain.first) o.first = true;                                                  // 第 I 波 I-0：第一趟保底（careerRecord 記的 gain.first）
        break;
      }
    }
    try { return E.careerGain(C, E.runSummary(r), o); } catch (_) { return null; }
  }
  // 結算明細（點「樂歷 +n ›」）：走了幾位・最多連贏（0 不出）・破紀錄・路線（已到上限）・×階級・新手 ×2・熟練蓋章・關樂歷；底下這一級進度＋「看樂歷頁」
  function careerGainSheet(r) {
    var g = gainOf(r); if (!g) return;
    var K = E.careerCfg(C), X = K.lexp, sum = E.runSummary(r), from = sum.from > 1 ? sum.from : 1;
    var fought = typeof g.fought === 'number' ? g.fought : Math.max(0, (sum.reached | 0) - from + 1), bs = sum.bestStreak | 0;
    var parts = [CU('partPos', { k: fought, n: X.pos * fought })];
    if (bs > 0) parts.push(CU('partStreak', { k: bs, n: X.streak * bs }));
    if (g.record) parts.push(CU('partRecord', { n: g.record }));
    if (g.route || g.cut) parts.push(CU('partRoute', { n: g.route }) + (g.cut > 0 ? CU('partCut') : ''));
    if (g.tier) parts.push(CU('partTier', { m: g.tierMul, k: g.tier }));
    if (g.low > 1) parts.push(CU('partLow', { n: X.lowBelow, m: g.low }));
    if (g.first > 0) parts.push(CU('partFirst', { n: X.firstLv }));                       // 第 I 波 I-0：「第一趟：樂歷保底到 Lv2」
    var pr = g.prof && g.prof.stamps > 0 ? CU('partProf', { title: (C.aceTitle || {})[g.ace] || '', n: g.prof.stamps }) : '';
    var lv = careerLv();
    var html = '<div class="cx-gain"><div class="lb-h1">' + esc(CU('gainTitle', { n: g.total })) + '</div>' +
      '<ul class="cx-parts">' + parts.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      (g.cut > 0 ? '<p class="sub">' + esc(CU('routeCap')) + '</p>' : '') +
      (pr ? '<p class="sub cx-prof">' + esc(pr) + '</p>' : '') + (g.off ? '<p class="sub">' + esc(CU('partOff')) + '</p>' : '') +
      '<div class="cx-lvrow"><b>' + esc(CU('title', { n: lv.level })) + '</b><span class="n">' + esc(CU('bar', { a: lv.into, b: lv.need })) + '</span></div>' + careerBar(lv, 'big') +
      '<button type="button" class="lb-btn wide key cx-topage" data-a="cxpage">' + esc(CU('toPage')) + '</button></div>';
    var m = modal('cxgain', html);
    var b = qs('[data-a=cxpage]', m); if (b) b.addEventListener('click', function (e) { stopEv(e); sfx('tick'); closeModal(); openPage('career'); });
  }
  // 過場卡（SPEC-D §2.8-4）：一次一張、點一下下一張；熟練升級接在最後一張。
  //   第 I 波 I-0（SPEC-I §7.3 d）：一次升兩級以上（第一趟可能 4 級）合成一張清單卡「升到 Lv5！」＋天賦點 +n＋抽到的盤縮圖一列＋「新開：…」（有新開的階梯才出），停住等點。
  //   最後一張有「去點天賦」（有沒點的點數才出）＋「繼續」。回 Promise：'talent'｜'done'
  function careerCards(q) {
    q = (q || []).slice(); UI.careerQ = [];
    var lvs = q.filter(function (x) { return x && x.lv; }), profs = q.filter(function (x) { return x && x.prof; });
    var tiers = q.filter(function (x) { return x && x.tierOpen > 0; });   // 第 D 波棒三：開了下一階（recordRun；SPEC-D §5.4）
    var cards = lvs.length > 1 ? [{ list: lvs.length, lv: lvs[lvs.length - 1].lv, ids: lvs.map(function (x) { return x.id; }).filter(Boolean),
      lad: [].concat.apply([], lvs.map(function (x) { return x.lad || []; })) }] : lvs.slice();
    tiers.forEach(function (x) { cards.push({ tierOpen: x.tierOpen, text: x.text || '' }); });   // 升級那幾張之後；熟練升級照舊接在最後一張
    if (profs.length && !cards.length) cards.push({ profOnly: true });
    if (!cards.length) return Promise.resolve('done');
    return new Promise(function (res) {
      var i = 0, s = null;
      // 熟練升級那行：?fac=1 時後面接「派點 +n」（棒三審查：原本只寫「經典流 熟練 Lv7」，看不出多了派點）
      function profHTML() { return profs.map(function (x) { var up = Math.max(1, x.up | 0);
        return '<p class="cx-open prof">' + esc(CU('profUp', { title: (C.aceTitle || {})[x.prof] || '', n: x.n })) + (treeOn() && FU('treePtsUp') ? '<span class="pp">' + esc(FU('treePtsUp', { n: up })) + '</span>' : '') + '</p>'; }).join(''); }
      function draw() {
        var k = cards[i], last = i === cards.length - 1, P = careerPts(), TP = last && !(P.left > 0) && treePtsLeft();   // TP：天賦點用完、派點有剩＝最後一張的鈕改「去點派樹」
        var ids = k.list ? k.ids : (k.id ? [k.id] : []), many = ids.length > 1;
        var h = '<div class="cx-card' + (k.list ? ' list' : '') + (k.tierOpen ? ' tier' : '') + '" data-a="next"' + (k.tierOpen ? ' data-tier="' + k.tierOpen + '"' : '') + '>' +
          (k.tierOpen ? '<div class="cx-hd tr"><b>' + esc(TU('tierOpen', { k: k.tierOpen, text: k.text })) + '</b></div>' +   // 第 D 波棒三：「開了第 k 階：…」＋怎麼選、樂歷倍率
            '<p class="cx-open tr">' + esc(TU('tierOpenSub', { m: trialMulTx(k.tierOpen) })) + '</p>' :
          k.profOnly ? '' : '<div class="cx-hd"><b>' + esc(k.list ? CU('lvList', { n: k.lv }) : CU('lvUp', { n: k.lv })) + '</b>' + (k.list ? '<span class="sub">' + esc(CU('lvPts', { n: k.list })) + '</span>' : '') + '</div>') +
          (ids.length ? '<div class="cx-got' + (many ? ' many' : '') + '"><span class="cvs">' + ids.slice(0, 6).map(function (id) { return coverHTML(card(id), { info: false, badge: false }); }).join('') + '</span>' +
            '<span class="tx"><b>' + esc(many ? CU('drawGotN', { n: ids.length }) : CU('drawGot')) + '</b>' + (!many && card(ids[0]) ? '<small>' + esc(card(ids[0]).artist + '《' + card(ids[0]).album + '》') + '</small>' : '') + '</span></div>' : '') +
          (k.list ? (k.lad.length ? '<p class="cx-open">' + esc(CU('lvNew', { list: k.lad.map(ladderName).filter(Boolean).join('、') })) + '</p>' + k.lad.map(ladderHow).join('') : '')
            : (k.lad || []).map(function (key) { return '<p class="cx-open">' + esc(CU('ladderOpen', { name: ladderName(key) })) + '</p>' + ladderHow(key); }).join('')) +
          (last ? profHTML() : '') +
          '<div class="foot' + (last && (P.left > 0 || TP) ? ' two' : '') + '">' + (last && P.left > 0 ? '<button type="button" class="lb-btn key" data-a="talent">' + esc(CU('goTalent')) + '</button>' :
            TP ? '<button type="button" class="lb-btn key" data-a="tree">' + esc(FU('goTree')) + '</button>' : '') +
          '<button type="button" class="lb-btn pri key" data-a="next">' + esc(CU('cardNext')) + '</button></div>' +
          (cards.length > 1 ? '<span class="cx-n" aria-hidden="true">' + (i + 1) + '／' + cards.length + '</span>' : '') + '</div>';
        if (s && s.isConnected) { s.innerHTML = h; if (ace10()) guardClicks(s); focusFirst(s); } else { s = floatSheet(h, 'cxcard'); s.addEventListener('click', onClick); }
        talkGuard(s); if (s._spot) s._spot.n = 1;                      // 停一下再按「繼續」的第一下就算（底下那顆、前一張那顆都在同一個地方）；一路連點的照舊擋。自己跳出來、整張都是「繼續」：手指正要按底下那顆的人，這張還沒看到就收掉了（v143 審查；打贏藏家收到的那張同一個做法）
        sfx(i ? 'tick' : 'win');
        autoAct(function () { var b = qs('[data-a=next].lb-btn', s); if (b) b.click(); }, 400);
      }
      function close(v) { if (s) { s.remove(); syncFloat(); } if (save.run && save.run.cxq) { delete save.run.cxq; persist(); } res(v); }
      function onClick(e) {
        var a = e.target.closest && e.target.closest('[data-a]'); if (!a) return;
        var act = a.getAttribute('data-a');
        if (act === 'talent') { sfx('tick'); close('talent'); return; }
        if (act === 'tree') { sfx('tick'); UI.careerTab = 'tree'; close('talent'); return; }   // 開樂歷頁的派樹分頁（呼叫端照 'talent' 開樂歷頁）
        if (act !== 'next') return;
        if (i < cards.length - 1) { i++; draw(); } else close('done');
      }
      draw();
    });
  }
  // 一趟裡就看得到樂歷（第 I 波 I-0；SPEC-I §7.3 b、CONTRACT §4）：攤位面板標題列底下一條細條「樂歷 這一趟 至少 +n」＋這一趟結束會到的等級與進度條（I-3a 起搬到市集頂列）。
  //   n＝engine careerLive（不乘新手 ×2、沒有第一趟保底、還沒打的這一位不算＝現在放棄也拿得到；攤位之間只會越來越多）；只顯示，入帳照舊在一趟結束（recordRun）。
  //   跨過一級的那一刻（算出的等級比上次畫的大）：細條金色閃、寫「Lv n！這一趟結束就能點天賦」，停 ≥3 秒、之後點一下收回原本那行；不另跳老闆泡泡。
  //   上次畫的等級記在記憶體（UI.liveLv[runTag]；這一趟在這一頁開的＝開局等級）：重新整理後第一次只畫、不閃
  var LIVE_HOLD = 3000;
  function careerLiveOf(r) {
    if (!r || !careerOk() || !E.careerLive || inPrologue(r) || !CU('live')) return null;
    var L = null; try { L = E.careerLive(C, r, { best: r.farBefore | 0, tier: r.tier | 0, xp: save.career.xp }); } catch (e) { console.error(e); return null; }
    if (!L || !(L.n > 0)) return null;
    var mem = UI.liveLv || (UI.liveLv = {}), tag = runTag(r), prev = mem[tag], up = typeof prev === 'number' && L.level > prev;
    mem[tag] = Math.max(L.level, typeof prev === 'number' ? prev : 0);
    var p = L.need > 0 ? Math.max(0, Math.min(100, Math.round(L.into * 100 / L.need))) : 100;
    var norm = CU('live', { n: L.n }), upTx = CU('liveUp', { n: L.level });
    var html = '<div class="cx-live' + (up ? ' up' : '') + '" data-a="cxlive" role="status" data-lv="' + L.level + '" data-n="' + L.n + '">' +
      '<span class="t">' + esc(up ? upTx : norm) + '</span><span class="lv">' + esc(CU('liveLv', { n: L.level })) + '</span>' +
      '<span class="cx-bar sm" aria-hidden="true"><i style="width:' + p + '%"></i></span></div>';
    return { html: html, up: up, live: L, norm: norm };
  }
  function careerLiveBind(node, o) {
    if (!node || !o.up) return;
    var t0 = now();
    sfx('ding');
    node.addEventListener('click', function (e) {
      stopEv(e);
      if (!node.classList.contains('up') || now() - t0 < LIVE_HOLD / (FAST ? 4 : 1)) return;   // 停 ≥3 秒（?fast=1 照速度縮）才收
      node.classList.remove('up'); var t = qs('.t', node); if (t) t.textContent = o.norm;
    });
  }
  // 標題第二行（SPEC-D §2.8-3；Lv2 起）：「樂歷 Lv 7・下一個：Lv8 戰力天賦 ›」（矮螢幕＝「樂歷 Lv 7 ›」；整行可點＝開樂歷頁）；有沒點的點數＝Lv 後面小圓點
  function careerLineHTML() {
    if (!careerOk() || firstEver()) return '';
    var lv = careerLv(); if (lv.level < 2) return '';
    var nx = null; try { nx = ladNext(lv.level); } catch (_) {}
    var dot = careerPts().left > 0 || treePtsLeft() ? '<i class="cx-dot" aria-hidden="true"></i>' : '';   // 棒三審查：?fac=1 派點有剩也亮（原本只看天賦點）
    var mark = function (t) { return esc(t).replace('\u0001', lv.level + dot); };
    var full = nx && ladderName(nx.key) ? CU('line', { n: '\u0001', m: nx.lv, name: ladderName(nx.key) }) : CU('lineAll', { n: '\u0001' });
    return '<p class="lb-foot cxline"><button type="button" class="key" data-a="career" aria-label="' + esc(full.replace('\u0001', lv.level)) + '">' +
      '<span class="full">' + mark(full) + '</span><span class="short">' + mark(CU('lineShort', { n: '\u0001' })) + '</span></button></p>';
  }
  // ======================================================================= 試煉階級（第 D 波棒三；SPEC-D §5；契約 build3/CONTRACT.md §2）
  //   save.trial＝{open, pick, best:{階: 最遠}}（loadSave 走 engine trialFix）。新帳號 open 0＝推門那列、最遠短版、樂歷頁那行都不出。
  //   推門那列（標題）：‹ 第 k 階 ›（0…open；改了就存 pick）＋點中間開「試煉階級」面板（每一階新加的那條、樂歷倍率、過關紀錄；點一階＝選它）。
  //   >600px 高：下面多一行「這一階：…・另外 n 條 ›」；≤600px（375×548 標題區零餘裕，棒一 FINAL §3-3）：跟樂歷第二行併成同一列、不加高，那一行不出（點中間看）
  function trialOk() { return !!(E && E.trialTiers && E.trialFix && C && C.trial && save && save.trial); }
  // 試煉階級的名字與那一行：一律叫 engine trialTiers（v9 的一趟「話少」換成「手快」；NOTES-DUEL「給畫面那一棒」）。
  //   這裡用到的都是「下一趟」那一階（標題推門那列、試煉階級面板、開了下一階的過場卡）＝照開新的一趟時會拍的快照（?v9=… 或 C.v9）
  function trialTiersNow() {
    if (!trialOk()) return [];
    try { var x = typeof E.v9Of === 'function' ? E.v9Of(C, V9Q != null ? { v9: V9Q } : {}) : null; return E.trialTiers(C, x) || []; } catch (_) { return []; }
  }
  function trialNow() { if (!trialOk()) return { open: 0, pick: 0, best: {} }; try { return E.trialFix(C, save.trial); } catch (_) { return { open: 0, pick: 0, best: {} }; } }
  function trialPickNow() { if (!trialOk() || !E.trialPick) return 0; try { return E.trialPick(C, save.trial) | 0; } catch (_) { return 0; } }
  function trialMulTx(k) { var m = 1; try { m = E.trialMul ? E.trialMul(C, k) : 1 + 0.1 * k; } catch (_) {} return String(Math.round(m * 100) / 100); }
  // 第一行最遠的短版（SPEC-D §2.8-3）：「最遠 34（第 3 階 22）」——階＝推門那列選的那一階（有紀錄才寫）；選第 0 階＝有紀錄的最高那一階
  function trialBestTx() {
    var T = trialNow(), far = save.best.far | 0; if (!(T.open > 0) || !far) return '';
    var k = T.pick > 0 && (T.best[T.pick] | 0) > 0 ? T.pick : 0;
    if (!k) Object.keys(T.best).forEach(function (x) { var n = +x; if (n > k && (T.best[x] | 0) > 0) k = n; });
    var nf = farNow(), m = k > 0 ? T.best[k] | 0 : 0; if (nf > 0 && (save.run.tier | 0) === k) m = Math.max(m, nf);
    return k > 0 ? CU('bestTier', { n: Math.max(far, nf), k: k, m: m }) : '';
  }
  // v143（自己試玩）：正在打的這一趟走到第幾位（標題第一行用；剛蓋過「破紀錄！」，回標題不能還寫舊紀錄。存檔不動，收了才記）。沒在打、舊牌桌＝0
  //   剛打贏、還在領獎或升級（r.pos 還沒往前）＝已經贏到下一位了，多算一位（跟 toRecordN 同一個算法；審查 ui2-1）
  function farNow() {
    var r = save.run; if (!r || r.over || !v9r(r, 'duel.board')) return 0;
    return (r.pos | 0) + (r.pending && /^(reward|level)$/.test(r.pending.type) ? 1 : 0);
  }
  // 推門那列（標題）；open 0＝''
  function trialRowHTML() {
    var T = trialNow(), L = trialTiersNow(); if (!(T.open > 0) || !L.length) return '';
    var k = T.pick, cur = k > 0 ? L[k - 1] : null;
    // 有一趟在打（棒三審查）：這一列選的是「下一趟」（重新推門）的階——小標改「下一趟」；這一趟的階寫在「繼續試煉」那顆的副字（runWhere）
    var nx = !!(save.run && !save.run.over), lab = nx ? TU('tierRowNext') : TU('tierRow');
    var mid = '<span class="k full">' + esc(lab) + '</span><span class="k short">' + esc(nx ? lab : TU('tierShort')) + '</span>' +
      '<b>' + esc(k > 0 ? TU('tierN', { k: k }) : TU('tierZero')) + '</b>' + (k > 0 ? '<small>' + esc(TU('tierReward', { m: trialMulTx(k) })) + '</small>' : '');
    var row = '<div class="lb-foot tierrow' + (nx ? ' next' : '') + '" data-tut="tier" data-k="' + k + '">' +
      '<button type="button" class="tr-arr key" data-a="tierDn" aria-label="' + esc(TU('tierDn')) + '"' + (k > 0 ? '' : ' disabled') + '><span aria-hidden="true">‹</span></button>' +
      '<button type="button" class="tr-mid key" data-a="tierInfo" aria-label="' + esc(lab + ' ' + (k > 0 ? TU('tierN', { k: k }) : TU('tierZero')) + '，' + TU('tierAll')) + '"><span class="chip">' + mid + '</span></button>' +   // 點擊區 44 高、看得到的框（chip）矮一點：≤600px 上下 −7 疊進留白也不壓到最遠那行
      '<button type="button" class="tr-arr key" data-a="tierUp" aria-label="' + esc(TU('tierUp')) + '"' + (k < T.open ? '' : ' disabled') + '><span aria-hidden="true">›</span></button></div>';
    var nw = cur ? TU('tierNew', { text: cur.text }) : TU('tierZeroSub');
    // 「另外 n 條」：只是說明（棒三審查：原本是 16 高的金字連結、下緣貼著樂歷那顆，點偏就開錯頁）——入口只有上面 44 高的中間那顆
    var more = k > 1 ? '<span class="tr-more">' + esc(TU('tierMore', { n: k - 1 })) + '</span>' : '';
    return row + '<p class="lb-foot sm tiernew"><span class="t">' + esc(nw) + '</span>' + more + '</p>';
  }
  // 改了選哪一階：存 pick、標題那列與第一行最遠當場換（不重畫標題、鏡頭不動）
  function trialSetPick(k) {
    var T = trialNow(); k = Math.max(0, Math.min(T.open, k | 0));
    if (k === T.pick) return false;
    save.trial = Object.assign({}, T, { pick: k }); persist();
    if (UI.screen === 'title' && UI.panel) trialTitleSync(UI.panel);
    return true;
  }
  function trialTitleSync(root) {
    var wrap = qs('.lb-tcx', root); if (!wrap) return;
    var old = qsa('.tierrow,.tiernew', wrap), html = trialRowHTML();
    old.forEach(function (x) { x.remove(); });
    wrap.insertAdjacentHTML('afterbegin', html);
    var inf = qs('.lb-foot.info .t', root); if (inf) inf.textContent = titleInfoLine();
  }
  // 「試煉階級」面板（點推門那列中間、「另外 n 條 ›」）：第 0 階＋開了的每一階（名字、新加的那條、樂歷倍率、過關／最遠紀錄）＋下一階（灰：打倒第 20 位藏家開）。
  //   點一階＝選它（存 pick、標題那列跟著換）；第 k 階＝第 1 到 k 條全部算
  function trialSheet() {
    var L = trialTiersNow(); if (!L.length) return;
    var draw = function () {
      var T = trialNow(), rows = [];
      for (var k = 0; k <= Math.min(L.length, T.open + 1); k++) {
        var lock = k > T.open, x = k > 0 ? L[k - 1] : null, best = T.best[k] | 0, passed = k < T.open;
        var rec = lock ? TU('tierHow') : [passed ? TU('tierPassed') : '', best ? TU('tierFar', { n: best }) : TU('tierNone')].filter(Boolean).join('・');
        rows.push('<li class="' + (lock ? 'lock' : '') + (k === T.pick && !lock ? ' on' : '') + '">' + (lock ? '<div class="tr-it">' : '<button type="button" class="tr-it key" data-k="' + k + '" aria-pressed="' + (k === T.pick ? 'true' : 'false') + '">') +
          '<span class="hd"><b>' + esc(k > 0 ? TU('tierN', { k: k }) + '・' + x.name : TU('tierZero')) + '</b>' + (k > 0 && !lock ? '<span class="m">' + esc(TU('tierReward', { m: trialMulTx(k) })) + '</span>' : '') +
          (k === T.pick && !lock ? '<span class="ck">' + esc(TU('tierPicked')) + '</span>' : '') + (lock ? lockIcon(10) : '') + '</span>' +
          (x ? '<span class="tx">' + esc(x.text) + '</span>' : '') + '<span class="rc' + (passed ? ' pass' : '') + '">' + esc(rec) + '</span>' + (lock ? '</div>' : '</button>') + '</li>');
      }
      return '<div class="tr-sheet"><h2>' + esc(TU('tierRow')) + '</h2><p class="sub">' + esc(TU('tierStack')) + '</p><ol class="tr-list">' + rows.join('') + '</ol></div>';
    };
    var m = modal('trialsheet', draw());
    var pane = qs('.pane', m) || m;
    // 打開時捲到選中的那一階（棒三審查：十三階開滿約 1260 高，選第 12 階的人一打開只看得到第 0–4 階）——整個彈窗在捲（.lb-modal overflow-y），選中那顆放在畫面中間
    var on = qs('.tr-list li.on', pane);
    if (on && m.scrollHeight > m.clientHeight + 1) { var mr = m.getBoundingClientRect(), orr = on.getBoundingClientRect(); m.scrollTop = Math.max(0, Math.round(m.scrollTop + orr.top - mr.top - (m.clientHeight - orr.height) / 2)); }
    pane.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return;
      stopEv(e); sfx('tick');
      trialSetPick(+b.getAttribute('data-k'));
      var box = qs('.tr-sheet', pane), keep = m.scrollTop;   // 整個彈窗在捲（.lb-modal overflow-y）
      if (box) { box.outerHTML = draw(); m.scrollTop = keep; }
    });
  }
  // 第一行（最遠＋唱片櫃）：試煉開了以後最遠寫短版
  function titleInfoLine() {
    var far = save.best.far | 0, sh = shelfCount();
    var farOff = far > 0 && careerOk() && save.runs.some(function (x) { return x && x.off && (x.reached | 0) === far; });
    var bt = trialBestTx();
    if (far > 0 && farNow() > far) { far = farNow(); farOff = false; }   // 正在打的這一趟已經走得更遠＝照它寫；沒打過任何一趟的不寫
    return [far ? (bt || fill((C.summary && C.summary.best) || '', { n: far })) + (farOff ? '・' + CU('offBest') : '') : '', sh.n ? '唱片櫃 ' + sh.n + '／' + sh.total : ''].filter(Boolean).join('・');
  }

  // 樂歷頁（openPage('career')；SPEC-D §2.8-2）：頭（Lv、進度條、天賦點）→ 天賦表（一類一組，＋／－ 44×44）→ 全部重配 → 關掉樂歷（Lv10+）→ 解鎖階梯 → 流派與攤位 → 熟練度
  function renderCareer(pg, top0) {
    var sc0 = qs('.lb-scroll', pg), keepTop = top0 ? 0 : sc0 ? sc0.scrollTop : 0;
    pg.innerHTML = '';
    var c = save.career, K = E.careerCfg(C), U = (C.career && C.career.ui) || {}, lv = careerLv(), P = careerPts();
    var bar = el('div', 'lb-top page', '<div class="tt">' + esc(CU('page')) + '</div><button type="button" class="lnk" data-a="close">關閉</button>');
    pg.appendChild(bar);
    qs('[data-a=close]', bar).addEventListener('click', function (e) { stopEv(e); closePage(); });
    // v9 天賦板子開著（E.talOn：C.v9.on＋C.v9.tal 至少一排成立）：分頁「天賦｜階梯與熟練度」（?fac=1 再加「派樹」）＝renderTal；關著＝下面原本那一頁，一個字不動
    var BV = talView(); if (BV) { renderTal(pg, keepTop, BV); return; }
    // 第 D 波棒三（SPEC-D §2.8-2、§3.7；?fac=1 才有）：分頁「天賦｜派樹」。旗標關＝沒有分頁、派樹一行都不畫
    if (treeOn()) {
      var tab = UI.careerTab === 'tree' ? 'tree' : 'talent', tdot = treeAces().some(treeCanBuy);
      var tb = el('div', 'cx-tabs', ['talent', 'tree'].map(function (t) {
        return '<button type="button" class="key' + (t === tab ? ' on' : '') + '" role="tab" data-tab="' + t + '" aria-selected="' + (t === tab ? 'true' : 'false') + '">' +
          esc(t === 'tree' ? FU('treeTab') : CU('tabTalent')) + (t === 'tree' && tdot ? '<i class="cx-dot" aria-hidden="true"></i>' : t === 'talent' && P.left > 0 ? '<i class="cx-dot" aria-hidden="true"></i>' : '') + '</button>';
      }).join(''));
      tb.setAttribute('role', 'tablist');
      pg.appendChild(tb);
      tb.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-tab]'); if (!b) return;
        stopEv(e); var t = b.getAttribute('data-tab'); if (t === tab) return;
        UI.careerTab = t; sfx('tick'); renderCareer(pg, true);
      });
      if (tab === 'tree') { renderTree(pg, keepTop); return; }
    }
    var powerOpen = K.talents.filter(function (T) { return T && T.cat === 'power'; }).reduce(function (m, T) { return Math.min(m, T.open | 0); }, 99);
    var last = c.lastGain && typeof c.lastGain.total === 'number' ? CU('lastLine', { n: c.lastGain.total }) : '';
    var body = el('div', 'lb-scroll');
    body.innerHTML = '<div class="lb-pad cx-page">' +
      cxHeadHTML(lv, P) +
      (lv.level < powerOpen ? '<p class="note cx-later">' + esc(CU('powerLater', { n: powerOpen })) + '</p>' : '') +
      (last ? '<p class="sub cx-last">' + esc(last) + '</p>' : '') + '<p class="sub cx-nr">' + esc(CU('nextRun')) + '</p>' +
      cxGroupsHTML(lv, P) +
      cxRespecHTML(P) +
      cxLowerHTML(lv) +
      '</div>';
    pg.appendChild(body);
    if (keepTop) body.scrollTop = keepTop;
    body.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-buy],[data-sell],[data-a]'); if (!b || b.disabled) return;
      cxAct(pg, b);
    });
  }
  // ---- 樂歷頁的幾段（原本那一頁＝開關關著整頁照用；v9 天賦板子開著時「天賦」「階梯與熟練度」兩個分頁各拿要的那幾段；字串跟拆出來之前一個字都一樣）
  //   頭：樂歷 Lv n・天賦點 n・進度條・這一級 a／b・下一級還要 n
  function cxHeadHTML(lv, P) {
    return '<div class="cx-head"><b class="lv">' + esc(CU('title', { n: lv.level })) + '</b><span class="pts' + (P.left > 0 ? ' has' : '') + '">' + esc(CU('points', { n: Math.max(0, P.left) })) + '</span></div>' +
      careerBar(lv, 'big') + '<p class="sub cx-nx"><span>' + esc(CU('bar', { a: lv.into, b: lv.need })) + '</span><span>' + esc(CU('nextLv', { n: Math.max(0, lv.need - lv.into) })) + '</span></p>';
  }
  //   天賦表：一類一組（only＝只畫這幾組的 key；板子開著＝只畫 'safe'：備用說情＋新手保底）
  function cxGroupsHTML(lv, P, only) {
    var c = save.career, K = E.careerCfg(C), U = (C.career && C.career.ui) || {};
    var nm = function (id) { return (U.names || {})[id] || id; };
    function row(T) {
      var k = (c.spent || {})[T.id] | 0, open = !T.soon && lv.level >= (T.open | 0), maxed = T.max > 0 && k >= T.max;
      var cost = maxed ? 0 : E.talentCost(C, T.id, k + 1);
      var fx = fill((U.fx || {})[T.id] || '', { n: T.id === 'money' ? E.moneyText(K.talentFx.money) : '' });
      var state = T.soon ? CU('soon') : !open ? CU('lock', { n: T.open }) : maxed ? CU('maxed') : CU('cost', { n: cost });
      var canBuy = open && !maxed && P.left >= cost, canSell = k > 0;
      return '<div class="cx-row' + (T.soon ? ' soon' : !open ? ' lock' : '') + '" data-id="' + esc(T.id) + '"><div class="tx">' +
        '<div class="nm"><b>' + esc(nm(T.id)) + '</b>' + (open || k ? '<span class="now">' + esc(CU('now', { n: k })) + '</span>' : '') + '</div>' +
        '<div class="fx">' + esc(fx) + (T.cat === 'money' && !T.soon ? '<span class="mo">' + esc(CU('moneyOnly')) + '</span>' : '') + '</div>' +
        '<div class="st">' + (!open && !T.soon ? lockIcon(10) : '') + esc(state) + '</div></div>' +
        (T.soon ? '' : '<div class="pm"><button type="button" class="lb-btn key" data-sell="' + esc(T.id) + '" aria-label="' + esc(nm(T.id) + ' ' + CU('sell')) + '"' + (canSell ? '' : ' disabled') + '>－</button>' +
          '<button type="button" class="lb-btn key" data-buy="' + esc(T.id) + '" aria-label="' + esc(nm(T.id) + ' ' + CU('buy')) + '"' + (canBuy ? '' : ' disabled') + '>＋</button></div>') + '</div>';
    }
    return (U.groups || []).filter(function (G) { return !only || only.indexOf(G.key) >= 0; }).map(function (G) {
      var rows = K.talents.filter(function (T) { return T && (G.cats || []).indexOf(T.cat) >= 0; }).map(row).join('');
      if (G.key === 'safe') rows += '<div class="cx-row auto"><div class="tx"><div class="nm"><b>' + esc(nm('safety')) + '</b><span class="now">' + esc(CU('auto')) + '</span></div><div class="fx">' + esc((U.fx || {}).safety || '') + '</div></div></div>';
      return rows ? '<section class="cx-grp"><div class="lb-h2">' + esc(G.name) + '</div>' + rows + '</section>' : '';
    }).join('');
  }
  function cxRespecHTML(P) { return '<div class="cx-respec"><button type="button" class="lb-btn wide key" data-a="respec"' + ((P.spent | 0) > 0 ? '' : ' disabled') + '>' + esc(CU('respec')) + '</button></div>'; }
  //   下半頁：關掉樂歷（Lv10 起）、解鎖階梯、流派與攤位、熟練度
  function cxLowerHTML(lv) {
    var c = save.career, K = E.careerCfg(C);
    // 解鎖階梯：已開的打勾、下一個亮、之後的灰。第 I 波 I-0（SPEC-I §7.3 d、CRITIQUE 9-2）：只畫做好的格——soon（「之後開放」、還沒有等級的）不畫
    //   v9 天賦板子開著：「Lv8 戰力天賦」那一格不列（ladOk；舊的戰力天賦不顯示、不套用）
    var nx = ladNext(lv.level), lad = E.ladderList(C, lv.level, V9Q).filter(function (L) { return ladderName(L.key) && !L.soon && L.lv > 0 && ladOk(L); }).map(function (L) {
      var cls = L.open ? 'on' : (nx && L.lv === nx.lv) ? 'next' : 'off';
      return '<li class="' + cls + (L.soon ? ' soon' : '') + '"><span class="ck" aria-hidden="true">' + (L.open ? '✓' : '') + '</span><span class="t">' +
        esc(L.soon ? ladderName(L.key) : CU('ladderRow', { n: L.lv, name: ladderName(L.key) })) + '</span>' + (L.soon ? '<span class="s">' + esc(CU('soon')) + '</span>' : '') + '</li>';
    }).join('');
    var un = unlockedNow(), unl = unlockLine(), stl = ladderLine();
    // 第 D 波棒三（SPEC-D §5.4）：解鎖區最後一行「試煉階級：開到第 3 階（打倒第 20 位藏家開下一階）」（開了才有；十階全開＝不寫括號）
    var T0 = trialNow(), trl = T0.open > 0 ? TU('tierLadder', { k: T0.open }) + (T0.open < trialTiersNow().length ? '（' + TU('tierHow') + '）' : '') : '';
    var prof = un.map(function (t) {
      var p = E.profLevel(C, (c.prof || {})[t]);
      return '<li><b>' + esc((C.aceTitle || {})[t] || '') + '</b><span>' + esc(CU('prof', { n: p.level, s: p.stamps, per: p.per })) + '</span></li>';
    }).join('');
    var offRow = lv.level >= (K.offFrom | 0) ? '<button type="button" class="cx-off key" data-a="off" aria-pressed="' + (c.off ? 'true' : 'false') + '"><span class="tx"><b>' + esc(CU('off')) + '</b><small>' + esc(CU('offSub')) + '</small></span>' +
      '<span class="sw' + (c.off ? ' on' : '') + '">' + esc(CU(c.off ? 'offSwOn' : 'offSw')) + '</span></button>' : '';   // 狀態字「照用／關掉」（不用 swHTML 的開／關：雙重否定）
    return offRow +
      '<section class="cx-grp"><div class="lb-h2">' + esc(CU('ladderTitle')) + '</div><ul class="cx-ladder">' + lad + '</ul><p class="sub">' + esc(CU('drawRow')) + '</p></section>' +
      (unl || stl || trl ? '<section class="cx-grp"><div class="lb-h2">' + esc(CU('unlockTitle')) + '</div>' + (unl ? '<p class="sub lb-unl">' + lockIcon(10, true) + esc(unl) + '</p>' : '') + (stl ? '<p class="sub cx-stl">' + esc(stl) + '</p>' : '') +
        (trl ? '<p class="sub cx-trl">' + esc(trl) + '</p>' : '') + '</section>' : '') +
      (prof ? '<section class="cx-grp"><div class="lb-h2">' + esc(CU('profTitle')) + '</div><ul class="cx-prof">' + prof + '</ul></section>' : '');
  }
  //   ＋／－（備用說情、開關關著時的舊天賦）、全部重配、關掉樂歷：改存檔、重畫
  function cxAct(pg, b) {
    var res = null;
    if (b.hasAttribute('data-buy')) {
      res = E.talentBuy(C, save.career, b.getAttribute('data-buy'));
      if (!res.ok) { sfx('tick'); toast(res.error === 'points' ? CU('noPoints') : res.error === 'max' ? CU('maxed') : CU('lock', { n: (E.talentDef(C, b.getAttribute('data-buy')) || {}).open || '' })); return; }
      sfx('select');
    } else if (b.hasAttribute('data-sell')) {
      res = E.talentSell(C, save.career, b.getAttribute('data-sell')); if (!res.ok) return; sfx('tick');
    } else {
      var act = b.getAttribute('data-a');
      if (act === 'respec') { res = E.careerRespec(C, save.career); sfx('tick'); toast(CU('respecDone')); }
      else if (act === 'off') { save.career.off = !save.career.off; sfx('tick'); persist(); renderCareer(pg); return; }
      else return;
    }
    save.career = res.career; persist(); renderCareer(pg);
  }
  // ======================================================================= v9 天賦板子（dev/v9/SPEC.md 第 3 節、AUX-fun 5-6；施工筆記 dev/v9/build/NOTES-TAL.md「第二段（畫面）」）
  //   開關＝content C.v9.on＋C.v9.tal（E.talOn）；關著＝樂歷頁跟原本一個字都一樣（renderCareer 原本那條路）。
  //   開著：樂歷頁分頁「天賦｜階梯與熟練度」（?fac=1 再加「派樹」）。天賦分頁照 E.boardView().rows 一排一排、一格一格畫（設定加排／加格不用改這裡）：
  //     頭（樂歷 Lv・天賦點）→ 每一排（小標＋灰字；等級沒到＝整排只寫「Lv N 開放」；本命那排一大格；其他排＝幾格連成一條、在用的黑底）→
  //     「下一趟」摘要（E.boardView().lines，一排一行）→ 本命履歷 → 備用說情（原樣）→ 全部重配。
  //   點格子＝說明卡（買（n 點）／改用這個／在用／點數不夠：還差幾點）；點本命那格＝挑本命（13 箱，沒擁有過的那箱寫「還沒有」、按不下去）。
  //   存檔只寫 save.career（E.boardBuy／boardUse／boardFav 回新物件）；改了下一趟開局才算（createRun → careerArgs(v9) → E.talentArgs 的 board）
  function talUi() { return (C && C.v9 && C.v9.tal && C.v9.tal.ui) || {}; }
  function TL(k, o) { var U = talUi(); return typeof U[k] === 'string' ? fill(U[k], o) : ''; }
  function TLg(g, k, o) { var G = talUi()[g]; return G && typeof G[k] === 'string' ? fill(G[k], o) : ''; }
  function talUI() { return !!(careerOk() && E.talOn && E.boardView && E.talOn(C)); }
  function talView() { if (!talUI()) return null; try { return E.boardView(C, save.career, ownFn()); } catch (e) { console.error(e); return null; } }
  // 一格的字（node 名字／short 短效果／fx 整句）：{n} 照 nodes[格].n（千分位）
  function talTx(g, N) { return TLg(g, N.id, { n: N.n != null ? E.moneyText(N.n) : '' }); }
  // 板子開著：舊的戰力天賦不顯示、不套用（engine talentArgs）→ 階梯「Lv8 戰力天賦」那一格也不列（樂歷頁階梯、標題第二行的「下一個」、升級過場卡「開了：…」）
  function ladOk(L) { return !(L && L.key === 'power' && talUI()); }
  function ladNext(level) {
    if (!talUI()) return E.ladderNext(C, level, V9Q);
    return E.ladderList(C, level, V9Q).filter(function (L) { return !L.soon && L.lv > (level | 0) && ladOk(L); }).sort(function (a, b) { return a.lv - b.lv; })[0] || null;
  }
  // 天賦分頁的小圓點：有一格現在買得下去、或本命那排開了還沒挑（有箱可挑）、或備用說情買得下去
  function talDot(BV) {
    return BV.rows.some(function (R) { return R.id === 'fav' ? R.open && !R.bin && R.bins.some(function (b) { return b.can; }) : R.nodes.some(function (N) { return N.can === 'buy'; }); }) || !!(BV.plea && BV.plea.can === 'buy');
  }
  // 那一箱的三色（只畫比例，不寫數字）
  function talMixHTML(m) {
    var t = (m.c | 0) + (m.o | 0) + (m.h | 0); if (!t) return '';
    return '<span class="tl-mix" aria-hidden="true">' + ATTRS.map(function (a) { return m[a] > 0 ? '<i class="' + a + '" style="flex:' + (m[a] | 0) + '"></i>' : ''; }).join('') + '</span>';
  }
  // v143 S-17（新牌桌；C.flow.ui.tal）：有點數、又有東西點得下去＝那幾格先亮、最上面寫「有 2 點，先挑一格。」；本命還沒挑、別格都還點不下去＝先挑本命那一箱
  function talLit(BV) {
    var F = flowT('tal'), n = BV && BV.points ? Math.max(0, BV.points.left | 0) : 0; if (!F || !n) return null;
    var buy = BV.rows.some(function (R) { return R.nodes && R.nodes.some(function (N) { return N.can === 'buy'; }); });
    var fav = BV.rows.some(function (R) { return R.id === 'fav' && R.open && !R.bin && R.bins.some(function (b) { return b.can; }); });
    return buy || fav ? { fav: fav, line: fill(buy ? F.pick : F.pickFav, { n: n }) } : null;
  }
  function talRowsHTML(BV) {
    var F = flowT('tal'), Z = talLit(BV), need3 = F ? BV.rows.reduce(function (k, R) { return k + (R.needFav && R.nodes ? R.nodes.length : 0); }, 0) : 0;
    return BV.rows.map(function (R) {
      var name = TLg('row', R.id), n = R.id === 'fav' ? 0 : R.nodes.length;
      if (!R.open) return '<section class="tl-row lock" data-row="' + esc(R.id) + '"><div class="tl-hd"><b>' + esc(name) + '</b><small class="lk">' + lockIcon(10) + esc(TL('rowLock', { n: R.lv })) + '</small></div></section>';
      if (R.id === 'fav') {
        var B = R.bin ? R.bins.filter(function (b) { return b.id === R.bin; })[0] : null, cell;
        if (B) cell = '<button type="button" class="tl-fav key" data-a="fav"><span class="r1"><b class="v">' + esc(B.zh) + '</b>' +
          (B.own != null ? '<small class="ow' + (B.own > 0 ? '' : ' no') + '">' + esc(B.own > 0 ? TL('favOwn', { n: B.own }) : TL('favNo')) + '</small>' : '') +
          '<span class="go">' + esc(TL('favChange')) + '</span></span>' + talMixHTML(B.mix) + '</button>';
        else cell = '<button type="button" class="tl-fav none key' + (Z && Z.fav ? ' lit' : '') + '" data-a="fav"><span class="r1"><b class="v">' + esc(TL('favNone')) + '</b><span class="go">' + esc(TL('favPick')) + '</span></span>' +
          (F && need3 ? '<small class="why">' + esc(fill(F.favHow, { n: need3 })) + '</small>' : '') + '</button>';
        return '<section class="tl-row" data-row="fav"><div class="tl-hd"><b>' + esc(name) + '</b><small>' + esc(TL('rowFav')) + '</small></div>' + cell + '</section>';
      }
      var need = R.why === 'fav';
      var cells = R.nodes.map(function (N) {
        var on = N.on && R.active, st = on ? TL('using') : N.own ? TL('bought') : TL('cost', { n: N.cost });
        return '<button type="button" class="tl-cell key' + (on ? ' on' : N.own ? ' own' : ' buy') + (Z && N.can === 'buy' ? ' lit' : '') + '" data-row="' + esc(R.id) + '" data-node="' + esc(N.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
          ' aria-label="' + esc(TLg('node', N.id) + '：' + talTx('short', N) + '・' + st) + '"><b class="nm">' + esc(TLg('node', N.id)) + '</b><span class="sh">' + esc(talTx('short', N)) + '</span><span class="st">' + esc(st) + '</span></button>';
      }).join('');
      return '<section class="tl-row' + (need ? ' need' : '') + '" data-row="' + esc(R.id) + '"><div class="tl-hd"><b>' + esc(name) + '</b>' +
        (need ? '<small class="nf">' + esc(TL('needFav')) + '</small>' : '<small>' + esc(TL('rowPick', { n: n })) + '</small>') + '</div>' +
        '<div class="tl-seg n' + n + '" role="group" aria-label="' + esc(name) + '" style="--n:' + n + '">' + cells + '</div></section>';
    }).join('');
  }
  function renderTal(pg, keepTop, BV) {
    var c = save.career, lv = careerLv(), P = BV.points, tree = treeOn();
    var tabs = ['talent', 'ladder'].concat(tree ? ['tree'] : []), tab = tabs.indexOf(UI.careerTab) >= 0 ? UI.careerTab : 'talent';
    var dots = { talent: talDot(BV), tree: tree && treeAces().some(treeCanBuy) };
    var tb = el('div', 'cx-tabs tl-tabs', tabs.map(function (t) {
      return '<button type="button" class="key' + (t === tab ? ' on' : '') + '" role="tab" data-tab="' + t + '" aria-selected="' + (t === tab ? 'true' : 'false') + '">' +
        esc(t === 'tree' ? FU('treeTab') : t === 'ladder' ? TL('tabLadder') : TL('tab')) + (dots[t] ? '<i class="cx-dot" aria-hidden="true"></i>' : '') + '</button>';
    }).join(''));
    tb.setAttribute('role', 'tablist');
    pg.appendChild(tb);
    tb.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-tab]'); if (!b) return;
      stopEv(e); var t = b.getAttribute('data-tab'); if (t === tab) return;
      UI.careerTab = t; sfx('tick'); renderCareer(pg, true);
    });
    if (tab === 'tree') { renderTree(pg, keepTop); return; }
    var last = c.lastGain && typeof c.lastGain.total === 'number' ? CU('lastLine', { n: c.lastGain.total }) : '';
    var body = el('div', 'lb-scroll'), html;
    if (tab === 'ladder') html = cxHeadHTML(lv, P) + (last ? '<p class="sub cx-last">' + esc(last) + '</p>' : '') + cxLowerHTML(lv);
    else {
      // 舊的七條退點：第一次打開板子說一次（一行、點一下收；save.seen.talMoved，之後不再出）
      if (BV.refund > 0 && !(save.seen && save.seen.talMoved)) { save.seen.talMoved = true; persist(); UI.talMoved = pg; }
      var fav = BV.rows.some(function (R) { return R.id === 'fav'; });
      html = (UI.talMoved === pg ? '<button type="button" class="tl-moved key" data-a="moved">' + esc(TL('moved')) + '</button>' : '') +
        cxHeadHTML(lv, P) + '<p class="sub cx-nr">' + (flowT('tal') ? esc(flowT('tal').what) + '<br>' : '') + esc(CU('nextRun')) + '</p>' + (talLit(BV) ? '<p class="tl-pick">' + esc(talLit(BV).line) + '</p>' : '') +
        talRowsHTML(BV) +
        '<section class="tl-next" aria-label="' + esc(TL('nextTitle')) + '"><b class="tt">' + esc(TL('nextTitle')) + '</b>' + BV.lines.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</section>' +
        (fav ? '<section class="cx-grp tl-best"><div class="lb-h2">' + esc(TL('bestTitle')) + '</div>' + (BV.best.length ? '<ul>' + BV.best.map(function (b) { return '<li>' + esc(TL('best', { bin: b.zh, n: b.n })) + '</li>'; }).join('') + '</ul>' : '<p class="sub">' + esc(TL('bestNone')) + '</p>') + '</section>' : '') +
        cxGroupsHTML(lv, P, ['safe']) + cxRespecHTML(P);
    }
    body.innerHTML = '<div class="lb-pad cx-page tl-on' + (tab === 'talent' ? ' tl-page' : '') + '">' + html + '</div>';
    pg.appendChild(body);
    if (keepTop) body.scrollTop = keepTop;
    body.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-node],[data-buy],[data-sell],[data-a]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-a');
      if (b.hasAttribute('data-node')) { stopEv(e); sfx('tick'); talCard(pg, b.getAttribute('data-row'), b.getAttribute('data-node')); }
      else if (a === 'fav') { stopEv(e); sfx('tick'); talFavPick(pg); }
      else if (a === 'moved') { stopEv(e); UI.talMoved = null; sfx('tick'); renderCareer(pg); }
      else cxAct(pg, b);
    });
  }
  // 說明卡（點一格）：哪一排・幾個開一個／名字／整句／（先挑本命｜還差幾點）＋關閉＋一顆主鈕（買（n 點）｜改用這個｜在用｜挑一箱 ›）
  function talCard(pg, rowId, nodeId) {
    var BV = talView(); if (!BV) return;
    var R = BV.rows.filter(function (x) { return x.id === rowId; })[0], N = R && R.nodes ? R.nodes.filter(function (x) { return x.id === nodeId; })[0] : null;
    if (!N || !R.open) return;
    var on = N.on && R.active, P = BV.points, main;
    if (N.why === 'fav') main = '<button type="button" class="lb-btn pri key" data-a="fav">' + esc(TL('favPick')) + '</button>';
    else if (N.can === 'buy' || N.why === 'points') main = '<button type="button" class="lb-btn pri key" data-a="buy"' + (N.can === 'buy' ? '' : ' disabled') + '>' + esc(TL('buy', { n: N.cost })) + '</button>';
    else if (N.can === 'use') main = '<button type="button" class="lb-btn pri key" data-a="use">' + esc(TL('use')) + '</button>';
    else main = '<button type="button" class="lb-btn pri key" disabled>' + esc(on ? TL('using') : TL('bought')) + '</button>';
    var html = '<p class="tl-rw">' + esc(TLg('row', R.id)) + '・' + esc(TL('rowPick', { n: R.nodes.length })) + '</p>' +
      '<h2>' + esc(TLg('node', N.id)) + '</h2><p class="tl-fx">' + esc(talTx('fx', N)) + '</p>' +
      (N.why === 'fav' ? '<p class="tl-need">' + esc(TL('needFav')) + '</p>' : '') +
      (N.why === 'points' ? '<p class="tl-lack">' + esc(TL('lack', { n: Math.max(1, N.cost - Math.max(0, P.left)) })) + '</p>' : '') +
      '<div class="mfoot two"><button type="button" class="lb-btn key" data-x="1">關閉</button>' + main + '</div>';
    var m = modal('tlcard', html, null, { foot: false });
    qs('.pane', m).setAttribute('aria-label', TLg('node', N.id));
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled) return;
      stopEv(e);
      var a = b.getAttribute('data-a'), res = null;
      if (a === 'fav') { closeModal(); talFavPick(pg); return; }
      try { res = a === 'buy' ? E.boardBuy(C, save.career, N.id) : a === 'use' ? E.boardUse(C, save.career, R.id, N.id) : null; } catch (err) { console.error(err); }
      closeModal();
      if (res && res.ok) { sfx('select'); save.career = res.career; persist(); } else sfx('tick');
      renderCareer(pg);
    });
  }
  // 挑本命：說明那一句＋「擁有過的箱才能挑」→ 13 箱（名字、擁有幾張｜還沒有、三色）→ 關閉／就挑那一箱；挑了的時候下面多一顆小鈕「先不挑本命」
  function talFavPick(pg) {
    var BV = talView(); if (!BV) return;
    var F = BV.rows.filter(function (x) { return x.id === 'fav'; })[0]; if (!F || !F.open) return;
    var sel = F.bin && F.bins.some(function (b) { return b.id === F.bin && b.can; }) ? F.bin : null;
    var zh = function (id) { return (F.bins.filter(function (b) { return b.id === id; })[0] || {}).zh || ''; };
    var html = '<h2>' + esc(TL('favTitle')) + '</h2><p class="tl-fx">' + esc(TLg('fx', 'fav')) + '</p>' +
      '<div class="tl-hint"><span>' + esc(TL('favHint')) + '</span>' + (F.bin ? '<button type="button" class="tl-clear key" data-a="clear">' + esc(TL('favClear')) + '</button>' : '') + '</div>' +
      '<div class="tl-bins" role="group" aria-label="' + esc(TL('favTitle')) + '">' + F.bins.map(function (b) {
        return '<button type="button" class="tl-bin key' + (b.id === sel ? ' sel' : '') + (b.can ? '' : ' no') + '" data-bin="' + esc(b.id) + '" aria-pressed="' + (b.id === sel ? 'true' : 'false') + '"' + (b.can ? '' : ' disabled') + '>' +
          '<b class="nm">' + esc(b.zh) + '</b><small>' + esc(b.own == null ? '' : b.own > 0 ? TL('favOwn', { n: b.own }) : TL('favNo')) + '</small>' + talMixHTML(b.mix) + '</button>';
      }).join('') + '</div>' +
      '<div class="mfoot two"><button type="button" class="lb-btn key" data-x="1">關閉</button><button type="button" class="lb-btn pri key" data-a="go"' + (sel ? '' : ' disabled') + '>' + esc(sel ? TL('favGo', { bin: zh(sel) }) : TL('favPick')) + '</button></div>';
    var m = modal('tlfav', html, null, { foot: false });
    qs('.pane', m).setAttribute('aria-label', TL('favTitle'));
    var go = qs('[data-a=go]', m);
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-bin],[data-a]'); if (!b || b.disabled) return;
      stopEv(e);
      if (b.hasAttribute('data-bin')) {
        sel = b.getAttribute('data-bin'); sfx('tick');
        qsa('.tl-bin', m).forEach(function (x) { var y = x.getAttribute('data-bin') === sel; x.classList.toggle('sel', y); x.setAttribute('aria-pressed', y ? 'true' : 'false'); });
        go.disabled = false; go.textContent = TL('favGo', { bin: zh(sel) });
        return;
      }
      var a = b.getAttribute('data-a'), res = null;
      try { res = a === 'go' && sel ? E.boardFav(C, save.career, sel, ownFn()) : a === 'clear' ? E.boardFav(C, save.career, null, ownFn()) : null; } catch (err) { console.error(err); }
      closeModal();
      if (res && res.ok) { sfx('select'); save.career = res.career; persist(); } else sfx('tick');
      renderCareer(pg);
    });
  }
  // ---- 「本」字（這一趟的本命唱片；櫃檯、戰利品、包包、上場面板。對決畫面不在這一批：對決那一棒照 D17 自己放）
  //   talFav(r, id)＝這張是不是這一趟的本命唱片（E.favHit 讀開局快照；沒有板子、舊存檔、切磋＝false）。
  //   coverHTML(c, {fav: true}) 封面右下角掛 .lb-fav「本」（econ 大封面在右上：右下是播放鈕）、讀屏字接「・本命唱片」；別的模組（econ.js）用 favTagHTML() 拿同一顆
  function talFav(r, id) { try { return !!(r && E.favHit && E.favHit(r, C, id)); } catch (_) { return false; } }
  function favTagHTML() { return '<span class="lb-fav" aria-hidden="true">' + esc(TL('mark')) + '</span>'; }
  // 暫停頁「這一趟我帶了什麼」：照這一趟開局的快照（E.boardRun）寫「下一趟」摘要那幾句；這一趟有天賦的快照、但什麼都沒帶＝「這一趟沒帶天賦。」
  //   （樂歷還沒到第一排開的等級、或現在開關關著＝那一句也不寫，序章、新帳號不出）。沒有快照（開關關著時開的、舊存檔那一趟）＝整段不出。
  //   快照有板子＝照快照寫（之後關掉開關也一樣：這一趟照開局那一刻的規則，跟「本」字同一條）
  function talRunHTML() {
    var r = save.run; if (!r || UI.screen === 'title' || !r.v9 || !r.v9.tal || !E.boardRun) return '';
    var b = null; try { b = E.boardRun(r, C); } catch (e) { console.error(e); }
    var lines = b && b.lines.length ? b.lines : null;
    if (!lines) { var BV = talView(); if (!BV) return ''; var lo = BV.rows.reduce(function (m, R) { return Math.min(m, R.lv | 0); }, 99); if (careerLv().level < lo) return ''; lines = [TL('runNone')]; }
    return '<section class="tl-run" aria-label="' + esc(TL('runTitle')) + '"><b class="tt">' + esc(TL('runTitle')) + '</b>' + lines.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</section>';
  }
  // ======================================================================= 派樹（第 D 波棒三；SPEC-D §3.6–§3.7；契約 build3/CONTRACT.md §3；?fac=1 才有）
  //   樂歷頁「派樹」分頁：派別切換（已解鎖的派）→ 熟練（Lv・章・進度條）＋派點 → 三條路線（本派／代價／收藏）× 三層 → 全部重配（只這一派、免費）。
  //   每格：名字＋狀態（幾點／已點／幾級、為什麼還不能點）＋－／＋（44×44）；點格子本身＝展開說明（start 格連那項本派選項的說明一起）。
  //   存檔只寫 save.career.tree[派]（engine treeBuy／treeSell／treeRespec 回新物件）；下一趟開局 createRun 帶 treeArgs（關樂歷＝{}）
  function treeOn() { return !!(UI.fac && FAC() && E.treeList && E.treePoints && E.treeBuy && careerOk()); }
  // 有沒有哪一派還有沒點的派點（?fac=1 才算；標題樂歷那行的小紅點、過場卡「去點」）
  function treePtsLeft() { if (!treeOn()) return false; return treeAces().some(treeCanBuy); }
  // 這一派有沒有格子現在點得下去（派點有剩、而且有能點的格；全點滿還有剩的派點不算——不然小紅點永遠亮）
  function treeCanBuy(t) { try { return E.treePoints(C, save.career, t).left > 0 && E.treeList(C, save.career, t).some(function (N) { return !N.soon && !N.why; }); } catch (_) { return false; } }
  function treeAces() { var un = unlockedNow(); return un.length ? un : [TIERS.indexOf(save.lastAce) >= 0 ? save.lastAce : 'hall']; }
  function treeWhyTx(N, L) {
    if (N.soon) return FU(N.soon === 'apex' ? 'treeSoonApex' : N.soon === 'market' ? 'treeSoonMarket' : 'treeSoon');
    var prev = (L.filter(function (x) { return x.path === N.path && x.layer === N.layer - 1; })[0] || {}).name || '';
    if (N.why === 'max') return N.max > 1 ? CU('maxed') : FU('treeHave');
    if (N.why === 'need') return FU('treeNeed', { name: prev });
    if (N.why === 'prof') return FU('treeProf', { n: E.treeLv3 ? E.treeLv3(C) : 5 });
    if (N.why === 'points') return FU('treeCost', { n: N.cost }) + '・' + FU('treeNoPts');
    return FU('treeCost', { n: N.cost });
  }
  // 每格的說明（棒三審查：一律攤開，不用點開才看得到；原本收合時只有名字跟點數，看不出點了會怎樣）：節點自己的句子；
  //   start 格（開局就會那項本派選項）多「那項本派選項的說明」；之後開放的格子：說明＋（狀態行已經寫「之後開放」，不重複）
  function treeDescHTML(ace, N) {
    var out = [];
    if (N.text) out.push('<span class="d">' + facNw(N.text) + '</span>');
    var dh = N.op === 'deep' ? ((FAC() || {}).ui || {}).deepHow : null;   // 深耕：記的一手是什麼（棒三審查：「信對」只在這裡出現，要說清楚）
    if (dh && dh[N.cell]) out.push('<span class="d how">' + esc(dh[N.cell]) + '</span>');
    if (N.op === 'start' && N.pick) {
      var P0 = facPickOf(ace, N.pick);
      if (P0) out.push('<span class="d pk"><i>' + esc(P0.name) + '</i>' + facNw(P0.text) + '</span>');
      if ((FAC() || {}).treeStart === 'first' && FU('treeFirstHow')) out.push('<span class="d how">' + esc(FU('treeFirstHow')) + '</span>');
    }
    return out.join('');
  }
  function renderTree(pg, keepTop) {
    var c = save.career, aces = treeAces();
    var ace = aces.indexOf(UI.treeAce) >= 0 ? UI.treeAce : aces.indexOf(save.lastAce) >= 0 ? save.lastAce : aces[0];
    UI.treeAce = ace;
    var D0 = facDef(ace), L = [], P = { level: 1, total: 0, spent: 0, left: 0 }, pf = { level: 1, stamps: 0, per: 10, into: 0, stamp: 150 };
    try { L = E.treeList(C, c, ace) || []; P = E.treePoints(C, c, ace); pf = E.profLevel(C, (c.prof || {})[ace]); } catch (e) { console.error(e); }
    // 派別切換（只列已解鎖的派；一派也是一顆，當標題用）
    var sw = '<div class="tr-aces" role="tablist">' + aces.map(function (t) {
      var D1 = facDef(t), a1 = (C.aceAxis || {})[t] || '', left = treeCanBuy(t) ? 1 : 0;
      return '<button type="button" class="key' + (t === ace ? ' on' : '') + '" role="tab" data-ace="' + t + '" aria-selected="' + (t === ace ? 'true' : 'false') + '"><span class="fi ' + esc(a1) + '" aria-hidden="true">' + esc((D1 && D1.icon) || '') + '</span>' +
        esc((C.aceTitle || {})[t] || '') + (left > 0 ? '<i class="cx-dot" aria-hidden="true"></i>' : '') + '</button>';
    }).join('') + '</div>';
    var pp = pf.per > 0 ? Math.round(((pf.stamps | 0) * pf.stamp + (pf.into | 0)) * 100 / (pf.per * pf.stamp)) : 0;
    var head = '<div class="tr-head"><div class="cx-head"><b class="lv">' + esc(FU('treeOf', { title: (C.aceTitle || {})[ace] || '' })) + '</b><span class="pts' + (P.left > 0 ? ' has' : '') + '">' + esc(FU('treePoints', { n: Math.max(0, P.left) })) + '</span></div>' +
      '<p class="sub tr-prof"><span>' + esc(CU('prof', { n: pf.level, s: pf.stamps, per: pf.per })) + '</span></p>' +
      '<span class="cx-bar big" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, pp)) + '%"></i></span>' +
      '<p class="sub tr-how">' + esc(FU('treeHow')) + '</p>' +
      (c.off ? '<p class="note tr-off">' + esc(FU('treeOffNote')) + '</p>' : '') + '<p class="sub cx-nr">' + esc(CU('nextRun')) + '</p></div>';
    var PN = (FAC().ui || {}).treePath || {};
    var paths = ['a', 'b', 'c'].map(function (pa) {
      var nodes = L.filter(function (N) { return N.path === pa; }).sort(function (x, y) { return x.layer - y.layer; });
      if (!nodes.length) return '';
      return '<section class="tr-path p-' + pa + '"><div class="lb-h2">' + esc(PN[pa] || pa) + '</div><ol class="tr-nodes">' + nodes.map(function (N) {
        var live = !N.soon, k = N.k | 0, have = k > 0;
        var lvTx = N.max > 1 ? FU('treeLv', { k: k, max: N.max }) : have ? FU('treeHave') : '';
        var canBuy = live && !N.why, canSell = live && have;
        return '<li class="tr-node cx-row' + (N.soon ? ' soon' : '') + (have ? ' have' : '') + (N.why === 'need' || N.why === 'prof' ? ' lock' : '') + '" data-id="' + esc(N.id) + '" data-layer="' + N.layer + '">' +
          '<div class="tx">' +
            '<span class="nm"><span class="ly" aria-hidden="true">' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][N.layer - 1] + '</span><b>' + esc(N.name) + '</b>' + (lvTx ? '<span class="now">' + esc(lvTx) + '</span>' : '') + '</span>' +
            '<span class="ds">' + treeDescHTML(ace, N) + '</span>' +
            '<span class="st">' + (N.soon || N.why === 'need' || N.why === 'prof' ? lockIcon(10) : '') + esc(N.why === 'max' && N.max === 1 ? '' : treeWhyTx(N, L)) + '</span></div>' +
          (live ? '<div class="pm"><button type="button" class="lb-btn key" data-tsell="' + esc(N.id) + '" aria-label="' + esc(N.name + ' ' + CU('sell')) + '"' + (canSell ? '' : ' disabled') + '>－</button>' +
            '<button type="button" class="lb-btn key" data-tbuy="' + esc(N.id) + '" aria-label="' + esc(N.name + ' ' + CU('buy')) + '"' + (canBuy ? '' : ' disabled') + '>＋</button></div>' : '') + '</li>';
      }).join('') + '</ol></section>';
    }).join('');
    var spent = (P.spent | 0) > 0;
    var body = el('div', 'lb-scroll');
    body.innerHTML = '<div class="lb-pad cx-page tr-page" data-ace="' + ace + '">' + sw + head + paths +
      '<div class="cx-respec"><button type="button" class="lb-btn wide key" data-a="trespec"' + (spent ? '' : ' disabled') + '>' + esc(FU('treeRespec')) + '</button></div></div>';
    pg.appendChild(body);
    if (keepTop) body.scrollTop = keepTop;
    body.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-tbuy],[data-tsell],[data-a],[data-ace]'); if (!b || b.disabled) return;
      stopEv(e);
      var res = null;
      if (b.hasAttribute('data-ace')) { var t = b.getAttribute('data-ace'); if (t !== ace) { UI.treeAce = t; sfx('tick'); renderCareer(pg, true); } return; }
      if (b.hasAttribute('data-tbuy')) {
        var id = b.getAttribute('data-tbuy');
        res = E.treeBuy(C, save.career, ace, id);
        if (!res.ok) { sfx('tick'); var N0 = L.filter(function (x) { return x.id === id; })[0]; if (N0) toast(treeWhyTx(Object.assign({}, N0, { why: res.error }), L)); return; }
        sfx('select');
      } else if (b.hasAttribute('data-tsell')) {
        var sid = b.getAttribute('data-tsell');
        res = E.treeSell(C, save.career, ace, sid);
        if (!res.ok) {
          if (res.error === 'dep') { var Nd = L.filter(function (x) { var N1 = L.filter(function (y) { return y.id === sid; })[0]; return N1 && x.path === N1.path && x.layer === N1.layer + 1; })[0]; sfx('tick'); toast(FU('treeDep', { name: (Nd && Nd.name) || '' })); }
          return;
        }
        sfx('tick');
      } else {
        var act = b.getAttribute('data-a');
        if (act === 'trespec') { res = E.treeRespec(C, save.career, ace); sfx('tick'); toast(CU('respecDone')); }
        else return;
      }
      save.career = res.career; persist(); renderCareer(pg);
    });
  }

  // ======================================================================= 像素小人、配件圖示
  // LAB_SPR＝roguelike.html 的 SPR 整段（依賴 dip-character.js 的 sprRows；不宣告它的同名全域）
  var LAB_SPR = null;
  function labSpr() {
    if (LAB_SPR) return LAB_SPR;
    if (typeof W.sprRows !== 'function') return {};
    var sr = W.sprRows;
    LAB_SPR = {
      e0: sr(['.....gggggg.....', '.....kkkkkk.....', '....kkkkkkkk....', '...gksssssskg...', '...gssksskssg...', '....ssssssss....', '.....ssssss.....'], 'w', 'b'),
      e1: sr(['................', '.....nnnnnn.....', '....nnnnnnnn....', '....nssssssn....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'e', 'k', { 7: '....rrrrrrrr....' }),
      e2: sr(['................', '.....bbbbbb.....', '....bbbbbbbbbb..', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'w', 'k'),
      e3: sr(['................', '......pppp......', '....pppppppp....', '....kssssssk....', '....ekkeekke....', '....ssssssss....', '.....ssssss.....'], 'e', 'k'),
      e4: sr(['................', '................', '.....ssssss.....', '....ssssssss....', '....ssksskss....', '....sdssssds....', '.....dddddd.....'], 'w', 'd', { 8: '...wggggggggw...', 9: '...sggggggggs...', 10: '...sggggggggs...', 11: '....gggggggg....' }),
      e5: sr(['................', '.....kkkkkk.....', '....kkkkkkkk....', '...kksssssskk...', '...kksksskskk...', '...kssssssssk...', '.....ssssss.....'], 'k', 'k'),
      e6: sr(['................', '.....oooooo.....', '.....oooooo.....', '...oooooooooo...', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'p', 'k'),
      e7: sr(['....y.y..y.y....', '....yyyyyyyy....', '....kkkkkkkk....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'p', 'p'),
      boss: sr(['.....kkkkkk.....', '.....kkkkkk.....', '.....kkkkkk.....', '...kkkkkkkkkk...', '....ssssssss....', '....sskssyys....', '.....ssssss.....'], 'k', 'k', { 7: '....kkwrrwkk....', 8: '...kkkwrrwkkk...' })
    };
    LAB_SPR.owner = sr(['................', '.....dddddd.....', '....dddddddd....', '....dssssssd....', '....ekkeekke....', '....sdssssds....', '.....dddddd.....'], 'w', 'd', { 8: '...wnnnnnnnnw...', 9: '...snnnnnnnns...', 10: '...snnnnnnnns...', 11: '....nnnnnnnn....' });
    return LAB_SPR;
  }
  // 發燒配件圖示（roguelike.html PIX_ICONS_LV[icon][0]；v3 的六件＋v4 櫃檯的三件屬性加成：重量盤／絕版編號標／內圈刻字）
  var LAB_ICONS = {
    stylus: ['............', '.........kk.', '........kk..', '.......kk...', '......kk....', '.....kk.....', '....kk......', '...kk.......', '..kk........', '.kkk........', '.kkd........', '............'],
    dustcover: ['............', '..dddddddd..', '.d........d.', '.d.kkkkkk.d.', '.d.k....k.d.', '.d.kkkkkk.d.', '.d........d.', '.dddddddddd.', '.kkkkkkkkkk.', '............', '............', '............'],
    testpress: ['............', '...kkkkkk...', '..kkkkkkkk..', '.kkkwwwwkkk.', '.kkwwwwwwkk.', '.kkwwwwwwkk.', '.kkwwwwwwkk.', '.kkwwwwwwkk.', '.kkwwwwwwkk.', '.kkkwwwwkkk.', '..kkkkkkkk..', '...kkkkkk...'],
    cleaner: ['....kkk.....', '...kkkkk....', '...kk.......', '...kkkk.....', '...kwwk.....', '..kwwwwk....', '..kwwwwk....', '..kwwwwk....', '..kwbbwk....', '..kwbbwk....', '..kkkkkk....', '............'],
    obi: ['....kkkk....', '....kwwk....', '....kwwk....', '....kwwk....', '....kkwk....', '....kwwk....', '....kwkk....', '....kwwk....', '....kkwk....', '....kwwk....', '....kkkk....', '............'],
    headphone: ['............', '....kkkk....', '...kk..kk...', '..kk....kk..', '..k......k..', '..k......k..', '.kkk....kkk.', '.kkk....kkk.', '.kkk....kkk.', '.kkk....kkk.', '............', '............'],
    heavy180: ['............', '...kkkkkk...', '..kkkkkkkk..', '.kkkkkkkkkk.', '.kkkkddkkkk.', '.kkkd..dkkk.', '.kkkd..dkkk.', '.kkkkddkkkk.', '.kkkkkkkkkk.', '..kkkkkkkk..', '...kkkkkk...', '............'],
    numbered: ['............', '.kkkkkkkkk..', '.kwwwwwwwk..', '.kwkwwkwwk..', '.kwwwwwwwk..', '.kwwkwkwwk..', '.kwwwwwwwk..', '.kkkkkkkkk..', '....kk......', '....kk......', '............', '............'],
    // 流派解鎖（店主 11-16）：鎖住的派／沒收到的頂點卡（鎖頭），打倒藏家解鎖那一下（打開的鎖）
    lock: ['............', '....kkkk....', '...kk..kk...', '...k....k...', '...k....k...', '..kkkkkkkk..', '..kyyyyyyk..', '..kyykkyyk..', '..kyykkyyk..', '..kyyyyyyk..', '..kkkkkkkk..', '............'],
    unlock: ['.....kkkk...', '....kk..kk..', '....k....k..', '....k.......', '....k.......', '..kkkkkkkk..', '..kyyyyyyk..', '..kyykkyyk..', '..kyykkyyk..', '..kyyyyyyk..', '..kkkkkkkk..', '............'],
    sleeve: ['............', '.kkkkkkkkk..', '.kwwwwwwwkk.', '.kw.kkk.wkk.', '.kwk...kwkk.', '.kwk...kwkk.', '.kw.kkk.wkk.', '.kwwwwwwwkk.', '.kkkkkkkkkk.', '..kkkkkkkk..', '............', '............'],   // 第 I 波 I-2 唱片袋側袋（替補格）
    matrix: ['............', '...kkkkkk...', '..kkkkkkkk..', '.kkkkkkkkkk.', '.kw.....wkk.', '.kkkddddkkk.', '.kkkd..dkkk.', '.kkkddddkkk.', '.kkkkkkkkkk.', '..kkkkkkkk..', '...kkkkkk...', '............'],
    // v6 第 4 段 gear2 新配件 11 件（12×12，k 黑／d 深灰／w 白／y 黃；草稿 scratchpad v6/s4/w/icons.mjs）：監聽喇叭、品相放大鏡、軟木唱盤墊、碳纖維刷、真空管擴大機、針壓計、唱頭放大器、唱片架、音響櫃、鑽石唱針、超音波洗碟機
    monitor: ['............', '..kkkkkkkk..', '..kwwwwwwk..', '..kw.kk.wk..', '..kw.kk.wk..', '..kwwwwwwk..', '..kw.kk.wk..', '..kwkddkwk..', '..kwkddkwk..', '..kw.kk.wk..', '..kkkkkkkk..', '............'],
    loupe: ['............', '...kkkk.....', '..kwwwwk....', '.kww..wwk...', '.kw....wk...', '.kw....wk...', '.kww..wwk...', '..kwwwwkk...', '...kkkkkkk..', '.......kkkk.', '........kkk.', '............'],
    mat: ['............', '...dddddd...', '..dwdwdwdd..', '.dwdwdwdwdd.', '.ddwdkkdwdd.', '.dwdkkkkdwd.', '.ddwkkkkwdd.', '.dwddkkdwdd.', '.ddwdwdwdwd.', '..ddwdwdwd..', '...dddddd...', '............'],
    brush: ['............', '..kkkkkkkk..', '..kwwwwwwk..', '..kkkkkkkk..', '....kddk....', '..kkkkkkkk..', '..kdkdkdkk..', '..kdkdkdkk..', '..kdkdkdkk..', '..kkkkkkkk..', '............', '............'],
    tube: ['............', '..ww....ww..', '.wyyw..wyyw.', '.wyyw..wyyw.', '.wyyw..wyyw.', '..ww....ww..', '.kkkkkkkkkk.', '.kddddddddk.', '.kdkddddkdk.', '.kkkkkkkkkk.', '............', '............'],
    gauge: ['............', '...kkkkkk...', '..kwwwwwwk..', '.kww.k..wwk.', '.kw...k..wk.', '.kw...k..wk.', '.kw..kk..wk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '.kddddddddk.', '.kkkkkkkkkk.', '............'],
    preamp: ['............', '............', '.kkkkkkkkkk.', '.kddddddddk.', '.kdkkdkkdyk.', '.kdkkdkkddk.', '.kddddddddk.', '.kkkkkkkkkk.', '..k......k..', '............', '............', '............'],
    rack: ['............', '.kkkkkkkkkk.', '.k.kdkdkd.k.', '.k.kdkdkd.k.', '.k.kdkdkd.k.', '.kkkkkkkkkk.', '.k.kdkdk..k.', '.k.kdkdk..k.', '.k.kdkdk..k.', '.kkkkkkkkkk.', '.k........k.', '............'],
    cabinet: ['............', '.kkkkkkkkkk.', '.kddddddddk.', '.kdkkkkkkdk.', '.kdkwwwwkdk.', '.kdkkkkkkdk.', '.kkkkkkkkkk.', '.kdddkkdddk.', '.kddykkyddk.', '.kdddkkdddk.', '.kkkkkkkkkk.', '..k......k..'],
    diamond: ['............', '.........kk.', '........kk..', '.......kk...', '......kk....', '.....kk.....', '....kk......', '...kk.......', '..kyk.......', '.kywyk......', '..kyk.......', '............'],
    // v18 六件（店主 2026-12-27「配件都是以輔助功能為主」）：等化器、混音器、唱片鎮、自動回臂、避震墊、展示架
    eq: ['............', '.kkkkkkkkkk.', '.kwwkwwkwwk.', '.kwwkwwkwwk.', '.kyykwwkwwk.', '.kwwkwwkyyk.', '.kwwkyykwwk.', '.kwwkwwkwwk.', '.kwwkwwkwwk.', '.kkkkkkkkkk.', '............', '............'],
    mixer: ['............', '.kkkkkkkkkk.', '.kwkkwwkkwk.', '.kwkkwwkkwk.', '.kwwwwwwwwk.', '.kwkwwwwkwk.', '.kwkwwwwkwk.', '.kyyywwyyyk.', '.kwkwwwwkwk.', '.kwwyykkwwk.', '.kkkkkkkkkk.', '............'],
    puck: ['............', '............', '....kkkk....', '....kwdk....', '...kkkkkk...', '...kwdddk...', '...kwdddk...', '...kwdddk...', '...kkkkkk...', '.kkkkkkkkkk.', '.dddddddddd.', '............'],
    arm: ['............', '.kkk........', '.kyk........', '.kkkk.......', '...kkk......', '....kkk.....', '.....kkk....', '......kk....', '......kk....', '.....kkkk...', '.....kddk...', '.....kkkk...'],
    damp: ['............', '............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '..k.k..k.k..', '...k....k...', '..k.k..k.k..', '...k....k...', '.dddddddddd.', '.dddddddddd.', '............'],
    stand: ['............', '..kkkkkkkk..', '..kwwwwwwk..', '..kwkkkkwk..', '..kwkyykwk..', '..kwkyykwk..', '..kwkkkkwk..', '..kwwwwwwk..', '.kkkkkkkkkk.', '..d......d..', '.dd......dd.', '............'],
    washer: ['............', '..w...w.....', '.w.w.w.w.w..', '..w...w.w.w.', '.kkkkkkkkkk.', '.kwwwkwwwwk.', '.kw.wkw.wwk.', '.kwwwkwwwwk.', '.kkkkkkkkkk.', '.kddddddddk.', '.kkkkkkkkkk.', '............']
  };
  function pix(rows, size, cls) { return (typeof W.pixArtHTML === 'function' && rows) ? W.pixArtHTML(rows, size, cls) : ''; }
  // v7 C4（PLAN §5-9）：這一趟的快照改過字與數字的配件＝拿 v7 那一組（engine relicInfo；c4 沒開、沒有進行中的一趟＝原本的 C.relics[id]，同一個物件）。
  //   配件面板、領獎、攤位（stalls.js 經 host.relicOf）、試玩面板、吐司都從這裡拿；櫃檯抽屜在 econ.js 同一套
  function relicOf(id) {
    var d = (C && C.relics && C.relics[id]) || null, V = d && save && save.run && save.run.prologue !== 'pending' && save.run.v7;
    return gear12(V && typeof E.relicInfo === 'function' ? (E.relicInfo(C, id, V) || d) : d);
  }
  // v12 S-15：新牌桌那一趟的配件說明換成「誰做什麼、扣誰」那一句（C.shop12.gear；名字、圖示、結果框那格照舊）。?v9=0、沒有進行中的一趟＝原物件
  //   relicLine12(id, line)＝對決裡點圖示：那一場用的就是這一趟的數字（引擎給的說明＝這一趟那一組）才換；切磋不疊 v7 的數字＝照引擎那一句
  //   gd12()＝那一趟配件列多的 class（style.css：說明 12 級字、整句寫完不截）
  //   片況（2026-12-24）：洗碟機那句寫「聽膩的唱片」，有片況的一趟沒有聽膩 → 它改成每一輪免費洗兩張（relic；engine condFree；對決、背包、櫃檯、市集都從這裡拿）
  function gear12(x) { var t = x && save && save.run && save.run.v9 && C.shop12 && C.shop12.gear ? (E.v18Has && E.v18Has(save.run, 'gear') && C.v18.gear.line[x.id]) || C.shop12.gear[x.id] : ''; if (t && x.id === 'washer' && cdOn(save.run)) t = CD().ui('washer', { n: save.run.cond.k.free | 0 }) || t; return t ? Object.assign({}, x, { desc: t }) : x; }
  function gd12() { return save && save.run && save.run.v9 ? ' gd12' : ''; }
  //   ds12(t)＝說明那一句的 HTML：新牌桌照標點一段一塊（放不下就整段換行，不會剩「+3。」掉到下一行）；其他＝原樣。櫃檯、攤位也用這一支（configure 的 ds12）
  function ds12(t) { return gd12() ? esc(t).replace(/[^，；：。]+[，；：。]*/g, '<i class="ph12">$&</i>') : esc(t); }
  function relicLine12(id, line) {
    var r = save && save.run, b = r && r.v9 && r.v7 && typeof E.relicInfo === 'function' ? E.relicInfo(C, id, r.v7) : null;
    return b && b.desc === line ? (gear12(b) || b).desc : '';
  }
  function lockIcon(size, open) { return pix(LAB_ICONS[open ? 'unlock' : 'lock'], size || 14, 'lk') || '<span class="lk-tx" aria-hidden="true">' + (open ? '開' : '鎖') + '</span>'; }
  function relicIcon(id, size) {
    var r = relicOf(id); var rows = r && LAB_ICONS[r.icon];
    var h = rows ? pix(rows, size || 24) : '';
    return h || '<span class="lb-ri">' + esc((r && r.name || '?').slice(0, 1)) + '</span>';
  }
  function sprRowsOf(key) {
    if (key && typeof key === 'object') return (typeof W.avatarRows === 'function') ? W.avatarRows(key) : null;
    var S = labSpr(); return S[key] || S.e0;
  }
  // 捏角色存的是 DipLabChars v2 spec（沒有 head 欄位）：HTML 頭像交給 DipLabChars.svg
  function v2svg(key, size, crop) { var CH = W.DipLabChars; if (!(key && typeof key === 'object' && !Array.isArray(key) && !('head' in key) && CH && CH.svg)) return null; try { return CH.svg(key, size, { crop: crop }); } catch (e) { console.error(e); return null; } }
  function sprHTML(key, size) { var v = v2svg(key, size || 96, 'full'); if (v) return v; var rows = sprRowsOf(key); return rows ? pix(rows, size || 96) : ''; }
  function headHTML(key, size) { var v = v2svg(key, size || 30, 'bust'); if (v) return v; var rows = sprRowsOf(key); return rows ? pix(rows.slice(0, 10), size || 30) : ''; }   // 頭＋肩
  function enemySpr(en) {
    if (en && en.id === 'copycat' && v16r(save && save.run, 'up')) { var c = copySpec(en); if (c) return c; }   // v160 文青同好：每次都跟你穿一樣的上衣
    return en ? (en.avatar || en.spr || 'e0') : 'e0';
  }
  // ---- v160 你身上穿什麼（C.v20；dev/v20/SPEC.md）：客人認得、文青同好照抄上衣、第一次打贏拿到他的東西
  function V20() { return C.v20 || null; }
  function V20U(k, o) { return fill((((V20() || {}).ui) || {})[k] || '', o); }
  function mySpec() { var CH = W.DipLabChars, a = playerAv(); if (!CH || !a || typeof a !== 'object') return null; try { return CH.normalize('head' in a || 'shirt' in a ? CH.fromDipChar(a) : a); } catch (_) { return null; } }
  function copySpec(en) {
    var CH = W.DipLabChars, me = mySpec(), him = null; if (!me || !CH || !CH.npc) return null; try { him = en.avatar || CH.npc(en.spr); } catch (_) {} if (!him || typeof him !== 'object') return null;
    var o = Object.assign({}, him); ['top', 'topColor', 'top2Color', 'pat', 'patColor', 'art'].forEach(function (k) { delete o[k]; if (me[k] != null) o[k] = me[k]; }); return CH.normalize(o);
  }
  // 他看你一眼：{ ok 穿到他喜歡的, key, say }。key 同一趟只講一次（穿到他喜歡的、印著他也帶的那張＝每一位都講）
  function lookOf(r, id) {
    var V = V20(), s = V && mySpec(), CH = W.DipLabChars, X = W.DipLabCloset; if (!s) return null;
    var L = V.like[id], O = V.odd, cov = s.art && X ? X.artId(s.art) : null, own = !!s.art && !cov, k = CH.LOCKS && CH.LOCKS[id];
    var ok = !!L && Object.keys(L.on).some(function (q) { return q === 'art' ? own : L.on[q].indexOf(s[q]) >= 0; }), key = null, say = '';
    if (cov && card(cov) && E.carries && E.carries(r, C, cov)) { key = 'cover:' + cov; say = fill(O.cover, { t: card(cov).album }); }
    else if (k && s[k.slot] === k.id) { key = 'own'; say = O.own; }
    else if (ok) { key = 'like'; say = L.say; }
    else {
      var odd = id === 'copycat' ? 'copy' : own ? 'art' : s.hold === 'horn' ? 'horn' : s.hat === 'helmet' ? 'helmet' : s.hat === 'none' && s.hair === 'mohawk' ? 'mohawk' : s.hat === 'none' && s.hair === 'afro' ? 'afro' : s.eyes === 'tired' ? 'tired' : s.eyes === 'shut' ? 'shut' : null;
      if (odd && (Array.isArray(r.lookSaid) ? r.lookSaid : []).indexOf(odd) < 0) { key = odd; say = O[odd]; }
    }
    return { ok: ok, key: key, say: say };
  }
  // 開打前那一頁：記在這一趟（引擎打完算錢讀 run.look20）；回他要說的那句（這一位講過同一句＝不再講）
  function lookNow(r, id) {
    var x = lookOf(r, id), o = r.look20 && r.look20.p === r.pos ? r.look20 : null; if (!x) return '';
    var fresh = !!x.key && !(o && o.k === x.key);
    r.look20 = { p: r.pos, ok: x.ok ? 1 : 0, k: x.key || (o && o.k) || '' };
    if (fresh && V20().odd[x.key] && x.key !== 'own' && x.key !== 'cover') r.lookSaid = (Array.isArray(r.lookSaid) ? r.lookSaid : []).concat(x.key).slice(-12);
    persist(); return fresh ? x.say : '';
  }
  // 第一次打贏他：他的東西收進衣櫃（一直留著，不跟著這一趟）
  function gotFrom(id) { var CH = W.DipLabChars, k = CH && CH.LOCKS && CH.LOCKS[id], c = k && closetOf(); if (!k || c.got[id]) return null; c.got[id] = 1; return { slot: k.slot, id: k.id }; }
  function got20View(g) {
    var CH = W.DipLabChars, s = mySpec(), L = CH && CH.LOCKS, k = L && Object.keys(L).filter(function (q) { return L[q].slot === g.slot && L[q].id === g.id; })[0]; if (!k || !s) return null;
    var n = Object.assign({}, s); n[g.slot] = g.id; if (g.slot === 'top') { delete n.art; delete n.pat; } if (g.slot === 'ear') n.hat = 'none';
    return { label: L[k].label, on: s[g.slot] === g.id, pic: headHTML(CH.normalize(n), 40), spec: n };
  }
  function wear20(g) {
    var s = mySpec(), v = got20View(g); if (!v || !s) return;
    var n = Object.assign({}, s); n[g.slot] = g.id; if (g.slot === 'top') { delete n.art; delete n.pat; }
    ensurePlayer(); save.player.avatar = W.DipLabChars.normalize(n); persist(); if (UI.stage && stg('has', 'p')) stg('sprite', 'p', 'player');
  }
  function playerAv() { return (save.player && save.player.avatar) || (C.avatarsFallback && C.avatarsFallback[0]) || { head: 'neat' }; }
  function ensurePlayer() {
    if (save.player && save.player.avatar) return;
    var me = null; try { me = W.DipChar && W.DipChar.load(); } catch (_) {}
    save.player = { name: '你', avatar: me && me.avatar ? me.avatar : pickR(C.avatarsFallback || [{ head: 'neat' }]) };
  }

  // ======================================================================= 常駐舞台（DipLabStage）
  // 舞台還沒好（或載入失敗）時，所有呼叫都是空操作：遊戲照樣能玩
  function stg(m) {
    var s = UI.stage; if (!s || typeof s[m] !== 'function') return null;
    var a = Array.prototype.slice.call(arguments, 1);
    try { return s[m].apply(s, a); } catch (e) { console.error(e); return null; }
  }
  function stgP() { var r = stg.apply(null, arguments); return (r && typeof r.then === 'function') ? r.then(null, function (e) { console.error(e); }) : Promise.resolve(r); }
  // 鏡頭：name＝full|reward|strip；screen＝矮螢幕規則；panelMin＝面板至少要多高（量出來的，B-title-375-clipped）
  // 面板內容本身要多高（不算被撐開的空白）：暫時讓它長成內容的高度量一次
  function naturalH(node) {
    var st = node.style, keep = [st.bottom, st.flex, st.height, st.maxHeight];
    st.bottom = 'auto'; st.flex = 'none'; st.height = 'auto'; st.maxHeight = 'none';
    var h = node.offsetHeight;
    st.bottom = keep[0]; st.flex = keep[1]; st.height = keep[2]; st.maxHeight = keep[3];
    return h;
  }
  function cam(name, screen, ms, panelMin, growPanel) {
    UI.camName = name; UI.camSheet = false;
    if (ms == null) ms = UI.camQuick ? 0 : 450;
    var o = { ms: Math.round(ms / speed()), screen: screen };
    if (panelMin != null) o.panelMin = panelMin;
    if (growPanel != null) o.growPanel = growPanel;
    UI.camTill = now() + o.ms;                         // 鏡頭什麼時候停（roomFor：還在動的時候量到的面板高不準）
    return stgP('camera', name, o).then(function (r) { floorSoon(); return r; });   // 鏡頭停下來才看得到店的最下面：地板照停下來的樣子再量一次（V5 F4）
  }
  // 矮螢幕的鏡頭從牆頂往下裁（anchor bottom）：店裡看得到的人頭頂被裁掉時，鏡頭往上移到頭頂留 4 格（高度、倍率不變）
  function keepHeads(ms, pad) {
    if (UI.stage && UI.stage.following && UI.stage.following()) return;   // v172 劇情畫面：鏡頭自己跟著人（stage.js followY），頭頂也留好了
    pad = pad == null ? 4 : pad;      // 頭上有表情圖示（O19 憤怒）時多留一個圖示高（V07：375×548 圖示上半截被裁）
    var sh = UI.stage && UI.stage.shop; if (!sh || typeof sh.view !== 'function' || typeof sh.headY !== 'function') return;
    var v = sh.view(), top = Infinity;
    ['p', 'o', 'f'].forEach(function (id) { var a = stg('pos', id); if (a && !a.hidden && !a.outside && stg('has', id)) top = Math.min(top, sh.headY(id)); });
    if (!isFinite(top) || top - pad >= v.y) return;
    var to = { y: Math.max(0, Math.floor(top - pad)), h: v.h };
    try { if (ms > 0 && typeof sh.tweenView === 'function') sh.tweenView(to, Math.round(ms / speed())); else sh.setView(to); } catch (e) { console.error(e); }
  }
  function anchorOf(id) { return stg('anchor', id); }
  // 老闆講話：記下他那句什麼時候收（UI.oSayTill；泡泡照速度縮）——客人走到對戰台（arriveTable）碰到老闆還在講，等他講完才說開場那句（合併審查 11-16）
  //   12-10 回饋六：真玩家＝泡泡不計時、等點（stage.tapSay → shop.js .ds-say.wait）。這時「講到什麼時候」＝還沒被點掉（SAY_OPEN：一個很遠的時間），
  //   泡泡不見了（被點掉、被同一個人的下一句換掉、換畫面收掉）才歸零——排在後面的那些句子（客人到對戰台的開場白、店內通知、第一次升級那句、店裡的閒聊）就等到那時候
  var SAY_OPEN = 864e5;
  function stageSay(id, text, tone, ms) {
    if (!text) return null;
    ms = ms == null ? 2600 : ms;
    var k = id === 'o' ? 'oSayEl' : id === 'f' ? 'fSayEl' : null;
    var el = stg('say', id, text, { tone: tone || (id === 'o' ? 'owner' : null), ms: ms, onClose: function (x) {
      if (!k || UI[k] !== x) return;                    // 這個泡泡不見了（被點掉、被換掉、被收掉）：講完了
      UI[k] = null; if (id === 'o') { UI.oSayTill = 0; UI.oSayOffAt = Date.now(); } else UI.fSayOpen = 0;
    } });
    var waits = !!(el && el.classList && el.classList.contains('wait'));
    if (k) UI[k] = waits ? el : null;
    if (id === 'o') UI.oSayArgs = waits ? { el: el, text: text, tone: tone || 'owner', ms: ms, at: Date.now() } : null;   // v8.6 Y7：老闆等點那句（重講用）
    if (id === 'o') UI.oSayTill = waits ? Date.now() + SAY_OPEN : ms ? Date.now() + ms / speed() : 0;
    if (id === 'f') UI.fSayOpen = waits ? Date.now() + SAY_OPEN : 0;
    return el;
  }
  function fSayTill() { return Math.max(UI.fSayTill || 0, UI.fSayOpen || 0); }
  // v8.6 Y7（VERIFY6 疑問 3／rev6 U；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：老闆等點那句剛出來（shop.js WAIT_GUARD 600 ms 內）就點熟客＝那一下不算點掉老闆那句（防誤點），
  //   熟客聊天照開＝兩個人同時講 20 秒。改成：熟客聊天真的開了，老闆那句（stageSay 講的、記得原句）先收起來，聊天收掉、店裡安靜了再講一次同一句
  //   （直接 stageSay：不再走一位一則、看過的記號，不算看過）；換畫面、換位、換一趟＝不講了。記不得原句的（別的模組直接 stage.say 的）＝熟客聊天等那 600 ms 過了再開
  //   （到時候老闆那句還在＝當成那一下點在外面：收掉，跟 600 ms 之後點熟客一樣）。只在這一趟有 v8 快照時（MAIN 第六輪 X6／第七輪 Y4 的例外表沒列 Y7＝v8 關照舊）
  var O_GUARD = 600;
  function oSayYoung() {
    var el = UI.oSayEl, A = UI.oSayArgs, now = Date.now();
    if (el && el.isConnected && el.classList && el.classList.contains('wait') && A && A.el === el && now - A.at < O_GUARD) return { re: A };
    var any = UI.stageHost ? qs('.ds-say.owner.wait:not(.chat)', UI.stageHost) : null;
    if (any && UI.oWaitAt && now - UI.oWaitAt < O_GUARD) return { ms: O_GUARD - (now - UI.oWaitAt) };
    return null;
  }
  function oSayBusy() {
    var tt = D.getElementById('tut'), ci = CI(), X = econ(), now = Date.now();
    return UI.going || UI.modal || UI.page || (tt && /\bon\b/.test(tt.className)) || (ci && ci.isOpen()) || (X && X.isOpen && X.isOpen()) ||
      !!qs('.lb-sheet', app()) || !!qs('.lb-toast:not(.out)', app()) || !!crowdCall('chatState') || (+crowdCall('chatTill') || 0) > now || fSayTill() > now ||
      (UI.oSayEl && (UI.oSayTill || 0) > now) || !!(UI.stageHost && qs('.ds-say.owner', UI.stageHost));
  }
  function oSayHold(A) {
    var r = save.run, B = { text: A.text, tone: A.tone, ms: A.ms, scr: UI.screen, pos: r ? r.pos | 0 : -1, tag: r ? runTag(r) : '' };
    if (UI.oSayEl === A.el) { UI.oSayEl = null; UI.oSayTill = 0; }
    UI.oSayArgs = null;
    stg('say', 'o', null);
    if (UI.oSayBackIv) clearInterval(UI.oSayBackIv);
    UI.oSayBack = B;
    UI.oSayBackIv = setInterval(function () {
      var r2 = save.run;
      if (UI.oSayBack !== B || UI.screen !== B.scr || (r2 ? r2.pos | 0 : -1) !== B.pos || (r2 ? runTag(r2) : '') !== B.tag) { if (UI.oSayBack === B) UI.oSayBack = null; clearInterval(UI.oSayBackIv); UI.oSayBackIv = 0; return; }
      if (oSayBusy()) return;
      UI.oSayBack = null; clearInterval(UI.oSayBackIv); UI.oSayBackIv = 0;
      stageSay('o', B.text, B.tone, B.ms);
    }, 300);
  }
  // 點熟客、路人（talk:<id>）
  function talkWho(who, hot) {
    var y = v8Any(save.run) ? oSayYoung() : null;
    if (y && y.ms) {
      var scr = UI.screen, r = save.run;
      setTimeout(function () {
        if (UI.screen !== scr || save.run !== r) return;
        var ow = UI.stageHost ? qs('.ds-say.owner.wait:not(.chat)', UI.stageHost) : null; if (ow) stg('say', 'o', null);
        crowdCall('talk', who, hot);
      }, Math.ceil(y.ms) + 20);
      return;
    }
    var ok = crowdCall('talk', who, hot);
    if (ok && y && y.re && crowdCall('chatState')) oSayHold(y.re);
  }
  // 一句話要停多久（＝duel.js readMs：1.4 秒＋每字 0.14 秒，最多 6.5 秒）
  function sayMs(t) { return Math.min(6500, 1400 + 140 * String(t || '').length); }
  function place(id, spot, spr) {
    if (spr === 'player') spr = playerAv();
    stg('put', id, spot, spr); stg('hide', id, false); stg('sil', id, false);
  }
  function hideActor(id) { if (UI.stage && stg('has', id)) stg('hide', id, true); }
  function resetPoses() { stg('mood', null); ['p', 'f', 'o'].forEach(function (id) { stg('pose', id, null); stg('emote', id, null); stg('say', id, null); }); stg('untag'); UI.oSayTill = 0; UI.fSayOpen = 0; UI.oSayEl = UI.fSayEl = null; }

  // ======================================================================= 封面、三軸、卡片
  function coverSrc(c) { return c ? (c.localCover || c.coverUrl || '') : ''; }
  // 封面失敗 onerror＝DipCoverErr（econ.js 定義；1.5 秒後重試一次，再失敗才移除；SPEC-B C7）
  function rarityCls(c) {
    if (!c) return '';
    if (c.tier) return 'ace ' + c.tier;
    if (c.wall) return 'r-apex';                                    // v16 牆上買的頂點名盤：金框，不是王牌那種
    if (c.gold) return 'r-gold';
    var s = (c.c || 0) + (c.h || 0) + ((c.o || 0) >= 5 ? 1 : 0);
    return s >= 9 ? 'r-legendary' : s >= 8 ? 'r-epic' : s >= 7 ? 'r-uncommon' : s >= 6 ? 'r-rare' : 'r-common';
  }
  // 封面：點一下＝唱片資訊（data-info）。img 一律 draggable=false
  function coverHTML(c, o) {
    o = o || {};
    if (!c) return '<span class="lb-cv empty"></span>';
    c = w16c(c);
    var st = o.size ? ' style="width:' + o.size + 'px;height:' + o.size + 'px"' : '';
    var badge = '';
    if (c.tier && o.badge !== false) badge = '<span class="badge ' + c.tier + '">' + esc((C.apexTierName || C.aceTitle || {})[c.tier] || '') + '</span>';   // 頂點卡等級名（殿堂／流亡／異端；第 D 波流派名改成經典流…之後不再借 aceTitle）
    else if (c.gold && o.badge !== false) badge = '<span class="badge gold">私藏</span>';
    // COPY-16：跟唱片櫃「這一趟新認識」同一個詞；NEW 留給新進那一箱。o.newText：打倒藏家收到新的頂點卡＝「新收藏」（解鎖制，C.trial.ui.newOwn）
    if (o.isNew) badge += '<span class="badge new' + (ace10() ? ' k' : '') + '">' + esc(o.newText || '新認識') + '</span>';
    // 店內取得（一趟留一張收進唱片櫃的；店主 11-13 §0）：金框＋底下「店內取得」
    if (o.store) badge += '<span class="badge store">' + esc(SU('storeTag')) + '</span>';
    else if (o.lexp) badge += '<span class="badge lexp">' + esc((C.career && C.career.ui && C.career.ui.srcLexp) || '') + '</span>';   // 第 D 波：樂歷升級抽到的（唱片櫃、挑種子）
    else if (o.enc) badge += '<span class="badge enc">' + esc((C.crowdUi && C.crowdUi.encSrc) || '') + '</span>';   // 活店：切磋贏來的（唱片櫃、挑種子）
    if (o.brought) badge += '<span class="badge bring">' + esc(SU('pickBrought')) + '</span>';   // 主站「帶去店裡對決」帶來的（挑種子面板第一張）
    if (o.favLoot) badge += '<span class="badge favx">' + esc(TL('lootFav')) + '</span>';   // v9 天賦「多看一張」：戰利品列多的那一張（封面下緣一條；loot.js 照 pending.src 'fav' 給）
    if (o.fav) badge += favTagHTML();                                                     // v9 天賦：這一趟的本命唱片（右下角「本」；呼叫端照 talFav 給）
    if (o.pressed) badge += '<span class="ptag" aria-hidden="true">' + esc(WU('mkPressTag')) + '</span>';   // 第 I 波 I-3b：重壓過的（唱片醫生）封面右上角小「壓」
    var cq = o.cnd ? CD() : null; if (cq) badge += cq.stk(o.cnd, o.cndf ? { fresh: true } : null);                                          // 片況（2026-12-24）：左下角一顆貼紙（呼叫端給等級字串 o.cnd；沒有＝一字不變）。要排在唱片籤前面：cond.css 的 .cnd~.v8t 才會把籤推到貼紙上面
    var tg = o.tag ? v8TagName(o.tag) : '';                                                                 // v8 唱片籤（呼叫端照這一趟的快照給 o.tag；沒有＝一字不變）：封面左下角一行小字，讀屏字接「・首版」
    if (tg) badge += v8TagHTML(o.tag);
    var src = coverSrc(c);
    return '<span class="lb-cv ' + (o.frame === false ? '' : rarityCls(c)) + (o.store ? ' store' : '') + (o.sel ? ' sel' : '') + '"' + st + (o.info === false ? '' : ' data-info="1" data-cid="' + esc(c.id) + '"') + (src ? '' : ' data-late="' + esc(c.id) + '"') +
      ' role="img" aria-label="' + esc(c.artist + '《' + c.album + '》' + (tg ? '・' + tg : '') + (o.fav ? '・' + TL('markAria') : '') + (cq ? cq.aria(o.cnd) + (o.cndf ? '，' + cq.ui('freshInfo') : '') : '')) + '"><span class="alt" aria-hidden="true">' + esc(c.album) + '</span>' +
      (src ? '<img alt="" src="' + esc(src) + '" loading="lazy" draggable="false" onerror="DipCoverErr(this)">' : '') + badge + '</span>';
  }
  // 封面資料（cards-media.json）比畫面晚到：已經畫出來、還空著的封面（data-late）原地補上圖，不重畫那一頁
  function lateCovers() {
    Array.prototype.forEach.call(D.querySelectorAll('.lb-cv[data-late]'), function (el) {
      var src = coverSrc(card(el.getAttribute('data-late'))), alt = el.querySelector('.alt'); if (!src || !alt) return;
      el.removeAttribute('data-late'); alt.insertAdjacentHTML('afterend', '<img alt="" src="' + esc(src) + '" loading="lazy" draggable="false" onerror="DipCoverErr(this)">');
    });
  }
  function starsHTML(c, o) {
    o = o || {};
    if (!c) return '';
    return '<span class="stars' + (o.cls ? ' ' + o.cls : '') + '">' + ATTRS.map(function (a) {
      return '<b class="' + a + (o.mark === a ? ' mk' : '') + (o.worn === a ? ' wn' : '') + (o.pressed === a ? ' pz' : '') + (o.v7 && (c[a] | 0) === 6 && !c.tier ? ' s6' : '') + '"><i>' + ZH1[a] + '</i>' + (c[a] || 0) + '</b>';   // wn＝聽膩扣過的那軸（第 I 波 I-2；星數已經扣好）；pz＝重壓加過的那軸（I-3b）；s6＝v7 的一趟（呼叫端傳 o.v7）剛好 6 星、不是王牌的那一軸整格實心（PLAN §1-h）
    }).join('') + '</span>';
  }
  function tileHTML(c, o) {
    o = o || {};
    if (!c) return '';
    var cls = 'lb-ct' + (o.sel ? ' sel' : '') + (o.cls ? ' ' + o.cls : '');
    if (o.starCard && o.starCard.pressed && o.pressed == null) o = Object.assign({}, o, { pressed: true });   // 第 I 波 I-3b：重壓過的封面角落「壓」
    return '<div class="' + cls + '" data-cid="' + esc(c.id) + '"' + (o.data ? ' ' + o.data : '') + '>' + coverHTML(c, o) +
      (o.text === false ? '' : '<div class="ar">' + esc(c.artist) + '</div><div class="al">' + esc(c.album) + '</div>') +
      (o.stars === false ? '' : o.starCard ? starsHTML(o.starCard, { worn: o.starCard.wornAxis, pressed: o.starCard.pressed, v7: o.v7 }) : starsHTML(c, o.v7 ? { v7: true } : undefined)) + (o.extra || '') +
      (o.pick ? '<button type="button" class="lb-pickb key" data-pick="' + esc(c.id) + '"' + (o.disabled ? ' disabled' : '') + '>' + esc(o.pick) + '</button>' : '') + '</div>';
  }
  // 片況（2026-12-24）：現在看的是收藏的那張，不是這一趟背包裡那張——唱片櫃那一頁、回家、試聽機，還有打完之後（帶走一張）。收藏的不會舊，寫成「有雜音」會以為被弄壞了
  function cdShelf(r) { return !!(r.over || UI.page || UI.screen === 'home' || qs('.lb-sheet.booth')); }
  function info(c, o) {
    var ci = CI(); if (!c || !ci) return Promise.resolve();
    // v7 A3：點封面開的唱片資訊跟包包、戰利品、櫃檯箱子畫同一個版本（保留星數／壓過的那張），不然外面寫 6、點進去寫 5。沒有 v7 快照的一趟＝照舊拿卡池原卡
    if (typeof c === 'string') { var id7 = c; c = card(id7); if (c && v7r(save.run, 'a3') && E.v7Card) { var k7 = E.v7Card(C, save.run, id7); if (k7) c = k7; if (c) c = w16c(c); }
      // 片況（2026-12-24）：背包裡那張照現在的樣子（有雜音＝少一顆星，跟台上、背包同一份）。會寫「片況」那一行（cond.js line）的才扣：外面少一顆、裡面卻是滿的，看起來像寫錯
      //   收藏的那張（cdShelf）照原本的；from 加 -e＝跟 cardinfo.js 說這不是背包裡那張，它就不扣星、不寫那一行
      if (c && cdOn(save.run) && CD().line(id7)) { var f7 = String((o && o.from) || ''); if (cdShelf(save.run)) o = Object.assign({}, o, { from: f7 + '-e' }); else if (!/-e$/.test(f7)) c = E.effCard(C, save.run, id7) || c; } }
    if (id7 && sawYr7(id7) && UI.evEl && EV7()) later(function () { if (UI.evEl) EV7().draw(); }, 350);   // v17 櫃子：看過這張的唱片資訊＝這一碼記下來
    if (ace10() && qs('#panel > .lb-sheet.guess')) o = Object.assign({ plain: true }, o);   // v12：猜歌那一步只看唱片本身（還沒教王牌，不露王牌黃框、流派標、星數）
    return ci.open(c, o || {});
  }
  // 封面點一下＝唱片資訊（capture：先於面板自己的「選」處理）
  function bindInfoTaps(root) {
    if (!root || root._infoBound) return; root._infoBound = true;
    root.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-info][data-cid]');
      if (!t || !root.contains(t)) return;
      e.stopPropagation(); e.preventDefault();
      if (t.closest('.arming')) return;
      if (UI.end15 && UI.end15.box.contains(t) && UI.end15.first && UI.end15.first()) return;        // v15 一趟結束：第一下叫出升級那張面板（endPage15）
      sfx('tick');
      var sv = t.closest('[data-st]'), sn = sv ? sv.getAttribute('data-st').split(',').map(Number) : null, sc = sn && sn.length === 3 && card(t.getAttribute('data-cid'));
      info(sc ? Object.assign({}, sc, { c: sn[0], o: sn[1], h: sn[2] }) : t.getAttribute('data-cid'), { from: UI.screen + (sc && cdOn(save.run) ? '-e' : '') });   // 有 data-st＝他的那張（算命的籤）：不寫我那張的片況
    }, true);
    root.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.lb-cv,[data-cid]')) e.preventDefault(); });
  }

  // ======================================================================= 頂欄（32px）、彈窗
  // 換畫面後 380 ms 內的頂欄點擊不算（B-topbar-doubletap-pingpong：台北 ×2 進去又出來）
  function topTapOk(e) { return !(e && e.isTrusted && now() - (UI.screenAt || 0) < 380); }
  // 只換頂欄左邊那段字（鈕不動）：中繼點開局 createRun 之後，選秀中頂欄就寫「這一趟從第 N 位開始」（場景是 save.run 還是 null 時畫的）
  function topLabel() { var tt = UI.top && qs('.tt', UI.top); if (tt) tt.innerHTML = posLabel(save.run); }
  function setTop(left, o) {
    o = o || {};
    var bar = UI.top; bar.innerHTML = '';
    bar.appendChild(el('div', 'tt', left));
    if (o.chips) o.chips.forEach(function (c) { bar.insertAdjacentHTML('beforeend', c); });
    if (o.links) o.links.forEach(function (l) {
      var b = el('button', 'lnk', esc(l[0])); b.type = 'button'; b.setAttribute('data-a', l[2] || '');
      b.addEventListener('click', function (e) { stopEv(e); if (UI.going || !topTapOk(e)) return; l[1](); });
      bar.appendChild(b);
    });
    if (o.skip) { var sk = el('button', 'ti skip', '<span class="ff" aria-hidden="true"></span>'); sk.type = 'button'; sk.setAttribute('aria-label', '快轉到下一個選擇'); sk.addEventListener('click', function (e) { stopEv(e); o.skip(); }); bar.appendChild(sk); }
    if (o.help) { var hb = el('button', 'ti', '?'); hb.type = 'button'; hb.setAttribute('aria-label', '規則'); hb.setAttribute('data-tut', 'help'); hb.setAttribute('data-a', 'help'); hb.addEventListener('click', function (e) { stopEv(e); if (UI.going || !topTapOk(e)) return; openRules(); }); bar.appendChild(hb); }
    if (o.pause) { var pb = el('button', 'ti', '<span class="pz" aria-hidden="true"></span>'); pb.type = 'button'; pb.setAttribute('aria-label', '暫停選單'); pb.setAttribute('data-a', 'pause'); pb.addEventListener('click', function (e) { stopEv(e); if (UI.going || !topTapOk(e)) return; openSettings(); }); bar.appendChild(pb); }
  }
  // 彈窗開在對決上：盤面 hold（計時與動畫停住、不收點擊；B-pause-not-pausing）
  function duelHold(on) { var Dl = DUEL(); if (UI.screen === 'duel' && Dl && Dl.hold && Dl.api && Dl.api()) { try { Dl.hold(on); return true; } catch (e) { console.error(e); } } return false; }
  function modal(cls, html, onClose, o) {
    o = o || {};
    closeModal();
    var m = el('div', 'lb-modal');
    m.innerHTML = '<div class="pane ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + (o.foot === false ? '' : '<div class="mfoot"><button type="button" class="lb-btn pri wide" data-x="1">關閉</button></div>') + '</div>';
    var held = duelHold(true);
    // 視窗開在牌撞牌上（教學六手結算那幾步、唱盤前老闆那六句；v9 A1b 9）：正在演的那一段直接做完、不出聲（不然動畫在視窗後面照演、撞擊聲照響）
    try { var T0 = TUT(); if (T0 && T0.settleBump) T0.settleBump(); } catch (e) { console.error(e); }
    var close = function () {
      if (m.parentNode) m.remove(); UI.modal = null;
      if (m._off) m._off.forEach(function (f) { try { f(); } catch (_) {} });
      if (held) { held = false; duelHold(false); }
      if (onClose) onClose();
    };
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    var xb = qs('[data-x]', m); if (xb) xb.addEventListener('click', function (e) { stopEv(e); close(); });
    m._keyH = function (e) { if (e.key === 'Escape' && UI.modal && UI.modal.el === m && !(CI() && CI().isOpen())) { e.preventDefault(); close(); } };
    D.addEventListener('keydown', m._keyH);
    m._off = [function () { D.removeEventListener('keydown', m._keyH); }];
    D.body.appendChild(m);
    bindInfoTaps(m);
    guardClicks(m);
    UI.modal = { el: m, close: close };
    return m;
  }
  function closeModal() { if (UI.modal) { var c = UI.modal.close; UI.modal = null; c(); } }

  // ---- 規則卡（「?」；SPEC-v3 §0，圖 v3/final/rule-card.png）：三角＋六行＋一個例子＋學會的規則＋重看教學
  function triSVG() {
    var t = function (x, y, s) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-weight="900" text-anchor="middle" fill="#111">剋</text>'; };
    var n = function (cx, cy, col, ch) { return '<circle cx="' + cx + '" cy="' + cy + '" r="36" fill="' + col + '"/><text x="' + cx + '" y="' + (cy + 12) + '" font-size="32" font-weight="900" text-anchor="middle" fill="#fff">' + ch + '</text>'; };
    var big = rx9() || v15r(save && save.run);
    return '<svg class="tri' + (big && !rx9() ? ' t15' : '') + '" viewBox="0 0 280 ' + (big ? 244 : 236) + '" role="img" aria-label="冷門剋經典，經典剋硬蕊，硬蕊剋冷門">' +
      '<defs><marker id="lbRuleAh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#111"/></marker></defs>' +
      '<line x1="72" y1="162" x2="119" y2="78" stroke="#111" stroke-width="4" marker-end="url(#lbRuleAh)"/>' +
      '<line x1="161" y1="78" x2="208" y2="162" stroke="#111" stroke-width="4" marker-end="url(#lbRuleAh)"/>' +
      '<line x1="196" y1="196" x2="88" y2="196" stroke="#111" stroke-width="4" marker-end="url(#lbRuleAh)"/>' +
      (big ? t(72, 116, 34) + t(208, 116, 34) + t(140, 235, 34) : t(80, 112, 17) + t(200, 112, 17) + t(140, 224, 17)) +
      n(140, 44, '#1f5fae', '經') + n(232, 196, '#c11628', '硬') + n(48, 196, '#6a3fa0', '冷') + '</svg>';
  }
  function learnedHTML() {
    var L = (C.tutorial && C.tutorial.learned) || null, got = save.learned || {};
    if (!L) return '';
    // v12 S-16：新牌桌＝還在教學（序章、重看）才列；打完就不列了（六行與「為什麼這樣剋」講的就是同一件事，整面字太多）
    if (rx9() && !rxTut()) return '';
    var Y = ace10() ? C.v9.ace.tut || {} : {}, N10 = Y.learned || {}, S10 = Y.short || {};      // v12：新教學換過字的那幾條（L1、L5、L6）；這一頁放不下長的＝用短版
    var names = Object.keys(L).filter(function (k) { return got[k]; }).map(function (k) { return S10[k] || N10[k] || L[k]; });
    var brief = function (t) { var k = Object.keys(S10).filter(function (x) { return N10[x] === t; })[0]; return k ? S10[k] : t; };
    try { var T = TUT(); if (T && T.learned) T.learned().map(brief).forEach(function (t) { if (names.indexOf(t) < 0) names.push(t); }); } catch (_) {}
    var ttl = (C.tutorial.ui && C.tutorial.ui.learnedTitle) || '學會的規則';
    return names.length ? '<div class="lb-h3">' + esc(ttl) + '</div><div class="lb-learned">' + names.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
  }
  // 規則卡（「?」小抄）：D §5 的六行一字不改（編號由這裡加；第 6 行 54 字，自動換行）；頁尾的 {normal}／{elite}／{boss} 代入 C.rules.hpText
  function rulesHTML() {
    var R = C.rules || {};
    // 頂點卡試做（?apex=1）：第 6 行的「王牌 7 星，一場用一次。」換成輔助卡那句、頁尾第 2 行換成打贏回 winHeal（C.rules 本身一字不動；旗標關照舊）
    var apx = function (s, i) { return !UI.apex ? s : String(s).replace('名盤 7 星，一場用一次。', ace10() ? AT(noFlip10() ? 'ruleSpar' : 'rule') : AU('rule')); };   // 六行逐字（店主拍板）：翻面例外寫在翻面那段的開頭（encRuleHTML）
    var cap = ruleCapped() && R.end;   // 這一場（這一趟）還有六手上限＝第 6 行最後一句換回原本那句
    var lines = (R.lines || []).map(function (s, i) { s = apx(s, i); if (cap) s = s.replace(R.end.open, R.end.cap); return '<li><span class="n">' + (i + 1) + '</span><div>' + (i === 0 ? colorZh(s) : i === 2 ? tintBeats(s) : esc(s)) + '</div></li>'; }).join('');
    var foot = (R.foot || []).slice();
    var rRun = v7RuleRun(), rD = ruleDuel(rRun), v9L = v9RuleLine();
    if (UI.apexTrial && foot.length > 1) foot[1] = AU('rulesFoot', { hp: (C.trial && C.trial.youHp) || '', heal: AX().winHeal, normal: '{normal}', boss: '{boss}' });
    // 輔助牌模式（C.assist 開著時出貨與 ?apex=1 試做都照 assist.winHeal 分級：一般 1、菁英 3、藏家 2；engine finishFight 同一份）：頁尾第 2 行照它寫；winHeal null＝照第 2 段那行（C.trial）
    var wh = UI.apex && SX() ? SX().winHeal : null;
    if (wh && foot.length > 1 && [wh.normal, wh.elite, wh.boss].every(Number.isInteger)) foot[1] = XU('foot', { hp: (C.trial && C.trial.youHp) || '', normal: wh.normal, elite: wh.elite, boss: wh.boss });
    // v9 新牌桌的一趟：頁尾第 1 行（點專輯再點屬性出牌…）是舊牌桌的出法，照做不會出牌，不放（修正・不擋路 1；新牌桌的說法是新字，沒有上）
    if (v9L) foot.shift();
    // v12 S-16：新牌桌＝六行、「為什麼這樣剋」照舊，底下換成 rx12HTML（一行一件、左邊兩三個字的小標、還沒遇到的不寫）。切磋、?v9=0 照下面原本那幾段
    if (rx9()) return '<div class="lb-rules a10 r12"><h1>' + esc(R.title || '品味對決・規則') + '</h1>' + triSVG() +
      '<ol class="rl">' + lines + '</ol>' + (R.why ? '<p class="rwhy">' + whyHTML(R.why) + '</p>' : '') + rx12HTML() + '</div>';
    return '<div class="lb-rules' + (ace10() ? ' a10' : '') + '"><h1>' + esc(R.title || '品味對決・規則') + '</h1>' + triSVG() +
      '<ol class="rl">' + lines + '</ol>' +
      // v7（PLAN §1-k、裁定 21）：六行（店主鎖的）一字不動，正下方補一句色背的規則。有色背（a1）而且他只出得了手上的（a2）的一趟才寫；切磋、序章那一場＝不寫
      //   蓋一張（12-10 回饋七；快照 backs.hide 1 的一趟）：換成 ruleBacksHide（多講「剛拿的那張蓋著」）；hide 0／改版前開的一趟照舊句
      //   v9 新牌桌的一趟（SPEC 1-5 第 2 點；舉牌＋也可能＋新牌桌都開著、這一場有 v9 快照）：換成 C.v9.duel.ui.rule（他出的一定是舉的或掛也可能的那張）；其他一趟照上面
      //   正在打切磋（UI.enc.duel 沒有 v7）＝不寫（修正 M2：run.duel 是 null，原本擋不到）
      (!(rD && !rD.v7) && v7r(rRun, 'a1') && v7r(rRun, 'a2') && (v9L || V7U(v7Hide(rRun) ? 'ruleBacksHide' : 'ruleBacks')) ? '<p class="rrel rv7' + (v9L ? ' rv9' : '') + '">' + esc(v9L || V7U(v7Hide(rRun) ? 'ruleBacksHide' : 'ruleBacks')) + '</p>' : '') +
      (R.why ? '<p class="rwhy">' + whyHTML(R.why) + '</p>' : '') +      // 六行下面另起一段「為什麼這樣剋」（店主 11-12；六行一字不動）
      relEncHTML(R.relics) +   // 發燒配件一句＋第 I 波翻面（修正輪：併成同一段接著寫，規則卡四個尺寸不捲；「翻面」兩字加粗）
      (luRuleHTML() ? '<p class="rrel rlu' + (v7r(save && save.run, 'b2') || v7r(save && save.run, 'b3') || dkOn(save && save.run) ? ' v7l' : '') + '">' + luRuleHTML() + '</p>' : '') +   // 第 I 波 I-2：上場＋耐聽一段（開關開著才有）
      '<div class="rfoot">' + foot.map(function (t) { t = fill(t, R.hpText || {}); return ace10() ? ruleLn10(t) : esc(t); }).join(ace10() ? '' : '<br>') + '</div></div>';
  }
  // v12 S-16（字在 C.shop12.rules；五種尺寸不捲）：畫面上這一場（沒在打＝這一趟；都沒有＝現在開一趟）是不是新牌桌（跟 duel.js 的 V9B 同一條）
  function rx9() {
    var r = save && save.run, d = ruleDuel(r), on = 'duel.board';
    if (!(C.shop12 && C.shop12.rules && ace10())) return false;
    try {
      if (d) return !!E.v9Raise(d) && (d.v9 ? E.v9On(d, on) : d.v9show === true && !!r && E.v9On(r, on));
      return r && !r.over ? E.v9On(r, on) : E.v9On({ v9: E.v9Of(C, V9Q != null ? { v9: V9Q } : {}) }, on);
    } catch (_) { return false; }
  }
  function rxTut() { var r = save && save.run; return !!UI.tutReplay || !!(r && !r.over && r.prologue === 'pending'); }   // 正在上教學那一場
  // 打贏一位回幾聲望（引擎 finishFight 同一條：v7.arc.heal → assist.winHeal → 試煉階級的 healAdd／healAddNormal；流派、天賦另外多回的不算）
  function rxHeal(r) {
    var T = (E.trialCfg ? E.trialCfg(C, r ? r.tier : 0) : C.trial) || {}, H = (r && v7r(r, 'b1') && r.v7.arc && r.v7.arc.heal) || (SX() && SX().winHeal) || {};
    var f = function (k, d) { return Math.max(0, (Number.isInteger(H[k]) ? H[k] : d) + (T.healAdd | 0) + (k === 'normal' ? T.healAddNormal | 0 : 0)); };
    return { n: f('normal', T.healNormal | 0), e: f('elite', T.heal | 0), b: f('boss', T.heal | 0) };
  }
  function rx12HTML() {
    var U = C.shop12.rules, u = C.v9.duel.ui, run = save && save.run, r = run && !run.over ? run : null, d = ruleDuel(r), W = (E.wearCfg ? E.wearCfg(C) : C.wear) || {};
    var old = (save.runs || []).length > 0, pro = rxTut(), pos = r && !pro ? r.pos | 0 : 0;   // old＝打完過一趟（什麼都遇過）；序章那一場只寫「怎麼出」
    var on = !pro && (old || pos >= 1), won = !pro && (old || pos >= 2);
    var worn = !!r && !!r.wear && Object.keys(r.wear).some(function (id) { var w = r.wear[id] || {}; return (w.n | 0) > 0 || (w.g | 0) >= (W.grooves | 0) - 1; });   // 有黃點或已經聽膩
    var H = rxHeal(r), out = [], add = function (k, h) { if (h) out.push('<div class="r" data-rx="' + k + '"><b>' + esc(U.k[k]) + '</b><span>' + h + '</span></div>'); };
    add('open', esc(fill(U.open, { go: u.go })).replace('ⓘ', '<i class="ii" aria-hidden="true">i</i>'));
    if (on) add('tags', ['win', 'hard', 'tie', 'lose'].map(function (k) { return '<span class="tw"><i class="' + k + '">' + esc(u.word[k]) + '</i>' + esc(U.tags[k]) + '</span>'; }).join(''));
    if (won || (on && d && (d.n | 0) >= 1)) add('may', esc(r ? v9RuleLine() : u.rule));                                   // 第 1 位的第 2 手起才會掛「也可能」
    if (on && dkOn(r)) add('deck', esc(u.deckRule));
    if (on && swapRuleOn()) add('swap', esc(u.swapRule));
    // 片況（2026-12-24）：有片況的一趟沒有聽膩，那一行換成片況。貼紙從第 1 位第 1 手就看得到，所以一開始就寫（聽膩是等快遇到才寫）
    if (on && cdRule()) out.push('<div class="r" data-rx="cond"><b>' + esc(CD().ui('k')) + '</b><span>' + cdRuleHTML() + '</span></div>');
    else if (on && dkOn(r) && W.on && (old || worn || pos >= 5)) add('wear', esc(u.deckWear));
    if (won) add('heal', esc(fill(H.n ? U.heal : U.heal0, H)));
    if (on) add('lose', esc(U.lose));
    if (won) { add('atk', esc(U.atk)); add('def', esc(U.def)); }
    if (on && (old || (r && (r.relics || []).length))) add('relic', esc(String((C.rules || {}).relics || '').replace(/^[^：]*：/, '')));
    return '<div class="rx12' + (on && cdRule() && CD().k15() ? ' k15' : '') + '">' + out.join('') + '</div>';   // k15＝片況那一格多一行（v15），矮的手機行距收一點（cond.css）
  }
  // 片況（2026-12-24）規則頁那一格：第一行＝出了會怎樣，第二行＝六級由好到壞＋怎麼補救（ui('rule') 在第一個句號切開；兩行寫完，375×548 十一行全開也不捲）
  function cdRuleHTML() { var q = CD(), t = q.ui('rule'), i = t.indexOf('。') + 1, own = q.k15(); if (own) return '<span class="t">' + esc(t.slice(0, i)) + '</span><span class="cdl">' + q.ladder() + '</span><span class="t">' + esc(t.slice(i)) + '</span>';   // v15 第二句比較長，接在六級後面會被切掉：自己一行
    return '<span class="t">' + esc(t.slice(0, i)) + '</span><span class="cdl">' + q.ladder() + esc(t.slice(i)) + '</span>'; }
  // v9 新牌桌的一趟：規則卡六行底下那一句（SPEC 1-5 第 2 點）。正在打的這一場沒有 v9 快照（切磋）＝照舊句
  // 規則卡那一句看的是畫面上正在打的這一場（修正 M2）：切磋的 duel 只放在 UI.enc.duel（v7、v9 都是 false），run.duel 是 null
  function ruleDuel(r) { return UI.screen === 'duel' && UI.enc && UI.enc.duel ? UI.enc.duel : (r && r.duel); }
  // 這一場（沒在打＝這一趟；都沒有＝現在開一趟會不會有）還有沒有六手上限（店主 2026-12-22 取消；改版前開打還沒打完的那一場、?v9=0 的對照照舊有）
  function ruleCapped() {
    var r = save && save.run, d = ruleDuel(r), on = 'duel.noCap'; if (d) return !d.noCap;
    if (r && !r.over) return !E.v9On(r, on);
    try { return !E.v9On({ v9: E.v9Of(C, V9Q != null ? { v9: V9Q } : {}) }, on); } catch (_) { return false; }
  }
  function v9RuleLine() {
    var r = v7RuleRun(), d = ruleDuel(r), u = C.v9 && C.v9.duel && C.v9.duel.ui;
    if (!r || (d && !d.v9) || !v9r(r, 'duel.raise') || !v9r(r, 'duel.may') || !v9r(r, 'duel.board')) return '';
    return (u && typeof u.rule === 'string' && u.rule) || '';
  }
  // v10：這一場沒有翻面（切磋、序章那一場）＝規則卡不寫翻面那半句
  function noFlip10() { var d = ruleDuel(v7RuleRun()); return !!(d && d.p && !d.p.enc); }
  // 第 I 波修正輪：規則卡的翻面段寫具體的：這一趟那張王牌的翻面句（沒有 run＝經典流那句／頂點卡寫通用句）＋「剛好打完就留到下一位。」
  function encRuleHTML() {
    if (!encOn() || ace10()) return '';                  // v10：翻面寫在第 6 行那句裡
    var r = save && save.run, t = '';
    try {
      if (assistShip()) {                               // 出貨的輔助牌：Lv1 不翻面＝規則卡不寫翻面那段；養成 Lv2 起（run.aceLvs）照這張的翻面句寫
        var id0 = r && TIERS.indexOf(r.ace) >= 0 ? aceIdOf(r) : null;
        t = id0 ? apexEncLine(aceAbOf(id0, runAceLv(r, id0))) : '';      // v7 a4 的一趟＝v7 的查法（Lv1 就有翻面那一段）
        if (!t) return '';
      } else if (UI.apex) { var id = r && TIERS.indexOf(r.ace) >= 0 ? aceIdOf(r) : null; t = id ? apexEncLine((r.fac && E.apexAbilityOf ? E.apexAbilityOf(C, id, r) : E.abilityOf(C, id)) || null) : ''; }
      else t = aceEncLine(r && TIERS.indexOf(r.ace) >= 0 ? r.ace : 'hall', !!(r && r.fac));
    } catch (_) { t = ''; }
    if (!t) t = EU('ruleApex');
    var nm = EU('name') + '：';                          // 開頭「翻面：」→「翻面（例外）：」：第 6 行「王牌…一場用一次」的例外（六行店主拍板、一字不改，例外寫在這段）
    if (t && EU('ruleHead') && t.indexOf(nm) === 0) t = EU('ruleHead') + '：' + t.slice(nm.length);
    return t ? whyHTML(t + EU('ruleCarry')) : '';
  }
  function relEncHTML(rel) {
    var enc = encRuleHTML();
    if (!rel && !enc) return '';
    return '<p class="rrel' + (enc ? ' wenc' : '') + '">' + (rel ? esc(rel) : '') + (enc ? (rel ? '<span class="sp" aria-hidden="true">　</span>' : '') + '<span class="renc">' + enc + '</span>' : '') + '</p>';
  }
  function whyHTML(t) { var i = String(t).indexOf('：'); return i > 0 ? '<b>' + esc(t.slice(0, i)) + '</b>' + esc(t.slice(i)) : esc(t); }
  function tutLabel(k, d) { var u = C && C.tutorial && C.tutorial.ui; return (u && typeof u[k] === 'string' && u[k]) || d; }
  function tut10(k) { var A = C && C.v9 && C.v9.ace, y = A && A.tut && A.tut.say; return (y && y[k]) || ''; }      // v12 新教學的字（content.v9.ace.tut.say）
  function openRules() {
    var canReplay = canTutorial() && UI.screen !== 'duel' && !UI.tutReplay;
    // v12 T-7：對決中按「?」沒有「重看教學」這顆鈕（打到一半不能跳走）→ 寫一行小字說去哪裡看；老闆正在帶、正在重看的時候不寫
    var T7 = TUT(), tip7 = !canReplay && ace10() && canTutorial() && UI.screen === 'duel' && !UI.tutReplay && !(T7.active && T7.active()) ? tut10('where') : '';
    // 「重看教學」跟「關閉」同一列（規則卡四個尺寸都不捲動，§3.2 B2）
    var m = modal('lb-help', rulesHTML() + learnedHTML() + '<div class="mfoot' + (canReplay ? ' two' : '') + (tip7 ? ' where' : '') + '">' + (tip7 ? '<span class="wh">' + esc(tip7) + '</span>' : '') +
      (canReplay ? '<button type="button" class="lb-btn" data-a="replay">' + esc(tutLabel('replay', '重看教學')) + '</button>' : '') +
      '<button type="button" class="lb-btn pri' + (canReplay ? '' : ' wide') + '" data-x="1">關閉</button></div>', null, { foot: false });
    var rb = qs('[data-a=replay]', m);
    if (rb) rb.addEventListener('click', function (e) { stopEv(e); closeModal(); replayTutorial(); });
    return m;
  }
  // ---- ⏸ 暫停選單
  function nowPlayingLine() {
    var f = FX(), c = f && f.music && f.music.current && f.music.current();
    var on = !!(f && f.music && f.music.playing && f.music.playing());
    if (!c) return '';
    return '<button type="button" class="lb-np' + (on ? ' on' : '') + '" data-a="np" data-cid="' + esc(c.id) + '"><span class="rec" aria-hidden="true"></span><span class="k">' + (on ? '播放中' : '暫停中') + '</span><b>' + esc(c.artist) + '《' + esc(c.album) + '》</b></button>';
  }
  function swHTML(on) { return '<span class="sw' + (on ? ' on' : '') + '">' + (on ? '開' : '關') + '</span>'; }
  function openSettings() {
    var S = save.settings, armed = false;
    var T = TUT(), tutOn = !!(T && T.active && T.active());
    // v9 天賦「這一趟我帶了什麼」（talRunHTML；有才多一段）：多出來的高度由「繼續｜回標題」併成一列換回來（375×548 照樣不用捲）
    var tr = talRunHTML(), b2 = UI.tutReplay ? '<button type="button" class="lb-btn big" data-a="endreplay">結束重看</button>' : (UI.screen !== 'title' ? '<button type="button" class="lb-btn big" data-a="title">回標題（存檔）</button>' : '');
    var b1 = '<button type="button" class="lb-btn pri big" data-a="resume">繼續</button>';
    var html = '<h2>暫停</h2>' + nowPlayingLine() + tr + '<div class="lb-menu">' +
      (tr && b2 ? '<div class="row go2">' + b1 + b2 + '</div>' : b1 + b2) +
      '<div class="row"><button type="button" class="lb-btn big" data-a="shelf">唱片櫃</button><button type="button" class="lb-btn big" data-a="rules">規則</button>' +
      (canCharEdit() && UI.screen !== 'duel' && !tutOn ? '<button type="button" class="lb-btn big" data-a="char">捏角色</button>' : '') + '</div>' +
      // 第 I 波：聲音｜背景音樂｜音樂音量 一列三格、（樂歷 Lv5 起）背景音樂放、說明小字；動畫加速｜揭曉後自動換手 併成一列（375×548 不用捲；審查 L12）
      '<div class="row snd3"><button type="button" class="lb-btn big sp" data-a="snd">聲音 ' + swHTML(soundOn()) + '</button>' + bgmRowsHTML() + '</div>' + bgmMoreHTML() +
      '<div class="row tog2"><button type="button" class="lb-btn big sp" data-a="fast">動畫加速 ' + swHTML(S.fastAnim) + '</button>' +
      '<button type="button" class="lb-btn big sp" data-a="autonext">揭曉後自動換手 ' + swHTML(S.autoNext) + '</button></div>' +   // 11-17：關＝結果停住等你點一下（預設）；開＝照時間自己換手
      (UI.tutReplay && UI.tutReplay.v12 ? '' : tutOn ? '<button type="button" class="lb-btn big" data-a="skiptut">' + esc(tutLabel('skipTut', '跳過教學')) + '</button>' : (canTutorial() && UI.screen !== 'duel' ? '<button type="button" class="lb-btn big" data-a="replay">' + esc(tutLabel('replay', '重看教學')) + '</button>' : '')) +
      '<button type="button" class="lb-btn big ghost" data-a="reset">重置試做版存檔</button></div>';
    var m = modal('lb-pause' + (tr ? ' tal' : ''), html, null, { foot: false });
    var f = FX();
    var syncNp = function () { var b = qs('[data-a=np]', m), h = nowPlayingLine(); if (b) { if (h) b.outerHTML = h; else b.remove(); } };
    var off = f && f.music && f.music.onChange ? f.music.onChange(syncNp) : null;
    if (off) m._off.push(off);
    m.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'resume') closeModal();
      else if (a === 'np') { info(b.getAttribute('data-cid'), { from: 'pause' }); }
      else if (a === 'title') { closeModal(); persist(); go('title'); }
      else if (a === 'endreplay') { closeModal(); endReplay(); }
      else if (a === 'shelf') { closeModal(); persist(); openPage('shelf'); }
      else if (a === 'rules') { closeModal(); openRules(); }
      else if (a === 'char') { closeModal(); openCharEdit(); }
      else if (a === 'snd') {
        var want = !soundOn(); var fx = FX();
        if (fx && fx.setSound) try { fx.setSound(want); } catch (err) { console.error(err); }
        save.settings.sound = want; persist();
        b.innerHTML = '聲音 ' + swHTML(soundOn());
        if (want) bgmResume(600); else npSync();
      } else if (a === 'bgm') {
        S.bgm = !bgmOn(); persist();
        b.innerHTML = esc(BU('bgm')) + ' ' + swHTML(bgmOn());
        bgmToggled();
      } else if (a === 'mvol') {
        var VV = bgmVols(); S.musicVol = VV[(VV.indexOf(bgmVol()) + 1) % VV.length]; persist();
        var fxv = FX(); if (fxv && fxv.music && fxv.music.setVolume) try { fxv.music.setVolume(S.musicVol); } catch (err) { console.error(err); }
        b.innerHTML = esc(BU('vol')) + ' <span class="sw on">' + esc(bgmVolName()) + '</span>';
      } else if (a === 'bsrc') {
        S.bgmSrc = S.bgmSrc === 'both' ? 'bag' : 'both'; persist();
        b.innerHTML = esc(BU('src')) + ' <span class="sw on">' + esc(BU(S.bgmSrc === 'both' ? 'srcBoth' : 'srcBag')) + '</span>';
      } else if (a === 'fast') {
        S.fastAnim = !S.fastAnim; persist();
        b.innerHTML = '動畫加速 ' + swHTML(S.fastAnim);
        var fx2 = FX(); if (fx2 && fx2.setSpeed) fx2.setSpeed(speed());
        if (UI.screen === 'duel' && DUEL() && DUEL().rerender) try { DUEL().rerender(); } catch (err) { console.error(err); }
      } else if (a === 'autonext') {
        S.autoNext = !S.autoNext; persist();             // 對決停住中打開：關掉選單就放行（duel.js hold(false) 看 settings().autoNext）
        b.innerHTML = '揭曉後自動換手 ' + swHTML(S.autoNext);
      } else if (a === 'skiptut') { closeModal(); try { TUT().skip(); } catch (err) { console.error(err); } }
      else if (a === 'replay') { closeModal(); replayTutorial(); }
      else if (a === 'reset') {
        if (!armed) { armed = now(); b.textContent = '再按一次：真的清掉唱片櫃與存檔'; b.classList.add('armed'); return; }
        if (ace10() && e.isTrusted && now() - armed < SPOT_GAP) { armed = now(); return; }   // 連點兩下、按住 Enter：不算第二次（整份存檔清掉就回不來；跟「重新推門」「到這裡就好」同一套，RULINGS 257）
        var keepCloset = save.closet, keepSound = save.settings.sound, keepPlayer = save.player, keepBgm = save.settings.bgm, keepVol = save.settings.musicVol;
        leaveDuel();
        save = defSave(); save.settings.sound = keepSound; save.settings.bgm = keepBgm; save.settings.musicVol = keepVol; save.player = keepPlayer; if (keepCloset) save.closet = keepCloset; ace2Keep(save); persist(); closeModal();   // ace2Keep：全新的存檔先記下「不是改版前的」，不然打過第一晚重新整理就白送第二張王牌
        go('title');
      }
    });
  }

  // v160 唱盤台上面的唱片泡泡（店主 2026-12-27：下面那顆「去唱盤台」不要，改成直接點唱盤台）：輪到開打、沒有別的面板蓋著才浮出來
  function bubNow() { var r = save && save.run; return UI.screen === 'night' && UI.camName !== 'strip' && r && UI.bub20 === r && !UI.going && !UI.evEl && !UI.econBusy ? BUB : null; }
  var BUB = { label: '唱盤台' };
  // ---- 捏角色（charedit.js：DipLabCharEdit；沒載到就不出現入口）
  function canCharEdit() { return !!(W.DipLabCharEdit && W.DipLabCharEdit.open && W.DipLabChars); }
  // 衣櫃（v160）：save.closet＝{ got:{ 對手 id:1 }, arts:[自己畫的 T 恤] }；背包裡的唱片可以印在衣服上
  function closetOf() { var c = save.closet; if (!c || typeof c !== 'object') c = save.closet = {}; if (!c.got || typeof c.got !== 'object') c.got = {}; if (!Array.isArray(c.arts)) c.arts = []; return c; }
  function closetNow() {
    var c = closetOf(), r = save.run, seen = {};
    return { got: c.got, caps: !!(E.v21Cfg && E.v21Cfg(C)), arts: c.arts.slice(0, 6), who: function (id) { return (C.enemies[id] || {}).name || ''; }, onArts: function (a) { closetOf().arts = a.slice(0, 6); persist(); },
      covers: r && !r.over && r.bag ? r.bag.filter(function (id) { return !seen[id] && (seen[id] = 1); }).map(function (id) { var x = card(id) || {}; return { id: id, t: x.album || '', a: x.artist || '', src: coverAbs(x) }; }) : [] };
  }
  function openCharEdit(o) {
    if (!canCharEdit() || UI.charEd) return;
    o = o && o.tab ? o : {};
    ensurePlayer();
    var done = function () { UI.charEd = null; };
    try {
      UI.charEd = W.DipLabCharEdit.open(D.body, { name: save.player.name, spec: save.player.avatar }, {
        tab: o.tab, title: o.title, closet: W.DipLabCloset ? closetNow() : null,
        sfx: ace10() ? sfx : null,                          // v12 P-6：換一個、隨機、完成有聲音
        onSave: function (r) {
          save.player.name = r.name; save.player.avatar = r.spec; persist(); done();
          if (UI.stage && stg('has', 'p')) stg('sprite', 'p', 'player');   // 店裡的你馬上換裝
        },
        onCancel: done
      });
    } catch (e) { console.error(e); done(); }
  }

  // ======================================================================= 路由
  var UI = { screen: null, params: null, modal: null, stage: null, dlg: null, auto: null, trail: [], seedOverride: null, timers: [], going: false,
    top: null, stageHost: null, panel: null, decor: [], camName: 'full', offs: [], screenAt: 0, force: null, timeline: [] };
  var SCREENS = {};
  function app() { return D.getElementById('app'); }
  function later(fn, ms) { var t = setTimeout(fn, ms / speed()); UI.timers.push(t); return t; }
  function unmountDuel() { var Dl = DUEL(); if (Dl && Dl.unmount) { try { Dl.unmount(); } catch (_) {} } }
  // 離開對決（⏸ 回標題、重置、重看結束、打完）：教學一定收掉（B-stale-lesson-hijack），唱盤區清乾淨
  function leaveDuel() {
    var T = TUT();
    try { if (T && T.abort) T.abort(); } catch (e) { console.error(e); }
    unmountDuel();
    UI.tutReplay = null;
    stg('clearClash', 0);
    if (UI.stage && typeof UI.stage.duelOut === 'function') { try { UI.stage.duelOut({ camera: UI.camName === 'strip' ? 'strip' : UI.camName, ms: 0, interact: 'none' }); } catch (e) { console.error(e); } }
    stg('untag');
  }
  function cleanup() {
    if (UI.dlg) { UI.dlg.cancel(); UI.dlg = null; }
    if (UI.dropFloor) { UI.dropFloor = false; stg('floorRecord', null); }   // 掉落旁白留在地上的那張
    if (UI.ghostRelease && UI.screen === 'duel') UI.ghostRelease();   // 對決畫面換走（還沒滑進來就離開）：對白框一起收
    UI.timers.forEach(clearTimeout); UI.timers = [];
    UI.offs.forEach(function (f) { try { f(); } catch (_) {} }); UI.offs = [];
    UI.decor.forEach(function (d) { if (d && d.remove) d.remove(); }); UI.decor = [];
    qsa('.lb-sheet.float, .lb-toast:not(.keep)', app()).forEach(function (s) { s.remove(); });   // .keep：換畫面前剛出的吐司（打贏的錢、升級、中繼點）留到自己的時間到（審查 #0）
    UI.going = false; UI.lastAct = null;
    closeModal();
    var ci = CI(); if (ci && ci.isOpen()) ci.close();
    stg('highlight', []); stg('clearStamps');
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}
    var X = econ(); if (X && typeof X.close === 'function') try { X.close(); } catch (e) { console.error(e); }
  }
  // v12 紅色只給硬蕊（MERGED 39）：這一趟照新牌桌打（run.v9 有 duel.board；沒有一趟在打＝下一趟會拿到的那一份）就在 <html> 掛 v9c，底下的 --red 換成橘（style.css 開頭那一段）。
  //   ?v9=0 的一趟不掛＝一個顏色都沒變。只有顏色，不進規則、不進存檔
  function toneNow() {
    var on = false;
    try {
      var r = save && save.run, v = r && !r.over ? r.v9 : (E && typeof E.v9Of === 'function' ? E.v9Of(C, V9Q != null ? { v9: V9Q } : {}) : null);
      on = !!(v && E.v9On({ v9: v }, 'duel.board'));
    } catch (_) {}
    D.documentElement.classList.toggle('v9c', on);
    D.documentElement.classList.toggle('ev16c', !!(save && save.run && v16r(save.run, 'ev')));   // v16：所有「！」同一種樣子（events.css）
  }
  function go(id, params) {
    if (UI.screen === 'duel' && id !== 'duel') leaveDuel();
    if (UI.tune) closeTuneConsole(true);              // 你家的控制台（全螢幕星圖）開著就收掉
    cleanup();
    closePage(true);
    UI.screen = id; UI.params = params || {}; UI.screenAt = now();
    toneNow();
    UI.trail.push(id); if (UI.trail.length > 120) UI.trail.shift();
    errAt();
    app().setAttribute('data-screen', id);
    D.body.setAttribute('data-screen', id);
    var p = UI.panel; p.className = 'lb-panel'; p.removeAttribute('style'); p.innerHTML = '';
    var f = FX(); if (f && f.rainStop && id !== 'title' && id !== 'scene') try { f.rainStop(); } catch (_) {}
    if (id === 'title' || id === 'night') dailyTick();
    if (id === 'night') warmBag();
    try { SCREENS[id](UI.params); } catch (e) { console.error(e); if (UI.screen === id && !p.childElementCount) stuckPanel(); }   // v159：這一頁畫不出來＝不留白，給一顆重新整理
    if (UI.screen === id) { stay17(); sync17(); }      // v17 留下來的人站好；櫃子、木箱、沙發…
    if (UI.screen === id) crowdSync(id, UI.params);   // 活店（SPEC-H §3.1）：畫面掛好才切導演模式（巢狀 go 已經切過就不再切）
    bgmSync();                                       // 第 I 波背景音樂：進／出輪播畫面（來客、領獎、說情）
    if (id === 'title') mediaKick();
    mediaRetry();
    if (id === 'night' && UI.screen === id) brokeNight();   // 片況（2026-12-24）：播壞了的小卡還沒演過
    flushAfter();                                    // 排給「下一個畫面」的吐司：畫面掛好才出（審查 #0）
    plantOnGo(id);                                   // v9 盆栽養成：換畫面收特寫；回到來客畫面演還沒演的長大（開關關著＝什麼都不做）
    floorSoon();
    UI.camQuick = false;
    // 自動玩到「來客」：今天的攤位也是來客畫面，但攤位逛完（回到平常的來客）才算到（第 C 波：舊的自動玩照樣一路玩過攤位）
    if (UI.auto && UI.auto.until === id && !(id === 'night' && save && save.run && E.nextStep(save.run) === 'stall')) UI.auto = null;
  }
  function stuckPanel() {
    UI.panel.innerHTML = '<div class="lb-boot">' + esc(TU('stuck')) + '<br><br><button type="button" class="lb-btn">' + esc(TU('reload')) + '</button></div>';
    qs('button', UI.panel).addEventListener('click', function () { W.location.reload(); });
  }
  // 面板換內容：舊的往下淡出 150 ms（對白框 → 盤面）
  //   o.hold（序章「接受對決」→ 遇敵）：對白框（老闆最後那句）留著，等盤面滑進來（UI.ghostRelease()，SCREENS.duel 的 push）才淡出；最多留 5 秒（整合版面 b）
  function ghostPanel(o) {
    o = o || {};
    var p = UI.panel; if (!p || !p.firstChild) return;
    if (rm() && !o.hold) return;
    var r = p.getBoundingClientRect(), ar = app().getBoundingClientRect();
    // 不超出 #app 的下緣（RT-14：留著的對白框比 #app 低 18px，#app 量到可以捲）
    var gTop = Math.round(r.top - ar.top), gH = Math.max(0, Math.min(Math.round(r.height), Math.floor(ar.height) - gTop));
    var g = el('div', 'lb-ghost'); g.style.cssText = 'top:' + gTop + 'px;height:' + gH + 'px';
    while (p.firstChild) g.appendChild(p.firstChild);
    app().appendChild(g);
    var gone = false, safety = 0;
    var fade = function () {
      if (gone) return; gone = true; clearTimeout(safety);
      if (UI.ghostRelease === fade) UI.ghostRelease = null;
      var a = (!rm() && g.animate) ? g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }) : null;   // 只淡出、不往下移（往下移會超出 #app，RT-14）
      setTimeout(function () { g.remove(); }, a ? 180 : 0);
    };
    if (!o.hold) return fade();
    if (UI.ghostRelease) UI.ghostRelease();
    UI.ghostRelease = fade;
    safety = setTimeout(fade, 5000);
  }

  // ======================================================================= 場景（scene）：舞台 full＋對白窗＋包包條
  function buildScene(p) {
    p = p || {};
    setTop(posLabel(save.run), { links: p.recap ? rcLinks() : null, skip: function () { if (UI.introSkip && UI.introSkip()) return; if (UI.dlg) UI.dlg.skip(); }, help: !!p.help, pause: !!p.pause });
    var panel = UI.panel; panel.classList.add('scene');
    var dq = el('div', 'lb-dq narr', '<div class="nm"></div><div class="tx" aria-live="polite"></div><div class="nx" aria-hidden="true">▼</div><div class="menu"></div>');
    panel.appendChild(dq);
    var strip = null;
    if (p.strip !== false) { strip = el('div', 'lb-strip'); panel.appendChild(strip); }
    stg('interact', 'scene');
    if (p.p) place('p', p.p, 'player');
    if (p.f === 'hide') hideActor('f'); else if (p.f) { place('f', p.f, p.fSpr || null); stg('sil', 'f', p.f === 'out'); }
    if (p.o) place('o', p.o, 'owner');
    cam('full', 'scene', p.camMs);                       // 人站好了才開鏡頭：看哪一截照人在哪（v172）
    if (p.door) stg('door', p.door);
    var sc = { panel: panel, box: dq, dq: dq, strip: strip, stripState: p.stripState || null };
    if (strip) renderStrip(sc);
    var f = FX(); if (soundOn() && f && f.rainStart) try { f.rainStart(); } catch (_) {}
    return sc;
  }
  function stripFromRun() { var r = save.run; if (!r) return { ace: null, bag: [] }; return { ace: aceIdOf(r), bag: r.bag.slice() }; }
  function isBargain(id) { return !!(C.bargain && C.bargain.pool && C.bargain.pool.indexOf(id) >= 0); }
  // 底下那排（v10；店主 2026-12-22「還有九張專輯 但下面總是只有八格很奇怪」）：有幾張就排幾格，沒有空格、沒有「+N」；名盤算一張，放最右邊（跟對決桌面同一側）。
  //   張數多了＝後一張疊在前一張上面，最新的那張永遠整張看得到（style.css .lb-strip .cells）。
  //   v172（店主 2026-12-28「下面的道具欄UI介面一開始就要出現」）：開局那一段一開始就在，還沒拿到的是空格（STRIP0 格＋名盤），拿到一張填一格。
  //   sc.stripState＝{ace, bag, plan}：plan＝這一段會到幾張（先把落點的位置排好，每一張飛進自己的格子）；null＝照這一趟
  var STRIP0 = 8;                                         // 開局會拿到的張數（老闆送的五張＋特價箱三張；名盤另外一格）
  function renderStrip(sc) {
    if (!sc.strip) return;
    var s = sc.stripState || stripFromRun(), r0 = save.run, early = !r0 || !s.bag.length || !!(E.canBargainPick && E.canBargainPick(r0)), n = Math.max(s.bag.length, s.plan | 0, early ? STRIP0 : 0), have = s.bag.filter(Boolean).length + (s.ace ? 1 : 0);
    sc.strip.innerHTML = '<span class="lab"><b>背包</b><i>' + have + ' 張</i></span>' + stripCells(s, n, early);
  }
  // 那排唱片本身（v173 起店裡底下也是這一排，同一支畫的）
  function stripCells(s, n, early, act) {
    var seeds = (save.run && save.run.seeds) || [];
    var slot = function (id, cls, key) {
      var c = card(id);
      return '<div class="slot' + cls + (c ? ' filled' : '') + '" data-slot="' + key + '"' + (c ? ' data-info="1" data-cid="' + esc(id) + '" role="button" aria-label="' + esc(c.artist + '《' + c.album + '》') + '"' : '') + '>' +
        (c ? '<img alt="" draggable="false" src="' + esc(coverSrc(c)) + '" onerror="DipCoverErr(this)">' : '') + '</div>';
    };
    var h = '<div class="cells"' + (act || '') + '>';
    for (var i = 0; i < n; i++) h += slot(s.bag[i], s.bag[i] && seeds.indexOf(s.bag[i]) >= 0 ? ' seed' : '', i);
    return h + '</div>' + (s.ace || s.planAce || early ? '<span class="acelab" aria-hidden="true">名<br>盤</span>' + slot(s.ace, ' ace', 'ace') : '');
  }
  // 剛拿到的幾張飛進底下那排（v10）：add＝{ace}／{bag:[…]}；froms＝起點（面板裡那幾張封面的位置，或一個位置大家共用）。不擋對白；飛到一半換句、換畫面都沒關係
  function stripTake(sc, add, froms, gap) {
    if (!sc || !sc.strip || !sc.strip.parentNode) return Promise.resolve();
    var c0 = sc.stripState || stripFromRun(), s0 = c0.want || c0, s = sc.stripState = { ace: s0.ace, bag: s0.bag.slice(), planAce: !!(s0.ace || add.ace), want: { ace: add.ace || s0.ace, bag: s0.bag.concat(add.bag || []) } };   // want＝都落位之後的樣子（上一批還在飛就又收到新的：上一批直接當作到了）
    var list = (add.ace ? [{ id: add.ace, key: 'ace' }] : []).concat((add.bag || []).map(function (id, i) { return { id: id, key: s0.bag.length + i }; }));
    s.plan = s0.bag.length + (add.bag || []).length;
    renderStrip(sc);
    var left = list.length; if (!left) return Promise.resolve();
    return new Promise(function (res) {
      list.forEach(function (x, i) {
        var from = Array.isArray(froms) ? froms[i] : froms, to = qs('[data-slot="' + x.key + '"]', sc.strip);
        flyCover(card(x.id), from || anchorOf('o'), to, i * (gap == null ? 110 : gap)).done.then(function () {
          if (sc.stripState === s) { if (x.key === 'ace') s.ace = x.id; else s.bag[x.key] = x.id; renderStrip(sc); }
          if (--left <= 0) { if (sc.stripState === s) { s.plan = 0; s.want = null; } res(); }
        });
      });
    });
  }
  // 這一趟背包裡有、底下那排還沒有的那幾張補飛進去（特價箱剛挑的三張）
  function stripMore(sc, from, gap) {
    var r = save.run; if (!r || !sc || !sc.strip) return Promise.resolve();
    var c0 = sc.stripState || stripFromRun(), s0 = c0.want || c0;
    return stripTake(sc, { ace: s0.ace ? null : aceIdOf(r), bag: r.bag.slice(s0.bag.length) }, from, gap);
  }
  // 面板裡那幾張封面現在在哪（面板收掉之前量；減少動態、量不到＝空的，stripTake 改從老闆身上飛）
  function coverRects(root, sel) { return qsa(sel, root).map(function (x) { var b = x.getBoundingClientRect(); return b.width ? { left: b.left, top: b.top, width: b.width, height: b.height } : null; }); }
  // 一張封面從 from 飛到 to（from／to＝元素或畫面上的矩形）；回 { done: Promise, cancel() }。cancel＝直接到終點（不飛了）
  function rectOfAny(x) { return !x ? null : (typeof x.getBoundingClientRect === 'function' ? x.getBoundingClientRect() : x); }
  function flyCover(c, from, to, delay, snd) {   // snd（選填）：飛起來那一下的聲音；沒給＝flip
    var f = null, t1 = 0, t2 = 0, res0 = null, settled = false;
    var done = new Promise(function (res) { res0 = res; });
    var fin = function () { if (settled) return; settled = true; clearTimeout(t1); clearTimeout(t2); if (f) f.remove(); res0(); };
    var a = rectOfAny(from), b = rectOfAny(to);
    if (!a || !b || !c || rm()) { t1 = setTimeout(fin, (delay || 0) / speed()); return { done: done, cancel: fin }; }
    var S0 = 40;
    f = el('div', 'lb-fly');
    f.style.cssText = 'left:' + (a.left + a.width / 2 - S0 / 2) + 'px;top:' + (a.top + a.height * 0.3) + 'px;width:' + S0 + 'px;height:' + S0 + 'px;background-image:url("' + coverSrc(c).replace(/"/g, '%22') + '");opacity:0';
    D.body.appendChild(f);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height * 0.3 + S0 / 2), sc = b.width / S0;
    var dur = 520 / speed();
    t1 = setTimeout(function () {
      if (settled) return;
      if (snd) snd(); else sfx('flip');
      var an = f.animate ? f.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(' + dx * 0.15 + 'px,' + (dy * 0.15 - 30) + 'px) scale(1.05)', opacity: 1, offset: 0.3 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }) : null;
      if (an) an.onfinish = fin;
      t2 = setTimeout(fin, dur + 200);
    }, (delay || 0) / speed());
    return { done: done, cancel: fin };
  }

  // ======================================================================= 逐句執行器（beat runner；SPEC-v4 §2.5.3；打字機 28 ms、▼、⏩）
  // 一句：套 set → 依序做完 pre → 開始打字、同時依序做 act → 字打完而且 act 做完才亮 ▼（有 ui 的句子以「選擇」樣式亮，點一下才開面板）。
  // 點一下＝只把「正在做的那一步」（目前在跑的葉節點；par 底下每一支各自的那一步）快轉到終點，下一步照常開始、照常速度；字還在打就順便補完。
  // ⏩＝依序把每一句的 set／pre／act 一步一步快轉到終點（不打字），停在下一個有 ui 的句子。UI.auto（e2e／autoplay）＝每一步一開始就收尾、每句停 120 ms。
  // 時間軸（UI.timeline，§5.4）：{t, beat, ev}；ev＝start／pre／typed／act／next／ui／step（每一步結束：how＝done 自己做完、tap 點一下、ff 快轉）
  function voiceOf(who) {
    if (who === '老闆') return C.voices && C.voices.owner;
    if (who === '男子') return C.enemies.man.voice;
    if (who === '藏家' || who === C.enemies.boss.name) return C.enemies.boss.voice;
    return null;
  }
  function tlog(beat, ev, extra) {
    var e = { t: now(), beat: beat || null, ev: ev };
    if (extra) for (var k in extra) e[k] = extra[k];
    UI.timeline.push(e);
    if (UI.timeline.length > 4000) UI.timeline.splice(0, UI.timeline.length - 4000);
  }
  function stepLabel(s) {
    if (!s) return '';
    var to = s.to ? [].concat(s.to).map(function (x) { return Array.isArray(x) ? '[' + x.join(',') + ']' : x; }).join('>') : '';
    return [s.do, s.id || '', s.name || s.mode || s.kind || '', to || (s.at || '')].filter(Boolean).join(' ').trim() + (s.ms ? ' ' + s.ms + 'ms' : '');
  }
  function Dialogue(sc, ctx) {
    var st = { cancelled: false, typing: false, timer: null, finish: null, onTap: null, ff: false, choiceWait: false, inUi: false, beat: null };
    var active = [];                                   // 正在跑的葉節點（點一下只快轉這些）
    var dq = sc.dq, nm = qs('.nm', dq), tx = qs('.tx', dq), nx = qs('.nx', dq), menu = qs('.menu', dq);
    ctx = ctx || {}; ctx.flags = ctx.flags || {};
    var never = function () { return new Promise(function () {}); };
    var T10 = ace10();                                 // 新牌桌那一邊（v12 P-4、P-6）：句子走 runBeat10；?v9=0＝false，下面跟以前一步不差
    function rush() { st.rush = true; active.slice().forEach(function (L) { L.finish('tap'); }); }   // 還沒走完、還沒演完的全部直接到終點（之後每一步也是，到這一句結束）
    function tap() {
      if (st.cancelled) return;
      if (T10 && !st.typing && (st.onTap || st.walkOnly)) { rush(); if (st.onTap) st.onTap(); return; }   // 字已經出完（▼ 亮著）、或只有走位沒有字：這一下把人直接放到位，再往下
      var hit = false;
      if (active.length) { active.slice().forEach(function (L) { L.finish('tap'); }); hit = true; }
      if (st.typing && st.finish) { st.finish(); hit = true; }
      if (hit) return;
      if (st.onTap) st.onTap();
    }
    dq.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.menu button')) return; tap(); });
    // v143 試玩：點店裡、點黑框都會往下，只有底下背包那一列點了沒反應＝也算往下（那一列的封面照舊打開唱片資訊）
    var panelTap = function (e) {
      if (UI.dlg !== api || UI.screen !== 'scene' || st.cancelled || st.inUi || UI.modal || UI.page || UI.auto || (CI() && CI().isOpen())) return;
      if (e.target.closest && e.target.closest('.lb-dq,.lb-sheet,button,a,[data-info],[data-a]')) return;
      if (st.onTap || st.typing || active.length || st.walkOnly) tap();
    };
    if (T10 && sc.panel) sc.panel.addEventListener('click', panelTap);
    var keyH = function (e) {
      if (UI.dlg !== api || UI.modal || (CI() && CI().isOpen()) || (e.key !== ' ' && e.key !== 'Enter')) return;
      if (qs('.lb-sheet', UI.panel) || (e.target && e.target.closest && e.target.closest('button'))) return;
      e.preventDefault(); tap();
    };
    D.addEventListener('keydown', keyH);
    function setWho(who) {
      nm.textContent = who === 'player' ? '你' : (who || '');      // NP-16：你說話的名牌一律寫「你」
      dq.classList.remove('mt');
      dq.classList.toggle('narr', !who);
      dq.classList.toggle('foe', who === '男子');
      dq.classList.toggle('boss', who === '藏家' || who === (C.enemies.boss || {}).name);
    }
    function typeText(text, voice) {
      return new Promise(function (res) {
        var n = 0; st.typing = true; tx.textContent = '';
        // v143（新牌桌）：還沒打出來的字先用看不見的方式佔好位置（data-rest＝style.css 的 ::after）→ 換行從第一個字就定了，字不會打到一半跳行，最後一行也不會只剩一個字（text-wrap: pretty）
        var rest = T10 ? function (s) { if (s) tx.setAttribute('data-rest', s); else tx.removeAttribute('data-rest'); } : function () {};
        var done = function () { if (st.timer) clearInterval(st.timer); st.timer = null; st.typing = false; st.finish = null; tx.textContent = text; rest(''); res(); };
        st.finish = done;
        if (st.ff || !text || UI.auto) return done();
        var f = FX(); rest(text);
        st.timer = setInterval(function () {
          if (st.cancelled) { clearInterval(st.timer); return; }
          n++; tx.textContent = text.slice(0, n); rest(text.slice(n));
          if (voice && f && n % 2 === 0) try { f.blip(voice.freq, voice.wave, voice.jitter); } catch (_) {}
          if (n >= text.length) done();
        }, 28 / speed());
      });
    }
    function waitTap(ms) {
      return new Promise(function (res) {
        var t = null;
        var fin = function () { if (t) clearTimeout(t); st.onTap = null; res(); };
        st.onTap = fin;
        if (ms != null) t = setTimeout(fin, ms / speed());
      });
    }
    function showNext(on, choice) { nx.classList.toggle('on', !!on); nx.classList.toggle('choice', !!choice); }
    // ---- '@' 值：執行器代入（劇本不寫死人名）
    function resolve(v) {
      if (typeof v !== 'string' || v.charAt(0) !== '@') return v;
      var r = save.run;
      if (v === '@man') return enemySpr(C.enemies[C.prologueEnemy || 'man']);
      if (v === '@guest') { var g = r && r.order[r.idx]; return g ? enemySpr(C.enemies[g]) : 'e1'; }
      if (v === '@gift') return r ? (C.gifts[r.ace] || [])[0] || null : null;
      if (v === '@drop') return ctx.stakeId || null;
      return v;
    }
    function resolveWhat(w) {
      if (!w || typeof w !== 'object') return w || null;
      var o = {}; for (var k in w) o[k] = resolve(w[k]);
      return o.sleeve === null ? null : o;
    }
    function sprOf(id, spr) { spr = resolve(spr); return spr === 'player' ? playerAv() : spr; }
    // ---- set：開口前立即套用
    function applySet(s) {
      if (!s) return;
      var k;
      if (s.sprite) for (k in s.sprite) stg('sprite', k, sprOf(k, s.sprite[k]));
      if (s.put) for (k in s.put) place(k, s.put[k], k === 'p' ? 'player' : k === 'o' ? 'owner' : null);
      if (s.hide) for (k in s.hide) stg('hide', k, !!s.hide[k]);
      if (s.sil) for (k in s.sil) stg('sil', k, !!s.sil[k]);
      if (s.pose) for (k in s.pose) stg('pose', k, s.pose[k] || null);
      if (s.emote) { var anyEm = false; for (k in s.emote) { stg('emote', k, s.emote[k] || null); if (s.emote[k]) anyEm = true; } if (anyEm) keepHeads(200, 22); }
      if ('notes' in s) stg('play', !!s.notes);
      if (s.door) { var dq0 = ctx.quietDoor && s.door === 'swing'; if (dq0) ctx.quietDoor = false; stg('door', s.door === 'shut' ? 'close' : s.door, dq0 ? { quiet: true } : undefined); }
      if (s.stamp && !st.ff) {
        var parts = String(s.stamp).split('：');
        // 長的一句在逗號換行（R-09：「三十年的耳朵，不／會騙人。」斷在字中間）
        var main = parts[0].length > 8 ? parts[0].replace('，', '，\n') : parts[0];
        stg('stamp', main, parts[1] || '', st.beatWho === ((C.enemies.boss || {}).name || '傳說藏家') ? 'ink' : 'gold', 2400);
        sfx('readHit');
      }
    }
    function music(kind) {
      var f = FX(); if (!f || !f.music) return;
      if (kind === 'tonight' && ctx.tonightId) {
        if (!f.soundOn()) { ctx.quiet = true; return; }
        var settled = false;
        f.music.play(card(ctx.tonightId), { fadeMs: 1500 }).then(function (ok) { settled = true; if (!ok) ctx.quiet = true; else ctx.heard = true; }, function () { settled = true; ctx.quiet = true; });
        setTimeout(function () { if (!settled) ctx.quiet = true; }, 2500);
      } else if (kind === 'stake' && ctx.stakeId && f.soundOn()) { try { f.music.play(card(ctx.stakeId), { fadeMs: 1500 }); } catch (_) {} }
      else if (kind === 'stop' || (kind && typeof kind === 'object' && kind.stop != null)) {
        try { f.music.stop({ fadeMs: typeof kind === 'object' ? kind.stop : 1500 }); } catch (_) {}
      }
    }
    // ---- 步驟（葉節點有 finish；par／seq 由子步驟組成）
    function runSteps(list) {
      list = list || [];
      return list.reduce(function (p, s) { return p.then(function () { return st.cancelled ? never() : runStep(s); }); }, Promise.resolve());
    }
    function runStep(s) {
      if (!s || st.cancelled) return st.cancelled ? never() : Promise.resolve();
      if (s.do === 'par') return Promise.all((s.steps || []).map(runStep));
      if (s.do === 'seq') return runSteps(s.steps);
      return leaf(s);
    }
    function leaf(s) {
      var L = { step: s, done: false, onFinish: null }, res0 = null;
      var pr = new Promise(function (res) { res0 = res; });
      L.end = function (how) {
        if (L.done) return; L.done = true;
        var i = active.indexOf(L); if (i >= 0) active.splice(i, 1);
        tlog(st.beat, 'step', { step: stepLabel(s), how: how || 'done' });
        res0();
      };
      L.finish = function (how) { if (L.done) return; if (L.onFinish) try { L.onFinish(); } catch (e) { console.error(e); } L.end(how || 'tap'); };
      startLeaf(s, L);
      if (!L.done) {
        active.push(L);
        if (st.ff || st.rush || UI.auto) L.finish(st.ff ? 'ff' : st.rush ? 'tap' : 'auto');
      }
      return pr;
    }
    function startLeaf(s, L) {
      var sp = speed(), id = s.id, t = 0;
      switch (s.do) {
        case 'walk': {
          var to = [].concat(s.to || []).map(resolve);
          var w = stgP('walk', id, to, s.speed || (C.blocking && C.blocking.speed) || 54);
          L.onFinish = function () { stg('finish', id); };
          w.then(function () { L.end('done'); });
          return;
        }
        case 'pose':
          stg('pose', id, s.name || null);
          if (!s.ms) return L.end('done');
          t = setTimeout(function () { stg('pose', id, null); L.end('done'); }, s.ms / sp);
          L.onFinish = function () { clearTimeout(t); stg('pose', id, null); };
          return;
        case 'emote': stg('emote', id, s.kind || null, s.ms); return L.end('done');
        case 'wait':
          t = setTimeout(function () { L.end('done'); }, (s.ms || 0) / sp);
          L.onFinish = function () { clearTimeout(t); };
          return;
        case 'door': stg('door', s.mode === 'shut' ? 'close' : s.mode); return L.end('done');
        case 'face': stg('faceTo', id, resolve(s.to)); return L.end('done');
        case 'hold': stg('hold', id, resolveWhat(s.what)); return L.end('done');
        case 'hide': stg('hide', id, s.on !== false); return L.end('done');
        case 'sfx': sfx(s.name); return L.end('done');
        case 'floor': {
          var dc = card(resolve(s.card || '@drop'));
          if (dc) stg('floorRecord', s.at, { attr: E.topAttr ? E.topAttr(dc) : 'c', card: dc.id });
          return L.end('done');
        }
        case 'give': return giveStep(s, L);
        default: console.warn('[ui] unknown step', s); return L.end('done');
      }
    }
    // O14（店主句「你把…張唱片放到櫃檯上。老闆一張一張看過，替你收進紙袋。」）：底下那排整排飛上櫃檯，再一張一張收回來，張數跟著往上數；王牌最後一張、放最右邊。最後一張落位才算完成
    function giveStep(s, L) {
      var r = save.run;
      if (!r || !sc.strip) { sc.stripState = null; renderStrip(sc); return L.end('done'); }
      var ids = r.bag.slice(), aid = aceIdOf(r), all = ids.concat([aid]), flies = [], over = false;
      var from = stg('hotRect', s.from || 'counter') || anchorOf('o'), gap = s.gap == null ? 250 : s.gap, left = all.length;
      var slotOf = function (i) { return qs(i === ids.length ? '[data-slot=ace]' : '[data-slot="' + i + '"]', sc.strip); };
      var end = function () { if (over) return; over = true; sc.stripState = null; renderStrip(sc); };
      sc.stripState = null; renderStrip(sc);                         // 已經拿到的都在（挑到一半重新整理回來的也是）
      var up = all.map(function (id, i) { var x = slotOf(i), b = x && x.getBoundingClientRect(); return { id: id, b: b && b.width ? { left: b.left, top: b.top, width: b.width, height: b.height } : null }; });
      var got = { ace: null, bag: [], plan: ids.length, planAce: true };
      sc.stripState = got; renderStrip(sc);
      var mute = function () {};                                     // s.pop（v12 P-4）：放上去只響三聲、收回來一張比一張高、最後一張是收進紙袋那一聲（原本 21 聲一模一樣）
      up.forEach(function (x, i) { flies.push(flyCover(card(x.id), x.b, from, i * (s.up == null ? 35 : s.up), s.pop && i % 3 ? mute : null)); });
      Promise.all(flies.map(function (fl) { return fl.done; })).then(function () {
        if (L.done || over) return;
        all.forEach(function (id, i) {
          var fl = flyCover(card(id), from, slotOf(i), i * gap, s.pop ? mute : null); flies.push(fl);
          fl.done.then(function () {
            if (L.done || over) return;
            if (s.pop) { if (i === all.length - 1) sfx('pocket'); else sfx('pop', { k: i, q: 0.55 }); }
            if (i === ids.length) got.ace = id; else got.bag[i] = id;
            renderStrip(sc);
            if (--left <= 0) { end(); L.end('done'); }
          });
        });
      });
      L.onFinish = function () { flies.forEach(function (fl) { fl.cancel(); }); if (s.pop && !over && !UI.auto && !st.ff) sfx('pocket'); end(); };
    }
    // 選項要的空間：只把舞台往上收到放得下（ART-12：不換 reward 鏡頭、不留一大塊黑）；收完人頭不能被裁掉（375×548 的 O21：後走道三個人）
    function roomFor() {
      if (!UI.stage || UI.dlg !== api) return;
      var need = Math.ceil(naturalH(dq) + 30), left = (UI.camTill || 0) - now();
      if (UI.panel.clientHeight >= need) {
        // v143：鏡頭還在往下移（打輸回到店裡那 0.6 秒內就點掉老闆那句）＝面板現在看起來夠高、等一下會變矮，第三顆「到這裡就好」被切到畫面外 → 停下來再量一次
        if (left > 0 && dq.classList.contains('hasmenu')) setTimeout(function () { if (dq.classList.contains('hasmenu')) roomFor(); }, left + 60);
        return;
      }
      cam('full', 'scene', 260, need).then(function () { keepHeads(200); });
    }
    // v143 審查：輸了的選單在矮螢幕（375×548）放不下——店面收到最矮了，第三顆「到這裡就好」還是被切到畫面外，按一下之後那句「再按一次…」看不到。
    //   上面那兩段小字自己收短，收到三顆都在畫面裡為止：sq1 行距、間距收緊 → sq2 字接著排（不在標點換行）→ sq3「聽膩」換成短的（只寫幾張）→ sq4「為什麼輸」最多兩行
    var SQ = ['sq1', 'sq2', 'sq3', 'sq4'];
    function squeezeMenu(o) {
      if (!T10 || !UI.stage || typeof UI.stage.camCssH !== 'function') return;
      var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, sn = o.noteShort && qs('.lb-dqnote.worn', menu);
      SQ.forEach(function (k) { dq.classList.remove(k); });
      SQ.some(function (k) {
        var need = naturalH(dq) + 20, h = 0; try { h = UI.stage.camCssH('full', { panelMin: need + 10, screen: 'scene' }) || 0; } catch (e) { console.error(e); }
        if (!h || need <= vh - 32 - h) return true;
        dq.classList.add(k); if (k === 'sq3' && sn) sn.textContent = o.noteShort;
        return false;
      });
    }
    function textOf(b) {
      var t = b.text;
      if (t && typeof t === 'object') t = t[ctx.tonightTier] || t.hall || '';
      return ctx.vars ? fill(t, ctx.vars) : String(t || '');      // {x}：再挑戰一趟的 {ace}（這一趟王牌的專輯名；店主 11-13）
    }
    // 新牌桌那一邊的一句（v12 P-4、P-6）：名字馬上出；人還在走（pre）最多等 PRE_MAX 就開口；字出完就亮 ▼，不等人走完。
    //   ▼ 亮著點一下＝還沒走完的直接到位、翻下一句（有 ui 的＝開面板）；字還在出點一下＝字補完、正在做的那一步到位（照舊）。
    //   劇本的 v10（選填；只有這裡讀）：pre／act＝換一組走位（走快一點、重疊，做的事一樣）、music＝多一個音樂動作、sfx＝開口那一刻的聲音
    function ffOff(on) { var k = qs('.ti.skip', UI.top); if (k) k.classList.toggle('off', !!on); }   // 正在挑的時候 ⏩ 沒有作用＝變淡
    var PRE_MAX = 500;
    function runBeat10(b, onUi) {
      var v = b.v10 || {}, pre = v.pre || b.pre || [], act = v.act || b.act || [], text = textOf(b); if (v.br) text = text.replace(v.br, v.br + '\n');   // br＝在這個標點後面換行（字不動；「…品味對決如｜何？」那種尾巴剩兩個字的）
      st.beat = b.id || null; st.beatWho = b.who; st.rush = false;
      tlog(st.beat, 'start');
      stg('clearStamps');
      tx.textContent = ''; tx.removeAttribute('data-rest'); showNext(false); setWho(b.who);
      applySet(b.set);
      if (b.music) music(b.music);
      if (v.music) music(v.music);
      if (v.sfx) sfx(v.sfx);
      var went = runSteps(pre).then(function () { if (st.cancelled) return never(); tlog(st.beat, 'pre'); });
      var steps = went.then(function () { return runSteps(act); }).then(function () { if (st.cancelled) return never(); tlog(st.beat, 'act'); });
      var lead = pre.length ? Promise.race([went, new Promise(function (r) { setTimeout(r, PRE_MAX / speed()); })]) : Promise.resolve();
      return lead.then(function () {
        if (st.cancelled) return never();
        return typeText(text, voiceOf(b.who));
      }).then(function () {
        if (st.cancelled) return never();
        tlog(st.beat, 'typed');
        return st.ff || !text ? steps : null;                        // ⏩ 中、沒有字的走位拍：照舊等走完
      }).then(function () {
        if (st.cancelled) return never();
        if (b.ui) {
          st.ff = false;
          showNext(true, true); tlog(st.beat, 'next', { choice: true });
          st.choiceWait = true;
          autoAct(function () { tap(); }, 120);
          return waitTap().then(function () { showNext(false); return steps; }).then(function () {
            st.choiceWait = false;
            tlog(st.beat, 'ui', { ui: b.ui });
            st.inUi = true; ffOff(true);
            return Promise.resolve(onUi ? onUi(b.ui, b) : null).then(function (v2) { st.inUi = false; ffOff(false); return v2; });
          });
        }
        showNext(true, false); tlog(st.beat, 'next');
        var ms = st.ff ? 0 : UI.auto ? 120 : (FAST || !text) ? (b.ms > 0 ? b.ms : Math.min(6500, 1400 + 140 * text.length)) : null;   // 跟 runBeat 同一條：真玩家等點，?fast=1／自動遊玩照閱讀時間自己走
        return waitTap(ms).then(function () { showNext(false); return steps; });
      });
    }
    function runBeat(b, onUi) {
      if (T10) return runBeat10(b, onUi);
      st.beat = b.id || null; st.beatWho = b.who;
      tlog(st.beat, 'start');
      stg('clearStamps');
      setWho(''); tx.textContent = ''; tx.removeAttribute('data-rest'); showNext(false);
      applySet(b.set);
      if (b.music) music(b.music);
      return runSteps(b.pre).then(function () {
        if (st.cancelled) return never();
        tlog(st.beat, 'pre');
        setWho(b.who);
        var text = textOf(b);
        var typed = typeText(text, voiceOf(b.who)).then(function () { tlog(st.beat, 'typed'); });
        var acted = runSteps(b.act).then(function () { tlog(st.beat, 'act'); });
        return Promise.all([typed, acted]).then(function () { return text; });
      }).then(function (text) {
        if (st.cancelled) return never();
        if (b.ui) {
          st.ff = false;
          showNext(true, true); tlog(st.beat, 'next', { choice: true });
          st.choiceWait = true;
          autoAct(function () { tap(); }, 120);
          return waitTap().then(function () {
            st.choiceWait = false; showNext(false);
            tlog(st.beat, 'ui', { ui: b.ui });
            st.inUi = true;
            return Promise.resolve(onUi ? onUi(b.ui, b) : null).then(function (v) { st.inUi = false; return v; });
          });
        }
        showNext(true, false); tlog(st.beat, 'next');
        // 12-10 店主試玩回饋六「不要自動跳對話 還沒看清楚對話就跳走了」：有字的句子等點（▼），不點不往下；⏩ 快轉中不停。
        //   照舊自己走的：自動遊玩、?fast=1（selfGo；NP-11 的閱讀時間，b.ms＝劇本指定）、沒有字的走位拍（沒有東西要讀）
        var ms = st.ff ? 0 : UI.auto ? 120 : (FAST || !text) ? (b.ms > 0 ? b.ms : Math.min(6500, 1400 + 140 * text.length)) : null;
        return waitTap(ms).then(function () { showNext(false); });
      });
    }
    var api = {
      ctx: ctx,
      get beat() { return st.beat; },
      // v12：對白等你點的時候，點上面店裡也算往下（以前只有黑框點得動；點箱子還會冒「打完再翻。」，那時候根本還沒開打）。
      //   牆上那幾張照舊打開唱片資訊；櫃檯上「正在播的那張」不開（序章要猜現在播的是哪張，點開就看到答案了）；正在挑選項、開著面板的那一步不算。回 true＝這一下用掉了（stage.onTapFirst）
      stageTap: function (h) {
        if (!T10 || UI.dlg !== api || UI.screen !== 'scene' || st.cancelled || st.inUi || UI.modal || UI.page || UI.auto || (CI() && CI().isOpen())) return false;   // inUi＝選項、面板已經開著
        if (h && h.id !== 'now' && /^wall-(?:record|painted):/.test(h.action || '')) return false;
        if (!st.onTap && !st.typing && !active.length && !st.walkOnly) return false;
        tap(); return true;
      },
      cancel: function () { st.cancelled = true; if (st.timer) clearInterval(st.timer); active.slice().forEach(function (L) { L.onFinish = null; }); active = []; D.removeEventListener('keydown', keyH); if (T10 && sc.panel) sc.panel.removeEventListener('click', panelTap); },
      tap: tap,
      // ⏩：正在做的步驟收尾，之後每一步一開始就收尾、不打字、不等 ▼，停在下一個有 ui 的句子（字顯示完整）
      skip: function () {
        if (st.cancelled) return;
        if (T10 && st.walkOnly) return rush();                       // 選完「接受對決」走去唱盤那一段：⏩ 也直接到位（v12 P-6）
        if (T10 && st.choiceWait && !st.inUi && st.onTap) { tap(); return; }   // 停在有選項的那一句：再按一次 ⏩＝往下、打開選項（v143 試玩：原本亮著卻沒反應，要改點對白）
        if (st.inUi || st.choiceWait) return;
        st.ff = true;
        active.slice().forEach(function (L) { L.finish('ff'); });
        if (st.typing && st.finish) st.finish();
        if (st.onTap) st.onTap();
      },
      clear: function () { setWho(''); tx.textContent = ''; tx.removeAttribute('data-rest'); showNext(false); if (T10) dq.classList.add('mt'); },   // v12：清空＝整個框先不畫（第二趟唱片飛進背包那一秒，底下以前留一個空的黑框）
      hold: function () { showNext(false); },
      // 不在句子裡的走位（O21 選完走到唱盤）：一樣可以點一下快轉正在走的人、⏩ 一路快轉
      steps: function (list, label) {
        st.beat = label || null; tlog(st.beat, 'start');
        if (T10) { ffOff(false); st.rush = false; st.walkOnly = true; if (tx.textContent) showNext(true, false); }   // 框裡還留著上一句：▼ 亮著，點一下人直接到位；選完了＝⏩ 又有作用，不要還淡著（'duel' 那個面板的承諾不會回來，v143 審查：老闆講相剋那六句整段是淡的）
        return runSteps(list).then(function () { tlog(st.beat, 'act'); st.ff = false; if (T10) { st.rush = st.walkOnly = false; showNext(false); } });
      },
      menu: function (items, o) {
        o = o || {};
        return new Promise(function (res) {
          menu.innerHTML = '';
          guardClicks(menu); talkGuard(menu);
          if (o.why) menu.appendChild(el('p', 'lb-dqnote why', (String(o.why).match(/[^，。]*[，。]?/g) || []).filter(Boolean).map(function (x) { return '<span class="ph12">' + esc(x) + '</span>'; }).join('')));   // v143：為什麼輸（只在標點後面換行）
          if (o.note) menu.appendChild(el('p', 'lb-dqnote worn', T10 ? (String(o.note).match(/[^，。]*[，。]?/g) || []).filter(Boolean).map(function (x) { return '<span class="ph12">' + esc(x) + '</span>'; }).join('') : esc(o.note)));   // v143 D-11：選項上面一行小字（這場聽膩的唱片）
          items.forEach(function (it, i) {
            var sub = o.subs && o.subs[i];      // 按鈕下方一行小字（O21 跳過教學；店主 11-12）
            var b = el('button', 'lb-dqopt key' + (sub ? ' has-sub' : ''), '<span class="cur" aria-hidden="true">▸</span>' +
              (sub ? '<span class="mt">' + esc(String(it).replace(/^▶\s*/, '')) + '<small class="sub' + (o.subCls ? ' ' + o.subCls : '') + '">' + esc(sub) + '</small></span>' : esc(String(it).replace(/^▶\s*/, ''))));
            b.type = 'button'; b.setAttribute('data-i', i);
            // o.ask（v143 試玩）：{第幾顆: 字}＝這一顆要按兩次才算（按下去就回不來的那種）：第一下底下那行小字換成這句，0.7 秒後再按一次才算。自動遊玩、測試的 el.click() 不問
            var ask = o.ask && o.ask[i]; if (ask) b.setAttribute('data-ask', '1');
            b.addEventListener('click', function (e) {
              stopEv(e); if (menu._done) return;
              if (ask && e.isTrusted && (!b._ask || now() - b._ask < SPOT_GAP)) {   // 鍵盤也一樣（按住 Enter 會自己一直送，v143 審查）
                if (!b._ask) { b.classList.add('ask'); var sm = qs('.sub', b); if (sm) sm.textContent = ask; sfx('tick'); requestAnimationFrame(roomFor); }
                b._ask = now(); return;                       // 太快的那一下不算，而且重新等 0.7 秒：半秒一下一路點的人不會替自己把這一趟結束掉
              }
              menu._done = true; if (T10) ffOff(false);
              sfx('tick'); menu.innerHTML = ''; dq.classList.remove('hasmenu', 'sq1', 'sq2', 'sq3', 'sq4'); UI.panel.classList.remove('menu-open');
              if (UI.camName === 'full' && UI.screen === 'scene') cam('full', 'scene', 260);
              res(i);
            });
            menu.appendChild(b);
          });
          menu._done = false; if (T10) ffOff(true);   // 選項開著＝⏩ 沒有作用：變淡（輸了的那三個選項原本還亮著、按了沒反應；裁定 172、審查 ui-2 B）
          dq.classList.add('hasmenu');
          UI.panel.classList.add('menu-open');
          if (o.why || o.note) squeezeMenu(o);
          requestAnimationFrame(roomFor);
          focusFirst(menu, '.lb-dqopt');
          autoAct(function () { var b = qs('button[data-i="' + (o.autoIndex || 0) + '"]', menu) || qs('button', menu); if (b) b.click(); });
        });
      },
      // v15：這句話跟底下的選項同一個畫面（輸了的選單）。字照樣一個一個出，點對白框＝補完；選項的保護（guardClicks、talkGuard）照 menu 原本的
      ask: function (b, items, o) {
        st.beat = b.id || null; st.beatWho = b.who; st.rush = false;
        stg('clearStamps'); showNext(false); setWho(b.who); applySet(b.set);
        typeText(textOf(b), voiceOf(b.who));
        return api.menu(items, o);
      },
      say: function (who, text, o) { return api.run([{ who: who, text: text, tag: '新' }], o); },
      // ui 回呼裡、開面板之前，用同一個對白框再念幾句（序章收尾：E4「他走了」→ 掉落旁白 G1 → 撿起面板；店主 11-13 §0）：念的時候 ⏩ 照常可用
      aside: function (beats) {
        var was = st.inUi; st.inUi = false; if (T10) ffOff(false);
        return api.run(beats || []).then(function (v) { st.inUi = was; if (T10) ffOff(was); return v; });
      },
      run: function (beats, onUi) {
        var i = 0;
        var next = function () {
          if (st.cancelled) return never();
          if (i >= beats.length) { st.ff = false; return Promise.resolve(); }
          var b = beats[i++];
          if (b.if && !ctx.flags[b.if]) return next();
          if (ctx.skipBeat && ctx.skipBeat(b)) return next();
          if (typeof ctx.onBeat === 'function') { try { ctx.onBeat(b); } catch (e) { console.error(e); } }   // 這一句要開口了（序章猜中那一句 O8r 的吐司；ctx.onBeat 沒給＝不叫）
          return runBeat(b, onUi).then(next);
        };
        return next();
      }
    };
    UI.dlg = api;
    return api;
  }
  // 自動遊玩（__lab.autoplay）：每個決策點登記成 UI.lastAct（只有最新的一個有效）
  function autoAct(fn, ms) {
    var wrapped = function () { if (UI.lastAct !== wrapped) return; fn(); };
    UI.lastAct = wrapped;
    if (UI.auto) setTimeout(function () { if (UI.auto) wrapped(); }, (ms || 160) / speed());
  }

  // ======================================================================= 面板（sheet）
  // 防連點：剛換上的面板 GUARD_MS 內真人的點擊不算（自動遊玩的 el.click() 不受影響）
  var GUARD_MS = FAST ? 160 : 380;
  // 連點（V5-play-5）：在對白框上連點跳字，下一個選項（猜歌、挑王牌、老闆的四張、接受對決）就在手指底下冒出來，380 ms 一過連點的下一下就替玩家選了。
  //   連點中的一下（跟上一下按下隔不到 SERIES_MS）、而且這一串在面板出現之前就開始了＝不算；停一下再點照常（教學 RV11-4 同一個想法）
  var SERIES_MS = FAST ? 140 : 350, downLast = -1e9, downSeries = -1e9;
  // 同一個地方連點（v12 主線補；MERGED 9）：一秒點一下翻對白的人，保護時間早就過了，下一下還是落在同一個地方，剛好就是新面板的鈕。
  //   剛講完話冒出來的選項（talkGuard 那幾個）、戰利品那排「收這張」亮起來（loot.js flip）之後 SPOT_MS 內，第一下如果跟它出現前最後那一下差不到 SPOT_PX＝不算、面板晃一下；
  //   第一下一定不算；一直連點不停（每一下隔不到 SPOT_GAP、從鈕出現之前就開始）的，停下來之前都不算；停一下再點照常。不掛在每一個面板：櫃檯、天賦那種「點一下、整頁重畫、同一顆再點一下」的，每一下都會被吃掉
  //   一直點不停的也只擋三下（v143 試玩：鈕亮著、連點六下都沒反應，像壞掉；三下＝鈕亮起來一秒半，看得到了）
  var SPOT_MS = 2500, SPOT_PX = 24, SPOT_GAP = 700, SPOT_N = 3, downAt = null, downRun = -1e9;
  // 同一個地方一直點過來的（v15 三位驗收）：一秒、兩秒一下照著讀的人，上面那道只擋得到第一下 → 付錢洗片、「不收」、「開打」這種按了回不來的，改認「一串」：
  //   跟上一下差不到 SPOT_PX、隔不到 STICK_MS＝同一串；這一串在鈕亮出來之前就開始了＝整串都不算。第一下晃一下，第二下起鈕上面寫「停一下再按」——寫了之後停 STICK_OK 就算數（照著做的人馬上按得到，不會像壞掉）
  var STICK_MS = 2600, STICK_OK = 1600, stickAt = -1e9, stickN = 0;
  function stuck(since) { return !FAST && ace10() && stickAt < since; }
  function stickNo(b) {                                            // 擋下來的那一下：晃一下；第二下起寫字
    stickN++; if (b && b.animate && !rm()) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200 });
    var t = (((C.v15 || {}).ui) || {}).stick; if (stickN < 2 || !b || !t) return;
    var old = qs('.lb-stick', app()), q = b.getBoundingClientRect(), a = app().getBoundingClientRect(), k = a.width / (app().offsetWidth || 1) || 1; if (old) old.remove();
    var n = el('div', 'lb-stick', esc(t)); n.setAttribute('role', 'status'); app().appendChild(n);
    var w = n.offsetWidth; n.style.left = Math.round(Math.max(6, Math.min(app().offsetWidth - w - 6, (q.left + q.width / 2 - a.left) / k - w / 2))) + 'px'; n.style.top = Math.round((q.top - a.top) / k - n.offsetHeight - 5) + 'px';
    setTimeout(function () { n.remove(); }, STICK_OK);
  }
  D.addEventListener('pointerdown', function (e) { var t = now(), d0 = downAt; if (e.isTrusted && !(d0 && t - d0.t < (stickN > 1 ? STICK_OK : STICK_MS) && Math.abs(e.clientX - d0.x) <= SPOT_PX && Math.abs(e.clientY - d0.y) <= SPOT_PX)) { stickAt = t; if (stickN > 1) { var sn = qs('.lb-stick', app()); if (sn) sn.remove(); } stickN = 0; } if (t - downLast >= SERIES_MS) downSeries = t; if (t - downLast >= SPOT_GAP) downRun = t; downLast = t; if (e.isTrusted) { downAt = { x: e.clientX, y: e.clientY, t: t }; popDown(e, d0); } }, true);
  // 小卡開著時點店裡（v12 主線補）：頭像、背包、委託那種小卡開著，點一下店裡是想關掉它，不是要走過去（點到對戰台＝馬上開打）。
  //   按下去那一刻看有沒有開著：有＝浮著的那種一起收掉，這一下不再當成點店裡的東西（onStageAction 開頭）。切磋邀請、要回答的那幾張照舊
  var POP_PASS = /^(?:crate|bin|ev|x17):|^(?:counter|owner|talk:owner|ev-wash)$/;
  function popDown(e, d0) {                                                                // d0＝上一下按在哪裡
    UI.popTapAt = 0; UI.popPass = null; if (lidStill(e)) return;                           // 剛用手指關掉蓋在上面那一頁的同一串連點：底下的小卡不跟著收（lidOff 等一下會把這一下擋掉）
    var r = save && save.run, inStage = !!UI.stageHost && UI.stageHost.contains(e.target); if (UI.screen !== 'night' || !r) return;
    var pl = plantDown(e, inStage); if (!inStage) return;                                  // 盆栽那張照 C.v9.plant 開關（牌桌是舊的那種也一樣）；其他小卡只有新牌桌
    var L = !r.v9 ? [] : qsa('.lb-sheet.float', app()).filter(function (s) { return !/(^| )(enc|plsplit|luswap|cxcard)( |$)/.test(s.className) && qs('[data-a=close]', s); });
    if (!L.length && !(r.v9 && qs('.v8pop,.cp-pop', app()))) { if (pl) { UI.popTapAt = Date.now(); UI.popPass = pl.pass; } return; }
    var own = L.some(function (s) { return / owner( |$)/.test(s.className); });              // 開著的就是老闆那張：再點他一下＝收掉，不要又開回來
    //   同一個地方連點兩下（老闆、收音機、試聽機、店門口）：第二下跟第一下是同一串，剛打開的小卡留著；改點別的地方（箱子、櫃檯…）照常
    if (d0 && Math.abs(e.clientX - d0.x) <= SPOT_PX && Math.abs(e.clientY - d0.y) <= SPOT_PX && L.some(function (s) { return now() - (s._shownAt || 0) < TWIN_MS; })) { UI.popTapAt = Date.now(); UI.popPass = null; return; }
    UI.popTapAt = Date.now(); UI.popPass = !(pl && !pl.pass) ? (own ? /^(?:crate|bin):|^counter$/ : POP_PASS) : null;   // popPass＝這一下還是算數的那幾種：點箱子、點櫃檯＝收掉、順便開那一箱（v143 試玩：中繼點那行說明開著點櫃檯，櫃檯亮起來卻沒開，連著三次）；點老闆也是（頭上浮出「老闆」兩個字卻沒打開）。點唱盤台、點客人照舊只收小卡（唱盤台一點就開打）
    UI.popHot = UI.evEl && L.indexOf(UI.evEl) >= 0 ? UI.evHot : null;
    if (L.length) { L.forEach(function (s) { s.remove(); }); syncFloat(); if (BGM.zone) bgmResume(); }
  }
  function spotGuard(node) {
    if (!node || FAST || !ace10()) return node;
    node._serN = 0;                                          // 連點那一道也最多擋三下（guardClicks；v143 複核 ui-8）
    node._spot = downAt && now() - downAt.t < 3000 ? { x: downAt.x, y: downAt.y, at: now(), till: now() + SPOT_MS, n: 0 } : null;   // 上一下是三秒以前的（看了一陣子才換面板）＝不是連點
    return node;
  }
  //   ask＝按下去就回不來的那顆（要按兩次的）：照著讀、一秒一下的人也算還在同一串（跟上一下隔不到 ASK_GAP），最多一樣擋三下
  var ASK_GAP = 1500;
  function spotHit(node, e, ask) {
    var q = node._spot, run = q && (downRun < q.at || (ask && now() - (q.l || q.at) < ASK_GAP)); if (!q) return false;                // run＝還在同一串連點裡（鈕出現之前就開始點了）
    if (!e.detail || now() > q.till || Math.abs(e.clientX - q.x) > SPOT_PX || Math.abs(e.clientY - q.y) > SPOT_PX || (q.n && !run) || q.n >= SPOT_N) { node._spot = null; return false; }
    if (!(e.target.closest && e.target.closest('button,[data-act],[data-a],a'))) return false;   // 點到空白本來就沒事
    q.n++; q.l = now(); if (run) q.till = now() + SPOT_MS;
    if (node.animate && !rm()) node.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220, easing: 'ease-out' });
    return true;
  }
  function guardClicks(node) {
    node.classList.add('arming');
    node._shownAt = now();
    // node._armUntil（選填）：鏡頭還在動、鈕還會移位時延長（RT-13：挑唱片面板進場 400 ms 內「收這張」往下滑 150 px）
    var disarm = function () { var left = (node._armUntil || 0) - now(); if (left > 0) setTimeout(disarm, left); else node.classList.remove('arming'); };
    setTimeout(disarm, GUARD_MS);
    node._spot = null; node._serN = null;
    if (node._guarded) return;
    node._guarded = true;
    node.addEventListener('click', function (e) {
      if (!e.isTrusted) return;
      // node._early（選填，選擇器）：這幾個東西淡入中就能點——只是「選起來」、還沒定案的那種（挑王牌：點封面不算、旁邊「就這張」卻已經亮著預設的冷門流 → 按下去收到別派，試玩踩到兩次）。連點與同一點的保護照舊
      var early = node._early && e.target.closest && e.target.closest(node._early);
      //   要按兩次才算的那顆（o.ask）：第一下跟別顆一樣看「是不是還在同一個地方翻對白」（▼ 剛好疊在「到這裡就好」上面：一秒一下照著讀的人，兩下就把這一趟結束掉，v143 審查）；問過之後的第二下不擋
      var ak = e.target.closest && e.target.closest('[data-ask]');
      var arm = !early && node.classList.contains('arming'), ser = !arm && !!e.detail && downSeries < node._shownAt;
      //   一秒點三下以上、從對白一路點過來的：鈕都亮了卻二十幾下沒反應，像壞掉 → 剛講完話冒出來的選項、領獎那排，亮了之後第四下就算（付錢的那些面板沒掛 spotGuard，照舊停一下才算）
      if (ser && node._serN != null && ++node._serN > SPOT_N) { ser = false; node._spot = null; }
      var sk = !arm && node._stick && e.detail && stuck(node._shownAt) && e.target.closest(node._stick);      // v15：按了就開打的那兩顆，同一串都不算
      if (sk) { if (node._spot && !node._spot.n) node._spot.n = 1; stickNo(sk); e.stopImmediatePropagation(); e.preventDefault(); return; }      // _spot.n：這一串已經擋過了，字收掉之後按就算
      if (arm || ser || (!(ak && ak._ask) && spotHit(node, e, !!ak))) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  }
  // 連點兩下，第二下底下已經換成別顆鈕（v143 審查 money A、B、F、H、I；真手指同一點隔 120–450 ms 都中）：付完錢那顆變成「回攤位」、「收攤」變成「收掉」、「下一位」底下滑出「先留著」、
  //   換主修那張單子的「賣這件」、門票買完同一顆變成更貴的下一張 → 上一下真的按到一顆鈕、TWIN_MS 內又點在同一個地方、底下卻不是同一顆（或同一顆但上面的價錢變了）＝這一下不算，那顆晃一下。
  //   同一顆、同一個價錢（加減、翻頁、勾選）照樣連點。只管店裡（來客畫面：市集、櫃檯、箱子、底列）；對決、序章、領獎各有自己的保護。鍵盤（detail 0）、?fast=1、舊牌桌不受影響
  var TWIN_MS = 600, twin = null;
  // 蓋在上面的那一頁（唱片資訊、⏸、規則）連點兩下關掉，第二下落在底下那顆：375×548 的「關閉」正好疊在領獎頁「不收」上面，三張就這樣沒了（v143 審查）
  //   → 用手指關掉之後 TWIN_MS 內、同一個地方的點都不算（放下、放開、點擊三種都擋），最多擋三下。每一個畫面都算（twin 那一道只管店裡）
  var lidOff = null;
  function lidStill(e) { var q = lidOff; return !!q && !FAST && ace10() && !q.lid.isConnected && now() - q.t <= TWIN_MS && q.n < SPOT_N && Math.abs(e.clientX - q.x) <= SPOT_PX && Math.abs(e.clientY - q.y) <= SPOT_PX; }
  ['pointerdown', 'pointerup', 'click'].forEach(function (k) {
    D.addEventListener(k, function (e) {
      if (FAST || !e.isTrusted || !ace10()) return;
      var lid = e.target.closest && e.target.closest('#cardInfoMask,.lb-modal,.lb-sheet.ev16'), q = lidOff, t = now();
      if (lid) { if (k === 'click' && e.detail) { lidOff = { x: e.clientX, y: e.clientY, t: t, n: 0, lid: lid }; } return; }
      if (!q || q.lid.isConnected) return;                       // 還開著（或只是點到它裡面的別的東西）＝不管
      if (t - q.t > TWIN_MS || q.n >= SPOT_N || Math.abs(e.clientX - q.x) > SPOT_PX || Math.abs(e.clientY - q.y) > SPOT_PX) { if (k !== 'pointerup') lidOff = null; return; }
      e.stopImmediatePropagation(); if (k === 'click') { e.preventDefault(); q.n++; q.t = t; }
    }, true);
  });
  function twinKey(b) {
    var k = [b.tagName, b.id || ''], A = b.attributes, i, m = (b.textContent || '').match(/\$[\d,]+/g);
    for (i = 0; i < A.length; i++) if (/^data-/.test(A[i].name) && A[i].name !== 'data-tut') k.push(A[i].name + '=' + A[i].value);
    if (k.length === 2) k.push((b.textContent || '').trim());
    return k.concat(m || []).join('|');
  }
  D.addEventListener('click', function (e) {
    if (FAST || !e.isTrusted || !e.detail || !ace10() || !(UI.screen === 'night' || (UI.screen === 'title' && econ() && econ().isOpen()))) return;   // 標題畫面也開得了箱子、買得了（RULINGS 258）
    var b = e.target.closest && e.target.closest('button,[role=button],[data-a],[data-pk],a'); if (!b || !app().contains(b)) return;
    var k = twinKey(b), t = now(), q = twin;
    if (q && t - q.t < TWIN_MS && Math.abs(e.clientX - q.x) <= SPOT_PX && Math.abs(e.clientY - q.y) <= SPOT_PX && q.k !== k && (q.n | 0) < SPOT_N) {
      q.n = (q.n | 0) + 1; q.t = t;                                  // 還在同一串連點裡＝再擋（最多三下）：半秒點一下的人，第一次市集就這樣被收掉（v143 試玩）
      e.stopImmediatePropagation(); e.preventDefault();
      if (b.animate && !rm()) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200, easing: 'ease-out' });
      return;
    }
    twin = { x: e.clientX, y: e.clientY, t: t, k: k };
  }, true);
  // 剛講完話就冒出來的選項（v12 P-1；玩家猜歌、挑王牌、升級、配件都誤點過）：照翻頁的節奏點下去，下一下就替他選了 → 新牌桌那一邊 TALK_MS 內真人的點都不算。
  //   看得出來：選項先淡、慢慢亮起來，全亮了才可以點（style.css .talk.arming）。用在 guardClicks 之後；已經有保護的（_armUntil）取晚的那個，不疊加。
  //   真人的連點是實際時間，不跟動畫加速縮短；?fast=1 與自動遊玩（el.click()）不受影響
  var TALK_MS = 900;
  function talkGuard(node, ms) {
    if (!node || FAST || !ace10()) return node;
    node._armUntil = Math.max(node._armUntil || 0, now() + (ms || TALK_MS));
    spotGuard(node);
    node.classList.remove('talk'); void node.offsetWidth; node.classList.add('talk');
    return node;
  }
  function focusFirst(root, sel) {
    requestAnimationFrame(function () {
      if (!root.isConnected) return;
      var ae = D.activeElement; if (ae && ae !== D.body && root.contains(ae)) return;
      var b = qsa(sel || 'button:not([disabled])', root).find(function (x) { var cs = getComputedStyle(x); return cs.visibility !== 'hidden' && cs.display !== 'none'; });
      if (b) try { b.focus({ preventScroll: true }); } catch (_) {}
    });
  }
  // 面板蓋在 #panel 上；場景裡開面板時鏡頭換 reward，讓面板有 260px 以上
  function sheet(html, cls, o) {
    o = o || {};
    qsa(':scope > .lb-sheet', UI.panel).forEach(function (s) { s.remove(); });
    var s = el('div', 'lb-sheet' + (cls ? ' ' + cls : ''), html);
    s.addEventListener('click', stopEv);
    guardClicks(s);
    bindInfoTaps(s);
    UI.sheetNeed = 0;
    UI.panel.appendChild(s);
    UI.panel.classList.add('sheeted');
    clearTimeout(UI.camBack); UI.camBack = 0;
    if (UI.screen === 'scene' && o.cam !== false && UI.camName !== 'reward' && !floorRoom(260)) cam('reward', 'reward', 380);
    moreCue(s);
    focusFirst(s);
    return s;
  }
  // v12 主線補：清單比畫面長、下一排剛好整排藏在下面（看起來像只有這幾張）＝面板底邊貼一小塊「下面還有 n 張 ▼」；有一排露出半張封面＝自己看得出來，不貼；捲下去就收掉。新牌桌才有
  function moreCue(s) {
    var tx = ((C.shop12 || {}).econ || {}).more; if (!s || !tx || !ace10() || !qs('.lb-ct', s)) return;
    var hd = s.classList.contains('bag') && cdOn(save.run) ? qs('.hd h3', s) : null;   // 片況的一趟：背包頁那顆放在標題那一列（貼在底邊會蓋住最後一排的三圍；那一列捲動時停在上面）。舊的一趟照舊貼底
    var m = el('div', 'lb-more12' + (hd ? ' hd12' : ''), '<span></span>'); m.setAttribute('aria-hidden', 'true');
    var upd = function (ev) {
      if (!s.isConnected) return;
      // 量高度時先把自己拿掉：它一進面板，前面那個孩子就不是最後一個（下緣的 margin 變了），原本剛好放得下的面板會被它自己撐成要捲（老闆講相剋那一頁多出 18 px）。捲動時高度不會變，不用重量
      if (!ev || !m.parentNode) {
        if (m.parentNode) m.remove();
        if (s.scrollHeight <= s.clientHeight + 4) return;
        if (hd) hd.after(m); else s.appendChild(m);
      }
      var ft = qs('.foot,.st-foot', s), b = s.getBoundingClientRect().bottom, n = 0, cut = false;
      var on = !!(ft && /sticky/.test(getComputedStyle(ft).position)); if (on) b = Math.min(b, ft.getBoundingClientRect().top);
      qsa('.lb-ct', s).forEach(function (t) { var r = t.getBoundingClientRect(); if (!r.height) return; if (r.top > b - 16) n++; else if (r.top + r.width > b + 4) cut = true; });
      m.classList.toggle('on', n > 0 && !cut); m.style.setProperty('--up', Math.round(s.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(s).paddingBottom) || 0) - b + (on ? -7 : 1)) + 'px');   // 有按鈕列的：騎在它的上緣（底下八點本來就空著），少蓋一行字
      if (n) m.firstChild.textContent = fill(tx, { k: n });
    };
    s.addEventListener('scroll', upd, { passive: true });
    if (W.requestAnimationFrame) W.requestAnimationFrame(upd);
    setTimeout(upd, 360);                                      // 進場動畫、舞台讓高度做完再量一次
  }
  // 面板內容比 reward 鏡頭留的高：量出來要多高，舞台就收到放得下（最多讓到可視高的 72%）；放不下整間店就收成對決那條（人都還在畫面裡）
  function roomForSheet(s) {
    var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight;
    var nat = Math.ceil(naturalH(s) + 4), need = Math.min(Math.round(vh * 0.72), Math.max(260, nat));
    if (UI.camName === 'full' && floorRoom(need)) return;
    UI.sheetNeed = need; floorSoon();               // 地板讓到 0 還不夠：鏡頭收；地板不能再把讓出來的高補回去（不然面板還是一樣矮）
    // 收成橫條：橫條往上長到面板剛好放得下內容（不然面板照橫條的高、內容下面空一大塊白；V5-play-8：375 老闆的四張空 65–120 px）
    if (vh - 32 - need < 210) { cam('strip', 'reward', 380, null, Math.max(need, nat)); return; }
    // reward 鏡頭固定從第 40 列起：高螢幕上面板要的高讓完還有剩，剩的會變成店景下面一條空地板、店頂照樣被裁（V5 F3）。
    //   這時改用 full 鏡頭帶 panelMin：只裁真的放不下的那幾列（full 量出來比 reward 高＝沒有縮小倍率、看到的列比 reward 多）
    var st = UI.stage, fh = 0, rh = 0;
    if (st && typeof st.camCssH === 'function') { try { fh = st.camCssH('full', { panelMin: need }); rh = st.camCssH('reward', { panelMin: need }); } catch (_) {} }
    if (fh > rh + 2) { cam('full', 'reward', 380, need); UI.camSheet = true; }
    else cam('reward', 'reward', 380, need);
  }
  // 高螢幕接著木地板（V03）時開面板：面板要的高從延伸的地板讓出來，鏡頭照舊看整間店（RH-5：原本換 reward 鏡頭把店景上緣裁掉 58 px，
  //   讓出來的高又被地板補回去，舞台一樣高、只是少看到牆上的架子）。地板不夠讓才換鏡頭
  function floorRoom(need) {
    var fx = UI.floorX = floorNow();
    if (!(fx > 0) || UI.screen !== 'scene' || !UI.panel) return false;
    if (UI.panel.clientHeight + fx < need) return false;
    UI.sheetNeed = need;
    fitFloor();
    return true;
  }
  function camBackSoon() {
    var shrunk = function () { return UI.camName === 'reward' || UI.camName === 'strip' || UI.camSheet; };   // camSheet＝為了面板裁過的 full（F3）
    if (UI.screen !== 'scene' || !shrunk()) return;
    var scr0 = UI.screen;
    clearTimeout(UI.camBack);
    UI.camBack = setTimeout(function () { UI.camBack = 0; if (UI.screen === scr0 && !qs(':scope > .lb-sheet', UI.panel) && shrunk()) cam('full', 'scene', 380); }, 160);
  }
  function closeSheet(s) {
    if (!s) return;
    if (s.parentNode) s.remove();
    if (!qs(':scope > .lb-sheet', UI.panel)) { UI.panel.classList.remove('sheeted'); if (UI.sheetNeed) { UI.sheetNeed = 0; floorSoon(); } camBackSoon(); }
  }
  // 浮在舞台下緣的小面板（來客的頭像、箱子、試聽機、包包、配件）
  function floatSheet(html, cls) {
    qsa('.lb-sheet.float', app()).forEach(function (s) { s.remove(); });
    var s = el('div', 'lb-sheet float' + (cls ? ' ' + cls : ''), html);
    s.addEventListener('click', stopEv);
    guardClicks(s);
    bindInfoTaps(s);
    app().appendChild(s);
    s.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-a=close]')) { s.remove(); syncFloat(); if (BGM.zone) bgmResume(); } });   // 第 I 波：試聽機、收音機面板關掉＝沒歌在放就接回輪播
    moreCue(s);
    syncFloat();
    if (!UI.floatMo && W.MutationObserver) { UI.floatMo = new MutationObserver(syncFloat); UI.floatMo.observe(app(), { childList: true }); }
    focusFirst(s);
    return s;
  }
  function syncFloat() { D.body.classList.toggle('lb-float-open', !!qs(':scope > .lb-sheet.float', app())); if (UI.evEl && !UI.evEl.isConnected) evShut(); }
  function playingTag() {
    var f = FX(); var on = !!(f && f.music && f.music.playing && f.music.playing());
    return on ? '<span class="lb-playing"><span class="rec" aria-hidden="true"></span>播放中</span>' : '';
  }
  function watchPlaying(host) {
    var f = FX(); if (!f || !f.music || !f.music.onChange || !host) return;
    var upd = function () { if (!host.isConnected) return; host.innerHTML = playingTag(); };
    upd();
    var off1 = f.music.onChange(upd), off2 = f.onSound ? f.onSound(upd) : null;
    UI.offs.push(off1); if (off2) UI.offs.push(off2);
    var iv = setInterval(upd, 1500); UI.offs.push(function () { clearInterval(iv); });
  }

  // 猜中有賞（店主 12-10，dev/v7/ui/FEEDBACK-1.md 五）：給多少＝engine guessBonusOf(C)（content C.guessBonus.money；沒設＝0＝整件事不發生）。
  //   老闆「……你眼光真不錯。」（script.prologue O8r，bonus 'guess'）開口那一刻出吐司（店主 12-13，v9 回饋五：原本另外一句 O8g「猜中的有賞。」拿掉，吐司搬到這一句）；
  //   錢不在這裡加：acePickAndCreate → createRun({ guessRight }) → engine newRun 開局多這筆（run.guess）
  function guessBonusNow() { return E && typeof E.guessBonusOf === 'function' ? E.guessBonusOf(C) | 0 : 0; }
  //   猜錯（v12 P-3；樂迷最在意的是「那到底是哪張？」）：老闆「可惜啊。」（O8w，店主原句）開口那一刻，同一個位置寫播的是哪一張
  function guessBonusBeat(b, ctx) {
    if (b && b.if === 'guessWrong' && ace10() && ctx && ctx.flags && ctx.flags.guessWrong && ctx.tonightId) {
      var was = card(ctx.tonightId); if (was) toast(P12U('guessWas', { t: was.artist + '《' + was.album + '》' }), 'keep long');
      return;
    }
    if (!b || b.bonus !== 'guess' || !(ctx && ctx.flags && ctx.flags.guessBonus)) return;
    var n = guessBonusNow(), tx = n > 0 && C.guessBonus && C.guessBonus.toast ? fill(C.guessBonus.toast, { n: E.moneyText(n) }) : '';
    if (tx) { sfx('coin'); toast(tx, 'keep'); }
  }
  // 猜歌（O7；只亮封面、藝人、專輯，不亮星數）：封面＝唱片資訊、「是這張」＝作答；音樂不換。選完 900 ms 亮對錯
  function guessPanel(sc, ctx, beat) {
    return new Promise(function (res) {
      var ids = shuffled(TIERS.map(function (t) { return C.aces[t]; }));
      var s = sheet('<div class="hd"><h3>' + esc((beat && beat.prompt) || '') + '</h3><span class="np"></span></div>' +
        '<div class="lb-trio">' + ids.map(function (id) { return tileHTML(card(id), { stars: false, frame: false, badge: false, pick: '是這張' }); }).join('') + '</div>' +
        (hush('notes') ? '' : '<p class="note">點封面看唱片資訊。</p>'), 'guess' + (ace10() ? ' p12g' : ''));      // R-07：試做版加的「音樂會繼續放，不會換歌。」拿掉
      talkGuard(s);
      watchPlaying(qs('.np', s));
      var done = false;
      s.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.lb-ct'); if (!t || done) return;
        done = true;
        var id = t.getAttribute('data-cid'), right = id === ctx.tonightId;
        qsa('.lb-ct', s).forEach(function (x) { var xid = x.getAttribute('data-cid'); x.classList.toggle('right', xid === ctx.tonightId); x.classList.toggle('wrong', xid !== ctx.tonightId && xid === id); });
        sfx(right ? 'readHit' : ace10() ? 'scratch' : 'tick');         // 猜錯＝唱針刮一下（v12 P-3）
        if (UI.nowHide) { UI.nowHide = false; stg('setNow', ctx.tonightId || null); }   // 猜完了，牌子才換成那張
        ctx.flags.guessRight = right; ctx.flags.guessWrong = !right; ctx.guessed = tierOfCard(id);
        ctx.flags.guessBonus = right && guessBonusNow() > 0;       // 店主 12-10：猜中有賞（O8r 開口時的吐司只在這個旗標亮時出；錢在挑完王牌建 run 時由 engine 加，createRun 的 guessRight）
        setTimeout(function () { closeSheet(s); res(right); }, 900 / speed());
      });
      autoAct(function () { var b = UI.auto && UI.auto.guess ? qs('.lb-ct[data-cid="' + cssEsc(UI.auto.guess === 'right' ? ctx.tonightId : ids.filter(function (x) { return x !== ctx.tonightId; })[0]) + '"] [data-pick]', s) : qs('[data-pick]', s); if (b) b.click(); });
    });
  }
  // 唱盤前（教學那條路；C.tutorial.intro）：老闆攤開猜歌那三張（三軸各 7 星），一句一句講，一句亮一條箭頭（相剋圖＝盤面那張，DipLabDuel.triSVG）。
  //   點面板任何地方＝下一句（每句出現 280 ms 內的點不算，防連點跳句）；不點就停在這一句（12-10 店主試玩回饋六；自動遊玩與 ?fast=1 照舊照閱讀時間往下走）。講完把最後一句留在對白框，接著遇敵
  //   句子裡的「冷門」「經典」「硬蕊」上屬性色（回饋四；colorZh，跟教學結果句同一個做法；黑底用亮一階的那三色＝對決色背的 --bc2）
  //   牌撞牌（店主 12-13，v9 回饋六「教相剋的時候 讓牌去碰被剋的那張牌」）：有箭頭的句子（T3–T6），箭頭先亮、剋人的那張封面再滑過去撞被剋的那張
  //   （撞到那一刻閃一下＋火花，被撞的晃、歪、暗一下，慢一點才回正；tutorial.js DipLabTut.bump）；一條箭頭撞一次、照 tri 的順序（T6 三連撞）。
  //   ▼ 等這一段演完才亮（.nx.on）；演到一半點一下＝直接演完（再點才下一句）；?fast=1／自動遊玩到時間照樣往下走（演到一半就直接收掉）。減少動態＝不滑，只做亮暗與去色
  //   A1b（12-13 收尾）：(2) 句子出現後等 lead（450 ms）才起跑，眼睛先讀字；(3) T3／T4／T5 演完（或點一下收掉）留痕跡＝被剋的那張停在歪、縮、暗的樣子，
  //     換句（或面板收掉）才回正；T6 三撞各自回正，不留；(4) T6 的相剋圖一次只亮現在撞的那一條，三撞都演完（或點一下收掉）才三條全亮；
  //     (6) 撞的那一段，兩格底下的屬性字反白（style.css：.lb-cv[data-bump]~.axl，只動樣式）；(9) 開 ⏸／? 視窗＝正在演的直接做完、不出聲（modal → DipLabTut.settleBump）
  var INTRO_BUMP = { lead: 450, ms: 720, seqMs: 680 };   // 句子出現後等 lead 才起跑；一次 ms；T6 三連撞每次 seqMs（450＋680×3＋收尾≒2.5 秒）
  function tutIntroPanel(sc) {
    var I = C.tutorial && C.tutorial.intro, lines = (I && I.lines) || [];
    if (!lines.length) return Promise.resolve();
    var DU = W.DipLabDuel, gloss = C.aceGloss || {};
    return new Promise(function (res) {
      var html = '<div class="lb-trio">' + TIERS.map(function (t) {
        var c = card(C.aces[t]), ax = C.aceAxis[t];
        if (!c) return '';
        return '<div class="lb-ct ax-' + ax + '" data-tier="' + t + '">' + coverHTML(c, { info: false, badge: false }) +
          '<div class="ar">' + esc(c.artist) + '</div><div class="al one">' + esc(c.album) + '</div>' +
          '<div class="axl"><b class="' + ax + '">' + ZH[ax] + (ace10() ? '' : ' 7') + '</b></div>' + (gloss[t] ? '<div class="gl">' + esc(gloss[t]) + '</div>' : '') + '</div>';
      }).join('') + '</div>' +
        '<div class="row"><div class="tri3" aria-hidden="true"></div>' +
        '<button type="button" class="say"><span class="nm">' + esc((I && I.who) || '老闆') + '</span><span class="tx"></span><span class="nx" aria-hidden="true">▼</span></button></div>';
      var s = sheet(html, 'tutintro'); if (ace10()) s._serN = 0;      // 從上一句一路快按過來的人：最多擋三下就讓他翻頁（guardClicks；原本手不停就永遠翻不過去）
      var tri = qs('.tri3', s), tx = qs('.say .tx', s), nx = qs('.say .nx', s), k = -1, at = 0, timer = 0, done = false, bump = null, mark = null;
      // 屬性 → 那張封面（三張照 TIERS 排：經典、冷門、硬蕊）；動的是封面，底下的字不動
      function cvOf(ax) { var t = TIERS.filter(function (x) { return C.aceAxis[x] === ax; })[0]; return t ? qs('.lb-ct[data-tier="' + t + '"] .lb-cv', s) : null; }
      function ready(on) { if (nx) nx.classList.toggle('on', !!on); }
      function triShow(on) { if (tri) tri.innerHTML = DU && DU.triSVG ? DU.triSVG(on, 'lbti') : ''; }
      // bump＝還在演的那一段；mark＝演完留在牌上的痕跡（被剋的那張停住的樣子），換句或面板收掉才收
      function stopBump() { var b = bump; bump = null; if (b) { try { b.finish(); } catch (e) { console.error(e); } } }                       // 直接做完（痕跡留著）
      function clearBump() { var b = bump, m = mark; bump = mark = null; if (m || b) { try { (m || b).release(); } catch (e) { console.error(e); } } }   // 整個收掉、回正（還在演的不用先做完）
      function startBump(L, edges) {
        var T = W.DipLabTut, many = edges.length > 1;
        clearBump();
        if (!edges.length || L.bump === false || !T || !T.bump || !T.bumpSeq) { triShow(edges); ready(true); return; }
        ready(false);
        triShow(many ? [edges[0]] : edges);          // 一次只亮現在撞的那一條（T6）；一條的句子照舊就是那一條
        var my = bump = mark = T.bumpSeq(edges.map(function (e, i) {
          return function () {
            var a = cvOf(e[0]), v = cvOf(e[1]);
            if (many && i) triShow([e]);
            return a && v ? T.bump(a, v, { delay: i ? 0 : INTRO_BUMP.lead, ms: many ? INTRO_BUMP.seqMs : INTRO_BUMP.ms, speed: speed(), raise: a.closest('.lb-ct'), stay: !many }) : null;
          };
        }));
        // 這一串演完了（自己演完、點一下收掉、開視窗收掉）：T6 三條全亮、▼ 亮。已經換句的不管（那一串是 clearBump 收掉的，新的一句畫自己的箭頭）
        my.after = function () {
          if (mark !== my || my.seen) return; my.seen = true;
          if (many) triShow(edges);
          if (bump === my) bump = null;
          if (!bump && !done) ready(true);
        };
        my.done.then(my.after);
      }
      // ⏩（v12 P-6）：六句直接講完（撞牌收掉、最後一句留在對白框），接著遇敵
      if (ace10()) UI.introSkip = function () { if (done || !s.isConnected) { UI.introSkip = null; return false; } k = lines.length - 1; next(); return true; };
      function show() {
        var L = lines[k], on = [].concat(L.tri || []);
        tx.innerHTML = (String(L.text || '').match(/[^，。！？]+[，。！？」]*/g) || []).map(function (g) { return '<span class="sg">' + colorZh(g) + '</span>'; }).join('');   // 只在標點後面換行
        // 亮哪幾張：lit 'all'＝三張各亮自己那一色；一條箭頭＝那兩張亮、第三張淡
        var lit = L.lit === 'all' || on.length !== 1 ? ATTRS.slice() : [on[0][0], on[0][1]];
        qsa('.lb-ct', s).forEach(function (x) { var ax = C.aceAxis[x.getAttribute('data-tier')]; x.classList.toggle('lit', lit.indexOf(ax) >= 0); x.classList.toggle('dim', lit.indexOf(ax) < 0); });
        at = now();
        clearTimeout(timer);
        if (selfGo()) timer = setTimeout(next, Math.min(6500, 1400 + 140 * (L.text || '').length) / speed());
        s.setAttribute('data-line', L.id || '');
        startBump(L, on);                        // 箭頭先亮（startBump 裡畫相剋圖），牌等一拍再撞
        autoAct(next, 160);
      }
      function next() {
        if (done) return;
        clearBump();                             // 換句、面板收掉、到時間自己往下走（?fast=1、自動遊玩）：還在演的直接收掉，上一句留在牌上的痕跡也回正
        if (++k >= lines.length) {
          done = true; clearTimeout(timer); UI.introSkip = null;
          // 最後一句留在對白框（面板收掉後不要閃回 O21 那句），直到盤面滑進來
          var dq = sc && sc.dq; if (dq) { var nm = qs('.nm', dq), t2 = qs('.tx', dq); if (nm) nm.textContent = (I && I.who) || '老闆'; if (t2) t2.textContent = lines[lines.length - 1].text || ''; dq.classList.remove('narr', 'foe', 'boss'); }
          closeSheet(s); res(); return;
        }
        if (k > 0) sfx('tick');
        show();
      }
      s.addEventListener('click', function () {
        if (done || now() - at < 280) return;
        if (bump && bump.running()) { var b0 = bump; stopBump(); if (b0.after) b0.after(); return; }   // 牌還在撞：這一下只把動畫做完（被剋的那張停在歪掉的樣子、T6 三條全亮、▼ 亮起來）；再點才下一句
        next();
      });
      next();
      roomForSheet(s);
    });
  }
  // 挑王牌（O9；再挑戰一趟）：三張王牌（經典流・經 7…）；點封面下面那行＝選、封面＝唱片資訊、「就這張」確認。不切歌（D §2：音樂播到私人收藏那句說完）
  //   預設選中＝猜歌時選的那張（猜對＝今晚那張）
  //   解鎖制（店主 11-16）：ctx.open＝能挑的派（沒給＝三派；新玩家第一次挑＝初始流派）；鎖住的派封面灰掉、下面那行換成鎖頭＋「打倒傳說藏家解鎖」，點了只說明、不選。
  //   ctx.noTut＝不是序章那一趟（跳過序章的新存檔三選一）：不寫「教學這場照舊 7 星」
  //   審查 11-16：序章 O9 新玩家第一次挑（ctx.noTut 沒設、一派都還沒解鎖）＝說明那行最後多一行「挑了就是初始流派…」；
  //   ctx.cancel＝標題多一顆 ✕（跳過序章的新存檔三選一：這一下會定下初始流派，按錯可以退回標題）→ 回 null
  function acePickPanel(sc, ctx, beat) {
    if (UI.fac && FAC()) return facPickPanel(sc, ctx, beat);   // 第 D 波棒二（?fac=1）：三張派系卡（SPEC-D §3.9）；旗標關照舊三選一
    return new Promise(function (res) {
      var open = (ctx.open || TIERS).filter(function (t) { return TIERS.indexOf(t) >= 0; }); if (!open.length) open = TIERS.slice();
      var first = !unlockedNow().length;                // 一派都還沒解鎖＝新帳號第一次挑（＝初始流派）
      var fresh = !ctx.noTut && first;                   // 序章新玩家第一次挑＝初始流派
      // 第 D 波（SPEC-D §3.9、§14-1 建議 B）：第一次挑派、沒猜中今晚那張＝預設停在冷門流（經典流送的牌前期最難）；猜中照舊停在猜中那派
      var sel = first ? ((ctx.flags && ctx.flags.guessRight && ctx.guessed) || 'pearl') : (ctx.guessed || ctx.defaultTier || 'hall');
      if (open.indexOf(sel) < 0) sel = open.indexOf(save.lastAce) >= 0 ? save.lastAce : open[0];   // 猜中的／今晚那派還鎖著：預設選你解鎖的
      var ten = ace10(), ab10 = function (t) { return ten ? E.abilityOf(C, C.aces[t]) || {} : {}; };   // v10：封面下寫它會做什麼，不寫 7 星
      var NB = first ? (ten ? { pearl: (C.aceNewbie || {}).pearl } : C.aceNewbie || {}) : {};         // 新手推薦標（冷門「新手推薦」、經典「前期較難」、異端不標；只在第一次挑）
      var html = '<div class="hd"><h3>' + esc((beat && beat.prompt) || '') + '</h3><span class="np"></span>' +
        (ctx.cancel ? '<button type="button" class="x" data-a="close" aria-label="關閉">✕</button>' : '') + '</div><div class="lb-trio">' +
        TIERS.map(function (t) {
          var c = card(C.aces[t]), ax = C.aceAxis[t], lk = open.indexOf(t) < 0;
          // v12 P-2：點封面＝選它（不再開唱片資訊），唱片資訊改成封面右下角一顆小 i；封面下＝流派名（新手推薦掛在它旁邊，不蓋封面）→ 藝人／《專輯》→ 會做什麼
          if (ten) return '<div class="lb-ct p12' + (t === sel ? ' sel' : '') + (lk ? ' locked' : '') + '" data-cid="' + esc(c.id) + '" data-tier="' + t + '"' + (lk ? ' data-locked="1"' : '') + '><div class="cvw">' + coverHTML(c, { info: false, badge: false }) +
            (lk ? '<span class="lockov" aria-hidden="true">' + lockIcon(22) + '</span>' : '') +
            '<button type="button" class="p12i" data-a="i" aria-label="' + esc(P12U('aceInfo', { album: c.album })) + '"><i aria-hidden="true">i</i></button></div>' +
            '<button type="button" class="acex"' + (lk ? ' aria-disabled="true"' : '') + '><span class="tt"><span class="' + ax + '">' + esc(C.aceTitle[t]) + '</span>' + (NB[t] && !lk ? '<span class="nbtag ' + t + '">' + esc(NB[t]) + '</span>' : '') + '</span>' +
            '<span class="wh"><span class="ar1">' + esc(c.artist) + '</span><span class="al1">' + esc('《' + c.album + '》') + '</span></span>' +
            (lk ? '<span class="al one lockt">' + lockIcon(11) + esc(TU('aceLocked')) + '</span>' : '<span class="al one ab10">' + esc(ab10(t).short || '') + '</span>') + '</button></div>';
          return tileHTML(c, { sel: t === sel, cls: lk ? 'locked' : '', stars: false, text: false, badge: false, data: 'data-tier="' + t + '"' + (lk ? ' data-locked="1"' : ''),      // 名號寫在下面那行，封面角不再蓋標（V13：異端標蓋住 SWANS）
            extra: (lk ? '<span class="lockov" aria-hidden="true">' + lockIcon(22) + '</span>' : '') +
              (NB[t] && !lk ? '<span class="nbtag ' + t + '">' + esc(NB[t]) + '</span>' : '') +
              '<button type="button" class="acex"' + (lk ? ' aria-disabled="true"' : '') + '><span class="' + ax + '">' + esc(C.aceTitle[t]) + (ten ? '' : '・' + ZH1[ax] + ' 7') + '</span>' +
              (lk ? '<span class="al one lockt">' + lockIcon(11) + esc(TU('aceLocked')) + '</span>' : '<span class="al one' + (ten ? ' ab10' : '') + '">' + esc(ten ? ab10(t).short || '' : c.album) + '</span>') + '</button>' });
        }).join('') + '</div><p class="note detail' + (ten ? ' ten' : '') + '"></p><div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok">就這張</button></div>';
      var s = sheet(html, 'acepick' + (ten ? ' p12' : ''));
      if (sc) talkGuard(s);                          // 序章、跳過序章：老闆那句剛講完就跳出來（v12 P-1）
      if (ten) s._early = '.lb-ct .cvw,.lb-ct .acex';
      // 選到哪張放哪張（現成的試聽；沒有來源、關了聲音＝不動原本那首），一路放到老闆走出櫃檯
      var heard = false, playSel = function () {
        var c = card(C.aces[sel]), f = FX(); if (!ten || UI.auto || !c || !c.previewUrl || !soundOn() || !f || !f.music) return;
        try { f.music.play(c, { fadeMs: 600 }); heard = true; } catch (e) { console.error(e); }
      };
      // 焦點放在「就這張」：不要讓第一行名號（經典流）的焦點框跟選中的那張同時亮（V01 兩個框）
      var okb = qs('[data-a=ok]', s); if (okb) try { okb.focus({ preventScroll: true }); } catch (_) {}
      watchPlaying(qs('.np', s));
      var det = qs('.detail', s);
      function mark(peek) {
        qsa('.lb-ct', s).forEach(function (x) { x.classList.toggle('sel', x.getAttribute('data-tier') === sel); x.classList.toggle('peek', x.getAttribute('data-tier') === peek); });
        if (peek) { det.innerHTML = '<span class="lockt">' + lockIcon(12) + esc(TU('aceLockedNote', tierVars(peek))) + '</span>'; return; }   // 點了鎖住的那派：只說明
        var c = card(C.aces[sel]), ax = C.aceAxis[sel];
        var gl = (C.aceGloss || {})[sel];   // 括號裡白話講這軸 7 星是什麼（店主 11-12）
        if (ten) {                                      // v10：是什麼、會做什麼、挑了就定下初始流派
          var A10 = ab10(sel);
          det.innerHTML = '<b class="wh">' + esc(AT('pick')) + '</b><span class="ab">' + esc(AT('pickAb', { name: '\u0001', text: aceDoes(A10) })).replace('\u0001', '<b>' + esc(A10.name || '') + '</b>') + '</span>' +
            (fresh ? '<span class="lockt fp">' + lockIcon(11) + esc(TU('firstPickNote')) + '</span>' : '');
          return;
        }
        det.innerHTML = '<b>' + esc(C.aceTitle[sel]) + '</b>：' + esc(c.artist + '《' + c.album + '》') + '。<b class="' + ax + '">' + ZH[ax] + ' 7</b>' + (gl ? esc('（' + gl + '）') : '') + '，一場用一次' + (!first && aceEncLine(sel) ? esc(EU('exc')) : '') + '。' +   // 第 I 波修正輪：下面接翻面那行時寫「（翻面例外）」
          (UI.apexTrial && !ctx.noTut ? '<span class="apx-tut">' + esc(AU('tag')) + '・' + esc(AU('tutNote')) + '</span>' : '') +   // 頂點卡試做：教學那場照舊 7 星（FRAME 1.6），寫明
          (fresh ? '<span class="lockt fp">' + lockIcon(11) + esc(TU('firstPickNote')) + '</span>' : '') +   // 這一挑定下初始流派，其他兩派要打倒傳說藏家（審查 11-16）
          (!first && aceEncLine(sel) ? '<span class="enc" data-tut="enc-pick">' + esc(aceEncLine(sel)) + '</span>' : '');   // 第 I 波翻面（新玩家第一次挑不寫）
      }
      mark();
      roomForSheet(s);                   // 三張＋名號＋說明那行＋「就這張」：舞台讓出放得下的高，不用在面板裡捲（V01）。說明那行先填好再量（矮螢幕它沒有最小高，空著量＝0；V5-play-7）
      var done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var t = e.target.closest && e.target.closest('.lb-ct');
        if (t && !(e.target.closest('[data-a=ok]'))) {
          var tier = t.getAttribute('data-tier');
          if (e.target.closest('[data-a=i]')) { sfx('tick'); info(t.getAttribute('data-cid'), { from: UI.screen }); return; }   // 小 i＝唱片資訊，不動選好的那張
          if (open.indexOf(tier) < 0) { sfx('tick'); mark(tier); return; }      // 鎖住的派：不選，說明怎麼解鎖
          if (tier === sel) { mark(); playSel(); return; }
          sel = tier; sfx('select'); mark(); playSel();
          return;
        }
        if (e.target.closest && e.target.closest('[data-a=ok]')) { done = true; sfx('select'); UI.takeRects = coverRects(s, '.lb-ct.sel .lb-cv'); closeSheet(s); ctx.acePicked = true; res(sel); }
        else if (ctx.cancel && e.target.closest && e.target.closest('[data-a=close]')) { done = true; sfx('tick'); if (heard) try { FX().music.stop({ fadeMs: 400 }); } catch (_) {} closeSheet(s); res(null); }
      });
      autoAct(function () {
        if (UI.auto && UI.auto.ace && UI.auto.ace !== sel) { var b0 = qs('.lb-ct[data-tier="' + UI.auto.ace + '"] .acex', s); if (b0) b0.click(); }
        var b = qs('[data-a=ok]', s); if (b) b.click();
      }, 260);
    });
  }
  // 開局派系卡（第 D 波棒二 ?fac=1；SPEC-D §3.9）：三張派系卡——本派王牌封面（?apex=1＝上次挑的那張）＋「經典流・比」＋軸 → 一句定位 → 被動（黑）＋代價（灰）
  //   → 送的四張縮圖 →「熟練 Lv3・最遠第 34 位」。≥390 寬三欄縮小版、點哪張選哪張；375 寬（放不下三欄）一次一張、左右滑＋下方三個點，滑到哪張選哪張。
  //   鎖住的派：卡片灰、鎖頭、「打倒傳說藏家解鎖」，點了（滑到）只說明、「就這一派」按不下去。新手推薦標、第一次挑派預設停冷門、ctx.cancel／noTut 照 acePickPanel。
  //   class 照舊（.lb-sheet.acepick、.lb-ct[data-tier]、.acex、[data-a=ok]、.detail）：e2e 的 prologueToDuel、autoAct 不用改
  function facPickPanel(sc, ctx, beat) {
    return new Promise(function (res) {
      var open = (ctx.open || TIERS).filter(function (t) { return TIERS.indexOf(t) >= 0; }); if (!open.length) open = TIERS.slice();
      var first = !unlockedNow().length, fresh = !ctx.noTut && first;
      var sel = first ? ((ctx.flags && ctx.flags.guessRight && ctx.guessed) || 'pearl') : (ctx.guessed || ctx.defaultTier || 'hall');
      if (open.indexOf(sel) < 0) sel = open.indexOf(save.lastAce) >= 0 ? save.lastAce : open[0];
      var NB = first ? (C.aceNewbie || {}) : {};
      var cardHTML = function (t) {
        var D0 = facDef(t) || {}, aid = (UI.apex && lastAceIdFor(t)) || aceDefault(t), c = card(aid) || card(C.aces[t]), ax = C.aceAxis[t], lk = open.indexOf(t) < 0;
        if (!c) return '';
        var gifts = giftsFor(t).map(function (id) { return coverHTML(card(id), { info: false, badge: false }); }).join('');
        return '<div class="lb-ct fxc' + (t === sel ? ' sel' : '') + (lk ? ' locked' : '') + '" data-cid="' + esc(c.id) + '" data-tier="' + t + '"' + (lk ? ' data-locked="1"' : '') + '>' +
          '<div class="fx-cv">' + coverHTML(c, { badge: false }) + (lk ? '<span class="lockov" aria-hidden="true">' + lockIcon(22) + '</span>' : '') +
            (NB[t] && !lk ? '<span class="nbtag ' + t + '">' + esc(NB[t]) + '</span>' : '') + '</div>' +
          '<div class="fx-tx"><button type="button" class="acex"' + (lk ? ' aria-disabled="true"' : '') + '><span class="fx-nm ' + ax + '">' + esc((C.aceTitle[t] || '') + '・' + ((C.aceIcon || {})[t] || '')) + '</span>' +
              '<span class="fx-ax ' + ax + '">' + ZH1[ax] + ' 7</span></button>' +
            (lk ? '<span class="fx-lk lockt">' + lockIcon(11) + esc(TU('aceLocked')) + '</span>' : '') +
            '<p class="fx-tag">' + facNw(D0.tagline) + '</p>' +
            '<p class="fx-pas"><b>' + esc(FU('passive')) + '</b>' + facNw(D0.passive) + '</p>' +
            '<p class="fx-cost"><b>' + esc(FU('cost')) + '</b>' + facNw(D0.cost) + '</p></div>' +
          '<div class="fx-ft"><span class="fx-gift" aria-hidden="true">' + gifts + '</span><span class="fx-prof">' + esc(facProfLine(t)).split('・').map(function (x, i, a) { return '<span class="nw">' + x + (i < a.length - 1 ? '・' : '') + '</span>'; }).join('') + '</span></div>' +
        '</div>';
      };
      var html = '<div class="hd"><h3>' + esc((beat && beat.prompt) || '') + '</h3><span class="np"></span>' +
        (ctx.cancel ? '<button type="button" class="x" data-a="close" aria-label="關閉">✕</button>' : '') + '</div>' +
        '<div class="fx-rail">' + TIERS.map(cardHTML).join('') + '</div>' +
        '<div class="fx-dots">' + TIERS.map(function (t) { return '<button type="button" data-dot="' + t + '" aria-label="' + esc(C.aceTitle[t] || '') + '"><i></i></button>'; }).join('') + '</div>' +
        '<p class="note detail" hidden></p><div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok">' + esc(FU('pickGo') || '就這張') + '</button></div>';
      var s = sheet(html, 'acepick fac');
      var okb = qs('[data-a=ok]', s); if (okb) try { okb.focus({ preventScroll: true }); } catch (_) {}
      watchPlaying(qs('.np', s));
      var rail = qs('.fx-rail', s), det = qs('.detail', s), peekT = null, syncTill = 0;
      var narrow = function () { return rail.scrollWidth > rail.clientWidth + 4; };   // 375：一次一張（style.css ≤389px）
      var cardOf = function (t) { return qs('.lb-ct[data-tier="' + t + '"]', rail); };
      // 一次一張時：滑到哪張（卡片中心最靠近軌道中心的那張）
      var shown = function () {
        var rr = rail.getBoundingClientRect(), mid = rr.left + rr.width / 2, best = null, bd = 1e9;
        TIERS.forEach(function (t) { var e = cardOf(t); if (!e) return; var b = e.getBoundingClientRect(), dd = Math.abs(b.left + b.width / 2 - mid); if (dd < bd) { bd = dd; best = t; } });
        return best;
      };
      var showCard = function (t, smooth) {
        var e = cardOf(t); if (!e || !narrow()) return;
        syncTill = now() + (smooth ? 500 : 120);
        var left = e.offsetLeft - (rail.clientWidth - e.offsetWidth) / 2;
        try { rail.scrollTo({ left: left, behavior: smooth && !rm() ? 'smooth' : 'auto' }); } catch (_) { rail.scrollLeft = left; }
      };
      function mark() {
        qsa('.lb-ct', rail).forEach(function (x) { var t = x.getAttribute('data-tier'); x.classList.toggle('sel', t === sel); x.classList.toggle('peek', t === peekT); x.setAttribute('aria-current', t === sel ? 'true' : 'false'); });
        var vis = narrow() ? (peekT || sel) : null;
        qsa('.fx-dots [data-dot]', s).forEach(function (b) { var t = b.getAttribute('data-dot'); b.classList.toggle('on', t === vis); b.classList.toggle('lk', open.indexOf(t) < 0); });
        var nw = narrow();
        // 點了鎖住的那派：說明怎麼解鎖（一次一張時卡上已經寫了「打倒傳說藏家解鎖」、大鈕按不下去，說明那行不再長出來＝面板不變高）
        var tx = peekT ? (nw ? '' : '<span class="lockt">' + lockIcon(12) + esc(TU('aceLockedNote', tierVars(peekT))) + '</span>')
          : (UI.apexTrial && !ctx.noTut ? '<span class="apx-tut">' + esc(AU('tag')) + '・' + esc(AU('tutNote')) + '</span>' : '') +
            (fresh ? '<span class="lockt fp">' + lockIcon(11) + esc(TU('firstPickNote')) + '</span>' : '') +
            (!first && !UI.apex && aceEncLine(sel, true) ? '<span class="enc" data-tut="enc-pick">' + esc(aceEncLine(sel, true)) + '</span>' : '');   // 第 I 波修正輪：翻面那行（異端 ?fac=1 換條件；新玩家第一次挑不寫）
        det.innerHTML = tx; det.hidden = !tx;
        okb.classList.toggle('off', !!peekT && nw);              // 一次一張、滑到鎖住的那派：大鈕按不下去（按了只響一下）
        okb.setAttribute('aria-disabled', okb.classList.contains('off') ? 'true' : 'false');
      }
      // 讓高（棒二測試 e2e-fac #1b）：roomForSheet 的 reward／full 鏡頭舞台最矮約 230–234 px，面板要 vh−32−234～vh−32−210 那一段（390×664 換派、熟練那行沒折行＝415）
      //   讓不出來、面板捲 13 px＝跟 apexPickPanel 的 fit() 一樣收成對決那條（面板照內容高）
      function fit() {
        roomForSheet(s);
        var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, nat = Math.ceil(naturalH(s) + 4);
        if (UI.camName !== 'strip' && vh - 32 - nat < 240) cam('strip', 'reward', 380, null, nat);
      }
      function pick(t, quiet) {
        if (open.indexOf(t) < 0) { if (peekT !== t) { peekT = t; if (!quiet) sfx('tick'); mark(); if (s.scrollHeight > s.clientHeight + 1) fit(); } return; }   // 鎖住的派：不選，說明怎麼解鎖（說明那行長出來放不下＝再讓一次高）
        var was = sel; peekT = null; sel = t;
        if (was !== t && !quiet) sfx('select');
        mark();
      }
      mark();
      fit();                                // 三欄（或一張）＋說明＋大鈕：舞台讓出放得下的高（同 acePickPanel）
      later(function () { if (s.isConnected) { showCard(sel, false); mark(); } }, 0);
      var scT = 0;
      rail.addEventListener('scroll', function () {
        if (!narrow()) return;
        clearTimeout(scT);
        scT = setTimeout(function () { if (!s.isConnected || now() < syncTill) return; var t = shown(); if (t && t !== (peekT || sel)) pick(t, false); }, 90);
      }, { passive: true });
      var done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var dot = e.target.closest && e.target.closest('[data-dot]');
        if (dot) { var dt = dot.getAttribute('data-dot'); pick(dt, false); showCard(dt, true); return; }
        var c0 = e.target.closest && e.target.closest('.lb-ct');
        if (c0 && rail.contains(c0)) { var t = c0.getAttribute('data-tier'); pick(t, false); showCard(t, true); return; }
        if (e.target.closest && e.target.closest('[data-a=ok]')) {
          if (okb.classList.contains('off')) { sfx('tick'); return; }
          done = true; sfx('select'); closeSheet(s); ctx.acePicked = true; res(sel); return;
        }
        if (ctx.cancel && e.target.closest && e.target.closest('[data-a=close]')) { done = true; sfx('tick'); closeSheet(s); res(null); }
      });
      autoAct(function () {
        if (UI.auto && UI.auto.ace && UI.auto.ace !== sel) { var b0 = qs('.lb-ct[data-tier="' + UI.auto.ace + '"] .acex', s); if (b0) b0.click(); }
        var b = qs('[data-a=ok]', s); if (b) b.click();
      }, 260);
    });
  }
  // ======================================================================= 第 D 波棒二：三流派（?fac=1；scratchpad v5/wave-d SPEC-D §3.2–§3.5、§3.9–§3.10、§6-3；介面契約 build2/CONTRACT.md）
  //   旗標只看網址（UI.fac）→ createRun 多傳 fac:true；之後一切跟著 run.fac 走（存在 run 裡：沒開旗標的頁面續玩照樣生效＝R-F9）。
  //   畫面：標題旗標章、開局派系卡（facPickPanel）、升級面板第 4 格（levelPanel）、我的狀態一行（meSheet）、對決頂欄一字圖示＋本派說明（facInfo）、
  //   結果行第一次觸發那句（duelHooks.facFirst）、?fac=1&apex=1 換過能力的頂點卡（apexPickPanel、cardinfo）。
  //   旗標關、run 沒有 fac：這一段的函式不是沒被叫，就是回 null／空字串（畫面一字不變）
  function FAC() { return E && typeof E.facCfg === 'function' ? E.facCfg(C) : null; }
  function FU(k, o) { var F = FAC(), U = (F && F.ui) || {}; return fill(U[k] || '', o); }
  function facBoot() {
    UI.fac = QS.fac === '1' && !!FAC() && typeof E.facFxOf === 'function';
    // 第一次觸發被動或代價那手的老闆小提示（tutorial.js 照 C.coachTips 找字；duel.js 只在有派別的對決送 tip_fac）
    if (FAC() && FU('firstTip')) { if (!C.coachTips) C.coachTips = {}; if (!C.coachTips.tip_fac) C.coachTips.tip_fac = FU('firstTip'); }
  }
  function facDef(t) { var F = FAC(); return F && TIERS.indexOf(t) >= 0 && F[t] && typeof F[t] === 'object' ? F[t] : null; }
  function facPickOf(t, id) { var D0 = facDef(t); return D0 && Array.isArray(D0.picks) ? D0.picks.filter(function (x) { return x && x.id === id; })[0] || null : null; }
  // 這一趟拿過的本派選項（名字）：照 content 的順序
  function facMine(r) {
    var D0 = r && r.fac && facDef(r.ace), got = (r && r.fac && r.fac.picks) || {};
    return D0 ? (D0.picks || []).filter(function (x) { return x && got[x.id] > 0; }).map(function (x) { return x.name; }) : [];
  }
  // 流派說明字（派系卡、本派說明、升級第 4 格）：數字連前面兩個字、單位、句尾標點包成不折行（「回 2 聲望。」「多扣 1，」「最多 2。」「經典 +1 星」；審查 棒二 斷行）
  function facNw(s) { return esc(s || '').replace(/([\u4e00-\u9fff]{1,2} ?)?[+−]?\d+( ?(聲望|星數|星|位|次))?[。，、；]?/g, function (m) { return '<span class="nw">' + m + '</span>'; }); }
  // 派樹「深耕」那格的名字（口碑／識破／破例；吐司「口碑：多回 1 聲望」）
  function facDeepName(r) { var D0 = r && facDef(r.ace), N = D0 && Array.isArray(D0.tree) ? D0.tree.filter(function (x) { return x && x.op === 'deep'; })[0] : null; return (N && N.name) || ''; }
  // 派樹「本派格先出」的那幾項（start 節點、點了的；照節點順序；treeStart 'first'）→ 名字
  function facStartNames(r) {
    var D0 = r && facDef(r.ace), tal = (r && r.fac && r.fac.tal) || {};
    if (!D0 || !Array.isArray(D0.tree) || (FAC() || {}).treeStart !== 'first') return [];
    return D0.tree.filter(function (N) { return N && N.op === 'start' && !N.soon && tal[N.id] > 0; }).map(function (N) { return (facPickOf(r.ace, N.pick) || {}).name || ''; }).filter(Boolean);
  }
  // 這一趟帶著的派樹格（不含 start：開局就會的那項本派選項已經在本派選項清單）→「口碑 2 級」「老客人的面子」
  function facTreeNames(r) {
    var D0 = r && facDef(r.ace), tal = (r && r.fac && r.fac.tal) || {};
    if (!D0 || !Array.isArray(D0.tree)) return [];
    return D0.tree.filter(function (N) { return N && N.op !== 'start' && !N.soon && tal[N.id] > 0; }).map(function (N) { return N.name + ((N.max | 0) > 1 ? ' ' + FU('treeLvN', { k: tal[N.id] | 0 }) : ''); });
  }
  // 換派（switchAce）時帶新派的派樹（第 D 波棒三 CONTRACT §3：帶派別的 run 才給；樂歷關＝{}）；沒有派別＝不多參數（逐字照舊）
  function facTalFor(r, tier) {
    if (!r || !r.fac || !E.treeArgs || !careerOk()) return undefined;
    try { return { facTal: E.treeArgs(C, save.career, tier) || {} }; } catch (e) { console.error(e); return undefined; }
  }
  function facMineLine(r) { var m = facMine(r); return m.length ? FU('mine', { list: m.join('、') }) : FU('mineNone'); }
  // 派系卡最下面那行：「熟練 Lv3・最遠第 34 位」（最遠＝這一派打過最遠的那一趟；還沒打過＝只寫熟練）
  function facProfLine(t) {
    var lv = 1; try { lv = E.profLevel(C, ((save.career && save.career.prof) || {})[t]).level; } catch (_) {}
    var far = 0; (save.runs || []).forEach(function (x) { if (x && x.ace === t && (x.reached | 0) > far) far = x.reached | 0; });
    return FU(far ? 'profFar' : 'profOnly', { n: lv, far: far });
  }
  // ======================================================================= 第 I 波 I-1「翻面」（王牌條件加成；SPEC-I §1.6；契約 wave-i/build1/CONTRACT.md）
  //   字一律 C.encore.ui（店主 11-20 改名：玩家看得到的不寫「安可」）。對決裡的籤、金框、結果句那行在 duel.js；這裡管吐司、老闆第一次那句、領獎小字、說明句
  function EU(k, o) { var U = (C.encore && C.encore.ui) || {}; return fill(U[k] || '', o); }
  function encOn() { return !!(C.encore && C.encore.on !== false && typeof E.encoreLine === 'function'); }
  // 7 星王牌的說明句（挑王牌面板、唱片資訊）：「翻面：丟出之後看穿他一次，王牌回到手上（6 星）。」；fac＝這一趟開 ?fac=1（異端換連剋）
  function aceEncLine(tier, fac) { if (!encOn()) return ''; try { return E.encoreLine(C, E.aceEncoreOf(C, tier, !!fac), { ace: true }); } catch (_) { return ''; } }
  // 頂點卡的說明句（挑王牌面板）：abilityOf／apexAbilityOf 的複本帶 encore
  function apexEncLine(A) { if (!encOn() || !A || !A.encore) return ''; try { return E.encoreLine(C, A.encore); } catch (_) { return ''; } }
  // 吐司「翻面！《OK Computer》可以再丟一次」：停 3 秒（真實時間，不吃加速：字要停得夠久）、點了就收；同一時間只有一顆
  function encToast(text) {
    if (!text) return null;
    qsa('.lb-toast.enc', app()).forEach(function (x) { x.remove(); });
    var t = el('div', 'lb-toast enc', esc(text).replace(/(《[^》]*》)/, '<span class="nw">$1</span>'));
    t.setAttribute('role', 'status'); t.dataset.tut = 'enc-toast';
    var gone = false, out = function () { if (gone) return; gone = true; t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); };
    t.addEventListener('click', function (e) { stopEv(e); out(); });
    app().appendChild(t);
    setTimeout(out, 3000);
    return t;
  }
  // 翻面成立那手揭曉收起之後（duel.js hooks.encore）：王牌／能力回來了＝吐司；這場已經打完（留到下一位）＝不出（領獎畫面寫）。
  //   第一次（save.seen.encore）老闆說一句。教學重看、假的 run 不管
  //   老闆小提示（#tutTip；第一次丟王牌那句常常就在同一手）也在舞台那條：等它收掉才出吐司，不疊字；老闆第一次那句排在吐司收掉之後
  function encoreAfter(p, ev, o) {
    if (!ev || p.fakeRun || UI.tutReplay) return;
    var ten = ace10() && !!(p.res && p.res.duel && p.res.duel.p && p.res.duel.p.ability && p.res.duel.p.ability.v10);
    if (ten && o.over) return;                         // v10：這場打完了，不說「再播一次」
    var bySign = ten && ev.via === 'sign';             // 「簽名」籤翻的（他那一手照實出）：不說「看穿他」，也不記說過，下次真的看穿再說
    var d = p.res && p.res.duel, toast0 = !ten && !o.over && ev.give === 'again' ? EU('toast', { album: o.album || '', verb: o.verb || '' }) : '';
    var first = save.seen && !seenQ('encore') && !bySign ? (ten ? String(AT('first') || '').replace(/([AB]) 面/g, '$1\u00a0面') : EU('first')) || '' : '';   // 說出口了才記（這場剛好打完、換畫面了＝下次再說）
    if (ten && first && d) UI.encSay = { d: d, n: d.n | 0 };   // v12 T-8：下一手老闆要講這句，那一手就不出「第一次遇到」的小提示（v12Firsts）
    var t0 = Date.now(), alive = function () { return UI.screen === 'duel' && save.run && (!d || save.run.duel === d || (UI.duelLab && UI.duelLab.duel === d)); };
    var tipOn = function () { var b = D.querySelector('#tutTip .tut-tip'); return !!(b && !b.hidden); };
    var phase = function () { try { var X = DUEL(), g = X && X.debug && X.debug(); return g ? g.phase : null; } catch (_) { return null; } };
    //   小提示會一則接一則（收掉 400 ms 後下一則）：要安靜 600 ms 以上才算沒了；最多等 16 秒。等到的時候王牌／能力已經又用掉了＝吐司不出（字會是錯的）
    var chose = 0, quietAt = 0;                      // 換到挑牌（小提示只在挑牌時出：tutorial.js pumpTips）之後再等，看它有沒有排上來
    var still = function () { var q = d && d.p && d.p.enc; return !d || !q || q.state === 'hit'; };
    var go = function () {
      if (!alive()) return;
      var ph = phase(), now = Date.now(), late = now - t0 > 16000;
      if (!late && ph && ph !== 'choose' && ph !== 'over') { UI.timers.push(setTimeout(go, 150)); return; }
      if (!late && ph === 'choose' && !chose) { chose = now; quietAt = now; UI.timers.push(setTimeout(go, 350)); return; }
      if (tipOn()) quietAt = 0; else if (!quietAt) quietAt = now;
      if (!late && (!quietAt || now - quietAt < 600)) { UI.timers.push(setTimeout(go, 200)); return; }
      if (toast0 && still()) encToast(toast0);
      if (first) UI.timers.push(setTimeout(function () { if (!alive() || save.seen.encore) return; save.seen.encore = true; persist(); stageSay('o', first, ten ? 'owner a10s' : 'owner', 2800); }, toast0 ? 3200 : 0));
    };
    UI.timers.push(setTimeout(go, 200));
  }
  // 領獎畫面（戰利品列、舊的領獎面板）標題列下面一行金色小字「翻面留到下一位」：這一趟有留下來的翻面（run.encCarry）才有；停著、不另跳
  function encCarryHd(html) {
    var r = save.run;
    if (!r || !r.encCarry || ace10() || !encOn() || !EU('carry')) return html;   // v10：B 面一場算一場，不留到下一位（舊存檔留著的那份不寫、下一場開打就清掉）
    var tag = '<p class="lb-enccarry" data-tut="enc-carry">' + esc(EU('carry')) + '</p>';
    var k = html.indexOf('</div>');               // 第一個 </div>＝標題列 .hd 收尾
    return k >= 0 && /^<div class="hd">/.test(html) ? html.slice(0, k + 6) + tag + html.slice(k + 6) : tag + html;
  }

  // 結果行第一次觸發那句（SPEC-D §3.2；CONTRACT §2）：這一派第一次有被動或代價觸發的那手＝C.factions[派].first（記 save.seen.facFirst[派]）
  function facFirstLine(p, cl) {
    var d = p && p.res && p.res.duel, t = d && d.p && d.p.fac, D0 = facDef(t);
    if (!D0 || !D0.first || !cl || !cl.fac || !Object.keys(cl.fac).length || p.fakeRun || UI.tutReplay || hush('facFirst')) return null;
    if (!save.seen.facFirst || typeof save.seen.facFirst !== 'object' || Array.isArray(save.seen.facFirst)) save.seen.facFirst = {};
    if (save.seen.facFirst[t]) return null;
    save.seen.facFirst[t] = 1; persist();
    return D0.first;
  }
  // 對決頂欄的一字圖示（比／借／拆；SPEC-D §3.10）：有派別的對決才有；點了＝本派說明（facInfo）
  function facChipHTML(d) {
    var t = d && d.p && d.p.fac, D0 = facDef(t); if (!D0) return '';
    var ax = (C.aceAxis || {})[t] || '';
    return '<button type="button" class="ti fac ' + esc(ax) + '" data-a="fac" data-tut="fac" aria-label="' + esc(FU('infoTitle', { name: D0.name || '', icon: D0.icon || '' })) + '"><span class="fi">' + esc(D0.icon || '') + '</span></button>';
  }
  // 本派說明（對決中：彈窗，盤面 hold）：標題「經典流・比」、被動（黑）、代價（灰）、本派選項、這場第二招還剩幾（view(duel).fac.left）
  function facInfo(d) {
    var v = null; try { v = d ? E.view(d) : null; } catch (_) { v = null; }
    var f = v && v.fac, D0 = f && facDef(f.tier); if (!D0) return;
    var r = save.run, left = f.left || {}, rows = [];
    if (left.leech != null) rows.push(FU('leftLeech', { n: left.leech }));
    if (left.thorn != null) rows.push(FU('leftThorn', { n: left.thorn }));
    // 第 D 波棒三派樹：深耕這場記到幾手（view().fac.deep；沒樹沒有）、本派格先出的那幾項（run.fac.tal 的 start 節點）
    //   棒三審查：深耕跨場累積「記了 h／per 手」＋下一行說一手是什麼；這一趟帶著的派樹格（開局就會的本派選項列在本派選項那段）
    if (f.deep && FU('deepNow')) { rows.push(FU('deepNow', { name: facDeepName({ ace: f.tier }), h: f.deep.carry ? f.deep.acc | 0 : f.deep.hands | 0, per: f.deep.per | 0 }));
      var dh = (FAC().ui || {}).deepHow; if (dh && dh[f.deep.cell]) rows.push(dh[f.deep.cell]); }
    //   合併審查 F1：活店切磋那盤不是 run.duel（encStart 用 run 的拷貝開局），但本派選項、派樹照 run.fac 生效 → 同一位（duel.spar.pos＝r.pos）也列；深耕切磋不記（view 不給 deep）
    var own = !!(r && r.fac && d && (r.duel === d || (d.spar && d.spar.pos === r.pos)));
    var fst = own ? facStartNames(r) : [];
    if (fst.length) rows.push(FU('treeStart', { list: fst.join('、') }));
    var tm = own ? facTreeNames(r) : [];
    if (tm.length && FU('treeMine')) rows.push(FU('treeMine', { list: tm.join('、') }));
    var ax = (C.aceAxis || {})[f.tier] || '';
    // 審查 棒二：本派選項改掉代價（有人記得＝被剋不多扣、爆擊＝比星輸不多扣）→ 代價那行劃掉、標「已取消」（看這場的 fx，不是派別原文）；
    //   拿過的本派選項逐項列「名字：說明」（加多扣、回更多、每場第一次不扣…照實寫，不再只列名字）
    var fx = f.fx || {}, fx0 = D0.fx || {}, costOff = ['tieCost', 'counteredCost', 'loseCost'].some(function (k) { return fx0[k] > 0 && !(fx[k] > 0); });
    var mine = own ? (D0.picks || []).filter(function (x) { return x && ((r.fac.picks || {})[x.id] > 0); }) : null;
    var html = '<h2><span class="fi ' + esc(ax) + '">' + esc(D0.icon || '') + '</span>' + esc(FU('infoTitle', { name: D0.name || '', icon: D0.icon || '' })) + '</h2>' +
      (D0.tagline ? '<p class="fx-tag">' + facNw(D0.tagline) + '</p>' : '') +
      '<p class="fx-pas"><b>' + esc(FU('passive')) + '</b>' + facNw(D0.passive) + '</p>' +
      '<p class="fx-cost' + (costOff ? ' off' : '') + '"><b>' + esc(FU('cost')) + '</b>' + (costOff ? '<s>' + facNw(D0.cost) + '</s><em>' + esc(FU('costOff')) + '</em>' : facNw(D0.cost)) + '</p>' +
      (mine ? (mine.length ? '<div class="fx-mine"><b>' + esc(FU('pickTag')) + '</b><ul>' + mine.map(function (x) { return '<li><i>' + esc(x.name) + '</i>' + facNw(x.text) + '</li>'; }).join('') + '</ul></div>'
        : '<p class="fx-mine">' + esc(FU('mineNone')) + '</p>') : '') +
      rows.map(function (x) { return '<p class="fx-left">' + esc(x) + '</p>'; }).join('');
    sfx('tick');
    modal('facinfo', html);
  }

  // ======================================================================= 頂點卡純輔助卡試做（?apex=1；scratchpad v5/apextrial FRAME 第 7 節、CONTRACT）
  //   旗標只看網址（UI.apex），不存進存檔：同一份存檔不加旗標打開＝現行 7 星王牌。旗標關時這一段只有 cardVis／poolIds 會走（把試做的 42 張當作不存在）。
  //   v6 第 3 段（content C.assist.on＝出貨）：不加網址就是輔助牌（UI.apex）、?apex=0＝現行 7 星、?apex=1＝45 張試做（UI.apexTrial：收集、跳過序章鈕、試做章、tutNote）。
  //     出貨：每派兩張都擁有（挑王牌面板 .ship）、畫面字 C.assist.ui 蓋過 C.apexTrial.ui（AU）、王牌養成（save.aceXp、run.aceLvs、升級吐司、Lv 行）、開局 5 張（giftsFor）、
  //     規則卡第 6 行／頁尾、序章 O12／O14 張數句與 L6 小卡顯示時換（content 原句是店主句，不動）
  //   序章照舊（三張預設王牌 7 星教學）；序章打完、第 1 位開打前老闆說一句 → 挑王牌面板（三派 → 那派 15 張挑一張；每份存檔一次，save.seen.apexPick）；
  //   之後想換＝點老闆（同一個面板）。下一趟沿用（save.lastAceId，跟 save.lastAce 一樣）。
  function AX() { return (C && C.apexTrial) || null; }
  // 老闆送的那組（v6 第 3 段開局 5 張：content.gifts 四張＋C.assist.gift5；engine giftsOf）。重看教學照舊四張（tutorial.js replayBag）
  function giftsFor(t) { return (E.giftsOf ? E.giftsOf(C, t) : ((C.gifts || {})[t] || []).slice()) || []; }
  // v6 第 3 段「王牌＝輔助牌」出貨（content C.assist；scratchpad v6/s3）：UI.apex＝輔助牌模式（出貨預設，或 ?apex=1 試做）；UI.apexTrial＝?apex=1（45 張試做、收集、跳過序章鈕、試做章）。
  //   出貨模式的畫面字：C.assist.ui 有同名鍵就蓋過 C.apexTrial.ui（rule／intro／pickTitle）；試做照舊讀 C.apexTrial.ui
  function SX() { return (C && C.assist && C.assist.on === true) ? C.assist : null; }
  function assistShip() { return !!(UI.apex && !UI.apexTrial && SX()); }
  function XU(k, o) { var S = SX(); return fill(((S && S.ui) || {})[k] || '', o); }   // C.assist.ui（出貨的輔助牌字：Lv、被拿掉、封）
  function AU(k, o) { var U = (AX() && AX().ui) || {}, S = assistShip() ? (SX().ui || {}) : null; return fill((S && S[k] != null ? S[k] : U[k]) || '', o); }
  // 改版前打到一半的序章那一場（王牌還是丟 7 星、第 6 手的劇本不一樣）：那一場重打，其他都留著
  function half7(r) {
    if (!ace10() || !r || r.prologue !== 'pending' || !r.duel || (r.duel.p && r.duel.p.ability && r.duel.p.ability.v10)) return;
    r.duel = null; r.duelEnemy = null; if (posInt(r.hpIn)) r.hp = r.hpIn;
  }
  // v10 王牌融進牌桌（店主 2026-12-22；content C.v9.ace、engine ace9）：出貨的輔助牌模式才有（?apex=0／?apex=1／?v9=0＝照舊）
  function ace10() { return !!(assistShip() && typeof E.ace9 === 'function' && E.ace9(C)); }
  function AT(k, o) { var U = (C.v9 && C.v9.ace && C.v9.ace.ui) || {}; return fill(typeof U[k] === 'string' ? U[k] : '', o); }
  function P12T() { return (C.v9 && C.v9.ace && C.v9.ace.ui && C.v9.ace.ui.p) || {}; }                              // v12 P 線：序章與面板的新字（只在 ace10() 那一邊讀）
  function P12U(k, o) { var v = P12T()[k]; return fill(typeof v === 'string' ? v : '', o); }
  // 王牌會做什麼（挑王牌那頁的第二行）：聲望那一種寫白話、數字照引擎的 params；其他＝大封面上那句
  function aceDoes(A) {
    var d = (P12T().aceDoes || {})[A && A.op], P = (A && A.params) || {};
    if (!d) return (A && A.text) || '';
    return fill(d, { n: P.back && P.cap > P.n ? P12U('aceTo', { a: P.n, b: P.cap }) : P.n | 0 });
  }
  // 背包幾張：王牌也是背包裡的一張（店主 2026-12-22「還有九張專輯 但下面總是只有八格」：旁白數九張，底下就是九格、寫 9 張）
  function bagN(r) { return r && Array.isArray(r.bag) ? r.bag.length + (aceIdOf(r) ? 1 : 0) : 0; }
  function apexBoot() {
    UI.apexOnly = {};
    if (QS.v9 === '0' && C.v9 && C.v9.ace) C.v9.ace.on = false;   // ?v9=0：王牌也回到改版前那一套
    (C.apexTrialOnly || []).forEach(function (id) { UI.apexOnly[id] = true; });
    var can = !!AX() && typeof E.apexList === 'function' && typeof E.activateApex === 'function';
    UI.apexTrial = can && QS.apex === '1';
    if (UI.apexTrial && C.assist) C.assist.trial = true;   // ?apex=1：engine 照 C.apexTrial 每派 15 張（有翻面、要收集）
    UI.apex = UI.apexTrial || (can && !!SX() && QS.apex !== '0');   // 出貨（C.assist.on）不加網址＝輔助牌；?apex=0＝現行 7 星
    // 出貨模式：試做才有的 42 張裡，出貨名單那幾張（Exodus、高柳、Rallizes、Kollaps）照常看得到；其他照舊當作不存在
    if (assistShip()) TIERS.forEach(function (t) { ((SX().list || {})[t] || []).forEach(function (id) { delete UI.apexOnly[id]; }); });
    // 第 I 波修正輪：翻面開著時「王牌一場用一次」那兩則小提示換成寫了翻面例外的（C.encore.ui.tipAce／tipApex）
    if (encOn() && C.coachTips) { if (EU('tipAce')) C.coachTips.tip_ace = EU('tipAce'); }
    if (!UI.apex) return;
    // 一次性老闆小提示（tutorial.js 照 C.coachTips 找字）：旗標下多兩則（tip_apex、tip_apexMiss）；出貨模式再多兩則（tip_assistCut、tip_assistSeal）
    var tips = Object.assign({}, AX().tips || {}, assistShip() ? SX().tips || {} : {}); if (!C.coachTips) C.coachTips = {};
    Object.keys(tips).forEach(function (k) { if (!C.coachTips[k]) C.coachTips[k] = tips[k]; });
    if (encOn() && EU('tipApex') && !assistShip()) C.coachTips.tip_apex = EU('tipApex');   // 出貨的輔助牌 Lv1 不翻面：照 C.apexTrial 那句（不寫翻面例外）
    // 出貨：序章小卡 L6「王牌 7 星，一場用一次」序章後還留在規則卡「學會的規則」裡＝換成 C.assist.ui.tutL6（序章那場照舊 7 星，這句兩邊都對）
    if (assistShip() && XU('tutL6') && C.tutorial && C.tutorial.learned && C.tutorial.learned.L6) C.tutorial.learned.L6 = ace10() ? ((C.v9.ace.tut || {}).learned || {}).L6 || XU('tutL6') : XU('tutL6');
  }
  // v6 第 4 段（店主 11-28 第 4、5 條）：網址 ?trivia=0＝熟客冷知識關（C.trivia.on false：活店聊天＝第 3 段逐字）；?gear2=0＝新發燒配件關（C.gear2.on false：engine 拿不到、身上的不生效＝第 3 段逐字）。
  //   gear2 開著：一次性老闆小提示 tip_gearDebuff（第一次拿到削弱對手的配件；C.gear2.ui.tip）
  function s4Boot() {
    if (QS.trivia === '0' && C.trivia) C.trivia.on = false;
    if (QS.gear2 === '0' && C.gear2) C.gear2.on = false;
    if (g2On() && G2U('tip')) { if (!C.coachTips) C.coachTips = {}; C.coachTips.tip_gearDebuff = gearTipTx(); }
  }
  function gearTipTx() { return (ace10() && P12U('gearAuto')) || G2U('tip'); }   // v143：新牌桌改說「會自己整他」（監聽喇叭要等他唬人才作用，不是一開打）
  function g2On() { return !!(E && E.g2On ? E.g2On(C) : C && C.gear2 && C.gear2.on); }
  function G2U(k, o) { var U = (C && C.gear2 && C.gear2.ui) || {}; return U[k] ? fill(U[k], o) : ''; }
  // 開局 5 張（content C.assist.gift5；跟 ?apex 無關：engine newRun 照 content 給）：序章老闆那兩句的張數（O12「這四張」、O14「八張」）顯示時換成 C.assist.ui 那幾句。
  //   C.script 的原句是店主句（tools/owner-lines-v4.json），content 一字不動；換句要店主點頭（scratchpad v6/s3/ui.md）
  function giftBoot() {
    var S = SX(), U = (S && S.ui) || {};
    if (!S || !S.gift5 || giftsFor('hall').length !== 5 || !C.script) return;
    Object.keys(C.script).forEach(function (k) {
      (Array.isArray(C.script[k]) ? C.script[k] : []).forEach(function (b) {
        if (!b || typeof b !== 'object') return;
        if (b.id === 'O12') { if (U.giftSay) b.text = U.giftSay; if (U.giftPrompt) b.prompt = U.giftPrompt; if (U.giftButton) b.button = U.giftButton; }
        if (b.id === 'O14' && U.bagSay) b.text = U.bagSay;
      });
    });
  }
  // 這一趟帶的王牌（卡 id）：旗標下＝挑的那張（engine.apexAceId：沒挑過、舊存檔＝那派預設）；旗標關＝那派預設
  function aceIdOf(r) { return !r ? null : UI.apex ? E.apexAceId(r, C) : C.aces[r.ace]; }
  // 人在店裡就先把背包與王牌的小封面抓好：第 1 手台上一開就有圖。以前第 1 手才開始抓，手機網路慢的時候最右邊那張會先空白一大塊（唱片有一半的封面在 Cover Art Archive，它的轉址不能快取，每次重抓至少 0.6 秒）。
  //   第 2 手以後 duel.js handStart 本來就會留；只在新牌桌
  function warmBag() {
    var r = save && save.run, DU = window.DipLabDuel; if (!r || !ace10() || !DU || !DU.warm || !Array.isArray(r.bag)) return;
    setTimeout(function () { if (save.run === r) DU.warm(r.bag.concat([aceIdOf(r)]).map(function (id) { return id && card(id); }).filter(Boolean)); }, 600);
  }
  // 那派沒挑過時帶哪張：輔助牌模式＝engine 的預設（出貨＝名單第 1 張，異端是 Rallizes；試做＝C.aces）；7 星＝C.aces
  function aceDefault(t) { return UI.apex && TIERS.indexOf(t) >= 0 ? E.apexAceId({ ace: t }, C) : C.aces[t]; }
  // v6 第 3 段王牌養成（出貨模式；content C.assist.grow，engine aceGrowView／aceGain／setAceLv）：立功表存在 save.aceXp {卡 id: 次數}（舊存檔沒有＝每張 Lv1）。
  //   這一趟的等級＝run.aceLvs（開局照 save.aceXp 算、立功當下升級＝下一場起生效）；面板、唱片資訊照 save.aceXp（兩個一致：升級那一下兩邊一起改）
  function growOn() { return assistShip() && !!SX().grow && typeof E.aceGrowView === 'function' && typeof E.aceGain === 'function'; }
  // v10：王牌不再有等級（每一張一開始就會翻面、同一條規則）——立功次數照記（第二張怎麼拿看它），「Lv」「立功」「翻面加成」一個字都不出
  function growShow() { return growOn() && !ace10(); }
  // v10 同一派的第二張王牌：用過王牌又打贏 C.v9.ace.need2 場（save.aceXp，那一派每一張加起來）老闆就給；已經有過的（用過、帶著、改版前就能挑的）不收回
  function T2() { return (C.v9 && C.v9.ace && C.v9.ace.ui && C.v9.ace.ui.two) || {}; }
  function ace2nd(t) { var L = ((C.v9 && C.v9.ace && C.v9.ace.list) || {})[t] || []; return L[1] && card(L[1]) ? L[1] : null; }
  function aceWins(t, sv) { var X = ((sv || save) || {}).aceXp || {}, n = 0; Object.keys(X).forEach(function (id) { if (E.tierOfApex(C, id) === t) n += X[id] | 0; }); return n; }
  function ace2Left(t, sv) {                          // 還差幾場；0＝已經有了（或這一派沒有第二張）
    sv = sv || save; var id = ace10() ? ace2nd(t) : null; if (!id || !sv) return 0;
    var S0 = sv.seen || {};
    if ((S0.ace2 && S0.ace2[t]) || ((sv.aceXp || {})[id] | 0) > 0 || sv.lastAceId === id || (sv.run && sv.run.aceId === id)) return 0;
    return Math.max(0, (C.v9.ace.need2 | 0) - aceWins(t, sv));
  }
  // 改版前就玩過的存檔（挑過「這派的王牌有兩張」那個面板）：解鎖的派兩張都留著。每份存檔只看一次
  function ace2Keep(sv) {
    if (!sv || !ace10()) return;
    if (!sv.seen) sv.seen = {};
    if (sv.seen.ace10) return;
    sv.seen.ace10 = true;
    if (sv.seen.apexPick) { sv.seen.ace2 = sv.seen.ace2 || {}; unlockedNow(sv).forEach(function (t) { if (ace2nd(t)) sv.seen.ace2[t] = 1; }); }
    // 舊存檔沒寫帶哪張＝那一派以前的第一張；異端流的第一張換人了（'77 Live → Filth）：把以前那張寫進去，不然打到一半、或再挑戰一趟，王牌會默默變成另一張
    var old1 = function (t) { var a = ((C.assist || {}).list || {})[t], b = C.v9.ace.list[t]; return a && b && a[0] && a[0] !== b[0] && (C.v9.ace.keep || []).indexOf(a[0]) >= 0 ? a[0] : null; };
    var r0 = sv.run, k0 = r0 && r0.prologue !== 'pending' && !r0.aceId ? old1(r0.ace) : null, k1 = sv.seen.apexPick && !sv.lastAceId ? old1(sv.lastAce) : null;
    if (k0) r0.aceId = k0;
    if (k1) sv.lastAceId = k1;
    var kp = (C.v9.ace.keep || []).filter(function (id) { return id === (r0 && r0.aceId) || id === sv.lastAceId; })[0]; if (kp) sv.seen.aceKeep = kp;   // 以前帶的那張退出名單了：挑王牌時照樣看得到、換走了也換得回來
  }
  // 挑王牌面板那一派列哪幾張：名單上的兩張，加上這份存檔以前帶過、退出名單的那張（C.v9.ace.keep）
  function aceListOf(t) {
    var L = E.apexList(C, t), k = ace10() ? (save.seen && save.seen.aceKeep) || null : null, r = save.run;
    if (ace10() && !k && r && (C.v9.ace.keep || []).indexOf(r.aceId) >= 0) k = r.aceId;
    if (!k || E.tierOfApex(C, k) !== t || L.some(function (x) { return x && x.card === k; }) || !card(k)) return L;
    var A = E.abilityOf(C, k); return A ? L.concat([Object.assign({}, A, { card: k })]) : L;
  }
  // 剛好湊滿那一場：記下來，回到來客畫面老闆才給（ace2Say）
  function ace2Won(t, before) { if (!(before > 0) || ace2Left(t) > 0) return; if (!save.seen.ace2) save.seen.ace2 = {}; save.seen.ace2[t] = 1; save.seen.ace2Say = t; }
  function ace2Say(r) {
    var t = save.seen && save.seen.ace2Say, id = t && ace10() ? ace2nd(t) : null;
    if (!t || UI.auto || flowT('ace2Say')) return 0;               // v143 S-11：新牌桌由 flowNight 排隊講（一位一則、旁邊放小封面）
    if (!id) { delete save.seen.ace2Say; persist(); return 0; }
    shelfAdd(id); shelfOwn(id, 'gift'); persist();
    // 收攤、領獎剛回來時頂欄下面常有兩三顆吐司：等它們收掉再說（最多等 6 秒），不然這一顆會壓到老闆的泡泡。真的說了才拿掉記號（還沒說就走掉＝下一次來客畫面再說）
    (function go1(n) {
      if (UI.screen !== 'night' || save.run !== r || !save.seen.ace2Say) return;
      if (n < 24 && (qs('.lb-toast:not(.out)', app()) || fSayTill() > Date.now())) { if (!UI.oSayEl) UI.oSayTill = Math.max(UI.oSayTill || 0, Date.now() + 700); later(function () { go1(n + 1); }, 250); return; }   // 等的時候先佔住：走到對戰台的客人等老闆講完才開口（tableIntro 看 sayTill）
      delete save.seen.ace2Say; persist();
      stg('emote', 'o', 'excl', 2200); var sayEl = stageSay('o', String(T2().say || '').replace(/^「|」$/g, ''), 'owner', 4200);
      later(function () {                                          // 吐司晚 0.7 秒：剛回到店裡那半秒鏡頭還在移，老闆的泡泡跟著往下走，太早量會疊在一起
        if (UI.screen !== 'night' || save.run !== r) return;
        toast(fill(T2().got || '', { album: card(id).album }), 'gold long');
        var t = qsa('.lb-toast.gold.long:not(.out)', app()).pop(); if (!t || !sayEl || !sayEl.isConnected) return;
        var A = sayEl.getBoundingClientRect(), B = t.getBoundingClientRect();      // 還是疊到（矮螢幕、泡泡離頂欄近）＝吐司移到泡泡下面
        if (A.width && B.bottom > A.top - 4 && B.top < A.bottom + 4) t.style.top = Math.round(A.bottom + 14 - app().getBoundingClientRect().top) + 'px';
      }, 700);
    })(0);
    return 3000;
  }
  function runAceLv(r, id) { var L = r && r.aceLvs, v = L && id ? L[id] | 0 : 0; return v > 1 ? v : 1; }
  function aceGrowOf(id) { if (!growOn() || !id || !card(id)) return null; try { var V = v7a4(), xp = ((save && save.aceXp) || {})[id] | 0; return V ? E.aceGrowView(C, id, xp, V) : E.aceGrowView(C, id, xp); } catch (_) { return null; } }   // v7 a4 的一趟：第四個參數＝這一趟的快照（下一級寫「翻面加成變成 n」，不寫「學會翻面」）
  // 「立功 12／40，下一級：翻面加成變成 2」／最高級「王牌已經是最高級。」；沒有養成＝''
  // 能力的時機小字：封幾手的（seal params.n；出貨 Exodus）寫 C.assist.ui.tmNext「下一手」，其他照 C.apexTrial.ui.timing（這手／整場／留著）
  function tmName(A, TM) { return A && A.op === 'seal' && A.params && A.params.n > 0 && assistShip() && XU('tmNext') ? XU('tmNext') : ((TM || {})[A && A.timing] || ''); }
  function lvBadgeHTML(id) { var G = growShow() ? aceGrowOf(id) : null; return G && G.lv > 1 ? '<span class="lvb">' + esc(XU('lv', { n: G.lv })) + '</span>' : ''; }
  function aceLvLine(id) {
    var G = growShow() ? aceGrowOf(id) : null; if (!G) return '';
    if (G.max) return XU('lvMax');
    var t = G.nextKind === 'encN' ? XU('lvEncN', { n: G.nextN }) : G.nextKind === 'encore' ? XU('lvEnc') : (G.nextText || '');
    return XU('lvLine', { xp: G.xp, next: G.next, text: t });
  }
  // finishFight 回 out.aceXp（1＝這張王牌有發動、這場打贏）→ 記進存檔；升級＝這一趟馬上換等級（下一場起）＋回 {album, lv, text} 給吐司
  function aceXpGain(r, duel, n) {
    if (!growOn() || !r || !(n > 0)) return null;
    var id = (duel && duel.p && duel.p.ace && duel.p.ace.id) || aceIdOf(r), g = null;
    try { g = E.aceGain(C, save.aceXp || {}, id, n); } catch (e) { console.error(e); return null; }
    if (!g || !g.id) return null;
    save.aceXp = g.xp;
    if (!g.up || ace10()) return null;
    try { E.setAceLv(r, C, g.id, g.lv); } catch (e) { console.error(e); }
    var A = g.ability || {}, nx = A.encore && g.lv === 2 ? XU('lvEnc') : A.encore && A.encore.n > 1 ? XU('lvEncN', { n: A.encore.n }) : (A.text || '');
    // v7 a4 的一趟：升級吐司寫的跟面板「下一級：…」同一句（Lv1 本來就會翻面，升 Lv2 不是「學會翻面」）
    var V7g = v7a4(); if (V7g) { try { var Gb = E.aceGrowView(C, g.id, g.before | 0, V7g); if (Gb) nx = Gb.nextKind === 'encN' ? XU('lvEncN', { n: Gb.nextN }) : Gb.nextKind === 'encore' ? XU('lvEnc') : (Gb.nextText || nx); } catch (e) { console.error(e); } }
    tlog('apex', 'lvUp', { id: g.id, lv: g.lv, xp: g.after });
    return { id: g.id, album: (card(g.id) || {}).album || '', lv: g.lv, text: nx };
  }
  // 旗標關時，只有試做才用到的 42 張（C.apexTrialOnly）當作不存在：唱片櫃「認識過 m／N」、依專輯名找卡、給主站的卡池（CONTRACT 第 8 節）
  function cardVis(id) { return !!card(id) && (UI.apex || !(UI.apexOnly && UI.apexOnly[id])); }
  function poolIds() { return Object.keys(C.cards).filter(cardVis); }
  function apexPickOk(tier, id) { return !!id && TIERS.indexOf(tier) >= 0 && (E.apexList(C, tier).some(function (x) { return x && x.card === id; }) || (ace10() && E.apexAceId({ ace: tier, aceId: id }, C) === id)); }   // v10：退出名單、但帶過的那張（C.v9.ace.keep）照樣能帶
  function lastAceIdFor(tier) { return apexPickOk(tier, save.lastAceId) && (apexOwnedNow().indexOf(save.lastAceId) >= 0 || (ace10() && ((C.v9.ace.keep || []).indexOf(save.lastAceId) >= 0))) ? save.lastAceId : null; }   // 解鎖制：要擁有（只認識的不算）
  // 挑王牌面板（FRAME 7.2）：標題＋「頂點卡試做」小字 → 三派分頁 → 那派 15 張封面 5×3（角上小字：這手／整場／留著）→ 藝人《專輯》／能力名・時機：說明 →「就這張」
  //   點封面＝選；按住封面＝唱片資訊（多一塊「王牌能力」）。切到別派＝換流派：下面多一行灰字「老闆送的那幾張也跟著換」。
  //   o：{tier, aceId, canSwitch, open, owned}；回 {tier, aceId}
  //   解鎖制（店主 11-16）：o.open＝能切的派（鎖住的分頁上鎖、點了只說明）、o.owned＝收到的頂點卡（沒收到的灰掉＋鎖頭，點了寫「還沒收到：打倒傳說藏家收集」、不能選）；
  //   分頁裡第二行「已收 n／15」。沒給＝舊行為（三派、15 張都能挑）
  //   審查 11-16：沒點別的時候，這派有沒收到的（或有鎖住的派）＝灰字那行寫「有鎖的還沒收到：打倒傳說藏家收集」（原本要先點一張鎖住的才看得到）；
  //   點了沒收到的那張（說明換成那張）＝大鈕寫「還是帶《選中那張》」（按下去帶的是選中那張，不是說明裡那張）；
  //   分頁兩行的 class 用 cnt2（原本的 two 撞到 .lb-sheet .two 的通用規則 display:flex;gap:8px，字頂出框線）
  function apexPickPanel(o) {
    o = o || {};
    return new Promise(function (res) {
      var defOf = aceDefault;                            // 出貨：名單第 1 張＝這派預設（異端＝Rallizes，不是 C.aces 的 Filth）
      var t0 = TIERS.indexOf(o.tier) >= 0 ? o.tier : 'hall', id0 = apexPickOk(t0, o.aceId) ? o.aceId : defOf(t0);
      var tier = t0, sel = id0, peek = null, TM = (AX().ui && AX().ui.timing) || {};
      var open = Array.isArray(o.open) && o.open.length ? o.open.slice() : TIERS.slice(); if (open.indexOf(t0) < 0) open.push(t0);
      var owned = Array.isArray(o.owned) ? o.owned.slice() : null;
      var has = function (id) { return !owned || owned.indexOf(id) >= 0 || id === id0 || (ace10() && (C.v9.ace.keep || []).indexOf(id) >= 0); };
      var ten = ace10(), left = function () { return ten ? ace2Left(tier) : 0; };
      var tabs = o.canSwitch === false ? [t0] : TIERS;
      var ship = assistShip();                           // v6 第 3 段出貨：每派兩張、都擁有（不寫「已收」、沒有試做章）；說明多第三行＝王牌養成（立功幾次、下一級）
      var html = '<div class="hd"><h3>' + esc(ten ? AT('swapTitle') : AU('pickTitle')) + '</h3>' + (ship ? '' : '<span class="apx-tag">' + esc(AU('tag')) + '</span>') + '</div>' +
        '<div class="apx-tabs" role="tablist"' + (ten && tabs.length < 2 ? ' hidden' : '') + '>' + tabs.map(function (t) {
          var lk = open.indexOf(t) < 0, all = aceListOf(t).filter(function (x) { return x && card(x.card); });
          var cnt = owned && !lk && !ship ? '<span class="tc">' + esc(AU('got', { n: all.filter(function (x) { return has(x.card); }).length, total: all.length })) + '</span>' : '';   // 這派收了幾張
          return '<button type="button" class="key' + (lk ? ' locked' : '') + (cnt ? ' cnt2' : '') + '" role="tab" data-tab="' + t + '"' + (lk ? ' aria-disabled="true"' : '') + '><span class="tn">' + (lk ? lockIcon(11) : '') + esc(C.aceTitle[t]) + '</span>' + cnt + '</button>';
        }).join('') + '</div>' +
        '<div class="apx-grid" role="listbox"></div><p class="note detail apx-det"></p>' + (ship && growShow() ? '<p class="note apx-lv"></p>' : '') + (encOn() ? '<p class="note apx-enc" data-tut="enc-pick" role="button" tabindex="0"></p>' : '') + '<p class="note apx-sw" hidden>' + esc(ten ? AT('swapTier') : TU('aceSwapSub')) + '</p>' +
        '<div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok"></button></div>';
      var s = sheet(html, 'apxpick' + (owned && !ship ? ' unl' : '') + (ship ? ' ship' : '') + (ten ? ' ten' : ''));
      var grid = qs('.apx-grid', s), det = qs('.apx-det', s), sw = qs('.apx-sw', s), okb = qs('[data-a=ok]', s), encP = qs('.apx-enc', s), lvP = qs('.apx-lv', s);   // encP：第 I 波翻面那行；lvP：王牌養成那行
      // 第 D 波棒二（?fac=1&apex=1 同開；SPEC-D §6-3）：帶派別的 run＝照「三家換一格」換過的能力（時機、說明）；沒有 run.fac＝abilityOf 逐字照舊
      var abOf = function (cid) { var r0 = save.run; if (ship) { var G0 = aceGrowOf(cid); return aceAbOf(cid, G0 ? G0.lv : 1); } return (r0 && r0.fac && E.apexAbilityOf ? E.apexAbilityOf(C, cid, r0) : E.abilityOf(C, cid)) || null; };   // 出貨：照養成等級（Lv2 起有翻面）
      if (okb) try { okb.focus({ preventScroll: true }); } catch (_) {}
      function renderGrid() {
        var L0 = aceListOf(tier); grid.classList.toggle('n3', L0.length > 2);
        grid.innerHTML = L0.map(function (x) {
          var c = card(x.card); if (!c) return '';
          var mine = has(c.id), xs = save.run && save.run.fac ? abOf(c.id) : null; if (xs) x = xs;   // 第 D 波棒二：換過的時機（角上小字）
          return '<button type="button" class="apx-c' + (mine ? '' : ' unowned') + '" role="option" data-cid="' + esc(c.id) + '" data-ab="' + esc(x.id) + '"' + (mine ? '' : ' aria-disabled="true"') +
            ' aria-label="' + esc(c.artist + '《' + c.album + '》：' + x.name + (mine ? '' : '（' + AU('notYet') + '）')) + '">' +
            coverHTML(c, { info: false, badge: false }) + (mine ? '' : '<span class="lockov" aria-hidden="true">' + lockIcon(16) + '</span>') + (ten ? '' : '<span class="tm ' + esc(x.timing) + '">' + esc(tmName(x, TM)) + '</span>') +
            (ship ? lvBadgeHTML(c.id) + '<span class="nm">' + esc((ten && x.short) || x.name) + '</span>' : '') + '</button>';   // 出貨：兩張大一點，封面下寫能力名；Lv2 起左上角標
        }).join('');
      }
      // 這派有沒收到的、或有鎖住的派（灰字那行的「有鎖的還沒收到」）；大鈕裡的專輯名太長就截（鈕一行放得下）
      function anyLocked() { return !!owned && (tabs.some(function (t) { return open.indexOf(t) < 0; }) || E.apexList(C, tier).some(function (x) { return x && card(x.card) && !has(x.card); })); }
      // 留著型：說明本來就以「留著：」開頭，pickLine 又帶時機「留著」→ 去掉說明開頭那個（第 I 波修正輪）
      function holdText(A) { var t = String(A.text || ''), h = (TM.hold || '') + '：'; return A.timing === 'hold' && h.length > 1 && t.indexOf(h) === 0 ? t.slice(h.length) : t; }
      function shortAlbum(a) { a = String(a || ''); return a.length > 14 ? a.slice(0, 13) + '…' : a; }
      function mark() {
        qsa('.apx-tabs [data-tab]', s).forEach(function (b) { var on = b.getAttribute('data-tab') === tier; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
        qsa('.apx-c', grid).forEach(function (b) { var id = b.getAttribute('data-cid'), on = id === sel; b.classList.toggle('sel', on); b.classList.toggle('peek', id === peek); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
        // 說明＝選中的那張；點了沒收到的那張＝那張（能力照寫，知道在收什麼）。怎麼拿／怎麼解鎖寫在換派灰字那一行（位置本來就留著，面板不長高）
        var pk = peek && peek.indexOf('tab:') === 0 ? peek.slice(4) : null, cid = peek && !pk ? peek : sel, c = card(cid) || {}, A = abOf(cid) || {};
        det.innerHTML = '<span class="ar">' + esc((c.artist || '') + '《' + (c.album || '') + '》') + '</span>' +
          '<span class="ab">' + esc(ten ? AT('pickAb', { name: '\u0001', text: A.text || '' }) : AU('pickLine', { name: '\u0001', timing: tmName(A, TM), text: holdText(A) })).replace('\u0001', '<b>' + esc(A.name || '') + '</b>') +
          (A.swapped ? '<small class="fx-swp">' + esc(FU('swapped')) + '</small>' : '') + '</span>';   // 第 D 波棒二：換過能力的那張補一行小字
        if (encP) { encP.textContent = ten ? AT(A.op === 'reveal' && !((E.ace9(C) || {}).flip || {}).open ? 'flipOpen' : 'flip') : apexEncLine(A); encP.classList.remove('full'); }   // 第 I 波翻面：一行（太長截斷，點了看全文）
        if (lvP) { var G1 = aceGrowOf(cid); lvP.innerHTML = G1 ? '<b class="lv">' + esc(XU('lvNow', { n: G1.lv })) + '</b>' + esc(aceLvLine(cid)) : ''; }   // 王牌 Lv1　立功 3／10，下一級：學會翻面
        if (peek) { sw.innerHTML = lockIcon(11) + esc(pk ? TU('aceLockedNote', tierVars(pk)) : ten ? fill(T2().left || '', { n: left() }) : AU('notYet') + '：' + AU('lockCard')); sw.classList.add('lockt'); sw.classList.remove('soft'); sw.hidden = false; }
        else if (tier === t0 && (ten ? left() > 0 : anyLocked())) { sw.innerHTML = lockIcon(11) + esc(ten ? fill(T2().left || '', { n: left() }) : AU('lockNote')); sw.classList.add('lockt'); sw.classList.add('soft'); sw.hidden = false; }
        else if (ten && o.later && T2().later) { sw.textContent = T2().later; sw.classList.remove('lockt'); sw.classList.add('soft'); sw.hidden = false; }   // 開門之後只換同一派那張：想換派＝下一趟
        else { sw.textContent = ten ? AT('swapTier') : TU('aceSwapSub'); sw.classList.remove('lockt'); sw.classList.remove('soft'); sw.hidden = tier === t0; }
        okb.textContent = peek && !pk ? AU('pickKeep', { album: shortAlbum((card(sel) || {}).album) }) : ten ? AT(tier === t0 && sel === id0 ? 'swapSame' : 'swapGo') : tier === t0 && sel === id0 ? AU('pickSame') : AU('pickGo');
      }
      // 15 張封面比一般面板高：full 鏡頭讓不出那麼多（舞台最矮約 234 px；390×664 會差 18 px 要捲）＝收成對決那條，面板照內容高，不用捲。
      //   說明三行、換派灰字一行的高在 CSS 先留好（點別張、切分頁不長高）；萬一還是比面板高（字型沒載到、字很長），再量一次讓高（審查 11-16：原本只在打開時量一次）
      function fit() {
        roomForSheet(s);
        var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, nat = Math.ceil(naturalH(s) + 4);
        if (UI.camName !== 'strip' && vh - 32 - nat < 240) cam('strip', 'reward', 380, null, nat);
      }
      function refit() { if (s.parentNode && s.scrollHeight > s.clientHeight + 1) fit(); }
      renderGrid(); mark();
      fit();
      // 按住封面＝唱片資訊（放開的那一下不算「選」）
      var lp = null, swallow = false;
      var lpOff = function () { if (lp) { clearTimeout(lp.h); lp = null; } };
      grid.addEventListener('pointerdown', function (e) {
        swallow = false; lpOff();
        var b = e.target.closest && e.target.closest('.apx-c'); if (!b || (e.button != null && e.button > 0)) return;
        var me = lp = { x: e.clientX, y: e.clientY, h: setTimeout(function () { if (lp !== me) return; lp = null; swallow = true; sfx('tick'); info(b.getAttribute('data-cid'), { from: 'apexPick' }); }, 450) };
      });
      grid.addEventListener('pointermove', function (e) { if (lp && (Math.abs(e.clientX - lp.x) > 10 || Math.abs(e.clientY - lp.y) > 10)) lpOff(); });
      ['pointerup', 'pointercancel'].forEach(function (k) { grid.addEventListener(k, lpOff); });
      grid.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      var done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var tb = e.target.closest && e.target.closest('[data-tab]');
        if (tb) {
          var t = tb.getAttribute('data-tab');
          if (open.indexOf(t) < 0) { peek = 'tab:' + t; sfx('tick'); mark(); refit(); return; }   // 鎖住的派：不切，說明怎麼解鎖
          if (t === tier) { if (peek) { peek = null; mark(); } return; }
          tier = t; peek = null; sel = t === t0 ? id0 : defOf(t); sfx('select'); renderGrid(); mark(); refit(); return;
        }
        var cb = e.target.closest && e.target.closest('.apx-c');
        if (cb) {
          if (swallow) { swallow = false; return; }
          var id = cb.getAttribute('data-cid');
          if (!has(id)) { peek = id; sfx('tick'); mark(); refit(); return; }                        // 沒收到的：不選，說明怎麼拿
          if (id === sel && !peek) return;
          sel = id; peek = null; sfx('select'); mark(); refit(); return;
        }
        if (encP && e.target.closest && e.target.closest('.apx-enc')) { encP.classList.toggle('full'); refit(); return; }   // 第 I 波翻面那行：截斷的點了看全文
        if (e.target.closest && e.target.closest('[data-a=ok]')) { done = true; lpOff(); sfx('select'); closeSheet(s); res({ tier: tier, aceId: sel }); }
      });
      autoAct(function () {
        var want = UI.auto && UI.auto.apexId;
        if (want && want !== sel) { var wt = TIERS.filter(function (t) { return apexPickOk(t, want); })[0]; if (wt && wt !== tier) { var tb0 = qs('[data-tab="' + wt + '"]', s); if (tb0) tb0.click(); } var b0 = qs('.apx-c[data-cid="' + cssEsc(want) + '"]', s); if (b0) b0.click(); }
        var b = qs('[data-a=ok]', s); if (b) b.click();
      }, 260);
    });
  }
  // ---- v7 C3 開局帶一件配件（PLAN §1-j、裁定 20、30；RULINGS 4；CRITIQUE B2）----
  //   r.carryAsk＝這一趟開局可以挑的那幾件（createRun 記的；畫面自己的欄位，引擎不讀）。還在第 1 位開打前（E.canSwitchAce）才問；問過、或已經開打＝拿掉這一欄。
  //   面板沿用挑王牌面板的殼（.lb-sheet.apxpick.ship.v7carry）：標題老闆口吻、每列一件（名字與說明讀 relicOf＝E.relicInfo 的 v7 版）、預設選第一件、小字照實寫「沒挑的不會留著。」、
  //   鈕「就帶這件」→ E.carrySet（重算身上的配件與這一輪櫃檯）。沒挑的那幾件這一趟不帶，存檔也不留（save.relics＝這一趟身上的，doChoose／一趟結束照舊那一行）
  // 身上的配件留給下一趟挑：三件；側袋不佔位子＝有它就是四件（新牌桌。原本只存前三件，最後買的那件下一趟連挑都沒得挑；v143 試玩）
  function keepRel(r) { return v9r(r, 'duel.board') && E.carryBase ? E.carryBase(C, r.relics, true) : r.relics.slice(0, 3); }
  function carryDue(r) { return !!(r && Array.isArray(r.carryAsk) && r.carryAsk.length > 1 && v7r(r, 'c3') && typeof E.carrySet === 'function' && E.canSwitchAce(r, C)); }
  function carryPanel(r, list) {
    return new Promise(function (res) {
      var sel = list.indexOf(r.relics[0]) >= 0 ? r.relics[0] : list[0];
      var html = '<div class="hd"><h3>「' + esc(V7U('relicCarryAsk')) + '」</h3></div><div class="lb-opts" role="listbox" aria-label="' + esc(V7U('relicCarryAsk')) + '">' +
        list.map(function (id) {
          var R = relicOf(id) || {};
          return '<button type="button" class="lb-relic static key' + gd12() + '" role="option" data-r="' + esc(id) + '"><span class="pix">' + relicIcon(id, 30) + '</span><span class="tx"><span class="nm">' + esc(R.name || id) + '</span><span class="ds">' + ds12(R.desc || '') + '</span></span><span class="ck" aria-hidden="true">✓</span></button>';
        }).join('') + '</div><p class="note">' + esc(V7U('carryNote')) + '</p>' +
        '<div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok">' + esc(V7U('carryGo')) + '</button></div>';
      var s = sheet(html, 'apxpick ship v7carry');
      var mark = function () { qsa('.lb-relic', s).forEach(function (b) { var on = b.getAttribute('data-r') === sel; b.classList.toggle('sel', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); };
      mark(); roomForSheet(s);
      var okb = qs('[data-a=ok]', s); if (okb) try { okb.focus({ preventScroll: true }); } catch (_) {}
      var done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var b = e.target.closest && e.target.closest('.lb-relic[data-r]');
        if (b) { var id = b.getAttribute('data-r'); if (id !== sel) { sel = id; sfx('select'); mark(); } return; }
        if (e.target.closest && e.target.closest('[data-a=ok]')) { done = true; sfx('select'); closeSheet(s); res(sel); }
      });
      autoAct(function () { var b0 = qs('[data-a=ok]', s); if (b0) b0.click(); }, 260);
    });
  }
  // 來客畫面一進來就開（SCREENS.night；挑王牌面板關掉重畫的那一次也是從這裡進來）。剛換完王牌＝老闆那句與吐司還在：等它們收掉再開（不疊）
  function carryFlow(r) {
    if (UI.going || !carryDue(r)) return;
    UI.going = true;
    later(function () {
      if (UI.screen !== 'night' || save.run !== r) { UI.going = false; return; }
      var busy = !!(qs('.lb-toast:not(.out)', app()) || qs('.ds-say.owner', D));
      later(function () {
        if (UI.screen !== 'night' || save.run !== r || !carryDue(r)) { UI.going = false; return; }
        carryPanel(r, r.carryAsk.slice()).then(function (id) {
          var res = null; try { res = E.carrySet(r, C, r.carryAsk, id); } catch (e) { console.error(e); }
          if (!res || !res.ok) console.warn('carrySet error', res && res.error, id);
          delete r.carryAsk;
          save.relics = keepRel(r);          // 跟 doChoose 同一行：存檔只留這一趟身上的（面板小字「沒挑的不會留著。」）
          tlog('v7', 'carry', { id: id, ok: !!(res && res.ok) });
          persist();
          UI.going = false;
          if (save.run !== r || UI.screen !== 'night') return;
          UI.keepP = true; go('night');              // 重畫來客畫面：底欄出現帶的那一件；第一次來客的提示、店內通知照常排
        });
      }, busy ? 2700 + 450 * speed() : 240);
    }, 40);
  }
  // 換王牌（旗標下；點老闆、或第一次開旗標時自動跳）：同一派換另一張＝只換王牌（送的四張不動）；換派＝送的四張跟著換（engine.switchAce）。
  //   挑的那張記成「認識」（頂點卡只展示）；下一趟沿用（save.lastAce／lastAceId）
  function apexSwapFlow(first) {
    var r = save.run, mid = !!r && ace10() && !E.canSwitchAce(r, C) && E.canSwapAce(r, C);   // mid（v10）：兩位客人之間，只換同一派那張
    if (!r || UI.going || (!mid && !E.canSwitchAce(r, C))) return;
    UI.going = true;
    var fromT = r.ace, fromId = aceIdOf(r), ch = choicesOf(r);
    apexPickPanel({ tier: fromT, aceId: fromId, open: mid ? [fromT] : ch.tiers, owned: ch.apex, canSwitch: mid || (ace10() && ch.tiers.length < 2) ? false : undefined, later: mid && ch.tiers.length > 1 }).then(function (pick) {   // 解鎖制：鎖住的派、沒收到的頂點卡上鎖（engine.aceChoices）
      UI.going = false;
      if (save.run !== r || UI.screen !== 'night') return;
      var res = pick && (pick.tier !== fromT || pick.aceId !== fromId) ? (ace10() && pick.tier === fromT ? E.swapAce(r, C, pick.aceId) : E.switchAce(r, C, pick.tier, Object.assign({ aceId: pick.aceId }, facTalFor(r, pick.tier)))) : null;
      var ok = !!(res && res.ok), lockedErr = !!(res && !res.ok && (res.error === 'locked' || res.error === 'notOwned'));
      if (ok) {
        save.lastAce = r.ace;
        if (r.ace !== fromT) giftsFor(r.ace).forEach(function (id) { shelfOwn(id, 'gift'); });
        var got = runGot(r);
        res.effects.forEach(function (f) { var k = f.loseCard ? got.indexOf(f.loseCard) : -1; if (k >= 0) got.splice(k, 1); if (f.gainCard) gotCard(r, f.gainCard); });
      }
      save.lastAceId = aceIdOf(r);
      shelfAdd(save.lastAceId);
      persist();
      UI.keepP = true; UI.quietNight = true; go('night');   // 重畫來客畫面：這一次不排第一次來客的提示（第一次挑王牌時改到下面，等老闆那句、吐司收掉再出）
      if (ok) {
        stageSay('o', line(r.ace !== fromT ? 'aceDone' : 'aceKeep'), 'owner', 2600);
        toast(TU('aceSwapped', { album: (card(save.lastAceId) || {}).album || '' }));
      } else if (lockedErr) stageSay('o', line('aceLockedSay'), 'owner', 2600);   // 畫面已經擋了（保險）
      else if (!first) stageSay('o', line('aceSame'), 'owner', 2600);
      // 第一次挑王牌（序章剛打完的新玩家）：第一次來客的教學泡泡晚一點出——原本三則訊息（吐司、老闆、教學）疊在一起（審查 11-16）
      if (first && !save.seen.night && !UI.auto) later(function () {
        if (UI.screen !== 'night' || save.seen.night || save.run !== r || qs(':scope > .lb-sheet', UI.panel)) return;
        try { nightFirst(r); } catch (e) { console.error(e); }
      }, ok ? 2900 + 450 * speed() : 700);   // 老闆那句 2600／吐司 1900（照速度縮）＋吐司淡出 400 ms（不縮）都收掉之後
    });
  }
  // 序章打完（或舊存檔第一次開旗標）、第 1 位開打前：老闆先說一句，再跳挑王牌面板（每份存檔一次）。
  //   回 'panel'＝這一次來客畫面交給它；'said'＝老闆只說了那句（沒得挑），第一次來客的提示等它說完；false＝沒事
  //   解鎖制（審查 11-16）：只收到一張（canSwapAny 不成立：新玩家、或跳過序章剛三選一完）＝不跳面板（原本跳出 15 格只有 1 張能選、14 張鎖著，
  //   跳過序章那條還會連挑兩次）。老闆那句照說（王牌從這裡起改當輔助卡）；怎麼收別張交給 lockHint 那則一次性吐司
  function apexIntroOnNight(r) {
    if (!UI.apex || UI.auto || (save.seen && save.seen.apexPick) || !E.canSwitchAce(r, C)) return false;
    save.seen.apexPick = true; persist();
    if (ace10()) return false;                          // v10：教學那張就是之後用的那張，不用更正、不用再挑一次
    var can = canSwapAny(r);
    if (can) UI.going = true;
    stg('emote', 'o', 'excl', 2200);
    stageSay('o', AU('intro').replace(/^「|」$/g, ''), 'owner', 3200);
    if (!can) return 'said';
    later(function () { UI.going = false; if (UI.screen === 'night' && save.run === r) apexSwapFlow(true); }, 1900);
    return 'panel';
  }
  // 老闆的四張（O12）：四張封面＋各自的推薦語；封面＝唱片資訊；鈕「收下這四張」只是確認（入袋在 O14 櫃檯看過之後）
  function recsPanel(ids, beat) {
    return new Promise(function (res) {
      var html = '<div class="hd"><h3>' + esc((beat && beat.prompt) || '') + '</h3></div><div class="lb-recs' + (ids.length > 4 ? ' five' : '') + '">' +
        ids.map(function (id) {
          var c = card(id); if (!c) return '';
          return '<div class="rc" data-cid="' + esc(c.id) + '">' + coverHTML(c, { size: 48 }) + '<div class="t"><div class="ar">' + esc(c.artist) + '</div><div class="al">' + esc(flowT('seven') ? albTx(c) : c.album) + '</div>' +
            starsHTML(c) + (c.pitch ? '<p class="pt">' + esc(c.pitch) + '</p>' : '') + '</div></div>';
        }).join('') + '</div><div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok">' + esc((beat && beat.button) || '收下這四張') + '</button></div>';
      var s = sheet(html, 'recs' + (ace10() ? ' p12g' : ''), { cam: false });   // p12g（v12）：這一頁的字都 12 px 以上
      talkGuard(s);
      if (flowT('seven')) qsa('.lb-recs.five .rc', s).forEach(function (r) {   // v143 S-18（新牌桌）：藝人名會被切成「The Velve⋯」、或星數被擠到下一行的那格，藝人自己一行（整張面板的行距收一點，不用捲）；只差幾點的＝字距收一點就放得下
        var a = qs('.ar', r), al = qs('.al', r), st = qs('.stars', r); if (!a) return;
        var g = D.createRange(); g.selectNodeContents(a);
        var over = function () { return g.getBoundingClientRect().width - a.getBoundingClientRect().width; }, down = function () { return !!(al && st && st.offsetTop > al.offsetTop + 10); };
        if (over() <= 0.3 && !down()) return;
        if (over() < 8 && !down()) { r.classList.add('nar'); if (over() <= 0.3) return; r.classList.remove('nar'); }
        r.classList.add('two'); r.parentNode.classList.add('ten');
      });
      roomForSheet(s);
      var done = false;
      s.addEventListener('click', function (e) {
        if (done || !(e.target.closest && e.target.closest('[data-a=ok]'))) return;
        done = true; sfx('select'); UI.takeRects = coverRects(s, '.rc .lb-cv'); closeSheet(s); res(true);
      });
      autoAct(function () { var b = qs('[data-a=ok]', s); if (b) b.click(); }, 200);
    });
  }
  // 特價區挑三張（O13；再挑戰一趟開局）：經濟介面 DipLabEcon.bargainPick（B3）。econ.js 沒載到時用最簡單的備用面板（照樣讓玩家自己挑，不替玩家選）
  function econ() { var X = W.DipLabEcon; return X && typeof X === 'object' ? X : null; }
  function bargainPickFlow(prompt) {
    var r = save.run;
    if (!r || !E.canBargainPick(r)) return Promise.resolve(null);
    var X = econ();
    if (X && typeof X.bargainPick === 'function') {
      UI.econBusy = true; fitFloor();                  // 來客的木地板先收（抽屜上面照 R2 是舞台黑；V5-play-4）
      var autoIds = null;
      var pr = Promise.resolve().then(function () { return X.bargainPick({ prompt: prompt }); }).then(null, function (e) { console.error(e); return null; })
        .then(function (ids) { UI.econBusy = false; floorSoon(); if (save.run && E.canBargainPick(save.run)) return bargainFallback(prompt); return ids || autoIds; });
      // 自動遊玩（__lab.autoplay）：照 engine.bargainPolicy 挑完、收掉抽屜（審查 #4：econ.js 在的時候 autoplay 不會卡在開局挑三張）
      autoAct(function () {
        var rr = save.run; if (!rr || !E.canBargainPick(rr)) return;
        var ch = E.bargainPolicy ? E.bargainPolicy(rr, C) : null;
        if (!ch || !Array.isArray(ch.ids)) ch = { type: 'bargainPick', ids: rr.shop.bargain.slice(0, E.CFG.bargainPick || 3) };
        var res = doChoose({ type: 'bargainPick', ids: ch.ids.slice() });
        if (res && res.ok) { autoIds = ch.ids.slice(); try { X.close(); } catch (e) { console.error(e); } }
      }, 600);
      return pr;
    }
    console.error('[ui] DipLabEcon.bargainPick 不在：用備用的挑三張面板');
    return bargainFallback(prompt);
  }
  function bargainFallback(prompt) {
    return new Promise(function (res) {
      var r = save.run, n = E.CFG.bargainPick || 3, picked = [];
      var html = '<div class="hd"><h3>' + esc(prompt || '') + '</h3></div><div class="lb-pick">' +
        r.shop.bargain.map(function (id) { return tileHTML(card(id), { text: false, pick: '挑這張' }); }).join('') + '</div>' +
        '<div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok" disabled>' + esc((C.shopUi && C.shopUi.bargainTake) || '收下這三張') + '</button></div>';
      var s = sheet(html, 'bargain');
      var ok = qs('[data-a=ok]', s), done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var t = e.target.closest && e.target.closest('[data-pick]');
        if (t) {
          var id = t.getAttribute('data-pick'), k = picked.indexOf(id);
          if (k >= 0) picked.splice(k, 1); else if (picked.length < n) picked.push(id); else if (ace10()) toast(P12U('saleMax'));
          qsa('.lb-ct', s).forEach(function (x) { x.classList.toggle('sel', picked.indexOf(x.getAttribute('data-cid')) >= 0); });
          ok.disabled = picked.length !== n; sfx('tick'); return;
        }
        if (e.target.closest && e.target.closest('[data-a=ok]') && picked.length === n) {
          done = true; sfx('select');
          var res1 = doChoose({ type: 'bargainPick', ids: picked.slice() });
          closeSheet(s); res(res1 && res1.ok ? picked : null);
        }
      });
      autoAct(function () {
        var ch = E.bargainPolicy ? E.bargainPolicy(save.run, C) : null, ids = (ch && ch.ids) || r.shop.bargain.slice(0, n);
        ids.forEach(function (id) { var b = qs('.lb-ct[data-cid="' + cssEsc(id) + '"] [data-pick]', s); if (b) b.click(); });
        ok.click();
      }, 200);
    });
  }
  // 一張唱片攤開（序章地上那張、打倒藏家時他送的那張）：封面 140＋三軸＋按鈕。title 為 null 時不畫標題列（D §2：男子掉的那張 那張不加敘述）
  function cardPanel(c, opts) {
    opts = opts || {};
    return new Promise(function (res) {
      // opts.unlock：{tier, title, sub}＝打倒藏家、新的一派解鎖（鎖頭打開＋大字；scratchpad v5/unlock）
      var U = opts.unlock;
      var html = (opts.title ? '<div class="hd"><h3>' + esc(opts.title) + '</h3><span class="np"></span></div>' : '') +
        (U ? '<div class="lb-unlock ' + esc(U.tier) + '" role="status"><span class="lk">' + lockIcon(26) + lockIcon(26, true) + '</span><span class="t"><b>' + esc(U.title) + '</b><small>' + esc(U.sub || '') + '</small></span></div>' : '') +
        '<div class="lb-one">' + coverHTML(c, { size: U ? 112 : 132, isNew: !!opts.isNew, newText: opts.newText }) +
        '<div class="meta"><div class="ar">' + esc(c.artist) + '</div><div class="al">' + esc(c.album) + '</div><div class="yr">' + esc(c.year || '') + '</div>' +
        starsHTML(c, { cls: 'big' }) + (hush('notes') ? '' : '<span class="sub">點封面：唱片資訊</span>') + '</div></div>' +
        (opts.note ? '<p class="msg">' + esc(opts.note) + '</p>' : '') +
        '<div class="btns">' + (opts.buttons || []).map(function (b, i) {
          return '<button type="button" class="lb-btn big col' + (b.pri ? ' pri' : '') + '" data-i="' + i + '"><span class="lb">' + esc(b.label) + '</span>' + (b.sub ? '<span class="sub' + (b.subCls ? ' ' + b.subCls : '') + '">' + esc(b.sub) + '</span>' : '') + '</button>';
        }).join('') + '</div>';
      var s = sheet(html, 'one' + (opts.title ? '' : ' notitle') + (U ? ' unlock' : '') + (opts.talk && ace10() ? ' p12s' : U && ace10() ? ' p12u' : ''));   // p12s（v12 P-8）：「收進背包」整條寬，「不用了」縮成最底下一行小字鈕（連點翻頁的手指不會落在它上面）
      if (opts.talk || opts.guard) talkGuard(s);           // 剛講完話（v12 P-1）；guard＝只要保護、不換排法（打贏藏家收到的那張：半秒點一下的人只看到一閃，v143 試玩）
      if (U || opts.note || (opts.talk && ace10())) roomForSheet(s);   // 多了解鎖那塊／收到新的一張那行：舞台讓出放得下的高（不用在面板裡捲才看到「收進唱片櫃」）
      if (opts.title) watchPlaying(qs('.np', s));
      var f = FX(); if (f && f.music && soundOn() && c.previewUrl) try { f.music.play(c, { fadeMs: 1500 }); } catch (_) {}
      stg('play', true);
      var done = false;
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-i]'); if (!b || done) return;
        done = true; sfx('select');
        var v = opts.buttons[+b.getAttribute('data-i')];
        UI.takeRects = v.value === 'take' ? coverRects(s, '.lb-cv') : null;
        closeSheet(s); res(v.value);
      });
      autoAct(function () { var b = qs('[data-i="' + (opts.autoIndex || 0) + '"]', s); if (b) b.click(); }, 200);
    });
  }
  // 發燒配件挑一件（序章收尾三選一；也用在「配件滿了，先放一件回去」）
  // o.cell（第 D 波 SPEC-D §2.8-6：樂歷 Lv10 菁英／藏家配件三選一）：一列三格的小格（圖示＋名字兩行＋效果三行，放不下的看 title 全文）
  function relicButtonsHTML(ids, attr, o) {
    var cell = !!(o && o.cell), mj = (o && o.major) || null;       // o.major（v7 撞主修的那張單子）：那一件名字後面掛「換主修」小標
    return ids.map(function (id) {
      var r = relicOf(id); if (!r) return '';
      var mjt = mj === id ? '<span class="v7mj">' + esc(V7U('majorSwap')) + '</span>' : '';
      // v6 第 4 段 gear2：削弱類右上角小紅點；說明多一行灰字（削弱對手／有代價；格子版只放 title）
      var dot = g2Dot(id), tg = g2Tag(id);
      if (cell) return '<button type="button" class="lb-btn lb-relic cell' + (r.g2 ? ' g2' : '') + gd12() + '" ' + attr + '="' + esc(id) + '" title="' + esc(r.name + '：' + r.desc + (tg ? '（' + tg + '）' : '')) + '"><span class="pix">' + relicIcon(id, 24) + dot + '</span><span class="nm key">' + esc(r.name) + '</span><span class="ds">' + ds12(r.desc) + '</span></button>';
      return '<button type="button" class="lb-btn big lb-relic' + (tg ? ' g2' : '') + gd12() + '" ' + attr + '="' + esc(id) + '"><span class="pix">' + relicIcon(id, 30) + dot + '</span><span class="tx"><span class="nm key">' + esc(r.name) + mjt + '</span><span class="ds">' + ds12(r.desc) + '</span>' + (tg ? '<span class="g2t">' + esc(tg) + '</span>' : '') + '</span></button>';
    }).join('');
  }
  // v6 第 4 段 gear2（C.gear2 開著才有）：說明框灰字（削弱對手／有代價）、削弱類小紅點、唱片架進度（再贏 n 位（已加 k／max））
  function g2Tag(id) { var r = relicOf(id); if (!r || !r.g2 || !g2On()) return ''; return r.g2 === 'debuff' ? G2U('tagDebuff') : r.g2 === 'cost' ? G2U('tagCost') : ''; }
  function g2Dot(id) { var r = relicOf(id); return r && r.g2 === 'debuff' && g2On() ? '<i class="g2dot' + (gd12() ? ' g12' : '') + '" aria-hidden="true"></i>' : ''; }   // v12：新牌桌不用紅點（紅＝硬蕊）
  function g2Rack(id) {
    var r = relicOf(id), rv = r && r.fx && r.fx.rack > 0 && g2On() && save && save.run && E.rackView ? E.rackView(save.run, C) : null;
    // 加滿了改講「已加滿」（主線 12-02 複查：原本寫「再贏 0 位」像還會加）
    return rv && rv.id === id ? (rv.k >= rv.max ? G2U('rackMax', { k: rv.k, max: rv.max }) : G2U('rackLeft', { n: rv.left, k: rv.k, max: rv.max })) : '';
  }
  function g2More(id) { return [g2Tag(id), g2Rack(id)].filter(Boolean); }
  function relicPanel(choices, opts) {
    opts = opts || {};
    if (opts.confirm && ace10()) return relicPick10(choices, opts);
    if (opts.swap && ace10()) return relicSwap12(choices, opts);
    return new Promise(function (res) {
      var html = '<div class="hd"><h3>' + esc(opts.prompt || '挑一件發燒配件') + '</h3></div>' +
        (hush('notes') && !opts.note ? '' : '<p class="note' + (opts.note ? ' v7mjn' : '') + '">' + esc(opts.note || (C.rules && C.rules.relics) || '自動生效，最多帶三件。') + '</p>') +   // opts.note（v7 撞主修）：小字換成「加星的配件一次只能帶一件。」
        '<div class="lb-opts">' + relicButtonsHTML(choices, 'data-r', opts.major ? { major: opts.major } : null) + '</div>' +
        (opts.cancel ? '<div class="foot"><button type="button" class="lb-btn wide" data-a="cancel">' + esc(opts.cancel) + '</button></div>' : '');
      var s = sheet(html, 'relics');
      talkGuard(s, 600);                     // 剛跳出來 0.6 秒內的點不算（v12 P-5）：上一下剛好在某一件上面
      roomForSheet(s);                       // 三件配件＋「算了」：舞台讓出放得下的高（V02）
      var done = false;
      s.addEventListener('click', function (e) {
        if (done) return;
        var b = e.target.closest && e.target.closest('[data-r]');
        if (b) { done = true; sfx('select'); closeSheet(s); res(b.getAttribute('data-r')); return; }
        if (e.target.closest && e.target.closest('[data-a=cancel]')) { done = true; closeSheet(s); res(null); }
      });
      autoAct(function () { var id = opts.autoId; var b = id ? qs('[data-r="' + id + '"]', s) : qs('[data-r]', s); if (b) b.click(); });
    });
  }

  // 序章老闆送設備那一頁（v12 P-5；玩家連點翻頁，第一列剛好在手指下面，三件都沒看就定了）：照第二趟那一頁（carryPanel）的做法——
  //   點一件＝框起來（可以換），底下「就帶這件」才定；還沒點之前那顆是灰的。剛跳出來 TALK_MS 內的點不算
  function relicPick10(choices, opts) {
    return new Promise(function (res) {
      var sel = null, done = false;
      var html = '<div class="hd"><h3>' + esc(opts.prompt || '挑一件發燒配件') + '</h3></div>' +
        '<div class="lb-opts" role="listbox" aria-label="' + esc(opts.prompt || '挑一件發燒配件') + '">' + choices.map(function (id) {
          var R = relicOf(id) || {};
          return '<button type="button" class="lb-relic static key" role="option" data-r="' + esc(id) + '" aria-selected="false"><span class="pix">' + relicIcon(id, 30) + '</span><span class="tx"><span class="nm">' + esc(R.name || id) + '</span><span class="ds">' + esc(R.desc || '') + '</span></span><span class="ck" aria-hidden="true">✓</span></button>';
        }).join('') + '</div>' + (hush('notes') ? '' : '<p class="note">' + esc((C.rules && C.rules.relics) || '自動生效，最多帶三件。') + '</p>') +
        '<div class="foot"><button type="button" class="lb-btn pri big wide key" data-a="ok" disabled>' + esc(V7U('carryGo')) + '</button></div>';
      var s = sheet(html, 'relics p12r'), h3 = qs('h3', s);
      if (h3) { h3.tabIndex = -1; try { h3.focus({ preventScroll: true }); } catch (_) {} }   // 焦點放標題：放在第一件的話，那圈焦點框看起來像已經幫你選好了
      talkGuard(s);
      roomForSheet(s);
      var ok = qs('[data-a=ok]', s);
      s.addEventListener('click', function (e) {
        if (done) return;
        var b = e.target.closest && e.target.closest('.lb-relic[data-r]');
        if (b) {
          var id = b.getAttribute('data-r'); if (id === sel) return;
          sel = id; sfx('select'); ok.disabled = false;
          qsa('.lb-relic', s).forEach(function (x) { var on = x === b; x.classList.toggle('sel', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
          return;
        }
        if (sel && e.target.closest && e.target.closest('[data-a=ok]')) { done = true; sfx('pocket'); closeSheet(s); res(sel); }
      });
      autoAct(function () { var b = (opts.autoId && qs('[data-r="' + opts.autoId + '"]', s)) || qs('[data-r]', s); if (b) b.click(); ok.click(); });
    });
  }

  // 配件滿三件（或撞主修）、要換掉一件（v12；審查 money K）：以前點一件就定，沒寫拿回多少、也沒寫換來的那一件做什麼。
  //   最上面＝換來的那一件；點一件＝選（可以換），用賣的寫拿回多少；底下那顆再按一次才算。opts.swap＝{ id 新的那件, price 花多少（白拿＝不寫）, sell 舊的用賣的還是放回去 }
  function relicSwap12(choices, opts) {
    return new Promise(function (res) {
      var X = opts.swap, N = relicOf(X.id) || {}, r = save.run || {}, sel = null, done = false, val = function (id) { return X.sell ? E.sellValue(C, id) | 0 : 0; };
      var row = function (id, mj) { var R = relicOf(id) || {}, tg = g2Tag(id); return '<span class="pix">' + relicIcon(id, 30) + g2Dot(id) + '</span><span class="tx"><span class="nm">' + esc(R.name || id) + (mj ? '<span class="v7mj">' + esc(V7U('majorSwap')) + '</span>' : '') + '</span><span class="ds">' + ds12(R.desc || '') + '</span>' + (tg ? '<span class="g2t">' + esc(tg) + '</span>' : '') + '</span>'; };
      var html = '<div class="hd"><h3>' + esc(opts.prompt || '') + '</h3></div>' + (opts.note ? '<p class="note v7mjn">' + esc(opts.note) + '</p>' : '') +
        '<div class="rs12"><b>' + esc(S12U('relNew')) + '</b>' + row(X.id) + '</div>' +
        '<div class="lb-opts" role="listbox" aria-label="' + esc(opts.prompt || '') + '">' + choices.map(function (id) {
          var poor = X.sell && (r.money | 0) + val(id) < (X.price | 0);
          return '<button type="button" class="lb-relic static key" role="option" data-r="' + esc(id) + '" aria-selected="false"' + (poor ? ' disabled' : '') + '>' + row(id, opts.major === id) + (X.sell ? '<span class="sv">+' + esc('$' + val(id).toLocaleString('en-US')) + '</span>' : '') + '<span class="ck" aria-hidden="true">✓</span></button>';
        }).join('') + '</div>' +
        '<div class="foot two"><button type="button" class="lb-btn" data-a="cancel">' + esc(opts.cancel || '算了') + '</button><button type="button" class="lb-btn pri" data-a="ok" disabled>' + esc(S12U('pickItem')) + '</button></div>';
      var s = sheet(html, 'relics p12r r12s'), h3 = qs('h3', s);
      if (h3) { h3.tabIndex = -1; try { h3.focus({ preventScroll: true }); } catch (_) {} }
      talkGuard(s, 600);
      roomForSheet(s);
      var ok = qs('[data-a=ok]', s);
      s.addEventListener('click', function (e) {
        if (done || !e.target.closest) return;
        var b = e.target.closest('.lb-relic[data-r]');
        if (b) {
          var id = b.getAttribute('data-r'); if (b.disabled || id === sel) return;
          sel = id; sfx('select'); ok.disabled = false;
          ok.innerHTML = esc(X.sell ? (C.shopUi || {}).relicSell || '' : S12U('relBack')) + '<span class="sub">' + esc(X.sell ? S12U('relBuy', { name: N.name || '', n: (X.price | 0).toLocaleString('en-US') }) : S12U('relTake', { name: N.name || '' })) + '</span>';
          qsa('.lb-relic', s).forEach(function (x) { var on = x === b; x.classList.toggle('sel', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
          return;
        }
        if (e.target.closest('[data-a=cancel]')) { done = true; sfx('tick'); closeSheet(s); res(null); return; }
        if (sel && e.target.closest('[data-a=ok]')) { done = true; sfx('select'); closeSheet(s); res(sel); }
      });
      autoAct(function () { var b = (opts.autoId && qs('[data-r="' + opts.autoId + '"]:not([disabled])', s)) || qs('.lb-relic[data-r]:not([disabled])', s); if (b) { b.click(); ok.click(); } });
    });
  }

  // ======================================================================= 吐司（z 40；唱片資訊開著時排隊）
  var toastQ = [];
  function toast(text, cls) {
    if (!text) return;
    var ci = CI();
    if (ci && ci.isOpen()) { toastQ.push([text, cls]); return; }
    // 錢（−$3,000）與短詞（進包包）不拆到兩行（V11：「…，−」／「$3,000」看起來像賺錢）
    //   主站帶來的那張（標題吐司）：「在櫃檯等你：」「先跟老闆走一趟，」「下一趟（開局可以）帶來」各自不拆（審查：360／375 寬斷成「下一／趟帶…」；第 I 波 §A-3：種子說「帶來」、「上場」只指這一輪挑的那幾張）
    var html = esc(text).replace(/[−+-]\$[\d,]+/g, function (m) { return '<span class="nw">' + m + '</span>'; })
      .replace(/(進包包|賣掉|拿出來了|放回去了|在櫃檯等你：|先跟老闆走一趟，|下一趟(?:開局可以)?帶來|那一箱。)/g, '<span class="nw">$1</span>');
    if (ace10()) html = html.replace(/進背包[，。]?|(?:剋中|被剋)[多少]扣 \d+[，。]?/g, '<span class="nw">$&</span>');   // v143：畫面上的字是「進背包」
    // say：這顆吐司是老闆的一句話（戰利品列那句在 375 寬放不進泡泡、改用吐司）→ 12-10 回饋六：真人玩不計時，等玩家點（點它或點別的地方都收，
    //   跟舞台上等點的泡泡同一條規則；剛出來 600 ms 內的點不算）。?fast=1 與自動遊玩照舊計時。其他吐司（系統通知）照舊計時
    var hold = /(^| )say( |$)/.test(cls || '') && !selfGo();
    var t = el('div', 'lb-toast' + (cls ? ' ' + cls : '') + (hold ? ' tapx' : ''), html);
    // 同時好幾個（贏錢＋聲望 +3、中繼點）：往下疊，不蓋在同一個位置
    var prev = qsa('.lb-toast:not(.out)', app());
    app().appendChild(t);
    if (!hold && text.indexOf('・') > 0 && ace10()) toastBr(t);
    if (prev.length) { var ar = app().getBoundingClientRect(), y = 0; prev.forEach(function (x) { y = Math.max(y, x.getBoundingClientRect().bottom - ar.top); }); t.style.top = Math.round(y + 6) + 'px'; }
    if (hold) {
      var at0 = Date.now(), gone = false;
      var away = function () { if (Date.now() - at0 < 600) return; shut(); };
      var shut = function () { if (gone) return; gone = true; document.removeEventListener('pointerdown', away, true); document.removeEventListener('click', away, true); t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); };
      t.addEventListener('click', function (ev) { if (Date.now() - at0 < 600) return; ev.stopPropagation(); shut(); });
      setTimeout(function () { if (gone) return; if (!t.isConnected) { gone = true; return; } document.addEventListener('pointerdown', away, true); document.addEventListener('click', away, true); }, 0);
      return;
    }
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, (/(^| )long( |$)/.test(cls || '') ? 3800 : 1900) / speed());   // long：句子長的（主站帶來的那張）多留一下
  }
  // v143 試玩看到的：一行放不下的吐司，在「・」那裡換行（原本「《…》進背包・／簽名：…」句尾掛一顆點、「…拿到「鑽石唱針」，／−$3,000」第二行只剩錢）。
  //   點還在（textContent 一個字不變），只是不畫；片名裡的「・」不算；換了反而多一行就照舊。只有新牌桌
  function toastBr(t) {
    var lh = parseFloat(getComputedStyle(t).lineHeight) || 20, cs = getComputedStyle(t), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), n = function () { return Math.round((t.clientHeight - pad) / lh); }, n0 = n(); if (n0 < 2) return;
    var h0 = t.innerHTML, d = 0, out = '', k = 0;
    h0.replace(/<[^>]*>|&[^;]+;|[\s\S]/g, function (c) { if ('《「『（'.indexOf(c) >= 0) d++; else if ('》」』）'.indexOf(c) >= 0) d = Math.max(0, d - 1); if (c === '・' && !d) { k++; out += '<i class="dt12">・</i><br>'; } else out += c; return c; });
    if (!k) return; t.innerHTML = out; if (n() > n0) t.innerHTML = h0;
  }
  function flushToasts() { var q = toastQ; toastQ = []; q.forEach(function (x, i) { setTimeout(function () { toast(x[0], x[1]); }, i * 300); }); }
  // 排到下一個畫面掛好之後才出的吐司（打贏的錢＋聲望、走到中繼點）：go() 跑完 SCREENS[id] 才 flush；帶 .keep，接著再換畫面也不被 cleanup 拿掉（審查 #0）
  var afterQ = [];
  function toastAfter(text, cls) { if (text) afterQ.push([text, 'keep' + (cls ? ' ' + cls : '')]); }
  function flushAfter() { if (brokeOn()) return; var q = afterQ; afterQ = []; q.forEach(function (x) { if (x[0] === CASH) cashRise(x[1].from, x[1].to); else toast(x[0], x[1]); }); }
  // 錢跳數字入帳（第 A 波 4，規劃書三＋四 ②「錢跳數字入帳，加錢幣聲」）：頂欄下面一顆金色小條「+$1,500 $600→$2,100」：數字從舊的跳到新的
  //   （約 0.8 秒、5 下錢幣聲一次比一次高），停 1.6 秒再淡出；減少動態＝直接寫新的、只響一聲。.keep：接著換畫面也留著
  var CASH = {};
  function cashAfter(from, to) { afterQ.push([CASH, { from: from, to: to }]); }
  //   花錢（to < from；第 C 波攤位買東西）：同一條改寫「−$3,000」、數字往下數、不金色、不響錢幣聲（看起來不能像賺錢）
  function cashRise(from, to) {
    from = Math.max(0, from | 0); to = Math.max(0, to | 0);
    qsa('.lb-toast.cash', app()).forEach(function (x) { x.remove(); });
    var spend = to < from;
    var lbl = spend ? fill(((C.waveC && C.waveC.ui) || {}).spent || '−${n}', { n: E.moneyText(from - to) }) : fill((C.shopUi && C.shopUi.earned) || '+${n}', { n: E.moneyText(to - from) });
    var t = el('div', 'lb-toast cash keep ' + (spend ? 'spend' : 'gold'), '<span class="ce">' + esc(lbl) + '</span>' +
      '<b class="cv">' + esc(fill((C.shopUi && C.shopUi.money) || '${n}', { n: E.moneyText(from) })) + '</b>');
    t.setAttribute('role', 'status');
    var prev = qsa('.lb-toast:not(.out):not(.cash)', app());
    app().appendChild(t);
    if (prev.length) { var ar = app().getBoundingClientRect(), y = 0; prev.forEach(function (x) { y = Math.max(y, x.getBoundingClientRect().bottom - ar.top); }); t.style.top = Math.round(y + 6) + 'px'; }
    var cv = qs('.cv', t), show = function (n) { cv.textContent = fill((C.shopUi && C.shopUi.money) || '${n}', { n: E.moneyText(n) }); };
    var steps = rm() ? 1 : 12, k = 0, dt = 800 / steps;
    var tick = function () {
      k++; show(k >= steps ? to : Math.round(from + (to - from) * (1 - Math.pow(1 - k / steps, 2))));
      if (!spend && (k === steps || (k % 3 === 0))) sfx('coin', { k: Math.min(4, Math.floor(k / 3)) });
      if (k < steps) setTimeout(tick, dt / speed()); else { t.classList.add('done'); setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 1600 / speed()); }
    };
    setTimeout(tick, 120 / speed());
    return t;
  }
  // 經驗跳數字（第 C 波 SPEC-C §4.1，戰利品列的音符飛進頂上）：錢那條下面一顆小條「+2 經驗 3/5」，數字從舊的跳到新的（每跳一下「啵」一次比一次高）；
  //   o＝{gain, from, to, need, up}（ui onDuelEnd xpInfo；升級那場跳到滿）。減少動態＝直接寫新的
  function xpRise(o) {
    if (!o || !(o.gain > 0)) return null;
    qsa('.lb-toast.xp', app()).forEach(function (x) { x.remove(); });
    var txt = function (n) { return TU('xp', { n: n, need: o.need }); };
    var t = el('div', 'lb-toast xp keep', '<span class="ce">+' + (o.gain | 0) + '</span><b class="cv">' + esc(txt(o.from)) + '</b>');
    t.setAttribute('role', 'status');
    var prev = qsa('.lb-toast:not(.out):not(.xp)', app());
    app().appendChild(t);
    if (prev.length) { var ar = app().getBoundingClientRect(), y = 0; prev.forEach(function (x) { y = Math.max(y, x.getBoundingClientRect().bottom - ar.top); }); t.style.top = Math.round(y + 6) + 'px'; }
    var cv = qs('.cv', t), from = o.from | 0, to = o.to | 0, steps = rm() ? 1 : Math.max(1, Math.min(6, to - from)), k = 0;
    var tick = function () {
      k++; cv.textContent = txt(k >= steps ? to : Math.round(from + (to - from) * k / steps));
      sfx('pop', { k: Math.min(6, k + 1) });
      if (k < steps) setTimeout(tick, 130 / speed()); else { t.classList.add('done'); setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 1600 / speed()); }
    };
    setTimeout(tick, 120 / speed());
    return t;
  }
  // 這場的經驗（finishFight 之後）：{gain, from, to, need, up}；升級的那場＝從升級前的數跳到滿（接著升級面板）
  //   第 I 波 I-0（SPEC-I §7.2）：每一級要多少照 engine xpNeed（Lv1→2＝trial.firstNeed 2；之後 等級＋levelNeed）
  function trialT(r) { return (E.trialCfg ? E.trialCfg(C, r && r.tier) : C.trial) || {}; }
  function xpNeedOf(T, level) { return E.xpNeed ? E.xpNeed(T, level) : (level | 0) + (T.levelNeed | 0); }
  function xpInfo(r, out) {
    var T = trialT(r), g = ((T.xp || {})[out.cls]) | 0, ups = out.levelUps | 0;
    if (!(g > 0)) return null;
    if (!ups) return { gain: g, from: Math.max(0, (r.xp | 0) - g), to: r.xp | 0, need: xpNeedOf(T, r.level | 0) };
    var L0 = (r.level | 0) - ups, tot = r.xp | 0;
    for (var l = L0; l < (r.level | 0); l++) tot += xpNeedOf(T, l);
    return { gain: g, from: Math.max(0, tot - g), to: xpNeedOf(T, L0), need: xpNeedOf(T, L0), up: true };
  }
  function effectsText(effects) {
    var out = [];
    (effects || []).forEach(function (f) {
      if (f.gainCard) out.push('《' + ((card(f.gainCard) || {}).album || '') + '》進背包');
      if (f.loseCard) out.push('《' + ((card(f.loseCard) || {}).album || '') + '》拿出來了');
      if (f.gainRelic) out.push('拿到「' + ((relicOf(f.gainRelic) || {}).name || '') + '」');
      if (f.loseRelic) out.push('「' + ((relicOf(f.loseRelic) || {}).name || '') + '」放回去了');
    });
    return out.join('・');
  }
  // v8.2 S4（dev/v8/build/MAIN.md 第三輪；NOTES-U5）：戰利品收下帶籤那張（effects tagCard＝gainCard 那張）＝「《…》進包包」那一段換成 C.v8.ui.tagGot
  //   （接唱片資訊那一行＝v8InfoTag；字不寫死）。回 {tx, tag}；沒籤＝照舊 effectsText
  //   v8.3 T2（NOTES-U7）：店裡的吐司一律通用效果句（plain：簽名＝「剋中直接讓王牌翻面」，不接 signNone／signDone）
  function gotText(effects) {
    var fx = effects || [], tx = effectsText(fx), tg = null;
    fx.forEach(function (f) { if (f.tagCard && fx.some(function (g) { return g.gainCard === f.tagCard; })) tg = f; });
    var s = tg ? V8U('tagGot') : '', t = s ? v8InfoTag(tg.tagCard, { from: 'reward', plain: true }) : null, c = tg && card(tg.tagCard);
    if (!t || !t.line || !c) return { tx: tx, tag: false };
    var plain = '《' + (c.album || '') + '》進背包', got = fill(s, { album: c.album || '', line: t.line });
    return { tx: tx.indexOf(plain) >= 0 ? tx.replace(plain, function () { return got; }) : tx, tag: true };
  }
  // 上線後記（SPEC-C §15；save.wcLog）：計數 +1（ground 點地上東西、lootRows、leave 今天不逛了、sessions 攤位場數、resumeInStall 攤位中回來續玩）
  function wcLog(k) { var L = save.wcLog || (save.wcLog = {}); L[k] = (L[k] | 0) + 1; }
  function doChoose(ch) {
    var r = save.run;
    var prologue = r && r.prologue === 'pending';
    var st0 = !!r && E.nextStep(r) === 'stall';
    var res = E.choose(r, C, ch);
    if (!res.ok) console.warn('choose error', res.error, ch);
    if (res.ok && ch && ch.type === 'wash' && v15r(r) && save.seen) save.seen.condNoise = true;   // v15：結算頁自己就會洗了，老闆不用過了十幾位才教「點我，我幫你洗」
    if (res.ok && !st0 && r && E.nextStep(r) === 'stall') wcLog('sessions');   // 攤位場數：這一下把攤位開出來了才算一場（重畫、重新整理不算）
    if (res.ok && ch && ch.type === 'bargainPick' && prologue) save.lastBargain = ch.ids.slice();   // 重看教學用（§2.5.5）
    (res.effects || []).forEach(function (f) {
      if (f.gainCard) { shelfAdd(f.gainCard); gotCard(r, f.gainCard); }
      if (Array.isArray(f.shelf)) f.shelf.forEach(shelfAdd);          // 第 C 波公關片：進唱片櫃「認識」（不是擁有，CRITIQUE 3.5）
    });
    save.relics = keepRel(r);          // 身上的配件帶到下一趟（engine 建議；最多三件）
    persist();
    // 轉蛋抽到的配件 effect 鍵是 relic（{gacha, cell:'relic', relic}）：也算第一次拿到（主線 12-02 複查）
    if (res.ok) (res.effects || []).forEach(function (f) { var g = f.gainRelic || (f.gacha != null && f.relic); if (g) gearTip(g); });
    return res;
  }
  // v6 第 4 段 gear2：第一次拿到削弱對手的配件（save.seen.tip_gearDebuff）＝老闆說一句（不在店裡＝吐司）
  function gearTip(id) {
    var x = relicOf(id); if (!x || x.g2 !== 'debuff' || !g2On() || !G2U('tip') || !save.seen || save.seen.tip_gearDebuff || UI.auto || hush('tip_gearDebuff')) return;
    save.seen.tip_gearDebuff = true; persist();
    setTimeout(function () { var o = stg('pos', 'o'); if (o && !o.hidden && UI.stage && UI.screen !== 'duel') stageSay('o', gearTipTx(), 'owner', 4200); else toast(gearTipTx()); }, 1600 / speed());
  }
  // 這一趟收進包包的唱片（結算那面牆；張數照 engine run.taken）：老闆送的、特價、獎勵、買的、藏家的王牌
  //   舊的 run（存檔、__lab 做的）沒有 r.got：用老闆送的＋包包＋獎勵＋買的湊
  function runGot(r) {
    if (!Array.isArray(r.got)) r.got = [].concat(giftsFor(r.ace), r.bag || [], (r.stats && r.stats.taken) || [], (r.stats && r.stats.bought) || []).map(baseId).filter(function (id, i, a) { return a.indexOf(id) === i; });
    return r.got;
  }
  function gotCard(r, id) { id = baseId(id); if (!r || !id) return; var g = runGot(r); if (g.indexOf(id) < 0) g.push(id); }
  // 收一張進包包：包包不限張數（店主 11-16「手牌不要只限八張，可以無限多直到結束才重置」）——不用先拿一張出來，直接收（engine take 不給 dropId）
  function takeCard(cardId) {
    var res = doChoose({ type: 'take', cardId: cardId });
    return Promise.resolve(res && res.ok ? res : null);
  }
  function takeRelic(relicId, autoDrop) {
    var r = save.run;
    // v7 C1（c1 的一趟：加星的配件＝主修，一次只能帶一件；NOTES E2「給畫面的接口」）：拿之前改問 E.relicNeed。撞主修（major 有值）＝沿用「先放一件回去」那張單子、
    //   只列換得掉的那一件（drop）、標「換主修」；小字 relicMajorNote 在單子上剛好出現一次（格子也滿了＝標題照舊、小字換成它；沒滿＝標題就是它）。
    //   沒撞主修＝照下面原本那條路（relicNeed 的 full／drop 跟 relicFull 那條一模一樣）
    var need = v7r(r, 'c1') && typeof E.relicNeed === 'function' ? E.relicNeed(r, C, relicId) : null;
    if (need && need.major) {
      var fullTx = (C.lines.owner && C.lines.owner.relicFull) || '配件最多帶三件。先放一件回去。';
      return relicPanel(need.drop, { prompt: need.full ? fullTx : V7U('relicMajorNote'), note: need.full ? V7U('relicMajorNote') : '', major: need.major, cancel: '算了，不換了', swap: { id: relicId }, autoId: need.drop.indexOf(autoDrop) >= 0 ? autoDrop : need.major })
        .then(function (dropId) { return dropId ? doChoose({ type: 'relic', relicId: relicId, dropRelicId: dropId }) : null; });
    }
    // 第 I 波 I-2 修正棒：唱片袋側袋（type slot）不佔配件格——E.relicFull 只算一般配件；要丟的那件也不列側袋（丟它騰不出格）
    if (!(E.relicFull ? E.relicFull(r, C, relicId) : r.relics.length >= E.CFG.relicMax)) return Promise.resolve(doChoose({ type: 'relic', relicId: relicId }));
    // 老闆那句就是面板標題；不再另外在舞台上冒同一句（泡泡貼在舞台右緣會被切掉）
    return relicPanel(r.relics.filter(function (id) { return !(E.isSlotRelic && E.isSlotRelic(C, id)); }), { prompt: (C.lines.owner && C.lines.owner.relicFull) || '配件最多帶三件。先放一件回去。', cancel: '算了，不換了', swap: { id: relicId }, autoId: autoDrop })
      .then(function (dropId) { return dropId ? doChoose({ type: 'relic', relicId: relicId, dropRelicId: dropId }) : null; });
  }

  // ======================================================================= title
  function firstEver() { return !save.prologueDone && !(save.runs && save.runs.length); }
  function shelfCount() { return { n: Object.keys(save.shelf).filter(cardVis).length, total: poolIds().length }; }   // 旗標關：試做的 42 張不算（CONTRACT 第 8 節）
  // 「繼續試煉」的副字：第 7 位・二手店老闆（序章收尾（撿唱片、挑配件）也還是序章，RT-7）
  function runWhere(r) {
    if (!r) return '';
    if (inPrologue(r)) return TU('prologue');
    if (r.pending && r.pending.type === 'draft' && r.cpFrom > 1) return TU('pos', { n: r.cpFrom }) + '・' + WU('cpWhere');   // 第 C 波：中繼點開局選秀中（pos 還是 1）
    var id = E.current(r, C), en = C.enemies[id];
    var tp = (r.tier | 0) > 0 ? TU('tierTag', { k: r.tier | 0 }) + '・' : '';   // 第 D 波棒三審查：這一趟是第幾階（推門那列是「下一趟」要選的階，別混在一起）
    return tp + TU('pos', { n: r.pos }) + (en ? '・' + en.name : '');
  }
  // 標題小籤：沒收＝今日推薦《…》、收過＝集點卡 n／7
  function dailyChip() {
    var d = dailyOn() && UI.daily, D7 = C.daily || {}, c = dailyCard();
    if (!d || d.day !== todayKey()) return '';
    return (c ? fill(D7.titleChip, { album: c.album }) : fill(D7.stamps, { n: Math.min(7, d.stamps) })) + ' ▸';
  }
  // 收下／換完獎勵：標題那顆小籤當場換字（不等下次畫標題；驗收：收了還寫「今日推薦」像沒收到）
  function dailyChipSync() {
    var b = UI.screen === 'title' && UI.panel && qs('.dl-chip [data-a=daily]', UI.panel); if (!b) return;
    var t = dailyChip(); if (t) b.textContent = t; else b.parentNode.remove();
  }
  // v174 起始畫面（店主 2026-12-28「起始畫面先設計」；畫面在 title.js、規格 dev/v22/SPEC.md）：站在店門口。?title=0、?apex=1、?fac=1＝改版前那一頁
  function T22() { return QS.title !== '0' && !UI.apexTrial && !UI.fac && W.DipLabTitle ? W.DipLabTitle : null; }
  function t22HTML(r, hasRun, overRun, trw, dc) {
    var px = function (vb, d) { return '<svg viewBox="0 0 ' + vb + '" width="28" height="28" shape-rendering="crispEdges" aria-hidden="true">' + d + '</svg>'; }, P = function (c, d) { return '<path fill="' + c + '" d="' + d + '"/>'; },
      tile = function (a, ic, tx, more) { return '<button type="button" class="t22-t key" data-a="' + a + '"' + (more || '') + '><span class="ic" aria-hidden="true">' + ic + '</span><span class="tx">' + tx + '</span></button>'; }, h = '<div class="t22-ui">';
    if (trw) trw = '<div class="lb-tcx tier tight' + (hasRun ? ' run' : '') + '">' + trw + '</div>'; if (trw && !hasRun) h += trw;   // 有一趟在打：選的是下一趟，跟「重新推門」同一列
    if (hasRun) h += '<button type="button" class="t22-go key" data-a="cont"><b>' + esc(TU('cont').replace(/\s*▸\s*$/, '')) + '</b><span>' + esc(runWhere(r)) + '</span></button><div class="t22-r">' + (trw || '') + '<button type="button" class="t22-s key" data-a="push">重新推門</button></div><p class="lb-warn" aria-live="polite">' + esc(TU('abandonWarn', { where: runWhere(r) })) + '</p>';
    else h += '<div class="t22-r"><button type="button" class="t22-go key" data-a="push"><b>推門</b></button></div>' + (overRun ? '<div class="t22-r"><button type="button" class="t22-s" data-a="end">' + esc(TU('lastSummary')) + '</button></div>' : '');
    var lv = careerOk() && !firstEver() ? careerLv() : null, cv = dc && UI.daily ? card(dailyCard() ? dailyCard().id : '') : null, T = [];
    if (canCharEdit()) T.push(tile('char', headHTML(mySpec() || 'e0', 32), '捏角色'));
    T.push(tile('shelf', px('14 14', P('#1a120c', 'M0 0h14v14H0z') + P('#c1433a', 'M1 2h2v11H1z') + P('#f3e7cf', 'M3 1h2v12H3z') + P('#2f6fae', 'M5 3h1v10H5z') + P('#d59a2c', 'M6 2h2v11H6z') + P('#5a9c8c', 'M8 1h1v12H8z') + P('#f3e7cf', 'M9 3h2v10H9z') + P('#6a3fa0', 'M11 2h2v11h-2z')), '唱片櫃'));
    T.push(tile('taipei', px('14 14', P('#3f9fa6', 'M0 0h14v14H0z') + P('#e8dcb8', 'M0 2h5v4H0zM7 0h7v5H7zM0 8h6v6H0zM8 7h6v7H8z') + P('#f0c75e', 'M6 0h1v14H6z') + P('#c25700', 'M8 2h4v4H8zM9 6h2v2H9zM9 8h1v1H9z') + P('#fff', 'M9 3h2v2H9z')), '台北'));
    if (lv && lv.level >= 2) T.push(tile('career', '<b class="lv">' + (lv.level | 0) + '</b>' + (careerPts().left > 0 || treePtsLeft() ? '<i class="cx-dot"></i>' : ''), '樂歷'));
    if (dc) T.push(tile('daily', cv && coverSrc(cv) ? '<img alt="" draggable="false" src="' + esc(coverSrc(cv)) + '" onerror="DipCoverErr(this)">' : px('14 14', P('#f0c75e', 'M0 0h14v14H0z') + P('#111', 'M3 3h8v8H3z') + P('#f0c75e', 'M6 6h2v2H6z')), dailyCard() ? '今日推薦' : '集點卡', ' aria-label="' + esc(dc.replace(/\s*▸$/, '')) + '"'));
    h += '<div class="t22-ts">' + T.join('') + '</div>' + (UI.discardedOld ? '<p class="t22-n">規則改版了，舊的存檔已經清掉。</p>' : '') + (UI.migrateFail || UI.poolMissing ? '<p class="t22-n ro">' + esc(SU(UI.migrateFail ? 'migrateFail' : 'poolMissing')) + '</p>' : '');
    return h + '</div>';
  }
  // 右上角的喇叭：開著＝推門有聲音（預設）；關掉就記著，下次也是關的
  function t22SndOn() { return save.settings.sound !== false; }
  function t22Snd() {
    var hb = qs('[data-a=help]', UI.top), b = el('button', 'ti snd'); b.type = 'button'; b.setAttribute('data-a', 'snd'); if (!hb) return;
    var draw = function () { var on = t22SndOn(); b.setAttribute('aria-label', '聲音'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.innerHTML = '<svg viewBox="0 0 12 10" width="24" height="20" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z' + (on ? 'M6 3h1v4H6zM8 2h1v6H8zM10 1h1v8h-1z' : 'M6 3h1v1H6zM7 4h1v2H7zM8 4h1v2H8zM9 3h1v1H9zM6 6h1v1H6zM9 6h1v1H9z') + '"/></svg>'; };
    draw(); b.addEventListener('click', function (e) { stopEv(e); if (UI.going) return; var on = !t22SndOn(), f = FX(); save.settings.sound = on; persist(); if (f && f.unlockFromGesture) try { if (f.init) f.init(); f.unlockFromGesture(on); } catch (err) { console.error(err); } draw(); if (on) sfx('tick'); });
    UI.top.insertBefore(b, hb);
  }
  // 門口那張畫：輪到的那位也站在門口、小黑板寫最遠第幾位（玻璃是霧面的，看不到店裡）
  function t22Mount(X, box, r, hasRun) {
    var host = el('div', 't22-bg'), en = hasRun ? C.enemies[r.order[r.idx]] : null, me = firstEver() && !(save.seen && save.seen.glass);
    app().appendChild(host); UI.decor.push(host);
    var t = UI.t22 = X.mount(host, { me: mySpec(), sil: me, foe: en ? enemySpr(en) : null, best: save.best && save.best.far | 0, still: !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches), ui: function () { return naturalH(box) + 8; },
      onDoor: function (e) { if (UI.going || UI.modal || UI.page || UI.intro || !topTapOk(e)) return; var b = qs('[data-a=cont]', box) || qs('[data-a=push]', box); if (b) b.click(); }, onCat: function () { sfx('tick'); } });
    UI.offs.push(function () { t.destroy(); if (UI.t22 === t) UI.t22 = null; });
  }
  // 走進門：演完才接原本的（沒有門口那張畫＝馬上）。鈴鐺在門真的動的時候才響
  //   first＝第一次來：只推開一條縫就停（店主 2026-12-28「第一次不要直接走進門」），接黑幕旁白（鈴鐺在那裡響）與捏人，捏好的人再推開走進去（t22Inside）
  function t22Enter(next, first) { var t = UI.t22; if (!t || UI.auto) return next(); UI.panel.classList.add('leaving'); UI.top.classList.add('leaving'); t.enter(next, speed(), { stop: !!first, onHand: function () { sfx('door'); if (!first) sfx('bell'); } }); }
  function t22Inside(next, wait) { var t = UI.t22; if (!t || UI.auto || rm() || !t.state().hold) return false; t.enter(next, speed(), { who: mySpec(), wait: wait || 0, onOpen: function () { sfx('door'); } }); return true; }
  SCREENS.title = function () {
    var r = save.run, hasRun = !!(r && !r.over), overRun = !!(r && r.over), X22 = T22();
    if (X22) { setTop('', { help: true }); t22Snd(); } else setTop(esc(TU('game')), { links: (canCharEdit() ? [['捏角色', openCharEdit, 'char']] : []).concat([['唱片櫃', function () { openPage('shelf'); }, 'shelf'], ['台北', function () { go('taipei', { back: 'title' }); }, 'taipei']]), help: true });
    var panel = UI.panel; panel.classList.add('title');
    // 紀錄（店主 11-12）：「最遠：第 23 位」＋唱片櫃。第 D 波（SPEC-D §2.3）：最遠那一趟是關樂歷打的＝最遠旁標「關樂歷」；現在關著＝第一行最後小字「樂歷關」；
    //   棒三：試煉開了（trial.open ≥1）最遠寫短版「最遠 34（第 3 階 22）」（titleInfoLine）
    var infoLine = titleInfoLine();
    var offNow = careerOk() && save.career.off ? '<small class="cx-offon">' + esc(CU('offOn')) + '</small>' : '';
    var hint = hush('notes') ? '' : line('titleHint'), where = runWhere(r);
    var h = '<div class="lb-tbtns">';
    if (hasRun) {
      h += '<button type="button" class="lb-btn pri big wide col key" data-a="cont">' + esc(TU('cont')) + '<span class="sub">' + esc(where) + '</span></button>' +
        '<div class="row"><button type="button" class="lb-btn key" data-a="push">重新推門</button><button type="button" class="lb-btn key" data-a="quiet">安靜地重新推門</button></div>' +
        '<p class="lb-warn" aria-live="polite">' + esc(TU('abandonWarn', { where: where })) + '</p>';
    } else {
      h += '<button type="button" class="lb-btn pri big wide key" data-a="push">推門（有聲音）▸</button>' +
        '<button type="button" class="lb-btn big wide key" data-a="quiet">安靜地推門</button>' +
        (overRun ? '<button type="button" class="lb-btn wide" data-a="end">' + esc(TU('lastSummary')) + '</button>' : '');
    }
    // 頂點卡試做（?apex=1，店主 11-16）：跳過序章、直接開打（不走旁白、捏人、序章、挑種子；特價箱照策略自動挑三張）→ 來客畫面跳挑王牌面板
    //   新存檔（一派都還沒解鎖）：小字改成「先挑你的初始流派」（這一下會定下初始流派；審查 11-16）
    if (UI.apexTrial) h += '<button type="button" class="lb-btn wide col key" data-a="skip">' + esc(AU('skip')) + '<span class="sub">' + esc(AU(unlockedNow().length ? 'skipSub' : 'skipSubFirst')) + '</span></button>';
    // 第 D 波（SPEC-D §2.8-3）：既有三行（最遠＋唱片櫃、流派進度、攤位階梯）合成兩行——第二行＝樂歷（整行可點＝樂歷頁），流派進度、攤位階梯搬進樂歷頁。
    //   樂歷還沒到 Lv2（新帳號、序章那一趟）不出第二行，照舊出流派進度與攤位階梯
    var cxl = careerLineHTML(), trw = trialRowHTML();
    var unl = cxl ? '' : unlockLine();                   // 解鎖進度（店主 11-16）：「流派 1／3・下一派：經典流」；新玩家不出
    var lad = cxl || firstEver() ? '' : ladderLine();   // 第 C 波（SPEC-C §5.3）：店內攤位解鎖階梯一行「店內攤位 2/6｜再走 5 位開錄音室」
    var dc = dailyChip();
    h += '</div>' + (dc ? '<p class="lb-foot dl-chip"><button type="button" data-a="daily">' + esc(dc) + '</button></p>' : '') +
      (hint && !hasRun ? '<p class="lb-foot hint">' + esc(hint) + '</p>' : '') + (infoLine || offNow ? '<p class="lb-foot sm info"><span class="t">' + esc(infoLine) + '</span>' + offNow + '</p>' : '') +
      // 第 D 波棒三（SPEC-D §5.4）：推門那列（試煉開了才有）跟樂歷第二行包在一起——>600px 上下兩列、≤600px 併成同一列（style.css .lb-tcx.tier；標題區不加高）
      //   標題擠的時候（有一趟在打、?apex=1 多一顆跳過序章）≤700px 高就併成同一列、那一行說明不出（棒三審查：360×640、375×667、390×664 樂歷那行被擠出畫面）；run＝推門那列選的是下一趟
      (trw ? '<div class="lb-tcx tier' + (hasRun || UI.apexTrial ? ' tight' : '') + (hasRun ? ' run' : '') + '">' + trw + cxl + '</div>' : cxl) +
      (unl ? '<p class="lb-foot sm unl">' + lockIcon(10, true) + esc(unl) + '</p>' : '') +
      (lad ? '<p class="lb-foot sm ladder">' + esc(lad) + '</p>' : '') +
      (UI.discardedOld ? '<p class="lb-foot sm">規則改版了，舊的存檔已經清掉。</p>' : '') +
      // 唯讀一行（SPEC-B §2.1；兩個都有只出升級失敗）
      (UI.migrateFail || UI.poolMissing ? '<p class="lb-foot sm ro">' + esc(SU(UI.migrateFail ? 'migrateFail' : 'poolMissing')) + '</p>' : '');
    if (X22) h = t22HTML(r, hasRun, overRun, trw, dc);
    UI.top.classList.toggle('t22', !!X22); panel.classList.toggle('t22', !!X22); if (X22) UI.offs.push(function () { UI.top.classList.remove('t22', 'leaving'); panel.classList.remove('t22', 'leaving'); });
    var box = el('div', 'lb-screen' + (hasRun && UI.apexTrial ? ' runapex' : ''), h); panel.appendChild(box);   // runapex：矮螢幕收起今日推薦小籤（style.css 棒一審查）
    // 今天剛發推薦：老闆說一句（真的說出口才算提醒過＝來客那邊這次不再說；0.9 秒內就離開標題＝來客那邊說）
    if (!X22 && UI.dailyNew && dailyCard() && !hush('dailyNew')) { UI.dailyNew = false; later(function () { if (UI.screen === 'title' && !UI.intro && !UI.dailyNagged && dailyCard()) { UI.dailyNagged = true; stageSay('o', line('dailyNew'), 'owner', 3000); } }, 900); }
    // 第 D 波（SPEC-D §2.6-5）：開機入帳的吐司（第一次「你之前的樂歷我都記著呢…」、之後「上次的樂歷補記給你…」），升級接過場卡
    if (UI.careerDeposit || UI.careerRecurve) {
      var cd = UI.careerDeposit, crv = UI.careerRecurve; UI.careerDeposit = null; UI.careerRecurve = null;
      if (cd && !hush('deposit')) toast(CU(cd.first ? 'depositFirst' : 'depositMore', { n: cd.n, to: cd.to }), 'keep long');
      if (crv && !hush('deposit')) toast(CU('recurve', { n: crv.n }), 'keep long gold');                    // 第 I 波 I-0：曲線改了補級
      if ((UI.careerQ || []).length) later(function () {
        if (UI.screen !== 'title' || UI.going || UI.intro || UI.modal || UI.page) return;
        careerCards(UI.careerQ).then(function (v) { if (v === 'talent' && UI.screen === 'title' && !UI.going) openTalent(); });
      }, 1400);
    }
    // 主站「帶去店裡對決」帶進來（開機讀 ?card=）：吐司說明一次（第一次玩的人要先走完序章那一趟）
    if (UI.bringToast != null) {
      var bt = UI.bringToast; UI.bringToast = null;
      if (bt.charAt(0) === '!' && !card(bt)) toast(SU('bringLegend', { album: (card(bt.slice(1)) || {}).album || '' }), 'keep long');
      else if (bt) toast(SU(firstEver() ? 'bringToastFirst' : 'bringToast', { album: (card(bt) || {}).album || '' }), 'keep long');
      else toast(SU('bringMissing'), 'keep');
    }
    // 面板量出來要多高，舞台就收到放得下（B-title-375-clipped：警告那行永遠在畫面裡）
    var need = Math.max(130, Math.ceil(naturalH(box) + 8));
    cam('full', 'title', (UI.firstScreen || UI.camQuick) ? 0 : 450, need);
    stg('interact', X22 ? 'none' : 'title');
    place('o', 'counter', 'owner'); stg('pose', 'o', 'busy');
    hideActor('f'); hideActor('q1'); hideActor('q2');
    // 店裡的熟客（活店，SPEC-H §3.1）：第一次（接著是序章）店裡只有老闆；回訪 0–1 位站著翻＝crowdSync（go 跑完畫面才切）
    place('p', 'out', 'player'); stg('sil', 'p', true);
    stg('door', 'close'); stg('play', true); stg('dim', 1);
    // 旗標章：?apex=1「頂點卡試做」（右上）；第 D 波棒二 ?fac=1「流派試做」（只開它＝右上；兩個都開＝左上、兩顆並排）。
    //   矮螢幕（≤600px 高，375×548 標題區零餘裕：棒一 FINAL §3-3）兩個都開＝合成一顆「流派＋頂點卡試做」（style.css 照高度切）；章都是絕對定位、不佔面板高
    var fac2 = UI.fac && UI.apexTrial, mixed = fac2 && FAC() && FAC().apexSwap && FAC().apexSwap.on === false;   // 換一格退回「只標示」：章下小字（CONTRACT §5）
    var plate = el('div', 'lb-plate' + (fac2 ? ' flags2' : ''), '<b>品味對決<i>・</i>試做</b><small>dip vinyl game lab</small>' + (UI.apexTrial ? '<span class="apx">' + esc(AU('tag')) + '</span>' : '') +
      (UI.fac ? '<span class="fac">' + esc(FU('badge')) + '</span>' : '') + (fac2 ? '<span class="both">' + esc(FU('badgeBoth')) + '</span>' : '') +
      (mixed ? '<small class="mix">' + esc(FU('apexMixed')) + '</small>' : ''));
    if (X22) t22Mount(X22, box, r, hasRun); else { app().appendChild(plate); UI.decor.push(plate); }
    //   只標示小字（mixed）多一行：整塊往上提那一行的高，牌底照舊停在原處（不壓到下面的推門鈕；棒二 sim 退回只標示）
    var placePlate = function () { if (!plate.isConnected) return; var sh0 = UI.stageHost.getBoundingClientRect(), ar = app().getBoundingClientRect(), mx = mixed ? plate.querySelector('small.mix') : null;
      plate.style.top = Math.max(36, Math.round(sh0.bottom - ar.top - 26 - (mx ? mx.offsetHeight + 2 : 0))) + 'px'; };
    placePlate(); if (W.ResizeObserver) { var ro = new ResizeObserver(placePlate); ro.observe(UI.stageHost); UI.offs.push(function () { ro.disconnect(); }); }
    var armed = null, armedAt = 0;
    var unarm = function (b) { if (!ace10()) return; qsa('[data-a=push],[data-a=quiet],[data-a=skip]', box).forEach(function (x) { if (x._lab == null) x._lab = x.innerHTML; if (x === b) return; x.classList.remove('armed'); if (x.innerHTML !== x._lab) x.innerHTML = x._lab; }); };   // 改按另一顆：前一顆的字也還原（v143 審查）；要在換字之前叫
    var tooSoon = function (e) { var t = now(); if (t - armedAt >= (ace10() && e.isTrusted ? SPOT_GAP : 300)) return false; if (ace10() && e.isTrusted) armedAt = t; return true; };   // 新牌桌、真的手指／鍵盤：0.7 秒，太快就重新等（跟「到這裡就好」「再挑戰一趟」一樣，RULINGS 239）
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || UI.going) return;
      var act = b.getAttribute('data-a');
      if (act === 'push' || act === 'quiet') {
        if (hasRun && armed === act && tooSoon(e)) return;                     // 一次觸控算成兩下、連點兩下、按住 Enter：不算第二下（那句「再按一次」還沒看到）
        if (hasRun && armed !== act) {
          armed = act; armedAt = now(); unarm(b);
          qsa('[data-a=push],[data-a=quiet]', box).forEach(function (x) { x.classList.toggle('armed', x === b); });
          b.textContent = act === 'push' ? '再按一次：重新推門' : '再按一次：安靜地重新推門';
          box.classList.add('warned');
          sfx('tick');
          return;
        }
        pushDoor(act === 'push' && (!X22 || t22SndOn()));
      } else if (act === 'skip') {
        if (hasRun && armed !== 'skip') {                                    // 有一趟在打：跟重新推門一樣，再按一次才放棄
          armed = 'skip'; armedAt = now(); unarm(b);
          qsa('[data-a=push],[data-a=quiet],[data-a=skip]', box).forEach(function (x) { x.classList.toggle('armed', x === b); });
          b.textContent = AU('skipAgain'); box.classList.add('warned'); sfx('tick');
          return;
        }
        if (hasRun && tooSoon(e)) return;
        skipToApex();
      } else if (act === 'end') go('end');
      else if (act === 'daily') { sfx('tick'); openBooth(); }
      else if (act === 'career') { sfx('tick'); openPage('career'); }
      else if (X22 && act === 'char') openCharEdit();
      else if (X22 && act === 'shelf') openPage('shelf');
      else if (X22 && act === 'taipei') go('taipei', { back: 'title' });
      else if (act === 'tierDn' || act === 'tierUp') { sfx('tick'); trialSetPick(trialNow().pick + (act === 'tierUp' ? 1 : -1)); }   // 第 D 波棒三：推門那列 ‹ ›
      else if (act === 'tierInfo') { sfx('tick'); trialSheet(); }
      else if (act === 'cont') {
        UI.going = true;
        var f = FX(); var want = X22 ? t22SndOn() : save.settings.sound === true; if (X22) save.settings.sound = want;
        if (f) { try { if (f.init) f.init(); f.unlockFromGesture(want); } catch (_) {} }
        if (save.run && !save.run.over && E.nextStep(save.run) === 'stall') wcLog('resumeInStall');   // 上線後記（SPEC-C §15）：在攤位中關掉 App、回來續玩（選組前也算）
        ensurePlayer(); t22Enter(resumeRun);
      }
    });
  };
  // 店內攤位解鎖階梯（第 C 波 SPEC-C §5.3；engine.stallLadder 看最遠紀錄）：「店內攤位 2/6｜再走 5 位開錄音室」；全開＝「店內攤位 6/6」
  function ladderLine() {
    if (!E.stallLadder || !C.waveC) return '';
    var L = null; try { L = E.stallLadder(C, save.best.far | 0); } catch (_) { return ''; }
    if (!L) return '';
    var nm = function (k) { return ((C.waveC && C.waveC.stations) || {})[k] || k; };
    return L.next ? WU('ladder', { a: L.n, b: L.total, n: L.next.left, name: nm(L.next.id) }) : WU('ladderAll', { a: L.n, b: L.total });
  }
  // 跳過序章、直接玩輔助卡版（?apex=1，店主 11-16）：放棄進行中的那一趟 → 開一趟非序章的（王牌沿用上次那派／那張，沒有就經典流預設）
  //   → 特價箱照引擎策略自動挑三張 → 來客畫面；挑王牌面板由 apexIntroOnNight 跳（每次走這條路都跳，讓你換一張再打）
  //   解鎖制（店主 11-16）：從沒挑過派的新存檔（unlockedNow() 是空的）先三選一挑初始流派（老闆說「先挑一派…」），挑了才開這一趟
  //   審查 11-16：三選一開著時把標題招牌收起來（舞台縮小後招牌會移到面板標題上，蓋住「其他流派，打倒傳說藏家再解鎖」那句）；
  //   面板右上 ✕＝不挑、回標題（招牌回來；這一下會定下初始流派，按錯可以退）
  function skipToApex() {
    if (UI.going || !UI.apexTrial) return;
    var f = FX(), want = save.settings.sound !== false;
    if (f) { try { if (f.init) f.init(); f.unlockFromGesture(want); if (f.setSpeed) f.setSpeed(speed()); } catch (e) { console.error(e); } }
    if (save.settings.sound == null) save.settings.sound = want;
    ensurePlayer();
    if (!unlockedNow().length) {
      UI.going = true;
      tlog('apex', 'firstPick', {});
      var plate = qs('.lb-plate', app()); if (plate) plate.style.visibility = 'hidden';
      acePickPanel(null, { defaultTier: tierOfCard(tonightId()) || 'hall', noTut: true, cancel: true }, { prompt: TU('firstPick') }).then(function (tier) {
        UI.going = false;
        if (UI.screen !== 'title') return;
        if (!tier) { tlog('apex', 'firstPickCancel', {}); go('title'); return; }     // ✕：不挑，標題重畫（招牌、按鈕回來）
        skipStart(TIERS.indexOf(tier) >= 0 ? tier : 'hall');
      });
      return;
    }
    skipStart(TIERS.indexOf(save.lastAce) >= 0 ? save.lastAce : unlockedNow()[0]);
  }
  function skipStart(tier) {
    abandonRun(save.run); save.run = null;
    createRun({ ace: tier, prologue: false, seeds: [] });
    var r = save.run;
    if (r && E.canBargainPick(r)) {
      var ch = E.bargainPolicy ? E.bargainPolicy(r, C) : null;
      var ids = (ch && Array.isArray(ch.ids)) ? ch.ids : r.shop.bargain.slice(0, E.CFG.bargainPick || 3);
      var res = E.choose(r, C, { type: 'bargainPick', ids: ids.slice() });
      if (res && res.ok) res.effects.forEach(function (x) { if (x.gainCard) gotCard(r, x.gainCard); });
    }
    save.seen.apexPick = false;                          // 每次走這條路都跳挑王牌面板
    persist();
    tlog('apex', 'skip', { tier: tier });
    go('night');
  }
  function pushDoor(withSound) {
    if (UI.going) return;
    UI.going = true;
    var f = FX();
    if (f) { try { if (f.init) f.init(); f.unlockFromGesture(withSound); if (f.setSpeed) f.setSpeed(speed()); } catch (e) { console.error(e); } }
    save.settings.sound = withSound;
    ensurePlayer(); persist();
    stg('sil', 'p', false);
    if (firstEver() && withSound && f && f.music && f.music.preload) {
      try { f.music.preload([card(tonightId())].filter(Boolean)); } catch (e) { console.error(e); }
    }
    var fe = firstEver(), iw = fe && introWanted(); t22Enter(function () { if (fe) { if (iw) playIntro(); else startPrologue(); } else startAgain(); }, iw);
  }
  // ---- 開頭旁白＋玻璃倒影捏人（店主 11-10 定稿；只在第一次推門）：黑幕兩句 → 捏人（玻璃門上的倒影，「先隨便」可略過）→ 序章從 O2 接下去
  //   捏過人（save.seen.glass）、序章中途放棄又推門：只念第一句就接 O2。網站上捏過的小人（dip-character）＝預設（ensurePlayer）
  //   ?debug=1 預設不演（既有 e2e 從 O2 開始）；&intro=1 才演（tests/e2e-intro.mjs）
  function introWanted() { return !!(C.intro && C.intro.lines && C.intro.lines.length) && !(DEBUG && QS.intro !== '1'); }
  function playIntro() {
    var IN = C.intro, lines = IN.lines.slice(0, (save.seen.glass || !canCharEdit()) ? 1 : 2);
    var veil = el('div', 'lb-intro', '<p class="tx" aria-live="polite"></p><span class="nx" aria-hidden="true">▼</span>');
    veil.setAttribute('role', 'dialog'); veil.setAttribute('aria-modal', 'true'); veil.setAttribute('aria-label', '開頭旁白'); veil.tabIndex = -1;
    app().appendChild(veil); UI.intro = veil;
    // 底下的標題畫面（頂欄、舞台、按鈕）Tab 不到、讀屏讀不到；收尾時還原
    var inerted = [].slice.call(app().children).filter(function (c) { return c !== veil && !c.hasAttribute('inert'); });
    inerted.forEach(function (c) { c.setAttribute('inert', ''); });
    try { veil.focus({ preventScroll: true }); } catch (_) {}
    var tx = qs('.tx', veil), nx = qs('.nx', veil), i = -1, armed = false, ended = false, tm = 0;
    // 計時器自己管（不放 UI.timers）：舞台晚到時開機會再 go('title') 一次，cleanup() 不能把旁白的計時器清掉（審查 F7）
    var timers = [];
    var after = function (fn, ms) { var t = setTimeout(fn, Math.max(0, ms) / speed()); timers.push(t); return t; };
    var f = FX(); if (soundOn() && f && f.rainStart) try { f.rainStart(); } catch (_) {}
    tlog('intro', 'start', { lines: lines.length });
    function next() {
      if (ended) return;
      clearTimeout(tm); armed = false; nx.classList.remove('on');
      i++;
      if (i >= lines.length) return lines.length > 1 ? glassEdit() : finish();
      tx.classList.remove('in'); void tx.offsetWidth;
      tx.textContent = lines[i].text; tx.classList.add('in'); veil.setAttribute('data-line', lines[i].id);
      tlog('intro', 'line', { id: lines[i].id });
      if (i === 0) after(function () { sfx('bell'); }, 900);          // 「門上的鈴鐺清脆一響」（O2 的門晃不再響第二次，ctx.quietDoor）
      after(function () { armed = true; nx.classList.add('on'); }, UI.auto ? 0 : 700);
      if (selfGo()) tm = after(next, UI.auto ? 120 : Math.min(6500, 1400 + 140 * lines[i].text.length));   // 12-10 回饋六：真玩家等點（▼）才換句；自動遊玩與 ?fast=1 照舊給足閱讀時間自己走
    }
    veil.addEventListener('click', function () { if (armed && !veil.classList.contains('edit')) next(); });
    veil.addEventListener('keydown', function (e) {
      if (veil.classList.contains('edit') || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); if (armed) next();
    });
    var ed = null;
    function glassEdit() {
      veil.classList.add('edit'); tx.textContent = '';
      ensurePlayer();
      var host = el('div', 'lb-intro-ed'); veil.appendChild(host);
      // 剛冒出來的捏人畫面先不收點擊：I2 上連點兩下，第二下會按到底下的「完成」（審查 F0）
      host.style.pointerEvents = 'none';
      timers.push(setTimeout(function () { host.style.pointerEvents = ''; }, 600));   // 真人的連點是實際時間，不跟動畫加速縮短
      var gone = false;
      var proceed = function (r, skip) {
        if (gone || ended) return false; gone = true;
        if (r && r.spec) { save.player.name = r.name; save.player.avatar = r.spec; }
        save.seen.glass = true; persist();
        tlog('intro', 'glass', { skip: !!skip });
        finish();
        return false;                                       // 捏人畫面留著，跟黑幕一起淡進店裡（不閃白，審查 F1）
      };
      try {
        ed = W.DipLabCharEdit.open(host, { name: save.player.name, spec: save.player.avatar }, {
          title: IN.title, scene: 'glass', skip: IN.skip, sfx: ace10() ? sfx : null,
          onSave: function (r) { return proceed(r, false); },
          // 「先隨便」／Esc：畫面上現在這個就是你（沒動過＝網站上的小人或隨機給的那個），不丟掉已經改的
          onCancel: function () { return proceed(ed ? ed.get() : null, true); }
        });
      } catch (e) { console.error(e); }
      UI.charEd = ed;
      if (!ed) return proceed(null, true);
      try { ed.el.tabIndex = -1; ed.el.focus({ preventScroll: true }); } catch (_) {}
      autoAct(function () { if (ed) proceed(ed.get(), true); });   // 自動遊玩：先隨便
    }
    function finish() {
      if (ended) return; ended = true;
      timers.forEach(clearTimeout); timers = [];
      inerted.forEach(function (c) { c.removeAttribute('inert'); });
      // 站在門口來的：黑幕淡掉＝回到店門口，剛捏好的人把門推開走進去，才換店裡；沒有門口那張畫＝照舊，黑幕底下先換好店裡、劇本等黑幕淡完才開始（O2 老闆抬頭看得到）
      if (!t22Inside(function () { startPrologue({ quietDoor: true }); }, INTRO_FADE)) startPrologue({ fromIntro: true });
      veil.classList.add('out');
      setTimeout(function () {
        if (ed) { try { ed.close(); } catch (_) {} }
        if (UI.charEd === ed) UI.charEd = null;
        veil.remove(); if (UI.intro === veil) UI.intro = null;
      }, rm() ? 0 : INTRO_FADE);
    }
    after(next, 40);                                        // 空的 live region 先掛上去，第一句下一刻再填（讀屏才念得到）
  }
  var INTRO_FADE = 750;
  // ======================================================================= 開新的一趟（無限試煉：同一天第幾趟＝runNo；配件照 v4 帶到下一趟，最多 3 件，裁定 7）
  function runsIn(runs, k) { return runs.filter(function (n) { return n && n.seedKey === k; }).length; }
  function runsFor(k) { return runsIn(save.runs, k); }
  // 同一天第幾趟（runNo）：save.runSeq[seedKey] 只增不減（審查 #5：runs 只留 50 筆，數陣列會卡在 51 → 之後每一趟都一模一樣）
  function nextRunNo(k) {
    var Q = save.runSeq || (save.runSeq = {});
    var n = Math.max(Q[k] | 0, runsFor(k)) + 1;
    delete Q[k]; Q[k] = n;                                   // 最近用的排最後；只留最近 40 天
    var ks = Object.keys(Q); while (ks.length > 40) delete Q[ks.shift()];
    return n;
  }
  function createRun(o) {
    var k = o.seedKey || seedKey();                     // o.seedKey、o.runNo：試玩面板「v7」那一段指定這一趟的種子與第幾趟（色背與全關對照要同一位客人、翻面那一顆要換種子找局面）；平常沒給＝今天的、往下數
    // 種子（第二趟起；序章那一趟不挑）：只收擁有、不是頂點卡的（引擎再擋一次）；主站帶來的那張（save.bring）不用擁有，這一趟可以當種子
    var brought = o.prologue ? null : bringNow();
    var seeds = o.prologue ? [] : (o.seeds || []).filter(function (id) { return (isOwned(id) || id === brought) && E.canSeed(C, id); });
    // 帶來的那張用一次就沒了（不管這次有沒有當種子）；當種子的算認識（包包裡有它），不算擁有（一趟留一張的候選照舊不列種子）
    var tookBring = !o.prologue && !!brought && seeds.indexOf(brought) >= 0;
    if (!o.prologue && save.bring) save.bring = null;
    // 解鎖制（店主 11-16）：一派都還沒解鎖＝新玩家，這次挑的就是初始流派（預設那張下面記成擁有，src 'start'）；
    //   有解鎖的派、卻挑了鎖著的（介面該擋；保險）→ 改用上次那派／第一個解鎖的派
    var un = unlockedNow(), first = !un.length;
    if (!first && un.indexOf(o.ace) < 0) o.ace = un.indexOf(save.lastAce) >= 0 ? save.lastAce : un[0];
    var nro = { seedKey: k, runNo: o.runNo > 0 ? o.runNo | 0 : nextRunNo(k), ace: o.ace, prologue: !!o.prologue, relics: o.prologue ? [] : (save.relics || []).slice(), seeds: seeds,
      want: (save.want || []).slice(-200) };
    if (!o.prologue && Array.isArray(o.gifts)) nro.gifts = o.gifts.slice();   // 老闆送的自己挑了哪幾張（pick5Flow；沒挑過那一頁＝不加這欄）       // 想要清單快照（SPEC-B §5.2）
    // 店主 12-10（FEEDBACK-1 一：「我點開沒有新東西還是長一樣」）：序章那一趟也要 v7 快照。序章打完是同一趟接著打第 1 位，沒有快照＝新玩家整個第一趟都是舊規則。
    //   engine newRun 本來就有這個參數（sim 量測一直這樣跑）；序章那一場本身照舊規則、舊畫面（fightSetup 在 prologue 不傳 v7；畫面 v7r 在 'pending' 回 false）
    if (o.prologue) nro.v7Prologue = true;
    if (o.prologue && o.guessRight) nro.guessRight = true;   // 店主 12-10：序章猜唱片猜中＝這一趟開局多 C.guessBonus.money（engine newRun 加、記 run.guess；沒猜中不加這欄）
    // 第 C 波（SPEC-C §3.4、§4.7、§4.8）：最遠紀錄（攤位解鎖）、寶箱保底（跨趟）、新手保底（上一趟沒到第 10 位；含新帳號第一趟；中繼點開局不給）、中繼點開局
    var from = !o.prologue && posInt(o.from) && o.from > 1 ? o.from : 0, lastRun = save.runs.length ? save.runs[save.runs.length - 1] : null;
    nro.bestFar = save.best.far | 0; nro.chestDry = save.chestDry | 0;
    nro.safety = !from && (!lastRun || (lastRun.reached | 0) < 10);
    if (from) nro.from = from;
    if (!from && !lastRun) nro.firstRun = true;        // 第 I 波 I-2（CONTRACT §0）：新帳號第一趟＝沒有上一趟（上場制 firstRunFrom 起；開關關著引擎不看）
    // v9 對決線 D11（NOTES-DUEL「開局與存檔」）：新帳號第一趟（沒有上一趟、不是中繼點開局）第 1 位示範一次偷換。只走玩家真的開一趟那條路（o.demo9：挑王牌之後 acePickAndCreate）；
    //   試玩面板（tryV7Run／tryDig／tryMarket）、?apex=1 跳過序章（skipStart）、切磋都不給。這一趟沒有 v9 的 demo 規則＝引擎不看這欄
    if (o.demo9 && !from && !lastRun) nro.v9demo = true;
    if (UI.apex && !o.prologue && lastAceIdFor(o.ace)) nro.aceId = lastAceIdFor(o.ace);   // 頂點卡試做：沿用上次挑的那張（旗標關時不加這欄）
    if (growOn() && E.aceLvsOf) { var lvs = E.aceLvsOf(C, save.aceXp || {}); if (Object.keys(lvs).length) nro.aceLvs = lvs; }   // v6 第 3 段王牌養成：這一趟開局的等級（只給 Lv2 起；沒立功過不加這欄）
    if (o.v7 != null) nro.v7 = o.v7; else if (V7Q != null) nro.v7 = V7Q;                     // v7（?v7=…；沒帶不加這欄＝照 C.v7）：engine newRun 快照進 run.v7（序章那一趟靠上面的 v7Prologue 才寫）
    if (o.v8 != null) nro.v8 = o.v8; else if (V8Q != null) nro.v8 = V8Q;                     // v8（?v8=…；沒帶不加這欄＝照 C.v8）：engine newRun 快照進 run.v8（序章那一趟也寫；序章那一場本身沒有）
    if (o.v9 != null) nro.v9 = o.v9; else if (V9Q != null) nro.v9 = V9Q;                     // v9（?v9=…；沒帶不加這欄＝照 C.v9）：engine newRun 快照進 run.v9（序章那一趟也寫；一條規則都沒開＝不寫）
    if (o.cond === false || (o.cond == null && CONDQ === '0')) nro.cond = false;              // 片況（?cond=0；沒帶不加這欄＝照 C.cond；2026-12-24）：engine newRun 快照進 run.cond；false＝這一趟照舊用聽膩
    if (o.v15 === false || (o.v15 == null && V15Q === '0')) nro.v15 = false;                 // v15（?v15=0；沒帶不加這欄＝照 C.v15）：engine newRun 快照進 run.v15；false＝這一趟照原本的
    if (o.v16 != null) nro.v16 = o.v16; else if (V16Q != null) nro.v16 = V16Q === '0' ? false : V16Q;   // v16（?v16=0；沒帶不加這欄＝照 C.v16）
    if (o.v18 != null) nro.v18 = o.v18; else if (V18Q === '0') nro.v18 = false;
    if (o.v17 != null) nro.v17 = o.v17; else if (V17Q != null) nro.v17 = V17Q === '0' ? false : V17Q;   // v17（?v17=0；沒帶不加這欄＝照 C.v17）
    if (save.cat17 > 0) nro.cat = save.cat17;                                                          // 店貓跟你多熟：跟著存檔走，換一趟也記得
    if (UI.fac) nro.fac = true;                        // 第 D 波棒二（?fac=1；CONTRACT §1）：存進 run.fac（序章那場引擎自己不給；之後續玩照 run，不看網址）。旗標關時不加這欄
    // 第 D 波棒三（build3/CONTRACT §3）：派樹（?fac=1 才給；關樂歷＝{}）。沒點過樹＝{}（＝棒二的 ?fac=1）
    if (UI.fac && E.treeArgs && careerOk()) { try { nro.facTal = E.treeArgs(C, save.career, o.ace) || {}; } catch (e) { console.error(e); } }
    // 第 I 波 I-3a 錄音室試錄（SPEC-D §3.8；CONTRACT §3.2）：這一派熟練到第 III 層（treeLv3，預設 Lv5）＝這一趟可以試錄第 III 層。旗標關時不加這欄
    //   修正棒（11-22 審查）：只在市集模式給（C 波二選一的錄音室是 demo、用不到；給了會讓讀檔把 C 波算命物件轉成陣列＝pick 不逐字）
    if (UI.fac && E.treePoints && careerOk() && E.fairOn && E.fairOn(C)) { try { if (E.treePoints(C, save.career, o.ace).level >= (E.treeLv3 ? E.treeLv3(C) : 5)) nro.facLv3 = true; } catch (e) { console.error(e); } }
    // 第 D 波棒三試煉階級（SPEC-D §5.3；CONTRACT §2）：推門那列選的那一階（pick 夾在 0…open）；第 0 階不加這欄（＝沒開過試煉的帳號 newRun 逐字不變）。序章那一趟不給
    var tierPick = !o.prologue && E.trialPick ? trialPickNow() : 0;
    if (tierPick > 0) nro.tier = tierPick;
    // 第 D 波（SPEC-D §2.3、§2.4；CONTRACT §3.1-5）：樂歷天賦與階梯（talent／seedMax／relicPick／goldAdd；Lv8 前只有錢類、關樂歷＝什麼都不給）。序章那一趟不給
    if (!o.prologue) Object.assign(nro, careerArgs(nro.v9));
    UI.careerQ = [];                                   // 新的一趟開了：上一趟沒演完的過場卡不再演（抽到的盤早就收進唱片櫃）
    if (E.unlockedTiers) Object.assign(nro, unlockArgs(null, first ? o.ace : null));
    var r = E.newRun(C, nro);
    // v7 C3 帶一件開局（PLAN §1-j、RULINGS 4）：上一趟留下兩件以上＝這一趟先帶清單第一件（engine relicStart 的預設），可以挑的那幾件記在 r.carryAsk；
    //   第 1 位的來客畫面（挑王牌面板關掉之後）開帶一件面板，確認時 E.carrySet 改帶挑的那件。沒得挑、v7 關、序章那一趟＝carryOffer 回 null 或 ask false，這一欄不加
    var co7 = !o.prologue && !UI.auto && typeof E.carryOffer === 'function' && typeof E.carrySet === 'function' ? E.carryOffer(C, nro.relics, nro) : null;
    if (co7 && co7.ask && co7.n === 1 && r.v7) r.carryAsk = co7.list.slice();
    if (careerOk()) (UI.liveLv || (UI.liveLv = {}))[runTag(r)] = careerLv().level;   // 第 I 波 I-0：攤位頂列樂歷細條的起點（這一趟跨過一級才閃）
    r.tut = null;                                     // tut：null＝還沒選、true＝老闆帶的那場（教學）、false＝直接打／教學結束
    r.farBefore = save.best.far | 0;                  // 結算的「新紀錄」：跟開這一趟之前的最遠比
    if (!o.prologue && careerOk() && save.career.off) r.careerOff = true;   // 關樂歷那一趟（recordRun 記 runs[k].off；樂歷照拿）
    r.got = r.bag.slice();                            // 這一趟收進包包的（老闆送的、種子也算，裁定 9）
    save.run = r; save.lastAce = o.ace;
    if (first) shelfOwn(C.aces[o.ace], 'start');            // 新玩家：初始流派預設那張算擁有（＝那派解鎖；之後換派也不會鎖回去）
    // 當種子帶來的那張記成「這一趟認識的」（at＝這一趟 seedKey#runNo，NEW 章、「這一趟新認識」才找得到；審查：之前在 save.run 設好前記，at 少了 #runNo）
    if (tookBring) shelfAdd(brought);
    // 挑過這個王牌：那組送的四張算擁有（src 'gift'，不是金框；種子佔掉的那幾格也算）；王牌本身照舊只是認識（頂點卡維持老闆三選一）
    shelfAdd(aceIdOf(r)); giftsFor(o.ace).forEach(function (id) { shelfOwn(id, 'gift'); });
    persist();
    return r;
  }
  function tierOfCard(id) { for (var i = 0; i < TIERS.length; i++) if (C.aces[TIERS[i]] === id) return TIERS[i]; return null; }
  function tonightId() { return C.aces[TIERS[E.fnv1a32(seedKey() + '#tonight') % 3]]; }
  // ---- 序章（D §2）：推門 → 今晚那張響起＋兩句描述 → 猜歌 → 挑王牌 → 老闆翻箱、四張 → 特價區三張 → 櫃檯八張入袋 → 後走道嗆聲 → 兩顆接受對決
  //   沒開聲音（安靜地推門）照同一份劇本：描述照念、猜歌照猜，只是不出聲（v3 的 quietPrologue 分支已刪）
  //   o.fromIntro（開頭旁白接過來）：門鈴旁白已經響過，O2 的門晃不再響；劇本等黑幕淡完（INTRO_FADE）才開始
  function startPrologue(o) {
    o = o || {};
    var tonight = tonightId();
    var ctx = { flags: {}, quiet: !soundOn(), tonightId: tonight, tonightTier: tierOfCard(tonight), defaultTier: tierOfCard(tonight), quietDoor: !!(o.fromIntro || o.quietDoor) };
    ctx.onBeat = function (b) { guessBonusBeat(b, ctx); };          // 店主 12-10：猜中的吐司（12-13 起掛在 O8r「……你眼光真不錯。」）
    abandonRun(save.run); save.run = null; persist();
    go('scene', { p: 'door', f: 'hide', o: 'counter', noCrowd: true, stripState: { ace: null, bag: [] }, start: function (sc) {
      UI.nowHide = true; UI.offs.push(function () { UI.nowHide = false; });
      var dlg = Dialogue(sc, ctx);
      var run = function () { dlg.run(C.script.prologue, function (ui, b) { return prologueUi(ui, b, sc, dlg, ctx); }); };
      if (o.fromIntro && !rm() && !UI.auto) later(run, INTRO_FADE * speed()); else run();
    } });
  }
  // 挑王牌之後只建 run（包包 4 張），不畫包包條：封面要等 O14 櫃檯看過才飛進來
  //   解鎖制（店主 11-16）：新玩家三派都能挑（第一次挑＝初始流派）；已經有解鎖的派（序章中途放棄又重來）＝只能挑解鎖的
  function acePickAndCreate(sc, ctx, b, prologue) {
    var un = unlockedNow(); ctx.open = un.length ? un : null;
    return acePickPanel(sc, ctx, b).then(function (tier) { createRun({ ace: tier, prologue: prologue, guessRight: !!(prologue && ctx.flags && ctx.flags.guessBonus), demo9: true }); stripTake(sc, { ace: aceIdOf(save.run) }, UI.takeRects); UI.takeRects = null; return tier; });   // guessRight：序章猜中有賞（店主 12-10）
  }
  function resumePrologueAfterBargain() {
    var tonight = tonightId();
    var ctx = { flags: {}, quiet: !soundOn(), tonightId: tonight, tonightTier: tierOfCard(tonight), defaultTier: tierOfCard(tonight), acePicked: true };
    var seen = false;
    ctx.skipBeat = function (b) { if (b.id === 'O14') seen = true; return !seen; };
    go('scene', { p: 'sale', f: 'hide', o: 'counter', noCrowd: true, stripState: null, start: function (sc) {
      var dlg = Dialogue(sc, ctx);
      dlg.run(C.script.prologue, function (ui, b) { return prologueUi(ui, b, sc, dlg, ctx); });
    } });
  }
  function canTutorial() { var T = TUT(); return !!(C && C.tutorial && C.tutorial.script && T && typeof T.duelHooks === 'function' && typeof T.startDuelLesson === 'function'); }
  function prologueUi(ui, b, sc, dlg, ctx) {
    if (ui === 'guess') return guessPanel(sc, ctx, b);
    if (ui === 'acePick') return acePickAndCreate(sc, ctx, b, true);
    if (ui === 'recs') { var r0 = save.run, g0 = r0 ? giftsFor(r0.ace) : []; return recsPanel(g0, b).then(function (x) { stripTake(sc, { bag: r0 ? r0.bag.slice() : [] }, UI.takeRects); UI.takeRects = null; return x; }); }
    if (ui === 'bargain') return bargainPickFlow(b.prompt).then(function (x) { stripMore(sc, stg('hotRect', 'sale') || anchorOf('p')); return x; });
    if (ui === 'duel') {
      // 兩顆一律出現（D §2）：第 0 顆「看向老闆」＝老闆帶的那場（教學；教學程式不在時照課表打、只是沒有遮罩）、第 1 顆「手伸進袋子」＝直接打
      var items = (Array.isArray(b.prompts) && b.prompts.length) ? b.prompts.slice(0, 2) : [b.prompt || '▶ 品味對決'];
      var autoI = items.length > 1 ? (UI.auto && UI.auto.tut ? 0 : 1) : 0;
      return dlg.menu(items, { autoIndex: autoI, subs: Array.isArray(b.promptSubs) ? (ace10() && b.promptSubs12 || b.promptSubs).slice(0, 2) : null }).then(function (i) {
        var r = save.run; if (!r) return go('title');
        var tut = items.length > 1 && i === 0;
        r.tut = tut; persist();
        // 整合版面 b：對話框不清空——老闆那句（O21）留著，三人走到唱盤、遇敵，一直到盤面滑進來（ghostPanel hold）；只收掉 ▼
        dlg.hold();
        // 選完才走：老闆帶路到唱盤後面、兩人到兩側，三人站定才遇敵（D §3）
        return dlg.steps((C.blocking && C.blocking.toDuel) || [], 'toDuel').then(function () {
          // 教學那條路：三人站定後，老闆攤開猜歌那三張講相剋的道理（店主 11-12）；跳過教學那條路不受影響
          return tut ? tutIntroPanel(sc) : null;
        }).then(function () {
          beginFight({ tutorial: tut, overlay: tut && canTutorial(), enter: true, prewalked: true });
          return new Promise(function () {});
        });
      });
    }
    return Promise.resolve();
  }
  // ---- 再挑戰一趟（≤10 秒）：門晃 → 老闆一句「老樣子，《王牌》。」（店主 11-13：開局不再挑王牌，沿用 save.lastAce；想換＝來客畫面第 1 位開打前點老闆）
  //   →（第二趟起）從唱片櫃挑種子 → 走到特價箱挑三張（D §2「第一個自己決定牌組的選擇」）→ 來客（第 1 位）
  function giftKeepLine(r) {                          // 帶了自己的唱片＝老闆送的少幾張（engine startBag）：照真的張數說
    var n = r ? r.bag.filter(function (id) { return !E.isSeed(r, C, id) && E.isGift(r, C, id); }).length : 5;
    return !n ? '' : (n >= 5 ? AT('giftKeep') : AT('giftKeepN', { n: '零一兩三四'.charAt(n) })).replace(/^「|」$/g, '');
  }
  function gearBack(r) {                              // 上一趟只留下一件配件＝自動帶過來、不問（兩件以上才有「挑一件帶著」那頁）：老闆拿出來時說一聲，不然身上忽然多一件（v143 試玩）
    var L = (r && r.relics) || [], R = L.length === 1 && !r.carryAsk ? relicOf(L[0]) : null;
    if (R && R.name) later(function () { if (save.run === r) toast(P12U('gearBack', { name: R.name }), 'keep'); }, 500);
  }
  function startAgain() {
    var tier = TIERS.indexOf(save.lastAce) >= 0 ? save.lastAce : 'hall';
    var aceId = (UI.apex && lastAceIdFor(tier)) || aceDefault(tier);   // 輔助牌模式：上次挑的那張（沒挑過＝那派預設；旗標關＝C.aces）
    var ctx = { flags: {}, quiet: !soundOn(), defaultTier: tier, vars: { ace: (card(aceId) || {}).album || '' } };
    var tc = TRY && save.run && save.run.tryc && !!tryCondMine();      // 試玩面板那一趟按「再挑戰一趟」：接著開的也算試玩的，自己那一趟才回得去
    abandonRun(save.run); save.run = null; persist();
    go('scene', { p: 'door', f: 'hide', o: 'counter', stripState: { ace: aceId, bag: [] }, start: function (sc) {
      var dlg = Dialogue(sc, ctx);
      dlg.run(C.script.again).then(function () {
        // 老闆那句說完、走去特價箱之前：從唱片櫃挑種子（店主 11-13 §1 裁定 2；櫃裡沒有能帶的就跳過）
        //   第 C 波（SPEC-C §4.7）：挑完種子多一步「從哪裡開始？」（第 1 位＋打到過的中繼點；只有第 1 位不出現）
        return (pick5On() ? pick5Flow(tier) : seedPickFlow(tier)).then(function (x) {
          var p5 = x && !Array.isArray(x) ? x : null, seeds = p5 ? p5.seeds : x || [];
          return cpPickFlow().then(function (from) { createRun({ ace: tier, prologue: false, seeds: seeds, gifts: p5 ? p5.gifts : null, from: from }); if (tc) { save.run.tryc = 1; persist(); } topLabel(); if (ace10()) { dlg.clear(); if (UI.camName !== 'full') cam('full'); var gk = p5 ? '' : giftKeepLine(save.run); if (gk) stageSay('o', gk, 'owner', 2600); gearBack(save.run); return stripMore(sc, anchorOf('o')); } });   // 等那幾張飛進底下那排，才往特價箱走（不然小封面飛在面板上面、底下那排被蓋住）
        });
      }).then(function () {
        dlg.clear();
        return draftFlow(sc);                           // 中繼點開局：快速選秀補到下限（撿盤 k、升級 m；沒有就直接過）
      }).then(function () {
        return dlg.steps((C.blocking && C.blocking.toSale) || [], 'toSale');
      }).then(function () {
        return bargainPickFlow((C.shopUi && C.shopUi.bargainPrompt) || '');
      }).then(function () { go('night'); });
    } });
  }
  // ---- 中繼點開局（第 C 波 SPEC-C §4.7；stalls.js 的面板）：「從哪裡開始？」→ N；選秀（pending draft）做完才往特價箱走
  function cpPickFlow() {
    var X = W.DipLabStalls;
    if (!UI.stallsOk || !X || !X.cpPick) return Promise.resolve(1);
    return X.cpPick().then(function (n) { return posInt(n) ? n : 1; }, function () { return 1; });
  }
  function draftFlow(sc) {
    var r = save.run, X = W.DipLabStalls;
    if (!r || !r.pending || r.pending.type !== 'draft') return Promise.resolve();
    if (!UI.stallsOk || !X || !X.draft) return Promise.resolve();
    return X.draft({ sc: sc });
  }
  // 選秀途中重新整理（resumeRun step 'draft'）：回到店裡（櫃檯前），從存好的那一題接著選 → 走去特價箱 → 來客（第 N 位）
  function draftResume() {
    var r = save.run;
    if (!UI.stallsOk) { save.run = null; persist(); return go('title'); }
    go('scene', { p: 'pay', f: 'hide', o: 'counter', stripState: stripFromRun(), start: function (sc) {
      var dlg = Dialogue(sc, {});
      draftFlow(sc).then(function () {
        if (!save.run || save.run !== r || E.nextStep(r) === 'draft') return;
        return dlg.steps((C.blocking && C.blocking.toSale) || [], 'toSale').then(function () {
          return bargainPickFlow((C.shopUi && C.shopUi.bargainPrompt) || '');
        }).then(function () { go('night'); });
      });
    } });
  }
  // ---- 挑種子（店主 11-13 §0 種子制；§1 裁定 2、3、12）：第二趟起，老闆那句說完、走去特價箱之前。在店裡（舞台照舊），面板列出唱片櫃裡
  //   「擁有、不是頂點卡」的唱片（封面＋三色星數；店內取得金框），點選最多 3 張 →「就這幾張 ▸」；三色篩選；「先不挑」＝全用老闆送的。
  //   沒挑的格子用老闆送的（這次挑的王牌那組）補。矮螢幕不捲頁（面板內可捲）。自動遊玩：照最高星挑（engine.seedPolicy）
  //   審查 #3：這次王牌那組送的不列（帶了也一樣會送，挑了等於沒挑）；扣掉之後沒有能帶的就不開面板。
  //     片況的一趟其實不一樣（自己那張是全新、老闆送的有新有舊），但還是故意不列：列了，開局五張又全變成全新（RULINGS 349、362）。只有主站帶來的那張例外（bringNow，RULINGS 357）。
  //   審查 #4：標題列（張數）＋說明那行黏在面板頂；帶滿了，沒選的鈕變淡（aria-disabled）、張數變紅，再點吐司說明。
  //   審查 #8：篩選＝那一色是這張最高的（平手兩色都算）。審查 #10：選了＝墨色框＋✓ 章（跟店內取得的金框分開）
  function seedPool(tier) {
    syncBring();                                        // 別的分頁剛收下的（或用掉的）以存檔為準
    var gift = giftsFor(tier);
    var pool = seedableIds().filter(function (id) { return gift.indexOf(id) < 0; });
    // 主站「帶去店裡對決」帶來的那張（v5 第六項第一期）：不在這次王牌那組送的（送的照樣會進包包）就排第一（seedPickFlow 預設勾好）
    var b = bringNow(tier);
    if (b) { pool = pool.filter(function (id) { return id !== b; }); pool.unshift(b); }
    return pool;
  }
  // 主站帶來、這一趟可以當種子的那張：合法（卡在、不是王牌）、而且不在這次王牌那組送的四張裡；沒有回 null
  function bringNow(tier) {
    var b = save && save.bring && save.bring.id;
    if (!b || !bringOk(b)) return null;
    if (tier && giftsFor(tier).indexOf(b) >= 0 && !tryCondNew()) return null;   // 片況的一趟：自己帶來的是全新，跟老闆送的那張（有新有舊）不一樣 → 照樣可以帶
    return b;
  }
  // 開機讀 ?card=<catalogId>（主站「帶去店裡對決」）：收進 save.bring、參數從網址拿掉；標題吐司。
  //   含 | 照主站 cardIdOf 正規化；不含＝舊 slug 照表換。唯讀：拿掉參數、不收不吐司（SPEC-B §2.4）
  function takeBring() {
    if (QS.card == null) return;
    var v = String(QS.card), raw = rawParam('card'); delete QS.card;
    try { var u = new URL(location.href); u.searchParams.delete('card'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (_) {}
    if (UI.saveReadOnly) return;
    var id = bringIdOf(v, raw);
    if (bringOk(id)) { save.bring = { id: id, at: now() }; UI.bringToast = id; persist(); }
    else if (card(id) && E.canSeed(C, id)) UI.bringToast = '!' + id;   // 傳奇（M2）：不收，吐司說明（'!' 前綴；吐司那邊再驗「不是一張卡」，id 本身以 ! 開頭也不誤判）
    else UI.bringToast = '';      // 查不到、王牌（帶不進來）：吐司說店裡沒有
  }
  function catalogIdNorm(v) { return String(v).toLowerCase().replace(/\//g, '-').trim(); }
  // 網址參數原字串（只解 %XX，+ 照原樣）；解不開回 null
  function rawParam(name) {
    try {
      var ps = location.search.replace(/^\?/, '').split('&');
      for (var i = 0; i < ps.length; i++) {
        var j = ps[i].indexOf('='), k = j < 0 ? ps[i] : ps[i].slice(0, j);
        if (decodeURIComponent(k.replace(/\+/g, ' ')) === name) return decodeURIComponent(j < 0 ? '' : ps[i].slice(j + 1));
      }
    } catch (_) {}
    return null;
  }
  // ?card= → id；查不到又有空白（沒編碼的 + 變空白）→ 試原字串、再試空白換 +（SPEC-B A5）
  function bringIdOf(v, raw) {
    var L = C.legacyIds ? C.legacyIds() : {};
    var look = function (x) { return x.indexOf('|') >= 0 ? catalogIdNorm(x) : (Object.prototype.hasOwnProperty.call(L, x) ? L[x] : x); };
    var id = look(v);
    if (card(id) || v.indexOf(' ') < 0) return id;
    var alt = [raw, v.replace(/ /g, '+')];
    for (var i = 0; i < alt.length; i++) { if (typeof alt[i] === 'string' && alt[i] !== v) { var a = look(alt[i]); if (card(a)) return a; } }
    return id;
  }
  function topAxes(c) { var m = Math.max(c.c || 0, c.o || 0, c.h || 0); return ATTRS.filter(function (a) { return (c[a] || 0) === m; }); }
  // ---- 開局五張自己挑（店主 2026-12-26）：老闆送的五張跟自己的收藏擺在同一頁，挑滿五張才走；上面五格＝已經挑的，點一下拿掉。
  //   自己的最多 max 張（樂歷 Lv 12 起 4）。片況跟真的開局一樣：老闆送的有新有舊、自己的全新。回 {seeds, gifts}；沒有收藏可以挑（只剩老闆那五張）＝不開這一頁、回 null（照送五張）
  function pick5On() { return ace10() && tryCondNew(); }          // ?v9=0、?cond=0 照原本那一頁（挑完老闆補）
  function pick5Flow(tier) {
    var own = seedPool(tier), b = bringNow(tier), G = giftsFor(tier).filter(function (id) { return id !== b; }), N = giftsFor(tier).length, max = Math.min(N, seedMaxNow());
    if (!own.length) return Promise.resolve(null);
    var rk = function (x, y) { var A = card(x), B = card(y); return E.peak(B) - E.peak(A) || E.power(B) - E.power(A) || (x < y ? -1 : x > y ? 1 : 0); };
    own.sort(rk); if (b && own.indexOf(b) >= 0) { own.splice(own.indexOf(b), 1); own.unshift(b); } else b = null;
    var tmp = null; try { tmp = E.newRun(C, { seedKey: 'p5', runNo: 2, ace: tier, prologue: false }); } catch (e) { console.error(e); }   // 只拿來看老闆那五張開局是第幾級，不存
    var grade = function (id) { var q = tmp && tmp.cond && G.indexOf(id) >= 0 ? E.condOf(tmp, id) : null; return q ? q.g : E.condGrades ? E.condGrades(C)[0] : 'NEW'; };
    return new Promise(function (res) {
      var picked = b ? [b] : [], filter = 'all', done = false, tf = 0, flt = [['all', SU('pickAll')]].concat(ATTRS.map(function (a) { return [a, ZH[a]]; }));
      var tile = function (id, gift) {
        var c = card(id), ef = gift && tmp && tmp.cond ? E.effCard(C, tmp, id) : null;
        return tileHTML(c, { store: !gift && isStore(id), lexp: !gift && isLexp(id), enc: !gift && isEncSrc(id), brought: id === b, cnd: grade(id), starCard: ef || undefined, cls: 'ax-' + E.topAttr(c) + (gift ? ' gf' : ''), info: false, data: 'data-pick="' + esc(id) + '" role="button" tabindex="0"' + (gift ? '' : ' data-ax="' + topAxes(c).join(' ') + '"') });
      };
      var html = '<div class="sdtop"><div class="hd"><h3>' + esc(SU('p5Title')) + '</h3><div class="p5s" role="group"></div><span class="sub cnt" aria-live="polite"></span></div>' +
        '<p class="note sdn">' + esc(hush('notes') ? SU('p5Sub', { max: max }).split('。')[0] + '。' : SU('p5Sub', { max: max })) + '</p></div>' +
        '<h4 class="p5h">' + esc(SU('p5Gift')) + '</h4><div class="lb-rgrid lb-seeds p5g">' + G.map(function (id) { return tile(id, true); }).join('') + '</div>' +
        '<div class="p5r"><h4 class="p5h">' + esc(SU('p5Own')) + '</h4><div class="lb-filters sd" role="group">' + flt.map(function (f) { return '<button type="button" class="lb-btn' + (f[0] === 'all' ? ' on' : ' ' + f[0]) + '" data-f="' + f[0] + '">' + esc(f[1]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="lb-rgrid lb-seeds p5o">' + own.map(function (id) { return tile(id, false); }).join('') + '</div>' +
        '<p class="sub lb-sdempty" hidden>' + esc(SU('pickEmpty')) + '</p>' +
        '<div class="foot two"><button type="button" class="lb-btn" data-a="none"></button><button type="button" class="lb-btn pri key" data-a="ok"></button></div>';
      var s = sheet(html, 'seeds p5'), cnt = qs('.cnt', s), okb = qs('[data-a=ok]', s), nob = qs('[data-a=none]', s), tray = qs('.p5s', s);
      var mine = function () { return picked.filter(function (id) { return own.indexOf(id) >= 0; }).length; };
      function mark() {
        var full = picked.length >= N, of = mine() >= max;
        qsa('.lb-seeds .lb-ct', s).forEach(function (t) {
          var id = t.getAttribute('data-cid'), on = picked.indexOf(id) >= 0, gf = t.classList.contains('gf'), no = !on && (full || (!gf && of));
          t.classList.toggle('sel', on); t.classList.toggle('no', no);
          if (!gf) t.classList.toggle('off', filter !== 'all' && (' ' + t.getAttribute('data-ax') + ' ').indexOf(' ' + filter + ' ') < 0);
          t.setAttribute('aria-pressed', on ? 'true' : 'false'); if (no) t.setAttribute('aria-disabled', 'true'); else t.removeAttribute('aria-disabled');
        });
        qsa('[data-f]', s).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-f') === filter); });
        var em = qs('.lb-sdempty', s); if (em) em.hidden = !!qsa('.p5o .lb-ct:not(.off)', s).length;
        var h = ''; for (var i = 0; i < N; i++) { var c = picked[i] && card(picked[i]); h += c ? '<button type="button" class="p5c" data-out="' + esc(c.id) + '" aria-label="' + esc('《' + c.album + '》') + '">' + coverHTML(c, { info: false, badge: false }) + '</button>' : '<span class="p5c e"></span>'; }
        tray.innerHTML = h;
        cnt.textContent = SU('pickCount', { n: picked.length, max: N });
        okb.disabled = !full; okb.textContent = full ? SU('p5Go') : SU('p5Left', { n: N - picked.length });
        nob.textContent = SU(full ? 'p5Clear' : picked.length ? 'p5Fill' : 'p5All');
      }
      function say(k) { sfx('tick'); qsa('.lb-toast.sdfull', app()).forEach(function (x) { x.remove(); }); toast(SU(k, { max: max }), 'sdfull'); }
      function fill() { G.concat(own).forEach(function (id) { if (picked.length < N && picked.indexOf(id) < 0 && (G.indexOf(id) >= 0 || mine() < max)) picked.push(id); }); }
      function out() { done = true; lpOff(); sfx('select'); closeSheet(s); res({ seeds: picked.filter(function (id) { return own.indexOf(id) >= 0; }), gifts: picked.filter(function (id) { return own.indexOf(id) < 0; }) }); }
      mark(); roomForSheet(s);
      // 按住唱片＝唱片資訊（放開的那一下不算「挑」；跟下一頁特價區、換王牌同一套）
      var lp = null, swallow = false, lpOff = function () { if (lp) { clearTimeout(lp.h); lp = null; } };
      s.addEventListener('pointerdown', function (e) {
        swallow = false; lpOff(); var t = e.target.closest && e.target.closest('[data-pick]'); if (!t || (e.button != null && e.button > 0)) return;
        var me = lp = { x: e.clientX, y: e.clientY, h: setTimeout(function () { if (lp !== me || done) return; lp = null; swallow = true; sfx('tick'); info(t.getAttribute('data-pick'), { from: 'seeds' }); }, 450) };
      });
      s.addEventListener('pointermove', function (e) { if (lp && (Math.abs(e.clientX - lp.x) > 10 || Math.abs(e.clientY - lp.y) > 10)) lpOff(); });
      ['pointerup', 'pointercancel'].forEach(function (k) { s.addEventListener(k, lpOff); });
      s.addEventListener('keydown', function (e) { var t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.hasAttribute && t.hasAttribute('data-pick')) { e.preventDefault(); swallow = false; t.click(); } });
      s.addEventListener('click', function (e) {
        if (swallow) { swallow = false; return; }
        if (done) return; var on = function (q) { return e.target.closest && e.target.closest(q); };
        var f = on('[data-f]'), pk = on('[data-pick]'), x = on('[data-out]'), a = on('[data-a]'), i;
        if (f) { filter = f.getAttribute('data-f'); sfx('tick'); mark(); return void s.dispatchEvent(new Event('scroll')); }   // 篩掉幾張：「下面還有 n 張」重算
        if (pk || x) {
          var id = pk ? pk.getAttribute('data-pick') : x.getAttribute('data-out'); i = picked.indexOf(id);
          if (i >= 0) { picked.splice(i, 1); sfx('tick'); return mark(); }
          if (!pk) return;
          if (picked.length >= N) return say('p5Full');
          if (own.indexOf(id) >= 0 && mine() >= max) return say('p5OwnFull');
          picked.push(id); sfx('select'); return mark();
        }
        if (!a) return;
        if (a.getAttribute('data-a') === 'ok') { if (picked.length >= N) out(); return; }
        if (picked.length >= N) { if (Date.now() - tf < 700) return; picked = []; sfx('tick'); return mark(); }   // 剛補滿：同一顆鈕變成「重挑」，連點兩下不要清掉
        var none = !picked.length; tf = Date.now(); fill(); sfx('select'); mark(); if (none && picked.length >= N) out();
      });
      autoAct(function () { picked = E.seedPolicy(C, own, max, max); fill(); mark(); okb.click(); }, 260);
    });
  }
  function seedPickFlow(tier) {
    var pool = seedPool(tier);
    if (!pool.length) return Promise.resolve([]);
    var max = seedMaxNow(), giftN = giftsFor(tier).length || 4;   // 第 D 波：樂歷 Lv12 起 4 格（talentArgs.seedMax）
    pool.sort(function (a, b) { var A = card(a), B = card(b); return E.peak(B) - E.peak(A) || E.power(B) - E.power(A) || (a < b ? -1 : a > b ? 1 : 0); });
    var brought = bringNow(tier);
    if (brought && pool.indexOf(brought) >= 0) { pool.splice(pool.indexOf(brought), 1); pool.unshift(brought); }   // 主站帶來的排第一、預設勾好
    else brought = null;
    return new Promise(function (res) {
      var picked = brought ? [brought] : [], filter = 'all', done = false;
      var flt = [['all', SU('pickAll')]].concat(ATTRS.map(function (a) { return [a, ZH[a]]; }));
      var html = '<div class="sdtop"><div class="hd"><h3>' + esc(SU('pickTitle')) + '</h3><span class="sub cnt" aria-live="polite"></span></div>' +
        '<p class="note sdn">' + esc(SU('pickSub', { max: max, n: giftN })) + '</p></div>' +
        '<div class="lb-filters sd" role="group">' + flt.map(function (f) { return '<button type="button" class="lb-btn' + (f[0] === 'all' ? ' on' : ' ' + f[0]) + '" data-f="' + f[0] + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="lb-rgrid lb-seeds">' + pool.map(function (id) {
          var c = card(id);
          return tileHTML(c, { store: isStore(id), lexp: isLexp(id), enc: isEncSrc(id), brought: id === brought, cls: 'ax-' + E.topAttr(c) + (id === brought ? ' brought' : ''), data: 'data-ax="' + topAxes(c).join(' ') + '"', pick: SU('pickTake') });
        }).join('') + '</div>' +
        '<p class="sub lb-sdempty" hidden>' + esc(SU('pickEmpty')) + '</p>' +
        '<div class="foot two"><button type="button" class="lb-btn" data-a="none">' + esc(SU('pickNone')) + '</button>' +
        '<button type="button" class="lb-btn pri key" data-a="ok">' + esc(SU('pickGo')) + '</button></div>';
      var s = sheet(html, 'seeds');
      var note = qs('.sdn', s), cnt = qs('.cnt', s), okb = qs('[data-a=ok]', s);
      function mark(warn) {
        var full = picked.length >= max;
        qsa('.lb-seeds .lb-ct', s).forEach(function (t) {
          var id = t.getAttribute('data-cid'), on = picked.indexOf(id) >= 0;
          t.classList.toggle('sel', on);
          t.classList.toggle('off', filter !== 'all' && (' ' + t.getAttribute('data-ax') + ' ').indexOf(' ' + filter + ' ') < 0);
          var b = qs('[data-pick]', t);
          if (b) {
            b.textContent = on ? SU('picked') : SU('pickTake'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (full && !on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
          }
        });
        s.classList.toggle('full', full);
        qsa('[data-f]', s).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-f') === filter); });
        var empty = !qsa('.lb-seeds .lb-ct:not(.off)', s).length, em = qs('.lb-sdempty', s);
        if (em) em.hidden = !empty;
        cnt.textContent = SU('pickCount', { n: picked.length, max: max });
        cnt.classList.toggle('full', full);
        okb.disabled = !picked.length;
        note.textContent = warn ? SU('pickFull', { max: max }) : SU('pickSub', { max: max, n: giftN });
        note.classList.toggle('warn', !!warn);
      }
      mark();
      roomForSheet(s);
      s.addEventListener('click', function (e) {
        if (done) return;
        var f = e.target.closest && e.target.closest('[data-f]');
        if (f) { filter = f.getAttribute('data-f'); sfx('tick'); mark(); return; }
        var pk = e.target.closest && e.target.closest('[data-pick]');
        if (pk) {
          var id = pk.getAttribute('data-pick'), i = picked.indexOf(id);
          if (i >= 0) { picked.splice(i, 1); sfx('tick'); mark(); return; }
          if (picked.length >= max) {
            // 帶滿了還點（面板捲到下面、頂上那行看不到也一樣）：吐司說明；同一則不疊
            sfx('tick'); mark(true);
            qsa('.lb-toast.sdfull', app()).forEach(function (x) { x.remove(); });
            toast(SU('pickFullToast', { max: max }), 'sdfull');
            return;
          }
          picked.push(id); sfx('select'); mark(); return;
        }
        var a = e.target.closest && e.target.closest('[data-a]');
        if (!a) return;
        var act = a.getAttribute('data-a');
        if (act === 'ok' && !picked.length) return;
        if (act === 'ok' || act === 'none') { done = true; sfx('select'); closeSheet(s); res(act === 'ok' ? picked.slice() : []); }
      });
      autoAct(function () {
        picked = E.seedPolicy(C, pool, max, max); mark();
        var b = qs(picked.length ? '[data-a=ok]' : '[data-a=none]', s); if (b) b.click();
      }, 260);
    });
  }
  // 教學打到一半存的檔，劇本後來改過（v142 → v143：他的聲望、第 4 手都換了）：照舊的接下去，第 6 手打完他還剩 1，老闆卻說「他歸零了」 → 這一場從第 1 手重來（挑的三張、流派都留著）。
  //   只看新牌桌、王牌是輔助牌的那一趟（run.v9、ability.v10）；?v9=0、?apex=0 開的那一趟、已經按過跳過教學的（v142 按了跳過，劇本還留在存檔裡）照舊接，打到一半的不清掉
  function tutStale(r) {
    var d = r.duel, sc = d && d.script, on = r.v9 && sc && !d.over && r.prologue === 'pending' && r.tut !== false && !save.tutorialDone && d.p && d.p.ability && d.p.ability.v10;
    var T = on && E.tutOf ? E.tutOf(C, r.ace) : null, S0 = T && T.v10 && T.script && T.script[r.ace];
    if (!S0) return false;
    var key = function (x) { return JSON.stringify([(x.plays || []).map(function (p) { return [p.id, p.attr, p.say || '', !!p.keep, !!p.pull]; }), x.hints || []]); };
    return (d.e && d.e.max !== T.hp) || key(sc) !== key(S0);
  }
  // ---- 續玩：序章途中（特價區還沒挑 → 序章從頭；挑過了 → 直接到男子那場）
  // v143：按了「看向老闆」、老闆還在講相剋那六句（T1–T6）就重新整理 → 六句從頭講完再開打（原本直接跳到第 1 手，那整段沒了）
  function resumeTutIntro() {
    var en = C.enemies[C.prologueEnemy || 'man'];
    go('scene', { p: 'duelP', f: 'duelE', fSpr: enemySpr(en), o: stg('spot', 'ref') ? 'ref' : 'counter', noCrowd: true, stripState: null, start: function (sc) {
      resetPoses();
      tutIntroPanel(sc).then(function () {
        if (UI.screen !== 'scene' || !save.run || !sc.dq || !sc.dq.isConnected) return;
        beginFight({ tutorial: true, overlay: canTutorial(), enter: true, prewalked: true });
      });
    } });
  }
  function resumeRun(noIntro) {
    var r = save.run;
    if (!r) return go('title');
    if (tallyDue(r)) return go('reward');                             // v15：小結算還沒看過（重新整理）：先回到那一頁
    var step = E.nextStep(r);
    if (step === 'reward') return r.pending.prologue ? epilogueFlow(true) : go('reward');
    if (step === 'level') return go('reward');                        // 升級三選一還沒選完（重新整理）：回到領獎那個鏡頭開升級面板
    if (step === 'retry') return retryFlow({ enemyId: r.pending.enemyId, resumed: true });
    if (r.over) return go('end');
    if (step === 'duel') {
      if (tutStale(r)) { r.duel = null; r.duelEnemy = null; persist(); return resumeRun(true); }   // 接著走下面「特價區挑完了」那條＝教學從第 1 手重來
      return beginFight({});
    }
    if (step === 'prologue') {
      if (E.canBargainPick(r)) return (firstEver() && introWanted()) ? playIntro() : startPrologue();   // 序章整段重來＝跟再推一次門一樣（捏過人就只念 I1）
      // 特價區挑完、還沒按兩顆「接受對決」（r.tut 還沒定）：從 O14（八張放上櫃檯）接著演到兩顆鈕，不直接開打（RT-6）
      if (r.tut == null && !r.duel) return resumePrologueAfterBargain();
      if (r.tut === true && !r.duel && noIntro !== true && ace10() && canTutorial()) return resumeTutIntro();
      return beginFight({ tutorial: r.tut === true || (r.tut == null && !save.tutorialDone), overlay: canTutorial() });
    }
    if (step === 'fight') return go('night');
    // 第 C 波（SPEC-C §2.4、CRITIQUE 1.1）：今天的攤位＝來客畫面（底部換成攤位面板，SCREENS.night 放行）；中繼點開局選秀＝選秀面板。
    //   不認得的 step 才走到下面把整趟刪掉
    if (step === 'stall') { if (UI.stallsOk) return go('night'); return stallBridge(r); }
    if (step === 'draft') return draftResume();
    save.run = null; persist(); go('title');
  }
  // stalls.js 沒載到（舊快取、載入失敗）：今天的攤位照「今天不逛了」帶過（錄音室自動、寄賣領取不拿），不要把整趟刪掉
  function stallBridge(r) {
    for (var g = 0; g < 8 && E.nextStep(r) === 'stall'; g++) {
      var cur = r.pending.cur, k = cur && cur.kind;
      var res = E.choose(r, C, k === 'studio' ? { type: 'stallAct', act: 'ok' } : k === 'consignGet' ? { type: 'stallAct', act: 'skip' } : { type: 'stallLeave' });
      if (!res || !res.ok) { console.warn('stall bridge', res && res.error); break; }
    }
    persist();
    if (E.nextStep(r) === 'fight') return go('night');
    save.run = null; persist(); go('title');
  }

  // ======================================================================= 對決（duel.js；進場／退場編排）
  function preloadDuel(duel) {
    try {
      var seen = {};
      var walk = function (o, depth) {
        if (!o || depth > 2) return;
        Object.keys(o).forEach(function (k) {
          var v = o[k];
          if (Array.isArray(v)) v.forEach(function (c) { if (c && c.id && !seen[c.id]) { seen[c.id] = 1; var s = coverSrc(c); if (s) { var im = new Image(); im.src = s; } } });
        });
      };
      walk(duel.e, 0); walk(duel.p, 0);
    } catch (e) { console.error(e); }
  }
  // v17 倒轉：最後一手打輸、正在問「這一手重來？」的時候重新整理（手機把分頁收掉）→ 回來再問一次（原本直接當成輸了）。點旁邊、按 Esc 不算回答
  function askBack17(d, o) {
    var K = !FAST && !UI.auto && d.over && !d.over.win && E.pocketOf ? E.pocketOf(d) : null, U7 = V17U('duel') || {}; if (!K || K.k !== 'rewind' || !K.can) return false;
    var m = modal('back17', '<span class="ic">' + (EV7() && EV7().icon ? EV7().icon('rewind') : '') + '</span><b>' + esc(U7.back) + '</b><div class="mfoot two"><button type="button" class="lb-btn" data-k="no">' + esc(U7.no) + '</button><button type="button" class="lb-btn pri" data-k="go">' + esc(U7.use) + '</button></div>', null, { foot: false });
    m.addEventListener('click', function (e) { if (e.target === m) e.stopImmediatePropagation(); }, true); if (m._keyH) D.removeEventListener('keydown', m._keyH);
    m.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return; stopEv(e); var go1 = b.getAttribute('data-k') === 'go' && E.pocketUse(d); UI.modal.close(); if (go1) { persist(); beginFight(o); } else onDuelEnd({ duel: d }); });
    return true;
  }
  function beginFight(o) {
    o = o || {};
    var r = save.run; if (!r) return go('title');
    UI.skipPre = false;
    // 老闆帶的那場（教學）：引擎照 C.tutorial.script 出牌；遮罩與手指要教學程式在（overlay），不在時照課表打、只是沒有遮罩（§2.5.7）
    var tutorial = !!o.tutorial && r.prologue === 'pending' && !r.duel;
    var res = null;
    var fo = { tutorial: tutorial, apex: !!UI.apex };   // 輔助牌模式（出貨預設／?apex=1）：每次開打都帶旗標（不存進 run；序章那場引擎自己不開）；?apex=0＝明講 false（content 出貨時 engine 沒給＝輔助牌）
    var lu0 = !r.duel && luLive(r) && Array.isArray(r.lineup) ? r.lineup.slice() : null;   // 第 I 波 I-2：開打前替補自動頂上（engine luAutoBench）→ 吐司一句
    try { res = E.startFight(r, C, fo); } catch (e) { console.error(e); }
    if (!res || !res.duel) { console.error('startFight failed'); persist(); return go(r.over ? 'end' : 'night'); }
    if (lu0 && !res.resumed) luBenchToast(r, lu0);
    if (r.tally && !res.resumed) delete r.tally;        // v15：上一場的小結算，開打了就不用留
    if (!res.resumed) r.tut = tutorial;
    persist();
    preloadDuel(res.duel);
    if (res.duel.over) { if (!askBack17(res.duel, o)) onDuelEnd({ duel: res.duel }); return; }   // 打完了但還沒結算（重新整理在結尾那 2 秒）
    UI.ending = null;
    var tutOn = r.tut === true && !save.tutorialDone && canTutorial() && o.overlay !== false;
    var enter = !!o.enter && !res.resumed;
    if (enter) ghostPanel({ hold: !!o.prewalked });
    go('duel', { res: res, enemyId: res.enemyId, enter: enter, quick: !!o.quick && !res.resumed, tutorial: tutOn, prewalked: !!o.prewalked && !res.resumed });
  }
  // v7 畫面第二段：第一次有牌休息的老闆小提示（duel.js 只在有休息表的場送 tip_rest）。字＝C.v7.ui.tipRest 代入這一場休息幾手（view().restN：照這一場的快照，不照 content 現在的數字），
  //   併進 C.coachTips.tip_rest（tutorial.js 照 C.coachTips 找字；tip_gearDebuff 的先例）。沒有休息表的場不會走到這裡
  function v7TipRest(p) {
    var d = p && p.res && p.res.duel, v = null, t = C.v7 && C.v7.ui && C.v7.ui.tipRest;
    try { v = d ? E.view(d) : null; } catch (_) { v = null; }
    if (!t || !v || !Array.isArray(v.rest)) return;
    if (!C.coachTips) C.coachTips = {};
    C.coachTips.tip_rest = fill(t, { n: v.restN });
  }
  // v7 第一次遇到色背，老闆分句帶過（店主 12-10「看不懂這個機制到底是怎樣？」；RULINGS 裁定 42）：duel.js 在有色背的場送 tip_v7*（第 1 手一開始三則、第一次打開一張牌兩則），
  //   字＝C.v7.ui.tipHand…tipTone，併進 C.coachTips（tip_rest 的先例；tutorial.js 照 C.coachTips 找字、一輩子各一次、各自等點、同一時間只有一則）。
  //   只在真的一趟：跟 v7BacksSay 同一組條件（序章那場、切磋、教學與重看、自動打、測試對決都不出）。回 false＝這一則不送
  var V7_TIPS = { tip_v7hand: 'tipHand', tip_v7hid: 'tipHid', tip_v7color: 'tipColor', tip_v7hint: 'tipHint', tip_v7look: 'tipLook', tip_v7tone: 'tipTone' };
  function v7TipWalk(p, id) {
    var d = p && p.res && p.res.duel, t = V7U(V7_TIPS[id] || '');
    if (!d || !t || !v7r(d, 'a1') || p.fakeRun || p.tutorial || p.replay || UI.tutReplay || UI.auto || (UI.duelLab && UI.duelLab.duel === d)) return false;
    if (!C.coachTips) C.coachTips = {};
    C.coachTips[id] = t;
    return true;
  }
  // 老闆第一次講色背那句（v7 畫面第四段 k；PLAN §1-k、裁定 22）：「封套寫什麼，他才出得了什麼。」
  //   只在有色背的場（對決快照 a1）、這輩子第一次（save.seen.v7backs）。客人的開場白收掉才出（12-10 回饋六：真玩家＝你點掉它；?fast=1＝講完或等了 2.6 秒）；泡泡不自己收、色背外面一圈金框閃三下，
  //   停到你丟第一手（duelHooks.onEvent 收到那一手）才一起收、才記 seen（還沒說出口就丟了＝下一場再說）。同一時間只有一則：小提示出來時泡泡先讓位。
  //   序章那場、切磋（對決沒有 v7 快照）、教學與重看、自動打、測試對決都不說。
  //   蓋一張（12-10 回饋七；對決快照 backs.hide 1）：換成 ownerBacksHide（「…蓋著的要猜。」）；hide 0 的場照舊句
  function v7BacksSay(p) {
    var d = p && p.res && p.res.duel, tx = V7U(v7Hide(d) ? 'ownerBacksHide' : 'ownerBacks');
    if (!d || !tx || !v7r(d, 'a1') || p.fakeRun || p.tutorial || p.replay || UI.tutReplay || UI.auto || (UI.duelLab && UI.duelLab.duel === d)) return null;
    if (!save.seen) save.seen = {};
    if (seenQ('v7backs')) return null;
    var st = { done: false, said: false, up: false }, t0 = 0, quietAt = 0;
    var alive = function () { return !st.done && UI.screen === 'duel' && save.run && save.run.duel === d; };
    var dbg = function () { try { var X = DUEL(), g = X && X.debug && X.debug(); return g || null; } catch (_) { return null; } };
    var point = function (on) { try { var X = DUEL(), a = X && X.api && X.api(); if (a && a.pointBacks) a.pointBacks(on); } catch (e) { console.error(e); } };
    var tipOn = function () { var b = D.querySelector('#tutTip .tut-tip'); return !!(b && !b.hidden); };
    var guestOn = function () { return !!qs('.ds-say:not(.owner)', UI.stageHost || D); };
    var show = function (on) {
      if (on === st.up) return;
      st.up = on;
      stg('say', 'o', on ? tx : null, on ? { tone: 'owner v7s', ms: 0 } : null);
      if (on) { UI.oSayTill = 0; st.said = true; point(true); }
    };
    var tick = function () {
      if (!alive()) return;
      var g = dbg(), now = Date.now(), v = g && g.view;
      if (!g || !v || (v.n | 0) > 1 || v.last) { st.done = true; return; }                       // 不是第 1 手了（續玩回來）＝這場不說
      if (g.phase !== 'choose' || !g.enterDone) { UI.timers.push(setTimeout(tick, 150)); return; }
      if (!t0) t0 = now;
      if (tipOn()) { quietAt = 0; show(false); } else if (!quietAt) quietAt = now;
      // 12-10 回饋六：真玩家＝客人那句開場白等你點掉（點哪裡都算）才換老闆說，不再等 2.6 秒就蓋過去；?fast=1 照舊
      if (!st.up && quietAt && now - quietAt >= 600 && (!guestOn() || (selfGo() && now - t0 > 2600))) { stg('say', 'f', null); show(true); }
      UI.timers.push(setTimeout(tick, 200));
    };
    UI.timers.push(setTimeout(tick, 200));
    return {
      thrown: function () {
        if (st.done) return;
        st.done = true;
        if (st.up) { st.up = false; stg('say', 'o', null); }
        point(false);
        if (st.said && save.seen && !save.seen.v7backs) { save.seen.v7backs = true; persist(); }
      }
    };
  }
  // v8 第一次看到唱片籤（dev/v8/SPEC.md §6-5；NOTES-U1）：老闆一則等點的小提示「封面角落有小字的，打起來不一樣。」。字＝C.v8.ui.tipTag，執行時併進 C.coachTips.tip_v8tag
  //   （v7TipWalk 的做法；check-content 對靜態 C.coachTips 只准固定十則）。一輩子一次（save.seen.tip_v8tag），兩個出口共用這個鍵：
  //   (1) 戰利品列／寶箱翻開帶籤那張（loot.js host.v8Tip；對決外＝tutorial.js firstTime 的 soft 佇列：不自己收，點哪裡都收、算看過）；
  //   (2) 對決裡手牌第一次有帶籤的牌（duel.js handStart → hint；(1) 沒出到時，例如第一次那句還沒說完就收了這張）。
  //   只在真的一趟：這一趟／這一場有 v8 快照而且 tag 開著；序章那場、切磋、教學與重看、自動打、測試對決都不出。回 false＝這一則不送
  var V8_TIPS = { tip_v8tag: 'tipTag' };
  function v8TipText(id) {
    var t = V8U(V8_TIPS[id] || ''); if (!t || typeof t !== 'string') return '';
    if (id === 'tip_v8tag' && save.run && save.run.v9 && C.shop12 && C.shop12.tag) t = C.shop12.tag.tip || t;   // v12（MERGED 21）：新牌桌的寫法
    if (id === 'tip_v8tag' && cdOn(save.run)) t = CD().tip('v8tag') || t;   // 片況（2026-12-24）：左下角現在每張都有字，「封面角落有小字的」會被看成在講片況
    if (!C.coachTips) C.coachTips = {};
    C.coachTips[id] = t;
    return t;
  }
  function v8TipWalk(p, id) {
    var d = p && p.res && p.res.duel;
    if (!d || !d.pTag || !(E.v8On && E.v8On(d, 'tag')) || p.fakeRun || p.tutorial || p.replay || p.enc || UI.tutReplay || UI.auto || (UI.duelLab && UI.duelLab.duel === d)) return false;
    return !!v8TipText(id);
  }
  //   v8.1 R2（NOTES-U3）：戰利品列帶籤那張翻開的當下就出、真的等點（o.hold：出現後 READ_MS 內的點擊不算、它還在時收不走那張）；老闆第一次那句排在它後面（loot.js 看 v8TipOn）。回 true＝送出去了
  function v8TipSoft(el) {
    var r = save.run, T = TUT();
    if (!el || !r || !v8r(r, 'tag') || UI.auto || UI.tutReplay || UI.screen !== 'reward' || !T || !T.firstTime) return false;
    if (save.seen && save.seen.tip_v8tag) return false;
    if (!v8TipText('tip_v8tag')) return false;
    // 泡泡放上面：不蓋「收這張」那排鈕（375×548 寶箱那列的籤在畫面中線上方，auto 會放到下面）
    try { T.firstTime('tip_v8tag', [el], { soft: true, bubble: 'above', hold: true }); } catch (e) { console.error(e); return false; }
    return v8TipOn();
  }
  function v8TipOn() { var T = TUT(); try { return !!(T && T.softOn && T.softOn('tip_v8tag')); } catch (e) { return false; } }
  // v12 T-8 第一次遇到的事，老闆當場講一句（字＝C.v9.duel.ui.tips）：duel.js firsts 每一手開始把這一手成立的列過來（照規格的順序），這裡挑第一則還沒看過的、
  //   字併進 C.coachTips（v8TipText 的做法；check-content 對靜態 C.coachTips 只准固定十則）再送 tutorial.js 那條不擋手的小泡泡。一手最多一則、一輩子各一次（save.seen[id]）；沒出到的下次再遇到。
  //   不出：序章與教學、重看、切磋、測試對決、自動打；這一手老闆本來就有別的話（第 1 位第 1 手「先用我送你的五張。」、第一次看穿之後那句）也不出。回 id＝送出去的那一則
  //   品味／底氣分開記（tip_atkA、tip_atkD；兩個一起遇到＝一則講完、記 tip_atk）：第 2 位只有品味，後面才兩個都有
  var V12_CN = { 4: '四', 5: '五', 6: '六', 7: '七' };
  function v12Id(it) {
    var sn = save.seen || {}, x = it.x || {}, id = it.id;
    if (id === 'tip_cond' && cdOn(save.run) && CD().k15()) id = 'wear15';               // v15：「唱片左下角是片況，越出越舊。」換成「出一次就降一級，看貼紙。」（同一件事只講一次；第 2 位台上貼紙第一次不一樣就講）
    if (id !== 'tip_atk') return sn[id] ? null : id;
    if (sn.tip_atk) return null;
    var a = x.a && !sn.tip_atkA, d = x.d && !sn.tip_atkD;
    return a && d ? 'tip_atk' : a ? 'tip_atkA' : d ? 'tip_atkD' : null;
  }
  function v12TipText(id, x) {
    var U = (C.v9 && C.v9.duel && C.v9.duel.ui && C.v9.duel.ui.tips) || {}, k = String(id).replace(/^tip_/, ''); x = x || {};
    // 片況（2026-12-24）：第一次看到貼紙、第一次有快壞的（duel.js firsts 送 tip_cond、tip_fair）；「他的唱片顧得好」那句換掉，會被看成在講片況
    if (cdOn(save.run) && (k === 'cond' || k === 'fair' || k === 'six')) return CD().tip(k === 'cond' ? 'look' : k, { n: x.n });
    if (k === 'wear15') return cdOn(save.run) ? CD().tip('wear') : '';                                                      // v15 每出一次降一級的第一次（save.seen.wear15）
    if (k === 'fresh15') return cdOn(save.run) ? CD().tip('fresh') : '';                                                    // v15 剛洗好的第一次上台（save.seen.fresh15）
    if (k === 'low' && x.b) k = 'lowB';
    if (k === 'alt' && x.one) k = 'alt1';
    if (k === 'hid' && x.k && x.k.length < 3) k = 'hid2';
    return fill(U[k] || '', { n: k === 'pool' ? V12_CN[x.n] || x.n : k === 'worn' ? (C.wear && C.wear.star) || 1 : x.n, list: (x.k || []).map(function (a) { return ZH[a] || ''; }).join('、') });
  }
  function v12Firsts(p, list, v) {
    var T = TUT(), r = save.run, d = p && p.res && p.res.duel, sn = save.seen || {};
    if (list.every(function (it) { return hush(it.id); })) return null;                       // 提示刪減（2026-12-26）
    if (!T || !T.hintHook || !d || !r || r.duel !== d || !v || p.fakeRun || p.view || p.tutorial || p.replay || p.enc || inPrologue(r) || UI.tutReplay || UI.auto || (UI.duelLab && UI.duelLab.duel === d)) return null;
    if (ace10() && !save.runs.length && !seenQ('giftFirst') && (r.pos | 0) <= 1 && (v.n | 0) <= 1) return null;
    if (UI.encSay && UI.encSay.d === d && UI.encSay.n === (v.n | 0) && !sn.encore) return null;
    for (var i = 0; i < list.length; i++) {
      var it = list[i], id = v12Id(it), tx = id && !hush(it.id) ? v12TipText(id, it.x) : '';
      if (!tx) continue;
      if (!C.coachTips) C.coachTips = {};
      C.coachTips[id] = tx;
      var half = { tip_atkA: 'a', tip_atkD: 'd' }[id];       // 只講品味／只講底氣＝只圈那一顆小籤（兩顆都掛著也一樣）
      try { T.hintHook(id, (half ? ['.dl [data-tut^="e-stat"] [data-st="' + half + '"]'] : []).concat(it.to)); } catch (e) { console.error(e); return null; }
      return id;
    }
    return null;
  }
  // v12 D-13／D-15（R 線）：對決中舞台上冒的那一句（duel.js quipOf）。一趟各一次，記在 run.eggs（跟著存檔走；舊存檔沒有這一欄＝都還沒講過）。
  //   can(k, clash, enc)：這一趟還沒講、而且這一手真的是（enc＝這一手翻面：第一次翻面老闆自己有話，不冒）——sale＝你出的是特價區那幾張；boss＝他出的是開場那三張王牌裡、你序章沒選的（選的那張在唱片櫃記 src 'start'；查不到你選哪張＝不講）；tie 不限次數（輪流）
  //   教學、序章、切磋、試打、重看、自動打、?fast=1＝不冒（回 null）
  function eggHook(p) {
    if (p.tutorial || p.fakeRun || p.view || p.replay || p.enc || UI.tutReplay || UI.auto || FAST || !save.run || inPrologue(save.run)) return null;
    var box = function () { var r = save.run; if (!r) return {}; if (!r.eggs || typeof r.eggs !== 'object' || Array.isArray(r.eggs)) r.eggs = {}; return r.eggs; };
    var isStart = function (id) { var e = save.shelf[id]; return !!(e && e.own && e.src === 'start'); };
    return {
      can: function (k, cl, enc) {
        var r = save.run, d = p.res && p.res.duel; if (!r || !cl || !d || r.duel !== d || (UI.duelLab && UI.duelLab.duel === d) || (enc && !seenQ('encore'))) return false;
        if (k === 'tie') return true;
        if (box()[k]) return false;
        var pid = cl.pCard && cl.pCard.id, eid = cl.eCard && cl.eCard.id, B = C.bargain || {}, A3 = TIERS.map(function (t) { return C.aces[t]; });
        if (k === 'sale') return (B.pool || []).concat(B.retired || []).indexOf(pid) >= 0;
        if (k === 'boss') return A3.indexOf(eid) >= 0 && A3.some(isStart) && !isStart(eid);
        return true;
      },
      done: function (k) { box()[k] = 1; persist(); },
      turn: function (n) { var b = box(), i = (b.tieN | 0) % Math.max(1, n); b.tieN = i + 1; persist(); return i; },
      // 老闆的小提示還在（或排著隊）、舞台上有等點的泡泡＝這一手不冒（一手最多一則）
      busy: function () {
        var T = TUT(), d = null; try { d = T && T.debug ? T.debug() : null; } catch (_) { d = null; }
        return !!(d && (d.tip || d.soft || (d.tipQ && d.tipQ.length))) || !!(UI.stageHost && qs('.ds-say.wait', UI.stageHost));
      }
    };
  }
  function duelHooks(p) {
    var T = TUT(), tut = null;
    if (p.tutorial && canTutorial()) { try { tut = T.duelHooks({ duel: p.res && p.res.duel, tier: (p.fakeRun || save.run || {}).ace }); } catch (e) { console.error(e); tut = null; } }   // v12：給這一場與哪一派＝盤面剛掛上去就知道這一手看得到哪幾種標籤
    return {
      stage: UI.stage,
      quickEnd: function (result) { return quick15(p, result); },   // v15：打贏＝不蓋大章，直接到小結算
      cardInfo: function (c, o) { return info(c, o); },
      hint: function (id, targets) { if (UI.tutReplay || !T || !T.hintHook) return; if (id === 'tip_rest') v7TipRest(p); if (V7_TIPS[id] && !v7TipWalk(p, id)) return; if (V8_TIPS[id] && !v8TipWalk(p, id)) return; try { T.hintHook(id, targets); } catch (e) { console.error(e); } },
      firsts: function (list, v) { return v12Firsts(p, list, v); },   // v12 T-8：第一次遇到的事（只有新牌桌會叫）
      // autoNext（11-17）：false＝揭曉後停住等點（真玩家預設）；?fast=1、__lab.duelLab 的測試對決（沒給 start({hold:true})）照現行時序
      settings: function () { var lab = UI.duelLab && p.res && UI.duelLab.duel === p.res.duel && !UI.duelLab.hold; return { fastAnim: !!save.settings.fastAnim || FAST, autoNext: !!save.settings.autoNext || FAST || !!lab }; },
      onEvent: function (ev) { if (ev && ev.t === 'clash' && UI.v7b) { var b7 = UI.v7b; UI.v7b = null; b7.thrown(); } },
      // v9 新牌桌（J-ux 5-3 頂欄）：「第 3 位　第 1 手」，duel.js 每換一手叫一次（只有新牌桌才叫；舊畫面的頂欄一字不變）
      rounds: function (txt) { var tt = UI.top && qs('.tt', UI.top); if (tt && UI.screen === 'duel') { tt.innerHTML = duelTitle(p.enemyId, p.fakeRun || save.run, p, txt); Array.prototype.forEach.call(tt.querySelectorAll('small'), function (s) { s.classList.add('v9n'); }); if (WT()) WT().topFit(UI.top); } },   // 只有新牌桌會叫這支：頂欄小字放到 12 級（修正・不擋路 6；舊畫面那幾行 11 不動）
      player: { name: '你', avatar: playerAv() },
      relicIcon: function (id, size) { return relicIcon(id, size); },
      relicMore: function (id) { return g2More(id); },   // v6 第 4 段 gear2：對決配件說明框多的灰字、唱片架進度
      relicLine: relicLine12,                            // v12 S-15：對決配件說明框那一句（''＝照引擎給的）
      resolveOpts: function () {
        var o = UI.force ? { debugOutcome: UI.force } : {};
        var lo = loseOutcome(save.run && save.run.duel); if (lo) o.debugOutcome = lo;
        // ?debug=1 的 __lab.duelLab.setNext({i,attr})：他下一手照這個出（e2e-duel 的 index.html 版；＝duel-harness 的 __h.setNext）
        var nx = UI.nextPlay; UI.nextPlay = null;
        var d = save.run && save.run.duel;
        if (nx && d && d.e && d.e.hand[nx.i] && /^[coh]$/.test(nx.attr)) o.forcedPlay = { i: nx.i, attr: nx.attr };
        return o;
      },
      tut: tut,
      // 盤面淡出之前：教學那場等老闆講完（tut.settled）；打贏而且這場會升級＝先跳「升級！Lv n」章（第 I 波 I-0，levelChapter）
      beforeEnd: function (result) {
        var a = null; if (tut && T.settled) { try { a = T.settled(); } catch (_) { a = null; } }
        return Promise.resolve(a).then(function () { return levelChapter(p, result); });
      },
      endText: function (result, def) { return endStamp(p, result, def); },
      facFirst: function (cl) { return facFirstLine(p, cl); },   // 第 D 波棒二：這一派第一次觸發那手，結果行補一句（duel.js 只在 clash 有 fac 時問）
      gift: function (id) { var rg = save.run; return ace10() && rg && !p.view && !p.fakeRun && rg.duel === (p.res && p.res.duel) && (rg.bag || []).indexOf(id) >= 0 && E.isGift(rg, C, id) ? AT('gift') : ''; },   // v10：點開的那張寫「老闆送的」
      egg: eggHook(p),                                         // v12 D-13／D-15（R 線）：打到一半舞台上冒的那一句
      encore: function (ev, o) { encoreAfter(p, ev, o || {}); },  // 第 I 波翻面：成立那手揭曉收起之後（duel.js encAfter）
      encHush: function (ev) { return ace10() && !!ev && ev.via !== 'sign' && !p.fakeRun && !UI.tutReplay && !seenQ('encore'); }   // v12 T-8（I37）：第一次看穿＝換手之後老闆先講「王牌就翻到 B 面」，結果框那顆金籤這一次先不出
    };
  }
  // 打完的大章（第 A 波 4）：剩 1–2 聲望贏下＝「險勝！」（金章；副標照舊）、老闆補一句；打贏而且連勝 ≥2＝大章下面跳「連勝 n」。
  //   序章、教學、重看教學、__lab.duelLab 的測試對決不改
  var CLOSE_HP = 2;
  function endStamp(p, result, def) {
    var r = save.run, duel = result && result.duel;
    if (!r || p.fakeRun || p.tutorial || p.enc || UI.tutReplay || inPrologue(r) || (UI.duelLab && duel === UI.duelLab.duel) || !result || !result.win) return null;   // 切磋不改大章（不算連勝）
    var out = Object.assign({}, def), hp = result.pHp | 0, close = hp >= 1 && hp <= CLOSE_HP;
    if (close) {
      out.title = TU('closeWin') || out.title; out.cls = 'gold close';
      // 他打完說的那句（盤面左邊的泡泡，約 1.8 秒）說完才換老闆，兩個泡泡不疊；藏家打完不說話（送牌那段才說）
      var boss = !!(C.enemies[duel && duel.e && duel.e.id] || {}).boss;
      var at = boss ? 380 : 1850;
      // 他那句收掉才換老闆（泡泡不疊）；兩邊頭上的名牌（他的名字、「你」）先收掉：375×548 的店景條只有約 80 px，老闆的泡泡跟名牌同一高度、會被蓋住（審查 A-7）
      // 12-10 回饋六：這一句交給 duel.js 叫（tx.after）——讀秒的路（自動換手開著、?fast=1、自動打）照舊在 afterAt 毫秒說；
      //   真玩家＝大章停住等點，點了第一下才換老闆說、再點一下才走（他那一句不再被計時器換掉）
      out.after = function () { if (UI.screen !== 'duel') return; if (!boss) stg('say', 'f', null); stg('untag'); stageSay('o', line('closeWin'), 'owner', 2200); };
      out.afterAt = at;
      out.holdMs = at + 1500;                          // 大章停到老闆那句看得到（duel.js 照速度縮）
    }
    var st = (r.streak | 0) + 1;                       // 引擎 finishFight 之後才 +1：這一場打贏後的連勝
    if (st >= 2) out.chip = TU('streak', { n: st });   // 「連勝 +1（4 連勝）」（原本「連勝 4 +1」會讀成 4 加 1，審查 A-13）
    // v143 試玩：對決頂欄從頭到尾寫「再贏 1 位破紀錄」，贏了卻沒有人講。破紀錄的那一場（一趟只有一次）小章先寫這個，連勝接在後面
    if (v9r(r, 'duel.board') && toRecordN(r) === 1 && FLU('record')) out.chip = FLU('record') + (out.chip ? '　' + out.chip : '');
    return close || out.chip ? out : null;
  }
  // 升級章（第 I 波 I-0；SPEC-I §7.2、CRITIQUE 9-5「升級面板接在戰利品列後面、看起來像獎勵的一部分」）：打贏那一手的大章之後、盤面淡出之前，
  //   這場會升級（照 engine gainXp 在複本上先算：經驗、等級、xpMul 都照 run）就蓋一張金章「升級！Lv n」（連升幾級寫最後那級），停住、點了收（▼ 輕跳＝duel.js 揭曉停住那行）；
  //   接著才是戰利品列 → 升級面板。存檔 autoNext 開、?fast=1：照讀秒自己走（點了照樣收）。序章、教學、重看教學、__lab.duelLab、輸了＝不出
  //   直接結算（__lab.forceWin、重新整理在結尾那 2 秒）不經過這裡＝不出章
  function levelChapter(p, result) {
    var r = save.run, duel = result && result.duel;
    if (quick15(p, result)) return null;              // v15：升級寫在小結算那一頁
    if (!r || p.fakeRun || p.tutorial || p.enc || UI.tutReplay || inPrologue(r) || (UI.duelLab && duel === UI.duelLab.duel) || !result || !result.win || !E.gainXp) return null;   // 切磋不給經驗
    var T = trialT(r), c = { xp: r.xp | 0, level: r.level | 0, xpMul: r.xpMul, xpFrac: r.xpFrac, maxHp: 0, hp: 0, levelUps: 0 }, ups = 0;
    try { ups = E.gainXp(c, T, ((T.xp || {})[E.classAt(r.pos)]) | 0); } catch (e) { console.error(e); return null; }
    var L = (C.trial && C.trial.levelUp) || {}, host = qs('.dl', UI.panel);
    if (!(ups > 0) || !L.chapter || !host) return null;
    return new Promise(function (res) {
      var ch = el('div', 'lb-lvch', '<div class="st"><b>' + esc(fill(L.chapter, { n: c.level })) + '</b></div>' +
        '<p class="tap"><span>' + esc(DTX('tapOn', '')) + '</span> <i aria-hidden="true">▼</i></p>');
      ch.setAttribute('role', 'button'); ch.setAttribute('tabindex', '0'); ch.setAttribute('data-a', 'lvch');
      ch.setAttribute('aria-label', fill(L.chapter, { n: c.level }));
      host.appendChild(ch);
      UI.lvch = { level: c.level, ups: ups, at: now() };
      sfx('ding');
      var auto = !!(save.settings && save.settings.autoNext) || FAST, done = false, t0 = now(), guard = FAST ? 160 : 450;
      var go2 = function () { if (done) return; done = true; UI.lvTap = null; D.removeEventListener('keydown', onKey, true); ch.classList.add('out'); setTimeout(function () { ch.remove(); }, 200); res(); };
      var onKey = function (e) { if (!ch.isConnected) { D.removeEventListener('keydown', onKey, true); return go2(); } if ((e.key === 'Enter' || e.key === ' ') && now() - t0 > guard) { stopEv(e); e.preventDefault(); go2(); } };
      ch.addEventListener('click', function (e) { stopEv(e); if (now() - t0 > guard) go2(); });
      if (document.documentElement.classList.contains('v9c')) UI.lvTap = function () { if (done || !ch.isConnected) return false; if (now() - t0 > guard) go2(); return true; };   // 「點一下繼續」：點上面的店裡也算（原本只有點牌桌才走，430×932 上半屏全是店，連點十下沒反應；v143 試玩）
      D.addEventListener('keydown', onKey, true);
      try { ch.focus({ preventScroll: true }); } catch (_) {}
      if (auto) setTimeout(go2, (FAST ? 500 : 1800));
      autoAct(function () { go2(); }, 300);
    });
  }
  // 對決的頂欄：「第 n 位<small>第 R 輪・菁英／傳說藏家</small>」；序章男子（含重看教學的 fakeRun）＝「序章」
  function duelTitle(eid, r, p, hands) {
    var CC = (p && p.view) || C, en = CC.enemies[eid] || {};
    if (p && p.enc) return esc(SPU('encTop', { name: en.name || '' })) + (SPU('encTopSub') ? '<small>' + esc(SPU('encTopSub')) + '</small>' : '');   // 切磋（SPEC-H §7.3-7）：「切磋・{name}」（沒有第幾位）＋小字「短局」（審查修正 p2b）
    if (en.prologue || eid === (C.prologueEnemy || 'man') || inPrologue(r)) return esc(TU('prologue')) + (hands ? '<small>' + esc(hands) + '</small>' : '');
    return posLabel(r, E.classAt(r.pos), hands);
  }
  // 盤面最終高度：螢幕高 − 頂欄 − 橫條（舞台 strip 鏡頭的 CSS 高）
  function stripCssH() {
    var st = UI.stage, vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight;
    if (!st) return vh < 600 ? 84 : 120;
    try {
      if (typeof st.camCssH === 'function') { var hh = st.camCssH('strip'); if (hh > 40) return hh; }   // strip 的 grow：高螢幕橫條往上長（整合版面 c）
      var L = st.layout, v = st.view();
      var nm = (W.DipLabStage && W.DipLabStage.pickCamera) ? W.DipLabStage.pickCamera('strip', L.cameras, vh) : 'strip';
      var c = L.cameras[nm] || L.cameras.strip;
      var h = Math.round(c.h * (v.baseDev || v.dev) / (v.dpr || 1));
      return h > 40 ? h : (vh < 600 ? 84 : 120);
    } catch (_) { return vh < 600 ? 84 : 120; }
  }
  SCREENS.duel = function (p) {
    // 切磋（SPEC-H §7.3-7）：對手是熟客（C.enemies 沒有他）——敵方資料、精靈圖、duel.js 的 content 一律讀 p.view（engine encView；不然 enemySpr({}) 回 e0）
    var CC = p.view || C, r = p.fakeRun || save.run, eid = p.enemyId, en = CC.enemies[eid] || {};
    // 頂欄「紀錄」（11-17 這場紀錄）：第 1 手揭曉後才出（duel.js recapReady）；教學、重看教學不出
    var fch = facChipHTML(p.res && p.res.duel);          // 第 D 波棒二：有派別的對決＝頂欄多一字圖示（比／借／拆），點了＝本派說明
    var wch = WT() && !p.view && !p.fakeRun && !p.tutorial && !p.replay ? WT().chip(p.res && p.res.duel, r) : '';   // v15：講好的是哪一樣（want.js；舊的一趟、切磋、教學＝''）
    setTop(duelTitle(eid, r, p), { help: true, pause: true, chips: fch || wch ? [fch, wch].filter(Boolean) : null, links: p.tutorial || p.replay ? [] : [[DTX('rcLink', '紀錄'), function () { var Dl = DUEL(); if (Dl && Dl.recap) Dl.recap('list'); }, 'recap']] });
    var fcb = fch && qs('[data-a=fac]', UI.top);
    if (fcb) fcb.addEventListener('click', function (e) { stopEv(e); if (UI.going || !topTapOk(e)) return; facInfo((save.run && save.run.duel) || p.res.duel); });
    var rcSync = function () { var b = qs('[data-a=recap]', UI.top), Dl = DUEL(), a = Dl && Dl.api && Dl.api(); if (b) b.hidden = !(a && a.recapReady && a.recapReady()); if (wch) WT().topFit(UI.top); };
    rcSync();
    var wtSync = wch ? function () { if (save.run === r) WT().chipSync(qs('.wt-chip', UI.top), r.duel || (p.res && p.res.duel), r); } : null;
    var panel = UI.panel; panel.classList.add('duel');
    var wrap = el('div', 'lb-duelwrap'); panel.appendChild(wrap);
    var foeSpr = enemySpr(en);
    // 上一場的勝利曲（或來客時放的試聽）淡掉：不要壓在這場每一手的落針與 NOW 小窗底下（RT-9）
    var fxm = FX(); if (fxm && fxm.music && fxm.music.playing && fxm.music.playing()) try { fxm.music.stop({ fadeMs: 900 }); } catch (e) { console.error(e); }
    resetPoses(); hideActor('q1'); hideActor('q2'); stg('sil', 'f', false); stg('sil', 'p', false);
    stg('sprite', 'f', foeSpr);
    var enter = !!p.enter && !UI.auto, quick = !!p.quick && !UI.auto;
    var opts = {
      duel: p.res.duel, events: p.res.events || [], run: r, content: CC, enter: enter || quick,
      quiet1: !p.view && !p.fakeRun && v16r(r, 'up'),              // v16：開打前畫面已經嗆過一句，開打後不再講口頭禪
      onEnd: function (result) { onDuelEnd(result); },
      onSave: function (d) { if (save.run && !UI.tutReplay) persist(); preNote(d || p.res.duel); },   // 切磋：run.duel 本來就沒寫（對決不存；重新整理＝作廢）
      music: duelMuOn() && !p.tutorial && !p.replay && !inPrologue(r) && !en.prologue ? duelMu() : null,   // 對決音樂（店主 2026-12-26 起預設開）：序章、教學照舊安靜
      hooks: duelHooks(p)
    };
    preNote(p.res.duel);
    var boss = !!en.boss && enter;
    // 頂點卡試做：序章那場照舊 7 星王牌——開打時吐司寫明一次（FRAME 1.6；老闆帶的那場有教學泡泡，不疊吐司：挑王牌那行已經寫了）
    if (UI.apexTrial && !UI.auto && (inPrologue(r) || en.prologue) && !p.replay && !p.tutorial) later(function () { if (UI.screen === 'duel') toast(AU('tag') + '・' + AU('tutNote')); }, enter ? 1600 : 300);
    var mountBoard = function () {
      var Dl = DUEL();
      if (Dl && typeof Dl.mount === 'function') { try { Dl.mount(wrap, opts); } catch (e) { console.error(e); stubDuel(wrap, opts); } }
      else stubDuel(wrap, opts);
      if (Dl && Dl.on) { rcSync(); UI.offs.push(Dl.on('resolved', function () { later(rcSync, 0); if (wtSync) later(wtSync, 0); })); }
      if (p.tutorial && opts.hooks.tut) startLesson(r.ace, !!p.replay);
      else if (v10Man(p) && !hush('solo')) try { TUT().solo(); } catch (e) { console.error(e); }      // v12：選單直接選「手伸進袋子」的那一場，老闆第 1、2 手各說一句
      var a9 = Dl && Dl.api && Dl.api();
      UI.v7b = a9 && a9.v9b ? null : v7BacksSay(p);                // v7：老闆第一次講色背那句（一輩子一次；不是 a1 的場回 null）。v9 新牌桌不說（SPEC D13）
      if (ace10() && !p.resumed && !(p.res && p.res.resumed) && !p.view && !p.fakeRun && !UI.auto && r && r.prologue !== 'pending' && !p.tutorial && !save.runs.length && !seenQ('giftFirst') && r.duel && r.duel.p && (r.duel.p.hand || []).length > 0 && r.duel.p.hand.every(function (c) { return c && E.isGift(r, C, c.id); }))
        (function () {                                             // 第 1 位客人：台上就是老闆送的那五張。客人開場那句還開著就等它收掉再說（兩個泡泡會疊在一起）；他已經出過一張了就不說
          var n0 = r.duel.n, D0 = r.duel, say = function () {
            if (UI.screen !== 'duel' || save.seen.giftFirst || !save.run || save.run.duel !== D0) return;
            if (D0.n !== n0 || (D0.log || []).length) return;
            if (!D0.p.hand.every(function (c) { return c && E.isGift(r, C, c.id); })) return;   // 開打換掉一張（樂歷 Lv 3）：台上已經不全是他送的
            if (fSayTill() > Date.now() || qs('.ds-say')) return void later(say, 400);   // 客人上桌那句是 duel.js 自己放的（不經 stageSay）：直接看台上有沒有泡泡
            save.seen.giftFirst = true; persist(); stageSay('o', AT('giftFirst').replace(/^「|」$/g, ''), 'owner a10s', 4200);
          };
          later(say, 2400 * speed());
        })();
      if (boss) duelHold(true);                                   // 藏家登場卡收掉之前，盤面不能出牌（B-boss-intro-passthrough）
      if (UI.auto) later(autoDuel, 400);
    };
    var afterIn = function () {
      if (UI.screen !== 'duel' || !wrap.isConnected) return;
      wrap.classList.remove('entering'); wrap.style.height = '';
      UI.going = false;
      if (!boss) return;
      var f = FX();
      var intro = (f && f.bossIntro) ? Promise.resolve().then(function () { return f.bossIntro({ spriteHtml: sprHTML('boss', 72), title: en.name, sub: (C.lines.boss && C.lines.boss.stampSub) || '', tapToClose: true, once: !!ace10() }); }) : Promise.resolve();
      intro.then(null, function (e) { console.error(e); }).then(function () { if (UI.screen === 'duel') duelHold(false); });
    };
    if (!enter && !quick) {
      // 續玩／中途回來：直接是橫條，不播進場
      place('f', 'duelE', foeSpr); place('p', 'duelP', 'player'); place('o', stg('spot', 'ref') ? 'ref' : 'counter', 'owner'); stg('door', 'close');
      stg('interact', 'duel');
      cam('strip', 'duel', 0);
      mountBoard();
      return;
    }
    // 進場：「！」＋閃白＋黑條（店主拍板的遇敵特效）只蓋在舞台上（O2／ART-03）；鏡頭推近與盤面從下方滑入都看得到。整段約 1.4 s
    var appH = app().clientHeight, finalH = Math.max(200, appH - 32 - stripCssH());
    wrap.classList.add('entering'); wrap.style.height = finalH + 'px';
    var f = FX(), foeAnc = anchorOf('f');
    UI.going = true;
    stg('interact', 'duel');
    UI.camName = 'strip'; UI.camSheet = false;
    var walkIn = null, pushed = false;
    var push = function () {
      if (pushed || UI.screen !== 'duel' || !wrap.isConnected) return;
      pushed = true;
      mountBoard();
      if (UI.ghostRelease) UI.ghostRelease();                  // 序章：老闆那句對白留到盤面滑進來才淡出（整合版面 b）
      walkIn = new Promise(function (res) {
        var go2 = function () {
          if (UI.screen !== 'duel' || !wrap.isConnected) return res();   // 這一格之間離開了對決（重新開始、回標題）：不要再推鏡頭
          if (UI.stage && typeof UI.stage.duelIn === 'function') stgP('duelIn', { foe: foeSpr, ms: Math.round(760 / speed()) }).then(res, res);
          else cam('strip', 'duel', 760).then(res, res);
        };
        if (W.requestAnimationFrame) requestAnimationFrame(go2); else go2();
      });
    };
    var enc = null;
    // v12 D-9（新牌桌的場）：黑條合起來那一下＝一聲悶的 slam、舞台晃一下；達人登場＝全黑時打兩行白字「達人」「資深樂評」，一行一聲
    var d9 = p.res && p.res.duel, nb9 = !!(d9 && typeof E.v9Raise === 'function' && E.v9Raise(d9)), eo9 = { onPush: push, host: UI.stageHost };
    if (nb9) {
      eo9.onShut = function () { if (!eo9.card || rm()) sfx('slam', { q: 0.6 }); if (f && f.shake) try { f.shake(UI.stageHost, 3, 180); } catch (_) {} };   // 達人：這一下讓給「達人」那兩個字
      if (!inPrologue(r) && !p.enc && !p.fakeRun && !p.tutorial && !en.prologue && E.classAt(r.pos) === 'elite') {
        eo9.card = [TU('elite'), en.name || ''];
        eo9.onCard = function (i) { sfx('slam', { q: i ? 1 : 0.8 }); if (i && f && f.shake) try { f.shake(UI.stageHost, 5, 220); } catch (_) {} };
      }
    }
    if (enter) { try { enc = (f && f.encounter2) ? f.encounter2(foeAnc, eo9) : null; } catch (e) { console.error(e); enc = null; } }
    if (!enc) { push(); enc = Promise.resolve(); }
    enc.then(function () { push(); return walkIn; }).then(afterIn, afterIn);
  };
  // v12：序章那一場、沒有老闆帶（選單直接選、或教學跳過之後重新整理回來）、王牌是新的那一套
  function v10Man(p) {
    var T = TUT(), d = p.res && p.res.duel;
    return !!(T && T.solo && !UI.auto && !FAST && !p.tutorial && !p.replay && !p.fakeRun && !p.view && d && d.p && d.p.ability && d.p.ability.v10 && save.run && save.run.prologue === 'pending' && (C.enemies[p.enemyId] || {}).prologue);
  }
  function startLesson(tier, replay) {
    var T = TUT();
    try {
      var pr = T.startDuelLesson({ tier: tier, replay: !!replay });
      if (pr && pr.then) pr.then(function (how) {
        UI.tutResult = how;
        if (replay) { if (how === 'left') endReplay(); return; }      // v12：重看教學按「結束重看」＝離開，回原來那一頁
        if (how === 'done' || how === 'skipped' || how === 'released') {
          save.tutorialDone = true;                       // B-skip-reload：跳過之後重新整理不會再開教學
          if (save.run) save.run.tut = false;
          persist();
        }
      }, function (e) { console.error(e); });
    } catch (e) { console.error(e); }
  }
  // 打完：duel.js 的大章＋盤面淡出已經做完 → 結算、下一個畫面
  function onDuelEnd(result) {
    var duel = (result && result.duel) || (save.run && save.run.duel);
    // __lab.duelLab 開的測試對決：記下結果、盤面停在大章（＝duel-harness 的 noend），不結算、不換畫面
    if (UI.duelLab && duel && duel === UI.duelLab.duel) { var ov = duel.over || {}, rs = result || {}; UI.duelLab.ended = { over: rs.over || (ov.win ? 'win' : 'lose'), win: rs.win != null ? !!rs.win : !!ov.win, by: rs.by || ov.by, pHp: rs.pHp != null ? rs.pHp : duel.p.hp, eHp: rs.eHp != null ? rs.eHp : duel.e.hp }; return; }
    if (UI.tutReplay) return endReplay();
    if (duel && duel.spar) return encEnd(result);       // 切磋（SPEC-H §7.3-8）：不叫 finishFight（不當主線記帳）；頂欄、endStamp、loseOutcome、r.lastFight 都不碰
    var r = save.run;
    if (!r || !duel || !duel.over || UI.ending === duel) return;
    UI.ending = duel;
    if (UI.loseDuel === duel) { UI.loseDuel = null; UI.loseNext = Math.max(0, (UI.loseNext | 0) - 1); }
    var wasTut = r.tut === true, firstBoss = !r.aceWon;   // engine 打倒藏家才設 run.aceWon（這一趟第一次）
    var plantAt = !inPrologue(r) && !wasTut ? plantMark(r) : null;   // v9 盆栽養成（P8）：這一位算不算、是第幾位（打之前抓；序章、教學不算。試玩、重看教學、切磋在上面就分出去了）
    // 這場紀錄（11-17）：打完存一份進 run（結算、領獎、說情那段的頂欄「紀錄」看得到；重新整理也在；下一場打完換掉）。序章／教學不存
    if (!inPrologue(r) && !wasTut) { try { r.lastFight = fightRecap(duel); } catch (e) { console.error(e); r.lastFight = null; } }
    var b15 = !wasTut && tly15(r) ? { pos: r.pos | 0, round: r.round | 0, rec: v9r(r, 'duel.board') && toRecordN(r) === 1, again: !!r.lastLoss } : null;   // v15 小結算：打之前的（引擎結算完，沒有唱片可收就已經走到下一位）
    var out = null, dry0 = r.chestDry | 0;              // 第 C 波：寶箱保底計數（打之前；保底那箱掀蓋前老闆提醒，SPEC-C §4.2）
    try { out = E.finishFight(r, C, duel); } catch (e) { console.error(e); }
    if (!out || out.error) { console.error('finishFight', out && out.error); persist(); return go(r.over ? 'end' : 'night'); }
    if (wasTut && out.win) save.tutorialDone = true;     // 教學那場打贏（含教學步驟中 KO）：B-tut-done-not-persisted
    r.tut = false;
    (out.met || []).forEach(shelfAdd);
    if (out.cond) (out.cond.fill || []).forEach(function (id) { shelfAdd(id); gotCard(r, id); });   // 片況（2026-12-24）：播壞到不滿五張，老闆補進背包的那幾張＝跟收一張一樣記進唱片櫃、算這一趟收的
    var a2 = ace2Left(r.ace);
    var lvUp = aceXpGain(r, duel, out.aceXp | 0); ace2Won(r.ace, a2);     // v6 第 3 段王牌養成：有發動、打贏＝立功 1 次（存檔 save.aceXp）；升級＝這一趟下一場起換能力
    var aceNew = false;
    // 新章：解鎖制的 run 照引擎 out.aceNew（開局時還沒擁有＝真的多一張；試做卡在挑王牌面板看過也算新）；舊的 run 照舊看唱片櫃有沒有這張
    if (out.aceWon) { aceNew = out.aceNew != null ? !!out.aceNew && !isOwned(out.aceWon) : !save.shelf[out.aceWon]; shelfOwn(out.aceWon, 'boss'); gotCard(r, out.aceWon); }   // 打倒藏家：他的王牌收進唱片櫃、算擁有（src 'boss'；頂點卡只展示，不能當種子）（裁定 5；每輪都送，「收了」只算一次）
    // 第 C 波（SPEC-C §4.1、§4.2）：戰利品列／寶箱（pending reward 有 kind）。寶箱保底計數寫回存檔（跨趟；CONTRACT §2 chestDry）
    var lootP = out.offer && out.offer.type === 'reward' && out.offer.kind && !out.offer.prologue ? out.offer : null;
    if (lootP && lootP.kind === 'chest' && typeof r.chestDry === 'number') save.chestDry = r.chestDry;
    if (lootP && save.wcLog) save.wcLog.lootRows = (save.wcLog.lootRows | 0) + 1;   // 上線後記（SPEC-C §15）：戰利品列／寶箱出了幾次
    if (plantAt) plantFight(plantAt, duel);            // v9 盆栽養成：這一位記帳（土濕才長；長大等回到來客畫面才演，P9）。只動 save.plant
    var got20 = out.win && !wasTut && UI.ending === duel ? gotFrom(out.enemyId) : null;   // v160 第一次打贏他：他的東西
    if (got20 && !b15) UI.got20 = got20;                 // 沒有小結算的那一場（序章）：回到店裡老闆那一排空下來再講一句
    b15 = b15 && out.win && tally15(r, duel, out, b15, result, lvUp, aceNew, got20) ? b15 : null;   // v15：小結算的資料跟結算同一次存檔寫好
    persist();
    // 錢跳數字入帳＋錢幣聲（第 A 波 4，取代 1.9 秒的「+$…」吐司）：下一個畫面（領獎／藏家那段）掛好才出；聲望 +3 照舊一顆吐司（審查 #0）
    //   第 C 波：紅包、踢館帖那筆 finishFight 已經入帳（out.packetCash／dareCash）：起點扣回來（CRITIQUE 1.9b），那一段在戰利品列／寶箱再演；
    //   戰利品列的酬勞也在面板裡「錢袋飛進頂上」那一下才跳（loot.js，1.35 秒）
    var pkC = out.packetCash | 0, dareC = out.dareCash | 0;
    if (b15) UI.lootOut = lootP ? { p: lootP, quick: true, earn: 0, xp: null, packetCash: pkC, dareCash: dareC, money: r.money | 0, pity: lootP.kind === 'chest' && (lootP.apexSlot || []).length > 0 && dry0 >= (((E.wcCfg ? E.wcCfg(C) : {}).chest || {}).pity | 0) } : null;   // v15：錢、經驗、聲望、王牌升級都寫在小結算那一頁，這裡不再排吐司（同一件事不講兩次）
    else if (lootP && W.DipLabLoot && UI.lootOk) {
      UI.lootOut = { p: lootP, earn: out.earn | 0, packetCash: pkC, dareCash: dareC, money: r.money | 0, xp: lootP.kind === 'loot' ? xpInfo(r, out) : null,
        pity: lootP.kind === 'chest' && (lootP.apexSlot || []).length > 0 && dry0 >= (((E.wcCfg ? E.wcCfg(C) : {}).chest || {}).pity | 0) };
      if (lootP.kind === 'chest' && out.earn > 0) cashAfter(r.money - out.earn - dareC, r.money - dareC);
    } else if (out.earn > 0) cashAfter(r.money - out.earn - pkC - dareC, r.money);
    // 第 D 波棒三派樹「深耕」（口碑／識破／破例）：多回的那幾點已含在 heal 裡，同一顆吐司後面補一句「口碑：多回 1 聲望」
    if (lvUp && !b15) toastAfter(XU('lvUp', { album: lvUp.album, n: lvUp.lv }) + (lvUp.text ? '：' + lvUp.text : ''), 'gold long');   // 「王牌升級！《OK Computer》Lv2：學會翻面」
    // v6 第 4 段 gear2 唱片架：這場打贏加了聲望上限 → 跟「聲望 +n」併成同一顆吐司（分兩顆＝多疊一排，375×548 領獎時最下面那顆蓋到「他掉的唱片」標題；試玩棒實測）
    var rackT = (out.effects || []).some(function (f) { return f && f.t === 'rack'; }) && G2U('rackUp') ? G2U('rackUp') : '';
    if (b15) { /* 寫在小結算那一頁 */ }
    else if (out.heal > 0) toastAfter((rackT ? rackT + '・' : '') + ((v9r(r, 'duel.board') && sh12('heal', { n: out.heal })) || TU('heal', { n: out.heal })) + (out.deep > 0 && FU('deepWin') ? '・' + FU('deepWin', { name: facDeepName(r), n: out.deep }) : ''), 'gold');
    else if (rackT) toastAfter(rackT, 'gold');
    // 差一點摘要（第 A 波 4）：輸了記下他剩幾聲望、第幾手被翻盤（結算畫面用；說情再打贏就換掉）
    if (!out.win && !inPrologue(r)) r.lastLoss = lossInfo(duel); else if (out.win) r.lastLoss = null;
    if (!inPrologue(r) && !wasTut) proudNote(r, duel);   // v143 S-05：今晚最得意的一手（結算頁給樂迷看的三行）
    if (ace10()) persist();                              // v143：上面兩樣也要存（原本在存檔之後才寫：輸了的選單開著時重新整理，結算頁那三句就沒了）
    stg('untag');
    if (UI.auto && UI.auto.until === 'duelEnd') UI.auto = null;
    var off = out.offer;
    if (off && off.type === 'retry') return retryFlow(out);
    if (off && off.prologue) return epilogueFlow(false);
    if (b15) return go('reward');                        // v15：先到小結算（傳說藏家的送牌也在那一頁），看完才翻唱片、升級、回來客畫面
    // 藏家：這一趟第一次打倒他才演送牌那段（他的王牌收進唱片櫃）；之後每輪同一張、已經在櫃子裡了：直接領獎／升級（審查 #18）
    if (out.aceWon && (out.aceFirst != null ? out.aceFirst : firstBoss)) return bossDownFlow(out, aceNew);   // 解鎖制：每輪的藏家可以帶不同張，這一趟第一次收這張才演
    if (off && (off.type === 'reward' || off.type === 'level')) return go('reward');
    if (r.over) { recordRun(r); return deadFlow(out); }
    go('night');
  }
  // 中繼點（第 10、20、30、50、75、100 位，之後每 50）：走到就記（SPEC §0；engine advance 記進 run.checkpoints，來客畫面出吐司、記進 save.best；票之後再做）
  function noteCheckpoint(pos) {
    var B = save.best;
    if (!posInt(pos) || B.checkpoints.indexOf(pos) >= 0) return;
    B.checkpoints.push(pos); B.checkpoints.sort(function (a, b) { return a - b; });
  }
  // 差一點摘要（第 A 波 4；規劃書三＋四「都是真的資訊，不造假」）：輸掉那場他剩幾聲望（eHp／eMax）、翻盤那一手（flip：{k, kind, p, e}｜null）。
  //   翻盤＝你那一手之前領先（聲望條比例比他高），那一手之後落後、到最後都沒再追回來。
  //   每手打完的聲望直接用 duel.log 的 pHp／eHp（引擎第 A 波審查起記；頂點卡回聲望也算進去）；開打前＝第 1 手的 pHp＋toP−heal、eHp＋toE。
  //   舊的對決（log 沒有 pHp：升版前開打、續玩打完的）才照舊從結尾用 toP／toE 往回推
  function lossInfo(d) {
    if (!d || !d.p || !d.e) return null;
    var log = (d.log || []).slice(), pM = d.p.max || 1, eM = d.e.max || 1, hp = [];
    var exact = log.length > 0 && log.every(function (L) { return typeof L.pHp === 'number' && typeof L.eHp === 'number'; });
    if (exact) {
      for (var j = 0; j < log.length; j++) hp[j + 1] = [log[j].pHp, log[j].eHp];
      hp[0] = [log[0].pHp + (log[0].toP | 0) - (log[0].heal | 0), log[0].eHp + (log[0].toE | 0)];
    } else {
      var p = d.p.hp, e = d.e.hp;
      for (var i = log.length - 1; i >= 0; i--) { hp[i + 1] = [p, e]; p += log[i].toP | 0; e += log[i].toE | 0; }
      hp[0] = [p, e];
    }
    var cmp = function (x) { var a = x[0] * eM, b = x[1] * pM; return a > b ? 1 : a < b ? -1 : 0; }, flip = null;
    for (var k = log.length; k >= 1; k--) {
      if (cmp(hp[k]) >= 0) break;                      // 這一手之後沒落後：再往前的不算「翻盤」
      if (cmp(hp[k - 1]) > 0) { var L = log[k - 1]; flip = { k: k, kind: L.kind, p: L.pAttr, e: L.eAttr }; break; }
    }
    var out0 = { eHp: Math.max(0, d.e.hp | 0), eMax: eM, flip: flip, at: d.e.id || null };
    if (ace10() && d.p.ability && d.p.ability.v10 && !(d.log || []).some(function (L) { return L && L.apex; })) out0.noAce = 1;   // v10：這場王牌一次都沒播
    if (flowT('end')) { try { var lw = lastWhy(d); if (lw) out0.last = lw; } catch (e) { console.error(e); } }   // v143 S-05
    return out0;
  }
  // ---- v143 S-05 為什麼輸：最後一手（引擎 log 的數字）＋有沒有更好的選擇。
  //   preNote：每一手開始前的盤面留一份在記憶體（onSave 每一手結算完、播完王牌、換完一張都會叫；打完那一次不留＝留著的就是最後一手開始前）。
  //   betterPlay：在那一份的複本上，用同一個引擎把台上每一張、每一種屬性各出一次（他那一手的計畫早就決定好了，不會變）：這一手不扣、也沒輸才算；
  //   剋中 ＞ 星數比他高 ＞ 打平；同一種先講你出的那一張（改個屬性就好）、再看扣他多少
  function preNote(d) { if (!flowT('end') || !d || d.over) return; try { UI.preD = { n: d.n, id: d.e && d.e.id, s: JSON.stringify(d) }; } catch (_) { UI.preD = null; } }
  function betterPlay(L, eid) {
    var P = UI.preD, best = null, d0 = null;
    if (!P || P.n !== L.n || P.id !== eid) return null;
    try { d0 = JSON.parse(P.s); } catch (_) { return null; }
    ((d0.p && d0.p.hand) || []).forEach(function (c, i) {
      if (!c) return;
      ATTRS.forEach(function (a) {
        if (c.id === L.pId && a === L.pAttr) return;
        var d = JSON.parse(P.s), act = { i: i, attr: a }; if (!E.isLegal(d, act)) return;
        var cl = (E.resolveTurn(d, act) || []).filter(function (x) { return x && x.t === 'clash'; })[0];
        if (!cl || (cl.toP | 0) > 0 || (d.over && !d.over.win)) return;
        var k = cl.kind === 'counter' ? 3 : cl.kind === 'mirrorWin' ? 2 : cl.kind === 'tie' ? 1 : 0; if (!k) return;
        var v = k * 1000 + (c.id === L.pId ? 500 : 0) + Math.min(400, cl.toE | 0);
        if (!best || v > best.v) best = { v: v, id: c.id, a: a, k: k, it: c.id === L.pId };
      });
    });
    return best ? { id: best.id, a: best.a, k: best.k, it: best.it } : null;
  }
  function lastWhy(d) {
    var L = (d.log || [])[(d.log || []).length - 1]; if (!L || !((L.toP | 0) > 0)) return null;
    var w = { k: L.kind, gap: L.blocked === 'gap' ? 1 : 0, a: L.eAttr, s: L.eStar | 0, ace: L.eAce ? 1 : 0, p: L.pStar | 0, n: L.toP | 0, id: L.pId || null };
    if (typeof L.pHp === 'number') w.hp = Math.max(0, L.pHp + (L.toP | 0) - (L.heal | 0));
    var b = betterPlay(L, d.e && d.e.id); if (b) w.better = b;
    return w;
  }
  // 今晚最得意的一手：贏了的那幾手裡挑一手（剋中或比星贏、不是王牌）。扣他越多越好；看穿他唬你、他的星比你高還贏、一手打倒他的多算一點。一趟只留最好的那一手（run.proud）
  function proudNote(r, d) {
    if (!flowT('end') || !r || !d || !Array.isArray(d.log)) return;
    d.log.forEach(function (L, i) {
      if (!L || L.ace || !L.pId || !L.eId || !((L.toE | 0) > 0) || (L.kind !== 'counter' && L.kind !== 'mirrorWin') || !card(L.pId) || !card(L.eId)) return;
      var v = (L.toE | 0) + (L.kind === 'counter' && L.bluff ? 3 : 0) + ((L.eStar | 0) > (L.pStar | 0) ? 2 : 0) + (i === d.log.length - 1 && d.over && d.over.win ? 1 : 0);
      if (!r.proud || !(r.proud.v >= v)) r.proud = { p: L.pId, e: L.eId, n: L.toE | 0, pos: r.pos | 0, v: v, w: L.kind === 'counter' && L.bluff ? 'read' : (L.eStar | 0) > (L.pStar | 0) ? 'up' : null, ps: L.pStar | 0, es: L.eStar | 0 };   // w＝扣得不是最多卻選它的原因（結算頁寫出來）
      if (v15r(r) && r.proud.v === v && !r.proud.k) r.proud.k = L.kind;   // v15：剋中還是比星贏（結算頁「剋中他」「星數比他高」兩種寫法）
    });
  }
  // ---- 這場紀錄（11-17；scratchpad v5/recap DESIGN §C）：打完的那場存進 run.lastFight，結算畫面的頂欄「紀錄」用 recap.js 同一個面板開在 modal 裡。
  //   log＝引擎 duel.log 的複本（每手的字由 recap.js 經 duel.js clashText 重排，不另外造字）；cards＝這場出過的唱片（封面、藝人、專輯；卡池換了也看得到）
  function DTX(k, d) { var t = C && C.duelText && C.duelText[k]; return typeof t === 'string' ? t : d; }
  function fightRecap(d) {
    if (!d || !d.p || !d.e || !Array.isArray(d.log) || !d.log.length) return null;
    var pools = [d.p.hand, d.p.draw, d.p.disc, [d.p.ace], d.e.thrown, d.e.hand, d.e.pile], cards = {};
    var find = function (id) { for (var i = 0; i < pools.length; i++) { var a = pools[i] || []; for (var j = 0; j < a.length; j++) if (a[j] && a[j].id === id) return a[j]; } return card(id); };
    d.log.forEach(function (L) {
      [L && L.pId, L && L.eId].forEach(function (id) {
        if (!id || cards[id]) return; var c = find(id); if (!c) return;
        cards[id] = { id: c.id, artist: c.artist || '', album: c.album || '' };
        if (c.localCover) cards[id].localCover = c.localCover; if (c.coverUrl) cards[id].coverUrl = c.coverUrl;
      });
    });
    var out = { eid: d.e.id || null, name: d.e.name || '', log: JSON.parse(JSON.stringify(d.log)), pMax: d.p.max, eMax: d.e.max, maxRounds: d.noCap ? 0 : (E.CFG && E.CFG.maxRounds) || 6,   // 0＝不限手數（v9 noCap；存檔放不了 Infinity）
      over: d.over ? { win: !!d.over.win, by: d.over.by || null } : null, apex: !!d.apexMode, cards: cards };
    if (E.v9Raise && E.v9Raise(d)) out.v9 = true;   // 新牌桌的場：打完之後看紀錄，被扣、被唬照牌桌用橘色（紅色只給硬蕊）、字 12 級起（duel.css .dl-rc.v9）
    if (d.v7 && d.v7.rules) out.v7 = true;   // v7 的場：打完之後看紀錄，結果句跟當時結果框同一套（clashText 的第五個參數；沒有快照的場不多這個鍵）
    return out;
  }
  function rcLinks() {
    var r = save.run, F = r && r.lastFight;
    if (!F || !Array.isArray(F.log) || !F.log.length || !W.DipLabRecap || !DUEL() || !DUEL()._fmt) return [];
    return [[DTX('rcLink', '紀錄'), function () { openFightRecap('list'); }, 'recap']];
  }
  function openFightRecap(view, k) {
    var r = save.run, F = r && r.lastFight, RC = W.DipLabRecap, Dl = DUEL();
    if (!F || !RC || !Dl || !Dl._fmt) return null;
    var T = Dl._fmt.text(C), kt = condK(r) && condK(r).tagMap(r);   // 片況（2026-12-24）：籤名「近全新」在片況的一趟叫「平整」（recap.js 看 o.tag；沒有片況＝不多這個鍵）
    var cardOf = function (id) { return card(id) || (F.cards && F.cards[id]) || null; };
    var rows = RC.rowsOf(F.log, { T: T, hints: C.hints, hintLines: C.hintLines, cardOf: cardOf, pMax: F.pMax, eMax: F.eMax, U: F.apex ? ((C.apexTrial && C.apexTrial.ui) || {}) : undefined, o: F.v7 ? Object.assign({ v7: true }, F.v9 && C.v9 && C.v9.duel ? { v9: C.v9.duel.ui } : {}, kt ? { tag: kt } : {}) : undefined });   // v12 D-4：新牌桌的場，結果句跟結果框同一套（他說冷門，出的是經典）
    var m = modal('lb-recap', '', null, { foot: false });
    var pane = qs('.pane', m);
    pane.setAttribute('aria-label', T('rcListDone'));
    RC.mount(pane, { rows: rows, view: view || 'list', k: k, cls: F.v9 ? 'v9' : '', max: F.maxRounds === 0 ? Infinity : F.maxRounds || 6, T: T, title: T('rcListDone'),
      onCard: function (side, row) { var d = row && row[side]; if (d && d.card) info(card(d.card.id) || d.card, { attr: d.attr, from: 'recap-' + side }); },
      onClose: function () { if (UI.modal && UI.modal.el === m) closeModal(); } });
    tlog('recap', 'open', { n: rows.length });
    return m;
  }
  // 這一趟結束（倒下、到這裡就好；放棄＝why 'abandon'）：記進 runs，更新最遠／最多連贏／中繼點（標題「最遠：第 23 位」）
  //   序章裡放棄不記（還沒走到第 1 位）
  function recordRun(r, why) {
    if (!r || r.recorded || (!r.over && why !== 'abandon')) return;
    if (!r.over && inPrologue(r)) return;
    r.recorded = true;
    var sum = E.runSummary(r), B = save.best;
    r.newRecord = (r.farBefore | 0) > 0 && sum.reached > (r.farBefore | 0);
    B.far = Math.max(B.far | 0, sum.reached);
    B.bestStreak = Math.max(B.bestStreak | 0, sum.bestStreak);
    sum.checkpoints.forEach(noteCheckpoint);
    var ent = { seedKey: r.seedKey, runNo: r.runNo, ace: r.ace, result: r.over || why, reached: sum.reached, bestStreak: sum.bestStreak, taken: sum.taken, wins: sum.wins, level: sum.level, checkpoints: sum.checkpoints,
      seeds: (r.seeds || []).slice() };
    // 第 C 波（SPEC-C §2.4、§4.7）：從第幾位開始、這一趟的樂歷記帳（C 波只記；D 波一次入帳）。放棄那一趟也照記
    if (sum.from != null) ent.from = sum.from;
    if (sum.lexp && typeof sum.lexp === 'object') ent.lexp = Object.assign({}, sum.lexp);
    // 第 D 波（SPEC-D §2.6-6；CONTRACT §3.1-3）：樂歷直接入帳（ent.gain、career.xp、熟練度、升級抽盤），lexpBank 不再寫（欄位留給 C 版頁面）
    if (careerOk()) careerRecord(r, sum, ent, why);
    else if (ent.lexp) {
      var LB = save.lexpBank || (save.lexpBank = {});
      Object.keys(sum.lexp).forEach(function (k) { var v = sum.lexp[k]; if (typeof v === 'number' && v > 0) LB[k] = (LB[k] | 0) + Math.floor(v); });
      LB.runs = (LB.runs | 0) + 1;
    }
    // 第 D 波棒三試煉階級（SPEC-D §5.1、§5.3；CONTRACT §2）：這一階的最遠、在第 open 階打倒第 20 位藏家（真的打了那場）→ 開下一階。
    //   開了＝主鈕之後的過場卡「開了第 k 階：…」（放棄那一趟接著就開新的一趟，不演過場卡：吐司說一聲）
    if (trialOk() && E.trialRecord) {
      var tr = null; try { tr = E.trialRecord(C, save.trial, sum); } catch (e) { console.error(e); }
      if (tr && tr.trial) {
        save.trial = tr.trial;
        if (tr.opened > 0) {
          var tx = (trialTiersNow()[tr.opened - 1] || {}).text || '';
          tlog('trial', 'open', { k: tr.opened });
          if (why === 'abandon') toastAfter(TU('tierOpen', { k: tr.opened, text: tx }), 'gold');
          else UI.careerQ = (UI.careerQ || []).concat([{ tierOpen: tr.opened, text: tx }]);
        }
      }
    }
    save.runs.push(ent);
    if (save.runs.length > 50) save.runs = save.runs.slice(-50);
    save.prologueDone = true;
    save.relics = keepRel(r);
    if (r.over && v15r(r) && (UI.careerQ || []).length) r.cxq = UI.careerQ.slice();   // v15：升級那張面板等玩家點第一下才出來，還沒點就重新整理也要看得到（看完收掉＝careerCards 拿掉）
    persist();
  }
  function abandonRun(r) { if (r && !r.over) recordRun(r, 'abandon'); else endKeep(r); }   // endKeep（v15）：結束了、從 ⏸ 回標題或關掉再來的人，先挑好的那張一樣收進唱片櫃
  // 場景：對決結束後的那個位置（他在左、你在右、老闆在唱盤後面 ref），鏡頭拉回全景；序章那晚熟客一直藏著
  function afterDuelScene(eid, o, start) {
    var en = C.enemies[eid] || {};
    var r = save.run;
    // 店裡的人（活店 §3.1）：序章那場＝藏（noCrowd）；其他＝還在店裡的站著翻、不進不出（still）
    go('scene', Object.assign({ p: 'duelP', f: 'duelE', fSpr: enemySpr(en), o: 'ref', camMs: 600, noCrowd: !!(r && r.prologue === 'pending'), crowd: 'still', start: function (sc) {
      stg('pose', 'p', null); stg('pose', 'f', null);
      start(sc);
    } }, o || {}));
  }
  // ---- 輸了：序章男子免費再一場；客人那邊一趟一次老闆說情（v171；同一位、同一副牌，聲望回到開打前，裁定 8）
  function retryFlow(out) {
    var r = save.run, eid = out.enemyId, p = r.pending, free = !!(p && p.free);
    if (p && p.safety) return safetyFlow(out);
    afterDuelScene(eid, { recap: true, bgm: true }, function (sc) {   // bgm：說情時也輪播（第 I 波 §4.2-1）
      var dlg = Dialogue(sc, {});
      var winLine = C.lines[eid] && C.lines[eid].win;
      var beats = [];
      // 他贏你那句：盤面打完已經冒過泡泡（COPY-02），這裡只在重新整理回來（沒看到泡泡）時說；序章男子沒有這句（COPY-01）
      if (winLine && out.resumed) beats.push({ who: C.enemies[eid].name, text: '「' + [].concat(winLine)[0] + '」' });
      var OL = C.lines.owner || {};
      beats.push({ who: '老闆', text: '「' + ((free ? OL.retry : (OL.retryAsk || OL.retry)) || '……再一場。') + '」' });
      // 第 D 波（SPEC-D §2.7、§2.8-7）：這一輪的說情用完、用樂歷存的備用說情（pending.plea）：老闆多一句、第一顆不寫「這一輪只有一次」
      var plea = !free && !!(p && p.plea);
      if (plea && OL.retryPlea) beats.push({ who: '老闆', text: '「' + OL.retryPlea + '」' });
      // v15（SPEC §6）：大章已經點過一下了，老闆最後那句跟選項同一個畫面出來，不用再點掉那句
      var ask15 = v15r(r) && !free && flowT('retry') ? beats.pop() : null;
      dlg.run(beats).then(function () {
        if (free) { doChoose({ type: 'retry' }); return beginFight({ quick: true }); }
        var menu = ((C.trial && C.trial.ui && C.trial.ui.retryMenu) || []).slice(0, 2);
        if (plea && CU('pleaMenu')) menu[0] = CU('pleaMenu');
        // v171（店主 2026-12-28「前兩個選項沒什麼差別 留第二個也是一趟限一次」）：兩顆＝先回店裡準備／到這裡就好，每顆底下一行小字；備用說情那次也一樣
        var T3 = flowT('retry'), subs = null, act = ['go', 'end'];
        if (T3) {
          subs = [fill(T3.shopSub, { hp: save.run.hp }), T3.endSub]; menu = [plea ? T3.shopPlea : T3.shop, T3.end]; act = ['shop', 'end'];
          var deal = ask15 && EP() ? EP().deal(save.run) : ''; if (deal) subs[0] += '。' + deal;      // v15：上次講好的那一樣還在
        }
        return (ask15 ? dlg.ask.bind(dlg, ask15) : dlg.menu)(menu, subs ? { autoIndex: 0, subs: subs, subCls: 'f12', why: whyLost(save.run), note: wornNote(save.run) || loseFill(save.run), noteShort: wornNote(save.run, true) || loseFill(save.run, true), ask: (function () { var a = {}; if (T3.endAsk) a[act.indexOf('end')] = T3.endAsk; return a; })() } : { autoIndex: 0 }).then(function (i) {
          loseFillSeen(save.run);
          if (act[i] === 'go') { retryChoose(); beginFight({ quick: true }); return; }
          if (act[i] === 'shop') return retryToShop();
          doChoose({ type: 'end' }); recordRun(save.run); deadFlow({ enemyId: eid });
        });
      });
    });
  }
  // v143 D-11 後半：輸的那一場也有唱片聽膩（引擎記在 run.wornLate；原本只有打贏的領獎頁才講，下一場那張就默默少一顆星）→ 選「再一場／先回店裡」之前先講是哪一張
  //   short＝矮螢幕放不下時的短句（squeezeMenu）：只寫幾張，不寫片名
  function wornNote(r, short) {
    var w = flowT('retry') && r && Array.isArray(r.wornLate) && wrOn(r) && dkOn(r) && dkU('deckGotN') ? r.wornLate.filter(function (x) { return x && card(x.id); }) : [];
    if (!w.length) return '';
    return short ? (w.length > 1 ? ED('wornN', { k: w.length }) : ED('wornOne', { album: albTx(card(w[0].id)) })) + '。' : wornDk(w).f + '。';
  }
  // 說情重打（這一輪的、備用的）：第 D 波棒三派樹「老客人的面子」開打聲望 +n（choose retry 的 effects[0].pleaHp；滿了沒加就沒有）→ 對決畫面掛好才出吐司
  function retryChoose(o) {
    var res = doChoose(Object.assign({ type: 'retry' }, o || {})), f = res && res.effects && res.effects[0];
    if (f && f.pleaHp > 0 && FU('pleaHp')) toastAfter(FU('pleaHp', { n: f.pleaHp }), 'gold');
    return res;
  }
  // v143 S-04 先回店裡準備：用掉同一次機會、回到店裡（引擎 run.again 把那一場的對決種子釘好＝逛店不能重抽對手）。他站在唱盤台等你，
  //   花完錢再走過去（「再打一次」那顆、點他、點唱盤台都行）就是同一位、同一副唱片；重新整理也接得回來（SCREENS.night 看 E.againOf）
  function retryToShop() {
    var res = retryChoose({ shop: true });
    if (!res || !res.ok) { retryChoose(); beginFight({ quick: true }); return; }
    go('night');
  }
  // ---- 新手保底（第 C 波 SPEC-C §4.8；CRITIQUE 2.3）：上一趟沒到第 10 位（含新帳號第一趟）、這一趟第 1 位輸了＝老闆一句「第一位不算，再來一次。」＋一顆「再來一次」；
  //   不扣說情、不顯示說情次數、只救一次（引擎 pending retry free＋safety）。序章男子那條（free、直接重打）不走這裡
  function safetyFlow(out) {
    var eid = out.enemyId;
    afterDuelScene(eid, { recap: true, bgm: true }, function (sc) {
      var dlg = Dialogue(sc, {});
      var winLine = C.lines[eid] && C.lines[eid].win, beats = [];
      if (winLine && out.resumed) beats.push({ who: C.enemies[eid].name, text: '「' + [].concat(winLine)[0] + '」' });
      beats.push({ who: '老闆', text: '「' + WU('safety') + '」' });
      dlg.run(beats).then(function () {
        return dlg.menu([WU('safetyBtn')], loseFill(save.run) ? { autoIndex: 0, note: loseFill(save.run), noteShort: loseFill(save.run, true) } : { autoIndex: 0 }).then(function () { loseFillSeen(save.run); doChoose({ type: 'retry' }); beginFight({ quick: true }); });
      });
    });
  }
  // ---- 序章收尾（D §2 E1–E11）：他走出門、地上留一張盤 → 掉落旁白「對方似乎掉落了什麼……」（C.script.drop，同一個對白框；店主 11-13 §0：
  //   男子那張 Eminem 在他牌組裡＝客人掉落，engine 記進 run.drops；取代 DECISIONS-v4 的「撿起面板之前沒有旁白」）→ 撿起面板 → 老闆走到你面前 →
  //   長桌的木箱、發燒配件三選一 → 第一位客人推門 → 來客。重新整理回來從 E4 接著演，旁白一樣會念
  function epilogueFlow(resumed) {
    var r = save.run;
    save.prologueDone = true; persist();             // 序章打贏了：之後放棄這一趟也不會再從序章開始
    afterDuelScene('man', { fSpr: enemySpr(C.enemies[C.prologueEnemy || 'man']), noCrowd: true }, function (sc) {
      var pend0 = r.pending;
      var dropId = pend0 && pend0.cards && pend0.cards[0];
      var ctx = { flags: {}, stakeId: dropId };
      // 重新整理回來：已經做完的面板那一段不再演（他已經走了；配件挑過了就從 E8 接）
      if (resumed) {
        var cardDone = !pend0 || pend0.cardDone || !pend0.cards.length, relicDone = !pend0 || pend0.relicDone || !pend0.relics.length;
        var from = !cardDone ? 'E4' : !relicDone ? 'E5' : 'E8', seen = false;
        ctx.skipBeat = function (b) { if (b.id === from) seen = true; return !seen; };
        if (cardDone) hideActor('f');
        if (!cardDone && card(dropId)) stg('floorRecord', 'duelE', { attr: E.topAttr(card(dropId)), card: dropId });
      }
      var dlg = Dialogue(sc, ctx);
      dlg.run(C.script.epilogueWin, function (ui, b) {
        var pend = save.run.pending;
        if (ui === 'stake') {
          if (!pend || pend.cardDone || !pend.cards.length) { stg('floorRecord', null); return Promise.resolve(); }
          var c = card(pend.cards[0]);
          // 掉落旁白（店主 11-13 §0、§1 裁定 7）：E4 念完、撿起面板之前，同一個對白框念 G1（地上那張盤 E4 一開始就放好了）
          var dropBeats = (C.script && C.script.drop) || [];
          return dlg.aside(dropBeats).then(function () {
            // D §2：撿起面板沒有任何敘述標題，只有封面、藝人《專輯》、兩顆鈕（「不用了」底下：沒收的也算認識，審查 #5）
            return cardPanel(c, { title: null, isNew: true, talk: true, buttons: [
              { label: '收進背包', sub: bagText(bagN(save.run)), value: 'take', pri: true },
              { label: '不用了', sub: SU('stakeSkipSub'), value: 'skip' }] });
          }).then(function (v) {
            shelfAdd(c.id);
            stg('floorRecord', null);
            if (v === 'take') return takeCard(c.id).then(function (res) { if (!res) doChoose({ type: 'skip' }); else toast(effectsText(res.effects)); if (res) { sc.stripState = { ace: aceIdOf(save.run), bag: save.run.bag.slice(0, -1) }; stripMore(sc, UI.takeRects || anchorOf('p')); } else { sc.stripState = null; renderStrip(sc); } UI.takeRects = null; });
            doChoose({ type: 'skip' });
          });
        }
        if (ui === 'relic') {
          pend = save.run.pending;
          if (!pend || pend.relicDone || !pend.relics.length) return Promise.resolve();
          var auto = E.runPolicy ? E.runPolicy(save.run, C) : null;
          return relicPanel(pend.relics, { prompt: b.prompt || '挑一件發燒配件', autoId: auto && auto.relicId, confirm: true }).then(function (id) {
            if (!id) { doChoose({ type: 'skip' }); return; }
            return takeRelic(id).then(function (res) { if (res) toast(effectsText(res.effects)); else doChoose({ type: 'skip' }); });
          });
        }
        if (ui === 'map') {
          // E10 推門進來的那位就是第 1 位客人：來客畫面裡他已經在店裡（不剪影、不再推門）
          var rr = save.run;
          if (rr && rr.shop) rr.shop.firstGuestInside = true;
          save.prologueDone = true; persist();
          go('night'); return new Promise(function () {});
        }
        return Promise.resolve();
      });
    });
  }
  // ---- 打倒傳說藏家（每一輪；裁定 5：原本打烊那段的送牌搬到這裡）：他用過的那張王牌（你當初沒選的）翻開、收進唱片櫃 → 領獎 → 升級 → 下一輪
  //   解鎖制（店主 11-16）：他那張讓新的一派解鎖（out.aceUnlock）＝面板多一塊「解鎖了經典流」（鎖頭打開的小演出＋下一趟開局怎麼換）；
  //   沒解鎖新派、但收到新的一張（旗標開：同一派或別派的試做卡；out.aceNew）＝「收進唱片櫃，下一趟開局可以換」
  function bossDownFlow(out, isNew) {
    var aceId = out.aceWon, un = out.aceUnlock && TIERS.indexOf(out.aceUnlock) >= 0 ? out.aceUnlock : null;
    var gain = !un && UI.apexTrial && !!out.aceNew;   // 出貨模式：名單兩張一開始都擁有＝沒有「收到新的一張」
    if (un) tlog('unlock', 'tier', { tier: un, card: aceId });
    afterDuelScene(out.enemyId, { o: 'counter' }, function (sc) {
      var dlg = Dialogue(sc, { flags: {}, stakeId: aceId });
      // 第一次打倒他＝「三十年前，我也是這樣拿到的。」；之後每一次換一句（lines.boss.give 輪著講）：同一句動人的話一字不差再來一次就淡了（v143 試玩）
      var beats = C.script.bossDown || [], give = ace10() ? [].concat((C.lines.boss || {}).give || []) : [], nth = save.seen.bossGift | 0;
      if (nth && give.length) beats = beats.map(function (b) { return b.ui === 'stake' ? Object.assign({}, b, { text: '「' + give[(nth - 1) % give.length] + '」' }) : b; });
      dlg.run(beats, function (ui) {
        if (ui === 'stake' && card(aceId)) {
          save.seen.bossGift = nth + 1; persist();      // 這句點掉、面板打開才算講過：剛開始打字就重新整理（切出去被系統收掉），第一次那句不能就這樣永遠聽不到（審查 ui-6）
          var p = cardPanel(card(aceId), { guard: true, title: '他用過的唱片', isNew: !!isNew, newText: (un || gain) ? TU('newOwn') : null,
            unlock: un ? { tier: un, title: TU('unlocked', tierVars(un)), sub: TU('unlockedSub') } : null,
            note: gain ? AU('gotNew') : null, buttons: [{ label: '收進唱片櫃', value: 'ok', pri: true }] });   // 這張是王牌：下一趟是點老闆換，不在「從唱片櫃帶唱片」那一排（E.canSeed 擋）→ 不寫「下一趟就能帶」；怎麼換寫在上面那塊（v143 試玩：照鈕上那句去唱片櫃找，找不到）
          if (un) later(function () { sfx('win'); }, 650);              // 鎖頭打開那一下
          return p;
        }
        return Promise.resolve();
      }).then(function () {
        // 第 D 波（SPEC-D §3.6）：第一次解鎖某派＝那派熟練度先蓋兩章（老闆「老客人，先蓋兩個章。」；那派玩過、給過就不再給）
        var pf = null;
        if (un && careerOk() && E.profFirst) { try { pf = E.profFirst(C, save.career.prof, un); } catch (e) { console.error(e); } if (pf && pf.add > 0) { save.career.prof = pf.prof; persist(); } else pf = null; }
        go('reward', { said: true });     // 他那句剛說完：領獎畫面不再補說（審查 #2）
        if (un) (brokeOn() ? toastAfter : toast)(TU('unlocked', tierVars(un)), 'gold');   // 領獎畫面再提醒一次（面板收掉之後）。片況（2026-12-24）：播壞了的小卡還開著＝排到它後面
        if (flowT('profSay')) { if (pf) save.seen.profSay = un; if (un) save.seen.tierNew = un; persist(); return; }   // v143 S-11、S-17（新牌桌）：這一頁先讓你挑唱片；蓋章那句回店裡空下來再講，剛解鎖的派下一趟開打前講一次
        if (pf && (C.lines.owner || {}).profFirst) later(function () { if (UI.screen === 'reward') stageSay('o', C.lines.owner.profFirst, 'owner', 2600); }, 1200);
      });
    });
  }
  // ---- 散場：你坐在地上，老闆一句
  function deadFlow(out) {
    go('scene', { p: 'duelP', o: 'counter', camMs: 600, recap: true, crowd: 'still', start: function (sc) {
      stg('pose', 'f', null);
      guestOut().then(function () { hideActor('f'); });
      var dlg = Dialogue(sc, {});
      dlg.run(C.script.dead).then(function () { go('end'); });
    } });
  }
  // ---- 傳說藏家進門（每輪第 5 位）
  function bossEnterFlow() {
    go('scene', { p: 'duelP', f: 'out', fSpr: 'boss', o: 'counter', crowd: 'still', start: function (sc) {
      var dlg = Dialogue(sc, {});
      dlg.run(C.script.bossEnter, function (ui, b) {
        if (ui === 'duel' && v16r(save.run, 'up') && PR() && !UI.skipPre) { save.run.bossIn16 = save.run.pos; persist(); stg('clearStamps'); go('pre'); return new Promise(function () {}); }   // v16：講完到開打前畫面（按「先不打」他就站在唱盤台等）
        if (ui === 'duel') return dlg.menu([b.prompt || '▶ 品味對決']).then(function () { stg('clearStamps'); beginFight({ enter: true }); return new Promise(function () {}); });
        return Promise.resolve();
      });
    } });
  }
  // ---- 重看教學（規則卡／⏸）：不跑劇情、不寫存檔、沒有獎勵
  function replayTutorial() {
    var T = TUT();
    if (!canTutorial() || UI.screen === 'duel' || !T.replayDuel) return;
    var tier = save.lastAce || (save.run && save.run.ace) || 'hall';
    // 包包＝老闆四張＋特價箱三張（上次序章挑的那三張；沒有就 c、o、h 各第一張）——第 5 手才抽得到「冷 ≤3」那張（§2.5.5）
    var last = save.lastBargain || null;
    // v9 新牌桌（Tutorial 段）：重看教學跟序章那一場同一張牌桌——有一趟在打＝看那一趟的快照（舊存檔沒有＝舊牌桌），沒有＝下一趟會拿到的（?v9=…／C.v9）；
    //   舉牌＋新牌桌都開著才給 v9show（engine 只多給 view 的舉牌、詞，規則與亂數照舊）。其他＝舊牌桌照舊
    var v9s = null; try { v9s = save.run && !save.run.over ? (save.run.v9 || null) : (typeof E.v9Of === 'function' ? E.v9Of(C, V9Q != null ? { v9: V9Q } : {}) : null); } catch (_) { v9s = null; }
    var show9 = !!(v9s && E.v9On && E.v9On({ v9: v9s }, 'duel.raise') && E.v9On({ v9: v9s }, 'duel.board'));
    var res; try { res = T.replayDuel(C, tier, 7, show9 ? { bargain: last, v9show: true, v9: v9s, apex: !!UI.apex } : { bargain: last, apex: !!UI.apex }); } catch (e) { console.error(e); return; }
    var bag = T.replayBag ? T.replayBag(C, tier, last, { apex: !!UI.apex }) : (C.gifts[tier] || []).slice();
    var back = UI.screen === 'night' ? 'night' : (save.run && !save.run.over ? 'resume' : 'title');
    var fake = { ace: tier, bag: bag, retryLeft: 1, relics: [], idx: 0 }; if (show9) fake.v9 = v9s;
    var v12 = !!(res && res.duel && res.duel.p && res.duel.p.ability && res.duel.p.ability.v10), en = C.enemies[C.prologueEnemy || 'man'];
    var fight = function () {
      go('duel', { res: res, enemyId: C.prologueEnemy || 'man', enter: true, tutorial: true, replay: true, fakeRun: fake });
      UI.tutReplay = { back: back, v12: v12 };
    };
    if (!v12) return fight();
    // v12 T-7：從老闆講相剋那六句（序章 T1–T6，同一個面板、一字不差）開始，講完才開打；頂欄「結束重看」隨時按了就離開
    UI.tutReplay = { back: back, v12: true };
    go('scene', { p: 'duelP', f: 'duelE', fSpr: enemySpr(en), o: stg('spot', 'ref') ? 'ref' : 'counter', strip: false, start: function (sc) {
      resetPoses(); hideActor('q1'); hideActor('q2');                                           // 來客畫面那位客人的泡泡、驚嘆號不要留到這裡
      setTop(esc(TU('prologue')), { links: [[tut10('leave') || '結束重看', endReplay, 'endreplay']], pause: true });
      tutIntroPanel(sc).then(function () {
        if (UI.screen !== 'scene' || !UI.tutReplay || !sc.dq || !sc.dq.isConnected) return;      // 講到一半就離開了
        ghostPanel({ hold: true });                                                             // 老闆最後那句留到盤面滑進來（跟序章一樣）
        fight();
      });
    } });
  }
  function endReplay() {
    var back = (UI.tutReplay && UI.tutReplay.back) || 'title';
    if (UI.screen === 'duel') leaveDuel();
    else { UI.tutReplay = null; var T0 = TUT(); if (T0 && T0.settleBump) T0.settleBump(); }     // v12：老闆那六句講到一半（還沒開打）就離開；還在撞的那一下直接收掉、不出聲
    resetPoses();
    if (back === 'resume') resumeRun(); else if (back === 'night' && save.run && !save.run.over) go('night'); else go('title');
  }

  // ---- 片況（2026-12-24；字與樣子在 cond.js）
  // 這一趟有沒有片況：有＝DipLabCond，沒有（舊的一趟、序章那場、cond.js 沒載到）＝null → 呼叫的地方照舊，一個字都不變
  function condK(r) { var K = W.DipLabCond; return K && r && K.on(r) ? K : null; }
  // 這場把唱片播壞了：領獎之前先演這張小卡（裂成兩半、蓋「壞了」、老闆說幫你找找看），點過才往下走。
  //   外殼跟過場卡（careerCards）同一套：剛跳出來的點不算、等玩家點、自動玩自己點。點過才記（E.condSeen）＝看到一半重新整理會再演一次
  //   錢、聲望那幾顆吐司排在它後面（brokeOn：flushAfter 先不出），不然在它背後自己演完、沒人看到。還開著就離開（回標題）＝那幾顆不補，跟重新整理一樣
  function brokeOn() { return !!qs('.lb-sheet.cxcard.brk', app()); }
  function brokeCard(r, n) {
    return new Promise(function (res) {
      var M = (FX() || {}).music, up = true, off = null;
      var s = floatSheet(condK(r).brokeHTML(n, { cover: function (id) { return coverHTML(card(id), { info: false, badge: false }); }, owned: isOwned, first: !(r.cond.got > 0), say: E.wallIs && E.wallIs(r, n.ids[0]) ? (V16U('wall') || {}).broke : '', next: CU('cardNext') }), 'cxcard brk go');
      talkGuard(s); if (s._spot) s._spot.n = 1;
      s.style.pointerEvents = 'auto';                    // 剛跳出來那 0.9 秒的點自己吃掉（guardClicks 擋），不穿過去點到底下的「下一位」
      if (UI.screen === 'reward') {                      // 店景長到小卡上緣（打完停在窄窄一條，中間會空一大塊白）；高螢幕的店景長不到那麼高＝小卡補滿、鈕貼在最下面，跟等一下那排戰利品一樣
        var hh = Math.ceil(s.offsetHeight), sh = 0; cam('reward', 'reward', 380, hh);
        try { sh = UI.stage.camCssH('reward', { panelMin: hh, screen: 'reward' }) || 0; } catch (_) {}
        if (sh) { s.style.minHeight = Math.max(hh, app().clientHeight - UI.top.offsetHeight - sh) + 'px'; qs('.cx-card', s).style.flex = '1 0 auto'; qs('.foot', s).style.marginTop = 'auto'; }
      }
      if (rm()) sfx('skip'); else s.addEventListener('animationstart', function (e) { if (e.animationName === 'bkC') sfx('skip'); });   // 裂開那一下才出聲（cond.css bkC）
      // 正在放的就是壞掉那張（盤面上最後那手）＝淡出停掉；還在抓的等它一響就停
      var hush = function () { var c = M && M.current ? M.current() : null; if (c && n.ids.indexOf(c.id) >= 0) M.stop({ fadeMs: 800 }); };
      try { hush(); if (M && M.onChange) off = M.onChange(hush); } catch (e) { console.error(e); }
      var end = function () { up = false; if (off) off(); off = null; };
      UI.offs.push(function () { if (up) { end(); afterQ = []; } });
      s.addEventListener('click', function (e) {
        if (!up || !(e.target.closest && e.target.closest('[data-a=next]'))) return;
        end(); E.condSeen(r, 'broke'); persist();
        s.remove(); syncFloat(); res();
      });
      autoAct(function () { var b = qs('[data-a=next].lb-btn', s); if (b) b.click(); }, 400);
    });
  }
  // ---- v15：打完一位的小結算、打贏傳說藏家的結算（settle.js；dev/v15/SPEC.md §3、§4）。判斷一律看 run.v15（開局的快照）：沒有＝舊的一趟、?v15=0、序章、教學、切磋＝下面全部不進場
  function tly15(r) { return !!(r && r.v15 && typeof r.v15 === 'object' && W.DipLabSettle && UI.settleOk && !inPrologue(r) && (typeof E.v15On !== 'function' || E.v15On(r))); }
  function tallyDue(r) { return tly15(r) && W.DipLabSettle.due(r); }
  function quick15(p, result) { var d = result && result.duel; return !!(result && result.win) && tly15(save.run) && !p.fakeRun && !p.tutorial && !p.enc && !UI.tutReplay && !(UI.duelLab && d === UI.duelLab.duel) && save.run.duel === d; }
  // 打贏了：寫 run.tally（這一頁的資料）、run.set（歌單）。b＝打之前的 {pos, round, rec, again}。回有沒有寫成（沒寫成＝照舊的流程走）
  function tally15(r, duel, out, b, result, lvUp, aceNew, got20) {
    var S15 = W.DipLabSettle, o = { duel: duel, out: out, pos: b.pos, round: b.round, rec: b.rec, again: b.again, streak: r.streak | 0, level: r.level | 0 };
    try {
      o.xp = xpInfo(r, out);
      if (lvUp) o.aceUp = XU('lvUp', { album: lvUp.album, n: lvUp.lv }) + (lvUp.text ? '：' + lvUp.text : '');
      if ((out.effects || []).some(function (f) { return f && f.t === 'rack'; }) && G2U('rackUp')) o.rack = G2U('rackUp');
      if (out.deep > 0 && FU('deepWin')) o.deep = FU('deepWin', { name: facDeepName(r), n: out.deep });
      if (got20) o.got20 = got20;
      if (out.wantCash > 0) o.cash = out.wantCash | 0;   // 講好的「多給錢」：錢跑完再跳上去那一筆
      if (out.cls === 'boss') { o.boss = out.aceWon ? bossBook15(out, aceNew) : {}; o.line = o.boss.say; delete o.boss.say; }
      else o.line = (result && result.line) || [].concat((C.lines[out.enemyId] || {}).lose || [])[0] || '';
      r.tally = S15.make(o); S15.note(r, r.tally, duel);
      return true;
    } catch (e) { console.error(e); delete r.tally; return false; }
  }
  // 傳說藏家送的那張：入帳、解鎖、熟練度先蓋章、記講過第幾句（原本 bossDownFlow 做的；對白框、「他用過的那張」、「收進唱片櫃」那一下拿掉了，改在結算那一頁）
  function bossBook15(out, isNew) {
    var id = out.aceWon, un = out.aceUnlock && TIERS.indexOf(out.aceUnlock) >= 0 ? out.aceUnlock : null, nth = save.seen.bossGift | 0, give = [].concat((C.lines.boss || {}).give || []);
    if (un) tlog('unlock', 'tier', { tier: un, card: id });
    if (isNew) save.seen.bossGift = nth + 1;            // 那一句存在 run.tally.say：重新整理回來還是同一句，不會漏聽
    if (un && careerOk() && E.profFirst) { try { var pf = E.profFirst(C, save.career.prof, un); if (pf && pf.add > 0) { save.career.prof = pf.prof; if (flowT('profSay')) save.seen.profSay = un; } } catch (e) { console.error(e); } }
    if (un && flowT('profSay')) save.seen.tierNew = un;
    var b = { id: id, say: !isNew && (C.lines.boss || {}).own ? '「' + C.lines.boss.own + '」' : nth && give.length ? '「' + give[(nth - 1) % give.length] + '」' : ((C.script.bossDown || [])[0] || {}).text || '' };
    if (!isNew) b.own = 1; else if (un) b.fac = (C.aceTitle || {})[un] || ''; else b.isNew = 1;
    return b;
  }
  // 老闆補滿五張那句：「背包不滿五張，老闆補了《A》」（三張以上只寫張數）；沒補＝''
  function fillTx15(n, short) {
    var K = condK(save.run), F = (n && n.fill) || []; if (!K || !F.length) return '';
    return F.length > 2 || short ? K.ui('brokeFillN', { k: F.length }) : K.ui('brokeFill', { t: F.map(function (id) { return '《' + albTx(card(id)) + '》'; }).join('') });
  }
  // v15（SPEC §8 第 9 條）：輸了、還能再打，這一場有唱片播壞、老闆補滿五張＝在選「再打一次／先回店裡」那一頁講（壞了在對決裡看過了，不跳小卡）。選了才記看過：重新整理回來還是同一句
  function loseFill(r, short) { var n = condK(r) && condK(r).news('broke', r), t = n && n.lose ? fillTx15(n, short) : ''; return t ? t + '。' : ''; }
  function loseFillSeen(r) { var n = condK(r) && condK(r).news('broke', r); if (n && n.lose) E.condSeen(r, 'broke'); }
  // 開那一頁；按了黑鈕：記看過、他那句收掉、頁面往下收，接著 then（翻唱片／升級／回來客畫面）
  function settle15(r, t, p, fresh, then) {
    W.DipLabSettle.open({ t: t, p: p.type === 'none' ? null : p, final: !fresh, next: function (i) {
      var K = condK(r), n = K && K.news('broke', r), line = '';
      if (n && n.ids && n.ids.length && t.broke === n.ids[0]) {       // 播壞的：對決裡看著它壞、這一頁那一列也講過了＝不再跳小卡
        line = fillTx15(n);
        if (!(r.cond.got > 0) && !save.seen.broke15) { save.seen.broke15 = true; line += (line ? '。' : '') + K.say('broke1'); }
        E.condSeen(r, 'broke');
      }
      t.seen = 1; save.seen.tally15 = (save.seen.tally15 | 0) + 1; persist();
      stg('say', 'f', null);
      i.el.classList.add('gone'); if (i.peeks) i.el.classList.add('pk');
      sinkSheet(i.el);
      then(i);
      if (line) ownerSoon(line);
    } });
  }
  // 頁面往下收（底下那一頁已經畫好了）：裝進一格剪裁框，不撐出 #app
  function sinkSheet(s) {
    if (!s || !s.isConnected) return;
    var b = UI.panel.getBoundingClientRect(), ar = app().getBoundingClientRect(), g = el('div', 'lb-ghost');
    if (rm() || !s.animate) { s.remove(); return; }
    g.style.cssText = 'background:none;z-index:6;top:' + Math.round(b.top - ar.top) + 'px;height:' + Math.floor(Math.min(b.height, ar.bottom - b.top)) + 'px';
    g.appendChild(s); app().appendChild(g);
    var a = s.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 260 / speed(), easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    a.onfinish = function () { g.remove(); }; setTimeout(function () { g.remove(); }, 600);
  }
  // 老闆補一句：等畫面上沒有別人在講話、沒有吐司才說（最多等一分鐘：第一次翻唱片那句「背包越厚…」要玩家點掉才走，等太短，補了哪張就沒講到）
  function ownerSoon(text) {
    var n = 0, r = save.run;
    setTimeout(function go2() {
      if (save.run !== r || (UI.screen !== 'reward' && UI.screen !== 'night') || UI.auto) return;
      if (UI.oSayEl || sayTill() > Date.now() || UI.modal || qs('.lb-toast:not(.out), .lt-cap, .lb-sheet.float', app()) || (UI.stageHost && qs('.ds-say', UI.stageHost))) { if (n++ < 240) setTimeout(go2, 250); return; }
      stageSay('o', text, 'owner', 4200);
    }, 900 / speed());
  }
  function configSettle() {
    var X = W.DipLabSettle; if (!X || typeof X.configure !== 'function' || UI.settleOk) return;
    X.configure({ content: C, engine: E,
      run: function () { return save.run; }, persist: persist, choose: doChoose, rm: rm, fast: function () { return speed() > 1; }, seenN: function () { return save.seen.tally15; },
      sheet: function (html, cls) { var s = sheet(html, cls, { cam: false }); talkGuard(s); if (s._spot) s._spot.n = 1; return s; },
      // 洗片的鈕要花錢（或用掉那張免費的），「點一下繼續 ▼」正好疊在上面：從對決一路點同一個地方過來的那一串都不算（stuck）
      //   at＝這顆鈕是後來才換上來的（免費那張洗好、同一個位置換成要花錢的）：從那時候算
      same: function (s, at) { return stuck(Math.max(s._shownAt || 0, at || 0)); }, stick: stickNo,
      after: function (fn, ms) { return later(fn, ms); },
      sfx: function (n, o) { sfx(n, o); }, got20: got20View, wear20: wear20,
      coverHTML: coverHTML, headHTML: function (en, size) { return headHTML(enemySpr(en), size); },
      say: function (t) { stg('say', 'f', t, { ms: 0 }); },              // 不計時、也不會被點掉：等按了黑鈕才收
      // 他那句的泡泡照折行以後最長的那一行縮（折行以後寬度還留著折行前的，右邊空一大塊）。只有結算這一頁做；店裡、對決的泡泡照舊
      tight: function () {
        var L = UI.stageHost ? qsa('.ds-say:not(.owner)', UI.stageHost) : [], b = L[L.length - 1]; if (!b) return;
        b.style.width = '';
        var g = D.createRange(), l = 1e9, r = -1e9, h0 = b.offsetHeight, w0 = b.offsetWidth, k = w0 ? b.getBoundingClientRect().width / w0 || 1 : 1, cs = getComputedStyle(b), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + w0 - b.clientWidth;
        g.selectNodeContents(b); [].forEach.call(g.getClientRects(), function (q) { if (q.width > 1) { l = Math.min(l, q.left); r = Math.max(r, q.right); } });
        var w = Math.ceil((r - l) / k) + 1 + pad; if (!(r > l) || w >= w0 - 3) return;
        b.style.width = (cs.boxSizing === 'border-box' ? w : w - pad) + 'px'; if (b.offsetHeight > h0) b.style.width = '';
      },
      naturalH: naturalH, cam: function (need, ms) { cam(UI.rwS ? 'rewardS' : 'reward', 'reward', ms, Math.max(260, need)); UI.camName = 'reward'; }, low: function (on) { UI.rwS = !!on; },
      maxPanel: function () {                                             // 整間店那個鏡頭縮到最矮時，面板有多高（375×548 約 309、393×671 約 422）
        var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, h = 0;
        for (var pm = Math.round(vh * 0.72); pm > 260; pm -= 6) { try { h = UI.stage.camCssH(UI.rwS ? 'rewardS' : 'reward', { panelMin: pm, screen: 'reward' }) || 0; } catch (_) { h = 0; } if (h && vh - 32 - h >= pm - 3) return Math.floor(vh - 32 - h); }
        return 260;
      },
      panelAt: function (need) { var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, h = 0; try { h = UI.stage.camCssH(UI.rwS ? 'rewardS' : 'reward', { panelMin: Math.max(260, need), screen: 'reward' }) || 0; } catch (_) {} return h ? Math.floor(vh - 32 - h) : need; },   // 要 need 這麼高，鏡頭停下來面板實際多高
      lootH: function (p) { var L = W.DipLabLoot; try { return p && p.type === 'reward' && L && L.measure ? L.measure(p) + 4 : 0; } catch (e) { return 0; } },
      shake: function (n, px, ms) { var f = FX(); if (f && f.shake && !rm()) try { f.shake(n, px, ms); } catch (_) {} },
      vibrate: function (ms) { var f = FX(); if (f && f.vibrate && !rm()) try { f.vibrate(ms); } catch (_) {} },
      playCard: function (id) { var f = FX(), c = card(id); if (c && f && f.music && f.soundOn && f.soundOn()) try { f.music.play(c, { fadeMs: 1500 }); } catch (_) {} },   // 送的那張：放給你聽（原本對白那句就放）
      mash: function (s) { return !FAST && downSeries < s._shownAt && now() - s._shownAt < 6000; },   // 從最後一手一路連點過來、手還沒停：不算（最多擋 6 秒）
      auto: function (fn, ms) { autoAct(fn, ms); if (FAST && !UI.auto) later(fn, 2400); }
    });
    UI.settleOk = true;
  }
  // 沒經過領獎那一頁的（他沒有能收的唱片、也沒升級，直接到下一位）：回到來客畫面、市集補演
  function brokeNight() {
    var r = save.run, n = condK(r) && condK(r).news('broke', r);
    if (n && n.lose) { loseFillSeen(r); persist(); return; }     // v15 輸的那場壞的：對決裡看過了（說情那一頁也講過老闆補了哪張）
    if (n && !brokeOn()) brokeCard(r, n).then(flushAfter);
  }

  // ======================================================================= reward：贏了挑他一張唱片（菁英／藏家：唱片或一件配件）→ 升級三選一（有升級才有，連升就連選）→ 下一位
  SCREENS.reward = function () {
    var r = save.run, p = r && r.pending;
    var t15 = tallyDue(r) ? r.tally : null, i15 = null;   // v15：這一場的小結算還沒看過＝先開那一頁，按了黑鈕才接下面（沒有唱片可收、也沒升級＝回來客畫面）
    if (t15 && p && p.type !== 'reward' && p.type !== 'level') p = null;
    if (!t15 && (!p || (p.type !== 'reward' && p.type !== 'level'))) return resumeRun();
    if (p && p.prologue) return epilogueFlow(true);
    if (!p) p = { type: 'none', enemyId: t15.eid, cls: t15.cls };
    var en = C.enemies[p.enemyId] || {};
    setTop(esc(TU('pos', { n: t15 ? t15.pos : r.pos })) + '<small>' + esc(en.name || '') + '</small>', { links: rcLinks(), help: true, pause: true });
    UI.panel.classList.add('reward');
    wornFirst(p);                                      // 第 I 波 I-2：第一次聽膩，老闆說一句（save.seen.wear）
    stg('interact', 'reward');
    stg('pose', 'f', null); stg('pose', 'p', null);
    place('p', 'duelP', 'player'); place('o', 'counter', 'owner');
    if (!stg('has', 'f')) place('f', 'duelE', enemySpr(en));
    stg('sprite', 'f', enemySpr(en)); stg('hide', 'f', false); stg('sil', 'f', false);
    var lose = (C.lines[p.enemyId] && C.lines[p.enemyId].lose) || [];
    var fromDuel = UI.trail.length >= 2 && UI.trail[UI.trail.length - 2] === 'duel';   // 盤面打完那一下已經說過了（COPY-02）；重新整理回來才在這裡說
    // 藏家：他那句（送你那張）只在第一次打倒他的送牌那段說；領獎畫面一律不補（審查 #2、#18）
    var said = fromDuel || !!(UI.params && UI.params.said) || p.cls === 'boss';
    // 片況（2026-12-24）：這場把唱片播壞了＝先演那張小卡，點過才接下面這一整段（他轉身走、戰利品列／木箱／升級）。沒壞、沒有片況的一趟＝照舊馬上接
    loseFillSeen(r);
    var bk = condK(r) && condK(r).news('broke', r);
    if (t15) return settle15(r, t15, p, fromDuel, function (i) { i15 = i; said = true; bk = condK(r) && condK(r).news('broke', r); if (p.type === 'none') return go('night'); start15(); });
    start15();
    function start15() { if (bk) brokeCard(r, bk).then(function () { if (UI.screen === 'reward' && save.run === r && r.pending === p) { after(); flushAfter(); } }); else after(); }
    function after() {
    if (!said && lose.length) later(function () { stageSay('f', [].concat(lose)[0], null, 2200); }, 300);
    var cards = (p.cards || []).map(card).filter(Boolean), relics = (p.relics || []).filter(relicOf);
    // 第 C 波（SPEC-C §4.1、§4.2）：pending 有 kind＝戰利品列（loot）／寶箱（chest），交給 loot.js 演；沒有 kind＝升版前存的舊形狀，照舊路
    var LT = p.type === 'reward' && p.kind && W.DipLabLoot && UI.lootOk ? W.DipLabLoot : null;
    var dropping = !LT && p.type === 'reward' && cards.length && !p.cardDone;      // 掉落旁白：他早一點轉身走，地上那張盤才看得到
    later(function () { var w17 = stayWalk(r); if (w17) { w17.then(function () { if (UI.screen === 'reward') { stg('faceTo', 'f', 'ref'); if (UI.sat17 < 3) stg('pose', 'f', 'sit'); } }); return; } stg('door', 'open'); guestOut().then(function () { hideActor('f'); stg('door', 'close'); }); }, i15 ? 60 : LT ? 300 : dropping ? 900 : 1700);   // 戰利品列：0 秒他就轉身走（字幕同時出）
    var busy = false;
    // 面板（配件滿按「算了」回來時重畫這一張：sheet() 開新面板會把它拿掉；RT-1）
    function showSheet() {
      var rr = save.run;
      var bagLine = bagText(bagN(rr));           // 包包不限張數（店主 11-16）：只寫張數
      // 有唱片又有配件：配件放進底下那條、跟「都不要」並排，矮螢幕也不用捲才看得到（RT-3）
      var footRelic = cards.length && relics.length;
      var html = '<div class="hd"><h3>' + (cards.length ? '他丟過的唱片：挑一張收進背包' : '他沒有能收的唱片') + '</h3><span class="sub">' + esc(bagLine) + '</span></div>' +
        (cards.length ? '<div class="lb-rgrid' + (cards.length > 4 ? ' rows2' : '') + '">' + cards.map(function (c) { var k7 = v7r(save.run, 'a3') && E.v7Card ? E.v7Card(C, save.run, c.id) : null; return tileHTML(c, { pick: '收這張', isNew: isNewOnShelf(c.id), starCard: k7 && k7.kept ? k7 : undefined, v7: !!k7 }); }).join('') + '</div>' +
          (hush('notes') ? '' : '<p class="note">' + esc(SU('rewardNote')) + '</p>') : '') +      // 沒收的只算「認識」，不是「我的收藏」（審查 #5）
        (relics.length && !footRelic ? '<div class="lb-h3">挑一件發燒配件</div><div class="lb-opts">' + relicButtonsHTML(relics, 'data-r') + '</div>' : '') +
        (footRelic && relics.length > 1 ? '<div class="lt-rel3"><span class="cap">或改拿一件發燒配件</span><div class="row3">' + relicButtonsHTML(relics, 'data-r', { cell: true }) + '</div></div>' +
          '<div class="foot"><button type="button" class="lb-btn wide lt-skip sm" data-a="skip">都不要</button></div>'
          : footRelic ? '<div class="foot two rel"><div class="orr"><span class="cap">或改拿一件發燒配件</span>' + relicButtonsHTML(relics, 'data-r') + '</div>' +
          '<button type="button" class="lb-btn" data-a="skip">都不要</button></div>'
          : '<div class="foot"><button type="button" class="lb-btn wide" data-a="skip">' + (cards.length || relics.length ? '都不要' : '繼續') + '</button></div>');
      var s = sheet(wornHd(encCarryHd(html)), 'reward');      // 第 I 波翻面：「翻面留到下一位」小字；I-2：「《…》聽膩了」小字
      fitRewardSheet(s);
      s.addEventListener('click', function (e) {
        if (busy) return;
        var pk = e.target.closest && e.target.closest('[data-pick]');
        var rl = e.target.closest && e.target.closest('[data-r]');
        if (pk) { busy = true; sfx('select'); takeCard(pk.getAttribute('data-pick')).then(finish); return; }
        if (rl) { busy = true; sfx('select'); takeRelic(rl.getAttribute('data-r')).then(finish); return; }
        if (e.target.closest && e.target.closest('[data-a=skip]')) { busy = true; finish(doChoose({ type: 'skip' })); }
      });
      autoAct(function () {
        var ch = E.runPolicy(save.run, C) || { type: 'skip' };
        if (ch.type === 'take') { busy = true; takeCard(ch.cardId).then(finish); }
        else if (ch.type === 'relic') { busy = true; takeRelic(ch.relicId, ch.dropRelicId).then(finish); }
        else { busy = true; finish(doChoose({ type: 'skip' })); }
      }, 300);
      return s;
    }
    var finish = function (res) {
      clearDrop();                                                          // 地上那張（掉落旁白）收掉
      if (res && res.effects) { var gt = gotText(res.effects); toast(gt.tx, gt.tag ? 'keep long v8got' : 'keep'); }   // 接著 300 ms 換畫面：留到時間到（審查 #0）；帶籤那張＝接效果那一行（v8.2 S4）
      var rr = save.run;
      if (rr.pending && rr.pending.type === 'reward') { busy = false; if (UI.screen === 'reward') { if (LT) LT.redraw(); else showSheet(); } return; }   // 還沒選完（配件滿了按「算了」）：挑唱片的面板放回來
      if (rr.pending && rr.pending.type === 'level') return later(levelNext, 300);
      if (rr.over) { recordRun(rr); return later(function () { go('end'); }, 300); }
      later(function () { go('night'); }, 300);
    };
    // 升級三選一：選完還有（連升）就再開一次；選完到下一位（來客；打完藏家＝下一輪新面孔）
    var levelNext = function () {
      if (UI.screen !== 'reward') return;
      var rr = save.run;
      if (!rr || !rr.pending || rr.pending.type !== 'level') return later(function () { go('night'); }, 300);
      levelPanel(rr).then(function (pick) {
        var fid = /^fac:/.test(pick) ? pick.slice(4) : null;    // 第 D 波棒二：本派格（CONTRACT §3：{type:'level', pick:'fac', id}）
        var res = doChoose(fid ? { type: 'level', pick: 'fac', id: fid } : { type: 'level', pick: pick });
        if (res && res.ok && (fid || UI.auto || !ace10())) toast(fid ? FU('pickTag') + '・' + ((facPickOf(rr.ace, fid) || {}).name || '') : ((C.trial && C.trial.levelUp) || {})[pick] || '', 'gold keep');   // 選完 300 ms 就到來客：吐司留滿自己的時間（審查 #0）
        levelNext();
      });
    };
    if (p.type === 'level') { later(levelNext, 300); return; }
    // 戰利品列／寶箱（loot.js）：剛打完才有 out（onDuelEnd 的 UI.lootOut：錢、經驗、紅包、踢館帖、保底）；重新整理回來＝null（同一列直接翻開、不再演錢）
    if (LT) {
      var lo = UI.lootOut && UI.lootOut.p === p ? UI.lootOut : null; UI.lootOut = null;
      if (i15) lo = Object.assign({ p: p, quick: true, earn: 0, xp: null, packetCash: p.packet && p.packet.kind === 'cash' ? p.packet.n | 0 : 0, dareCash: t15.dare | 0 }, lo, { money: r.money | 0, from: i15.peeks });   // v15：從小結算按過來的（重新整理過也一樣翻給你看）；在那一頁洗過片，錢照現在的
      try { LT[p.kind === 'chest' ? 'chestFlow' : 'lootFlow']({ p: p, out: lo, finish: finish }); } catch (e) { console.error(e); showSheet(); }
      return;
    }
    // 掉落旁白（店主 11-13 §0、§1 裁定 7）：有能收的唱片才念「對方似乎掉落了什麼……」，他站的地方留一張平躺的唱片（照序章收尾 E4）；念完才開挑唱片的面板
    if (dropping) return dropNarration(cards, showSheet);
    showSheet();
    }
  };
  // 領獎面板（舊的挑唱片、戰利品列、寶箱）：面板量出來要多高，舞台就收到放得下（最多讓到可視高的 72%）：收這張的鈕不被底下那條蓋住
  function fitRewardSheet(s) {
    var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight;
    var needOf = function () { return Math.min(Math.round(vh * 0.72), Math.max(260, Math.ceil(naturalH(s) + 4))); }, needR;
    s.classList.remove('fit1', 'fit2', 'fit3'); needR = needOf();
    // v143（新牌桌）：店面收到最矮（鏡頭有下限，375×548 約 207）還是放不下＝先收「點封面…」那行灰字，再把封面縮一點，最後才不寫藝人；「收這張」不能被底下那條蓋住
    //   那行灰字也負責講「↑＝收進背包會變強」：有 ↑ 的前三次先縮封面、灰字留著（save.seen.upNote 記幾次）
    if (s._upNote == null) { var un = qs('.note', s), ut = ace10() ? P12U('lootUp') : ''; s._upNote = !!(ut && un && !hush('upNote') && s.classList.contains('p12w') && un.textContent.indexOf(ut) === 0 && (save.seen.upNote | 0) < 3); if (s._upNote) { save.seen.upNote = (save.seen.upNote | 0) + 1; persist(); } }
    if (ace10() && s.classList.contains('p12w') && UI.stage && typeof UI.stage.camCssH === 'function') (s._upNote ? ['fit2', 'fit1', 'fit3'] : ['fit1', 'fit2', 'fit3']).forEach(function (k) {
      var h = 0; try { h = UI.stage.camCssH('reward', { panelMin: needR, screen: 'reward' }) || 0; } catch (_) {}
      if (h && needR - 3 > vh - 32 - h) { s.classList.add(k); needR = needOf(); }
    });
    // 放不下整間店：收成對決那條（你和他都還在畫面裡），不要把店縮成一小塊。
    //   v143（新牌桌）：矮螢幕（375×548）某一張多一行小字就差 1～6 px，整間店收成 79 px 的窄條、面板中間空 134 px → 收成窄條時多的高度還給舞台；
    //   要不要收＝照「整間店」那個鏡頭最矮有多高算（390×664 是 216：面板要 418～462 的那些頁，用固定的門檻會不收、兩件配件的說明被「不收」那條切掉；v143 審查 shop-8）
    //   窄條也有下限（360×640 約 111）：面板要多高就給多高（needR 夾在 72 % 裡，兩件配件的說明會被「不收」那條蓋掉一行）；窄條收到底還是放不下（兩張聽膩那一場）＝再收那行灰字、封面縮一點（v143 審查）
    var h9 = 0; if (ace10() && UI.stage && typeof UI.stage.camCssH === 'function') try { h9 = UI.stage.camCssH('reward', { panelMin: needR, screen: 'reward' }) || 0; } catch (_) {}
    if (h9 ? needR - 3 > vh - 32 - h9 : vh - 32 - needR < 210) {
      var full9 = function () { return Math.max(260, Math.ceil(naturalH(s) + 4)); };
      s.classList.remove('fq1', 'fq2');
      if (ace10() && s.classList.contains('p12w') && UI.stage && typeof UI.stage.camCssH === 'function') {
        var sm = 0; try { sm = UI.stage.camCssH('strip', { growPanel: 9999, screen: 'reward' }) || 0; } catch (_) {}
        if (sm) (s._upNote ? ['fq2', 'fq1'] : ['fq1', 'fq2']).some(function (k) { if (full9() <= vh - 32 - sm) return true; s.classList.add(k); return false; });
        var wp9 = sm && full9() > vh - 32 - sm ? qs('p.lb-worn.dk', s) : null, wl9 = wp9 ? wornStay(save.run, save.run && save.run.pending) : [];
        var kg9 = wp9 && condGot(save.run); if (kg9 && wp9.offsetHeight > 24) { wp9.setAttribute('role', 'note'); wp9.setAttribute('aria-label', wp9.textContent); wp9.textContent = condK(save.run).ui('gotIn', { t: kg9[kg9.length - 1] }); }   // 片況（2026-12-24）：同下一行的做法
        if (wl9.length && wp9.offsetHeight > 24) { wp9.setAttribute('role', 'note'); wp9.setAttribute('aria-label', wp9.textContent); wp9.textContent = ED('wornN', { k: wl9.length }) + dkU('deckGot'); }   // 還是放不下、這一行又佔兩行（配件三件、片名長）：片名收掉，只寫幾張（v143 審查）；全句在讀屏字
      }
      cam('strip', 'reward', 600, null, ace10() ? full9() : null);
    }
    else cam('reward', 'reward', 600, needR);
    // v143：前三次一定要看得到「↑＝收進背包會變強」。矮螢幕又多一排配件，那行灰字還是收掉了＝改寫在標題那一列中間（標題太長放不下就不寫）
    if (s._upNote) {
      var hd9 = qs('.hd', s), nt9 = qs('.note', s), up9 = hd9 && qs('.upn', hd9);
      if (up9) { hd9.removeChild(up9); hd9.classList.remove('up9'); }
      if (hd9 && nt9 && !nt9.offsetHeight) {
        up9 = el('span', 'upn', esc(P12U('lootUp').replace(/。$/, ''))); hd9.insertBefore(up9, qs('.sub', hd9)); hd9.classList.add('up9');
        var wn9 = qs('.lb-worn.s', hd9), wt9 = wn9 && wn9.textContent, wf9 = function () { if (wn9) wornFit(wornStay(save.run, save.run && save.run.pending)); return !!wn9 && wn9.scrollWidth > wn9.clientWidth + 1; };
        if (wf9() || hd9.scrollWidth > hd9.clientWidth + 1) { hd9.removeChild(up9); hd9.classList.remove('up9'); if (wn9) { wn9.textContent = wt9; wf9(); } }   // 聽膩的那格被擠到剩「1 …」＝這次不寫「↑＝…」（回歸 S#8b）
      }
    }
    if (s.classList.contains('p12w')) { talkGuard(s); s._spot = null; }   // v12 P-1：打贏、點完最後一下就跳出來：鈕先淡，亮了才可以點。「同一個地方」等第一張翻開、鈕亮起來才開始看（loot.js H.spot）；蓋著時點一下＝翻開，不佔那一次
    s._armUntil = Math.max(s._armUntil || 0, now() + 620 / speed());   // 鏡頭收完、鈕停在最後的位置才收點擊（RT-13；talkGuard 給的比較晚就照它）
  }
  // 掉落旁白：對白框（旁白）念 C.script.drop，點一下或時間到才往下；面板收掉時地上的唱片一起收（finish → clearDrop）
  function dropNarration(cards, then) {
    var beats = (C.script && C.script.drop) || [];
    var c0 = cards[0];
    if (c0) stg('floorRecord', 'duelE', { attr: E.topAttr(c0), card: c0.id });
    UI.dropFloor = !!c0;
    if (!beats.length) return then();
    var scr = UI.screen;
    cam('full', 'scene', 600);                       // 看得到整間店：他往門口走、地上那張盤
    var dq = el('div', 'lb-dq narr drop', '<div class="nm"></div><div class="tx" aria-live="polite"></div><div class="nx" aria-hidden="true">▼</div><div class="menu"></div>');
    UI.panel.appendChild(dq);
    // 高螢幕（430×932）：對白框照內容長，舞台往下接木地板吃掉剩下的高，框貼底（跟一般對白框一樣；審查 #7）。鏡頭停下來時 cam() 會再量一次
    UI.dropDq = dq; floorSoon();
    var dlg = Dialogue({ panel: UI.panel, box: dq, dq: dq, strip: null }, {});
    dlg.run(beats).then(function () {
      if (UI.dropDq === dq) UI.dropDq = null;
      if (UI.screen !== scr || UI.dlg !== dlg) return;
      dlg.cancel(); UI.dlg = null; dq.remove();
      then();
    });
  }
  function clearDrop() { if (UI.dropFloor) { UI.dropFloor = false; stg('floorRecord', null); } }
  // v12 P-8：掉落頁那行灰字。這一列有綠色 ↑ 的才解釋 ↑（loot.js 畫 ↑ 的同一條：收進背包平均會變強、背包裡還沒有）
  function lootNote10() {
    var r = save.run, up = ((r && r.pending && r.pending.cards) || []).some(function (id) { try { return (r.bag || []).indexOf(id) < 0 && +E.bagGain(r, C, id) > 0.005; } catch (_) { return false; } });
    return (up ? P12U('lootUp') : '') + P12U('lootNote');
  }
  // 升級面板（SPEC 無限試煉 §0）：「升級：Lv 4」＋「聲望上限 +1（自動）」；三顆大鈕（engine.levelOffer：固定 品味→底氣→聲望 順序，店主 11-20），沒有「算了」
  //   o（第 C 波中繼點開局選秀）：{ title, offer }＝標題換成「補到第 N 位：升級 i/m」、選項用選秀那一題的
  // 升級面板的本派格（第 D 波棒二；SPEC-D §3.5、CONTRACT §3）：本派一字圖示＋名字（小標「本派」、第二招）＋一句＋右邊灰字「不加屬性」；data-lv="fac" data-id
  function facLvlHTML(r, o) {
    var D0 = facDef(r && r.ace), P = facPickOf(r && r.ace, o.id); if (!D0 || !P) return '';
    var ax = (C.aceAxis || {})[r.ace] || '';
    return '<button type="button" class="lb-btn big lb-lvl fac" data-lv="fac" data-id="' + esc(P.id) + '"><span class="fi ' + esc(ax) + '" aria-hidden="true">' + esc(D0.icon || '') + '</span>' +
      '<span class="tx"><span class="nm key">' + esc(P.name) + '<small>' + esc(FU('pickTag')) + '</small>' + (P.second ? '<small class="sc">' + esc(FU('second')) + '</small>' : '') + '</span>' +
      '<span class="ds">' + facNw(P.text) + '</span></span><span class="nv">' + esc(FU('pickNote')) + '</span></button>';
  }
  // 第一次升級那句（第 I 波 I-0 審查）：打贏第 1 位就升級之後，升級面板緊接在戰利品列後面——戰利品列第一次那句（firstLoot；375 寬改成吐司）、
  //   「唱片櫃 +2」、錢那條這些吐司還在，或老闆／熟客還在講 → 每 0.25 秒看一次，都收掉才說（最多等 8 秒）。
  //   面板先收掉（已經挑了）＝不說、不記 seen（下次升級再說）；說了才記 save.seen.lv1
  function firstLvSay(s, text, open) {
    var t0 = Date.now(), cap = 8000 / speed();
    (function tick() {
      if (!s || !s.isConnected || (open && !open()) || save.seen.lv1) return;
      var busy = sayTill() > Date.now() || qsa('.lb-toast:not(.out)', app()).length > 0;
      if ((busy && Date.now() - t0 < cap) || UI.oSayEl) { later(tick, 250); return; }   // 老闆上一句還在等點（12-10 回饋六）：不搶，等玩家點掉
      save.seen.lv1 = true; persist(); stageSay('o', ace10() ? text.replace(/。(?=.)/, '。\n') : text, ace10() ? 'owner lv1' : 'owner', sayMs(text));   // v12：第一個句號後面換行，不要剩「效。」兩個字自己一行
    })();
  }
  function noRunYet() { return !(save.runs || []).some(function (e) { return e && typeof e === 'object'; }); }   // 新帳號第一趟（這一趟還沒記進 runs）
  function levelPanel(r, o2) {
    var p = r.pending, L = (C.trial && C.trial.levelUp) || {};
    var now = { atk: r.atk | 0, def: r.def | 0, hp: r.maxHp | 0 };
    var offer = (o2 && o2.offer) || p.offer || [], ttl = (o2 && o2.title) || fill(L.title, { n: p.level });
    // 第 I 波 I-0（SPEC-I §7.2）：自動加的聲望上限照 engine levelHpAt——升到 Lv2 那次是 0（firstHp），那一行「聲望上限 +1（自動）」不出
    var lvFrom = o2 ? (r.level | 0) : (p.level | 0) - 1, autoHp = E.levelHpAt ? E.levelHpAt(trialT(r), lvFrom) : 1;
    var nFac = offer.filter(function (o) { return o && o.pick === 'fac'; }).length;
    var ten = ace10(), first = (ten && P12U('levelFirst')) || L.first;                                             // v12 P-5：三格的好處一句、第一次那句照實寫（經驗滿了才升級）
    return new Promise(function (res) {
      var html = '<div class="hd' + (o2 ? '' : ' lvup') + '"><h3>' + esc(ttl) + '</h3><span class="sub">' + esc([autoHp > 0 ? L.sub : '', TU('hp', { n: r.hp, max: r.maxHp })].filter(Boolean).join('・')) + '</span></div>' +
        '<div class="lb-opts' + (nFac ? ' n4' : '') + (nFac > 1 ? ' n5' : '') + '">' + offer.map(function (o) {   // n4：多了本派格（矮螢幕收緊一點，style.css）；n5：棒三派樹「挑著學」本派格出兩個（最多 5 顆）
          if (o && o.pick === 'fac') return facLvlHTML(r, o);         // 第 D 波棒二：本派格（第 4 格；不進屬性那段：now／L[pick+'Sub'] 對 fac 是 undefined）
          return '<button type="button" class="lb-btn big lb-lvl" data-lv="' + esc(o.pick) + '"><span class="tx"><span class="nm key">' + esc(L[o.pick] || o.pick) + '</span><span class="ds">' + esc(fill((ten && (P12T().levelSub || {})[o.pick]) || L[o.pick + 'Sub'] || '', { n: o.n | 0 })) + '</span></span>' +
            '<span class="nv">' + now[o.pick] + ' → ' + (now[o.pick] + (o.n | 0)) + '</span></button>';
        }).join('') + '</div>';
      var s = sheet(html, 'level' + (ten ? ' p12l' : ''));
      talkGuard(s);                                                                                               // 上一下「收這張」剛好在同一個位置（v12 P-1）
      roomForSheet(s);
      // 第 D 波棒二：第一次出現本派格（Lv5）老闆說一句（每份存檔一次）
      if (!o2 && offer.some(function (o) { return o && o.pick === 'fac'; }) && !seenQ('facPick') && FU('pickFirst')) { save.seen.facPick = true; persist(); stageSay('o', FU('pickFirst'), 'owner', 2600); }
      // 第 I 波 I-0（SPEC-I §7.2）：第一次升級（每份存檔一次，save.seen.lv1）老闆說一句「打贏就會升級，挑一項，這一趟都有效。」；選秀不算。
      //   審查：只給第一趟（save.runs 還沒有任何一趟；老存檔沒有 seen.lv1 也不說）；戰利品列第一次那句、吐司還在就等它們收掉才說（firstLvSay）
      else if (!o2 && !seenQ('lv1') && first && noRunYet()) firstLvSay(s, first, function () { return !done; });   // done：已經挑了（面板收的動畫還連著也不說）
      var done = false;
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-lv]'); if (!b || done) return;
        var lv = b.getAttribute('data-lv');
        if (ten && lv !== 'fac' && !o2 && !UI.auto) {      // v12 P-5：選下去那一刻——選的那列框起來、人物跳一下、頭上飄「品味 +1」、叮；看得到了才收面板
          done = true; sfx('ding'); b.classList.add('got'); s.classList.add('gotone');
          stg('hop', 'p', 420, 11); stg('float', 'p', { text: L[lv] || '' }, 'lvp');
          later(function () { res(lv); later(function () { if (s.isConnected) closeSheet(s); }, 340); }, 620); return;   // 面板留到換畫面（300 ms 後就到來客），中間不要露一塊白
        }
        done = true; sfx('select'); closeSheet(s); res(lv === 'fac' ? 'fac:' + (b.getAttribute('data-id') || '') : lv);   // 本派格回 'fac:<id>'（levelNext 送 {pick:'fac', id}）
      });
      autoAct(function () {
        var ch = E.runPolicy(save.run, C) || {};
        var b = (ch.pick === 'fac' && ch.id ? qs('[data-lv="fac"][data-id="' + cssEsc(ch.id) + '"]', s) : null) || qs('[data-lv="' + (ch.pick || '') + '"]', s) || qs('[data-lv]', s); if (b) b.click();
      }, 260);
    });
  }

  // ======================================================================= 來客（SPEC-v3 §9：店內底部一條，五顆頭像，打完的變黑，下一位金框；v4：錢、熟客出現、第一位客人已在店裡；
  //   v5 無限試煉：這一輪 5 位（頭像下寫第 n 位，第 5 位紅框傳說藏家；打完藏家整排換成下一輪的新面孔＝滾動）、離下個中繼點還有幾位、說情剩幾次、聲望那顆）
  function moneyHTML(n) { var X = econ(); if (X && typeof X.moneyHTML === 'function') try { return X.moneyHTML(n); } catch (e) { console.error(e); } return fill((C.shopUi && C.shopUi.money) || '${n}', { n: E.moneyText(n | 0) }); }
  // 包包張數（店主 11-16 包包不限張數：只寫張數，不寫上限）：「包包 9 張」（C.shopUi.bag）；包包條那顆數字粗體
  function SHU(k, o) { return fill((C.shopUi && C.shopUi[k]) || '', o); }
  function bagText(n) { return fill((C.shopUi && C.shopUi.bag) || '背包 {n} 張', { n: n }); }
  function bagBtnHTML(n) { var t = (C.shopUi && C.shopUi.bag) || '背包 {n} 張', k = t.indexOf('{n}'); return k < 0 ? esc(fill(t, { n: n })) : esc(t.slice(0, k)) + '<b>' + n + '</b>' + esc(t.slice(k + 3)); }
  // 人已經在店裡、看得到：走過去（不瞬移）；不在店裡（藏著、在門外）才直接擺上去
  function settle(id, spot, spr) {
    var at = stg('pos', id), sp = stg('spot', spot);
    if (!UI.camQuick && at && !at.hidden && !at.outside && stg('has', id) && sp) {
      if (spr) stg('sprite', id, spr === 'player' ? playerAv() : spr);
      stg('sil', id, false);
      if (Math.round(at.x) !== sp[0] || Math.round(at.y) !== sp[1]) stgP('walk', id, [spot], (C.blocking && C.blocking.speed) || 54);
      return;
    }
    place(id, spot, spr);
  }
  // 你要走去的站位旁邊站著人（來客畫面、門邊等的第一位客人 f）：他走到另一個空的等候位（atdoor／wait），兩個人不疊在一起（RT-12）
  var ROOM_DX = 38, ROOM_DY = 44;
  // （第 A 波 1 之前：第一位客人站門邊 atdoor／試聽桌前 wait 等你＝waitSpot；現在客人一律走到對戰台 duelE 等，見 guestToTable）
  function makeRoom(to) {
    crowdCall('yield', to);                                   // 活店（SPEC-H §4.3）：停在你要去的那格的客人先讓開（同一排另一格，沒有就出門）
    if (UI.screen !== 'night' || !to || !stg('has', 'f')) return;
    if (save.run && (UI.atTable === tableKey(save.run) || UI.atTable === sparKey(save.run))) return;   // 在對戰台等你的客人（第 A 波 1；切磋的熟客也是）：那是他的位置，不讓開
    var f = stg('pos', 'f'); if (!f || f.hidden || f.outside) return;
    var near = function (a) { return a && Math.abs(a[0] - to[0]) < ROOM_DX && Math.abs(a[1] - to[1]) < ROOM_DY; };
    if (!near([f.x, f.y])) return;
    var alt = ['wait', 'atdoor'].map(function (k) { return [k, stg('spot', k)]; }).filter(function (x) { return x[1] && !near(x[1]); })[0];
    if (alt) stgP('walk', 'f', [alt[0]], (C.blocking && C.blocking.speed) || 54);
  }
  // ---- 挑戰者在對戰台等（第 A 波 1）：UI.atTable＝已經走到對戰台的那一位（runTag@第幾位）——來客畫面重畫（關抽屜、換王牌、重新整理）時他就站在那裡，
  //   不再推門一次；第一次輪到他才推門、走進來（in → duelE），到了說他的開場那句
  function tableKey(r) { return runTag(r) + '@' + r.pos; }
  function bossIn(r) { return !!(r && r.bossIn16 != null && r.bossIn16 === r.pos); }   // v16：傳說藏家這一位已經進場過（開打前畫面按了「先不打」）＝站在唱盤台等，不再推門一次
  function guestWaits(r) { var id = r && r.order && r.order[r.idx], en = id && C.enemies[id]; return !!(en && (!en.boss || bossIn(r))); }
  function guestToTable(r) {
    var id = r.order[r.idx], en = C.enemies[id] || {}, spr = enemySpr(en), key = tableKey(r);
    var inside = !!(r.shop && r.shop.firstGuestInside) && r.idx === 0;
    if (inside) { r.shop.firstGuestInside = false; persist(); }
    var at = stg('pos', 'f');
    // 已經走進來了（或自動遊玩、鏡頭快轉）：站到（走回）對戰台；序章收尾推門進來的那位（還在門邊）從原地走過去
    if (UI.atTable === key || inside || UI.auto || UI.camQuick) {
      var seen = UI.atTable === key; UI.atTable = key;
      if (!seen && inside && at && !at.hidden && !at.outside && stg('has', 'f')) {
        stg('sprite', 'f', spr); stg('sil', 'f', false);
        var gin0 = guestRoute('in');
        crowdCall('clearRoute', stg('route', 'f', gin0), { who: 'f' });
        stgP('walk', 'f', gin0, TABLE_WALK).then(function () { arriveTable(key, id); });
        return;
      }
      settle('f', 'duelE', spr); stg('sil', 'f', false); stg('door', 'close');
      return;
    }
    UI.atTable = key;
    // 主線客人的路（SPEC-H §4.2）：in → frontleft → duelE（走 frontleft 才不會穿過島邊左排翻箱的人）；活店關著也照這條走。
    //   活店：先清路（只會碰到試聽桌那格）、到站＋1.2 秒前門不給路人用
    var gin = guestRoute('in');
    stg('door', 'swing'); place('f', 'door', spr); stg('sil', 'f', false);
    crowdCall('clearRoute', stg('route', 'door', gin), { who: 'f', door: true });
    stgP('walk', 'f', gin, TABLE_WALK).then(function () { arriveTable(key, id); });
  }
  // 主線客人進出的路（dip.json crowd.guest；沒有就用規格的那兩條）
  function guestRoute(k) {
    var g = stg('crowdGuest');
    if (g && Array.isArray(g[k]) && g[k].length) return g[k].slice();
    return k === 'in' ? ['in', 'frontleft', 'duelE'] : ['frontleft', 'in', 'door', 'leave'];
  }
  // 主線客人打完出門（輸了的他、或你倒下後他走）：frontleft → in → door → leave（反過來走進場那條），先清路
  function guestOut() {
    var go2 = guestRoute('out');
    crowdCall('clearRoute', stg('route', 'f', go2), { who: 'f' });
    return stgP('walk', 'f', go2);
  }
  var TABLE_WALK = 90;                                         // 客人走到對戰台的速度（shop 預設 36；推門到對戰台約 2 秒）
  function arriveTable(key, id) {
    if (UI.screen !== 'night' || UI.atTable !== key || UI.going) return;
    var f = stg('pos', 'f'), sp = stg('spot', 'duelE');                 // 半路被別的走路接手（來客畫面重畫）也會 resolve：真的站到了才說話
    if (!f || !sp || Math.abs(f.x - sp[0]) > 1 || Math.abs(f.y - sp[1]) > 1) return;
    stg('door', 'close');
    stg('faceTo', 'f', 'duelP');                               // 面向對戰台另一邊（你站上去的位置）
    tableIntro(key, id);
  }
  // 客人站到對戰台的開場那句（1.8 秒）：老闆還在講（?apex=1 跳過序章、只收到一張＝apexIntroOnNight 'said'，老闆那句 3.2 秒）＝等他講完再說，
  //   不讓兩個人同時講話（合併審查 11-16：main 的 sayMs 只把提示往後挪，客人走到對戰台約 1.4 秒就開口）
  function tableIntro(key, id) {
    if (UI.screen !== 'night' || UI.atTable !== key || UI.going) return;
    var intro = C.lines[id] && C.lines[id].intro;
    if (!intro || qs('.ec-drawer', app())) return;
    if (UI.evEl && UI.evEl.isConnected) { later(function () { tableIntro(key, id); }, 700 * speed()); return; }   // 店裡的面板開著：等關掉再說
    if (v9r(save.run, 'duel.board') && (nightFirstOn() || v12SayDue())) { later(function () { tableIntro(key, id); }, 300 * speed()); return; }   // v12 S-01：老闆那三句（或打贏回來那句）還沒講完：兩個泡泡一起出、點一下兩個一起收，就沒人看得完
    var wait = sayTill() - Date.now();                          // 活店（SPEC-H §5.2）：老闆或店裡有人正在跟你聊，等他講完
    var chatW = (+crowdCall('chatTill') || 0) - Date.now();    // 聊天（有 ▼ 的泡泡點了才換）可能提早收：每秒再看一次，不白等 20 秒
    if (wait > 0) { later(function () { tableIntro(key, id); }, ((chatW > (UI.oSayTill || 0) - Date.now() || UI.oSayEl ? Math.min(wait, 1000) : wait) + 250) * speed()); return; }   // 老闆那句在等點（回饋六）：每秒再看一次
    stageSay('f', [].concat(intro)[0], null, 1800);
    UI.fSayTill = Date.now() + 1800 / speed();                 // 挑戰者開場那句講到什麼時候（shopNotes 等他講完：審查修正 p2b，切磋收完老闆跟主線客人同時開口）
  }
  // ---- 切磋（＝店主說的遭遇戰；SPEC-H §7.3，棒 4b；引擎 run.spar，scratchpad v5/liveshop/p2/CONTRACT.md）。v6 第 3 條（店主 11-28）：想找你切磋的熟客跟大家一樣在店裡逛
  //   （頭上一個小記號；主線客人照常在對戰台等你）→ 點他聊天＝他說一句＋邀請面板（encSheet）→ 來一盤＝主線客人先出門、他走到對戰台、短局（duel.js 讀 p.view）
  //   → 贏了戰利品列（loot.js 的 enc）；改天＝他在原地講一句、照逛；沒點他＝逛完出門（邀請收尾）；打完＝他去左排翻一下再走、主線客人推門。
  //   UI.atTable＝'enc#'＋tableKey（不是主線客人的鍵：之後 guestToTable 照常演主線客人推門；arriveTable／tableIntro／makeRoom 對他不成立）。
  //   UI.enc＝{ key, who, pos, phase:'roam'（邀請中，在店裡逛）|'call'（來一盤：他走到對戰台）|'fight'|'loot'（打贏還沒收）|'leave'（說完那句就走）|'gone', dare（點他時說的那句） }
  //   畫面另擋（引擎不管）：活店關著（?crowd=0、自動化瀏覽器）、自動遊玩 UI.auto 不開邀請、不寫 run.spar。走動槽的交接在 crowd.js（handOff／takeBack／encDecline）
  var ENC_Q = (function () { var o = {}; try { new URLSearchParams(location.search).getAll('enc').join(',').split(',').forEach(function (k) { k = k.trim(); if (k) o[k] = true; }); } catch (_) {} return o; })();
  function encQ(k) { return DEBUG && !!ENC_Q[k]; }
  function SPU(k, o) { return fill((C.crowdUi && C.crowdUi[k]) || '', o); }   // 切磋的介面字（C.crowdUi）；不叫 CU：CU 是樂歷的（:555，同名函式宣告會蓋掉樂歷那個，樂歷頁、結算、標題第二行全變空字）
  function sparKey(r) { return 'enc#' + tableKey(r); }
  function sparCash() { return E.moneyText(((E.wcCfg ? E.wcCfg(C) : {}).loot || {}).skipCash | 0); }
  // 切磋讀的 content（encOffer／choose／encStart／encFinish 都吃這一份）：?debug=1&enc=force＝這一位一定有邀請（從第 1 位、每輪、這一位）；enc=bag＝包包模式（可以寫 enc=force,bag）；
  //   __lab.crowd.enc(who)＝這一位、指定誰（encW 只留他）。都沒有＝C（正式：C.encounter.on 打開才有）
  function SC(r) {
    var F = UI.encForce && r && UI.encForce.pos === r.pos && UI.encForce.tag === runTag(r) ? UI.encForce : null, X = null;
    if (encQ('force') || F) X = { on: true, p: 1, from: 1, slots: [r ? r.idx | 0 : 0] };
    if (encQ('bag')) X = Object.assign(X || {}, { reward: 'bag' });
    if (!X) return C;
    var out = Object.assign({}, C, { encounter: Object.assign({}, C.encounter, X) });
    if (F && F.who && C.regulars && C.regulars[F.who]) {
      var R2 = {}; Object.keys(C.regulars).forEach(function (k) { R2[k] = Object.assign({}, C.regulars[k], { encW: k === F.who ? 1 : 0 }); });
      out.regulars = R2;
    }
    return out;
  }
  // 活店這一位是 live（跟 crowdSync 的 night 同一個判斷）＋不是自動遊玩＝才開邀請
  function crowdLive(r) {
    if (!r || !save.prologueDone || E.nextStep(r) !== 'fight') return false;
    var first = !(save.runs && save.runs.length), from = (C.crowd && C.crowd.firstRunFrom) || 2;
    return !(first && r.pos < from);
  }
  function sparOk(r) { return !!r && !UI.auto && crowdChatOn() && crowdLive(r); }
  function encLootPending(r) { return !!r && E.encPending(r) === 'loot'; }
  // 他的切磋句（C.chat；棒 3d）：來客畫面講的那幾句＝引擎 encView 沒釘給對決的那些（E.SPAR_LINE_IDS：嗆 01／02 在這裡、03 在盤面；「唱片你挑」encLose-01、安慰 encWin-02 在這裡）
  function sparLines(who, cat) {
    var L = (C.chat || []).filter(function (l) { return l && l.who === who && l.cat === cat; }), P = E.SPAR_LINE_IDS || {}, pins = [];
    Object.keys(P).forEach(function (k) { var x = P[k]; if (Array.isArray(x) && x[0] === cat) pins.push(who + '-' + cat + '-' + x[1]); });
    var rest = L.filter(function (l) { return pins.indexOf(l.id) < 0; });
    return rest.length ? rest : L;
  }
  function sparText(l) { return l ? [].concat(l.text).filter(function (t) { return typeof t === 'string'; }).join('') : ''; }
  // 挑一句：照聊天的輪替（chatPick 硬指定分類）；見過的熟客記進 save.regulars.met[who].seen（沒見過的不建 met：第一次聊天的開場那句照留）
  function sparPick(who, cat) { return sparText(sparPickL(who, cat)); }
  // 挑一句（回 C.chat 那一筆；out＝說完會直接出門那種，審查修正 p2b）
  function sparPickL(who, cat) {
    var L = sparLines(who, cat); if (!L.length) return null;
    var K = W.DipCrowdCore, reg = regsOf(), m = reg.met[who] || null, r = save.run, res = null;
    try { res = K && K.chatPick ? K.chatPick({ who: who, pool: L, seen: m ? m.seen : {}, n: (reg.n | 0) + (r ? r.pos | 0 : 0), ctx: { cat: cat, met: true } }) : null; } catch (e) { console.error(e); }
    var l = res && res.lines && res.lines[0];
    if (l && m && res.seen && !Array.isArray(res.seen)) { m.seen = res.seen; UI.chatDirty = true; }
    return l || L[0];
  }
  // 打完回來客畫面他說的那句：你贏了＝「他輸了」那類（唱片你挑）；你輸了＝「他贏了」那類。
  //   mixed＝戰利品列裡有不是他的唱片（他的你大多收過了，用卡池補）：不講「我的唱片隨你挑」那種（C.chat own:true；審查修正 p2b）
  function sparEndLine(who, youWon, mixed) {
    var L = sparLines(who, youWon ? 'encLose' : 'encWin');
    if (youWon) { var M = L.filter(function (l) { return mixed ? !l.own : !!l.own; }); if (M.length) L = M; }
    return sparText(L[0]);
  }
  // 唱片櫃模式：他那 7 張你還沒收的有幾張（包包模式：包包裡沒有的）——邀請面板、戰利品列判「是不是全是他的唱片」
  function sparHisLeft(r, who, mode) {
    var d = (C.regulars[who] && C.regulars[who].enc && C.regulars[who].enc.deck) || [];
    return d.filter(function (id) { return card(id) && (mode === 'bag' ? r.bag.indexOf(id) < 0 : !isOwned(id)); }).length;
  }
  // 說一句就走的那句停多久（SPEC-H §5.3 最後一句：clamp(3000＋200×字數, 6000, 12000)；?fast=1 ÷4、動畫加速不吃）→ 真實毫秒（審查修正 p2b：原本 max(2600, sayMs) 只停 3–4 秒）
  function sparHoldMs(text) {
    var B = (C.crowd && C.crowd.bubble) || {}, nb = function (v, d) { return typeof v === 'number' && v > 0 ? v : d; };
    return Math.min(nb(B.max, 12000), Math.max(nb(B.min, 6000), nb(B.base, 3000) + nb(B.perChar, 200) * chatLen(text || ''))) / (FAST ? 4 : 1);
  }
  function sparChoose(ch) {
    var r = save.run, res = null;
    try { res = E.choose(r, SC(r), ch); } catch (e) { console.error(e); res = { ok: false, error: 'throw' }; }
    if (!res.ok) console.warn('spar choose', res.error, ch);
    (res.effects || []).forEach(function (f) { if (f.gainCard) { shelfAdd(f.gainCard); gotCard(r, f.gainCard); } });
    persist();
    return res;
  }
  // 來客畫面要畫這一位（SCREENS.night，guestToTable 之前）：熟客佔著對戰台（打完回來、作廢那句、來一盤走到一半重畫）＝回 true（主線客人在門外等、q1 是他）；
  //   v6 第 3 條（店主 11-28）：邀請中他跟大家一樣在店裡逛（sparWander），回 null＝主線客人照常走到對戰台
  function sparNight(r) {
    try {
      var pend = E.encPending(r), S = r.spar, key = sparKey(r);
      if (pend === 'fighting') return sparVoid(r);                       // 重新整理在打（§7.3-9）：這場作廢，不能靠重整重打到贏
      if (pend === 'loot') return sparLootNight(r);                      // 打贏還沒收：重開戰利品列
      var back = UI.encBack && UI.encBack.key === key ? UI.encBack : null; UI.encBack = null;
      if (back && S && S.state === 'lost' && S.pos === r.pos) return sparLeaveLine(r, S.who, sparEndLine(S.who, false));   // 他贏了那句（安慰）
      // 說那句說到一半重畫（關抽屜、收完唱片）：照剩下的時間講完再走；他正在走回停留點：主線客人照樣等他走到（審查修正 p2b：原本回 null＝主線客人馬上推門、在走道對穿）
      if (UI.enc && UI.enc.key === key && UI.enc.phase === 'leave') { sparLeaveShow(r, key); return true; }
      if (UI.enc && UI.enc.key === key && UI.enc.phase === 'gone') { sparAwait(r, key); return true; }
      if (pend === 'offer') {
        if (UI.enc && UI.enc.key === key && UI.enc.phase === 'call') return sparCallShow(r);   // 來一盤、他走到一半重畫：直接站在對戰台、接著開打
        if (sparOk(r)) { sparWander(r, S.who); return null; }
        sparChoose({ type: 'encDecline' }); return null;                 // 活店關了（?crowd=0 重載、自動遊玩）：邀請收尾（不收的話說情重打同一位又會出來）
      }
      if (!sparOk(r)) return null;
      if (S && S.pos === r.pos) return null;                             // 這一位開過了（改天、沒理他、打完、作廢）
      var SCr = SC(r);
      if (!E.encOffer(r, SCr)) return null;
      var res = E.choose(r, SCr, { type: 'encOpen' });
      if (!res || !res.ok || !r.spar) return null;
      regsOf().enc.offered++;
      persist();                                                         // 開邀請當下就存（§8）
      sparWander(r, r.spar.who);
      return null;
    } catch (e) { console.error(e); sparFail(r); return null; }
  }
  // 邀請中（v6 第 3 條，店主 11-28：想打的人不要直接上對戰台，像路人一樣在旁邊逛，主角跟他對話才有對戰選項）：
  //   他跟大家一樣在店裡逛（不在店裡就推門進來；crowd.js encWant），頭上一個小記號；不點他＝他逛完出門、邀請收尾（sparGone，不出字）；
  //   點他聊天＝他說一句＋邀請面板（sparChat）；按「下一位」＝邀請收尾、他照逛（sparInterrupt）
  function sparWander(r, who) {
    var key = sparKey(r);
    if (!UI.enc || UI.enc.key !== key || UI.enc.who !== who) UI.enc = { key: key, who: who, pos: r.pos, phase: 'roam', waited: 0, dare: '', talk: 0 };
    crowdCall('encWant', who);
    return null;
  }
  // 點他（crowd.js talk → host.chat → crowdChat 先問這裡）：邀請中的那位＝回這一段（第一次他說想切磋那句；之後照平常聊，回 null），同時開邀請面板（切磋選項）
  function sparChat(who) {
    var r = save.run, E0 = UI.enc;
    if (!r || !E0 || E0.phase !== 'roam' || E0.who !== who || UI.screen !== 'night' || UI.going || E.encPending(r) !== 'offer' || !sparOk(r)) return null;
    later(function () {
      if (UI.enc !== E0 || E0.phase !== 'roam' || UI.screen !== 'night' || UI.going || save.run !== r || E.encPending(r) !== 'offer' || qs('.lb-sheet.float.enc', app())) return;
      if (luDueNow(r) && !v7r(r, 'b3')) { luPanel(r, 'due'); return; }   // 第 I 波 I-2：還沒挑上場＝先挑（切磋用這一輪上場那幾張）。v7 b3 的一趟不跳面板：邀請照開，按「來一盤」才照列上那五張送（sparAccept）
      sparSheet(r);
    }, 0);
    if (E0.dare) return null;
    E0.dare = sparPick(who, 'encDare');
    return E0.dare ? { bubbles: [{ text: E0.dare }], cat: 'encDare' } : null;
  }
  // 他逛完出門了（crowd.js host.encGone；沒點他）：邀請收尾（lapse），不出字、不叫老闆、不出吐司
  function sparGone(who) {
    var r = save.run; if (!r || !UI.enc || UI.enc.key !== sparKey(r) || UI.enc.phase !== 'roam' || UI.enc.who !== who) return;
    qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat();
    if (E.encPending(r) === 'offer') sparChoose({ type: 'encDecline', lapse: true });
    UI.enc = null;
  }
  // 邀請面板開著（crowd.js host.encHeld：他站著等你決定）
  function sparHeld() { return UI.screen === 'night' && !!qs('.lb-sheet.float.enc', app()); }
  // 舊的熱點 talk:enc、點對戰台（action duel）：只有「來一盤」他正走過去時吃掉這一下；邀請中點對戰台＝照常叫下一位
  function sparTap() {
    var r = save.run;
    return !!(UI.screen === 'night' && r && UI.enc && UI.enc.key === sparKey(r) && UI.enc.phase === 'call');
  }
  // 邀請面板：頭像＋「{name}想跟你切磋一盤」、風險一行、獎勵一行（唱片櫃／包包）、「來一盤」「改天」；✕＝先關面板（他繼續等）
  function sparSheet(r) {
    var who = r.spar.who, R = C.regulars[who] || {}, mode = E.sparMode ? E.sparMode(SC(r)) : 'shelf';
    // 獎勵那行：他的唱片你還沒收的夠三張＝「挑一張{name}的唱片」；不夠（戰利品列會用卡池補）＝不說是他的（審查修正 p2b）
    var his = sparHisLeft(r, who, mode) >= (((E.wcCfg ? E.wcCfg(C) : {}).loot || {}).n || 3), rk = (mode === 'bag' ? 'encRewardBag' : 'encRewardShelf') + (his ? '' : 'Any');
    var html = '<div class="hd"><h3>' + esc(SPU('encTitle', { name: R.name })) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<div class="pv-who en-who"><div class="av">' + headHTML(R.look, 30) + '</div><div class="en-tx"><p class="en-risk">' + esc(condK(r) && W.DipLabCond.ui('spar') || SPU('encRisk')) + '</p>' +
      (FLU('encOld') ? '<p class="en-old">' + esc(FLU('encOld')) + '</p>' : '') +   // v143（新牌桌）：切磋還是舊的台子（一句提示、封面蓋著），先講
      '<p class="en-short">' + esc(SPU('encShort')) + '</p>' +   // 短局（審查修正 p2b：一開打聲望變三分之二，新玩家以為被扣了）
      '<p class="en-rew">' + esc(SPU(rk, { name: R.name, cash: sparCash() })) + '</p></div></div>' +
      '<div class="two"><button type="button" class="lb-btn pri big key" data-a="encYes">' + esc(SPU('encBtnYes')) + '</button>' +
      '<button type="button" class="lb-btn big key" data-a="encNo">' + esc(SPU('encBtnNo')) + '</button></div>';
    var s = floatSheet(html, 'enc');
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a=encYes],[data-a=encNo]'); if (!b || UI.going) return;
      s.remove(); syncFloat();
      if (b.getAttribute('data-a') === 'encYes') sparAccept(); else sparDecline(false);
    });
    return s;
  }
  // 來一盤（§7.3-7；v6 第 3 條）：你走到 duelP；主線客人（在對戰台等你的那位）先走出門、門外 q1 換回他的剪影；他從停留點走到對戰台（handOff）→
  //   到了才 encAccept → 先存檔 → 清對戰區 → encStart → go('duel', {enc, view})。走過去的這一段引擎還是 offer（重新整理＝回到逛店，不算作廢）
  function sparAccept() {
    var r = save.run; if (!r || UI.going || !UI.enc || UI.enc.phase !== 'roam' || E.encPending(r) !== 'offer') return;
    if (luDueNow(r) && !lu7Send(r)) { qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat(); luPanel(r, 'due'); return; }   // 第 I 波 I-2（合併後修正）：先挑上場（engine encAccept 也擋）。v7 b3 的一趟＝照列上那五張直接送（lu7Send），不跳面板
    var E0 = UI.enc, key = sparKey(r), who = E0.who, R = C.regulars[who];
    if (!R) return sparFail(r);
    UI.going = true; UI.sellNudge = null;
    sfx('select');
    qsa('.lb-sheet.float', app()).forEach(function (s) { s.remove(); }); syncFloat();
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}
    crowdCall('chatClose'); crowdCall('clearDuel');                    // 活店（SPEC-H §3.1）：擋你走去對戰台的先走開
    E0.phase = 'call'; E0.talk = Date.now() + 9000 / speed();          // 走過去：「正在播放」字卡先等（npHold；走不到最多等這麼久）
    var p = stg('pos', 'p'), sp = stg('spot', 'duelP');
    var pGo = (!p || p.hidden || p.outside || !sp || (Math.round(p.x) === sp[0] && Math.round(p.y) === sp[1])) ? Promise.resolve() : (stg('pose', 'p', null), stgP('walk', 'p', ['duelP'], 110));
    var f = stg('pos', 'f'), mainIn = UI.atTable === tableKey(r) && f && !f.hidden && !f.outside && stg('has', 'f');
    UI.atTable = key;
    var out = Promise.resolve();
    if (mainIn) {                                                        // 主線客人讓出對戰台：走出門（反過來走進場那條），門外等
      var go2 = guestRoute('out');
      crowdCall('clearRoute', stg('route', 'f', go2), { who: 'f' });
      out = stgP('walk', 'f', go2, TABLE_WALK);
    }
    out.then(function () {
      if (UI.screen !== 'night' || save.run !== r || UI.enc !== E0 || E0.phase !== 'call') return;
      hideActor('f'); sparQueue(r, false);
      var h = crowdCall('handOff', who), legs = h && h.legs;
      crowdCall('encWant', null);
      if (legs) {                                                        // 他在店裡：從停留點走過去（右排走上面，不從中島下面）
        stg('sprite', 'f', R.look); stg('sil', 'f', false);
        crowdCall('clearRoute', stg('route', 'f', legs), { who: 'f' });
      } else {                                                           // 不在店裡（剛好走出門了）：推門、響鈴
        legs = guestRoute('in');
        stg('door', 'swing'); place('f', 'door', R.look); stg('sil', 'f', false);
        crowdCall('clearRoute', stg('route', 'door', legs), { who: 'f', door: true });
      }
      return Promise.all([stgP('walk', 'f', legs, TABLE_WALK), pGo]);
    }).then(function () {
      if (UI.screen !== 'night' || save.run !== r || UI.enc !== E0 || E0.phase !== 'call') return;
      var f2 = stg('pos', 'f'), sp2 = stg('spot', 'duelE');               // 半路被別的走路接手也會 resolve：沒站到就直接放上去
      if (!f2 || !sp2 || Math.abs(f2.x - sp2[0]) > 1 || Math.abs(f2.y - sp2[1]) > 1) place('f', 'duelE', R.look);
      stg('door', 'close'); stg('faceTo', 'f', 'duelP');
      sparStart(r, key);
    });
  }
  // 來一盤、他走到一半畫面重畫（cleanup 清掉了那幾個 Promise 的下文）：他直接站在對戰台、你站 duelP，接著開打
  function sparCallShow(r) {
    var E0 = UI.enc, who = E0.who, R = C.regulars[who] || {}, key = sparKey(r);
    UI.atTable = key; UI.going = true;
    crowdCall('encWant', null); crowdCall('encMark', who);
    place('f', 'duelE', R.look); stg('sil', 'f', false); stg('door', 'close'); stg('faceTo', 'f', 'duelP');
    UI.keepP = false; place('p', 'duelP', 'player');
    later(function () { if (UI.enc === E0 && E0.phase === 'call') sparStart(r, key); }, 300);
    return true;
  }
  // 他站上對戰台了：encAccept（先存檔：重新整理在打＝作廢 §7.3-9）→ encStart → 清對戰區 → go('duel')
  function sparStart(r, key) {
    if (UI.screen !== 'night' || save.run !== r || !UI.enc || UI.enc.key !== key) return;
    var res = sparChoose({ type: 'encAccept' });                         // sparChoose 存檔
    if (!res.ok) { UI.going = false; return sparFail(r); }
    regsOf().enc.fought++; persist();
    UI.enc.phase = 'fight';
    var s = null; try { s = E.encStart(r, SC(r), { apex: !!UI.apex }); } catch (e) { console.error(e); }
    if (!s || !s.duel) { E.encVoid(r); persist(); UI.going = false; return sparFail(r); }
    UI.enc.duel = s.duel;
    preloadDuel(s.duel);
    crowdCall('clearDuel');
    later(function () {
      if (UI.screen !== 'night' || save.run !== r) return;
      ghostPanel({});
      go('duel', { res: s, enemyId: s.enemyId, enc: true, view: s.view, enter: true });
    }, 200);
  }
  // 改天（邀請面板）：encDecline → 他在原地講改天那句（聊天泡泡，停多久照聊天最後一句 §5.3）→ 講完照逛（out 那種＝講完出門）；記號收掉
  function sparDecline() {
    var r = save.run; if (!r || !UI.enc || UI.enc.phase !== 'roam' || E.encPending(r) !== 'offer') return;
    qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat();
    var who = UI.enc.who, res = sparChoose({ type: 'encDecline' });
    if (!res.ok) return sparFail(r);
    crowdCall('encWant', null);
    UI.enc = null;
    var l = sparPickL(who, 'encNo'), tx = sparText(l);
    if (tx) crowdCall('encSayAt', who, tx, { ms: sparHoldMs(tx) * (FAST ? 4 : 1), out: !!(l && l.out) });
  }
  // 說一句就走（改天、沒理他、他贏了、作廢）：在對戰台把那句講完（SPEC-H §5.3 最後一句的時間：6–12 秒，sparHoldMs）再交回走動槽 → 他走到停留點 → 主線客人推門。
  //   out＝那句講的是要走了（「老人家先告退」那種，C.chat out:true）：說完直接出門，不去翻箱（審查修正 p2b）。text 空＝不說、馬上走（收完唱片）
  function sparLeaveLine(r, who, text, out) {
    var R = C.regulars[who]; if (!R) return null;
    var key = sparKey(r);
    if (!UI.enc || UI.enc.key !== key) UI.enc = { key: key, who: who, pos: r.pos, phase: 'leave', waited: 0, dare: '' };
    UI.enc.phase = 'leave';
    UI.enc.leaveText = text || '';
    UI.enc.leaveEnd = Date.now() + (text ? sparHoldMs(text) : 0);
    UI.enc.leaveOut = !!out;
    sparLeaveShow(r, key);
    return true;
  }
  // 他站在對戰台講那句（重畫時再叫一次：照剩下的時間再講，到時間才走）
  function sparLeaveShow(r, key) {
    var E0 = UI.enc, who = E0.who, R = C.regulars[who] || {};
    UI.atTable = key;
    stg('removeHot', 'cw-enc');
    crowdCall('encMark', who);
    var at = stg('pos', 'f');
    if (!at || at.hidden || at.outside || !stg('has', 'f')) place('f', 'duelE', R.look);
    else { stg('sprite', 'f', R.look); stg('sil', 'f', false); }
    stg('door', 'close');
    stg('faceTo', 'f', 'duelP');
    var left = Math.max(0, (E0.leaveEnd || 0) - Date.now()), text = E0.leaveText;
    // 下一拍才講：從 SCREENS.night 叫進來時，go() 跑完畫面會先收掉所有聊天泡泡（crowdSync）。剩不到 0.4 秒就不再冒一次
    if (text && left > 400) later(function () {
      if (UI.screen === 'night' && UI.enc === E0 && E0.phase === 'leave' && !crowdCall('encSay', who, text, { ms: left * (FAST ? 4 : 1) })) stageSay('f', text, null, left * speed());
    }, 0);
    later(function () { if (UI.enc === E0) sparGo(r, key); }, (left + 60) * speed());   // later() 會 ÷speed：換回真實毫秒
  }
  // 他離開對戰台（改天、說完那句、收完獎勵）：走動槽在 f 的位置接手、f 藏 → 他走到停留點（或走出門）→ 主線客人照常推門
  function sparGo(r, key) {
    if (UI.screen !== 'night' || save.run !== r || !UI.enc || UI.enc.key !== key) return;
    if (UI.enc.phase === 'gone') return sparAwait(r, key);
    UI.enc.phase = 'gone';
    stg('removeHot', 'cw-enc');
    var id = crowdCall('takeBack', null, UI.enc.who, UI.enc.leaveOut ? { out: true } : undefined);
    if (!id) { hideActor('f'); crowdCall('encClear'); }
    UI.atTable = null;
    UI.enc.slot = id || null; UI.enc.goneAt = Date.now();
    sparAwait(r, key);
  }
  //   他走到停留點（或走出門）之前主線客人先不推門：左排上面兩格、走出門都要經過主線客人進來的那條走道，同時走＝在一人寬的走道對穿（最多等 6 秒）。
  //   重畫來客畫面（關抽屜）會清掉計時：sparNight 看到 phase gone 再叫一次接著等
  function sparAwait(r, key) {
    var E0 = UI.enc, id = E0.slot;
    var go2 = function () { if (UI.screen !== 'night' || save.run !== r || UI.going || UI.atTable) return; if (UI.enc === E0) UI.enc = null; sparQueue(r, true); guestToTable(r); };
    var done = function () {
      if (!id || Date.now() - (E0.goneAt || 0) > 6000 / speed()) return true;
      var S0 = crowdCall('state'), sl = S0 && (S0.slots || []).filter(function (x) { return x.slot === id; })[0];
      return !sl || !sl.on || !sl.walking;
    };
    if (done()) { later(go2, 0); return; }                               // 下一拍：從 SCREENS.night 叫進來時，門外排隊的剪影等它畫完再換
    var iv = setInterval(function () { if (UI.enc !== E0 || done()) { clearInterval(iv); if (UI.enc === E0) go2(); } }, 100);
    UI.offs.push(function () { clearInterval(iv); });
  }
  // 門外排隊的剪影：熟客佔著對戰台＝這一位主線客人＋下一位；他走了＝下一位＋再下一位
  function sparQueue(r, gone) {
    var q = gone ? [r.order[r.idx + 1], r.order[r.idx + 2]] : [r.order[r.idx], r.order[r.idx + 1]];
    if (q[0]) { place('q1', 'q1', enemySpr(C.enemies[q[0]])); stg('sil', 'q1', true); } else hideActor('q1');
    if (q[1]) { place('q2', 'q2', enemySpr(C.enemies[q[1]])); stg('sil', 'q2', true); } else hideActor('q2');
  }
  // 邀請中（或說完那句還沒走）直接按「下一位」、點客人頭像開打（§7.3-6；順序寫死）：同步記帳（encDecline）、他說一句改天（不等點）、走動槽接手、f 藏、他往 frontleft 走；
  //   回 Promise：他離開對戰台 ≥38 格才 resolve（nextGuest 這時才把主線客人 place 到對戰台：f 是藏著的，不會在他身上原地換臉；LC12）
  function sparInterrupt(r) {
    if (UI.enc && UI.enc.key === sparKey(r) && UI.enc.phase === 'roam') {   // v6 第 3 條：邀請中（他在店裡逛）按下一位＝邀請收尾（沒理他），他照逛、主線客人照常開打
      qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat();
      if (E.encPending(r) === 'offer') sparChoose({ type: 'encDecline', lapse: true });
      crowdCall('encWant', null); UI.enc = null;
      return null;
    }
    if (UI.enc && UI.enc.key === sparKey(r) && UI.enc.phase === 'gone') return sparClearP(UI.enc);   // 他正走回停留點：離開對戰台 ≥38 格才讓主線客人站上去
    if (!UI.enc || UI.enc.key !== sparKey(r) || UI.enc.phase !== 'leave') return null;
    var who = UI.enc.who, text = '', out = !!UI.enc.leaveOut;
    qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat();
    if (E.encPending(r) === 'offer') { var res = sparChoose({ type: 'encDecline' }); if (res.ok) { var l = sparPickL(who, 'encNo'); text = sparText(l); out = !!(l && l.out); } }
    UI.enc.phase = 'gone';
    stg('removeHot', 'cw-enc');
    // 他邊走邊說那句：聊天泡泡（換畫面就收，不帶進對決畫面——審查修正 p2b）
    var p = crowdCall('encActive') ? crowdCall('encDecline', 'next', { text: text, ms: text ? sparHoldMs(text) * (FAST ? 4 : 1) : 0, out: out }) : null;
    if (!p || typeof p.then !== 'function') { hideActor('f'); crowdCall('encClear'); p = Promise.resolve(); }
    UI.atTable = null;
    UI.enc = null;
    return p;
  }
  // 他（走動槽）離開對戰台 ≥38 格、或不在了、或 2 秒（÷speed）→ resolve
  function sparClearP(E0) {
    var id = E0.slot, sp = stg('spot', 'duelE'), t0 = Date.now();
    UI.enc = null;
    if (!id || !sp) return Promise.resolve();
    return new Promise(function (res) {
      var iv = setInterval(function () {
        var q = stg('pos', id);
        if (!q || q.hidden || Math.hypot(q.x - sp[0], q.y - sp[1]) >= 38 || Date.now() - t0 > 2000 / speed()) { clearInterval(iv); res(); }
      }, 30);
    });
  }
  // 重新整理在打（§7.3-9）：這場作廢（encVoid → 存檔），他在對戰台說作廢那句再走；活店關著＝只出一顆吐司
  function sparVoid(r) {
    var who = r.spar.who;
    E.encVoid(r); persist();
    if (!crowdChatOn() || !C.regulars[who]) { toastAfter(SPU('encVoidNote')); return null; }
    var l = sparPickL(who, 'encVoid');
    return sparLeaveLine(r, who, sparText(l), !!(l && l.out));
  }
  // 打贏還沒收（來客畫面、導演 still）：你留在 duelP、他在對戰台說「他輸了」那句（唱片你挑）→ 戰利品列（loot.js enc；鏡頭照領獎 fitRewardSheet）。重畫／重新整理＝重開
  function sparLootNight(r) {
    var S = r.spar, who = S.who, R = C.regulars[who]; if (!R) return null;
    var key = sparKey(r), back = UI.encBack && UI.encBack.key === key ? UI.encBack : null; UI.encBack = null;
    if (!UI.enc || UI.enc.key !== key) UI.enc = { key: key, who: who, pos: r.pos, phase: 'loot', waited: 0, dare: '' };
    UI.enc.phase = 'loot';
    UI.atTable = key;
    crowdCall('encMark', who);
    var at = stg('pos', 'f');
    if (!at || at.hidden || at.outside || !stg('has', 'f')) place('f', 'duelE', R.look); else { stg('sprite', 'f', R.look); stg('sil', 'f', false); }
    stg('faceTo', 'f', 'duelP');
    var line0 = UI.enc.loseSaid ? '' : sparEndLine(who, true, (S.loot && S.loot.src || []).indexOf('fill') >= 0);
    UI.enc.loseSaid = true;
    // 泡泡放他頭頂，不放身體旁（sideIfCover 9＝頭頂蓋到箱子也不移；審查修正 p2b：放旁邊會整個蓋住站在 duelP 的你，挑唱片那 6–12 秒你只剩腳）
    if (line0) later(function () { if (UI.screen === 'night' && UI.enc && UI.enc.key === key && !crowdCall('encSay', who, line0, { sideIfCover: 9 })) stageSay('f', line0, null, Math.max(2600, sayMs(line0))); }, back ? 300 : 500);
    later(function () { sparLootOpen(r, key, !!back); }, 300);
    return true;
  }
  function sparLootOpen(r, key, fresh) {
    if (UI.screen !== 'night' || save.run !== r || !UI.enc || UI.enc.key !== key || !encLootPending(r)) return;
    var S = r.spar, R = C.regulars[S.who] || {}, mode = S.mode === 'bag' ? 'bag' : 'shelf', LT = W.DipLabLoot && UI.lootOk ? W.DipLabLoot : null;
    var p = { cards: (S.loot.cards || []).filter(function (id) { return !!card(id); }), src: [], skipCash: ((E.wcCfg ? E.wcCfg(C) : {}).loot || {}).skipCash | 0, enc: true };
    p.src = p.cards.map(function (id) { return S.loot.src[S.loot.cards.indexOf(id)] || 'fill'; });
    if (!LT || !p.cards.length) { console.error('spar loot: no loot.js'); sparLootDone(sparChoose({ type: 'encSkip' })); return; }
    // 盤面上他的牌補過星（第 15 位起補到下限）：戰利品列下面寫一行「收下的是原本的星數」（審查修正 p2b：收進來看起來比剛剛打你的那張弱很多）
    var dk = null; try { dk = E.encDef(r, SC(r), S.who).deck; } catch (e) { console.error(e); }
    var boosted = !!dk && p.cards.some(function (id) { var c = card(id), d = dk.filter(function (x) { return x.id === id; })[0]; return !!c && !!d && (d.c !== c.c || d.o !== c.o || d.h !== c.h); });
    try {
      LT.lootFlow({ p: p, out: fresh ? { earn: 0, packetCash: 0, money: r.money | 0, xp: null } : null, finish: sparLootDone,
        enc: { mode: mode, title: SPU((mode === 'bag' ? 'encLootBag' : 'encLootShelf') + (p.src.indexOf('fill') >= 0 ? 'Any' : ''), { name: R.name }), skip: SPU('encSkip', { cash: sparCash() }),   // 有不是他的唱片（卡池補的）＝標題不說「他的唱片」
          note: boosted ? SPU('encLootNote', { name: R.name }) : '',
          take: function (id) { return Promise.resolve(sparTake(id)); }, skipFn: function () { return sparChoose({ type: 'encSkip' }); }, owned: function (id) { return isOwned(id); } } });
    } catch (e) { console.error(e); sparLootDone(sparChoose({ type: 'encSkip' })); }
  }
  // 收這張：唱片櫃模式＝引擎只記 run.spar.taken，這裡 shelfOwn(id,'enc')（已擁有＝只認識）＋吐司；包包模式＝引擎走主線拿牌記帳（sparChoose 補唱片櫃認識、這一趟收了）
  function sparTake(id) {
    var r = save.run, mode = r && r.spar && r.spar.mode;
    var res = sparChoose({ type: 'encTake', id: id });
    if (!res.ok) return null;
    if (mode !== 'bag') { shelfOwn(id, 'enc'); persist(); toast(SPU('encShelfToast'), 'keep'); }
    return res;
  }
  // 收完／拿錢：他去左排翻一下再走、主線客人推門（重畫來客畫面：sparNight 看到 phase leave＝馬上走）
  function sparLootDone(res) {
    var r = save.run; if (!r) return;
    if (res && res.effects) { var tx = effectsText(res.effects); if (tx) toast(tx, 'keep'); }
    if (encLootPending(r)) { if (UI.screen === 'night' && W.DipLabLoot) W.DipLabLoot.redraw(); return; }   // 沒收成（不該發生）：同一列放回來
    if (UI.enc && UI.enc.key === sparKey(r)) { UI.enc.phase = 'leave'; UI.enc.leaveText = ''; UI.enc.leaveEnd = 0; UI.enc.leaveOut = false; }   // 重畫來客畫面：sparNight 看到 leave＝他走、主線客人等他走到停留點才推門
    later(function () { go('night'); }, 300);
  }
  // 打完（onDuelEnd 第一行分流）：encFinish（只寫 run.spar）→ 存檔 → 回來客畫面。不叫 finishFight；頂欄、endStamp、loseOutcome、r.lastFight 都不碰
  function encEnd(result) {
    var r = save.run, duel = result && result.duel;
    if (!r || !duel || !duel.over || UI.ending === duel) return;
    UI.ending = duel;
    var fin = null; try { fin = E.encFinish(r, SC(r), duel); } catch (e) { console.error(e); }
    if (!fin || fin.error) { console.error('encFinish', fin && fin.error); if (E.encPending(r) === 'fighting') E.encVoid(r); persist(); UI.enc = null; return go('night'); }
    var reg = regsOf(); if (fin.win) reg.enc.won++; else reg.enc.lost++;
    persist();
    stg('untag');
    UI.encBack = { key: sparKey(r), win: !!fin.win };
    if (UI.enc) UI.enc.phase = fin.win ? 'loot' : 'back';
    go('night');
  }
  // 出錯保底（§7.3-10）：f 藏、他直接藏（走動槽不接手）、UI.atTable 清掉、主線客人站到對戰台；run 的主線欄位本來就沒被動過
  function sparFail(r) {
    try { stg('removeHot', 'cw-enc'); qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat(); } catch (_) {}
    try { if (r && E.encPending(r) === 'offer') sparChoose({ type: 'encDecline' }); } catch (e) { console.error(e); }   // 邀請收尾（不收的話主線開打後說情重打同一位，他又會站出來；審查修正 p2b）
    hideActor('f'); crowdCall('encClear'); crowdCall('encWant', null);
    UI.atTable = null; UI.enc = null;
    if (!r || UI.screen !== 'night' || E.nextStep(r) !== 'fight' || !guestWaits(r)) return;
    var en = C.enemies[r.order[r.idx]] || {};
    UI.atTable = tableKey(r); settle('f', 'duelE', enemySpr(en)); stg('sil', 'f', false);
    sparQueue(r, true);
  }
  // 來客條頭像角落的小記號（第 C 波）：算命看過的這一輪藏家（run.fortune）、接了踢館帖的那一輪（run.dare）
  //   第 I 波 I-3a 市集翻籤（roundGuests 的 fortunes／omen；SPEC-I §6.3「籤記在來客條那位頭像上」）：右上角換成「籤」圖示（shop-props MK_ICON，攤位格同一張）；
  //   凶籤那位左上角紅標「凶」（有踢館帖記號就排在它下面）。C 波（只有 fortune 物件）一行不變
  function stallMarks(g) {
    var I = W.DipLabStalls && W.DipLabStalls._icons; if (!I || g.done) return '';
    var fs = Array.isArray(g.fortunes) ? g.fortunes : null, MK = (W.DipPropsO && W.DipPropsO.MK_ICON) || {};
    var info = fs ? fs.some(function (f) { return f && f.slip !== 'omen'; }) : !!g.fortune;
    // 第 I 波 I-3b：轉蛋「他也來轉了一顆」也是 omen（src 'gacha'）＝紅標寫「轉」；凶籤照「凶」
    var om = fs && g.omen ? fs.filter(function (f) { return f && f.slip === 'omen'; }) : [], omTx = om.some(function (f) { return f.src !== 'gacha'; }) ? WU('mkOmenTag') : om.length ? WU('mkBumpTag') : '';
    return (info ? '<span class="st-mk ft' + (fs ? ' sl' : '') + '">' + pix((fs && MK.fortune) || I.fortune, 12) + '</span>' : '') + (g.dare ? '<span class="st-mk dr">' + pix(I.dare, 12) + '</span>' : '') +
      (omTx ? '<span class="st-mk om" aria-hidden="true">' + esc(omTx) + '</span>' : '');
  }
  // 第 I 波 I-3b 飲料（SPEC-I §6.3「來客條頭像下畫小杯子＋剩幾位」）：熱美式／高粱罩到的那幾位頭像右下一個小杯子；最前面那位（下一個要打的）杯子旁寫還剩幾位
  function drinkMark(g, r, first) {
    if (!g.drink || g.done) return '';
    var MK = (W.DipPropsO && W.DipPropsO.MK_ICON) || {}, rows = MK[g.drink];
    return '<span class="st-cupm k-' + esc(g.drink) + '" aria-hidden="true">' + (rows ? pix(rows, 10) : '') + (first && r.drink ? '<b>' + (r.drink.left | 0) + '</b>' : '') + '</span>';
  }
  function drinkAria(g, r) { var DN = ((C.waveC || {}).ui || {}).drinkNames || {}; return g.drink && !g.done ? ' ' + (DN[g.drink] || '') + (r.drink ? WU('mkDrinkLeft', { n: r.drink.left | 0 }) : '') : ''; }
  // 攤位還沒逛完時點了別的（箱子、收音機、櫃檯、對戰台、「就他了」）：C 波「先逛完今天的攤位。」；第 I 波 I-3a 市集「先逛完今晚的市集。」
  function stallBusyText() { return save.run && E.isMarket && E.isMarket(save.run) && WU('mkBusy') ? WU('mkBusy') : WU('busy'); }
  // 第 I 波 I-3a 市集：島台小道具（stage.js isle；舞台每格讀一次）。不是市集（或不在來客畫面）＝null
  //   cells＝攤位格 ↔ 島台那一箱（stalls isle()）＋圖示（籤、飲料用 MK_ICON，其他照攤位格那張）；open＝開著的那攤（算命翻滿停住等點那一下也算）；
  //   slips＝算命攤進去過以後，三張籤立在那一箱（翻開的照這一輪的 run.fortune，翻開那一下舞台演翻面）
  // ======================================================================= v9 盆栽養成（dev/v9/SPEC.md §4；設計 dev/v9/design/P1.md；筆記 dev/v9/build/NOTES-PLANT.md）
  //   櫃檯下方右牆邊那一小盆：澆一次水夠三位；土濕的時候每送走一位長一格；每顆花苞的顏色＝那一位你出最多的屬性。
  //   全在畫面與存檔那一層：save.plant（plant-core.js 的純函式管帳）；這一趟的錢、聲望、包包、對決一個數字都不碰。
  //   開關 C.v9.plant.on（網址 ?v9=0 關）：關著＝plantNow() 回 null（店裡照原本的畫法、點不到）、打完不記帳、不碰 save.plant（沒有就不會多這個鍵）。
  //   畫面：stage.plant(plantNow)，舞台每格讀一次（階段、乾濕、花苞顏色、現在點不點得到、頭上的水滴與演出）；只有來客畫面（下一步＝開打）點得到（P10）。
  //   UI.plantFx＝現在在演的：{ k:'water'|'shake'|'grow'|'split', t0 }；UI.plantPop＝特寫小卡（P2；不擋點擊、自己收）
  //   第二段：分株（P11 簡化版；plantSplitAsk／plantSplitDo：五朵全開之後點它，問一次，開花的那一盆搬去窗邊、小盆換小芽）、老闆提醒澆水（P6；plantHintArm）
  function PLC() { return W.DipLabPlant || null; }
  //   修正 8：C.v9.on === false（底座的總開關：整節沒有任何程式讀）也關；網址 ?v9=0＝全關（跟底座 V9Q 同一個寫法）。底座合回時主線再統一成一支
  function plantCfg() { var V = C.v9, K = V && V.plant; return K && V.on !== false && K.on === true && QS.v9 !== '0' && PLC() ? K : null; }
  function plantOn() { return !!plantCfg(); }
  function PU(k, o) { var K = C.v9 && C.v9.plant, u = (K && K.ui) || {}, v = u[k]; return typeof v === 'string' ? fill(v, o) : ''; }
  // 存檔那一塊（開關開著才會有；第一次要寫的時候才建：澆水、打完一位記帳）
  //   plantPeek＝只是看（畫面每格讀、判斷開了沒）：存檔裡還沒有就拿一份預設值來看，不寫進存檔（序章、還沒打過的人存檔不會多這個鍵）
  function plantPeek() { var K = plantCfg(); if (!K) return null; var p = save.plant; return p && typeof p === 'object' && !Array.isArray(p) ? p : PLC().def(K); }
  function plantSave() {
    var K = plantCfg(); if (!K) return null;
    if (!save.plant || typeof save.plant !== 'object' || Array.isArray(save.plant)) save.plant = PLC().def(K);
    return save.plant;
  }
  // 可以澆了沒（P1 §5.3）：玩過的人一開就可以；全新的人等這一趟送走第 1 位（不跟第 1 位那一堆第一次講的話搶）。澆過一次之後一直算開了
  function plantOpen(p, K) {
    var r = save.run;
    return (p.wn | 0) > 0 || (save.runs || []).some(function (e) { return !!e && typeof e === 'object'; }) || !!(r && !inPrologue(r) && (r.pos | 0) >= (PLC().cfgOf(K).unlockPos | 0));
  }
  // 現在點得到嗎（P10）：只有來客畫面、下一步就是開打的時候（市集、選秀、說情、序章、對決、領獎、標題都不行）
  function plantTappable() { var r = save.run; return UI.screen === 'night' && !!r && !inPrologue(r) && E.nextStep(r) === 'fight'; }
  // 舞台每格讀一次：那一小盆現在的樣子（shop-props.js 盆栽那一段吃這個；null＝原本的畫法、不能點）
  function plantNow() {
    var K = plantCfg(); if (!K) return null;
    var p = plantPeek(), PC = PLC(); if (!plantOpen(p, K)) return null;
    var t = Date.now(), fx = UI.plantFx, still = rm(), tap = plantTappable();
    var L = PC.look(p, p.pend);                                     // 還沒演的長大：先畫長之前的樣子（回到來客畫面才換，P9）
    var v = { st: L.st, g: L.g, wet: L.wet, buds: L.buds, w: p.pend ? Math.min(5, (p.w | 0) + 1) : (p.w | 0), bob: 0, tap: tap, label: PU('name'),
      emote: null, float: 0, amp: 0, pips: null, can: null, spark: false, win: L.win || '', winN: null };   // win＝窗邊那一大盆開的五朵（分株搬過去的；沒有＝''）、winN＝現在畫幾朵（null＝全部）
    if (fx) {
      var dt = t - fx.t0;
      if (fx.k === 'water') {
        // 澆水 1.1 秒：壺在左上、三滴水依序落下（每落一滴葉子點一下）→ 0.8 秒土變深、冒亮點 → 頭上三顆水珠留 2.5 秒。減少動態：壺出現半秒、不落水滴
        if (still) { if (dt < 500) v.can = -1; else if (dt < 3000) { v.emote = 'pips'; v.pips = p.w | 0; } else UI.plantFx = null; }
        else if (dt < 1100) {
          v.can = Math.min(1, dt / 900);
          v.bob = (dt >= 260 && dt < 360) || (dt >= 480 && dt < 580) || (dt >= 700 && dt < 800) ? 1 : 0;
          v.wet = dt >= 800; v.spark = dt >= 800;
        } else if (dt < 3600) { v.emote = 'pips'; v.pips = p.w | 0; v.spark = dt < 1400; }
        else UI.plantFx = null;
      } else if (fx.k === 'shake') {
        // 抖一下 0.4 秒：上下 1 格兩次
        if (dt < 400) v.bob = Math.floor(dt / 100) % 2 ? 0 : 1; else UI.plantFx = null;
      } else if (fx.k === 'grow') {
        // 長大：換樣子之前 p.pend 還在（上面畫的是舊樣子）；換了之後（fx.at）冒亮點，沒升階的葉子再抖一下
        if (fx.at) { var d2 = t - fx.at; if (d2 < 700) { v.spark = !still; if (!fx.up && !still && d2 < 400) v.bob = Math.floor(d2 / 100) % 2 ? 0 : 1; } else UI.plantFx = null; }
      } else if (fx.k === 'split') {
        // 分株（存檔在確認那一下就改好了，這裡只是演）：前 0.5 秒還畫開花的那一盆（特寫也是）、窗邊照舊 → 換成小芽（特寫白閃一格、冒亮點），窗邊那盆的花一朵一朵點出來（每朵隔 0.12 秒）。減少動態：直接換
        var sw = still ? 0 : 500;
        if (dt < sw) { v.st = fx.old.st; v.g = fx.old.g; v.buds = fx.old.buds; v.wet = false; v.w = 0; v.win = fx.win0 || ''; }
        else if (still) UI.plantFx = null;
        else {
          if (!fx.at) fx.at = fx.t0 + sw;
          var d3 = dt - sw;
          if (d3 < 600) v.winN = Math.min(5, Math.floor(d3 / 120) + 1);
          if (d3 < 900) v.spark = true; else UI.plantFx = null;
        }
      } else UI.plantFx = null;
    }
    if (tap && !UI.plantFx && !p.pend && PC.canWater(p)) {            // 土乾了：頭上浮一顆水滴（還沒澆過第一次之前浮得比較大，P5）
      v.emote = 'drop'; v.amp = (p.wn | 0) > 0 ? 1 : 2;
      v.float = still ? 0 : (v.amp === 2 ? [0, 1, 2, 1] : [0, 0, 1, 1])[Math.floor(t / 260) % 4];
    }
    else if (tap && !UI.plantFx && !p.pend && PC.canSplit(p) && !still) v.spark = t % 2600 < 420;   // 五朵全開（不用澆了）：偶爾閃一下亮點（P1 §1.5）
    return v;
  }
  // 打完一位記帳（P8；onDuelEnd：finishFight 成功之後、存檔之前）。at＝'<這一趟>#<第幾位>'、open＝那時候可以澆了沒（都是打之前抓的：同一位說情再打不會算第二次）
  function plantFight(mark, duel) {
    var K = plantCfg(), p = K && plantSave(); if (!p || !mark) return null;
    try { return PLC().tick(p, K, { at: mark.at, log: duel && duel.log, open: mark.open }); } catch (e) { console.error(e); return null; }
  }
  function plantMark(r) { var K = plantCfg(), p = K && plantPeek(); return p ? { at: runTag(r) + '#' + (r.pos | 0), open: plantOpen(p, K) } : null; }
  // 點它（onStageAction 'plant'）：土乾＝直接澆（不問）；土濕＝葉子抖一下、一聲小的、跳特寫（P7）
  function plantTap() {
    var K = plantCfg(), p = K && plantPeek(); if (!p || !plantOpen(p, K) || !plantTappable()) return;
    if (p.pend) { plantGrow(); return; }                             // 長大還沒演（剛回來客畫面那 0.6 秒內就點了）：現在演
    // 修正 M1：澆水、長大、搬去窗邊演到一半再點一下＝只把小卡再開著（留到演完再算 2.5 秒），不換成「抖一下」（不然壺、水珠、亮點整段被蓋掉）
    var fx = UI.plantFx, dt = fx ? Date.now() - fx.t0 : 0;
    if (fx && (fx.k === 'water' || fx.k === 'grow' || fx.k === 'split')) { plantPopOpen(fx.k === 'water' ? Math.max(0, 1100 - dt) : fx.k === 'split' ? Math.max(0, 1400 - dt) : fx.at ? 0 : 600, true); return; }
    if (PLC().canWater(p)) { plantWater(plantSave(), K); return; }
    if (!selfGo() && !rm()) UI.plantFx = { k: 'shake', t0: Date.now() };
    sfx('pop', { q: 0.5 });
    plantPopOpen(0, true);
    if (PLC().canSplit(p)) plantSplitAsk();                          // 五朵全開：問一次要不要分株（P11）
  }
  // ---- 分株（P11 簡化版）：確認單照切磋邀請那一張的樣子（floatSheet：從畫面底下浮上來、蓋在底部面板上；標題＋✕、兩行字、兩顆鈕）。✕、「先留著」＝收掉，什麼都不變。不給回禮唱片、不換大壺
  function plantSplitAsk() {
    var K = plantCfg(), U = K && K.ui && K.ui.split, p = K && plantPeek(); if (!U || !p || !PLC().canSplit(p) || !plantTappable()) return null;
    var html = '<div class="hd"><h3>' + esc(U.title || '') + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<div class="pl-ask">' + (U.body || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      '<div class="two"><button type="button" class="lb-btn pri big key" data-a="plYes">' + esc(U.yes || '') + '</button>' +
      '<button type="button" class="lb-btn big key" data-a="plNo">' + esc(U.no || '') + '</button></div>';
    var s = floatSheet(html, 'plsplit');
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a=plYes],[data-a=plNo]'); if (!b || UI.going) return;
      s.remove(); syncFloat();
      if (b.getAttribute('data-a') === 'plYes') plantSplitDo(); else sfx('tick');
    });
    return s;
  }
  // 確定分株：帳在這一下就記好、存檔（plant-core split）；接著才演（UI.plantFx 'split'：小盆白閃變小芽、窗邊那盆的花一朵一朵點出來）、特寫跳出來（「開過的花」亮一格）；
  //   老闆那一句在按下去這一下就講（邊搬邊講）：等演完才講的話，確認單一收、店裡一安靜，排著的別的老闆話（v8 第一次那幾則、店內通知）會先插進來，這一句就沒了（實測新帳號第 1 輪：v8 盲選那句在 +1.28 秒先講）
  function plantSplitDo() {
    var K = plantCfg(), p = K && plantSave(); if (!p || !PLC().canSplit(p) || !plantTappable()) return false;
    var win0 = (p.win || []).join(''), res = PLC().split(p); if (!res) return false;
    persist();
    var anim = !selfGo();
    UI.plantFx = anim ? { k: 'split', t0: Date.now(), at: 0, old: { st: res.from.st, g: res.from.g, buds: res.from.buds }, win0: win0 } : null;
    sfx('ding');
    plantPopOpen(anim && !rm() ? 1400 : 0, true);
    plantSaySplit();
    return true;
  }
  function plantSaySplit() {
    var t = PU('ownerSplit'); if (!t || UI.screen !== 'night') return;
    if ((UI.oSayTill || 0) > Date.now()) return;                      // 老闆正在講別的（還沒被點掉的那種）：不搶（這一句不補講；窗邊那盆自己看得到）
    plantSay(t);
  }
  // 老闆那三句（第一次澆水、提醒澆水、分株）：舞台上老闆頭上的泡泡，不等點（照 v8 盲選、委託第一次那一句 v8FirstSay：不擋操作，到你做下一個動作〔畫面任何一下〕才收）；
  //   沒人動也自己收（PL_SAY_MS，照加速；P1 §6.1「自己會收」）。換畫面＝收掉。講的時候老闆別的話先等這一句（UI.oSayEl／oSayTill，同 v8FirstSay）
  var PL_SAY_MS = 5000;
  function plantSay(t) {
    if (!t) return null;
    var el = stg('say', 'o', t, { tone: 'owner pls', ms: 0 }); if (!el) return null;
    UI.oSayEl = el; UI.oSayTill = Date.now() + SAY_OPEN;
    var done = false, tm = 0;
    var fin = function () {
      if (done) return; done = true; clearTimeout(tm); D.removeEventListener('pointerdown', fin, true);
      if (UI.oSayEl === el) { UI.oSayEl = null; UI.oSayTill = 0; if (el.isConnected) stg('say', 'o', null); }
    };
    D.addEventListener('pointerdown', fin, true);
    tm = setTimeout(fin, PL_SAY_MS / speed());
    UI.offs.push(fin);
    return el;
  }
  function plantWater(p, K) {
    if (!PLC().water(p, K)) return;
    persist();
    var anim = !selfGo();
    UI.plantFx = anim ? { k: 'water', t0: Date.now() } : null;
    sfx('water');
    plantPopOpen(anim && !rm() ? 1100 : 0, true);
    // 第一次澆水之後老闆那一句（一輩子一次）：等水澆完再講
    if (!p.said) later(plantSayFirst, anim ? 1300 : 0);
  }
  function plantSayFirst() {
    var p = plantSave(), t = PU('ownerFirst'); if (!p || p.said || !t || UI.screen !== 'night') return;
    if ((UI.oSayTill || 0) > Date.now()) return;                      // 老闆正在講別的：不搶，下一次澆水再講
    if (!plantSay(t)) return;                                         // 修正 M4：泡泡真的出來了才記（沒出來＝下一次澆水再講）
    p.said = true; persist();
  }
  // 換畫面（go 掛好之後）：特寫收掉、演到一半的不演了（樣子照存檔）。回到來客畫面、有還沒演的長大＝站穩 0.6 秒、等打完那幾顆吐司收了再演（P9；不擋「下一位」）
  //   修正 6（驗收：手快的人在那 2.5–4 秒裡按「下一位」就永遠看不到）：已經排好要演（或演到一半）就離開來客畫面＝留到下一次回到來客畫面再演（UI.plantLate；只記在記憶體），
  //     那一次一進來就演（不等站穩、不等吐司：這一位已經讓過一次了）。連著第二次也沒演完就離開＝直接換成新樣子（不出聲、不出吐司）：
  //     不然一直手快的人永遠看到舊樣子、水滴也出不來（還沒演的時候不出水滴）。對決、領獎畫的是長之前的樣子（還沒演＝還沒看到）；中間又記了一位＝pend 留最早那個樣子，一次演到最新
  function plantOnGo(id) {
    plantPopClose(true); UI.plantFx = null;
    var K = plantCfg(), p = K && plantPeek(), armed = UI.plantArmed; UI.plantArmed = false;
    if (p && id === 'night') plantHintArm();                         // 老闆提醒澆水（P6；一輩子一次）
    if (!p || !p.pend) { UI.plantLate = false; return; }
    if (id !== 'night') {
      if (!armed) return;
      if (!UI.plantLate) { UI.plantLate = true; return; }            // 第一次沒演到：留到下一次
      UI.plantLate = false; p.pend = null; persist(); return;        // 第二次：直接換
    }
    if (!plantTappable()) return;
    if (selfGo()) { plantGrowDone(); return; }                       // 加速、自動遊玩：直接換成結果，不等動畫
    UI.plantArmed = true;
    // 上一次沒演到：一進來就演。v143 S-11（新牌桌）：等打完那幾顆吐司收了就演、排在老闆這一位要講的那句前面（老闆等小卡收了才開口），手快的人才看得到
    if (UI.plantLate) { later(function () { if (UI.going) return; if (flowT('bossSay')) plantGrowWait(0, true); else plantGrow(); }, 0); return; }
    later(function () { plantGrowWait(0); }, 600);
  }
  // 老闆提醒澆水（P6）：出水滴之後送走 1 位（C.v9.plant.hintAfter）還沒澆，下一次進來客畫面、店裡安靜的時候老闆冒一句（舞台上的泡泡，不擋操作）。一輩子一次（save.plant.hint）。
  //   不跟別的話搶：進來之後每 0.3 秒看一次，連續安靜 0.6 秒才講（老闆別的話、吐司、小提示、面板、抽屜、計時的聊天都算有聲音；
  //   客人、熟客等點的那一句在畫面上滿 1.5 秒就不算：真人不一定會去點它，老闆那句出在他自己頭上，不疊。同 v8FirstSay 的做法）；
  //   這一位排了別的「第一次」那一則（v8.2 S3：UI.f1）還沒講＝讓它先（不搶在它前面）；它講完、店裡安靜了才輪到這一句。這一句不佔那一則的位子、不順延到下一位
  //   （實測新帳號第 1 輪每一位都排了一則：盲選、流派、委託、新貨；整位讓掉＝白打完一輪才提醒，P6 要擋的就是這個），也不動 v8 的排程。
  //   進來 3.5 秒之後才開始看（先讓客人走到對戰台、講完開場那一句），再等 12 秒還沒安靜就下一位再說。自動遊玩不講
  function plantHintArm() {
    var K = plantCfg(), p = K && plantPeek(), r = save.run; if (!p || !r || UI.auto || !PU('ownerHint')) return;
    if (!PLC().hintDue(p, K) || !plantOpen(p, K) || !plantTappable()) return;
    if (UI.plantHintIv) clearInterval(UI.plantHintIv);
    var t0 = Date.now(), first = 3500 / speed(), quiet = 0, n = 0, iv = UI.plantHintIv = setInterval(function () {
      var q = plantPeek();
      if (UI.screen !== 'night' || save.run !== r || !q || !PLC().hintDue(q, K) || !plantTappable() || ++n > 52) return stop();
      if (Date.now() - t0 < first) return;                             // 先讓這一位客人走到對戰台、講完開場那一句（老闆在講的時候他會等）
      if (f1On(r)) { var F = f1Of(r, 'plant'); if (F && F.k != null && !F.said && !(flowT('bossSay') && f1Note(F.k))) { quiet = 0; return; } }   // 這一位排了別的第一次那一則、還沒講：讓它先
      if (plantLoud() || v12SayDue() || UI.plantFx || UI.plantPop) { quiet = 0; return; }   // v12 S-02：聲望剩一半以下那句先講（合併報告 14）
      if (!quiet) { quiet = Date.now(); return; }
      if (Date.now() - quiet < 600) return;
      stop();
      var ps = plantSave(); if (!ps) return;
      if (!plantSay(PU('ownerHint'))) return;                          // 修正 M4：泡泡真的出來了才記「講過了」（老闆不在舞台上＝這次不算，下一位再說）
      ps.hint = true; persist();
    }, 300);
    function stop() { clearInterval(iv); if (UI.plantHintIv === iv) UI.plantHintIv = 0; }
    UI.offs.push(stop);
  }
  // 店裡現在有沒有別的話、別的東西在講（老闆提醒澆水要不要先等）
  var PL_WAIT_OK = 1500;
  function plantLoud(own) {                                           // own＝不看客人（上一次沒演到的長大：客人還沒開口就先佔住了）
    var now = Date.now(), tt = D.getElementById('tut'), ci = CI(), X = econ(), young = false;
    var age = function (e) { if (!e.__plAt) e.__plAt = now; return now - e.__plAt; };
    qsa('.ds-say.wait:not(.owner)', UI.stageHost || D).forEach(function (e) { var b = e.getBoundingClientRect(); if (b.width > 0 && b.height > 0 && age(e) < PL_WAIT_OK) young = true; });
    if ((UI.fSayOpen || 0) > now && !(UI.fSayEl && UI.fSayEl.isConnected && age(UI.fSayEl) >= PL_WAIT_OK)) young = true;   // 客人那句還開著：那個泡泡要滿時間
    var cs = crowdCall('chatState');
    if (cs && (+crowdCall('chatTill') || 0) > now && !(cs.wait && cs.id !== 'o')) young = true;                            // 熟客聊天：計時的等它講完；等點的不擋（老闆的不算）
    return !!((young && !own) || UI.going || UI.modal || UI.page || (tt && /\bon\b/.test(tt.className)) || (ci && ci.isOpen()) || (X && X.isOpen && X.isOpen()) || qs('.lb-sheet', app()) || qs('.lb-toast:not(.out)', app()) ||
      ((UI.fSayTill || 0) > now && !own) || (UI.oSayEl && (UI.oSayTill || 0) > now) || qs('.v8pop', app()) || (UI.stageHost && qs('.ds-say.owner', UI.stageHost)));
  }
  // 站穩 0.6 秒之後：打完那一刻的吐司（入帳、品味 +1、唱片櫃 +2…）還在就先等它們收（每 0.2 秒看一次，最多再等 6 秒）再演。
  //   P9「不塞進打完那一刻的吐司」：吐司從上面往下疊，375×548 會整張蓋在特寫小卡上、其他尺寸蓋到小卡上緣，長大那一下就看不到了。
  //   6 秒＝比最長的那一顆（流派還鎖著那則，進來客畫面一秒左右才出、留 3.8 秒）長一點；等玩家點才收的那種吐司不會一直卡著。
  //   等的時候點盆栽＝馬上演（plantTap）；按了「下一位」＝直接換成新樣子（plantOnGo）
  function plantGrowWait(n, first) {
    if (UI.screen !== 'night' || UI.going) return;                   // 已經按了「下一位」（正走去對戰台）：不開演，留到下一次（plantOnGo）
    if (first && !UI.oSayEl) UI.oSayTill = Math.max(UI.oSayTill || 0, Date.now() + 700);   // first（上一次沒演到）：先佔住，走到唱盤台的客人等小卡收了才開口
    if ((n | 0) < 30 && qsa('.lb-toast:not(.out)', app()).length) { later(function () { plantGrowWait((n | 0) + 1, first); }, 200); return; }
    if (first ? plantLoud(true) : flowHold(save.run)) { later(function () { plantGrowWait(n, first); }, 200); return; }   // v143 S-11：老闆還在講（或這一位有一則等著講）＝等他講完、點掉；first＝只等正在講的老闆、面板
    plantGrow();
  }
  // 演長大：特寫跳出來先畫舊樣子 → 白閃 → 新樣子（舞台上那一盆同時換）
  function plantGrow() {
    var K = plantCfg(), p = K && plantPeek(); if (!p || !p.pend) return;
    if (UI.plantFx && UI.plantFx.k === 'grow') return;                 // 正在演
    if (selfGo()) { plantGrowDone(); return; }
    var up = p.pend.st !== p.st;
    UI.plantArmed = true;
    UI.plantFx = { k: 'grow', t0: Date.now(), at: 0, up: up };
    if (K.popEvery !== false || up) {
      plantPopOpen(600);
      if (flowT('bossSay')) { var hold = Date.now() + 600 + ((K && K.popMs) || 2500); if (!UI.oSayEl) UI.oSayTill = Math.max(UI.oSayTill || 0, hold); UI.fSayTill = Math.max(UI.fSayTill || 0, hold); }   // v143 S-11：小卡開著的時候，別人的話等它收
    }
    later(plantGrowDone, rm() ? 60 : 500);
  }
  // 換成新樣子那一下：清掉「還沒演的」、聲音、吐司（只有長新葉、換大盆、第一顆花苞、開花才出；中間每一顆、每一朵不出）
  function plantGrowDone() {
    var K = plantCfg(), p = K && plantPeek(), old = p && p.pend; if (!old) return;
    var PC = PLC(), up = old.st !== p.st, bloom = p.st >= PC.TOP && old.st < PC.TOP;
    var bud = !bloom && PC.budCount(old.st, old.g) === 0 && PC.budCount(p.st, p.g) > 0;
    var tk = bloom ? 'bloom' : bud ? 'bud' : !up ? '' : p.st === 3 ? 'pot' : p.st < 3 ? 'leaf' : '';
    p.pend = null; UI.plantArmed = false; UI.plantLate = false; persist();
    var fx = UI.plantFx; if (fx && fx.k === 'grow') { fx.at = Date.now(); fx.up = up; }
    if (bloom) sfx('chime', { attr: p.col || 'c' }); else if (up) sfx('ding'); else sfx('pop');
    var T = (K.ui && K.ui.toast) || {}; if (tk && T[tk]) plantToast(T[tk], 0);
    if (UI.plantPop) { plantPopPaint(); plantPopArm(0); }              // 特寫當下就換（白閃從這一格開始，不等下一次重畫）；換了樣子之後再留一段才收
  }
  // 長大的吐司：前面的吐司（入帳、品味 +1…）還在就先等它們收（每 0.2 秒看一次，最多等 3 秒）；跟著往下疊會蓋到特寫小卡（375×548 疊到第三排就蓋到）。
  //   加速、自動遊玩照舊馬上出。等的時候換了畫面＝這一顆不出（later 會被清掉）
  function plantToast(text, n) {
    if (!text || UI.screen !== 'night') return;
    if (!selfGo() && (n | 0) < 15 && qsa('.lb-toast:not(.out)', app()).length) { later(function () { plantToast(text, (n | 0) + 1); }, 200); return; }
    toast(text);
  }
  // ---- 特寫小卡（P2）：盆栽左邊一張字卡，左邊一塊放大的特寫（跟店裡同一份畫法 DipPropsO.plant.draw、整數倍、pixelated）、右邊字。
  //   長大自己跳出來的那張：約 2.5 秒自己收（C.v9.plant.popMs）。mine＝玩家自己點開的（看一眼、澆水、分株）：留著給他看，點一下才收、最久 stayMs（v12 主線補：自己點開來看，2.5 秒字還沒看完就不見了）；
  //   點在小卡上＝只收小卡，不會點到後面的箱子、對戰台（plantDown）。extra＝演出還要多久（澆水 1.1 秒），演完才開始算
  var PL_CELLS = [28, 34], PL_AT = { id: 'plant', x: 16, y: 32 };   // 28×34 格：最高的那一階（30 格）頭上留 2 格（花、亮點不貼邊）
  function plantPopOpen(extra, mine) {
    var host = UI.stage && UI.stageHost, K = plantCfg(), PO = W.DipPropsO && W.DipPropsO.plant, DS = W.DipShop;
    if (!host || !K || !PO || !DS || typeof DS.OPainter !== 'function') return;
    var pop = UI.plantPop;
    if (!pop || !pop.el.isConnected) {
      if (pop) plantPopClose(true);
      var e = el('div', 'pl-pop'); e.setAttribute('role', 'status'); e.setAttribute('aria-live', 'polite');
      e.innerHTML = '<canvas class="pl-cv" aria-hidden="true"></canvas><div class="pl-tx"></div>';
      host.appendChild(e);
      pop = UI.plantPop = { el: e, cv: qs('.pl-cv', e), tx: qs('.pl-tx', e), key: null, dk: null, iv: 0, t: 0, k: 0, at: Date.now(), mine: false };
    }
    if (mine) pop.mine = true;
    try { if (BGM.popOpen) npClose(true); } catch (_) {}               // 同一時間只有一張字卡：收音機那張「正在播放」先收
    var V = npView(), k = !V || (V.b - V.t) < 300 || (V.r - V.l) < 300 ? 3 : 4;   // 矮螢幕（375×548）每格 3×3；其他 4×4
    if (pop.k !== k) { pop.k = k; pop.cv.width = PL_CELLS[0] * k; pop.cv.height = PL_CELLS[1] * k; pop.el.classList.toggle('k3', k === 3); pop.dk = null; }
    plantPopPaint(true);
    if (UI.plantPop !== pop) return;                                  // 修正 M7：畫的那一下就被收掉了（不在來客畫面、沒有狀態）＝不開 interval
    pop.el.classList.add('on');
    if (!pop.iv) pop.iv = setInterval(plantPopPaint, 80);
    plantPopArm(extra);
  }
  function plantPopArm(extra) {
    var pop = UI.plantPop, K = plantCfg(); if (!pop) return;
    clearTimeout(pop.t); pop.t = setTimeout(function () { plantPopClose(); }, Math.max(600, pop.mine ? (K && K.stayMs) || 8000 : (K && K.popMs) || 2500) + (extra | 0));
  }
  // 小卡開著時按下去（popDown）：回傳 null＝跟它無關（照舊點到後面的東西）；{pass}＝這一下只收小卡，pass＝還是算數的那幾種（點箱子；土乾的時候點那顆水滴）
  //   點在卡上＝什麼都不算。澆水、長大、搬去窗邊演到一半，或剛打開 0.6 秒內（連點兩下）：不收。自己跳出來的那張點在外面＝照舊
  function plantDown(e, inStage) {
    var pop = UI.plantPop; if (!pop || !pop.el.isConnected) return null;
    var b = pop.el.getBoundingClientRect(), on = inStage && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
    if (!on && !pop.mine) return null;
    var fk = UI.plantFx ? UI.plantFx.k : null, busy = (fk === 'water' ? Date.now() - UI.plantFx.t0 < 1200 : fk && fk !== 'shake') || Date.now() - pop.at < 600;   // 澆水只擋真的在倒的那 1.2 秒：後面三秒只是頭上那排水珠，點小卡要收得掉（它蓋著半個舞台，熟客就站在後面）
    if (busy) return on ? { pass: null } : null;
    plantPopClose();
    if (on) return { pass: null };
    var K = plantCfg(), p = K && plantPeek(); return { pass: p && !p.pend && PLC().canWater(p) ? /^(?:crate|bin):|^counter$|^plant$/ : POP_PASS };
  }
  function plantPopClose(quick) {
    var pop = UI.plantPop; if (!pop) return;
    clearTimeout(pop.t); clearInterval(pop.iv); pop.t = 0; pop.iv = 0; UI.plantPop = null;
    var e = pop.el; e.classList.remove('on');
    if (quick || rm()) e.remove(); else setTimeout(function () { e.remove(); }, 200);
  }
  // 特寫與字：跟著舞台上那一盆現在的樣子畫（樣子沒變就不重畫）；長大換樣子那一下蓋一格白閃
  function plantPopPaint(force) {
    var pop = UI.plantPop; if (!pop) return;
    var v = plantNow(), p = plantPeek();
    if (!v || !p || !pop.el.isConnected || UI.screen !== 'night') { plantPopClose(true); return; }
    var fx = UI.plantFx, flash = !!(fx && (fx.k === 'grow' || fx.k === 'split') && fx.at && Date.now() - fx.at < 140 && !rm());
    var dk = [v.st, v.g, v.wet ? 1 : 0, v.buds, v.bob ? 1 : 0, flash ? 1 : 0].join('|');
    if (force === true || dk !== pop.dk) {
      pop.dk = dk;
      var c = pop.cv.getContext('2d'), k = pop.k;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.clearRect(0, 0, pop.cv.width, pop.cv.height);
      try { W.DipPropsO.plant.draw(W.DipShop.OPainter({ ctx: c, k: k, cx: 0, cy: 0, meas: null, cover: null, used: null, pool: [] }), PL_AT, v); } catch (e) { console.error(e); }
      if (flash) { c.globalAlpha = 0.85; c.fillStyle = '#ffffff'; c.fillRect(0, 0, pop.cv.width, pop.cv.height); c.globalAlpha = 1; }
    }
    var tk = [v.st, v.g, v.wet ? v.w : 0, v.buds, p.n | 0, plantGotKey(p)].join('|');
    if (force === true || tk !== pop.key) { pop.key = tk; pop.tx.innerHTML = plantPopHTML(v); }
    plantPopPlace();                                                  // 每次都量（修正 1：客人那一句後來才出現、被點掉，小卡跟著讓開或回原位）
  }
  // 小卡上的字：名字＋階段／進度（前三階＝綠色小格＋「再 N 位…」；之後＝「花苞 N／5」「開了 N／5 朵」＋五個小色塊，還沒冒的畫空格）／水還夠幾位
  function plantPopHTML(v) {
    var K = plantCfg(), PC = PLC(), U = (K && K.ui) || {}, st = v.st | 0, need = PC.needOf(st, K), g = Math.min(v.g | 0, need), i, h = '';
    h += '<div class="pl-t">' + esc(U.name || '') + '<i>' + esc((U.stages || [])[st] || '') + '</i></div>';
    if (st < PC.BUD_ST) {
      var pips = ''; for (i = 0; i < need; i++) pips += '<u' + (i < g ? ' class="on"' : '') + '></u>';
      h += '<div class="pl-row"><span class="pl-pips" aria-hidden="true">' + pips + '</span><span>' + esc(fill((U.left || [])[st] || '', { n: need - g })) + '</span></div>';
    } else {
      var nb = PC.budCount(st, g), nf = st === PC.FLOWER_ST ? g : st >= PC.TOP ? PC.BUD_MAX : 0, sw = '';
      for (i = 0; i < PC.BUD_MAX; i++) { var a = String(v.buds || '').charAt(i); sw += '<u class="' + (i < nb && a ? a + (i < nf ? ' open' : '') : 'no') + '"></u>'; }
      h += '<div class="pl-row"><span>' + esc(st === PC.BUD_ST ? PU('buds', { n: nb }) : PU('flowers', { n: nf })) + '</span></div>';
      h += '<div class="pl-row"><span class="pl-sw" aria-hidden="true">' + sw + '</span></div>';
      // 修正 2（驗收：色塊沒寫是哪個屬性，看不出花苞的顏色跟自己出的牌有關）：色塊底下一排名牌，這一盆有的顏色各一個（經典、冷門、硬蕊的順序；字＝現成的屬性全名 ZH，不是新字）
      var lg = ''; PC.ATTRS.forEach(function (a) { if (String(v.buds || '').slice(0, nb).indexOf(a) >= 0) lg += '<b class="pl-nm ' + a + ' on">' + esc(ZH[a]) + '</b>'; });
      if (lg) h += '<div class="pl-row pl-lg">' + lg + '</div>';
    }
    if (st < PC.TOP) {
      var w = v.wet ? Math.max(1, v.w | 0) : 0, tot = Math.max(PC.cfgOf(K).water, w), wp = '';
      for (i = 0; i < tot; i++) wp += '<u' + (i < w ? ' class="on"' : '') + '></u>';
      h += '<div class="pl-row"><span class="pl-pips w" aria-hidden="true">' + wp + '</span><span>' + esc(w > 0 ? PU('water', { n: w }) : PU('dry')) + '</span></div>';
    }
    // 「開過的花」三格（經典、冷門、硬蕊；分株過的那一色亮）：五朵全開、或分株過之後才有這一行（P11）
    //   修正 3（驗收：三個空格沒寫是什麼）：三格改成寫著屬性全名的名牌（字＝現成的 ZH），開過的那一色上色、沒開過的灰框灰字（讀屏只念開過的）；字太寬，名牌另起一行
    var p = plantPeek(), got = (p && p.got) || {};
    if (p && PU('got') && (st >= PC.TOP || (p.n | 0) > 0)) {
      var gs = ''; PC.ATTRS.forEach(function (a) { gs += (got[a] | 0) > 0 ? '<b class="pl-nm ' + a + ' on">' + esc(ZH[a]) + '</b>' : '<b class="pl-nm no" aria-hidden="true">' + esc(ZH[a]) + '</b>'; });
      h += '<div class="pl-row pl-got"><span>' + esc(PU('got')) + '</span></div><div class="pl-row pl-got pl-gotn">' + gs + '</div>';
    }
    return h;
  }
  function plantGotKey(p) { var g = (p && p.got) || {}; return [g.c | 0, g.o | 0, g.h | 0].join(','); }
  // 擺在盆栽左邊（讓開澆水壺那一塊）、尾巴指向它；上下夾在鏡頭看得到的那一塊與底部面板之間
  //   修正 1（驗收：375×548 客人等點的那一句只剩「這張」看得到）：客人、熟客等點的那一句（.ds-say.wait，老闆的不算）在小卡的左右範圍裡＝上下挪到不疊的地方
  //     （那一句的上面或下面，夾在看得到的範圍裡；都疊到就挑疊最少的，一樣少挑離原位近的）。左右不動：小卡永遠在盆栽左邊、不蓋盆。
  //     小卡開著的時候每次重畫都再量一次（客人走進來才開口、點掉那一句），位置變了才搬
  function plantPopPlace() {
    var pop = UI.plantPop, st = UI.stage, host = UI.stageHost, V = npView(); if (!pop || !st || !st.cssOf || !host || !V) return;
    var L = st.shop && st.shop.layout, o = L && (L.props || []).filter(function (x) { return x.id === 'plant' && x.type === 'plant'; })[0];
    if (!o) { plantPopClose(true); return; }
    var a = st.cssOf(o.x - 18, o.y - 15), w = pop.el.offsetWidth, h = pop.el.offsetHeight, hb = host.getBoundingClientRect(), pb = UI.panel ? UI.panel.getBoundingClientRect() : null;
    var bot = Math.min(V.b, pb && pb.height > 0 ? pb.top - hb.top : V.b);
    var lo = Math.round(V.t) + 2, hi = Math.max(lo, Math.round(bot) - 4 - h);
    var left = Math.max(Math.round(V.l) + 2, Math.round(a.x - 8 - w)), top0 = Math.max(lo, Math.min(Math.round(a.y - h / 2), hi)), top = top0;
    var obs = [];
    qsa('.ds-say.wait:not(.owner)', host).forEach(function (e) {
      var b = e.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return;
      var r = { l: b.left - hb.left, t: b.top - hb.top, r: b.right - hb.left, b: b.bottom - hb.top };
      if (r.r > left && r.l < left + w) obs.push(r);
    });
    if (obs.length) {
      var hit = function (t) { var n = 0; obs.forEach(function (r) { n += Math.max(0, Math.min(t + h, r.b) - Math.max(t, r.t)); }); return n; };
      var cand = [top0];
      obs.forEach(function (r) { cand.push(Math.round(r.t) - 4 - h, Math.round(r.b) + 4); });
      var best = top0, bh = hit(top0);
      cand.forEach(function (t) { t = Math.max(lo, Math.min(t, hi)); var n = hit(t); if (n < bh || (n === bh && Math.abs(t - top0) < Math.abs(best - top0))) { best = t; bh = n; } });
      top = best;
    }
    var L2 = left + 'px', T2 = top + 'px';
    if (pop.el.style.left !== L2) pop.el.style.left = L2;
    if (pop.el.style.top !== T2) pop.el.style.top = T2;
    var TY = Math.round(Math.max(10, Math.min(h - 14, a.y - top - 2))) + 'px';
    if (pop.el.style.getPropertyValue('--ty') !== TY) pop.el.style.setProperty('--ty', TY);
  }

  // v8 盲選（dev/v8/SPEC.md §3、§6-3）：新進那箱上的牛皮紙小包（stage.js blind；舞台每格讀一次）。來客畫面、這一位有一包、還沒買＝{bin:'new'}；其他＝null（v8 關＝永遠 null）
  function blindNow() {
    var r = save && save.run;
    if (UI.screen !== 'night' || !v8r(r, 'blind') || typeof E.blindView !== 'function') return null;
    var v = E.blindView(r, C); return v && !v.bought && v.why !== 'notNow' ? { bin: 'new', n: (v.packs || []).length || 1, bub: evLive(r), poor: v.why === 'noMoney' } : null;   // v8.2 S2（NOTES-U5）：n＝幾包（兩包＝店景畫兩個小包）
  }
  // v16 牆上的頂點名盤（dev/v16/SPEC.md §4；stage.wall 每格讀一次）：PICKS 那一排＝這一趟真的在賣的十張、金框；賣掉的那一格空著。FEATURE 那四張照店面資料，換回木框
  //   進行中、剛結束的一趟照它自己的快照；沒有這一套的一趟＝null（牆照舊）。還沒開局＝wall0 先掛十張給你看
  function wall0() {
    if (UI.wall0 !== undefined || !C || !ace10() || !E.wallSample) return UI.wall0 || null;
    return (UI.wall0 = V16Q == null || String(V16Q).split(',').indexOf('wall') >= 0 ? E.wallSample(C, todayKey(), V18Q === '0') : null);
  }
  function wallNow() {
    if (!save || !E || !E.wallOf) return null;
    var W = save.run ? E.wallOf(save.run) : wall0(), U = V16U('wall'); if (!W || !U) return null;
    return { picks: { cards: W.list.map(function (x) { return x.id; }), sold: W.list.map(function (x) { return x.sold; }), plate: U.plate, gold: true, label: U.name }, feature: { plate: U.plate2, gold: false, label: U.name2 } };
  }
  // ---------------- v16 店裡的「！」（店主 2026-12-26「可以讓能互動的東西顯示一個提示泡泡框 用驚嘆號表示讓玩家想點」；dev/v16/SPEC.md §2）
  //   來客畫面一進來算一次 UI.bangL（每格讀的 bangNow 只回這一份）：先是這一位的小事（engine evOf），再補店裡本來就能做、現在做得起的：盲選、牆上的名盤、快壞的唱片。最多三顆
  //   點「！」＝那一件；點那個東西本身（貓、收音機、試聽機、那一箱、老闆）第一次也算，關掉沒做完＝東西恢復原本的用處，「！」還在
  var EV_AT = { call: [275, 157], cat: [275, 168], song: [241, 88], skip: [47, 147], spin: [240, 167], dj: [221, 155] };
  var EV_OBJ = { cat: /^cat$/, song: /^radio$/, skip: /^(?:listen|booth)$/, quiz: /^(?:talk:owner|owner)$/ };
  function evLive(r) { return !!r && UI.screen === 'night' && !!EV() && !!E.evOf && v16r(r, 'ev') && !r.over && E.nextStep(r) === 'fight'; }
  function evTitle(e) { return e.k === 'spin' || e.k === 'dj' ? V17U(e.k + '.t') : EV().title(e); }
  function evList(r) { return evLive(r) ? E.evOf(r, C).filter(function (e) { return e.st !== 2 && !(e.k === 'quiz' && UI.moodNo); }) : []; }
  function bangSeen(k) { var r = save.run, x = UI.bangSaw; return !!(x && x[k] === (k === 'wall' ? runTag(r) + '#' + r.round : tableKey(r))); }
  function bangSaw(k) { var r = save.run; if (!r) return; (UI.bangSaw || (UI.bangSaw = {}))[k] = k === 'wall' ? runTag(r) + '#' + r.round : tableKey(r); }
  function bangMake(r) {
    if (!evLive(r)) return null;
    var U = V16U('ev') || {}, L = evList(r).map(function (e) {
      var b = { id: 'ev:' + e.i, action: 'ev:' + e.i, label: evTitle(e), k: e.k };
      if (e.k === 'sell' || e.k === 'swap') b.follow = 'e1'; else if (e.k === 'quiz') b.follow = 'o'; else if (EV_AT[e.k]) b.at = EV_AT[e.k]; else b.bin = e.b;
      if (e.k === 'call') b.ic = 'phone'; return b;
    });
    L = bang17(r, L);                                              // v17 補給、留下來的人、櫃子、店貓、木箱：先後、最多幾顆都在那邊排
    var more = function (k, x) { if (L.filter(function (b) { return !b.off; }).length < 3 && x && !bangSeen(k)) L.push(Object.assign({ id: 'bang-' + k, k: k, label: U[k] || '' }, x)); };
    var W0 = E.wallOf ? E.wallOf(r) : null;
    more('wall', W0 && W0.list.some(function (x) { return !x.sold; }) && r.money >= W0.price ? { at: [147, 48], action: 'bin:picks' } : null);
    more('last', cdOn(r) && washN(r) > 0 && r.bag.some(function (id) { var q = E.condOf(r, id); return q && q.last && !q.fresh; }) && !L.some(function (b) { return !b.off && b.at && Math.abs(b.at[0] - 220) < 26 && Math.abs(b.at[1] - 154) < 26; }) ? { at: [220, 154], action: 'ev-wash' } : null);
    // v164 新進那箱的盲選（店主 2026-12-28「新到貨的浮動圖示只要一個 而且尺寸跟其他圖示一樣大 讓人想點」）：箱子上不再畫兩個小紙包，只冒一顆一樣大的泡泡；買得起、還沒買就一直在，不佔別人的名額
    if (v8r(r, 'blind') && E.blindView) L.push({ id: 'bang-blind', k: 'blind', label: U.blind || '', at: [27, 207], action: 'bin:new', pic: 'blind', off: !blindCan() });
    return L;
  }
  function blindCan() { var B = blindNow(); return !!B && !B.poor; }
  function bangNow() { var L = UI.screen === 'night' && !UI.going ? UI.bangL || null : null; if (L) L.forEach(function (b) { if (b.id === 'bang-blind') b.off = !blindCan(); }); return L; }
  // 畫面一進來：算有哪幾顆、來賣（來換）的人站好
  function evNight(r) {
    sync17(); UI.bangL = bangMake(r); var man = evList(r).filter(function (e) { return e.k === 'sell' || e.k === 'swap'; })[0];
    var ms17 = v17r(r, 'stay') && E.stayOf(r, C).length > 1 ? 'evman2' : 'evman';                  // v17：右下角站了兩位以上＝他改站唱盤台右邊
    if (man) { crowdCall('clearSpot', ms17); place('e1', ms17, EV().look(man)); stg('faceTo', 'e1', 'p'); } else hideActor('e1');
    UI.offs.push(function () { UI.bangL = null; hideActor('e1'); });
    if (evList(r).some(function (e) { return e.k === 'quiz' && !e.id; }) && W.DipLabStalls && W.DipLabStalls.moodLoad) W.DipLabStalls.moodLoad().then(function (q) { UI.moodNo = !(q && W.DipLabStalls.mood().bank); if (UI.moodNo && UI.screen === 'night' && save.run === r) UI.bangL = bangMake(r); });   // 題庫先抓好；抓不到＝這一件不出
  }
  // 點到的是不是「！」那件（或那個東西本身，這一位第一次點）→ true＝開了，後面照舊的不做
  function evHit(action) {
    var r = save.run; if (!evLive(r)) return false; if (hit17(r, action)) return true; var m = /^ev:(\d+)$/.exec(action), L = evList(r), e = null;
    if (m) e = L.filter(function (x) { return x.i === +m[1]; })[0];
    else if (action === 'ev-wash') { bangSaw('last'); UI.bangL = bangMake(r); counterWash(); return true; }
    else {
      if (action === 'bin:new' || action === 'crate:new') bangSaw('blind'); if (action === 'bin:picks' || action === 'crate:picks') bangSaw('wall');
      e = L.filter(function (x) { var bin = /^(?:bin|crate):(.+)$/.exec(action); return (bin ? x.k !== 'call' && x.b === bin[1] : EV_OBJ[x.k] && EV_OBJ[x.k].test(action)) && !bangSeen('ev' + x.k); })[0];
    }
    if (!e) return !!m; evOpen(e); return true;
  }
  function evOpen(e) {
    if (e.k === 'spin' || e.k === 'dj') return open17({ w: 'ev', i: e.i }, 'ev:' + e.i, 'ev' + e.k);   // v17 調轉速、你來放：events17.js 畫
    var T0 = TUT(); if (T0 && T0.dismissSoft) try { T0.dismissSoft(); } catch (_) {}
    crowdCall('chatClose'); bangSaw('ev' + e.k); sfx('tick'); if (e.k === 'song') UI.nowHide = true;   // 猜歌：櫃檯 NOW 那個牌子不能把答案擺出來
    var s = floatSheet('', 'ev16'); UI.evEl = s; UI.evHot = 'ev:' + e.i; UI.evDid = false; EV().open(s, e.i); evFocus(s, e.i);
  }
  // 店面的高是一格一格跳的：面板剛好比留給它的矮一點，中間會露出底下半行字。算好店面會有多高（跟等一下對焦的鏡頭同一個算法），面板撐到接上
  // 說的話斷在標點後面（「喝一杯再打。／下一位我也幫他倒了。」），不切在詞中間；這樣排行數會變多的，照原來的排
  function say16(s) { s.querySelectorAll('.e16-s p').forEach(function (p) { if (p.children.length) return; var t = p.textContent, L = t.match(/[^，。！？…]+[，。！？…」]*/g) || [], h = p.offsetHeight; if (L.length < 2 || L.join('') !== t) return; p.innerHTML = L.map(function (x) { return '<span class="cl">' + esc(x) + '</span>'; }).join(''); if (p.offsetHeight > h) p.textContent = t; }); }
  function tall16(s) { say16(s); s.classList.remove('tall'); s.style.minHeight = ''; var need = s.need16 = s.offsetHeight, h = 0; try { h = UI.stage.camCssH('ev', { panelMin: need, noAuto: true }) || 0; } catch (e) { console.error(e); } var n = h ? app().clientHeight - UI.top.offsetHeight - h + 1 : 0; if (n > need) { s.style.minHeight = n + 'px'; s.classList.add('tall'); } }
  function evFocus(s, i) { var st = UI.stage; if (!st || !st.focus || !s.isConnected) return; Promise.resolve(st.focus('ev:' + i, { panelMin: s.need16 || s.offsetHeight, ms: 300, cam: 'ev' })).catch(function (x) { console.error(x); }); }
  // 店裡的面板開著、又點到店裡別的東西：做完的（只剩「回店裡」，沒有 ✕，popDown 不管）＝先收掉，再照點到的那一樣走；正在演結果＝這一下不算
  function evAway() { if (!UI.evEl || !UI.evEl.isConnected) return true; if ((EV7() && EV7().busy && EV7().busy()) || (EV() && EV().busy && EV().busy())) return false; UI.evEl.remove(); syncFloat(); return true; }
  // 面板不在了（✕、點外面、回店裡）：有做到什麼＝重畫來客畫面（錢、聲望、背包、那個人走了）；沒有＝鏡頭回來就好
  function evShut() {
    if (!UI.evEl || UI.evEl.isConnected) return; UI.evEl = null; EV().close(); if (EV7()) EV7().close(); if (UI.nowHide) { UI.nowHide = false; stg('setNow', null); }
    if (BGM.zone) bgmResume(); if (UI.screen !== 'night' || UI.going) return;
    if (UI.evDid) { UI.keepP = true; go('night'); return; }
    if (UI.bangL) UI.bangL = bangMake(save.run);                  // v17：看過就不再冒泡泡的（櫃子、店貓、木箱、留下來的人）
    if (UI.stage && UI.stage.unfocus) Promise.resolve(UI.stage.unfocus(300)).catch(function (x) { console.error(x); });
  }
  // ---------------- v21 店面重排多的三樣（店主 2026-12-27；dev/v21/SPEC.md；面板在 events17.js 後半、店裡的東西 shop-props21.js）
  function x21Now(r) { return !!r && !!E.v21On && E.v21On(r, C); }
  function capsHave() { var CH = W.DipLabChars, L = CH && CH.CAPS ? Object.keys(CH.CAPS) : [], g = closetOf().got, ids = L.filter(function (k) { return g[k]; }); return { ids: ids, n: ids.length, m: L.length }; }
  function capSpec(id) { var CH = W.DipLabChars, k = CH && CH.CAPS && CH.CAPS[id], s = mySpec(); if (!k || !s) return null; var n = Object.assign({}, s); n[k.slot] = k.id; if (k.slot === 'top') { delete n.art; delete n.pat; n.topColor = 'auto'; } ({ hat: ['hatColor', 'hat2Color'], neck: ['neckColor'], bag: ['bagColor', 'bag2Color'], glasses: ['glassesColor'], ear: ['earColor'] }[k.slot] || []).forEach(function (q) { n[q] = 'auto'; }); return { k: k, on: s[k.slot] === k.id, spec: CH.normalize(n) }; }
  function capView(id) { var v = capSpec(id); return v ? { label: v.k.label, on: v.on, pic: sprHTML(v.spec, 104) } : null; }
  function capWear(id) { var v = capSpec(id); if (!v) return; ensurePlayer(); save.player.avatar = v.spec; persist(); if (UI.stage && stg('has', 'p')) stg('sprite', 'p', 'player'); }
  // ---------------- v17 每一場中間（店主 2026-12-26 挑的十八樣；規格 dev/v17/SPEC.md；面板 events17.js、店裡的東西 shop-props17.js）
  //   泡泡跟「！」同一份 UI.bangL：補給（圖）→ 店裡的小事（！）→ 剛留下來那位想做什麼（圖）→ 店貓叼東西來 → 櫃子有新提示 → 木箱第一次換得了；一次最多四顆（留下來的人、店貓叼來的照冒：過了就沒有）
  //   點過就不再冒的記在 run.ui17（只有畫面看）；沒冒泡泡的一樣點得到（人、櫃子、木箱、店貓本身就是熱點）
  var AT17 = { tea: [221, 156], pocket: [221, 156], rescue: [221, 156], sleeve: [249, 276], copy: [273, 134], polish: [249, 276], review: [25, 175], give: [24, 66], poster: [24, 66], reissue: [142, 232], borrow: [112, 52], decor: [133, 268] };   // v162：換內袋、拋一次搬到工作檯；decor＝沙發區上面
  function saw17(k, on) { var r = save.run, u = r && r.ui17 && typeof r.ui17 === 'object' ? r.ui17 : null; if (!r) return true; if (on) { u = r.ui17 = u || {}; u[k] = 1; } return !!(u && u[k]); }
  function lockKey(L) { return 'lock' + L.id + '#' + L.n; }
  function bang17(r, L) {
    var A = [], B = [], n = function () { return A.length + L.length; };
    if (v17r(r, 'sup')) E.supOf(r, C).forEach(function (e) { if (e.st !== 2 && AT17[e.k]) A.push({ id: 'x17:sup:' + e.i, action: 'x17:sup:' + e.i, label: V17U('sup.' + e.k + '.t'), k: 'sup' + e.i, at: e.k === 'reissue' && L.some(function (b) { return b.bin === 'jazz'; }) ? [176, 232] : AT17[e.k], pic: e.k }); });   // 爵士那一箱有「！」：重新發行讓到隔壁
    var S = v17r(r, 'stay') ? E.stayOf(r, C) : [], nw = null;
    S.forEach(function (e) { if (e.st !== 2 && !saw17('stay' + e.pos)) nw = e; });                    // 最後留下來、還沒聊過的那位
    S.forEach(function (e, j) { if (j < 4) B.push({ id: 'x17:stay:' + e.i, action: 'x17:stay:' + e.i, label: (C.enemies[e.id] || {}).name || '', k: 'stay' + e.i, follow: 's' + j, man: true, pic: e.k, off: e !== nw }); });
    var room = function () { return n() + B.filter(function (b) { return !b.off; }).length < 4; };
    var M = v17r(r, 'cat') ? E.catOf(r) : null; if (M && (M.gift || (room() && !saw17('cat'))) && !L.some(function (b) { return b.k === 'call'; })) B.push({ id: 'x17:cat', action: 'x17:cat', label: V17U('cat.t'), k: 'cat', at: [276, 168], pic: 'cat' });   // 叼了唱片來：這一輪不拿就沒了，滿四顆照冒；電話就在牠旁邊，響著的時候讓給電話
    var K = v17r(r, 'lock') ? E.lockOf(r) : null; if (K && !K.open && room() && (K.n >= 3 || !saw17(lockKey(K)))) B.push({ id: 'x17:lock', action: 'x17:lock', label: V17U('lock.t'), k: 'lock', at: [19, 273], pic: 'lock' });
    var T = v17r(r, 'tri') ? E.triOf(r, C) : null; if (T && !T.got && T.can && room() && !saw17('tri')) B.push({ id: 'x17:tri', action: 'x17:tri', label: V17U('tri.t'), k: 'tri', at: [274, 372], pic: 'tri' });
    if (x21Now(r)) [['rack', [274, 214], 'rack#' + r.round], ['caps', [48, 276], 'caps'], ['bench', [249, 270], 'bench']].forEach(function (q) {   // v21：轉架一輪一次、扭蛋機和工作檯第一次看到才冒
      if (saw17(q[2]) || !room() || B.some(function (b) { return b.n21; }) || (q[0] === 'bench' && A.some(function (b) { return b.at[1] === 276 && b.at[0] === 249; }))) return;
      B.push({ id: 'x21:' + q[0], action: 'x21:' + q[0], label: C.v21.ui[q[0]].t, k: q[0], at: q[1], n21: 1 });
    });
    return A.concat(L, B);
  }
  // 店裡多的那幾樣（stage.x17 每格讀）：換畫面、做完一件才重算，每格只回同一份
  function sync17() {
    var r = save && save.run, on = r && !r.over && !/^(?:title|home|taipei|end)$/.test(UI.screen) && (v17r(r, 'lock') || v17r(r, 'tri') || v17r(r, 'sup')), D7 = on && v17r(r, 'sup') && r.decor17 && typeof r.decor17 === 'object' ? r.decor17 : null, K = on && v17r(r, 'lock') ? E.lockOf(r) : null, T = on && v17r(r, 'tri') ? E.triOf(r, C) : null;
    UI.x17S = on ? { lock: K ? { id: K.id, open: K.open, n: K.n, label: V17U('lock.t') } : null, tri: T ? { done: !!T.got, label: V17U('tri.t') } : null, sofa: !!(D7 && D7.sofa), lamp: !!(D7 && D7.lamp), neon: !!(D7 && D7.neon) } : null;
    if (UI.x17S && x21Now(r)) { var U21 = C.v21.ui, S21 = E.singlesOf(r, C); UI.x17S.bench = { label: U21.bench.t }; UI.x17S.caps = { label: U21.caps.t }; UI.x17S.rack = { label: U21.rack.t, L: S21 ? S21.L : null }; }
  }
  // 留下來的人（店主 2026-12-28「平常在店裡閒晃 開打時聚集過來觀賽」）：沒在打＝在店裡走來走去（layout.roam 的每一格：翻箱、坐沙發、看喇叭…），開打前畫面到領獎＝圍在對戰區（watch1…4）；
  //   ?fast=1、自動遊玩、減少動態＝不走動，照舊坐沙發（stay1…4）、開打直接站到 watch1…4。標題、你家＝收起來
  var ROAM_IDS = ['p', 'f', 'o', 'e1', 'q1', 'q2', 'w1', 'w2', 'w3', 's0', 's1', 's2', 's3'];
  function roamOff() { return FAST || !!UI.auto || !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function roamHead(k) { try { var c = UI.stage.camRect('strip'), q = stg('spot', k); return !!(c && q && q[1] - 44 < c.y); } catch (_) { return false; } }   // 矮手機的橫條太矮：頭會被切掉的那兩格不站人
  function roamAt(id, k, pose) { stg('faceTo', id, 'ref'); stg('pose', id, pose || null); }
  function roamBub(id) { return (UI.bangL || []).some(function (b) { return b.follow === id && !b.off; }); }
  // 頭上有泡泡的人站這一格行不行：泡泡不蓋到別的泡泡、不跑出畫面上緣（矮手機）、上下讓出一個人高（泡泡蓋到人＝點錯）。沒泡泡的人都行
  function roamFree(j, s) {
    var me = 's' + j; if (!roamBub(me)) return true;
    var t = stg('bangXY', { at: [s[0], s[1] - 46] }); if (t && t[1] !== s[1] - 46) return false;
    return !(UI.bangL || []).some(function (b) {
      if (b.off || /^s\d$/.test(b.follow || '')) return false;
      var q = stg('bangXY', b); return !!q && Math.abs(q[0] - s[0]) < 32 && Math.abs(q[1] - (s[1] - 46)) < 34;
    });
  }
  function roamPick(j) {
    var L = (UI.stage && UI.stage.layout && UI.stage.layout.roam) || [], R = UI.roam, me = 's' + j;
    var ok = L.filter(function (q) {
      var s = stg('spot', q[0]); if (!s || (R[j] && R[j].at === q[0]) || !roamFree(j, s)) return false;
      for (var i = 0; i < 4; i++) if (i !== j && R[i] && R[i].xy && Math.abs(R[i].xy[0] - s[0]) < 26 && Math.abs(R[i].xy[1] - s[1]) < 30) return false;
      return !ROAM_IDS.some(function (id) {
        var a = id !== me && stg('has', id) && stg('pos', id), r = R[id.charAt(1)], x = a && a.x, y = a && a.y; if (!a || a.hidden || a.outside) return false;
        if (id.charAt(0) === 's' && r && r.xy) { x = r.xy[0]; y = r.xy[1]; }   // 還在走的人看他要去的那一格
        return Math.abs(x - s[0]) < 26 && Math.abs(y - s[1]) < (roamBub(me) || roamBub(id) ? 84 : 30);
      });
    });
    return ok.length ? ok[rnd(ok.length)] : null;
  }
  function roamGo(j, q, how) {   // how 'put'＝直接站好，不然走過去
    var id = 's' + j, R = UI.roam, x = R[j] = { at: q[0], pose: q[1] || '', xy: stg('spot', q[0]), walk: true, next: now() + (q[1] === 'sit' ? 14000 : 7000) + rnd(9000) };
    var done = function () { if (UI.roam === R && R[j] === x && !UI.roamUp) { x.walk = false; roamAt(id, x.at, x.pose); } };
    if (how === 'put') { stg('put', id, q[0]); done(); } else { stg('pose', id, null); stgP('walk', id, [q[0]], 40).then(done); }
  }
  function roamTick() {
    if (UI.screen !== 'night' || !UI.roam || roamOff() || D.hidden || qs('.lb-sheet')) return;
    for (var j = 0; j < 4; j++) {
      var x = UI.roam[j], bad = x && !x.walk && x.xy && !roamFree(j, x.xy); if (!x || x.walk || (!bad && now() < x.next)) continue;   // bad＝站的那一格現在不行了（別的泡泡後來才冒出來、鏡頭停好才知道上緣）：換一格
      if (!bad && roamBub('s' + j)) { x.next = now() + 3000; continue; }   // 頭上有泡泡等你點：站著等
      if ([0, 1, 2, 3].some(function (i) { return UI.roam[i] && UI.roam[i].walk; })) return;                                  // 一次只走一位
      var q = roamPick(j); if (q) roamGo(j, q); else x.next = now() + 4000; return;
    }
  }
  setInterval(function () { try { roamTick(); } catch (e) { console.error(e); } }, 900);
  function stay17() {
    var r = save && save.run, L = r && !/^(?:title|home|taipei|end)$/.test(UI.screen) && v17r(r, 'stay') ? E.stayOf(r, C) : [], up = /^(?:duel|pre|reward)$/.test(UI.screen), still = roamOff();
    var tag = r ? runTag(r) : ''; if (!UI.roam || UI.roamTag !== tag || still) { UI.roam = {}; UI.roamTag = tag; } if (UI.screen !== 'scene') UI.roamUp = up;
    for (var j = 0; j < 4; j++) {
      var e = L[j], en = e && C.enemies[e.id], id = 's' + j; if (!en || !UI.stage) { if (!UI.out17) { hideActor(id); delete UI.roam[j]; } continue; }
      var a = stg('has', id) && stg('pos', id), here = a && !a.hidden && !a.outside, wk = 'watch' + (j + 1);
      if (still) { up = UI.screen === 'duel'; place(id, (up ? 'watch' : 'stay') + (j + 1), enemySpr(en)); roamAt(id, null, !up && (j < 3 || E.decor17(r, 'sofa') > 0) ? 'sit' : null); continue; }
      if (UI.screen === 'scene' && here) continue;
      if (up) {
        delete UI.roam[j]; if (UI.screen === 'duel' && roamHead(wk)) { hideActor(id); continue; }
        if (!here) { place(id, wk, enemySpr(en)); roamAt(id); continue; }
        stg('pose', id, null); (function (id, wk) { stgP('walk', id, [wk], 120).then(function () { if (UI.roamUp) roamAt(id); }); })(id, wk); continue;
      }
      if (!here) { var n0 = j === L.length - 1 && UI.screen === 'night' && UI.sat17 === j ? ['stay' + (j + 1), j < 3 ? 'sit' : ''] : roamPick(j) || ['stay' + (j + 1), 'sit']; place(id, n0[0], enemySpr(en)); roamGo(j, n0, 'put'); if (UI.sat17 === j) UI.sat17 = null; }
      else if (!UI.roam[j]) { var n1 = roamPick(j); if (n1) roamGo(j, n1); }
    }
  }
  // 剛打贏的那位：不出門，走去唱盤台旁邊站著（留下來的人滿了、傳說藏家＝照舊出門；打贏傳說藏家＝站著的那幾位跟著一起走）。回 Promise｜null（＝照舊走 guestOut）
  function stayWalk(r) {
    if (!r || !v17r(r, 'stay') || UI.auto) return null; var id = r.order[r.idx], en = C.enemies[id] || {}, L = E.stayOf(r, C);
    if (en.boss) {
      UI.out17 = true; L.slice(0, 4).forEach(function (e, j) { later(function () { stgP('walk', 's' + j, guestRoute('out'), 60).then(function () { hideActor('s' + j); }); }, 500 + j * 420); });
      setTimeout(function () { UI.out17 = false; stay17(); }, 6000 / speed()); return null;
    }
    if (!E.STAY_K || !E.STAY_K[id] || L.length > 3) return null;
    UI.sat17 = L.length; return stgP('walk', 'f', ['stay' + (L.length + 1)], 54);
  }
  // 點到的是不是 v17 的東西 → true＝開了
  // 櫃子的提示：看過這張的年份＝這一碼記下來（從提示點進箱子、或打開它的唱片資訊）
  function sawYr7(id) { var K = v17r(save.run, 'lock') && UI.screen === 'night' ? E.lockOf(save.run) : null; if (K && !K.open && K.q.some(function (q) { return q && q.id === id && q.d == null; })) { doChoose({ type: 'x17', w: 'lock', act: 'saw', id: id }); return true; } return false; }
  function hit17(r, action) {
    var m21 = /^x21:(rack|bench|caps)$/.exec(action); if (m21) { if (!x21Now(r)) return true; saw17(m21[1] === 'rack' ? 'rack#' + r.round : m21[1], true); open17({ w: m21[1] }, 'x21-' + m21[1], m21[1]); return true; }
    var m = /^x17:(sup|stay|lock|cat|tri)(?::(\d+))?$/.exec(action), w = m ? m[1] : action === 'cat' && v17r(r, 'cat') ? 'cat' : null, i = m && m[2] != null ? +m[2] : null; if (!w) return false;
    if (w === 'sup') { var u = v17r(r, 'sup') ? E.supOf(r, C).filter(function (x) { return x.i === i && x.st !== 2; })[0] : null; if (u) open17({ w: 'sup', i: i }, action, 'sup' + i); return true; }
    if (w === 'stay') {
      var e = v17r(r, 'stay') ? E.stayOf(r, C).filter(function (x) { return x.i === i; })[0] : null; if (!e) return true;
      if (e.st === 2) { var I = V17U('stay.idle') || []; if (I.length) { sfx('tick'); stageSay('s' + E.stayOf(r, C).indexOf(e), I[(e.pos + (UI.idle17 = (UI.idle17 | 0) + 1)) % I.length], null, 2200); } return true; }   // 聊過了：說一句「我留下來看你打」
      saw17('stay' + e.pos, true); open17({ w: 'stay', i: i }, action, 'stay' + i); return true;
    }
    if (!v17r(r, w)) return true;
    if (w === 'lock') { var K = E.lockOf(r); if (!K) return true; if (K.open) { sfx('tick'); return true; } saw17(lockKey(K), true); open17({ w: 'lock' }, 'x17-cab', 'lock'); return true; }
    saw17(w, true); open17({ w: w }, w === 'cat' ? 'cat' : 'x17-tri', w); return true;
  }
  function open17(q, hot, k) {
    var T0 = TUT(); if (T0 && T0.dismissSoft) try { T0.dismissSoft(); } catch (_) {}
    crowdCall('chatClose'); bangSaw(k); sfx('tick'); persist();
    var s = floatSheet('', 'ev16 ev17'); UI.evEl = s; UI.evHot = q.w === 'ev' ? 'ev:' + q.i : (/^(?:rack|bench|caps)$/.test(q.w) ? 'x21:' : 'x17:') + q.w + (q.i != null ? ':' + q.i : ''); UI.evDid = false; UI.hot17 = hot; EV7().open(s, q); focus17(s);
  }
  function focus17(s) { var st = UI.stage; if (!st || !st.focus || !s.isConnected) return; Promise.resolve(st.focus(UI.hot17, { panelMin: s.need16 || s.offsetHeight, ms: 300, cam: 'ev' })).catch(function (x) { console.error(x); }); }
  var PX17 = {};
  function px17(spr, pose, n) {   // 小人的圖（events17.js 你來放那一格）
    var H7 = W.DipLabChars; if (!H7) return ''; var f = (n | 0) % ((H7.POSES && H7.POSES[pose]) || 1), k = spr + '|' + pose + '|' + f;
    if (PX17[k] == null) { try { PX17[k] = H7.toDataURL(H7.npc(spr), pose, f, { scale: 3 }) || ''; } catch (e) { PX17[k] = ''; } } return PX17[k];
  }
  function tag7(c) { var r = save && save.run; return (c && r && (r.bag || []).indexOf(c.id) >= 0 && v8TagOf(r, c.id)) || null; }   // 背包裡那張帶的籤
  function configEv7(o) {
    if (!EV7()) return;
    EV7().config(Object.assign({}, o, {
      choose: function (ch) { var x = doChoose(ch); if (x && x.ok) { UI.evDid = true; if (ch.w === 'cat') { var M = E.catOf(save.run); if (M) save.cat17 = M.n; } persist(); sync17(); } return x; },
      still: function () { return !!(UI.modal || UI.page || (CI() && CI().isOpen())); },
      person: function (id) { var en = C.enemies[id] || {}; return { spr: enemySpr(en), name: en.name || '' }; }, sprite: px17,
      binName: function (b) { var x = C.bins && C.bins[b]; return x && x.zh ? '「' + x.zh + '」' : '店裡'; },
      goBin: function (b, id) { if (UI.evEl) { UI.evEl.remove(); syncFloat(); } if (UI.screen === 'night' && save.run) later(function () { econCall('openBin', id ? { key: b, id: id } : b); if (id) later(function () { sawYr7(id); }, 900); }, 60); },   // 箱子裡就寫著年份：從提示點過來＝看到了
      washN: function () { var r = save.run; return washMenu(r) ? washN(r) : null; }, goWash: function () { if (UI.evEl) { UI.evEl.remove(); syncFloat(); } if (UI.screen === 'night' && save.run) later(function () { econCall('openWash', { at: 'bench' }); }, 60); },
      capsHave: capsHave, capView: capView, capWear: capWear, capGot: function (id) { closetOf().got[id] = 1; persist(); },
      condZh: function (g) { return CD() ? CD().zh(g) : ''; },
      music: { play: function (c, m) { var f = FX(); return f.music.play(c, Object.assign({ fadeMs: 300, exclusive: true, giveUpMs: 6000 }, m)); }, rate: function (x) { var f = FX(); try { return f.music.rate(x); } catch (_) { return false; } }, stop: function () { var f = FX(); try { if (f && f.music) f.music.stop({ fadeMs: 500 }); } catch (_) {} } },
      drawn17: function (el, q, e, fin) { tall16(el); moreCue(el); if (fin && UI.bangL) UI.bangL.forEach(function (b) { if (b.id === UI.evHot) b.off = true; }); if (UI.evEl === el) focus17(el); }
    }));
  }
  function configEv() {
    if (!EV()) return; var CFG = configEv0(); EV().config(CFG); configEv7(CFG);
  }
  function configEv0() {
    return ({ content: function () { return C; }, run: function () { return save && save.run; }, sfx: sfx, rm: rm, speed: speed,
      choose: function (ch) { var x = doChoose(ch); if (x && x.ok) { UI.evDid = true; persist(); } return x; },
      head: function (spr, px) { return headHTML(spr === 'owner' ? 'owner' : spr, px); }, cover: function (c, o) { return coverHTML(c, Object.assign({ info: false, badge: false, frame: false, tag: tag7(c) }, o)); }, tagName: function (c) { return v8TagName(tag7(c)); },
      stars: function (c) { var r = save.run; return r && r.bag.indexOf(c.id) >= 0 ? luStarsHTML(r, c.id) : starsHTML(c, v7r(r, 'a3') ? { v7: true } : null); },
      cond: function (g) { return CD() ? CD().stk(g, { cls: 'in' }) + '<span class="cz">' + esc(CD().zh(g)) + '</span>' : ''; }, info: function (id) { sfx('tick'); info(id, { from: 'event' }); },
      sound: function () { var f = FX(); try { return !!(f && f.music && f.soundState && f.soundState() !== 'off' && soundOn()); } catch (_) { return false; } },
      music: { play: function (c) { var f = FX(); return f.music.play(c, { fadeMs: 300, exclusive: true, giveUpMs: 6000 }); }, stop: function () { var f = FX(); try { if (f && f.music) f.music.stop({ fadeMs: 500 }); } catch (_) {} } },
      drawn: function (el, e) { tall16(el); moreCue(el); if (e.st === 2 && UI.bangL) UI.bangL.forEach(function (b) { if (b.id === 'ev:' + e.i) b.off = true; }); if (UI.evEl === el) evFocus(el, e.i); }, close: function () { if (UI.evEl) { UI.evEl.remove(); syncFloat(); evShut(); } } });
  }
  // ---------------- v8 委託（dev/v8/SPEC.md §4、§6-4；施工筆記 dev/v8/build/NOTES-U2.md）
  //   存檔 save.v8＝{ told（聽過的那一件的鍵：「！」收掉、細條點了只講提示＋名字）, came（為那一件推門進來過：重畫不再推門）, lapse（過期那句講過的那一件） }；
  //   鍵＝seedKey#runNo#輪#目標（一件一個）。v8 關／沒有快照＝askNow() 一律 null（細條、「！」、聊天、確認一個都不出）
  function v8s() { if (!save.v8 || typeof save.v8 !== 'object' || Array.isArray(save.v8)) save.v8 = {}; return save.v8; }
  function askNow() { var r = save && save.run; if (!v8r(r, 'ask') || typeof E.askView !== 'function') return null; try { return ask12(r, E.askView(r, C)); } catch (e) { console.error(e); return null; } }
  // v12 S-10（C.shop12.ask）：新牌桌那一趟的委託。第三句拿掉「樂手」（開頭那個字可能是歌手也可能是團名）；老闆第一次那句、圈起來的那一條、「交給老闆會怎樣」那行都只在這裡。
  //   u12(k)＝C.shop12.ask 的字（不是新牌桌＝''，照舊走 C.v8.ui）
  function u12(r, k, o) { var U = r && r.v9 && C.shop12 && C.shop12.ask; return U && typeof U[k] === 'string' ? fill(U[k], o || {}) : ''; }
  function ask12(r, A) {
    var I = A && A.lines && r && r.v9 && C.shop12 && C.shop12.ask && C.shop12.ask.ini, t = I && I[A.who];
    if (t) A.lines = Object.assign({}, A.lines, { ini: fill(t, { ini: A.ini }) });
    return A;
  }
  function askKey(A) { var r = save && save.run; return A && r ? [r.seedKey, r.runNo, A.round, A.id].join('#') : ''; }
  function askOpen(A) { return !!(A && A.live && A.state === 'open'); }
  function askTold(A) { return !!A && v8s().told === askKey(A); }
  // 試聽（▶）：跟唱片資訊同一個播放器（FX().music）；在放這張＝停。回 true＝在放
  function askPlay(id, btn) {
    var f = FX(), c = card(id); if (!f || !f.music || !c || !c.previewUrl) return false;
    var cur = null; try { cur = f.music.current && f.music.current(); } catch (_) {}
    if (cur && cur.id === id && f.music.playing && f.music.playing()) { try { f.music.stop({ fadeMs: 600 }); } catch (e) { console.error(e); } return false; }
    if (!soundOn()) { try { if (f.unlockFromGesture) f.unlockFromGesture(true); } catch (_) {} }
    if (!soundOn()) return false;
    try { f.music.play(c, { fadeMs: 1500 }); } catch (e) { console.error(e); return false; }
    return true;
  }
  function askCanPlay(A) { var c = A && card(A.id), f = FX(), st = 'off'; try { st = f && f.soundState ? f.soundState() : 'off'; } catch (_) {} return !!(c && c.previewUrl && st !== 'off'); }
  // 聽過了（第三段出現；v8.6 Y3 起細條也是）：記著、「！」收掉
  function askToldMark(A) {
    var k = askKey(A); if (!k || v8s().told === k) return;
    v8s().told = k; persist();
    askSync();
    qsa('.v8ask', app()).forEach(function (b) { var t = qs('.tx', b), tx = askBarTx(A); if (t && tx) t.textContent = tx; if (tx) b.setAttribute('aria-label', tx + '・' + A.name); });   // v8.2 S1：細條跟著換成有箱子的那句
  }
  // 三段（規格 §4.2；每段等點）：v8.2 之前＝「我一直在找這張，你聽聽看。」＋▶（靜音跳過）→ 年代＋箱子 → 名字開頭；聽過＝提示那句帶 ▶ → 名字開頭（v8.2 改法見下）
  //   v8.2 S1（dev/v8/build/MAIN.md 第三輪；NOTES-E4／NOTES-U6）：由寬到窄＝試聽 ▶＋年代（靜音、沒有試聽＝openMute 只講年代，年代不能丟）→ 哪一箱 → 名字開頭；
  //   前兩段的鈕都寫「還有呢？」。聽過（told）照樣三段（年代在第一段，不能跳過）；「聽過」照舊記在講出哪一箱那一句
  //   v8.5 X8（VERIFY5 疑問 5；dev/v8/build/MAIN.md 第六輪；NOTES-U10）：點熟客聽的那一串（askChat）＝第三段（最後一段線索）出現才記「講過了」：
  //     第二段就走開、重新整理＝下次點他照樣講委託三段、「！」照掛。
  //   v8.6 Y3（rev6 K；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：細條那顆泡泡（askBarTap）也是第三段才記（原本第二段），細條換成有箱子那句的時機跟著到第三段（askToldMark 換字）
  //   v8.6 Y6（rev6 V）：每一段出現都記「這一件聽到了」（UI.askHeard＝這一件的鍵，記憶體）：v8FirstSay 看到就不講「熟客有事找你，點他看看」
  function askSegs(A) {
    var L = A.lines || {}, play = askCanPlay(A) ? A.id : null, k = askKey(A), out = [];
    var heard = function () { UI.askHeard = k; }, mark = function () { heard(); askToldMark(A); };
    out.push({ text: play ? L.open : (L.openMute || L.open), play: play, wait: true, moreText: L.more, onShow: heard });
    out.push({ text: L.hint, wait: true, moreText: L.more, onShow: heard });
    out.push({ text: L.ini, wait: true, onShow: mark });
    return out;
  }
  // 活店聊天（crowd.js host.chat 之前）：點的是帶委託的那位、這一件還開著＝委託三段。
  //   v8.3 T5（dev/v8/build/MAIN.md 第四輪；NOTES-U7）：這份存檔第一次點熟客的冷知識保證段還沒講＝委託三段先講（玩家是看到「！」才點他），保證段（hello 第 1 泡＋開場＋冷知識）接在後面。
  //     冷知識那張不在委託那幾句舉著（會被當成線索）：保證段第一泡（lift）才舉起來，chatEnd 照舊放下（crowd.js）。冷知識的字一個不動。
  //   v8.4 V1（dev/v8/build/MAIN.md 第五輪；NOTES-U9）：委託講過了（told）而保證段還沒講＝點他只講保證段（他的自我介紹、冷知識；crowdChatNow 原樣，從第一泡就舉著那張），
  //     不再接委託三段（委託三段在細條那顆泡泡，點細條照舊能再聽）。保證段講過了＝照舊委託三段（點幾次都講）。
  //   v8.4 V4（rev4 B1）：保證段「講過了」的記號（tv.first／said、認識他、這一趟講過那張）＝保證段第一泡真的出現才寫（crowdChatNow defer：commit 掛在那一泡的 onShow）；
  //     委託三段講完就走開（點箱子、點別人）、重新整理、離開＝沒寫，下一次第一次點熟客照樣保證講。原本的 askTvUndo（事後退回）拿掉
  //   v8.5 X1（VERIFY5 疑問 3／好玩度 4；dev/v8/build/MAIN.md 第六輪；NOTES-U10）：「！」一定先講委託：同一位也想找你切磋（UI.enc roam）而委託還沒講完（沒 told）＝委託段（與保證段）先講，
  //     切磋邀請（sparChat）不搶、排在後面那一下（講完第三段＝told，再點他＝切磋那句＋邀請面板）。委託講過了（told）：保證段也講過＝切磋那段先（委託點細條也聽得到）；保證段還沒講＝保證段先（V1），切磋在下一下。
  //     askChat 先問保證段用 crowdChatNow defer＝不叫 sparChat（不然會先把邀請面板叫出來、dare 用掉）。engine encOffer 不動。
  //   v8.5 X5（rev5 H）：V1 那條（told、只講保證段）最後一泡也補 wait:true，跟沒 told 那條一樣（?fast=1 照計時、但吃掉那一下）
  function askChat(who, info) {
    var A = askNow();
    if (!askOpen(A) || A.who !== who || info.busy || UI.screen !== 'night') return null;
    var told = askTold(A), guarP = tvOn() && R0(who) && save && !tvReg().first;
    // v8.5 X1（VERIFY5 疑問 3）：「！」一定先講委託。沒 told＝委託三段（＋保證段）先講、切磋邀請不搶（crowdChatNow defer 不叫 sparChat）；
    //   講到第三段（X8 記 told）、保證段也講過了，下一下才輪到切磋那段（同一位想找你切磋＝回 null，crowdChatNow 照舊先 sparChat）
    var roam = function () { var E0 = UI.enc; return !!(told && E0 && E0.who === who && E0.phase === 'roam'); };
    if (roam() && !guarP) return null;
    var segs = askSegs(A);
    var lastWait = function (bs) { var b = bs.slice(), k = b.length - 1; b[k] = Object.assign({}, b[k], { wait: true }); return b; };
    if (!guarP) return { bubbles: segs, cat: 'ask' };
    return Promise.resolve(UI.trivia ? null : loadTrivia()).then(function () { return crowdChatNow(who, info, { defer: true }); }).then(function (res) {
      if (res && res.hold && res.guar && res.bubbles && res.bubbles.length) {   // 保證段（第一泡出現才記）
        if (told) return Object.assign({}, res, { bubbles: lastWait(res.bubbles) });   // V1：委託講過了＝只講保證段（X5：最後一泡 wait）
        var b0 = Object.assign({}, res.bubbles[0], { lift: res.hold });         // 第一泡才舉起冷知識那張（onShow＝commit 照帶）
        // VERIFY4 B1：這一串前面每泡都等點；最後一泡（冷知識）也等點（.tapend 吃掉那一下），不然會點穿到店裡（v8.4 V3 起點人聊天的最後一泡本來就等點；這裡照留，?fast=1 也吃那一下）
        return { bubbles: lastWait(segs.concat([b0], res.bubbles.slice(1))), cat: res.cat };
      }
      if (roam()) return crowdChatNow(who, info);   // X1：委託講過了、沒排出保證段、他想找你切磋＝切磋那段
      return { bubbles: segs, cat: 'ask' };   // 沒排出保證段（這位沒有冷知識那張等）：crowdChatNow 挑的那段不講＝什麼都沒寫（defer），照舊委託三段
    }, function (e) { console.error(e); return { bubbles: segs, cat: 'ask' }; });
  }
  function R0(who) { return !!(C.regulars || {})[who]; }
  // 帶委託的熟客（crowd.js askWant）：來客畫面、這一件還開著＝他推門進來（這一件一次）、還沒聽過＝頭上「！」；其他＝收掉
  //   v8.6 Y9（VERIFY6 疑問 5；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：「為這一件進來過」（save.v8.came）只在聽過了（told）、或這一次開頁面他已經進來過（UI.askIn）時才算；
  //     委託開著、還沒 told、重新整理了＝這一位他可以再推門進來一次（save.v8.re＝鍵#第幾位：這一位重新整理後已經再進來過，再重新整理也不再推門），「！」不會掛在看不到的人頭上
  function askCame(A) {
    var k = askKey(A), V = v8s(), r = save.run; if (!k || V.came !== k) return false;
    return askTold(A) || UI.askIn === k || V.re === k + '#' + (r ? r.pos | 0 : 0);
  }
  function askInMark(k) {
    if (!k) return;
    var V = v8s(), r = save.run, again = V.came === k && UI.askIn !== k;
    UI.askIn = k;
    if (V.came !== k) { V.came = k; persist(); return; }
    if (again && r) { var re = k + '#' + (r.pos | 0); if (V.re !== re) { V.re = re; persist(); } }
  }
  function askSync() {
    if (!UI.crowdOk || !W.DipLabCrowd) return;
    var A = UI.screen === 'night' ? askNow() : null;
    if (UI.stageHost) UI.stageHost.classList.toggle('ask12', !!(save.run && save.run.v9));   // v12：熟客頭上那個「！」不用紅（紅＝硬蕊）
    if (askOpen(A)) crowdCall('askWant', A.who, askKey(A), { told: askTold(A), came: askCame(A) });
    else crowdCall('askWant', null);
  }
  // 來客畫面「下一位」上面那條細條（委託開著或買到還沒決定＝一直在；從一進來就佔著高度，不中途插入）
  function askBarHTML(r) {
    var A = askNow(); if (!A || !A.live) return '';
    var L = A.lines || {}, tx = askBarTx(A), n9 = !!(r && r.v9);
    return '<div class="v8askw"><button type="button" class="v8ask' + (A.state === 'got' ? ' got' : '') + (n9 ? ' n12' + (askRing() ? ' ring12' : '') : '') + '" data-a="v8ask" aria-label="' + esc(tx + '・' + A.name) + '">' +
      '<span class="tx">' + esc(tx) + '</span><span class="who">' + esc(A.name) + '</span></button></div>';
  }
  // v8.2 S1（NOTES-E4／NOTES-U6）：細條還沒聽到哪一箱＝bar0「委託：70 年代的唱片」；聽到了（told）或已經買到＝bar「委託：70 年代的爵士」
  function askBarTx(A) {
    var L = (A && A.lines) || {}, g = A && A.state === 'got' ? u12(save && save.run, 'got', { name: A.name }) : '';   // v12：買到了＝寫下一步要做什麼
    return g || (A && (A.state === 'got' || askTold(A)) ? L.bar : (L.bar0 || L.bar));
  }
  // v12 S-10：老闆說「點下面那條」＝那一條圈起來，圈到你第一次點它為止（一份存檔一次；重新整理還在）
  function askRing() { return !!(save && save.seen && save.seen.v8ask && !v8s().tap12); }
  function askRingOff() { if (v8s().tap12) return; v8s().tap12 = 1; persist(); qsa('.v8ask.ring12', app()).forEach(function (b) { b.classList.remove('ring12'); }); }
  // 矮螢幕（375×548 這種：鏡頭已經縮到 night 的 minH 290、倍率 70% 底）面板多一條細條就把底欄擠出畫面（#app overflow:hidden＝底欄被裁掉）：
  //   量一下「頂欄 32＋舞台（照這個面板高算）＋面板」放不放得下；放不下＝細條收成「下一位」左邊一格（紅色「！」＋熟客名字，同一個點法，整段文字在 aria-label 與小泡泡裡），不多佔高度
  //   nightFits＝來客畫面這一塊現在擺不擺得下（量不到＝當作擺得下）
  function nightFits(box) {
    var st = UI.stage; if (!st || typeof st.camCssH !== 'function') return true;
    var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight, nat = naturalH(box), sh = 0;
    try { sh = st.camCssH(box.mini20 ? 'night' : 'night0', { screen: 'map', panelMin: Math.max(170, Math.ceil(nat + 6)) }); } catch (e) { console.error(e); return true; }
    return !(sh > 0) || 32 + sh + nat <= vh + 0.5;
  }
  function askFit(box) {
    var w = qs('.v8askw', box), go = qs('[data-a=go]', box); if (!w || !go || nightFits(box)) return;
    var row = el('div', 'v8gorow'); go.parentNode.insertBefore(row, go); row.appendChild(w); row.appendChild(go); w.classList.add('cmp');
  }
  // v168 下面那一條右邊的「！」（店主 2026-12-28「右下角驚嘆號可以點擊後列出所有支線事件」）：現在店裡做得到的全部列出來，不管那件有沒有冒泡泡；點一格＝去做那一件（跟點店裡那個東西同一條路 onStageAction）
  //   [{ go 動作, pic 圖示鍵, spr 小人, t 名字 }]；先後＝人託的、補給、這一位的小事、留下來的人、其他一直在店裡的
  function sideList(r) {
    var L = [], U = (V20() || {}).side || {}, U16 = V16U('ev') || {}, live = evLive(r), add = function (go, pic, t, spr) { if (t) L.push({ go: go, pic: pic, t: t, spr: spr }); }, A = askNow();
    if (A && A.live && (A.state === 'got' || askOpen(A))) add('ask', 'ask', askBarTx(A) || U.ask);
    if (!live) return L;
    try {
      if (v17r(r, 'sup')) E.supOf(r, C).forEach(function (e) { if (e.st !== 2) add('x17:sup:' + e.i, e.k, V17U('sup.' + e.k + '.t')); });
      evList(r).forEach(function (e) { add('ev:' + e.i, 'ev' + e.k, e.k === 'odd' ? U.odd : evTitle(e)); });
      if (v17r(r, 'stay')) E.stayOf(r, C).forEach(function (e, j) { var en = C.enemies[e.id] || {}; if (j < 4 && e.st !== 2) add('x17:stay:' + e.i, e.k, en.name, enemySpr(en)); });
      var M = v17r(r, 'cat') ? E.catOf(r) : null, K = v17r(r, 'lock') ? E.lockOf(r) : null, T = v17r(r, 'tri') ? E.triOf(r, C) : null, W0 = E.wallOf ? E.wallOf(r) : null, B = blindNow(), n = washN(r), X = x21Now(r), g, p;
      if (M && (M.gift || (!M.mad && (!M.did.brush || !M.did.pet || (!M.did.can && M.ok))))) add('x17:cat', 'cat', M.gift ? U.gift : V17U('cat.t'));
      if (K && !K.open) add('x17:lock', 'lock', V17U('lock.t'));
      if (T && !T.got && T.can) add('x17:tri', 'tri', V17U('tri.t'));
      if (B && !B.poor) add('bin:new', 'blind', U16.blind);
      if (W0 && W0.list.some(function (x) { return !x.sold; }) && r.money >= W0.price) add('bin:picks', 'wall', U16.wall);
      if (X) {
        g = E.singlesOf(r, C); if (g && g.on == null && g.L.some(function (x) { return !x.st && r.money >= x.price; })) add('x21:rack', 'single7', C.v21.ui.rack.t);
        g = E.benchOf(r, C); if (n || (g && ['sleeve', 'flat'].some(function (q) { var y = g[q]; return y && !y.done && y.ids.length && r.money >= y.price; }))) add('x21:bench', 'wash', C.v21.ui.bench.t);
        g = E.capsOf(r, C); if (g && g.can) add('x21:caps', 'caps', C.v21.ui.caps.t);
      } else if (n) add('ev-wash', 'wash', U16.last);
      p = plantOn() ? plantPeek() : null; if (p && plantOpen(p, plantCfg()) && !p.pend) { if (PLC().canWater(p)) add('plant', 'plant', U.plant); else if (PLC().canSplit(p)) add('plant', 'plant', U.split); }
    } catch (e) { console.error(e); }
    return L;
  }
  function sideHTML(r) {
    return '<h4>' + esc(((V20() || {}).side || {}).t || '') + '</h4><div class="sl">' + sideList(r).map(function (x) {
      return '<button type="button" data-a="sgo" data-go="' + esc(x.go) + '"><span class="ic">' + (x.spr ? headHTML(x.spr, 48) : W.DipLabIcons ? W.DipLabIcons.svg(W.DipLabIcons.has(x.pic) ? x.pic : 'mark') : '') + '</span><b>' + esc(x.t) + '</b></button>'; }).join('') + '</div>';
  }
  function sideGo(box, r, go) {
    if (go !== 'ask') { box.side20(false); onStageAction(go); return; }
    var A = askNow(); if (A && A.state === 'got') { box.side20(false); askBarTap(r, qs('.v8ask', box)); return; }
    box.mini20(true); var b = qs('.v8ask', box); if (b && !qs('.v8pop', box)) askBarTap(r, b);   // 委託：拉開那一塊，他說的話照舊冒在那一條上面
  }
  // v160 下面那一條：點開／收起。開著時點店裡別的地方＝收起（那一下照樣算）
  function nightMini(box) {
    var bt = qs('.nmini', box), nb = qs('#nbox', box), sb = qs('#sbox', box), sq = qs('.nq', box); if (!bt || !nb) return;
    var one = function (b, p, on) { if (!b || !p) return; p.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.classList.toggle('on', on); };
    var set = function (on, side) { one(bt, nb, on && !side); if (on && side) sb.innerHTML = sideHTML(save.run); one(sq, sb, on && !!side); UI.panel.classList.toggle('n20', on); };   // 兩塊一次只開一塊
    box.mini20 = function (on) { set(on == null ? nb.hidden : !!on); };
    box.side20 = function (on) { set(on == null ? sb.hidden : !!on, true); };
    var out = function (e) { if ((nb.hidden && sb.hidden) || !e.target || !e.target.closest || e.target.closest('.nbox,.nmini,.nq,.lb-sheet,.lb-modal,#modal')) return; set(false); };
    var esc20 = function (e) { if (e.key === 'Escape' && !(nb.hidden && sb.hidden) && !qs('.lb-sheet', app())) { var f = sb.hidden ? bt : sq; set(false); f.focus(); } };
    D.addEventListener('pointerdown', out, true); D.addEventListener('keydown', esc20);
    UI.offs.push(function () { D.removeEventListener('pointerdown', out, true); D.removeEventListener('keydown', esc20); UI.panel.classList.remove('n20'); });
  }
  // 點細條：買到還沒決定＝重開那一箱的抽屜、直接回到確認；開著＝細條上面一個小泡泡照三段講（v8.2 S1：聽過也照樣三段，▶ 在第一段）。每段等點，點外面＝收
  function askBarTap(r, btn) {
    var A = askNow(); if (!A || !A.live) return;
    sfx('tick'); if (r && r.v9) askRingOff();
    if (A.state === 'got') { econCall('openAsk'); return; }
    if (!askOpen(A)) return;
    var w = btn.parentNode; if (!w) return;
    var old = qs('.v8pop', w); if (old) { old.remove(); return; }
    var segs = askSegs(A), i = 0;
    var pop = D.createElement('div'); pop.className = 'v8pop'; pop.setAttribute('role', 'status'); pop.setAttribute('aria-live', 'polite'); pop.tabIndex = 0;
    var off = function () { D.removeEventListener('pointerdown', outside, true); };
    var close = function () { off(); if (pop.parentNode) pop.remove(); };
    var outside = function (e) { if (!pop.isConnected) return off(); if (pop.contains(e.target) || (btn.contains && btn.contains(e.target))) return; close(); };
    var why = u12(r, 'why', { tag: A.tagZh });                        // v12 S-10：找到了會怎樣（退錢、換一張），每一段下面都寫
    var show = function () {
      var b = segs[i], more = i < segs.length - 1;
      pop.innerHTML = '<span class="who">' + esc(A.name) + '</span><span class="tx">' + esc(b.text) + '</span>' +
        (b.play ? '<button type="button" class="pl" aria-label="播放試聽" aria-pressed="false"></button>' : '') + (why ? '<span class="wy12">' + esc(why).replace(/[^。]+。/g, '<i>$&</i>') + '</span>' : '') +
        '<span class="nx" aria-hidden="true">' + esc(more ? (b.moreText ? b.moreText + ' ▼' : '▼') : '') + '</span>';
      if (typeof b.onShow === 'function') b.onShow();
    };
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
      var pl = e.target.closest && e.target.closest('.pl');
      if (pl) { var on = askPlay(segs[i].play, pl); pl.classList.toggle('on', on); pl.setAttribute('aria-pressed', String(on)); pl.setAttribute('aria-label', on ? '停止試聽' : '播放試聽'); return; }
      if (i < segs.length - 1) { i++; sfx('tick'); show(); } else close();
    });
    show(); w.appendChild(pop);
    D.addEventListener('pointerdown', outside, true); UI.offs.push(close);
  }
  // 過期那句（規格 §4.1「下一輪開始前沒交＝他說一句就算了」）：下一次來客畫面一則吐司（這一件一次）
  function askLapse(r) {
    var A = askNow(); if (!A || A.state !== 'gone' || UI.auto) return null;
    var k = askKey(A); if (!k || v8s().lapse === k) return null;
    return function () { v8s().lapse = k; persist(); toast(A.name + '：' + (A.lines || {}).lapse, 'long'); return true; };
  }
  // ---------------- v8.2 S3（dev/v8/build/MAIN.md 第三輪；施工筆記 dev/v8/build/NOTES-U6.md）：一位只排一則「第一次」的話
  //   每到一位（run.pos；那一位之前的市集也算這一位），店內吐司教學、老闆第一次那句、市集進場那句、小提示（再加老闆「今天幫你留了一張」那句）最多講一則；
  //   其他這一位不講、不記看過＝順延到下一位。同一位有好幾則想講＝照 F1_PRI 挑最前面那則（跟這一位能做的事有關的先講：第一晚先教怎麼玩、第一次市集先講市集、
  //   盲選、委託、上場列……；一般的教學與通知排後面）。盲選排在委託前面：盲選那兩包只擺這一位（下一位不一定有），委託整輪都在（MAIN S3「有盲選的那位先講盲選」）。講的話照舊等點（不動）。
  //   只在這一趟有 v8 快照時生效（?v8=0、沒有快照的舊一趟＝照舊：每一則各自的時機）；自動打本來就不出。
  //   挑王牌（第 1 位開打前那句＋面板，save.seen.apexPick）、帶一件（carryFlow）是要你做選擇的面板，不算在這裡；戰利品、升級、對決裡的第一次在別的畫面，也不算。
  //   UI.f1＝{ key（這一趟#第幾位）, k（這一位排到的那則）, said（講出來了）, mk：市集畫面那一格（同樣的 {k, said}） }：同一位重畫（關抽屜、市集收攤回來）照同一份
  //   v8.3（dev/v8/build/MAIN.md 第四輪 T3、T4、T7；施工筆記 dev/v8/build/NOTES-U8.md）：
  //   T3 市集是另一個畫面：市集那句（mkHint）用自己的格（runTag#pos#mk），不佔同一位來客畫面那一格；上場那句（lineup）排在盲選、委託前面（第 2 輪的新規則在用到之前講：
  //     換輪那一位來客畫面講它；新貨那則 lotAll 照優先序順延）。
  //   T4 流派還鎖著那則（unlockHint）第 1 輪打倒傳說藏家之前任何空著的那一位都能講：排在櫃檯提示前面（它有期限、櫃檯提示沒有）；第 1 輪最後一位（傳說藏家那一位）＝最後一次機會，
  //     只讓第一晚教學（新玩家第一趟一定聽得到）。
  //   T7 講出來的那則存進存檔（save.v8.f1＝{ 格的鍵: 那則 }；只留這一位那兩格，別的位、舊的一趟一換位就清掉；舊存檔沒有＝空）：同一位重新整理不會再講另一則（同一則沒看完可以再講）
  var F1_PRI = ['night', 'mkHint', 'hpCarry', 'hpLow', 'lineup', 'v8blind', 'v8ask', 'unlockHint', 'counterSell', 'aceSwap', 'lotHint', 'lotAll', 'crowdIntro', 'expertIntro', 'dailyNew'];
  // v143 S-11（新牌桌）：再排進來的幾則——傳說藏家那句只有那一位能講、剛解鎖的派只有第 1 位開打前能換＝排最前；第二張王牌在上場、盲選前面；蓋章那句最不急
  F1_PRI.splice(2, 0, 'bossSay', 'tierNew'); F1_PRI.splice(F1_PRI.indexOf('lineup'), 0, 'ace2'); F1_PRI.splice(F1_PRI.indexOf('dailyNew'), 0, 'profSay');
  // 片況（2026-12-24）：快壞的那張下一場就可能沒了＝最急；幫你找回來的只擺這一輪、第一位就要知道 → 這兩則排在第一晚、市集那兩則後面，藏家、聲望那幾句前面。
  //   第一次有雜音晚一位沒關係：排在聲望那兩句後面、其他新東西前面
  F1_PRI.splice(2, 0, 'condFound', 'condLast'); F1_PRI.splice(F1_PRI.indexOf('hpLow') + 1, 0, 'condNoise');
  function f1On(r) { return !!r && r === save.run && !UI.auto && !UI.tutReplay && ['tag', 'blind', 'ask', 'doc', 'loot'].some(function (k) { return v8r(r, k); }); }
  function f1Rank(r, k) { return k === 'unlockHint' && r && r.round === 1 && r.idx === E.TRIAL.classes.length - 1 ? 0.5 : F1_PRI.indexOf(k); }   // T4：傳說藏家那一位＝流派那則只讓第一晚
  function f1Mem() { var V = v8s(); if (!V.f1 || typeof V.f1 !== 'object' || Array.isArray(V.f1)) V.f1 = {}; return V.f1; }
  function f1Of(r, k) {
    var key = runTag(r) + '#' + (r.pos | 0);
    if (!UI.f1 || UI.f1.key !== key) {
      var M = f1Mem(), got = function (x) { var v = M[x]; return typeof v === 'string' && F1_PRI.indexOf(v) >= 0 ? v : null; }, g0 = got(key), gm = got(key + '#mk');
      Object.keys(M).forEach(function (x) { if (x !== key && x !== key + '#mk') delete M[x]; });   // T7：只留這一位那兩格（舊的一趟、前面幾位一換位就清）
      UI.f1 = { key: key, k: g0, said: !!g0, mk: { key: key + '#mk', k: gm, said: !!gm } };
    }
    return k === 'mkHint' ? UI.f1.mk : UI.f1;
  }
  // 這一位想講 k（一進來客畫面／市集就報）：還沒講出任何一則時，優先序比較前面的佔位
  function f1Want(r, k) { if (hush(k) || !f1On(r)) return; var F = f1Of(r, k); if (F.said) return; if (F.k == null || f1Rank(r, k) < f1Rank(r, F.k)) F.k = k; }
  // 輪不輪得到 k：沒開＝一律可以；這一位還沒講、而且沒人佔位、就是佔位的那則、或比佔位的那則優先（沒事先報名的熟客介紹也排得過今天留的那張）＝可以；
  //   這一格講過的就是 k（重新整理時那則還沒看完、沒記看過）＝可以再講（各則自己的看過記號擋重複）。f1Take＝可以就記成這一位講了（T7：存檔）
  function f1Can(r, k) { if (hush(k)) return false; if (!f1On(r)) return true; var F = f1Of(r, k); return F.k === k || (!F.said && (F.k == null || f1Rank(r, k) < f1Rank(r, F.k))); }
  function f1Take(r, k) {
    if (hush(k)) return false; if (!f1On(r)) return true; if (!f1Can(r, k)) return false;
    var F = f1Of(r, k), M = f1Mem(); F.k = k; F.said = true;
    if (M[F.key] !== k) { M[F.key] = k; persist(); }
    return true;
  }
  // ---- v143 S-11「一次一件新事」（只有新牌桌；C.flow.ui）：回到店裡，老闆這一位最多講一句，等吐司、別人的話、面板都收了才開口，真玩家點掉才收；
  //   盆栽小卡（plantGrowWait）等老闆講完、點掉才跳；走到唱盤台的客人、店內通知本來就等老闆（UI.oSayTill）。沒輪到的不記看過，下一位再說
  function flowItems(r) {
    var L = [], sn = save.seen, t2 = sn.ace2Say, cur = E.roundGuests(r, C)[r.idx | 0] || {}, nw = sn.tierNew, W0 = E.wcCfg(C) || {};
    // 片況（2026-12-24）：第一次有快壞的、第一次有雜音的（一輩子各一次）、這一輪幫你找回來的。逛得了店才講（點他、點特價區都要點得到）；late＝掛滿 1.8 秒才算講過（flowNight）
    //   叫你洗的那張要洗得動；快壞了又洗不動的＝照實講「也洗不動了」（兩句分開記：condSpent 講過，以後真的洗得動那張還是會講 condLast）；找回來那張旁邊放小封面，點封面＝開特價區；已經買走了＝不講
    var K = condK(r), kPick = function (last) { var L = K && E.canShop(r) ? K.dirty(r).list.filter(function (y) { return !!y.last === last && !(tly15(r) && r.tally && r.tally.row === y.id); }) : []; return L.filter(function (y) { return !y.spent; })[0] || (last && L[0]) || null; }, kKey = function () { return (kPick(true) || {}).spent ? 'condSpent' : 'condLast'; }, kDirty = function (last) {
      var x = kPick(last); if (!x) return '';
      var w = E.effCard(C, r, x.id), n = w && w.cnd ? w.cnd.n | 0 : 1;   // n 0＝最高只有 1 星，沒星可少
      return K.say(last ? (x.spent ? 'fairSpent' : 'fair') : n > 0 ? 'noisy' : 'noisy0', { album: albTx(card(x.id)) });
    };
    var fd = K && E.canShop(r) ? K.news('found', r) : null, fdOn = function () { return E.canShop(r) && (r.shop.bargain || []).indexOf(fd.id) >= 0; };
    if (kPick(true) && !sn[kKey()]) L.push({ k: 'condLast', late: true, text: function () { return sn[kKey()] ? '' : kDirty(true); }, done: function () { sn[kKey()] = true; } });
    if (fd && !fdOn()) { E.condSeen(r, 'found'); persist(); }
    else if (fd) L.push({ k: 'condFound', late: true, cover: fd.id, sub: K.ui('foundGo'), text: function () { return fdOn() ? K.say('found', { album: albTx(card(fd.id)) }) : ''; }, done: function () { E.condSeen(r, 'found'); },
      go: function () { E.condSeen(r, 'found'); persist(); econCall('openBargain'); } });
    if (!sn.condNoise && kDirty(false)) L.push({ k: 'condNoise', late: true, text: function () { return kDirty(false); }, done: function () { sn.condNoise = true; }, tap: counterWash });
    if (cur.cls === 'boss' && !sn.bossSay && bossTop(r) > 0 && W0.chest && W0.chest.on && !(E.againOf && E.againOf(r))) L.push({ k: 'bossSay', text: function () { return FLU('bossSay', { n: bossTop(r) }); }, done: function () { sn.bossSay = true; } });
    // 剛解鎖的派（bossDownFlow 記的 tierNew）：下一趟第 1 位開打前講一次；已經換過去、這次換不了＝不講
    if (nw && E.canSwitchAce(r, C)) {
      if (r.ace === nw || choicesOf(r).tiers.indexOf(nw) < 0) { delete sn.tierNew; persist(); }
      else L.push({ k: 'tierNew', text: function () { return r.ace !== nw && E.canSwitchAce(r, C) ? FLU('tierSay', { name: tierVars(nw).title }) : ''; }, done: function () { delete sn.tierNew; sn.aceSwap = true; } });
    } else if (sn.night && !sn.aceSwap && E.canSwitchAce(r, C) && canSwapAny(r)) L.push({ k: 'aceSwap', text: function () { return E.canSwitchAce(r, C) && canSwapAny(r) && !sn.aceSwap ? FLU('swapSay') : ''; }, done: function () { sn.aceSwap = true; } });
    // 同一派的第二張王牌（用過王牌又打贏 need2 場）：先收進唱片櫃；老闆說的時候旁邊放那張的小封面，點封面＝「帶哪一張？」
    if (t2) {
      var id2 = ace2nd(t2);
      if (!id2) { delete sn.ace2Say; persist(); }
      else { shelfAdd(id2); shelfOwn(id2, 'gift'); persist(); L.push({ k: 'ace2', cover: id2, text: function () { return FLU('ace2Say', { album: albTx(card(id2)) }); }, done: function () { delete sn.ace2Say; } }); }
    }
    // 拿去櫃檯賣給老闆（背包長到 BAG_HINT_AT 張）：同時把櫃檯描框；這一次來客畫面點櫃檯直接開「賣給老闆」（UI.sellNudge）
    if (sn.night && !sn.counterSell && E.canShop(r) && r.bag.length >= BAG_HINT_AT) L.push({ k: 'counterSell', text: function () { return !sn.counterSell && E.canShop(r) && r.bag.length >= BAG_HINT_AT ? FLU('sellSay') : ''; },
      done: function () { sn.counterSell = true; UI.sellNudge = r; stg('highlight', [{ ids: ['counter'] }]); later(function () { if (UI.screen === 'night' && !qs('.ec-drawer', app())) stg('highlight', []); }, 2600); } });
    if (sn.profSay) L.push({ k: 'profSay', text: function () { return FLU('profSay', { name: tierVars(sn.profSay).title }); }, done: function () { delete sn.profSay; } });
    return L;
  }
  function flowNight(r, off) {
    UI.nightAt = Date.now(); if (UI.auto || !flowT('bossSay')) return;
    var L = flowItems(r); if (off || !L.length) return;
    L.forEach(function (x) { f1Want(r, x.k); });
    var calm = 0, iv = setInterval(function () {
      if (UI.screen !== 'night' || save.run !== r) return clearInterval(iv);
      var x = L.filter(function (y) { return f1Can(r, y.k); })[0]; if (!x) return clearInterval(iv);
      if (!UI.oSayEl) UI.oSayTill = Math.max(UI.oSayTill || 0, Date.now() + 700);    // 先佔住：走到唱盤台的客人、店內通知等老闆講完
      if (plantLoud() || UI.plantPop) { calm = 0; return; }
      if (++calm < 2) return;
      clearInterval(iv); var tx = x.text(); if (!tx || !f1Take(r, x.k)) { UI.oSayTill = 0; return; }
      if (!x.late) { x.done(); persist(); }
      stg('emote', 'o', 'excl', 2200); var bub = stageSay('o', tx, 'owner', sayMs(tx)); if (bub && x.cover) sayCover(bub, x.cover, x); else if (bub) saySplit(bub, x.late);
      if (x.late) { var L9 = UI.late9 = UI.late9 || {}, k9 = x.k + (x.cover || ''), hear = function () { if (x.h9 || save.run !== r) return; x.h9 = true; x.done(); persist(); };
        L9[k9] = (L9[k9] | 0) + 1; if (L9[k9] > 1) hear();                                      // 第二次講＝講過了（不會每一位都重講）
        if (bub) bub.addEventListener('click', function () { setTimeout(function () { if (bub.isConnected) return; hear(); if (x.tap && UI.screen === 'night' && save.run === r && !UI.going && !UI.modal && !UI.page && !qs('.ec-drawer,.lb-sheet.float', app())) x.tap(); }, 0); }, true); }   // 玩家點這個泡泡（或旁邊那張封面）收掉的＝看過了（shop.js 前 0.6 秒的點不收）
      if (x.late) setTimeout(function () { if (save.run === r && (!bub || bub.isConnected)) hear(); }, FAST ? 0 : 1800);   // 片況（2026-12-24）：剛開口就走開、重新整理＝還沒聽到，下一位再講一次（同 v12ShopSay 的 told）
    }, 200);
    UI.offs.push(function () { clearInterval(iv); });
  }
  // 兩句話的泡泡：放不下一行就整句換行（不要「…木箱給／你挑。」）。字一個不變，只包一層
  //   片況（2026-12-24）：phr＝逗號也算一段（「《Ege Bamyasi》有／雜音了」→「…有雜音了，／少 1 星。…」）；片名裡的逗號不算
  function saySplit(bub, phr) {
    var tx = bub.textContent, L = tx.match(phr ? /(?:《[^》]*》|[^。，])+[。，]?/g : /[^。]+。?/g) || []; if (L.length < 2) return;
    bub.innerHTML = L.map(function (t) { return '<span class="sy">' + esc(t) + '</span>'; }).join('');
  }
  // 老闆那句旁邊的小封面（第二張王牌）：點封面＝收掉泡泡、開「帶哪一張？」；點別的地方照舊收掉泡泡
  //   片況（2026-12-24）找回來那張：o＝{ sub 封面旁的小字, go 點封面做什麼 }；沒給＝第二張王牌那一套
  function sayCover(bub, id, o) {
    var c = card(id), at = Date.now(), sub = o && o.sub || FLU('ace2Sub'); if (!c) return;
    var tx = bub.textContent, b = el('button', 'say-cv', coverHTML(c, { size: 46, badge: false }));
    bub.textContent = ''; bub.classList.add('hascv'); b.type = 'button'; b.setAttribute('aria-label', sub + '：' + c.album);
    var t = el('span', 'say-tx', '<span></span><small>' + esc(sub) + '</small>'); t.firstChild.textContent = tx; saySplit(t.firstChild, o && o.late);
    bub.appendChild(b); bub.appendChild(t);
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault(); if (Date.now() - at < 400 || UI.going) return;
      sfx('select'); stg('say', 'o', null); if (o && o.go) o.go(); else apexSwapFlow(false);
    });
  }
  // 盆栽小卡先等：店裡還有人在講話，或這一位排了一則還沒開口（最多等 12 秒）
  function flowHold(r) {
    if (!flowT('bossSay')) return false;
    if (plantLoud()) return true;
    if (!f1On(r) || Date.now() - (UI.nightAt || 0) > 12000) return false;
    var F = f1Of(r, 'plant'); return !!(F && F.k != null && !F.said && !f1Note(F.k));
  }
  // 走店內通知（shopNotes）的三則：要等客人開場那句被點掉才出＝盆栽不跟著等（它們自己會等小卡、老闆那句收掉）
  function f1Note(k) { return k === 'dailyNew' || k === 'lotAll' || k === 'lotHint'; }
  // 盲選、委託的第一次（規格 §6-5；每種一輩子一次）：舞台上老闆那句泡泡（不擋操作；到你做下一個動作〔#app 任何一下〕才收、才記看過；同 v7BacksSay 的做法）。
  //   一次來客畫面最多一則（v8.2 S3 起盲選先：盲選只擺這一位、委託整輪都在；之前是委託先）；老闆別的話、吐司、小提示、面板、抽屜、聊天在的時候先等（安靜 0.6 秒才說）。自動打、序章那場不出
  var V8_WAIT_OK = 1500;   // v8.1 R4：客人／熟客等點的那句在畫面上滿這麼久（毫秒）就不擋老闆第一次那句
  function v8FirstSay(r) {
    if (UI.auto || !save.seen) return;
    var B = v8r(r, 'blind') && E.blindView ? E.blindView(r, C) : null, A = askNow();
    var k = B && !B.bought && B.why !== 'notNow' && !save.seen.v8blind ? 'v8blind' : askOpen(A) && !save.seen.v8ask ? 'v8ask' : null;   // v8.2 S3：盲選先（見 F1_PRI）
    var tx = k ? V8U(k === 'v8ask' ? 'ownerAsk' : 'ownerBlind') : ''; if (!tx) return;
    var n12 = k === 'v8ask' && u12(r, 'owner') ? qs('.v8ask', app()) : null;   // v12 S-10：老闆叫你點下面那條（那一條同時圈起來；矮螢幕那條收成一格＝「那格」），不用等熟客進門
    if (n12) tx = u12(r, n12.closest('.v8askw.cmp') ? 'ownerCmp' : 'owner');
    f1Want(r, k); if (!f1Can(r, k)) return;                       // v8.2 S3：這一位已經排了優先的那則（第一晚、市集…）＝這句順延到下一位
    var quietAt = 0, st = { up: false, done: false };
    // v8.1 R4（dev/v8/build/MAIN.md 第二輪；NOTES-U4）：客人／熟客等點的那句（.ds-say.wait、熟客聊天的等點泡泡）在畫面上滿 V8_WAIT_OK 毫秒＝不再擋這一句
    //   （老闆那句出在他自己頭上，跟客人那句、熟客頭上的「！」不疊：shop.css／stage 的位置）。還不到＝照舊算忙。老闆自己別的話（等點的也是）照舊擋：同一個人，換掉就看不到了。
    //   「在畫面上多久」從這裡第一次看到它算起（每 300 ms 看一次）；?fast=1、自動打本來就沒有等點的泡泡
    var seenAt = function (key, el) { var now = Date.now(); if (el) { if (!el.__v8at) el.__v8at = now; return now - el.__v8at; } if (st.ck !== key) { st.ck = key; st.ckAt = now; } return now - st.ckAt; };
    var guestWait = function () {   // 回 true＝還有一句「還不到時間」的客人／熟客等點泡泡
      var now = Date.now(), young = false;
      qsa('.ds-say.wait:not(.owner)', UI.stageHost || D).forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && seenAt(null, e) < V8_WAIT_OK) young = true; });
      if ((UI.fSayOpen || 0) > now && !(UI.fSayEl && UI.fSayEl.isConnected && seenAt(null, UI.fSayEl) >= V8_WAIT_OK)) young = true;   // 客人那句還開著（fSayOpen）：那個泡泡要滿時間
      var cs = crowdCall('chatState');
      if (cs && (+crowdCall('chatTill') || 0) > now && !(cs.wait && cs.id !== 'o' && seenAt(cs.id + '#' + cs.i + '#' + cs.text) >= V8_WAIT_OK)) young = true;   // 熟客聊天：計時的照舊等它講完；等點的滿時間就不擋（老闆的不算）
      return young;
    };
    var busy = function () {
      // v8.1 驗證（VERIFY2 B5）：guestWait 先量，客人那句「在畫面上多久」從它出現就開始算；放在後面會被吐司、面板那幾條短路掉，
      //   吐司收掉之後才開始數 1.5 秒（實測第 2 位：吐司 3 秒收、客人那句 1.5 秒就在，老闆那句拖到 5.6 秒）
      var gw = guestWait(), tt = D.getElementById('tut'), ci = CI(), X = econ();
      return UI.going || UI.modal || UI.page || v12SayDue() || (tt && /\bon\b/.test(tt.className)) || (ci && ci.isOpen()) || (X && X.isOpen && X.isOpen()) || qs('.lb-sheet', app()) || qs('.lb-toast:not(.out)', app()) ||
        (UI.fSayTill || 0) > Date.now() || gw || (UI.oSayEl && (UI.oSayTill || 0) > Date.now()) || !!qs('.v8pop', app()) || askAway() ||
        !!(UI.stageHost && qs('.ds-say.owner:not(.v8s)', UI.stageHost));   // 舞台上老闆別的話（不一定走 stageSay，例：測試直接 stage.say；等點的也是）還在＝先等，不要把它換掉
    };
    var askAway = function () { if (k !== 'v8ask' || n12) return false; var cs = crowdCall('state'); return !!(cs && cs.mode === 'live' && cs.ask && !cs.ask.done); };   // 「點他看看」：他推門進來了才說
    var down = function () { finish(); };
    var finish = function () {
      if (st.done) return; st.done = true; clearInterval(iv); D.removeEventListener('pointerdown', down, true);
      if (st.up) { st.up = false; if (UI.oSayEl === st.el) { UI.oSayEl = null; UI.oSayTill = 0; } stg('say', 'o', null); }
    };
    var iv = setInterval(function () {
      if (UI.screen !== 'night' || save.run !== r || save.seen[k]) return finish();
      if (busy()) { quietAt = 0; return; }
      if (!quietAt) { quietAt = Date.now(); return; }
      if (Date.now() - quietAt < 600) return;
      // 等安靜的時候玩家可能自己先做了（第 5 棒驗證 B1：聊完委託／買了盲選才說「點他看看」「有一包盲選」）：說之前再看一次。
      //   自己做過了＝記成看過、不說；那件不在了（委託過期、這一包收回）＝這一次不說
      //   這一趟早先已經買過盲選／買到過委託那張（上一位買完馬上按「下一位」，沒等到安靜）也算做過
      var A2 = k === 'v8ask' ? askNow() : null, B2 = k === 'v8blind' && E.blindView ? E.blindView(r, C) : null, VS = (r.stats && r.stats.v8) || {};
      //   v8.6 Y6（rev6 V；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：委託那一件已經聽到任何一段（UI.askHeard，記憶體）、或正在跟帶委託那位聊（聊天還沒出第一泡也算）＝做過了
      //     （X8 把 told 延到第三段之後，聽第一、二段時老闆會冒「點他看看」；第一段那個既有情況一起收）
      var cs2 = k === 'v8ask' && A2 ? crowdCall('chatState') : null;
      var did = k === 'v8ask' ? !!(A2 && (askTold(A2) || UI.askHeard === askKey(A2) || (cs2 && cs2.who === A2.who) || (A2.state !== 'open' && A2.state !== 'gone'))) || (VS.askGot | 0) > 0 : !!(B2 && B2.bought) || (VS.blind | 0) > 0;
      if (did || (k === 'v8ask' ? !askOpen(A2) : !B2 || B2.why === 'notNow')) { if (did) { save.seen[k] = true; persist(); } return finish(); }
      if (!f1Take(r, k)) return finish();                         // v8.2 S3：同一位別則先講了（不記看過，下一位再說）
      clearInterval(iv);
      st.el = stg('say', 'o', tx, { tone: 'owner v8s', ms: 0 }); st.up = true;
      UI.oSayEl = st.el; UI.oSayTill = Date.now() + SAY_OPEN;          // 別人的老闆話先等這一句
      save.seen[k] = true; persist();
      if (n12) qsa('.v8ask.n12', app()).forEach(function (b) { b.classList.toggle('ring12', askRing()); });
      D.addEventListener('pointerdown', down, true);
    }, 300);
    UI.offs.push(finish);
  }
  // v12 S-01、S-02：打贏回到店裡，老闆當場講的話（只有新牌桌的一趟；自動打、序章不出；真玩家點了才收，同 v8FirstSay）
  //   won＝這輩子第一次打贏第 1 位回來（save.seen.hpCarry；佔這一位「第一次」那一格，其他的順延）
  //   low＝聲望剩一半以下（底欄那顆變紅字的同一條線），跟他說哪裡能補，一趟一次（save.v8.hpLow＝這一趟）：{n}＝再打贏幾位就換輪開市集；市集已經在眼前＝lowNow（飲料攤去過了、沒有月亮了＝不說）
  //   兩句都成立＝先 won，點掉之後接 low。等店裡安靜（沒有吐司、面板、教學泡泡、別人的話）才開口；還沒開口（最多等 12 秒：慢的手機進店、吐司收掉就要好幾秒）之前，唱盤台那位的開場白、店內通知、盲選與委託那句都先等（v12SayDue）
  function v12SayDue() { var Q = UI.v12Say; return !!(Q && Q.r === save.run && Q.q.length && Date.now() < Q.till); }
  function v12LowText(r) {
    if (!(r.hp > 0 && r.hp * 2 <= r.maxHp) || v8s().hpLow === runTag(r)) return '';
    if (E.nextStep(r) === 'stall') {
      var V = E.isMarket(r) && !(r.pending && r.pending.cur) ? E.marketView(r, C) : null;
      return V && V.tiles.some(function (t) { return t.kind === 'snack' && t.can; }) ? sh12('lowNow') : '';
    }
    var F = E.fairCfg(C) || {}, st = E.wcCfg(C).stall || {};
    return st.on && st.mode === 'market' && (F.always || []).indexOf('snack') >= 0 ? sh12('low', { hp: r.hp, n: E.TRIAL.classes.length - (r.idx | 0) }) : '';
  }
  // 片況（2026-12-24）：這一位輪到「快壞了」「找到一張」＝聲望剩不多那句（它不看排隊、一定會講）讓到下一位，不要一位講兩句
  function condFirst(r) { return !!condK(r) && f1On(r) && /^cond(?:Last|Found)$/.test(f1Of(r, 'condLast').k || ''); }
  function v12ShopSay(r) {
    if (UI.auto || !save.seen || !v9r(r, 'duel.board') || inPrologue(r)) return;
    var q = [], mk = E.nextStep(r) === 'stall', scr = UI.screen;
    if (!mk && r.round === 1 && (r.idx | 0) > 0 && !seenQ('hpCarry')) { f1Want(r, 'hpCarry'); if (f1Can(r, 'hpCarry')) q.push('won'); }
    // 這輩子第一次逛市集老闆已經要講兩句（mkHint＋「三個月亮逛三攤」）：冬瓜茶那句不接第三句——飲料攤那格亮著、寫「聲望 +n」，收攤前還會問一聲
    var mk1 = mk && r.pending && r.pending.first && !save.seen.mkMoons;
    if (!mk1 && !hush('hpLow') && v12LowText(r) && (mk || !condFirst(r))) { q.push('low'); if (!mk) f1Want(r, 'hpLow'); }     // 聲望那句先講，這一位其他「第一次」的話順延（市集那格不佔）
    if (!q.length) return;
    var Q = UI.v12Say = { r: r, q: q, till: Date.now() + 12000 }, calm = 0, iv = 0, el = null;
    var stop = function () { clearInterval(iv); if (UI.v12Say === Q) UI.v12Say = null; };
    UI.offs.push(stop);
    later(function () {
      iv = setInterval(function () {
        if (UI.screen !== scr || save.run !== r || UI.v12Say !== Q || !Q.q.length) return stop();
        if (el && el.isConnected) Q.till = Date.now() + 3000;    // 上一句還沒點掉：下一句接著它講，別的照等
        if (oSayBusy() || (r.pending && r.pending.cur)) { calm = 0; return; }
        if (++calm < 2) return;
        var k = Q.q.shift(), tx = k === 'won' ? (f1Take(r, 'hpCarry') ? sh12('won') : '') : v12LowText(r);
        calm = 0; if (!tx) return;
        if (k !== 'won' && !mk) f1Take(r, 'hpLow');
        el = stageSay('o', tx.replace(/。(?=.)/g, '。\n'), 'owner v12s', sayMs(tx)); Q.till = Date.now() + 3000;   // 一句一行（shop.css .v12s）
        // 掛滿 1.8 秒（讀得完）才算講過：剛開口就點箱子走過去，那句跟著收掉——下一位打贏回來再講一次，不要一輩子都沒看到（v-market-17）。泡泡沒擺出來（舞台不在）＝照舊當作講過
        var told = (function (k, e0) { return function (tap) { if (save.run !== r || (tap !== true && e0 && !e0.isConnected)) return; if (k === 'won') save.seen.hpCarry = true; else v8s().hpLow = runTag(r); persist(); }; })(k, el);
        if (el && cdOn(r)) (function (e9) { e9.addEventListener('click', function () { setTimeout(function () { if (!e9.isConnected) told(true); }, 0); }, true); })(el);   // 片況的一趟：玩家自己點掉的＝聽過了
        if (el) setTimeout(function () { told(); }, FAST ? 0 : Math.min(1800, Math.max(0, sayMs(tx) - 300))); else told();
      }, 200);
    }, mk ? 900 : 500);                                           // 市集那句（stalls.js mkHint，0.35 秒）先講
  }
  function isleNow() {
    var X = W.DipLabStalls, r = save && save.run, p = r && r.pending;
    if (!X || typeof X.isle !== 'function' || UI.screen !== 'night' || !p || p.type !== 'stall' || p.mode !== 'market') return null;
    var I = X._icons || {}, MK = (W.DipPropsO && W.DipPropsO.MK_ICON) || {}, st = (X.state && X.state()) || {};
    var open = p.cur ? p.cur.kind : (st.mode === 'market' && st.hold ? st.kind : null), fHot = null;
    var sHot = null, dHot = null, gHot = null, ns = !!(E.nsOn && E.nsOn(C)), ap16 = !!(E.apOn && E.apOn(r));   // ap16＝v16 鑑定攤頂替算命攤：換圖示、不立三張籤
    var cells = X.isle().map(function (c) {
      if (c.kind === 'fortune') fHot = c.hot; if (c.kind === 'snack') sHot = c.hot; if (c.kind === 'doctor') dHot = c.hot; if (c.kind === 'gear') gHot = c.hot;
      var ik = c.kind === 'gear' && ns ? 'gacha' : c.kind === 'fortune' && ap16 ? 'appr' : c.kind;                 // 第 I 波 I-3b：小物攤有轉蛋機＝轉蛋機圖示
      return { hot: c.hot, kind: c.kind, went: !!c.went, open: c.kind === open, rows: MK[ik] || I[c.kind] || null };
    });
    var fs = E.fortunesOf ? E.fortunesOf(r).filter(function (f) { return f.round === r.round; }) : [];
    var fc = p.cur && p.cur.kind === 'fortune' ? p.cur : null;
    var slips = !ap16 && fHot && (fc || fs.length || (p.acts && p.acts.fortune > 0)) ? { hot: fHot, total: fc && fc.order ? fc.order.length : 3, faces: fs.map(function (f) { return f.slip; }) } : null;
    var po = st.pour && sHot ? { n: st.pour.n, hot: sHot, kind: st.pour.kind } : null;   // 飲料攤倒一杯（修正棒：§6.3「點了倒飲料的小動畫」，畫在島台那一箱）
    // 第 I 波 I-3b 島台小道具：清潔墊（唱片醫生開著：選中那張放大、洗／壓的那一下）、轉蛋機（小物攤開著：晃、蛋掉出來）、三杯（飲料攤開著、有熱美式／高粱）
    var doc = null, gm = null, cups = null;
    if (dHot && st.doc && st.doc.id && card(st.doc.id)) { var dc = (cdOn(r) && E.v7Card ? E.v7Card(C, r, st.doc.id) : E.effCard ? E.effCard(C, r, st.doc.id) : null) || card(st.doc.id); doc = { hot: dHot, attr: E.topAttr ? E.topAttr(dc) : 'c', fx: st.doc.fx || null }; }
    if (gHot && st.gacha) gm = { hot: gHot, phase: st.gacha.phase, fx: st.gacha.fx || null };
    if (sHot && p.cur && p.cur.kind === 'snack' && (p.cur.drinks || []).length > 1) cups = { hot: sHot, kinds: p.cur.drinks.map(function (d) { return d.kind; }) };
    return { key: runTag(r) + '#mk#' + p.after, cells: cells, slips: slips, pour: po, doc: doc, gacha: gm, cups: cups };
  }
  // 錢、包包、配件那一條（來客畫面、今天的攤位共用）
  // v7 c2 的一趟（PLAN §1-i、裁定 19、33；CRITIQUE N2、N9）：底欄最右一顆「櫃檯到貨」小籤，點了直接開櫃檯抽屜。
  //   什麼時候亮：每一趟第 1 輪不亮（開店的貨）；第 2 輪從這一輪打過一位之後才亮（第 6 位那一頁讓給上場列與「換」）；第 3 輪起每輪第一次進來客畫面就亮；
  //   這一輪開過櫃檯就收。「看過了沒」引擎沒有欄位，畫面自己記在 save.seen.counterAt（＝這一趟#第幾輪；RULINGS 19）
  function counterKey7(r) { return runTag(r) + '#' + (r.round | 0); }
  function counterNew7(r) {
    if (!v7r(r, 'c2') || !E.canShop(r) || !(r.shop && Array.isArray(r.shop.relics) && r.shop.relics.some(function (id) { return (r.relics || []).indexOf(id) < 0; }))) return false;   // 12-10 獨立驗證：只剩身上已經有的＝沒有東西可買，不亮（econ.js relicHTML 同一條）
    var rd = r.round | 0;
    return rd >= 2 && !(rd === 2 && !((r.idx | 0) > 0)) && !(save.seen && save.seen.counterAt === counterKey7(r));
  }
  function counterSeen7(r) {
    if (!v7r(r, 'c2') || !save.seen || (r.round | 0) < 2 || save.seen.counterAt === counterKey7(r)) return;
    save.seen.counterAt = counterKey7(r); persist();
    qsa('.lb-bagline.v7new', app()).forEach(function (b) { b.classList.remove('v7new'); qsa('.v7ct', b).forEach(function (x) { x.remove(); }); });
    qsa('.ct21', app()).forEach(function (x) { x.remove(); });
    if (ace10()) fitBagLine();
  }
  function bagLineInner(r) {
    return bagLineInner0(r) + (counterNew7(r) ? '<button type="button" class="v7ct" data-a="counter" aria-label="' + esc(V7U('counterNewAria')) + '"><span>' + esc(V7U('counterNew')) + '</span></button>' : '');
  }
  // 背包那顆前面放王牌的小封面（v10）：兩位客人之間也看得到你帶著哪一張
  function bagAceHTML(r) { var c = ace10() ? card(aceIdOf(r)) : null; return c ? '<img class="bga" alt="名盤《' + esc(c.album) + '》" draggable="false" src="' + esc(coverSrc(c)) + '" onerror="DipCoverErr(this)">' : ''; }
  // 片況（2026-12-24）：背包裡有快壞的（FAIR，再出一次就壞；舊的一趟打贏才算）＝背包那顆改寫「快壞 n 張」、橘字，點了照舊開背包；沒有＝''。結構跟平常那顆一樣（數字包 <b>、「張」是後面那段字），fitBagLine 才量得到、排不下時才收得掉「張」
  function bagFairHTML(r) {
    var d = cdOn(r) ? CD().dirty(r) : null, n = d ? d.last : 0, t = n > 0 ? CD().ui('fairN') : '', k, noisy = !!d && !n && d.can > 0 && CD().k15();
    if (noisy) { n = d.n; t = CD().ui('dirtyN'); }                      // v15：沒有快壞的、有有雜音的＝「雜音 3 張」（跟點開來「洗片 3 張有雜音」同一個數字；全部都洗不動了＝沒事可做，照舊寫背包幾張）
    k = t.indexOf('{n}'); if (k < 0) return '';
    return '<button type="button" class="bag ' + (noisy ? 'noisy' : 'fair') + '" data-a="bag" aria-label="' + esc(bagText(bagN(r)) + '，' + fill(t, { n: n })) + '">' + bagAceHTML(r) + '<span>' + esc(t.slice(0, k)) + '<b>' + n + '</b>' + esc(t.slice(k + 3)) + '</span></button>';
  }
  function bagLineInner0(r) {
    return '<button type="button" class="me' + hpLackCls(r) + '" data-a="me" data-tut="hp"' + hpLackStyle(r) + '>' + hpChipHTML(r) + '</button>' +
      '<span class="money" data-tut="money">' + moneyHTML(r.money) + '</span>' + (bagFairHTML(r) || '<button type="button" class="bag" data-a="bag">' + bagAceHTML(r) + '<span>' + bagBtnHTML(bagN(r)) + '</span></button>') +
      // 發燒配件：有配件只放圖示（一件才加名字，放不下就省略號）；沒有才寫「發燒配件（還沒有）」（審查 #10：聲望那顆加進來以後，窄螢幕放不下）
      '<button type="button" class="rl' + (r.carryAsk && carryDue(r) ? ' v7hold" aria-hidden="true" tabindex="-1' : '') + '" data-a="relics" aria-label="發燒配件">' + (r.relics.length ? r.relics.map(function (id) { return '<span class="ri">' + relicIcon(id, 16) + '</span>'; }).join('') + (r.relics.length === 1 ? '<span class="rn">' + esc(relicOf(r.relics[0]).name) + '</span>' : '') : '<span class="k">發燒配件</span>' + (hush('notes') ? '' : '<span class="rn">（還沒有）</span>')) + '</button>';
  }
  // 底列一行排不下（配件兩件以上又亮著「櫃檯到貨」、360 寬又有五位數的錢）：
  //   還沒有配件＝先把「（還沒有）」整個收掉，不留半句；配件圖示、「發燒配件」還是放不下＝再收王牌小封面
  function fitBagLine() {
    qsa('.lb-bagline', app()).forEach(function (b) {
      var a = qs('.bga', b), rl = qs('.rl', b); if (!a || !rl) return;
      var ic = qsa('.ri', rl), k = qs('.k', rl), none = k ? qs('.rn', rl) : null;
      var nb = qs('.bag b', b), u = nb && nb.nextSibling; if (u) { if (b._zh == null) b._zh = u.data; u.data = b._zh; }   // 「背包 9 張」的「張」
      a.hidden = false; rl.hidden = false; b.classList.remove('tight12'); if (none) none.hidden = false;
      if (!rl.clientWidth) return;
      if (none && none.clientWidth && none.scrollWidth > none.clientWidth + 1) none.hidden = true;
      var last = ic[ic.length - 1] || k, over = function () { return !!last && last.getBoundingClientRect().right > rl.getBoundingClientRect().right + 0.5; };
      if (!over()) return;
      b.classList.add('tight12'); if (!over()) return;                                      // 先把間隔收小（v143 試玩：「櫃檯到貨」一亮，王牌小封面就不見）
      if (!ic.length && qs('.v7ct', b)) { rl.hidden = true; return; }                       // 一件配件都沒有、右邊又亮著「櫃檯到貨」：「發燒配件」那格收掉，要買就點右邊那顆
      if (u) { u.data = ''; if (!over()) return; u.data = b._zh; }                          // 360 寬又有五位數的錢：「背包 9」就好，王牌小封面留著
      a.hidden = true; b.classList.remove('tight12'); if (over()) b.classList.add('tight12');
    });
  }
  // v173（店主 2026-12-28「原本下面教學時一整排專輯排看 開始遊戲後就沒了 不統一」）：店裡底下也是劇情畫面那一排（同一支 stripCells、同一個位置，點封面看唱片、點「背包」開背包）；
  //   聲望、錢、發燒配件搬到頂欄右邊（res21），「櫃檯到貨」在小頭像那條，「第 n 輪」點開小頭像那條就有，「再贏 n 位破紀錄」寫在小頭像旁邊。只有店裡是一條小頭像的那種一趟（v16 up）才這樣，舊的一趟照舊
  function on21(r) { return !!(r && v16r(r, 'up') && PR()); }
  function strip21(r) {
    var s = stripFromRun(), f = bagFairHTML(r), m = f && /^<button[^>]*class="bag (\w+)"/.exec(f), d = m && CD().dirty(r), n = bagN(r), t = m ? CD().ui(m[1] === 'fair' ? 'fairN' : 'dirtyN') : '', nn = m ? (m[1] === 'fair' ? d.last : d.n) : 0;
    return '<div class="lb-strip"><button type="button" class="bag lab' + (m ? ' ' + m[1] : '') + '" data-a="bag" aria-label="' + esc(bagText(n) + (m ? '，' + fill(t, { n: nn }) : '')) + '"><b>背包</b><i>' + esc(m ? fill(t, { n: nn }).replace(/\s*張$/, '') : n + ' 張') + '</i></button>' + stripCells(s, s.bag.length, false, ' data-a="bag"') + '</div>';
  }
  function res21(r) {
    var bar = UI.top; if (!bar || !on21(r)) return;
    var tt = qs('.tt', bar), old = qs('.res21', bar); if (tt) { tt.innerHTML = esc(TU('pos', { n: r.pos })); tt.classList.add('t21'); }
    if (old) old.remove();
    var h = el('div', 'lb-bagline res21', bagLineInner0(r)), bag = qs('.bag', h), rn = qsa('.rn', h); if (bag) bag.remove(); rn.forEach(function (x) { x.remove(); });
    h.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || UI.going || !topTapOk(e) || save.run !== r) return; stopEv(e);
      var a = b.getAttribute('data-a');
      if (a === 'me') meSheet(r); else if (a === 'relics') relicSheet(r);
    });
    if (tt) tt.insertAdjacentElement('afterend', h); else bar.appendChild(h);
    // 配件多到放不下：只留前幾個圖示，後面寫「+n」（點開是全部）
    var rl = qs('.rl', h), ic = rl ? qsa('.ri', rl) : [], cut = 0; if (!rl) return;
    var over = function () { return rl.scrollWidth > rl.clientWidth + 1; };
    if (over()) h.classList.add('tight12');
    if (over()) h.classList.add('short');                          // 還是放不下：「聲望」兩個字收掉，只留數字
    while (over() && ic.length > 1) { ic.pop().remove(); cut++; var m = qs('.more', rl) || rl.appendChild(el('span', 'more')); m.textContent = '+' + cut; }
    if (over() && !ic.length) rl.hidden = true;
  }
  function bagLineHTML(r) { if (on21(r)) return '<div class="lb-bagline b21">' + strip21(r) + '</div>'; if (ace10()) setTimeout(fitBagLine, 0); return '<div class="lb-bagline' + (counterNew7(r) ? ' v7new' : '') + '">' + bagLineInner(r) + '</div>'; }   // .v7new＝「櫃檯到貨」亮著：配件那格只留圖示（名字收掉，375 寬放不下）
  // ---- 今天的攤位（第 C 波 SPEC-C §4.3；pending stall）：來客畫面照畫（頂欄、舞台、錢與包包那條），「第 n 輪」底下那塊換成攤位面板（stalls.js；「下一位」不畫）。
  //   這一輪的客人還在門外排隊（第 1 位等攤位逛完才推門走到對戰台）；f 給站主用（同業老闆、算命阿姨、遞帖的）
  function stallNight(r) {
    setTop(posLabel(r), { help: true, pause: true }); res21(r);
    var panel = UI.panel; panel.classList.add('night', 'stall');
    stg('interact', 'map');
    resetPoses(); stg('sil', 'p', false);
    settle('o', 'counter', 'owner');
    if (UI.keepP && stg('has', 'p')) UI.keepP = false; else { UI.keepP = false; settle('p', UI.lastSpot || 'browse', 'player'); }   // 續玩（標題「繼續」）：你在門外 → 站回店裡；有 cur 的話 stalls.js 直接放到那一站
    hideActor('f'); stg('door', 'close'); UI.atTable = null;   // f 這時給站主用：之前排的客人開場白不要說到站主頭上
    var q = [r.order[r.idx], r.order[r.idx + 1]];
    if (q[0]) { place('q1', 'q1', enemySpr(C.enemies[q[0]])); stg('sil', 'q1', true); } else hideActor('q1');
    if (q[1]) { place('q2', 'q2', enemySpr(C.enemies[q[1]])); stg('sil', 'q2', true); } else hideActor('q2');
    var toCp = E.toCheckpoint(r, C), live = careerLiveOf(r);
    var h = '<div class="lb-night st-night" data-tut="night-box"><div class="nh"><b>' + esc(TU('round', { r: r.round })) + '</b>' + tierTagHTML(r) + '<span class="sub">' +
        esc([toCp != null ? TU('toCheckpoint', { n: toCp }) : '', pleaText(r)].filter(Boolean).join('・')) + '</span></div>' + (live ? live.html : '') +
      '<div class="st-slot"></div></div>' + bagLineHTML(r);
    var box = el('div', 'lb-screen', h); panel.appendChild(box);
    guardClicks(box);
    if (live) careerLiveBind(qs('.cx-live', box), live);
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.lb-bagline [data-a]'); if (!b || UI.going) return;
      var a = b.getAttribute('data-a');
      if (a === 'me') meSheet(save.run); else if (a === 'bag') bagSheet(save.run); else if (a === 'relics') relicSheet(save.run);
    });
    var sp0 = r.pending; if (sp0 && sp0.mode === 'market' && sp0.first && !sp0.cur) f1Want(r, 'mkHint');   // v8.2 S3：這一趟第一個市集＝這一位先講市集那句（stalls.js mkHint 問 host.first）
    try { W.DipLabStalls.night({ r: r, slot: qs('.st-slot', box), box: box }); } catch (e) { console.error(e); stallBridge(r); }
    v12ShopSay(r);                                               // v12 S-02：市集就在眼前、聲望剩一半以下＝「先去飲料攤喝杯冬瓜茶。」
  }
  // ======================================================================= 第 I 波 I-2：上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5、§10；引擎契約 build2/CONTRACT.md）
  //   開關＝C.lineup.on／C.wear.on（兩個一起；出貨 false）；施工期間 ?lineup=1 開機設 true（lineupBoot）。之後一切跟著 run 走（E.lineupOn(run)／E.wearOn(run)）：
  //   沒開的 run 這一段的函式不是沒被叫，就是回空字串／false（畫面一字不變）。
  //   上場面板（luPanel）＝sheet()（蓋住來客那塊、包包格自己捲）：mode 'stall'＝攤位收尾那一步（pending stall 多 lineup 鍵）、'due'＝run.lineupDue（沒攤位的換輪、
  //     中繼點選秀完、上場那張賣掉後補空格＝keep）。前期省一下（quiet）＝不出面板、直接送「幫我挑」、吐司一句。
  //   來客畫面上場列（luRowHTML）：來客條與開打鈕之間一列（上場 5 張＋替補格；點了開包包）。換上場（lineupSwap）：包包面板新的那張、戰利品列的小鈕 → luSwapSheet。
  //   耐聽點（earDotsHTML，style.css .lb-ear）：包包、上場面板、戰利品列、櫃檯賣給老闆；手牌只畫兩種記號（duel.js）。領獎小字（wornHd）、第一次聽膩老闆那句（save.seen.wear）
  function LU(k, o) { var U = (C && C.lineup && C.lineup.ui) || {}; return fill(U[k] || '', o); }
  function WR(k, o) { var U = (C && C.wear && C.wear.ui) || {}; return fill(U[k] || '', o); }
  // ?lineup=1／?lineup=0：開機時把 C.lineup.on、C.wear.on 兩個一起設 true／false（跟 sim --lineup on／off 一樣只改 content 的開關；出貨開了以後 ?lineup=0＝看關著的樣子、緊急退回前先試）
  function lineupBoot() { if (!C.lineup || !C.wear) return; if (QS.lineup === '1') { C.lineup.on = true; C.wear.on = true; } else if (QS.lineup === '0') { C.lineup.on = false; C.wear.on = false; } }
  function luOn(r) { return !!(r && E && typeof E.lineupOn === 'function' && E.lineupOn(r)); }
  function wrOn(r) { return !!(r && E && typeof E.wearOn === 'function' && E.wearOn(r)); }
  // v9 整包輪流（C.v9.duel.rules.deck；店主 2026-12-22）：這一趟是不是（沒有進行中的一趟＝照 content 與網址算新開的會不會是）、它的字。是＝上面那整套上場制都不會動（luOn 回 false）
  function dkOn(r) { return !!(E && (r ? E.deckOn && E.deckOn(r) : E.deckLive && E.deckLive(C, V9Q))); }
  function dkU(k, o) { var u = C && C.v9 && C.v9.duel && C.v9.duel.ui; return fill((u && u[k]) || '', o); }
  function luLive(r) { return luOn(r) && typeof E.luRound === 'function' && E.luRound(r); }          // 這一輪是上場制（第 lineupFrom 位那一輪起）
  function luN() { return Math.max(1, ((E.luCfg ? E.luCfg(C) : C.lineup) || {}).n | 0 || 5); }
  function luMode() { return ((E.luCfg ? E.luCfg(C) : C.lineup) || {}).benchMode || 'worn'; }
  // 讀檔整理（SPEC-I §10 fixRun；validRun 之前）：上場鍵型別錯的修、不在包包的拿掉；開關關著＝這些鍵整組拿掉（退回現況）
  function fixRun(r, s) { if (r && typeof r === 'object' && !Array.isArray(r) && Array.isArray(r.bag) && E.fixLineup) { try { if (E.dupSync) E.dupSync(C, r); E.fixLineup(r, C, { v16: V16Q == null ? true : V16Q, v17: V17Q == null ? true : V17Q, v18: V18Q == null ? true : V18Q, cat: ((s || save || {}).cat17 | 0) }); } catch (e) { console.error(e); } } }   // v16＝改版前開的那一趟也換成現在的畫面（engine move16；?v16=0 不換）
  // 一張唱片的耐聽：left＝還剩幾格、n＝聽膩幾層
  function wearOf(r, id) {
    var W0 = (E.wearCfg ? E.wearCfg(C) : C.wear) || {}, G = Math.max(1, W0.grooves | 0), mx = Math.max(0, W0.maxLayers | 0);
    var w = r && r.wear && r.wear[id], n = w ? Math.max(0, Math.min(mx, w.n | 0)) : 0, g = w ? Math.max(0, Math.min(G, w.g | 0)) : 0;
    return { left: G - g, n: n, G: G, max: mx, used: !!w && (g > 0 || n > 0) };
  }
  // 耐聽 7 顆小點（亮＝還剩的格）＋聽膩幾層（紅字 −n）；耐聽關＝空字串
  // v12：新牌桌的背包、賣給老闆——裡面有放過的唱片才多一句：那排小黑點是什麼（數字照 C.wear.grooves／star）
  function earNote(r) {
    var on = r && r.v9 && Array.isArray(r.bag) && r.bag.some(function (id) { return !!earDotsHTML(r, id); });
    return on ? dkU('earNote') : '';
  }
  function earDotsHTML(r, id) {
    // 修正棒 11-22：耐聽還沒開始算的那幾輪（第 1–2 輪＝第 10 位以前）不畫（7 顆全亮沒有資訊；旗標開時第 1 位的戰利品列多 3 列點＝面板捲 5–6 px）
    //   v6 第 2 段：耐聽可以比上場制早開（engine wearRound；C.wear.start 1＝第 1 位起就畫）；沒有 wearRound 的舊 engine 照 luRound
    if (!wrOn(r) || !card(id) || !((E.wearRound || E.luRound) && (E.wearRound || E.luRound)(r))) return '';
    var w = wearOf(r, id), d = '';
    if (r.v9 && !w.used) return '';                                  // v12：新牌桌——還沒放過的不畫（五顆全亮沒有資訊，只會讓人猜那排點是什麼）；有畫的時候背包、賣給老闆上面那行會說明（earNote）
    for (var i = 0; i < w.G; i++) d += '<i' + (i < w.left ? ' class="on"' : '') + '></i>';
    return '<span class="lb-ear' + (w.n ? ' worn' : '') + '" role="img" aria-label="' + esc(WR('ear', { n: w.left, max: w.G }) + (w.n ? '・' + WR('worn', { n: w.n }) : '')) + '">' + d + (w.n ? '<b>' + esc('−' + w.n) + '</b>' : '') + '</span>';
  }
  // 小封面（上場列、面板的格子）：聽膩＝紅字 −n＋淡灰斜紋；再一次就膩＝一顆黃點
  function luMini(r, id, o) {
    o = o || {};
    var c = card(id); if (!c) return '<span class="lu-mini empty">' + esc(o.empty || '') + '</span>';
    var w = wrOn(r) ? wearOf(r, id) : null, mk = '';
    if (w && w.n > 0) mk = '<b class="lu-wn">' + esc('−' + w.n) + '</b>';
    else if (w && w.left === 1 && w.n < w.max) mk = '<i class="lu-al" aria-hidden="true"></i>';
    var pl = E.plusOf ? E.plusOf(r, id) : null;
    var pz = pl && (!pl.keep || ATTRS.indexOf(pl.press) >= 0) ? '<span class="ptag" aria-hidden="true">' + esc(WU('mkPressTag')) + '</span>' : '';   // 第 I 波 I-3b：重壓過的「壓」。v7 A3 戰利品保留星數（keep）不是醫生壓的＝不掛；之後讓醫生壓過（press）才掛
    var tg = o.tag ? v8TagOf(r, id) : null;                                                                 // v8 唱片籤（上場面板、換上場那張單子給 o.tag；來客畫面的上場列太小不畫）
    var fv = !!o.tag && talFav(r, id);                                                                      // v9 天賦「本」字：跟唱片籤同一批格子（上場面板、換上場那張單子；來客畫面的上場列太小不畫）
    return '<span class="lu-mini' + (w && w.n ? ' worn' : '') + '">' + coverHTML(c, { info: false, badge: false, fav: fv }) + mk + pz + (tg ? v8TagHTML(tg) : '') + '</span>';
  }
  // 星數照聽膩後的（扣過的那軸紅字＝duel.js 屬性鈕「經 4 −1」同一個意思；修正棒 11-22，審查「−1 兩種意思」）：包包、上場面板、換上場、戰利品列、櫃檯賣給老闆
  //   第 I 波 I-3b：重壓過的（run.plus）也回拷貝（pressed＝壓的那軸；星照加過的）
  //   v7 A3（a3 的一趟；PLAN §1-h、§5-10）：戰利品保留星數的那張（run.plus 的 keep 項；wornCard 回的拷貝 kept:true）也回拷貝＝包包、上場面板、櫃檯賣給老闆畫這一趟手上的星數（原本只認聽膩與醫生壓過的，保留成 6 星的還寫 5）
  //   片況（2026-12-24）：有雜音的那張（VG、FAIR）也回拷貝＝星數已經少一顆、wornAxis 那一軸橘字（現成的 .wn）；沒雜音的照原本
  function luCardOf(r, id) { var w = E.wornCard && card(id) && (wrOn(r) || cdOn(r) || (E.plusOf && E.plusOf(r, id))) ? E.wornCard(C, r, id) : null; return w && (w.worn > 0 || w.pressed || (w.cnd && w.cnd.noisy) || (w.kept && v7r(r, 'a3'))) ? w : null; }
  function luStarsHTML(r, id, o) { var w = luCardOf(r, id), v7 = v7r(r, 'a3') ? { v7: true } : null; return w ? starsHTML(w, Object.assign({}, o, { worn: w.wornAxis, pressed: w.pressed }, v7)) : starsHTML(card(id), v7 ? Object.assign({}, o, v7) : o); }
  // 開打前替補自動頂上了（lu0＝開打前的上場）：吐司「《換下的》聽膩了，替補《頂上的》頂上」（keep：換到對決畫面照留）
  function luBenchToast(r, lu0) {
    var L = Array.isArray(r.lineup) ? r.lineup : [], ins = L.filter(function (id) { return lu0.indexOf(id) < 0; }), outs = lu0.filter(function (id) { return L.indexOf(id) < 0; });
    if (!ins.length || !outs.length || UI.auto) return;
    var a = card(ins[0]), b = card(outs[0]); if (a && b && LU('benchIn')) toast(LU('benchIn', { album: a.album, out: b.album }), 'keep');
  }
  // 要挑上場（換輪：攤位收攤之後、沒有攤位、中繼點選秀完；上場那張賣掉）：來客畫面一進來就開面板
  //   修正棒 11-22：攤位 pending 不再停在「上場那一步」（舊頁面讀到那一步會無限遞迴）；施工期間的舊存檔 fixRun（E.fixLineup）轉成這一條
  function luDueNow(r) { return luOn(r) && r.lineupDue === true && luLive(r) && !r.pending && !r.duel && !r.over && E.nextStep(r) === 'fight'; }
  // 來客畫面的上場列（來客條與開打鈕之間）：上場那幾張＋替補格；點了開包包（新拿到的在那裡換上場）
  function luRowHTML(r) {
    if (v7r(r, 'b3')) return luRowV7(r);
    if (!luLive(r) || !Array.isArray(r.lineup)) return '';
    var n = luN(), bn = E.benchN ? E.benchN(r, C) : 0, L = r.lineup.filter(function (id) { return r.bag.indexOf(id) >= 0; }), B = (r.bench || []).filter(function (id) { return r.bag.indexOf(id) >= 0; });
    var cells = '', bench = '', names = [];
    for (var i = 0; i < n; i++) { cells += luMini(r, L[i], { empty: LU('empty') }); if (L[i]) names.push((card(L[i]) || {}).album || ''); }
    for (var j = 0; j < bn; j++) bench += luMini(r, B[j]);
    return '<button type="button" class="lb-lurow' + (bn ? ' hasb' : '') + '" data-a="lineup" data-tut="lineup-row" aria-label="' + esc(LU('slot') + '：' + names.join('、')) + '">' +
      '<span class="lk">' + esc(LU('slot')) + '</span><span class="cs">' + cells + '</span>' +
      (bn ? '<span class="lk bn">' + esc(LU('bench')) + '</span><span class="cs bn" aria-label="' + esc(LU(luMode() === 'swap' ? 'benchHintSwap' : 'benchHint')) + '">' + bench + '</span>' : '') + '</button>' +
      (bn ? '<p class="lu-bh">' + esc(LU(luMode() === 'swap' ? 'benchHintSwap' : 'benchHint')) + '</p>' : '');
  }
  // v7 畫面第三段（b3 的一趟；PLAN §1-i、裁定 17；CRITIQUE M10）：「這一輪上場」＋五張小封面＋右端一個 44×34 的框。
  //   換輪那一刻（還沒挑，lineupDue）＝列上先擺 E.lineupPolicy 挑的那五張、右端「換」（點整列開上場面板；面板不自己跳，直接按「下一位」＝照列上這五張送出）；
  //   一輪中途（挑過了，上場是鎖的）＝列上是 run.lineup、同一個位置畫虛線灰框「已定」（點整列照舊開包包看牌）
  function luRowV7(r) {
    if (!luLive(r)) return '';
    var due = luDueNow(r), P = due ? (E.lineupPolicy(r, C) || { ids: [], bench: [] }) : null;
    if (!due && !Array.isArray(r.lineup)) return '';
    var inBag = function (id) { return r.bag.indexOf(id) >= 0; };
    var n = luN(), bn = E.benchN ? E.benchN(r, C) : 0, L = (due ? P.ids : r.lineup).filter(inBag), B = (due ? P.bench || [] : r.bench || []).filter(inBag);
    var cells = '', bench = '', names = [];
    for (var i = 0; i < n; i++) { cells += luMini(r, L[i], { empty: LU('empty') }); if (L[i]) names.push((card(L[i]) || {}).album || ''); }
    for (var j = 0; j < bn; j++) bench += luMini(r, B[j]);
    return '<button type="button" class="lb-lurow v7' + (bn ? ' hasb' : '') + '" data-a="' + (due ? 'luSwap' : 'lineup') + '" data-tut="lineup-row" aria-label="' + esc(V7U('luRow') + '：' + names.join('、') + '，' + V7U(due ? 'luSwapAria' : 'luLockedAria')) + '">' +
      '<span class="lk">' + esc(V7U('luRow')) + '</span><span class="cs">' + cells + '</span>' +
      (bn ? '<span class="lk bn">' + esc(LU('bench')) + '</span><span class="cs bn" aria-label="' + esc(LU(luMode() === 'swap' ? 'benchHintSwap' : 'benchHint')) + '">' + bench + '</span>' : '') +
      '<span class="v7sw' + (due ? '' : ' lk0') + '" aria-hidden="true">' + esc(V7U(due ? 'luSwap' : 'luLocked')) + '</span></button>' +
      (bn ? '<p class="lu-bh">' + esc(LU(luMode() === 'swap' ? 'benchHintSwap' : 'benchHint')) + '</p>' : '');
  }
  // b3 的一趟要挑上場時不跳面板：照列上那五張（E.lineupPolicy，跟 luRowV7 畫的同一份）直接送，不吐司。回 true＝送出去了；
  //   不是 b3 的一趟＝false（呼叫的地方照舊開面板）；送不出去（引擎不收）也回 false＝退回開面板
  function lu7Send(r) {
    if (!v7r(r, 'b3')) return false;
    var P = E.lineupPolicy(r, C), res = P ? doChoose({ type: 'lineup', ids: P.ids, bench: P.bench }) : null;
    return !!(res && res.ok);
  }
  // ---- 上場面板（SPEC-I §5.4）：頂＝這一輪還沒打的客人（主屬性色點、算命／踢館帖的記號）；中＝n 格（＋替補虛線格）；下＝包包格（自己捲）；底＝幫我挑／就這五張
  var LP = null;
  function luPanel(r, mode) {
    var bag = r.bag.filter(card), keep = Array.isArray(r.lineup) ? r.lineup.filter(function (id) { return bag.indexOf(id) >= 0; }) : [];
    var P0 = E.lineupPolicy(r, C) || { ids: [], bench: [] };
    var ids = P0.ids.slice();
    var bench = keep.length ? (r.bench || []).filter(function (id) { return bag.indexOf(id) >= 0 && ids.indexOf(id) < 0; }) : P0.bench.slice();
    LP = { r: r, mode: mode, ids: ids, bench: bench.filter(function (id) { return ids.indexOf(id) < 0; }), sel: null, keep: keep, n: luN(), bn: E.benchN(r, C) };
    var s = sheet(luPanelHTML(), 'lineup');
    s.addEventListener('click', luPanelClick);
    luFit(s);
    // 第一次（save.seen.lineup）：老闆說一句；舞台收成橫條（矮螢幕）看不到老闆＝改一顆吐司
    if (!seenQ('lineup') && !UI.auto) { save.seen.lineup = true; persist(); later(function () { if (!LP || UI.screen !== 'night') return; if (UI.camName === 'strip') toast(LU('first'), 'keep long'); else stageSay('o', LU('first'), 'owner', 4200); }, 450); }
    autoAct(function () { var b = qs('.lb-sheet.lineup [data-a=luGo]', UI.panel); if (b) b.click(); }, 300);
    return s;
  }
  // 面板量出來要多高，舞台就收到放得下（最多讓到可視高的 72%；矮螢幕收成橫條＝roomForSheet，包包格在面板裡自己捲）；預設焦點放「就這五張」（一下確定）
  function luFit(s) {
    roomForSheet(s);
    var g = qs('[data-a=luGo]', s); if (g) requestAnimationFrame(function () { try { if (g.isConnected) g.focus({ preventScroll: true }); } catch (_) {} });
  }
  function luAt(k) { return k < LP.n ? LP.ids[k] : LP.bench[k - LP.n]; }
  function luLocked(k) { return k < LP.n && LP.keep.indexOf(LP.ids[k]) >= 0; }
  function luPanelHTML() {
    var r = LP.r, n = LP.n, a3 = v7r(r, 'a3');
    var gs = E.roundGuests(r, C).filter(function (g) { return !g.done; }).map(function (g) {
      var en = C.enemies[g.id] || {};
      // v7 a3 的一趟（PLAN 裁定 18）：頭像下的 8px 色點換成主打色全名小籤（跟來客頭像下同一顆 .v7m，不寫「主打」兩字）；讀屏字跟著用「主打：」
      var m7 = a3 && g.main && E.ZH && E.ZH[g.main];
      return '<span class="lu-g' + (g.cls === 'elite' ? ' elite' : g.cls === 'boss' ? ' boss' : '') + '" aria-label="' + esc(TU('pos', { n: g.pos }) + ' ' + (en.name || '') + (g.main && E.ZH ? ' ' + (m7 ? V7U('guestMain', { attr: E.ZH[g.main] }) : TU('mainAttr', { attr: E.ZH[g.main] })) : '')) + '">' +
        '<span class="hd">' + headHTML(enemySpr(en), 22) + stallMarks(g) + '</span>' + (m7 ? '<span class="v7m" style="--bc:var(--' + esc(g.main) + ')" aria-hidden="true">' + esc(E.ZH[g.main]) + '</span>' : g.main ? '<i class="dt ' + esc(g.main) + '" aria-hidden="true"></i>' : '') + '</span>';
    }).join('');
    var wk = LP.sel == null ? luWorst() : null;            // 沒選格子：點包包會換掉的那格描虛線（修正棒 11-22）
    var slot = function (k) {
      var id = luAt(k), c = card(id), bench = k >= n, on = LP.sel === k, lock = luLocked(k);
      return '<button type="button" class="lu-slot' + (bench ? ' bn' : '') + (on ? ' sel' : '') + (k === wk ? ' wk' : '') + (lock ? ' lock' : '') + (c ? '' : ' empty') + '" data-slot="' + k + '" aria-pressed="' + on + '"' +
        ' aria-label="' + esc((bench ? LU('bench') : LU('slot')) + ' ' + (c ? c.artist + '《' + c.album + '》' : LU('empty'))) + '">' +
        (c ? luMini(r, id, { tag: true }) + luStarsHTML(r, id, { cls: 'sm' }) + earDotsHTML(r, id) : '<span class="lu-mini empty">' + esc(bench ? LU('bench') : LU('empty')) + '</span>') + '</button>';
    };
    var slots = ''; for (var k = 0; k < n + LP.bn; k++) slots += slot(k);
    var fresh = r.lineupFresh || [];
    var lay = function (id) { return wrOn(r) ? wearOf(r, id).n : 0; };
    var order = r.bag.filter(card).slice().sort(function (a, b) { return lay(b) - lay(a) || r.bag.indexOf(a) - r.bag.indexOf(b); });   // 聽膩的排前面（§3.6）
    var tiles = order.map(function (id) {
      var c = card(id), on = LP.ids.indexOf(id) >= 0, bn = LP.bench.indexOf(id) >= 0;
      var tg = (on ? '<span class="lu-tg on">' + esc(LU('onTag')) + '</span>' : bn ? '<span class="lu-tg bn">' + esc(LU('bench')) + '</span>' : '') +
        (fresh.indexOf(id) >= 0 ? '<span class="lu-tg nw">' + esc(LU('newTag')) + '</span>' : '');
      var fv = talFav(r, id);
      return '<button type="button" class="lu-bt' + (on ? ' on' : bn ? ' onb' : '') + '" data-id="' + esc(id) + '" aria-label="' + esc(c.artist + '《' + c.album + '》' + (on ? '・' + LU('onTag') : bn ? '・' + LU('bench') : '') + (v8TagOf(r, id) ? '・' + v8TagName(v8TagOf(r, id)) : '') + (fv ? '・' + TL('markAria') : '')) + '">' +
        '<span class="cv">' + coverHTML(c, { info: false, badge: false, tag: v8TagOf(r, id), fav: fv }) + tg + '</span>' + luStarsHTML(r, id, { cls: 'sm' }) + earDotsHTML(r, id) + '</button>';
    }).join('');
    var tip = LP.bn ? LU(luMode() === 'swap' ? 'benchHintSwap' : 'benchHint') : '';
    return '<div class="hd"><h3>' + esc(LP.keep.length ? LU('due') : LU('title', { n: n })) + '</h3></div>' +
      '<div class="lu-gs" role="group" aria-label="' + esc(LU('guests')) + '">' + gs + '</div>' +
      '<div class="lu-slots' + (LP.bn ? ' b' + LP.bn : '') + '">' + slots + '</div>' +
      '<p class="lu-tip">' + esc(LU('pickHint')) + (tip ? '<span class="b">' + esc(tip) + '</span>' : '') + '</p>' +
      '<div class="lu-bag">' + tiles + '</div>' +
      '<div class="two lu-foot"><button type="button" class="lb-btn big" data-a="luAuto">' + esc(LU('auto')) + '</button><button type="button" class="lb-btn pri big key" data-a="luGo">' + esc(LU('go')) + '</button></div>';
  }
  function luRedraw() {
    var s = qs('.lb-sheet.lineup', UI.panel); if (!s || !LP) return;
    var g = qs('.lu-bag', s), y = g ? g.scrollTop : 0;
    s.innerHTML = luPanelHTML();
    var g2 = qs('.lu-bag', s); if (g2) g2.scrollTop = y;
  }
  // 分數最低、沒鎖的那一格（沒選格子就點包包＝換掉它；SPEC-I §5.3）
  function luWorst() {
    var r = LP.r, ms = E.luMains(r, C), k = null, lo = Infinity;
    for (var i = 0; i < LP.n; i++) {
      if (!LP.ids[i]) return i;
      if (luLocked(i)) continue;
      var v = E.luScoreOf(r, C, LP.ids[i], ms); if (v < lo) { lo = v; k = i; }
    }
    return k;
  }
  function luSet(k, id) { if (k < LP.n) LP.ids[k] = id; else LP.bench[k - LP.n] = id; }
  // 點包包一張：已經在格子裡＝選它（有選別格＝兩格對調）；不在＝放進選中的那格（沒選＝分數最低那格）
  function luPut(id) {
    var n = LP.n, i = LP.ids.indexOf(id), b = LP.bench.indexOf(id), cur = i >= 0 ? i : b >= 0 ? n + b : -1, sel = LP.sel;
    if (cur >= 0) {
      if (sel == null || sel === cur) { LP.sel = sel === cur || luLocked(cur) ? null : cur; sfx('tick'); return; }
      var v = luAt(sel);
      if ((luLocked(cur) && sel >= n) || (luLocked(sel)) || (!v && cur < n)) { sfx('tick'); return; }   // 一輪中途補空格：原本上場的不能換下；上場不能空一格
      luSet(sel, id); luSet(cur, v);
    } else {
      var k = sel != null ? sel : luWorst(); if (k == null || luLocked(k)) { sfx('tick'); return; }
      if (k >= n && k - n > LP.bench.length) k = n + LP.bench.length;
      luSet(k, id);
    }
    LP.bench = LP.bench.filter(Boolean); LP.sel = null; sfx('select');
  }
  function luPanelClick(e) {
    if (!LP) return;
    var t = e.target.closest && e.target.closest('[data-slot],[data-id],[data-a]'); if (!t) return;
    if (t.hasAttribute('data-slot')) { var k = +t.getAttribute('data-slot'); sfx('tick'); LP.sel = LP.sel === k || luLocked(k) ? null : k; luRedraw(); return; }
    if (t.hasAttribute('data-id')) { luPut(t.getAttribute('data-id')); luRedraw(); return; }
    var a = t.getAttribute('data-a');
    if (a === 'luAuto') { var P = E.lineupPolicy(LP.r, C) || {}; LP.ids = (P.ids || []).slice(); LP.bench = LP.keep.length ? LP.bench.filter(function (id) { return LP.ids.indexOf(id) < 0; }) : (P.bench || []).slice(); LP.sel = null; sfx('select'); luRedraw(); return; }
    if (a === 'luGo') luCommit();
  }
  function luCommit() {
    if (!LP) return;
    var ids = LP.ids.slice(), bench = LP.bench.filter(Boolean);
    var res = doChoose({ type: 'lineup', ids: ids, bench: bench });
    if (!res || !res.ok) { var P = E.lineupPolicy(LP.r, C) || {}; LP.ids = (P.ids || []).slice(); LP.bench = (P.bench || []).slice(); LP.sel = null; luRedraw(); return; }
    sfx('select'); LP = null;
    UI.keepP = true; go('night');
  }
  // 前期省一下（SPEC-I §5.4）：不出面板，直接用「幫我挑」、吐司一句。回 true＝送了
  function luQuiet(r, ch) {
    var res = doChoose(ch); if (!res || !res.ok) return false;
    toastAfter(LU('quiet'));
    return true;
  }
  // 一輪中途換上場（SPEC-I §5.2-4 b）：剛拿到的那張換掉上場的一張（被換下的回包包）。o.after＝換完（或不換）之後叫
  function luSwapOk(r, id) {
    var p = r && r.pending;
    return luLive(r) && Array.isArray(r.lineup) && !r.over && !r.duel && (!p || p.type === 'reward' || p.type === 'level') &&
      (r.lineupFresh || []).indexOf(id) >= 0 && r.bag.indexOf(id) >= 0 && r.lineup.indexOf(id) < 0;
  }
  function luSwapSheet(inId) {
    var r = save.run, c = card(inId);
    if (!c || !luSwapOk(r, inId)) return Promise.resolve(false);
    return new Promise(function (res) {
      var n = luN(), L = r.lineup.filter(function (id) { return r.bag.indexOf(id) >= 0; }), cells = '';
      for (var i = 0; i < n; i++) {
        var x = card(L[i]);
        cells += x ? '<button type="button" class="lu-slot" data-out="' + esc(L[i]) + '" aria-label="' + esc(LU('swapIn') + '：' + x.artist + '《' + x.album + '》') + '">' + luMini(r, L[i], { tag: true }) + luStarsHTML(r, L[i], { cls: 'sm' }) + earDotsHTML(r, L[i]) + '</button>'
          : '<button type="button" class="lu-slot empty" data-out="" aria-label="' + esc(LU('empty')) + '"><span class="lu-mini empty">' + esc(LU('empty')) + '</span></button>';
      }
      var html = '<div class="hd"><h3>' + esc(LU('swapWhich')) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
        '<div class="lu-in">' + coverHTML(c, { info: false, badge: false, size: 40 }) + '<span class="t"><b>' + esc(c.album) + '</b>' + starsHTML(c, { cls: 'sm' }) + '</span></div>' +
        '<div class="lu-slots">' + cells + '</div>' +
        '<div class="two"><button type="button" class="lb-btn big wide" data-a="close">' + esc(LU('swapNo')) + '</button></div>';
      var s = floatSheet(html, 'luswap'), done = false;
      var fin = function (v) { if (done) return; done = true; if (s.isConnected) { s.remove(); syncFloat(); } res(v); };
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-out],[data-a=close]'); if (!b) return;
        if (!b.hasAttribute('data-out')) return fin(false);
        var out = b.getAttribute('data-out') || null, rs = doChoose({ type: 'lineupSwap', inId: inId, outId: out });
        if (rs && rs.ok) { sfx('select'); toast(LU('swapped', { album: c.album }), 'keep'); }   // keep：換完重畫來客畫面（go night 的 cleanup）照留
        fin(!!(rs && rs.ok));
      });
      // ✕ 與 floatSheet 自己的關閉（data-a=close 已經移掉面板）：也算不換
      var mo = W.MutationObserver ? new MutationObserver(function () { if (!s.isConnected) { mo.disconnect(); fin(false); } }) : null;
      if (mo) mo.observe(app(), { childList: true });
      autoAct(function () { fin(false); }, 200);
    });
  }
  // v9 整包輪流：每張輪著出、常常一場膩好幾張 → 同一層的併成一句（一、兩張寫名字，三張以上寫第一張與張數）。s＝矮螢幕那行、f＝全句（後面補冬瓜茶）
  function wornDk(w) {
    var by = {};
    w.forEach(function (x) { var n = x.n | 0; (by[n] = by[n] || []).push(albTx(card(x.id))); });   // albTx：專輯名頭尾本來就有的點拿掉（《…Keyboard Fantasies…》看起來像被切掉；S-18）
    var s = Object.keys(by).sort().map(function (n) { var a = by[n]; return a.length > 2 ? dkU('deckGotN', { album: a[0], k: a.length, n: n }) : WR('gotShort', { album: a.join('》《'), n: n }); }).join('、');
    return { s: s, f: s + dkU('deckGot') };
  }
  // 領獎畫面（戰利品列、舊的領獎面板）標題列下面一行小字：這場有唱片聽膩了（pending.worn；停住、跟其他獎勵字一起）
  // 打完藏家：一離開這一頁就換輪、每張回 deckBack 格（engine luNewRound）。那時候就不膩了的，不要說它聽膩、也不要叫人去喝冬瓜茶（白花一個時段）
  function wornStay(r, p) {
    var w = p && Array.isArray(p.worn) ? p.worn.filter(function (x) { return x && card(x.id); }) : [];
    if (!r || !w.length || p.cls !== 'boss' || !ace10() || !dkOn(r) || !E.deckBack || !E.wearCfg) return w;
    var c = E.wearCfg(C), G = Math.max(1, c.grooves | 0), mx = (c.maxLayers | 0) * G, bk = E.deckBack(r, C);
    return w.filter(function (x) { var o = (r.wear || {})[x.id] || {}; return Math.floor((Math.min((o.n | 0) * G + (o.g | 0), mx) - bk) / G) >= (x.n | 0); });
  }
  function wornHd(html) {
    var r = save.run, p = r && r.pending, w = p && p.type === 'reward' ? wornStay(r, p) : [];
    var kg = condGot(r);                                // 片況（2026-12-24）：有片況的一趟沒有聽膩，同一格改寫「《…》有雜音了」「《…》快壞了」；沒有要寫的＝不加
    if (condK(r) ? !kg : !w.length || !wrOn(r) || !WR('got')) return html;
    var dk = kg ? { s: kg[0], f: kg[0] } : dkOn(r) && dkU('deckGotN') ? wornDk(w) : null, full = dk ? [dk.f] : w.map(function (x) { return WR('got', { album: card(x.id).album, n: x.n | 0 }); });
    var k = html.indexOf('</div>'), hd = k >= 0 && /^<div class="hd">/.test(html);
    // 修正棒 11-22（審查：375×548 多一行 16 px → 面板超過橫條門檻、店景收成 79 px）：矮螢幕（< 600）改寫在標題列右邊（換掉「包包 n 張」那格、一行省略），
    //   全句放讀屏字；高的照舊標題下一行全句
    var vh = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight;
    if (hd && vh < 600 && WR('gotShort')) {
      var chip = '<span class="sub lb-worn s' + (dk ? ' dk' : '') + '" data-tut="worn" role="note" aria-label="' + esc(full.join('。')) + '">' + esc(dk ? dk.s : w.map(function (x) { return WR('gotShort', { album: card(x.id).album, n: x.n | 0 }); }).join('、')) + '</span>';
      var h0 = html.slice(0, k), re = /<span class="sub">[^<]*<\/span>/;
      if (dk && flowT('seven')) Promise.resolve().then(function () { wornFit(w); });   // v143 S-18：標題列右邊那格放不下（「《Low》等 3 張聽膩了（⋯」）＝換短一點的，掛好、還沒畫出來之前量
      return (re.test(h0) ? h0.replace(re, chip) : h0 + chip).replace(/^<div class="hd">/, '<div class="hd wn">') + html.slice(k);
    }
    if (kg) dk = { s: condK(r).ui('gotIn', { t: kg[0] }) }, dk.f = dk.s;   // 自成一行：前面寫「背包裡」（正上面是「都是 NM+」，會看成箱子裡的）
    var tag = '<p class="lb-worn' + (dk ? ' dk' : '') + '" data-tut="worn">' + (dk ? esc(dk.s) + esc(dk.f.slice(dk.s.length)).replace(/[^，]+$/, '<i class="ph12">$&</i>') : full.map(esc).join('<br>')) + '</p>';   // 「冬瓜茶能回滿一張」整段換行（不斷成「冬／瓜茶」）
    return hd ? html.slice(0, k + 6) + tag + html.slice(k + 6) : tag + html;
  }
  // 片況（2026-12-24）：領獎標題旁那行小字（pending.cond.down；cond.js downTx）由長到短：全句 → 一句一句收 → 只寫張數（最後那格）。沒有片況、這場沒有一張掉級＝null
  //   chip＝矮螢幕標題列右邊那格：最後一種改寫「背包 n 張變舊」（vu6：緊接在「NM 很乾淨」右邊，只寫「1 張變舊了」會看成這三張裡有一張舊），兩位數放不下再退回原本的
  function condGot(r, chip) {
    if (r && r.tally && tly15(r)) return null;          // v15：小結算那一頁寫過了
    var K = condK(r), p = r && r.pending, D = K && p && p.type === 'reward' && p.cond ? p.cond.down || [] : [], t = D.length ? K.downTx(D, r) : ''; if (!t) return null;
    var n = function (k) { return D.filter(function (x) { return K.kind(x.g, r) === k; }).length; }, f = n('fair');
    var v = n('vg'), L = K.gotForms(t, f ? K.ui('fairN', { n: f }) : v ? K.ui('washSub', { k: v }) : K.ui('gotDownS', { k: D.length }));
    if (chip) L.splice(L.length - 1, 0, K.ui(f ? 'gotFAIRC' : v ? 'gotVGC' : 'gotDownC', { k: f || v || D.length }));
    return L;
  }
  function wornFit(w) {
    var e = qs('.lb-worn.s', app()), kg = condGot(save.run, true), L = kg || [w.length === 1 ? ED('wornOne', { album: albTx(card(w[0].id)) }) : '', ED('wornN', { k: w.length })].filter(Boolean);
    var cut = function () { if (!kg) return e.scrollWidth > e.clientWidth + 1; var g = D.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.01; };
    for (var i = 0; e && i < L.length && cut(); i++) e.textContent = L[i];   // 全句在讀屏字（aria-label）。片況（2026-12-24）：差不到 1 px 也會被切成「少 1 …」（標題列多了「都是 NM，很乾淨」，剛好差 0.14 px）＝換短的
  }
  // 第一次聽膩：老闆說一句（save.seen.wear；領獎畫面）
  function wornFirst(p) {
    if (!wornStay(save.run, p).length || seenQ('wear') || UI.auto || !WR('first')) return;
    if (!ace10()) { save.seen.wear = true; persist(); later(function () { if (UI.screen === 'reward') stageSay('o', WR('first'), 'owner', 4200); }, 2400); return; }
    // 新牌桌：入帳、經驗那幾條吐司還掛在同一塊（舞台上半）、老闆別的話還沒點掉，就先等（v12 主線補：疊在一起，第二行看不到；兩句擠在一起，前一句 0.2 秒就被換掉）。
    //   等了 8 秒還輪不到＝這次不講、不記看過，下次聽膩再講。字短一點，斷在標點
    var n = 0;
    later(function go() {
      if (UI.screen !== 'reward' || save.seen.wear) return;
      var ci = CI(); if (qs('.lb-toast:not(.out)', app()) || UI.modal || (ci && ci.isOpen()) || (UI.stageHost && qs('.ds-say.owner', UI.stageHost))) { if (n++ < 40) later(go, 200); return; }   // oSayBusy 不能用：領獎面板自己就是一張 .lb-sheet
      save.seen.wear = true; persist(); stageSay('o', ED('wearFirst') || WR('first'), 'owner', 4200);
    }, 2400);
  }
  // 規則卡那一段（上場制開著才有；跟翻面那段一樣併在配件那段後面，規則卡不捲）
  //   v6 第 2 段（C.repWear）：耐聽比上場制早開（wearCfg start ＜ 上場制 from）＝耐聽句在前、上場句接後面；HEAD 上場句在前
  //   v7 畫面第三段（PLAN §2-3；NOTES S1b「規則字」）：照這一趟的快照——b2＝耐聽句換 wearRule、多一句 restRule（{n}＝這一趟休息幾手 run.v7.rest.n）；b3＝上場句換 luRule。
  //     三句的順序＝耐聽、上場、休息（「出 5 次聽膩 −1 星，換輪回 3 格；第 2 輪起挑五張上場。丟過的唱片休息 3 手。」）。沒有快照的一趟、兩條都沒開＝照下面原本那一段
  //   v9 整包輪流的一趟：「台上固定五張…」（C.v9.duel.ui.deckRule）在前、耐聽句（deckWear）接後面；樂歷 Lv 3 起中間多一句「出第一張之前…換掉一張」（swapRule；swapRuleOn）
  // 規則卡寫不寫「開打換一張」：看畫面上這一場（切磋不能換）、這一趟（run.tableSwap）；沒有在跑的一趟＝看樂歷現在幾級（下一趟會不會有）
  function swapRuleOn() {
    var r = save && save.run, d = ruleDuel(r);
    if (d && !d.deck) return false;
    if (r && !r.over) return !r.prologue && (r.tableSwap | 0) > 0;
    return (careerArgs(V9Q).tableSwap | 0) > 0;
  }
  function ruleLn10(t) { return '<span class="ln">' + esc(t) + '</span>'; }   // v10：規則卡底下的說明一句一行，折行時兩行一樣長
  function luRuleHTML() {
    if (dkOn(save && save.run) && dkU('deckRule')) {
      var cd = cdRule(), dr = [dkU('deckRule'), swapRuleOn() ? dkU('swapRule') : '', !cd && C.wear && C.wear.on ? dkU('deckWear') : ''].filter(Boolean);
      return (ace10() ? dr.map(ruleLn10).join('') : esc(dr.join(''))) + (cd ? '<span class="ln cdln"><b>' + esc(CD().ui('k')) + '</b><span>' + cdRuleHTML() + '</span></span>' : '');   // 片況（2026-12-24）：切磋照樣看得到貼紙、有雜音照樣少一星，所以這裡也要寫
    }
    if (!(C.lineup && C.lineup.on && LU('rule'))) return '';
    var r7 = save && save.run, b2 = v7r(r7, 'b2'), b3 = v7r(r7, 'b3');
    if (b2 || b3) {
      var wr7 = C.wear && C.wear.on ? (b2 && V7U('wearRule') ? V7U('wearRule') : WR('rule')) : '', lu7 = b3 && V7U('luRule') ? V7U('luRule') : LU('rule');
      var rn = r7.v7 && r7.v7.rest && (r7.v7.rest.n | 0), rs7 = b2 && rn > 0 && V7U('restRule') ? V7U('restRule', { n: rn }) : '';
      return esc(wr7 + lu7 + rs7);
    }
    var wr = C.wear && C.wear.on ? WR('rule') : '', W0 = (E.wearCfg ? E.wearCfg(C) : C.wear) || {}, L0 = (E.luCfg ? E.luCfg(C) : C.lineup) || {};
    return esc((W0.start | 0) > 0 && (W0.start | 0) < (L0.from | 0) ? wr + LU('rule') : LU('rule') + wr);
  }

  SCREENS.night = function () {
    var r = save.run;
    if (!r) return go('title');
    if (r.over && !r.pending) return go('end');
    if (tallyDue(r)) return go('reward');              // v15：小結算還沒看過
    // 第 C 波（SPEC-C §2.4、§4.3；CRITIQUE 1.1）：今天的攤位放行——照畫來客畫面，底部換成攤位面板（stalls.js）
    var nstep = E.nextStep(r);
    if (nstep === 'stall' && UI.stallsOk) return stallNight(r);
    if (nstep !== 'fight') return resumeRun();
    // 第 I 波 I-2：換輪沒攤位／中繼點選秀完（lineupDue、還沒挑）＋前期省一下＝直接用「幫我挑」（上場列照新的畫）
    //   v7 b3 的一趟不走這一條：列上先擺 lineupPolicy 那五張＋「換」，按「下一位」才送（luRowV7／lu7Send）
    if (luDueNow(r) && !Array.isArray(r.lineup) && !v7r(r, 'b3') && E.lineupQuiet && E.lineupQuiet(r, C)) { var P0 = E.lineupPolicy(r, C); if (P0) luQuiet(r, { type: 'lineup', ids: P0.ids, bench: P0.bench }); }
    setTop(posLabel(r), { help: true, pause: true }); res21(r);
    // 走到中繼點（SPEC §0「走到就記」）：到了這一位的來客畫面出一次吐司、記進 save.best（重新整理回來沒看過也補一次）
    if (r.checkpoints.indexOf(r.pos) >= 0 && r.cpShown !== r.pos) { r.cpShown = r.pos; noteCheckpoint(r.pos); persist(); toastAfter(FLU('cpToast', { n: r.pos }) || TU('checkpoint', { n: r.pos }), FLU('cpToast', { n: r.pos }) ? 'gold say' : 'gold'); }   // v143 S-07：新牌桌＝寫清楚下一趟可以從這裡開始，等點
    var panel = UI.panel; panel.classList.add('night');
    stg('interact', 'map');
    resetPoses(); stg('sil', 'p', false);
    settle('o', 'counter', 'owner');
    if (encLootPending(r)) { UI.keepP = false; place('p', 'duelP', 'player'); }   // 切磋打贏還沒收（§7.3-8）：你留在對戰台那一邊，跟領獎畫面一樣
    else if (UI.keepP && stg('has', 'p')) UI.keepP = false; else { UI.keepP = false; settle('p', UI.lastSpot || 'browse', 'player'); }
    // 挑戰者進門直接走到對戰台等你（第 A 波 1；店主 11-16）：這一位推門進來、走到對戰台（duelE）站著；門外排的是再下一位。
    //   序章收尾 E10 推門進來的那位＝第 1 位：已經在店裡，從門邊走過去。傳說藏家照舊在門外（他有自己的進場那段，bossEnterFlow）
    var nx = r.order[r.idx], again = E.againOf ? E.againOf(r) : null, waits = guestWaits(r) || !!again;
    if (again || bossIn(r)) UI.atTable = tableKey(r);                           // v143 S-04 先回店裡準備：同一位（藏家也是）已經站在唱盤台等你，不再推門一次；重新整理回來也是
    // 第 I 波 I-2（合併後修正）：要挑上場（換輪、中繼點開局、上場那張賣掉）＝先挑：這一位的切磋邀請等挑完（go('night') 再來）才開、主線客人也先在門外——
    //   切磋用這一輪上場那幾張（SPEC-I §5.6；engine encAccept 也擋 lineupDue），30 秒沒理他不會在挑上場時偷跑
    //   （一輪中途賣掉上場那張時主線客人已經在對戰台＝照舊站著：luHold 只擋還沒走過去的）
    //   v7 b3 的一趟（PLAN 裁定 17）：換輪不跳面板，所以也不用先擋——主線客人照常走到對戰台、切磋邀請照常開（接受時照列上那五張送出：sparAccept 的 lu7Send）
    var luDue = luDueNow(r), lu7 = luDue && v7r(r, 'b3'), luHold = luDue && !lu7 && UI.atTable !== tableKey(r);
    // 切磋（SPEC-H §7.3）：熟客佔著對戰台（邀請、打完回來、作廢那句）＝這一位主線客人先在門外等（q1＝他，同藏家那條）
    var sp = waits && !luHold ? sparNight(r) : null;
    var q = waits && !sp && !luHold ? [r.order[r.idx + 1], r.order[r.idx + 2]] : [nx, r.order[r.idx + 1]];
    if (waits && !sp && !luHold) guestToTable(r); else if (!waits) { hideActor('f'); stg('door', 'close'); }
    if (q[0]) { place('q1', 'q1', enemySpr(C.enemies[q[0]])); stg('sil', 'q1', true); } else hideActor('q1');
    if (q[1]) { place('q2', 'q2', enemySpr(C.enemies[q[1]])); stg('sil', 'q2', true); } else hideActor('q2');
    var dFirst = -1;                                               // 第 I 波 I-3b：杯子旁寫「還剩幾位」的那一位（熱美式／高粱罩到的第一位）
    var a3 = v7r(r, 'a3');                                         // v7 畫面第三段：頭像下多一行「主打○○」（PLAN §1-i、裁定 15）
    var row = E.roundGuests(r, C).map(function (g, i) {
      if (g.drink && !g.done && dFirst < 0) dFirst = i;
      var en = C.enemies[g.id] || {}, pl = TU('pos', { n: g.pos });
      // 稱號（第 A 波 3；engine guestTitle：每 2 位換一次、藏家／跟名字一樣＝null）：頭像下緣一塊小名牌（壓在頭像上，不多佔一行：375×548 店景不再縮）
      //   「○○級」（titleTx）；放不下的用短寫（C.trial.titlesShort：地下廠牌主理人 → 廠牌主理人；aria-label 照全名）；6 字以上的名牌收一號（.lg），其他 10 px
      var tt = titleTx(g.title), ts = titleTx(g.title && ((C.trial || {}).titlesShort || {})[g.title] || g.title);
      // v7 a3 的一趟：稱號籤照留，下面接主打色（屬性色底白字、全名；沒有稱號籤的＝傳說藏家，上緣多 2px .solo）；讀屏字接在名字後面
      var mz = a3 && g.main && E.ZH && E.ZH[g.main] ? V7U('nightMain', { a: E.ZH[g.main] }) : '';
      // v143 S-07（新牌桌）：頭像右下一顆小「i」＝點得開；稱號不掛在這裡（跟同名的客人分不開），點開的卡片寫「稱號：○○級」；藏家頭像上掛他那張最高幾星
      var i10 = !!flowT('seven'), n7 = i10 && g.cls === 'boss' && !g.done ? bossTop(r) : 0;
      if (i10) { ts = ''; if (tt) tt = TU('titleLine', { t: tt }); }
      var m7 = mz ? '<span class="v7m' + (ts ? '' : ' solo') + '" style="--bc:var(--' + esc(g.main) + ')" aria-hidden="true">' + esc(mz) + '</span>' : '';
      return '<button type="button" class="nc' + (g.done ? ' done' : '') + (g.skip ? ' skip' : '') + (g.cur ? ' cur' : '') + (g.cls === 'elite' ? ' elite' : '') + (g.cls === 'boss' ? ' boss' : '') + '" data-i="' + i + '" data-tut="night-' + i + '" aria-label="' + esc(pl + ' ' + en.name + (tt ? ' ' + tt : '') + (mz ? ' ' + mz : '') + (g.fortunes ? ' ' + (((C.waveC || {}).fairStations || {}).fortune || '') + (g.omen ? ' ' + WU('mkOmenTag') : '') : g.fortune ? ' ' + ((C.waveC || {}).stations || {}).fortune : '') + (g.dare ? ' ' + ((C.waveC || {}).stations || {}).dare : '') + drinkAria(g, r)) + '">' +
        '<span class="ps">' + esc(pl) + '</span><span class="hd">' + headHTML(enemySpr(en), 30) + (g.done ? '<span class="ok" aria-hidden="true">✓</span>' : '') + stallMarks(g) + drinkMark(g, r, dFirst === i) + (i10 && !g.done ? '<span class="ni" aria-hidden="true">i</span>' : '') + '</span>' +
        (ts ? '<span class="tl' + (ts.length >= 6 ? ' lg' : '') + '">' + esc(ts) + '</span>' : '') + m7 + '<span class="nm">' + esc(en.name || '') + '</span>' + (n7 ? '<span class="n7">' + esc(FLU('seven', { n: n7 })) + '</span>' : '') + '</button>';     // 名字一律寫身分（FIXLIST 6；COPY-15）：菁英／藏家用頭像的框分
    }).join('');
    var nen = C.enemies[nx] || {}, toCp = E.toCheckpoint(r, C), luRow = luRowHTML(r);   // 第 I 波 I-2：上場列（上場制那幾輪；關著＝空字串）
    var next = again && FLU('nextAgain', { n: r.pos, name: nen.name || '' });
    var pre16 = v16r(r, 'up') && !!PR();                           // v16：最下面只有一顆「去唱盤台 ▸」（他的資料、要哪一樣、挑戰都在開打前畫面）
    var w15 = WT() && !pre16 ? WT().night(r, { name: nen.name || '', next: TU('next', { n: r.pos, name: nen.name || '' }), again: next || '', ask: askBarHTML(r), ace: nen.boss && !isOwned(r.bossCard) ? r.bossCard : null, fresh: UI.wtAt !== tableKey(r) }) : ''; UI.wtAt = tableKey(r);   // v15：打贏他，你要哪一樣（舊的一趟＝''）；他那張王牌已經有了＝不寫「還有他那張」（打贏也不會多一張）
    // v160（店主 2026-12-27：「把這個縮小到最下方 點擊才顯示 平常是很簡易的縮圖 然後不要有那個很佔版面的去唱盤台」）：平常只有一條小頭像，點了往上拉出原本那一塊
    var ask20 = pre16 ? askBarHTML(r) : '', mini = pre16 ? '<button type="button" class="nmini" data-a="more" aria-expanded="false" aria-controls="nbox" aria-label="' + esc(TU('round', { r: r.round }) + '：這一輪的五位，點開看') + '"><span class="ms">' + E.roundGuests(r, C).map(function (g) {
      var en = C.enemies[g.id] || {}; return '<span class="mh' + (g.done ? ' done' : '') + (g.cur ? ' cur' : '') + (g.cls === 'boss' ? ' boss' : '') + '">' + headHTML(enemySpr(en), 30) + (g.done ? '<i>✓</i>' : '') + '</span>'; }).join('') + '</span>' +
      (toRecordN(r) && !counterNew7(r) ? '<small class="rec" data-tut="to-record">' + esc(TU('toRecord', { n: toRecordN(r) })) + '</small>' : '') + '<span class="mu" aria-hidden="true">▲</span></button>' + (counterNew7(r) ? '<button type="button" class="v7ct ct21" data-a="counter" aria-label="' + esc(V7U('counterNewAria')) + '"><span>' + esc(V7U('counterNew')) + '</span></button>' : '') + (sideList(r).length ? '<button type="button" class="nq" data-a="side" aria-expanded="false" aria-controls="sbox" aria-label="' + esc(((V20() || {}).side || {}).t || '') + '"><b class="mq">!</b></button>' : '') : '';
    UI.bub20 = pre16 && (waits || (nen.boss && E.nextStep(r) === 'fight')) ? r : null;   // v162：傳說藏家還在門外也要有泡泡（大鈕拿掉以後，第 10 位店裡看不出要點唱盤台）
    var h = '<div class="lb-night' + (luRow ? ' lu' : '') + (a3 ? ' v7a' : '') + (flowT('seven') ? ' ten' : '') + (w15 ? ' wt' : '') + (pre16 ? ' p16' : '') + '" data-tut="night-box">' + (pre16 ? mini + '<div class="nbox" id="nbox" hidden>' : '') + '<div class="nh"><b>' + esc(TU('round', { r: r.round })) + '</b>' + tierTagHTML(r) + (flowT('cpInfo') ? '<button type="button" class="sub" data-a="cpinfo" aria-expanded="false">' : '<span class="sub">') +
        esc([again ? FLU('againSub') : toCp != null ? TU('toCheckpoint', { n: toCp }) : '', pleaText(r)].filter(Boolean).join('・')) + (flowT('cpInfo') ? '<i class="ni" aria-hidden="true">i</i></button>' : '</span>') + '</div>' +
      '<div class="nrow" data-tut="night">' + row + '</div>' + luRow + (w15 || (pre16 ? ask20 : askBarHTML(r)) + (pre16 ? '' :   // v8 委託：「下一位」上面那條細條（沒有委託＝空字串）；v15 的一趟＝整塊換成那兩顆鈕（want.js），委託縮成標題右邊的小框
      '<button type="button" class="lb-btn pri big wide key" data-a="go" data-tut="night-next">' + esc(next || TU('next', { n: r.pos, name: nen.name || '' })) + '</button>')) + (pre16 ? '</div><div class="nbox sbox" id="sbox" hidden></div>' : '') + '</div>' +
      bagLineHTML(r);
    var box = el('div', 'lb-screen', h); panel.appendChild(box);
    guardClicks(box); if (w15) { spotGuard(box); if (/^(?:reward|duel)$/.test(UI.trail[UI.trail.length - 2] || '')) box._stick = '.wt-b,[data-a=go]'; }          // v15：兩顆鈕比原本高，剛好疊在領獎頁「收這張」上面 → 同一個地方緊接著的那一下不算（不然還沒逛店、沒選就開打了）
    cpFit(box, again ? null : toCp, pleaText(r));
    if (w15) WT().fit(box, function () { return nightFits(box); });
    if (pre16) { if (UI.got20) { var g20 = got20View(UI.got20); UI.got20 = null; if (g20) ownerSoon(V20U('man', { t: g20.label })); } spotGuard(box); nightMini(box); qs('.lb-night', box).insertAdjacentHTML('beforeend', '<button type="button" class="go20" data-a="go" data-tut="night-next">' + esc(PR().U('go') + '：' + PR().U(again ? 'again' : !waits ? 'late' : 'wait', { name: nen.name || '' })) + '</button>'); }   // 畫面上不放這顆鈕（點唱盤台、站在旁邊的那位、上面的唱片泡泡）；鍵盤與讀屏照樣走得到
    if (w15 || pre16) {   // 點站在唱盤台那位＝點唱盤台（照左邊那一樣開打；切磋邀請中先開邀請，跟 stageTap 'duel' 同一條）。跟著他走的熱點，離開來客畫面就拿掉
      stg('addHot', { id: 'want-f', follow: 'f', rel: [-13, -44, 26, 46], action: 'duel', label: nen.name || '', noSparkle: true, minY: 200, noLabel: true });
      UI.offs.push(function () { stg('removeHot', 'want-f'); });
    }
    else askFit(box);   // v8 委託細條：矮螢幕放不下＝收成「下一位」左邊一格（沒有委託＝什麼都不做）
    evNight(r);         // v16 店裡的「！」：有哪幾顆、來賣唱片的人站好
    // 鏡頭 night（layout 有才用；沒有 stage 退回 full）：放不下整間店時從牆頂往下裁、留下面（第 A 波 1：客人在對戰台等你，唱盤區要看得到；
    //   原本 anchor top 留門口牆 FEATURE／PICKS 的名牌）。minH 290：375×548 門口牆的封面、門照樣點得到，名牌被裁掉
    cam(pre16 ? 'night' : 'night0', 'map', 600, pre16 ? Math.ceil(naturalH(box) + 4) : Math.max(170, Math.ceil(naturalH(box) + 6)));
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a],[data-i]'); if (!b || UI.going) return;
      if (b.hasAttribute('data-i')) { sfx('tick'); guestSheet(+b.getAttribute('data-i')); return; }
      var a = b.getAttribute('data-a');
      if (a === 'more') { sfx('tick'); box.mini20(); return; }
      if (a === 'side') { sfx('tick'); box.side20(); return; }
      if (a === 'sgo') { sideGo(box, r, b.getAttribute('data-go')); return; }
      if (a === 'go') nextGuest(b.hasAttribute('data-want') ? +b.getAttribute('data-want') : undefined);
      else if (a === 'cpinfo') cpInfoPop(b, r);                    // v143 S-07：中繼點、說情那行點開＝兩行小卡
      else if (a === 'me') meSheet(r);
      else if (a === 'bag' || a === 'lineup') bagSheet(r);
      else if (a === 'relics') relicSheet(r);
      else if (a === 'luSwap') { sfx('tick'); if (luDueNow(r)) luPanel(r, 'due'); else bagSheet(r); }   // v7 b3：上場列右端「換」＝開現成的上場面板（只有還沒挑的時候才有這顆）
      else if (a === 'counter') { sfx('tick'); if (E.canShop(r) && econ() && econ().openRelicShop) econCall('openRelicShop'); }   // v7 c2：底欄「櫃檯到貨」＝直接開櫃檯抽屜（配件那一頁）
      else if (a === 'v8ask') askBarTap(r, b);                     // v8 委託：細條
    });
    // 再挑戰一趟挑到一半（重新整理、關掉）：特價區還沒挑 → 先挑完才叫得了第 1 位客人（§2.5.2；只在第 1 位之前，裁定 4）
    if (E.canBargainPick(r)) {
      UI.going = true;
      later(function () {
        if (UI.screen !== 'night') return;
        bargainPickFlow((C.shopUi && C.shopUi.bargainPrompt) || '').then(function () { UI.going = false; if (UI.screen === 'night') go('night'); });
      }, 300);
      return;
    }
    // 頂點卡試做（?apex=1）：這份存檔第一次開旗標、第 1 位開打前＝老闆說一句、跳挑王牌面板（apexIntroOnNight；旗標關時不走）
    //   沒得挑（只收到一張）＝老闆只說那句：下面的提示都晚 sayMs 再出（不跟老闆那句疊）
    // 第 I 波 I-2：要挑上場（換輪沒攤位、中繼點選秀完、上場那張賣掉）＝來客畫面一進來就開上場面板（蓋住來客那塊；其他提示等下一次來客畫面）
    //   v7 b3 的一趟（PLAN 裁定 17、§2-2）：不自己跳。上場列先擺 lineupPolicy 那五張＋「換」；老闆那句（save.seen.lineup）從「面板第一次跳出來時說」改成「這一列第一次出現時說」
    if (luDue && !lu7) { luPanel(r, 'due'); return; }
    //   舊的一趟這一句是在面板開著時說的（面板擋著，店內通知等它關掉才出）；v7 沒有面板擋：後面排隊的提示與店內通知（shopNotes：今天留了一張…）往後讓 lu7Say 毫秒，不蓋掉這一句
    var lu7Say = 0;
    // v8.2 S3（NOTES-U6）：一位一則。上場列這一輪第一次出現（還沒挑＝「換」），或這一位被別則排掉、下一位那一列已定時再講；輪到（f1Take）才講、才記看過
    var luF1 = f1On(r) && !seenQ('lineup') && !UI.auto && (lu7 || (v7r(r, 'b3') && !!luRow));
    //   v8.3 T3（rev3 N1b；NOTES-U8）：這一位輪不到上場那句（第一晚教學先、或這一格已經講過別則）＝後面的提示不用讓 lu7Say（那句這一位不講）。第一晚那則先報名，輪不輪得到才算得準
    if (luF1 && !save.seen.night && !UI.auto && !(UI.quietNight || !!sp)) f1Want(r, 'night');
    //   v8.3 T3：換輪那一位現在就講（市集收攤回來）＝收攤的錢、demo 那幾顆吐司還在的話先等它們收掉（最多 4 秒；同 v8FirstSay／shopNotes 等安靜），不讓老闆那句被吐司蓋住
    if (luF1) { f1Want(r, 'lineup'); lu7Say = f1Can(r, 'lineup') ? 4650 : 0; later(function () {
      var luN0 = 0, luIv = setInterval(function () {
        if (UI.screen !== 'night' || save.run !== r || save.seen.lineup) return clearInterval(luIv);
        if (qs('.lb-toast:not(.out)', app()) && ++luN0 < 20) return;
        clearInterval(luIv);
        if (!f1Take(r, 'lineup')) return;
        save.seen.lineup = true; persist(); if (UI.camName === 'strip') toast(LU('first'), 'keep long'); else stageSay('o', LU('first'), 'owner', 4200);
      }, 200 / speed());
      UI.offs.push(function () { clearInterval(luIv); });
    }, 450); }
    else if (lu7 && !seenQ('lineup') && !UI.auto) { save.seen.lineup = true; persist(); lu7Say = 4650; later(function () { if (UI.screen !== 'night' || save.run !== r) return; if (UI.camName === 'strip') toast(LU('first'), 'keep long'); else stageSay('o', LU('first'), 'owner', 4200); }, 450); }
    var intro = apexIntroOnNight(r);
    if (intro === 'panel') return;
    // v143 S-04 先回店裡準備：第一次回來老闆說一句（一輩子一次）；這一次來客畫面不再排別的提示
    var agSay = !!again && !UI.auto && !seenQ('again') && !!FLU('againSay');
    if (agSay) later(function () {
      if (UI.screen !== 'night' || save.run !== r || save.seen.again) return;
      save.seen.again = true; persist(); stageSay('o', FLU('againSay'), 'owner', 3200);
    }, 500);
    var a2ms = ace2Say(r);                               // v10：剛好湊滿三場＝老闆拿出同一派的第二張
    // v7 C3 帶一件（PLAN §1-j）：接在挑王牌面板之後（這一趟沒有跳挑王牌面板＝一進來就開）。剛換完王牌重畫的那一次（quietNight）留給面板關掉之後那一次重畫
    if (r.carryAsk) { if (carryDue(r) && !UI.auto) { UI.quietNight = false; carryFlow(r); return; } delete r.carryAsk; persist(); }
    var sayMs = (intro === 'said' ? 2600 : 0) + lu7Say + a2ms;
    // 換王牌的一次性提示（店主 11-13；save.seen.aceSwap）：第 1 位開打前、第一次來客的提示（nightIntro）看過之後才出——老闆頭上閃一下＋吐司「想換王牌，點老闆。」
    //   解鎖制（店主 11-16）：沒東西可換（只解鎖一派）先不提示，等第一次打倒傳說藏家解鎖了別派再說
    var ten = !!flowT('bossSay');                                // v143 S-11（新牌桌）：下面換王牌、賣給老闆兩則改由 flowNight 排隊講；「其他流派還鎖著」不講了（打贏藏家那頁會寫解鎖了哪一派）
    var aceHintNow = !ten && !sp && save.seen.night && !seenQ('aceSwap') && !UI.auto && E.canSwitchAce(r, C) && canSwapAny(r);
    if (aceHintNow) f1Want(r, 'aceSwap');                        // v8.2 S3：一位一則（輪不到＝不記看過，下一位再說）
    if (aceHintNow) later(function () {
      if (UI.screen !== 'night' || !save.run || !E.canSwitchAce(save.run, C) || !canSwapAny(save.run) || save.seen.aceSwap || !f1Take(save.run, 'aceSwap')) return;
      save.seen.aceSwap = true; persist();
      stg('emote', 'o', 'excl', 2600);
      toast(TU('aceHint'));
    }, 700 + sayMs);
    var quiet = UI.quietNight || !!sp || agSay; UI.quietNight = false;  // 剛換完王牌重畫：這一次不再排第一次來客的提示（審查：三則訊息疊在一起）；切磋的熟客在對戰台時也不排（下一次來客畫面再說）
    // 櫃檯提示（counterSell）與流派還鎖著（lockHint）同一次只出一則、也不會永遠擋掉對方（主線合併 11-16：原本「包包賣回的提示優先、同一次不疊」，
    //   第 A 波把包包賣回提示換成櫃檯提示）：
    //   ① 櫃檯提示先排：兩位客人之間、包包 ≥ BAG_HINT_AT 張才成立；出過記 seen.counterSell（自己打開過「賣給老闆」也記）＝之後不再擋 lockHint
    //   ② lockHint 只在第 1 位開打前成立：同一次櫃檯提示真的出了（sellHinted）就不出、下一趟第 1 位再出；櫃檯提示這次沒出成（面板開著）＝lockHint 照樣出
    //   平常撞不到：第一晚櫃檯提示要等老闆四句看過（seen.night），lockHint 等四句看完才出；第一趟第 1 位包包 8 張（櫃檯提示不成立）。
    //   只有第二趟起帶 3 張種子開局（包包 10 張）、lockHint 還沒出過時兩則都成立
    if (ten) flowNight(r, quiet);
    var sellHintNow = !ten && !aceHintNow && !quiet && save.seen.night && !seenQ('counterSell') && !UI.auto && E.canShop(r) && r.bag.length >= BAG_HINT_AT;
    var sellHinted = false;
    // 「拿去櫃檯賣給老闆」的一次性提示（save.seen.counterSell；第 A 波 5：移出包包只走櫃檯）：第一次來客的提示看過之後、兩位客人之間、包包長到 BAG_HINT_AT 張以上——
    //   老闆頭上閃一下（！）＋櫃檯描框一下＋吐司「包包越塞越滿？拿去櫃檯賣給老闆，半價。」（不提示的話牌組只會越收越大）。
    //   自己打開過「賣給老闆」就不再出；同一次不跟換王牌的提示疊。
    //   鍵換成 counterSell（審查 A-2）：舊版的 seen.bagSell 在舊提示出過、或兩位客人之間點開包包就設了——玩過舊版的人會永遠看不到新的賣法
    //   提示出過之後，這一次來客畫面點櫃檯直接開「賣給老闆」分頁（UI.sellNudge；描框的是櫃檯，點了卻開配件＝審查 A-9）
    if (sellHintNow) f1Want(r, 'counterSell');                    // v8.2 S3：一位一則
    if (sellHintNow) later(function () {
      var rr = save.run;
      if (UI.screen !== 'night' || !rr || save.seen.counterSell || !E.canShop(rr) || rr.bag.length < BAG_HINT_AT || qs('.lb-sheet.float', app()) || qs('.ec-drawer', app()) || !f1Take(rr, 'counterSell')) return;
      sellHinted = true;
      save.seen.counterSell = true; persist();
      UI.sellNudge = rr;
      stg('emote', 'o', 'excl', 2600);
      stg('highlight', [{ ids: ['counter'] }]); later(function () { if (UI.screen === 'night' && !qs('.ec-drawer', app())) stg('highlight', []); }, 2600);
      toast(SHU('bagSellHint'), 'long');
    }, 700 + sayMs);
    // 流派還鎖著的一次性提示（審查 11-16；save.seen.unlockHint）：只解鎖一派（沒得換）、第 1 位開打前＝老闆頭上閃一下＋吐司
    //   「其他流派還鎖著：打倒傳說藏家，解鎖經典流。」（序章 O9 那一挑定下初始流派，之前畫面上沒地方講其他派怎麼來；矮螢幕標題那行又收起來）。
    //   跟「想換王牌」那則不會同時成立；跟櫃檯提示見上面（櫃檯提示先，同一次出了就不疊）。第一晚（第一次來客的老闆四句還沒看過）＝等那幾句看完才出
    //   v6 第 3 段出貨：每派兩張＝一開始就換得了（canSwapAny），「想換王牌」那則先出；有鎖著的派＝下一次來客畫面輪到這則（同一次不疊）
    var lockOk = function () { return assistShip() || !canSwapAny(r); };
    //   v8.3 T4（NOTES-U8）：一位一則排程開著（v8 快照）＝第 1 輪打倒傳說藏家之前（第 1–5 位的來客畫面）都能講，不再只限第 1 位開打前；跟櫃檯提示誰先照 F1_PRI（流派那則有期限、排前面）。
    //   排程沒開（?v8=0、沒有快照）＝照舊第 1 位開打前、櫃檯提示先
    var lockWin = function () { return f1On(r) ? r.round === 1 && !r.over : E.canSwitchAce(r, C); };
    if (!ten && !aceHintNow && !quiet && !UI.auto && !seenQ('unlockHint') && lockWin() && lockOk()) {
      var lockHint = function () {      // 回 true＝不用再等（出了，或已經不適用）
        if (UI.screen !== 'night' || save.run !== r || save.seen.unlockHint || sellHinted || !lockWin() || !lockOk()) return true;
        var tt = D.getElementById('tut');
        if (!save.seen.night || UI.going || (tt && /\bon\b/.test(tt.className)) || qs(':scope > .lb-sheet', UI.panel) || qs('.lb-sheet.float', app())) return false;
        if (f1On(r) && qs('.ec-drawer', app())) return false;       // v8.4 V5（rev4 N2）：跟櫃檯提示一樣等經濟抽屜收掉再講（只在排程開著＝會輪詢時；v8 關照舊一次）
        var nx = E.nextUnlock ? E.nextUnlock(unlockedNow()) : null; if (!nx) return true;
        if (!f1Take(r, 'unlockHint')) return true;                 // v8.2 S3：這一位輪不到（不記看過，下一位再說）
        save.seen.unlockHint = true; persist();
        stg('emote', 'o', 'excl', 2600);
        toast(TU('lockHint', tierVars(nx)), 'long');
        return true;
      };
      if (E.nextUnlock && E.nextUnlock(unlockedNow())) f1Want(r, 'unlockHint');   // v8.2 S3：一位一則（v8.3 T4：櫃檯提示也排了＝照 F1_PRI 流派那則先；排程沒開 f1Want 不做事）
      if (save.seen.night && !f1On(r)) later(lockHint, 700 + sayMs + (sellHintNow ? 60 : 0));   // 櫃檯提示排在前面：同一個時間點先讓它出
      else if (save.seen.night) later(function () {                // v8.3 T4：佔了這一位就要講得出來：那一刻有面板、教學泡泡擋著＝等它們收掉再講（不是一次沒出就整位白佔）
        if (lockHint()) return; var lhIv0 = setInterval(function () { if (lockHint()) clearInterval(lhIv0); }, 400); UI.offs.push(function () { clearInterval(lhIv0); });
      }, 700 + sayMs + (sellHintNow ? 60 : 0));
      else { var lhIv = setInterval(function () { if (lockHint()) clearInterval(lhIv); }, 400); UI.offs.push(function () { clearInterval(lhIv); }); }
    }
    if (!quiet) shopNotes(r, 700 + sayMs);
    if (!quiet && !UI.auto) v8FirstSay(r);                       // v8 盲選、委託的第一次：老闆那句泡泡（不擋操作）
    if (!save.seen.night && !UI.auto && !quiet) f1Want(r, 'night');   // v8.2 S3：第一晚那幾句教學最優先（這一位其他的順延）
    if (!save.seen.night && !UI.auto && !quiet && v9r(r, 'duel.board')) { UI.nightDue = Date.now() + (700 + sayMs) / speed() + 1500; nightGuard(); }   // v12 S-01：這三句先講，唱盤台那位的開場白等講完
    if (!save.seen.night && !UI.auto && !quiet) later(function nf1() {
      // 新牌桌的一趟：剛進來那 0.7 秒就點開箱子、櫃檯、唱片資訊、？、⏸ 的＝等那一頁關掉再講（這三句接住整片點擊，不能蓋在別的頁上面）
      if (UI.screen === 'night' && save.run === r && v9r(r, 'duel.board') && nightCovered()) { UI.nightDue = Date.now() + 1500; later(nf1, 300 * speed()); return; }
      if (UI.screen !== 'night' || !f1Take(r, 'night')) { UI.nightDue = 0; return; }
      // 整個名單（含「第 n 輪」那行）當目標：泡泡放在名單上面，不蓋標題（RT-11）。新牌桌的一趟三句各圈各的（nightFirst）
      try { nightFirst(r); } catch (e) { console.error(e); }
    }, 700 + sayMs);
    if (pre16 && UI.preStay === tableKey(r)) later(function () { if (UI.screen === 'night' && save.run === r && UI.atTable === tableKey(r) && !UI.going) { var t = PR().staySay(nx); if (t) stageSay('f', t, null, 2600); } }, 420);   // v16 先不打：他回一句
    UI.preStay = null;
    if (!quiet) v12ShopSay(r);                                   // v12 S-01、S-02：打贏回到店裡老闆那句（聲望會帶到下一位／聲望剩不多、哪裡能補）
    autoAct(function () { var b = qs('[data-a=go]', box); if (b) b.click(); }, 300);
  };
  // ---- v16 開打前畫面（店主 2026-12-26；pre.js、dev/v16/SPEC.md §1）：你已經走到唱盤台另一邊。他嗆一句（大泡泡一直掛著），面板寫他的資料、打贏要哪一樣、挑戰、先不打／開打。
  //   這裡沒有花掉任何東西：重新整理＝回店裡（resumeRun → night），挑好的那一樣、挑戰開著都記在 run 裡
  SCREENS.pre = function () {
    var r = save.run; if (!r) return go('title');
    var X = PR(), P = X && E.preOf ? E.preOf(r, C) : null;
    if (!P || E.nextStep(r) !== 'fight') return resumeRun();
    var en = C.enemies[P.id] || {}, w = WT() ? WT().of(r) : null, again = E.againOf ? E.againOf(r) : null;
    setTop(posLabel(r), { help: true, pause: true });
    var panel = UI.panel; panel.classList.add('pre');
    UI.going = false; UI.keepP = false;
    stg('interact', 'none');
    resetPoses(); stg('sil', 'p', false); stg('sil', 'f', false);
    settle('o', 'counter', 'owner');
    UI.atTable = tableKey(r); stg('door', 'close');
    place('f', 'duelE', enemySpr(en)); place('p', 'duelP', 'player'); stg('faceTo', 'f', 'duelP'); stg('faceTo', 'p', 'duelE');
    hideActor('q1'); hideActor('q2');
    // 名字後面的籤、名字下面那行：達人／傳說藏家跟名字一樣就不寫；藏家寫他帶哪張、打贏解鎖哪一派（跟點頭像那張小卡同一套字）
    var tags = [], line = '', bc = P.cls === 'boss' && r.bossCard ? card(r.bossCard) : null;
    if (P.cls === 'elite') tags.push(TU('elite'));
    if (P.title) line = TU('titleLine', { t: titleTx(P.title) });
    if (P.cls === 'elite' && V16U('elite')) line = V16U('elite');
    if (bc) { var bt = E.tierOfApex ? E.tierOfApex(C, bc.id) : null, ch = choicesOf(r); line = [TU('bossCarry', { album: bc.album }), bt && r.unlock && ch.tiers.indexOf(bt) < 0 ? TU('bossUnlock', tierVars(bt)) : ''].filter(Boolean).join('，'); }
    var O = { name: en.name || '', spr: enemySpr(en), tags: tags.filter(function (t) { return t && t !== en.name; }), line: line, ace: en.boss && r.bossCard && !isOwned(r.bossCard) ? r.bossCard : null };
    var eye0 = lookNow(r, P.id); if (r.look20 && r.look20.p === r.pos && r.look20.ok) P.look20 = V20().cash | 0;   // v160 他先看你一眼
    var box = el('div', 'lb-screen pre16', X.html(P, w, O)); panel.appendChild(box);
    guardClicks(box); talkGuard(box, 500); box._stick = '[data-a=fight]';       // 店裡那顆「去唱盤台」剛好疊在「開打」上面：同一個地方緊接著的那一串不算
    X.fit(box, function () { return naturalH(box) <= preRoom(); });
    var h = naturalH(box) + 4; cam('pre', 'map', 520, h, h);
    var say0 = X.taunt(r), said = P.up && P.up.on ? '' : say0;
    var speak = function (t) { stageSay('f', t, null, 0); };
    if (eye0) later(function () { if (UI.screen === 'pre' && save.run === r) { speak(eye0); stg('emote', 'f', 'excl', 900); sfx('tick'); } }, 260);
    if (say0) later(function () { if (UI.screen === 'pre' && save.run === r) { said = said || say0; speak(said); stg('emote', 'f', 'excl', 900); sfx('tick'); } }, eye0 ? 2600 : 260);
    var redo = function () { P = E.preOf(r, C); w = WT() ? WT().of(r) : null; X.sync(box, P, w, O); };
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || UI.going || save.run !== r || UI.screen !== 'pre') return;
      var a = b.getAttribute('data-a'), x;
      if (a === 'pick') {
        if (P.up && P.up.on) { sfx('tick'); return; }                            // 挑戰開著：兩樣都有，不用挑
        if (w && w.kept) return;                                                 // 說情之後：講好的還在，不能改
        x = E.choose(r, C, { type: 'want', i: +b.getAttribute('data-want') }); if (x && x.error) { console.warn('[ui] want', x.error); return; }
        sfx('tick'); persist(); redo();
      } else if (a === 'up') {
        x = E.choose(r, C, { type: 'up', on: !(P.up && P.up.on) }); if (!x || x.error) { console.warn('[ui] up', x && x.error); return; }
        persist(); redo();
        if (P.up.on) { sfx('stamp'); speak(X.upSay(P.id) || say0); stg('emote', 'f', 'excl', 900); } else { sfx('tick'); if (say0) speak(say0); }
      } else if (a === 'stay') {
        sfx('tick'); UI.going = false; UI.preStay = tableKey(r); go('night');
      } else if (a === 'fight') preFight(r, again);
    });
    autoAct(function () { var b = qs('[data-a=fight]', box); if (b) b.click(); }, 320);
  };
  // 面板最多可以多高：留給唱盤台那一塊的高度（矮螢幕少一點，兩個人的頭跟泡泡要看得到）
  function preRoom() { var H = (UI.app || app()).offsetHeight || W.innerHeight; return H - 32 - (H < 600 ? 128 : H < 700 ? 150 : 200); }
  function preFight(r, again) {
    if (UI.going || UI.screen !== 'pre' || save.run !== r) return;
    UI.going = true; sfx('select');
    var w = WT() ? WT().of(r) : null; if (w && !w.boss && !w.kept && w.pick == null) want15(r, PR().pickOf(w));   // 沒點過＝亮著的那一張（左邊）
    beginFight(again ? { quick: true } : { enter: true });
  }
  // v143 S-07：這一輪藏家手上最高幾星（他帶的那張頂點卡；沒有＝0）
  function bossTop(r) { var c = r && r.bossCard ? card(r.bossCard) : null; return c && E.peak ? E.peak(c) | 0 : 0; }
  // v143：那一行放不下（360 寬又有試煉那顆章、或有備用的說情）＝先寫短，再不寫備用，最後只留後半句；字不切掉、後面的 ⓘ 一定看得到。整句在讀屏字
  function cpFit(box, cp, pl) {
    var b = qs('.nh button.sub', box), t = b && b.firstChild; if (!t || t.nodeType !== 3) return;
    var full = t.nodeValue, a0 = cp != null ? FLU('cpShort', { n: cp }) : full.split('・')[0], p1 = String(pl || '').split('・')[0], L = [[a0, pl], [a0, p1], [p1]];
    for (var i = 0; i < L.length && b.scrollWidth > b.clientWidth + 1; i++) t.nodeValue = L[i].filter(Boolean).join('・');
    if (t.nodeValue !== full) b.setAttribute('aria-label', full);
  }
  // v143 S-07：「離下個中繼點還有 n 位・輸了還能再打 1 次」點開＝兩行小卡（浮在那行上面）；再點那行、點小卡、點別的地方＝收
  function cpInfoPop(btn, r) {
    var nh = btn.closest('.nh'), old = nh && qs('.cp-pop', nh); if (!nh) return; sfx('tick');
    if (old) { if (old._off) old._off(); return; }
    var p = el('div', 'cp-pop', '<p>' + esc(FLU('cpInfo')) + '</p><p>' + esc(FLU('retryInfo')) + (r.retryLeft > 0 ? '' : '<b>' + esc(FLU('retryUsed')) + '</b>') + '</p>');
    p.setAttribute('role', 'status'); nh.appendChild(p); btn.setAttribute('aria-expanded', 'true');
    // 手指按下的那一刻就收；按在那行、小卡自己身上的等放開那一下（click）才收：先收掉的話，放開時會又打開一次，或點穿到底下的頭像
    var off = function (e) { if (e && (btn.contains(e.target) || p.contains(e.target))) return; D.removeEventListener('pointerdown', off, true); btn.setAttribute('aria-expanded', 'false'); p.remove(); };
    p._off = function () { off(); };
    p.addEventListener('click', function (e) { e.stopPropagation(); off(); });
    setTimeout(function () { if (p.isConnected) D.addEventListener('pointerdown', off, true); }, 0);
    UI.offs.push(function () { off(); });
  }
  // 來客畫面的店內通知（SPEC-B §3.7、§4.6、§5.3）：lotAll、lotHint、想要的上架（lot.told）、今日推薦沒收；一次一則，等沒有教學／面板／吐司才出
  function shopNotes(r, ms) {
    if (UI.auto) return;
    var L = r.shop && r.shop.lot, Q = [];
    // v8.2 S3（NOTES-U6）：新貨那兩則、今天留的那張是「第一次」那一類（一位一則；輪不到＝不記看過、這一位不講）；想要的上架、委託過期是當下的事，照舊
    if (L && L.src === 'all' && !seenQ('lotAll')) { f1Want(r, 'lotAll'); Q.push(function () { if (!f1Take(r, 'lotAll')) return false; save.seen.lotAll = true; persist(); stageSay('o', line('lotAll'), 'owner', 2800); return true; }); }
    if (L && r.idx > 0 && !seenQ('lotHint')) { f1Want(r, 'lotHint'); Q.push(function () { if (!f1Take(r, 'lotHint')) return false; save.seen.lotHint = true; persist(); stg('emote', 'o', 'excl', 2600); toast(line('lotHint'), 'long'); return true; }); }
    Q.push(function () { return wantNote(r); });
    var lapse = askLapse(r); if (lapse) Q.push(lapse);           // v8 委託過期那句（一件一次）
    if (!UI.dailyNagged && dailyCard() && E.canShop(r)) f1Want(r, 'dailyNew');
    Q.push(function () { if (UI.dailyNagged || !dailyCard() || !E.canShop(r) || !f1Take(r, 'dailyNew')) return false; UI.dailyNagged = true; UI.dailyNew = false; stageSay('o', line('dailyNew'), 'owner', 2600); return true; });
    var wait = Math.ceil(ms / speed() / 300), iv = setInterval(function () {   // 數拍子（測試會定住 Date）
      if (UI.screen !== 'night' || save.run !== r) return clearInterval(iv);
      var tt = D.getElementById('tut'), ci = CI(), X = econ();
      if (--wait > 0 || UI.going || UI.modal || UI.page || v12SayDue() || (tt && /\bon\b/.test(tt.className)) || (ci && ci.isOpen()) || (X && X.isOpen && X.isOpen()) ||
        qs('.lb-sheet', app()) || qs('.lb-toast:not(.out)', app()) || (+crowdCall('chatTill') || 0) > Date.now() || fSayTill() > Date.now() || (UI.oSayEl && (UI.oSayTill || 0) > Date.now())) return;   // 活店：店裡有人正在跟你聊、挑戰者正在講開場那句，等他講完；12-10 回饋六：老闆上一句還沒被點掉也等
      while (Q.length) if (Q.shift()()) { wait = Math.ceil(3000 / speed() / 300); return; }
      clearInterval(iv);
    }, 300);
    UI.offs.push(function () { clearInterval(iv); });
  }
  function wantNote(r) {
    var L = r.shop.lot; if (!L || !Array.isArray(L.want) || !L.want.length) return false;
    if (!Array.isArray(L.told)) L.told = [];
    var hit = [], B = r.shop.bins || {};
    Object.keys(B).forEach(function (k) { (B[k] || []).forEach(function (id) { if (L.want.indexOf(id) >= 0 && L.told.indexOf(id) < 0 && r.want && r.want.indexOf(id) >= 0 && card(id)) hit.push([id, k]); }); });
    if (!hit.length) return false;
    hit.forEach(function (x) { L.told.push(x[0]); }); persist();
    var B2 = C.bins || {}, keys = hit.map(function (x) { return x[1]; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    var b = B2[hit[0][1]] || {};
    // 箱子道具上的名牌是英文（JAZZ）：吐司帶英文、單張再括中文
    toast(hit.length > 1 ? SHU('wantOnShelfN', { n: hit.length, bins: keys.map(function (k) { return (B2[k] || {}).label || (B2[k] || {}).zh || k; }).join('、') })
      : SHU('wantOnShelf', { album: card(hit[0][0]).album, bin: b.label && b.zh ? b.label + '（' + b.zh + '）' : (b.zh || b.label || '') }), 'long');
    return true;
  }
  // 聲望那顆（來客的錢那條最左）：「聲望 10/14」，數字粗體、「聲望」兩字小一號
  function hpChipHTML(r) { return esc(TU('hp', { n: r.hp, max: r.maxHp })).replace(/^([^\d]*?)\s*(\d+\/\d+)/, function (m, k, n) { return (k ? '<span class="k">' + k + '</span>' : '') + '<b>' + n + '</b>'; }); }
  // v6 第 2 段（店主 11-28 第 8 條：聲望不再每場補滿）：沒滿＝數字換深金、下緣一條細條畫剩幾成（style.css .me.lack）；一半以下＝紅（.low）。滿的照舊
  function hpLackCls(r) { return r && r.hp < r.maxHp ? ' lack' + (r.hp * 2 <= r.maxHp ? ' low' : '') : ''; }
  function hpLackStyle(r) { return r && r.hp < r.maxHp ? ' style="--hpw:' + Math.max(0, Math.min(100, Math.round(100 * r.hp / Math.max(1, r.maxHp)))) + '%"' : ''; }
  // 點聲望那顆：等級、經驗、聲望、品味、底氣、聲望上限（品味／底氣：店主暫定的名字；旁邊一句說它在做什麼，審查 #11）
  function meSheet(r) {
    var need = xpNeedOf(trialT(r), r.level | 0);                     // 第 I 波 I-0：Lv1→2 只要 firstNeed
    var row = function (t, sub) { return '<li><b>' + esc(t) + '</b>' + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</li>'; };
    var html = '<div class="hd"><h3>' + esc(TU('level', { n: r.level })) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<ul class="lb-me' + (v9r(r, 'duel.board') ? ' v12' : '') + '">' + row(TU('hp', { n: r.hp, max: r.maxHp }), v9r(r, 'duel.board') ? zero12(r) : '') + row(TU('xp', { n: r.xp, need: need })) +
      row(TU('atk', { n: r.atk }), TU('atkHelp', { n: r.atk | 0 })) + row(TU('def', { n: r.def }), TU('defHelp', { n: r.def | 0 })) + (fix12(r) ? row(sh12('fixK'), fix12(r)) : row(TU('maxHp', { n: r.maxHp }))) +
      (r.fac && facDef(r.ace) ? row(facMineLine(r)) : '') + '</ul>';     // 第 D 波棒二：「本派：識貨、吸血」（帶派別的 run 才有）
    floatSheet(html, 'me');
  }
  // 客人的常聽頻率（v5 第六項第二期）：「常聽 ● 暴躁」（C.enemies[id].tune；顏色、名字照 C.tunes）。只上色、不進規則
  function guestTuneHTML(en) {
    var T = C.tunes || {}, k = en && en.tune, col = T.colors && T.colors[k];
    if (!col) return '';
    return '<div class="bl tn" data-tune="' + esc(k) + '"><b>' + esc(T.guest || '') + '</b><i style="--tn:' + esc(col) + '" aria-hidden="true"></i>' + esc((T.names || {})[k] || '') + '</div>';
  }
  // 點頭像：他是第幾位、名字、聲望（品味／底氣大於 0 才寫）、帶不帶王牌、口頭禪、常聽頻率
  function guestSheet(i) {
    var r = save.run, g = E.roundGuests(r, C)[i], id = g && g.id, en = C.enemies[id]; if (!en) return;
    var cur = g.cur, done = g.done, ln = (C.lines[id] && C.lines[id].line) || en.line || '';
    // 菁英／傳說藏家的籤：名字本身就是這個詞（傳說藏家）就不再加（審查 #15）
    var tag = function (t) { return t && t !== en.name ? '<span class="gtag">' + esc(t) + '</span>' : ''; };
    var tags = tag(g.cls === 'elite' ? TU('elite') : g.cls === 'boss' ? TU('boss') : '') + (g.hasAce ? tag(TU('hasAce')) : '');
    // 稱號（第 A 波 3）：不跟菁英／帶王牌放同一排小籤（看起來像分類，審查 A-6）——另起一行「稱號：○○級」
    var ttl = g.title ? '<div class="bl tl">' + esc(TU('titleLine', { t: titleTx(g.title) })) + '</div>' : '';
    // 聲望一行；品味／底氣各一行、後面一句說它在做什麼（客人的品味：扣到你就多扣；底氣跟你的一樣；審查 #11）
    var bl = ttl + '<div class="bl">' + esc('聲望 ' + g.hp) + '</div>' +
      (g.atk ? '<div class="bl st"><b>' + esc(TU('atk', { n: g.atk })) + '</b>' + esc(TU('eAtkHelp', { n: g.atk })) + '</div>' : '') +
      (g.def ? '<div class="bl st"><b>' + esc(TU('def', { n: g.def })) + '</b>' + esc(TU('defHelp', { n: g.def })) + '</div>' : '') +
      (!g.atk && !g.def && FLU('flat') ? '<div class="bl st">' + esc(FLU('flat')) + '</div>' : '') +                                       // v143 S-07
      (g.cls === 'elite' && FLU('eliteRelic') ? '<div class="bl st el">' + esc(FLU('eliteRelic')) + '</div>' : '') +
      // 常出哪一色（第 A 波 6：客人主屬性，engine roundGuests[i].main）：「常出：冷門」，屬性字上三軸色
      (g.main && E.ZH && E.ZH[g.main] ? '<div class="bl ma" data-main="' + esc(g.main) + '">' + colorZh(v7r(r, 'a3') ? V7U('guestMain', { attr: E.ZH[g.main] }) : TU('mainAttr', { attr: E.ZH[g.main] })) + '</div>' : '') + guestTuneHTML(en);
    // 解鎖制（店主 11-16）：傳說藏家帶哪張（run.bossCard，每輪可以不同）、打倒他會解鎖哪一派／收到這張（舊的 run 沒有 run.unlock：不寫，照舊）
    var bc = g.cls === 'boss' && r.unlock && r.bossCard ? card(r.bossCard) : null;
    if (bc) {
      var bt = E.tierOfApex ? E.tierOfApex(C, bc.id) : null, chs = choicesOf(r);
      var gain = bt && chs.tiers.indexOf(bt) < 0 ? TU('bossUnlock', tierVars(bt)) : (UI.apexTrial && chs.apex && chs.apex.indexOf(bc.id) < 0 ? TU('bossCollect') : '');   // 出貨模式不收集（藏家三派都開後帶 7 星預設王牌）
      bl += '<div class="bl st boss-ace"><b>' + esc(TU('bossCarry', { album: bc.album })) + '</b>' + esc(gain) + '</div>';
    }
    // 第 I 波 I-3a 市集翻籤（SPEC-I §6.3「籤記在來客條那位頭像上」）：點頭像看得到記在他身上的籤（攤位面板那幾句；凶籤紅字）。C 波（只有 fortune 物件）不寫，照舊
    if (Array.isArray(g.fortunes) && !done) bl += g.fortunes.map(slipLineHTML).join('');
    var lk = !done && V20() && V20().like[id]; if (lk && v16r(r, 'up') && canCharEdit()) bl += '<div class="bl st">' + esc(V20U('like', { t: lk.t })) + '</div>';   // v160 穿到他喜歡的，打贏多給錢
    var html = '<div class="hd"><h3>' + esc(TU('pos', { n: g.pos }) + '・' + (done ? TU('guestDone') : cur && FLU('againCur') && E.againOf && E.againOf(r) ? FLU('againCur') : cur ? TU('guestCur') : g.skip ? WU('cpSkip') : TU('guestLater'))) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<div class="pv-who"><div class="av">' + headHTML(enemySpr(en), 30) + '</div><div><b class="key">' + esc(en.name) + '</b>' +   // FIXLIST 6：只有名字（沒有副標、沒有誠實度）
      tags + bl + '</div></div>' +
      (ln ? '<div class="lb-habit"><span class="tx">' + esc([].concat(ln)[0]) + '</span></div>' : '') +
      '<div class="two">' + (cur ? '<button type="button" class="lb-btn pri big key" data-a="go">就他了</button>' : '') + '<button type="button" class="lb-btn big key" data-a="close">' + (cur ? '再看看' : '關閉') + '</button></div>';
    var s = floatSheet(html, flowT('seven') ? 'guest ten' : 'guest');
    s.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('[data-a=go]'))) return;
      // 攤位還沒逛完（第 C 波 SPEC-C §4.3-6）：「就他了」跟對戰台、箱子一樣回「先逛完今天的攤位。」，面板留著
      if (save.run && E.nextStep(save.run) === 'stall') { sfx('tick'); toast(stallBusyText()); return; }
      s.remove(); syncFloat(); nextGuest();
    });
  }
  // 一張籤 → 客人頭像面板的一行（引擎 roundGuests 的 fortunes；字＝C.waveC.ui 的 mkSlip*／mkOmen，跟攤位面板同一套）
  function slipLineHTML(f) {
    if (!f || typeof f !== 'object') return '';
    var q = f.ratio || {}, tx = '', Z = E.ZH || {}, MK = (W.DipPropsO && W.DipPropsO.MK_ICON) || {};
    if (f.slip === 'boss' || f.slip === 'elite') tx = WU(f.slip === 'boss' ? 'mkSlipBoss' : 'mkSlipElite', { c: q.c | 0, o: q.o | 0, h: q.h | 0 });
    else if (f.slip === 'aces') tx = (f.list || []).length ? WU('mkSlipAces', { list: f.list.map(function (x) { return WU('mkSlipAce', { pos: x.pos, attr: Z[x.attr] || '' }); }).join('、') }) : WU('mkSlipAcesNone');
    else if (f.slip === 'top') { var c = f.card && card(f.card), tA = c && ace10() && S12U('slipTop') && E.slipAce && E.slipAce(save.run, C, f); tx = tA ? S12U('slipTop', { album: c.album }) : c ? WU('mkSlipTopIs', { album: c.album }) : WU('mkSlipTop'); }   // 他也帶王牌（這張小卡上面寫著「帶 7 星」）：講明是王牌以外最大的
    else if (f.slip === 'omen') tx = f.src === 'gacha' ? WU('mkGachaBump', { pos: f.pos, n: f.atk | 0 }) : WU('mkOmen', { pos: f.pos, n: f.atk | 0 });   // I-3b 轉蛋「他也來轉了一顆」
    if (!tx) return '';
    return '<div class="bl ft' + (f.slip === 'omen' ? ' om' : '') + '">' + (MK.fortune && f.slip !== 'omen' ? '<span class="fi" aria-hidden="true">' + pix(MK.fortune, 12) + '</span>' : '') + '<span>' + esc(tx) + '</span></div>';
  }
  // 下一位推門進來：門 swing、他走進來說一句（推門那句），接著無縫推近成對決
  //   v15（want.js）：want＝點的是哪一顆（0 左、1 右）；點客人、點唱盤台、自動玩沒有給＝照左邊那一樣（引擎開打時補上）。擋法照舊排在前面，真的要開打了才寫進去
  function nextGuest(want) {
    var r = save.run;
    //   v7 b3 的一趟（PLAN 裁定 17）：不跳面板，照列上那五張直接送（lu7Send；不吐司），接著照常開打
    if (!UI.going && r && luDueNow(r) && UI.screen === 'night' && !lu7Send(r)) { sfx('tick'); luPanel(r, 'due'); return; }   // 第 I 波 I-2：還沒挑上場（面板被別的小面板蓋掉了）＝先挑
    if (UI.going || !r || E.nextStep(r) !== 'fight') return;
    if (r.carryAsk && UI.screen === 'night' && carryDue(r)) { sfx('tick'); carryFlow(r); return; }   // v7 C3：帶哪一件還沒挑（面板被別的東西擋掉了）＝先挑
    if (!UI.auto && UI.screen === 'night') { var A8 = askNow(); if (A8 && A8.state === 'got') { sfx('tick'); econCall('openAsk'); return; } }   // v8 委託：買到還沒決定交不交＝先回到確認（開打前就選）
    if (encLootPending(r)) return go('night');     // 切磋打贏還沒收／沒拿錢（§7.3-8）：「下一位」被擋、重開戰利品列
    var pre = v16r(r, 'up') && !!PR() && !UI.skipPre;   // v16：走過去先到開打前畫面，不直接開打（試玩面板「直接開打」的不停）
    if (!pre) want15(r, want);
    UI.going = true; UI.sellNudge = null;          // 開打：櫃檯那個「點了直接開賣給老闆」只在提示出過的那一次來客畫面
    sfx('select');
    qsa('.lb-sheet.float', app()).forEach(function (s) { s.remove(); }); syncFloat();
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}
    var id = r.order[r.idx], en = C.enemies[id] || {};
    var again = E.againOf ? E.againOf(r) : null;                   // v143 S-04：先回店裡準備過的那一場＝他就站在那裡，走過去直接開打（藏家也不再進場一次）
    if (en.boss && !again && !bossIn(r)) { later(function () { bossEnterFlow(); }, 200); return; }
    if (r.shop && r.shop.firstGuestInside) { r.shop.firstGuestInside = false; persist(); }
    // 切磋邀請中（熟客在對戰台）直接按「下一位」（SPEC-H §7.3-6；順序寫死）：他說一句改天、走動槽接手、往 frontleft 走；他離開對戰台 ≥38 格（clearP）才把主線客人放上去
    var clearP = sparInterrupt(r);
    if (!clearP && E.encPending(r) === 'offer') sparChoose({ type: 'encDecline' });   // 邀請還開著但畫面沒在演（重新整理後活店關著、出錯保底）：收尾，說情重打同一位不再出（審查修正 p2b）
    if (clearP) clearP.then(function () { if (UI.screen !== 'night' || save.run !== r) return; UI.atTable = tableKey(r); place('f', 'duelE', enemySpr(en)); stg('door', 'close'); sparQueue(r, true); });
    // 他在對戰台等（第 A 波 1）：你走到對戰台（duelP）就開打；他還在路上就一起過去（duelIn 把兩個人放到位）
    else if (UI.atTable !== tableKey(r)) { UI.atTable = tableKey(r); settle('f', 'duelE', enemySpr(en)); stg('sil', 'f', false); }
    var start = function () { if (UI.screen === 'night' && save.run === r) { if (pre) go('pre'); else beginFight(again ? { quick: true } : { enter: true }); } };
    crowdCall('clearDuel');                                   // 活店（SPEC-H §3.1）：開打清對戰區（被橫條切頭的、擋老闆去裁判與你走去對戰台的先走開）
    var p = stg('pos', 'p'), sp = stg('spot', 'duelP');
    if (UI.auto || !p || p.hidden || p.outside || !sp || (Math.round(p.x) === sp[0] && Math.round(p.y) === sp[1])) { later(function () { Promise.resolve(clearP).then(start); }, UI.auto ? 120 : 200); return; }
    stg('pose', 'p', null);
    Promise.all([stgP('walk', 'p', ['duelP'], 110), clearP]).then(start);   // 你同一時間就開始走：不讓你多等（走過去本來就要 0.7 秒以上）
  }
  // v15：講好哪一樣（engine choose want；開打過的＝不能改，舊的一趟＝沒有這一套＝什麼都不做）
  function want15(r, i) {
    var n0 = qs('.wt15.in', UI.panel); if (n0) n0.classList.remove('in');   // 換畫面時這一塊會搬進淡出的那一層，圖跳出來那一段會重播（圖先不見再跳一次）：開打就拿掉
    var w = WT() && WT().of(r); if (!w || w.boss || w.kept) return;
    i = (i === 1 && w.r) || !w.l ? 1 : 0; if (!(i ? w.r : w.l)) return;
    var x = E.choose(r, C, { type: 'want', i: i }); if (x && x.error) console.warn('[ui] want', x.error); else persist();
    WT().press(UI.panel, i);
  }
  // 包包（來客畫面包包條點開）：王牌＋包包每一張，只看、點封面開唱片資訊（第 A 波 5：移出包包只走櫃檯「賣給老闆」，包包面板不給賣）。
  //   包包不限張數（店主 11-16「可以無限多直到結束才重置」）：張數多了面板自己捲（標題列黏在上面），375×548 也不爆版。
  //   老闆送的、櫃裡帶來的標小籤；兩位客人之間說明那行指去櫃檯（C.shopUi.bagNote）
  var BAG_HINT_AT = 10;                                        // 「拿去櫃檯賣給老闆」的一次性提示：包包幾張以上才出（開局 7 張、序章那一趟 8 張；打贏兩三位之後）
  function bagSheet(r) {
    var tag = function (cls, t) { return '<span class="sdtag' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>'; };
    var shop = E.canShop(r), cd = cdOn(r), wn = washN(r);           // 片況（2026-12-24）：每張左下一顆貼紙、最上面一顆「洗片　n 張有雜音」（有得洗才出）、說明換成講左下角那顆
    var fx = ace10() ? (aceAbOf(aceIdOf(r), 1) || {}).short || '' : '';   // v10：王牌不拿來比星數，封面下寫它會做什麼，不寫三個星數
    var swA = ace10() && shop && canSwapAny(r) && (E.canSwitchAce(r, C) || E.canSwapAce(r, C));   // v10：手上有第二張（或這一趟還沒開打、解鎖了別派）＝王牌下面放「換王牌」，跟點老闆那顆同一條路
    var tiles = tileHTML(card(aceIdOf(r)), { text: false, stars: fx ? false : undefined, cls: 'acet', extra: (fx ? '<span class="afx">' + esc(fx) + '</span>' : '') + tag('at', '名盤') + (swA ? '<button type="button" class="lb-pickb key a10sw" data-aceswap="1">' + esc(T2().bag || '') + '</button>' : '') }) + r.bag.map(function (id) {
      var c = card(id); if (!c) return '';
      var sd = E.isSeed(r, C, id), gf = !sd && E.isGift(r, C, id);   // 從唱片櫃帶來的（種子）：小籤「櫃裡帶來」；老闆送的：逛店時標「老闆送的」
      return tileHTML(c, { text: false, store: isStore(id), starCard: luCardOf(r, id), v7: v7r(r, 'a3'), cnd: cd ? CD().g(id, r) : '', cndf: cd && CD().isFresh(id, r), tag: v8TagOf(r, id), fav: talFav(r, id), cls: (sd ? 'seed' : gf ? 'gift' : '') + luBagCls(r, id), extra: luBagTag(r, id) + (sd ? tag('', SHU('seedTag')) : gf ? tag('gf', SHU('giftTag')) : '') + luBagExtra(r, id) });
    }).join('');
    var note = shop && !hush('notes') ? '<p class="sub bgnote">' + esc(SHU('bagNote')) + '</p>' : '';
    var html = '<div class="hd"><h3>' + esc(bagText(bagN(r))) + '</h3>' + (shop ? '<span class="bgmoney">' + moneyHTML(r.money) + '</span>' : '') +
      '<button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      (wn ? '<button type="button" class="lb-btn wide key bgwash" data-a="wash">' + esc(CD().ui('wash')) + '<span class="n">' + esc(CD().washSub(r)) + '</span></button>' : '') +
      (hush('notes') ? (!cd && earNote(r) ? '<p class="sub">' + esc(earNote(r)) + '</p>' : '') : '<p class="sub">點封面看唱片資訊。' + (cd ? esc(CD().ui('bag')) : earNote(r) ? '<br>' + esc(earNote(r)) : '') + '</p>') + note + '<div class="lb-pick">' + tiles + '</div>';
    var s = floatSheet(html, 'bag tall' + (luOn(r) || wrOn(r) ? ' lu' : ''));
    // 第 I 波 I-2：新拿到的那張「換上場」→ 換掉哪一張？（換完重畫來客畫面的上場列）
    s.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-aceswap]')) { sfx('tick'); s.remove(); syncFloat(); if (UI.screen === 'night' && save.run === r) { if (!save.seen.aceSwap) { save.seen.aceSwap = true; persist(); } apexSwapFlow(false); } return; }
      if (e.target.closest && e.target.closest('[data-a=wash]')) { s.remove(); syncFloat(); if (UI.screen === 'night' && save.run === r) counterWash(); return; }   // 片況：開櫃檯那一套抽屜的「洗片」頁；關掉就回來客畫面（econCall）
      var b = e.target.closest && e.target.closest('[data-swap]'); if (!b) return;
      sfx('tick'); s.remove(); syncFloat();
      luSwapSheet(b.getAttribute('data-swap')).then(function (ok) { if (ok && UI.screen === 'night' && save.run === r) { UI.keepP = true; go('night'); } });
    });
    return s;
  }
  // 包包面板每一張（第 I 波 I-2；開關關著＝空字串）：上場／替補小籤、耐聽點、休息中、新拿到的「換上場」
  function luBagCls(r, id) { return luLive(r) && Array.isArray(r.lineup) && r.lineup.indexOf(id) >= 0 ? ' lu-on' : ''; }
  function luBagTag(r, id) {
    if (!luLive(r) || !Array.isArray(r.lineup)) return '';
    var t = r.lineup.indexOf(id) >= 0 ? LU('onTag') : (r.bench || []).indexOf(id) >= 0 ? LU('bench') : '';
    return t ? '<span class="sdtag lu">' + esc(t) + '</span>' : '';
  }
  function luBagExtra(r, id) {
    var h = earDotsHTML(r, id);
    if (wrOn(r) && luLive(r) && Array.isArray(r.lineup) && r.lineup.indexOf(id) < 0 && (r.rested || []).indexOf(id) >= 0 && wearOf(r, id).used) h += '<span class="sdtag rest">' + esc(WR('resting')) + '</span>';
    if (luSwapOk(r, id) && E.canShop(r)) h += '<button type="button" class="lb-pickb key lu-sw" data-swap="' + esc(id) + '">' + esc(LU('swapIn')) + '</button>';
    return h;
  }
  function relicSheet(r) {
    var html = '<div class="hd"><h3>發燒配件</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      (hush('notes') ? '' : '<p class="sub">' + esc((C.rules && C.rules.relics) || '') + '</p>') + '<div class="lb-opts">' + (r.relics.length ? r.relics.map(function (id) {
        var x = relicOf(id);
        return '<div class="lb-relic static' + gd12() + '"><span class="pix">' + relicIcon(id, 30) + g2Dot(id) + '</span><span class="tx"><span class="nm">' + esc(x.name) + '</span><span class="ds">' + ds12(x.desc) + '</span>' +
          g2More(id).map(function (t) { return '<span class="g2t">' + esc(t) + '</span>'; }).join('') + '</span></div>';   // v6 第 4 段 gear2：灰字、唱片架進度
      }).join('') : '<p class="sub">還沒有。序章收尾、打贏達人或藏家，或兩位客人之間到櫃檯買。</p>') + '</div>';
    floatSheet(html, 'relics');
  }

  // ---- 來客畫面點老闆（店主 11-13：開局不再挑王牌，想換跟老闆說＝換流派）：這一趟第 1 位開打前（engine.canSwitchAce）＝小選單「聊聊／換一張王牌」；
  //   打過第 1 位之後照舊只說一句（輪流提醒「下一趟開門前再說」）
  //   第 A 波 5：兩位客人之間點老闆＝櫃檯「賣給老闆」（移出包包只走這裡）；第 1 位開打前的小選單多一顆「賣給老闆」
  function counterSell(price, back) { sfx('tick'); econCall('openCounterSell', price > 0 ? { price: price, back: back } : undefined); }
  //   片況（2026-12-24）：找老闆洗片。washN(r)＝背包裡幾張有雜音；沒有片況、現在不能買賣、沒有一張洗得動＝0（那顆就不出）。sellRow＝「賣給老闆」那一列：有得洗就跟「洗片」並排，沒有＝原本那顆整寬的（n 0＝一個字都不變）
  function washN(r) { return cdOn(r) && econ() && typeof econ().openWash === 'function' && CD().canWash(r) ? CD().dirty(r).n : 0; }
  function washMenu(r) { return !!(cdOn(r) && econ() && typeof econ().openWash === 'function' && CD().washHere(r)); }   // 點老闆那張小卡：逛得了店就一直有「洗片」（規則頁寫「點老闆能洗」）；背包頁那顆照舊有雜音才出
  function counterWash() { sfx('tick'); econCall('openWash'); }
  // v18 移除標籤（店主 2026-12-27「可以也有地方能移除標籤 跟鑑定隨機給標籤是分開的」）：點老闆那張小卡多一顆，走到櫃檯開一頁（econ openStrip）
  function stripRow() {
    var r = save && save.run, U = C.v18 && C.v18.ui, n = E.stripList && r ? E.stripList(r, C).length : 0; if (!r || !U || !(E.v18Has && E.v18Has(r, 'strip')) || !econ() || typeof econ().openStrip !== 'function') return '';
    return '<button type="button" class="lb-btn big key col lb-strip18" data-a="ostrip"' + (n ? '' : ' disabled') + '>' + esc(U.strip) + '<span class="sub">' + esc(n ? fill(U.stripMany, { n: n }) : U.stripNone) + '</span></button>';
  }
  function counterStrip() { sfx('tick'); econCall('openStrip'); }
  function sellRow(n) {
    var t = esc(SHU('sellTab')); if (!n) return '<button type="button" class="lb-btn big wide key lb-ownersell" data-a="osell">' + t + '</button>';
    return '<div class="two lb-ownermenu wsh"><button type="button" class="lb-btn big key" data-a="osell">' + t + '</button>' +
      '<button type="button" class="lb-btn big key col" data-a="owash">' + esc(CD().ui('wash')) + '<span class="sub' + (CD().dirty().n ? '' : ' ok') + '">' + esc(CD().washSub()) + '</span></button></div>' + stripRow();
  }
  //   活店（SPEC-H §5.4；viaOwner＝點的是老闆、不是櫃檯，而且活店開著）：打過第 1 位之後點老闆也開小選單「聊聊／賣給老闆」（換一張王牌那顆不畫）；
  //   「聊聊」＝C.ownerChat 一段（ownerChatBeat）。活店關著（?crowd=0、自動化瀏覽器）或點櫃檯＝照現行
  function ownerTalk(viaOwner) {
    var r = save.run; if (!r) return;
    var sellOk = E.canShop(r) && !!econ() && typeof econ().openCounterSell === 'function';
    var live = !!viaOwner && crowdChatOn(), wn = !!viaOwner && sellOk && washMenu(r);   // 片況：點老闆才有洗片；點櫃檯照舊直接開買賣
    if (ace10() && (E.canSwitchAce(r, C) || E.canSwapAce(r, C)) && !(sellOk && !viaOwner && !E.canSwitchAce(r, C))) return ownerMenu10(r, live, sellOk, wn);   // 點的是櫃檯＝照舊直接開「賣給老闆」
    if (!E.canSwitchAce(r, C) && (live || wn)) {                     // 片況：原本這裡會直接跳進「賣給老闆」的（活店關著），有得洗就先開小選單
      sfx('tick');
      var hm = '<div class="hd"><h3>' + esc(TU('owner')) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
        '<button type="button" class="lb-btn big wide key lb-ownertalk" data-a="talk">' + esc(TU('aceTalk')) + '</button>' +
        (sellOk ? sellRow(wn) : '');
      var s2 = floatSheet(hm, 'owner');
      s2.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-a=talk],[data-a=osell],[data-a=owash],[data-a=ostrip]'); if (!b) return;
        s2.remove(); syncFloat();
        if (b.getAttribute('data-a') === 'ostrip') counterStrip(); else if (b.getAttribute('data-a') === 'owash') counterWash(); else if (b.getAttribute('data-a') === 'osell') counterSell(); else ownerTalk9(live);
      });
      return;
    }
    if (!E.canSwitchAce(r, C)) {
      if (sellOk) { counterSell(); return; }
      UI.ownerN = (UI.ownerN | 0) + 1;
      stageSay('o', (UI.ownerN % 2 ? line('aceLater') : '') || line('ownerHint', 'night'), 'owner', 2600);
      return;
    }
    sfx('tick');
    if (!save.seen.aceSwap) { save.seen.aceSwap = true; persist(); }   // 自己來找老闆了：「想換王牌，點老闆。」的提示不用再出
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}
    var a = card(aceIdOf(r)) || {};
    // 解鎖制（店主 11-16）：沒東西可換（只解鎖一派；旗標開＝這派也只收到一張）→「換一張王牌」改成說明、按不下去
    var can = canSwapAny(r);
    var swapB = can ? '<button type="button" class="lb-btn pri big key col" data-a="swap">' + esc(TU('aceSwap')) + '<span class="sub">' + esc(TU('aceSwapSub')) + '</span></button>'
      : '<button type="button" class="lb-btn big col ow-none" disabled><span class="lb">' + lockIcon(12) + esc(UI.apex ? AU('noneMore') : TU('aceSwapNone')) + '</span>' +
        '<span class="sub">' + esc(UI.apex ? AU('lockCard') : TU('aceLocked')) + '</span></button>';
    var html = '<div class="hd"><h3>' + esc(TU('owner')) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<p class="sub ow-now">' + esc(TU('aceNow', { title: (C.aceTitle || {})[r.ace] || '', album: a.album || '' })) + '</p>' +
      '<div class="two lb-ownermenu"><button type="button" class="lb-btn big key" data-a="talk">' + esc(TU('aceTalk')) + '</button>' + swapB + '</div>' +
      (sellOk ? sellRow(wn) : '');
    var s = floatSheet(html, 'owner');
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a=talk],[data-a=swap],[data-a=osell],[data-a=owash],[data-a=ostrip]'); if (!b) return;
      s.remove(); syncFloat();
      if (b.getAttribute('data-a') === 'ostrip') counterStrip(); else if (b.getAttribute('data-a') === 'owash') counterWash();
      else if (b.getAttribute('data-a') === 'osell') counterSell();
      else if (b.getAttribute('data-a') === 'talk') ownerTalk9(live);
      else if (UI.apex) apexSwapFlow(false);           // 頂點卡試做：三派 → 那派 15 張挑一張
      else aceSwapFlow();
    });
  }
  // v10 點老闆：你帶著的那張（封面＋它會做什麼＋第二張還差幾場）、換一張王牌（同一派隨時換；換別派只有第 1 位開打前）、聊聊、賣給老闆
  function ownerMenu10(r, live, sellOk, wn) {
    sfx('tick');
    if (!save.seen.aceSwap && canSwapAny(r)) { save.seen.aceSwap = true; persist(); }
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}
    var a = card(aceIdOf(r)) || {}, A = aceAbOf(a.id, 1) || {}, n = ace2Left(r.ace), swap = canSwapAny(r), ch = swap ? choicesOf(r) : null;
    var other = ch && !(ch.tiers.length > 1 && E.canSwitchAce(r, C)) ? (ch.apex || []).filter(function (id) { return id !== a.id && E.tierOfApex(C, id) === r.ace; })[0] : null;
    var html = '<div class="hd"><h3>' + esc(TU('owner')) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<div class="ow-ace">' + coverHTML(a, { badge: false }) + '<div class="t"><b class="k">名盤</b><div class="al">' + esc(a.album || '') + '</div>' +
      '<p class="tx">' + esc(AT('pickAb', { name: '\u0001', text: A.text || '' })).replace('\u0001', '<b>' + esc(A.name || '') + '</b>') + '</p>' +
      (n > 0 ? '<p class="lf">' + esc(fill(T2().left || '', { n: n })) + '</p>' : '') + '</div></div>' +
      '<div class="two lb-ownermenu"><button type="button" class="lb-btn big key" data-a="talk">' + esc(TU('aceTalk')) + '</button>' +
      (swap ? '<button type="button" class="lb-btn pri big key col" data-a="swap">' + esc(T2().swap || TU('aceSwap')) + (other ? '<span class="sub">' + esc(fill(T2().swapSub || '', { album: (card(other) || {}).album || '' })) + '</span>' : '') + '</button>' : '') +
      (sellOk && !swap && !wn ? '<button type="button" class="lb-btn big key" data-a="osell">' + esc(SHU('sellTab')) + '</button>' : '') + '</div>' +
      (sellOk && (swap || wn) ? sellRow(wn) : '');
    var s = floatSheet(html, 'owner ten');
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a=talk],[data-a=swap],[data-a=osell],[data-a=owash],[data-a=ostrip]'); if (!b) return;
      s.remove(); syncFloat();
      var k = b.getAttribute('data-a');
      if (k === 'ostrip') counterStrip(); else if (k === 'owash') counterWash();
      else if (k === 'osell') counterSell();
      else if (k === 'swap') apexSwapFlow(false);
      else ownerTalk9(live);
    });
  }
  // 換一張王牌：現有的王牌三選一（標題＝老闆那句「想換一張？」、預設選中現在這張）；選同一張＝不換。換了：包包裡送的那幾張跟著換（engine.switchAce）、
  //   新王牌與那組送的記成擁有（src gift，跟 createRun 一樣）、下一趟沿用（save.lastAce）
  //   解鎖制（店主 11-16）：只能挑已解鎖的派（engine.aceChoices）；鎖住的上鎖、點不了
  function aceSwapFlow() {
    var r = save.run;
    if (!r || UI.going || !E.canSwitchAce(r, C)) return;
    UI.going = true;
    var from = r.ace;
    acePickPanel(null, { defaultTier: from, open: choicesOf(r).tiers, noTut: true }, { prompt: TU('aceAsk') }).then(function (tier) {
      UI.going = false;
      if (save.run !== r || UI.screen !== 'night') return;
      var res = tier && tier !== from ? E.switchAce(r, C, tier, facTalFor(r, tier)) : null;
      if (res && !res.ok && (res.error === 'locked' || res.error === 'notOwned')) { UI.keepP = true; UI.quietNight = true; go('night'); stageSay('o', line('aceLockedSay'), 'owner', 2600); return; }
      if (res && res.ok) {
        save.lastAce = tier;
        shelfAdd(C.aces[tier]); giftsFor(tier).forEach(function (id) { shelfOwn(id, 'gift'); });
        var got = runGot(r);
        res.effects.forEach(function (f) { var k = f.loseCard ? got.indexOf(f.loseCard) : -1; if (k >= 0) got.splice(k, 1); if (f.gainCard) gotCard(r, f.gainCard); });
        persist();
      }
      UI.keepP = true; UI.quietNight = true; go('night');
      stageSay('o', line(res && res.ok ? 'aceDone' : 'aceSame'), 'owner', 2600);
      if (res && res.ok) toast(TU('aceSwapped', { album: (card(C.aces[tier]) || {}).album || '' }));
    });
  }

  // ======================================================================= 店裡的東西點了會怎樣（牆上唱片＝唱片資訊、箱子＝翻、試聽機＝放一張、老闆／店貓＝一句）
  function boothIds() {
    var r = save.run, out = [], add = function (id) { var c = cardVis(id) ? card(id) : null; if (c && c.previewUrl && out.indexOf(id) < 0) out.push(id); };   // 旗標關：試做的 42 張不列（CONTRACT 第 8 節）
    if (r) { add(aceIdOf(r)); r.bag.forEach(add); }
    Object.keys(save.shelf).reverse().forEach(add);
    return out.slice(0, 24);
  }
  // 試聽機放一張（沒開聲音先開）
  function boothPlay(c) {
    var f = FX(); if (!c || !f || !f.music) return;
    if (!soundOn()) { try { if (f.init) f.init(); if (f.setSound) f.setSound(true); else f.unlockFromGesture(true); } catch (err) { console.error(err); } save.settings.sound = true; persist(); }
    try { f.music.play(c, { fadeMs: 900 }); } catch (err) { console.error(err); }
    stg('play', true);
  }
  // 試聽機上面那塊（SPEC-B §4.6）：今日推薦＋集點卡；媒體沒到＝名字卡、▶ 停用，dip:media 重畫
  function dailyHTML(stampAt, hint) {
    var d = UI.daily, D7 = C.daily || {}, c = d.id && card(d.id), T = C.tunes || {};
    var h = '<div class="lb-daily">' + (hint ? '<p class="dl-hint">' + ds12(D7.hint) + '</p>' : '') + '<b class="dl-ttl">' + esc(D7.title) + '</b>';
    if (c) {
      var col = (T.colors || {})[c.tune];
      h += '<div class="dl-row">' + coverHTML(c, { badge: false }) + '<div class="dl-tx"><div class="ar">' + esc(c.artist) + '</div><div class="al">' + esc(c.album) + '</div>' +
        '<div class="dl-mt">' + starsHTML(c) + (col ? '<span class="dl-tn"><i style="--tn:' + esc(col) + '" aria-hidden="true"></i>' + esc((T.names || {})[c.tune] || '') + '</span>' : '') + '</div></div>' +
        '<div class="dl-act"><button type="button" class="dl-play" data-a="dplay" aria-label="播放試聽"' + (c.previewUrl ? '' : ' disabled') + '>▶</button>' +
        (d.took ? '<span class="dl-done">' + (gd12() ? esc(D7.tomorrow).replace(/^(.*?，)(.{4})(.+)$/, '<i class="ph12">$1</i><i class="ph12">$2</i><i class="ph12">$3</i>') : esc(D7.tomorrow)) + '</span>' : '<button type="button" class="lb-btn pri dl-take" data-a="dtake">' + esc(D7.take) + '</button>' + (FLU('nextBring') ? '<small class="dl-next">' + esc(FLU('nextBring')) + '</small>' : '')) + '</div></div>';
    } else h += '<p class="dl-none">' + esc(D7.none) + '</p>';
    var n = d.stamps, k = Math.min(7, n), cells = '';
    for (var i = 0; i < 7; i++) cells += '<span class="dl-st' + (i < k ? ' on' : '') + (i === stampAt ? ' new' : '') + '">' + (i ? '' : '<small>' + esc(D7.firstStamp) + '</small>') + '</span>';
    return h + '<div class="dl-card"><span class="dl-n">' + esc(fill(D7.stamps, { n: k })) + (n > 7 ? '<small>+' + (n - 7) + '</small>' : '') + '</span>' +
      '<span class="dl-cells" aria-hidden="true">' + cells + '</span>' + (n >= 7 ? '<button type="button" class="lb-btn gold dl-claim" data-a="dclaim">' + esc(D7.claim) + '</button>' : '') + '</div></div>';
  }
  function openBooth() {
    dailyTick();
    var ids = boothIds(), dl = dailyOn() && UI.daily && UI.daily.day === todayKey(), hint = dl && !seenQ('dailyHint');
    if (!ids.length && !dl) { stageSay('o', line('boothEmpty') || '唱片櫃還空著。', 'owner', 2400); return; }
    var html = '<div class="hd"><h3>試聽機</h3><span class="np"></span><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' + (dl ? dailyHTML(-1, hint) : '') +
      (ids.length ? '<p class="sub">' + esc(line('booth') || '挑一張你唱片櫃裡的，放來聽聽。') + '</p><div class="lb-pick booth">' + ids.map(function (id) { return tileHTML(card(id), { text: false, stars: false, pick: '放這張' }); }).join('') + '</div>' : '');
    var s = floatSheet(html, 'booth tall');
    if (hint) { save.seen.dailyHint = true; persist(); }
    watchPlaying(qs('.np', s));
    if (UI.screen === 'night' || UI.screen === 'title') { crowdCall('yield', 'listen'); stgP('walk', 'p', ['listen'], 110).then(function () { UI.lastSpot = 'listen'; }); }
    var redraw = function (at) { var x = qs('.lb-daily', s); if (x && UI.daily) x.outerHTML = dailyHTML(at, hint); };
    if (dl) { var onMedia = function () { if (s.isConnected) redraw(-1); }; D.addEventListener('dip:media', onMedia); UI.offs.push(function () { D.removeEventListener('dip:media', onMedia); }); }
    s.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-a=dplay],[data-a=dtake],[data-a=dclaim]');
      if (a) {
        var k = a.getAttribute('data-a');
        if (k === 'dplay') { boothPlay(card(UI.daily && UI.daily.id)); return; }
        if (k === 'dclaim') { sfx('tick'); openDailyClaim(); return; }
        if (dailyTake()) { sfx('slam'); redraw(Math.min(7, UI.daily.stamps) - 1); toast((C.daily || {}).taken); dailyChipSync(); } else redraw(-1);
        return;
      }
      var b = e.target.closest && e.target.closest('[data-pick]'); if (!b) return;
      var c = card(b.getAttribute('data-pick')); if (!c) return;
      qsa('.lb-ct', s).forEach(function (x) { x.classList.toggle('sel', x === b.closest('.lb-ct')); });
      boothPlay(c);
    });
  }
  // 換獎勵三選一（engine.dailyReward）；關掉不挑＝格子不扣
  function openDailyClaim() {
    var d = dailyOn() && loadDaily(), D7 = C.daily || {};
    if (!d || d.stamps < 7) return openBooth();
    var s = floatSheet('<div class="hd"><h3>' + esc(D7.claimTitle) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      '<div class="lb-trio dl-claim">' + dailyRewards(d).map(function (id) { return tileHTML(card(id), { pick: D7.take }); }).join('') + '</div>', 'dclaim');
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-pick]'); if (!b) return;
      var ok = dailyClaim(b.getAttribute('data-pick'));
      if (ok) { sfx('slam'); toast(D7.claimed, 'long'); dailyChipSync(); }
      openBooth();
    });
  }
  // 收音機轉頻率（v5 第六項第二期，店主 11-15）：兩位客人之間（canShop）、每輪一次；八格色點＋名字，抽不到的那格反灰；
  //   轉到就播那張的試聽（照 openBooth：沒開聲音先開）、放進這一輪的特價箱第一格（照原價，engine.bargainPriceIn）。交易走 doChoose({type:'radio', cell})
  function radioText(k, o) { var R = C.radio || {}; return fill(R[k] || '', o || {}); }
  function openRadio() {
    var r = save.run;
    if (!r || UI.screen !== 'night' || !E.canShop(r)) { toast(radioText('later')); return; }
    var T = C.tunes || {}, order = T.order || [];
    var s = floatSheet('<div class="hd"><h3>' + esc(radioText('title')) + '</h3><span class="np"></span><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div><div class="rd-body"></div>', 'radio');
    var body = qs('.rd-body', s);
    watchPlaying(qs('.np', s));
    var render = function (justGot) {
      var R = r.shop && r.shop.radio, used = !!R, rc = R ? card(R.id) : null;
      // 電台那張這一輪已經買走（不在特價箱）：不再叫人「去特價箱看看」、不寫「照原價」；在包包＝「已經收進包包了」，賣掉了＝「已經不在特價箱了」
      var stocked = !!(rc && ((r.shop && r.shop.bargain) || []).indexOf(R.id) >= 0), inBag = !!(rc && (r.bag || []).indexOf(R.id) >= 0);
      var cells = order.map(function (k) {
        var n = used ? 0 : (E.radioPool ? E.radioPool(r, C, k).length : 0), off = used ? (R.cell !== k) : !n, on = used && R.cell === k;
        return '<button type="button" class="rd-cell' + (on ? ' on' : '') + (off && !on ? ' off' : '') + '" data-cell="' + esc(k) + '"' + (used || !n ? ' disabled' : '') +
          ' aria-label="' + esc((T.names || {})[k] || k) + (off && !on && !used ? '：' + radioText('empty') : '') + '"><i style="--tn:' + esc((T.colors || {})[k] || '#ccc') + '" aria-hidden="true"></i><span>' + esc((T.names || {})[k] || k) + '</span></button>';
      }).join('');
      var got = rc ? '<div class="rd-got">' + tileHTML(rc, { text: false, stars: false, cls: 'rd-cv' }) +
          '<div class="rd-tx"><b>' + esc(justGot ? radioText('got', { album: rc.album }) : radioText('usedSub', { name: (T.names || {})[R.cell] || '', album: rc.album })) + '</b>' +
          '<span class="sub">' + esc(rc.artist) + '</span>' + (stocked ? '<button type="button" class="lb-btn pri" data-a="toBargain">' + esc(radioText('toBargain')) + '</button>' : '<span class="rd-gone">' + esc(radioText(inBag ? 'bagged' : 'gone')) + '</span>') + '</div></div>' : '';
      body.innerHTML = '<p class="sub">' + esc(used && !justGot ? radioText('used') : radioText('prompt')) + (rc && !stocked ? '' : '<small class="rd-price">' + esc(radioText('price')) + '</small>') + '</p>' +
        '<div class="lb-radio" role="group" aria-label="' + esc(T.label || '') + '">' + cells + '</div>' + got;
    };
    render(false);
    if (UI.screen === 'night') { crowdCall('yield', 'radio'); stgP('walk', 'p', ['radio'], 110).then(function () { UI.lastSpot = 'radio'; }); }
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-cell],[data-a=toBargain]'); if (!b || b.disabled) return;
      if (b.getAttribute('data-a') === 'toBargain') { s.remove(); syncFloat(); sfx('tick'); econCall('openBargain'); return; }
      var res = doChoose({ type: 'radio', cell: b.getAttribute('data-cell') });
      if (!res.ok) { toast(radioText(res.error === 'used' ? 'used' : res.error === 'empty' ? 'empty' : 'later')); render(false); return; }
      var c = card(r.shop.radio.id), f = FX();
      // 沒開聲音：先開（照 openBooth），轉台聲才聽得到
      if (c && f && f.music && !soundOn()) { try { if (f.init) f.init(); if (f.setSound) f.setSound(true); else f.unlockFromGesture(true); } catch (err) { console.error(err); } save.settings.sound = true; persist(); }
      sfx('tune');
      if (c && f && f.music) later(function () { try { f.music.play(c, { fadeMs: 900 }); } catch (err) { console.error(err); } stg('play', true); }, 420);   // 轉台聲先走完再放
      render(true);
    });
  }
  // 牆上手繪的封面（不在卡池裡）：卡池有同一張就開那張；沒有就開一張只有名字的唱片資訊（不給星）
  function paintedCard(id, label) {
    var m = /^(.*?)《(.*)》\s*$/.exec(String(label || '')), artist = m ? m[1].trim() : String(label || '').trim(), album = m ? m[2].trim() : '';
    var lo = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9\u3040-\u9fff]/g, ''); };
    if (album) for (var k in C.cards) { if (!cardVis(k)) continue; var c = C.cards[k]; if (lo(c.album) === lo(album) && (!artist || lo(c.artist).indexOf(lo(artist)) >= 0 || lo(artist).indexOf(lo(c.artist)) >= 0)) return c; }
    return { id: 'painted:' + id, artist: artist, album: album || artist, painted: true, c: 0, o: 0, h: 0 };
  }
  // 經濟介面（econ.js，B3）：沒載到就在主控台說一聲、什麼都不開（不丟例外）
  function econCall(m, arg) {
    var X = econ();
    if (!X || typeof X[m] !== 'function') { console.warn('[ui] DipLabEcon.' + m + ' 不在'); return Promise.resolve(); }
    var T = TUT(); if (T && T.dismissSoft) try { T.dismissSoft(); } catch (_) {}     // 抽屜開了：來客的老闆小提示收掉，不蓋抽屜的標題、錢、✕（RT-11）
    if ((m === 'openRelicShop' || m === 'openCounterSell') && save.run) counterSeen7(save.run);   // v7 c2：開過櫃檯＝這一輪的「櫃檯到貨」收掉
    UI.econBusy = true; UI.econNext = null; fitFloor(); // 來客接的木地板先收掉：抽屜的對焦照原本的舞台高（V5-play-4）
    var done = function () { UI.econBusy = false; };
    // 抽屜／櫃檯關掉才 resolve：重畫來客的錢與包包；你的人物留在箱子／櫃檯前（notes-B3 請求 4：不要走回 browse）
    return Promise.resolve().then(function () { return X[m](arg); }).then(function () { done(); var nx = UI.econNext; UI.econNext = null; if (UI.screen === 'night' && save.run) { UI.keepP = true; go('night'); if (nx) nx.say ? stageSay('o', nx.say, 'owner', sayMs(nx.say)) : nx.sell ? counterSell(nx.price, nx.back) : nx.bin ? econCall(nx.bin === 'sale' ? 'openBargain' : 'openBin', nx.bin === 'sale' ? undefined : nx.bin) : onStageAction(nx.action, nx.hot); } else floorSoon(); }, function (e) { done(); floorSoon(); console.error(e); });
  }
  function onStageAction(action, hot) {
    if (!action) return;
    if (UI.popTapAt && Date.now() - UI.popTapAt < 800) { UI.popTapAt = 0; if (!UI.popPass || !UI.popPass.test(action) || action === UI.popHot) return; }   // v12：這一下是在關小卡（popDown）；點箱子、櫃檯、老闆例外：收掉、順便開那一個
    if (action === 'duel' && UI.screen === 'night' && save.run && save.run.v9 && Date.now() - (UI.oSayOffAt || 0) < 450) return;   // v12：這一下是在點掉老闆那句，不要順便開打
    if ((UI.screen === 'duel' || UI.screen === 'reward') && ace10() && UI.stage && Date.now() - (UI.stage.waitTapAt || 0) < 450) return;   // v12：對決、領獎時這一下是在點掉台上那句話，不要順便點到後面的箱子（老闆又多一句「打完再翻。」，還要再點一次）
    var ci = CI(); if (ci && ci.isOpen()) return;
    if (UI.modal || UI.page || UI.going || brokeOn()) return;          // brokeOn：播壞了的小卡還開著，店裡先不能點（片況，2026-12-24）
    var scr = UI.screen, m;
    if ((action === 'now' || (hot && hot.id === 'now')) && scr === 'scene' && ace10() && qs('#panel > .lb-sheet.guess')) return;   // v12：正在猜「現在播的是哪張」：櫃檯上寫 NOW 的那張先不能點（點開不是洩漏答案，就是看到另一張）
    if ((m = /^wall-record:(.+)$/.exec(action))) { info(m[1], { from: 'stage' + (condK(save.run) && !(hot && hot.id === 'now') ? '-e' : '') }); return; }
    if (scr === 'night' && !evAway()) return;
    if (scr === 'night' && evHit(action)) return;                       // v16 店裡的「！」
    if ((m = /^wall-painted:(.+)$/.exec(action))) { info(paintedCard(m[1], hot && hot.label), { from: 'stage' }); return; }
    // 你家（聆聽室）：房間裡的熱點自己處理（走過去才開面板）；台北地圖的小房子＝回你家
    if (scr === 'home') { homeAction(action); return; }
    if (action === 'home' && scr === 'taipei') { goHome(UI.taipeiBack || 'title'); return; }
    if (action === 'now') { var f = FX(), c = f && f.music && f.music.current && f.music.current(); if (c) info(c, { from: 'stage' }); return; }
    if (action === 'plant') { plantTap(); return; }                    // v9 盆栽養成：點那一小盆＝澆水／看它（只有來客畫面有這個熱點）
    // 活店（SPEC-H §5.1）：點熟客、路人＝聊天（talk:<熟客 id>｜talk:passer；跟著人走的熱點只在來客、標題回訪、攤位點得到）
    if (action === 'talk:enc') { sparTap(); return; }                  // 切磋：點對戰台上的熟客＝邀請面板（§7.3-4）
    if ((m = /^talk:(?!owner$)([a-z0-9]+)$/.exec(action))) { talkWho(m[1], hot); return; }
    if (action === 'talk:owner' || action === 'owner') crowdCall('chatClose');   // 點老闆＝收掉客人的泡泡（同時只有一個人在講）
    // 今天的攤位（第 C 波 SPEC-C §4.3-6）：箱子、收音機、櫃檯、對戰台＝「先逛完今天的攤位。」；試聽機照開今日推薦、門口照看客人、老闆照聊
    if (scr === 'night' && save.run && E.nextStep(save.run) === 'stall' && /^(?:(?:crate|bin|x17):.+|radio|counter|duel)$/.test(action)) {
      if (W.DipLabStalls && W.DipLabStalls.busy && W.DipLabStalls.busy(action)) return;
      if (save.run.v9 && Date.now() - (UI.oSayOffAt || 0) < 450) return;   // v12 S-08：這一下是在點掉老闆那句（泡泡在按下去時收），不要再跳吐司蓋住他的下一句
      sfx('tick'); toast(stallBusyText()); return;
    }
    // 對戰台（第 A 波 1）：來客畫面＝走過去開打（跟「下一位」一樣）；其他畫面不理
    if (action === 'duel') { if (scr === 'night' && save.run && E.nextStep(save.run) === 'fight' && !sparTap()) nextGuest(); return; }   // 切磋邀請中＝開邀請面板，不叫 nextGuest（§7.3-4）
    // 櫃檯：來客、兩位客人之間＝配件櫃（B3 的經濟介面）；其他畫面照舊老闆一句
    //   「拿去櫃檯賣給老闆」的提示剛出過（還沒打開過賣給老闆）：點櫃檯直接開「賣給老闆」分頁
    if (action === 'counter' && scr === 'night' && save.run && E.canShop(save.run) && econ() && econ().openRelicShop) { sfx('tick'); econCall('openRelicShop', UI.sellNudge === save.run ? { tab: 'sell' } : undefined); return; }
    // 來客畫面點老闆：第 1 位開打前＝「聊聊／換一張王牌」（店主 11-13）
    //   活店（SPEC-H §5.4）：點老闆＝一律開小選單（聊聊／賣給老闆；第 1 位開打前多換一張王牌）；點櫃檯照舊（ownerTalk 不帶參數＝現行）
    if ((action === 'talk:owner' || action === 'owner' || action === 'counter') && scr === 'night' && save.run) { if (E.nextStep(save.run) === 'stall') { stageSay('o', E.isMarket && E.isMarket(save.run) ? WU('mkHint') : WU('stallHint'), 'owner', 2400); return; } ownerTalk(action !== 'counter'); return; }
    if (scr === 'duel' && document.documentElement.classList.contains('v9c') && qs('.dl .kost.on, .dl .callout.wait', app())) return;   // 結果停住、等你點的時候：點到老闆只算「往下」，他不搶話（原本「先看提示那句。」跟客人最後一句疊在一起；look-14）
    if (action === 'talk:owner' || action === 'counter' || action === 'owner') { stageSay('o', line('ownerHint', scr === 'scene' ? 'scene' : scr) || line('ownerHint', 'night'), 'owner', 2600); return; }
    if (action === 'x20:mirror') { if (scr === 'night' && canCharEdit()) { sfx('tick'); openCharEdit({ tab: 'mine', title: '穿衣鏡' }); } return; }   // v160 穿衣鏡、衣架
    if (action === 'cat') { var ct = line('cat'); if (ct) stageSay('o', ct, 'owner', 1600); return; }
    if ((m = /^shop:(.+)$/.exec(action))) { if (scr === 'taipei' && m[1] === 'dip') backFromTaipei(); return; }
    if (action === 'locked') { var lk = line('locked'); if (lk) toast(lk); return; }
    // 箱子（crate:<key>，§2.5.2）：序章／對決／領獎中＝老闆一句「打完再翻。」；來客與標題＝翻箱（特價區另一個面板）
    if ((m = /^(?:crate|bin):(.+)$/.exec(action))) {
      if (scr === 'reward' && W.DipLabSettle && W.DipLabSettle.state()) return;   // v15 小結算、傳說結算開著：都打贏了，不說「打完再翻。」（他那句泡泡還掛著，兩個人也不要同時講話）
      if (scr === 'duel' || scr === 'scene' || scr === 'reward') { stageSay('o', line('binBusy') || '打完再翻。', 'owner', 1600); return; }
      if (scr !== 'night' && scr !== 'title') return;
      var key = m[1], known = key === 'sale' || !!(C.bins && C.bins[key]);
      if (!known) { console.warn('[ui] 不認得的箱子', key); return; }
      sfx('tick');
      if (scr === 'night' && save.run && E.canBargainPick(save.run)) { bargainPickFlow((C.shopUi && C.shopUi.bargainPrompt) || '').then(function () { if (UI.screen === 'night') go('night'); }); return; }
      econCall(key === 'sale' ? 'openBargain' : 'openBin', key === 'sale' ? undefined : key);
      return;
    }
    if (scr === 'duel' || scr === 'scene' || scr === 'reward') return;      // 這些畫面只開唱片資訊與老闆那句
    if (action === 'listen' || action === 'booth') { sfx('tick'); openBooth(); return; }
    if (action === 'radio') { sfx('tick'); openRadio(); return; }
    if (/^poster/.test(action)) { sfx('tick'); openRules(); return; }
    if (action === 'door') {
      if (scr === 'title') { var cb = qs('[data-a=cont]', UI.panel) || qs('[data-a=push]', UI.panel); if (cb) cb.click(); return; }   // B-title-door-abandons-run：有存檔＝繼續試煉
      if (scr === 'night' && save.run) { sfx('tick'); guestSheet(save.run.idx); }
    }
  }

  // ======================================================================= end（這一趟結束：走到第幾位、最多連贏幾位、收了幾張；店主 11-12「走到第 23 位・最多連贏 12 位・收了 9 張」）
  // 一行：模板「收了 {n} 張」→ 左「收了」、右「9 張」；「走到第 {n} 位」→ 左「走到」、右「第 23 位」（「第」跟數字放一起）
  function sumRow(tpl, o, tag) {
    var k = String(tpl).split('{')[0].trim(), full = fill(tpl, o), k2 = k.replace(/第$/, '');
    return '<li><span class="k">' + esc(k2) + '</span><b>' + (tag ? '<span class="nr">' + esc(tag) + '</span>' : '') + esc(full.slice(full.indexOf(k2) + k2.length).trim()) + '</b></li>';
  }
  // 走到那一列：新紀錄（紅籤）或「差 N 位破紀錄」（金框小籤）
  function sumRowNear(tpl, o, tag, near) {
    var row = sumRow(tpl, o, tag);
    if (tag || !near) return row;
    return row.replace('<b>', '<b><span class="nr near" data-tut="to-break">' + esc(fill((C.summary || {}).toBreak, { n: near })) + '</span>');
  }
  // 第 D 波棒三（SPEC-D §5.4）：來客條「第 R 輪」旁的小標「第 3 階」（第 0 階沒有）
  function tierTagHTML(r) { return r && r.tier > 0 ? '<span class="tg tier" data-tier="' + (r.tier | 0) + '">' + esc(TU('tierTag', { k: r.tier | 0 })) + '</span>' : ''; }
  // 第 D 波棒三（SPEC-D §2.8-4、§5.4）：有試煉階級的那一趟，「走到第 n 位」那行前面加「第 3 階・」（同一行，不另起一行；結算頁 375×548 不捲）
  // 「再挑戰一趟」直接開下一趟（不經過標題的推門那列）：選了第 k 階就寫在鈕上「再挑戰一趟・第 2 階」（同一行，不加高）；要換階回標題選
  function againTier() { var k = trialPickNow(); return k > 0 ? '・' + TU('tierTag', { k: k }) : ''; }
  function tierRow0(row, k) {
    if (!(k > 0)) return row;
    return row.replace('<span class="k">', '<span class="k"><span class="tp" data-tier="' + (k | 0) + '">' + esc(CU('tierPre', { k: k | 0 })) + '</span>');
  }
  var NEAR_FAR = 5;                                   // 差幾位以內才寫「差 N 位破紀錄」
  function nearMiss(r, sum) {
    var far = r.farBefore | 0; if (far <= 0 || r.newRecord) return 0;
    var n = far + 1 - (sum.reached | 0);
    return n >= 1 && n <= NEAR_FAR ? n : 0;
  }
  // 輸掉那場：他剩的聲望夠少（≤3 或 ≤ 四分之一）才寫「他只剩 X 聲望」；有翻盤那一手就接「第 n 手被硬剋冷翻盤」（被剋）／「第 n 手被他翻盤」（比星輸）
  function closeLine(r) {
    var L = r && r.lastLoss, S = C.summary || {}; if (!L || !S.closeHp) return '';
    var la = r.stats && r.stats.lostAt; if (la && L.at && la.enemyId !== L.at) return '';
    var parts = [];
    if (L.eHp >= 1 && L.eHp <= Math.max(3, Math.ceil((L.eMax || 12) / 4))) parts.push(fill(S.closeHp, { n: L.eHp }));
    var f = L.flip, Z = E.ZH || {};
    if (f) parts.push(f.kind === 'countered' && Z[f.e] && Z[f.p] ? fill(S.flipBy, { k: f.k, e: Z[f.e], p: Z[f.p] }) : fill(S.flipAt, { k: f.k }));
    if (L.noAce && AT('miss')) return (parts.length ? parts.join('，') + '。' : '') + AT('miss');
    return parts.join('，');
  }
  // 結算那面牆只排一排（審查 #12）：4 張以內全放；多的放最近收的 3 張＋「+N」（點了開唱片櫃）
  function wallHTML(got) {
    var show = got.length <= 4 ? got : got.slice(-3).reverse();
    var more = got.length - show.length;
    return '<div class="lb-wall">' + show.map(function (id) { return coverHTML(card(id), {}); }).join('') +
      (more > 0 ? '<button type="button" class="lb-more" data-a="shelf" aria-label="' + esc(fill((C.summary || {}).more || '', { n: more })) + '"><b>+' + more + '</b></button>' : '') + '</div>';
  }
  SCREENS.end = function () {
    var r = save.run;
    if (!r || !r.over) return go('title');
    recordRun(r);
    var S = C.summary || {}, sum = E.runSummary(r), la = r.stats.lostAt;
    setTop(posLabel(r), { links: rcLinks(), help: true, pause: true });
    var panel = UI.panel; panel.classList.add('end');
    var on15 = v15r(r) && !!flowT('end') && !!EP();         // v15：這一頁換一個版面（endpage.js）；鏡頭等量好這一頁多高才動（面板給剛剛好，其他留給店裡）
    var cm = on15 ? null : cam('strip', 'end', 600);        // ART-07：結算用小鏡頭，三件事不用捲
    stg('interact', 'none');
    resetPoses(); hideActor('f'); hideActor('q1'); hideActor('q2');
    place('o', 'counter', 'owner');
    place('p', 'duelP', 'player'); stg('pose', 'p', 'sit');
    var lostEn = la && C.enemies[la.enemyId];
    var ace0 = aceIdOf(r);                               // 老闆送的王牌也算一張（跟上一個畫面底下那排的「背包 n 張」同一個算法）
    var got = (ace0 ? [ace0] : []).concat(runGot(r).filter(function (id) { return id !== ace0; })).filter(card);   // 這一趟收進包包的那幾張
    var keep = keepHTML(r);                              // 一趟留一張（有候選或已經帶走：取代那面牆；矮螢幕也不用捲）
    var cps = sum.checkpoints.slice().sort(function (x, y) { return x - y; });
    // 這一趟有進過包包／客人掉的，但「我的收藏」裡都有了：說一聲為什麼沒有「帶走一張」。不另起一行——跟中繼點併成同一行（審查 #6：375×548 被底下那排鈕切掉）
    var allOwned = !keep && !!((r.entered || []).length || (r.drops || []).length);
    var cpLine = [sum.from > 1 ? WU('cpFrom', { n: sum.from }) : '', cps.length ? fill(S.checkpoints, { list: cps.join('、') }) : '', allOwned ? SU('keepNone') : ''].filter(Boolean);   // 第 C 波：中繼點開局那趟「這一趟從第 N 位開始」
    // 差一點摘要（第 A 波 4）：走到那一列「差 N 位破紀錄」（1–5 位）；輸給誰那行後面「他只剩 X 聲望，第 n 手被○剋○翻盤」（真的資訊，不造假）
    var near = nearMiss(r, sum), cl = closeLine(r);
    // 第 D 波（SPEC-D §2.8-4）：樂歷那一行＝標題同一列右邊「樂歷 +612 ›」＋細進度條（不多佔一行：375×548 原本就壓到剛好）；點了開明細。升級、抽盤放主鈕之後的過場卡
    var cg = careerOk() ? gainOf(r) : null;
    var cxBtn = cg ? '<button type="button" class="lb-cxp key" data-a="cxp"><span class="t">' + esc(CU('endLine', { n: cg.total })) + '</span>' + careerBar(careerLv()) + '</button>' : '';
    if (on15 && !(UI.careerQ || []).length && Array.isArray(r.cxq)) UI.careerQ = r.cxq.filter(function (x) { return x && (x.lv || x.prof || x.tierOpen > 0); });   // 還沒看過升級那張面板就重新整理：接著等第一下
    if (on15) return endPage15(r, { sum: sum, lostEn: lostEn, cpLine: cpLine, cg: cg, cxBtn: cxBtn });
    if (flowT('end')) return endPage10(r, { sum: sum, lostEn: lostEn, got: got, ace0: ace0, keep: keep, near: near, cpLine: cpLine, cg: cg, cxBtn: cxBtn, cam: cm });   // v143 S-05：新牌桌的結算頁
    var h = '<div class="lb-scroll"><div class="lb-pad"><div class="lb-endhero"><div class="cx-hrow"><div class="lb-h1">' + esc(S.title || '') + '</div>' + cxBtn + '</div>' +
      (lostEn ? '<p class="sub">輸給「' + esc(lostEn.name) + '」' + (cl ? '：<span class="close" data-tut="close-loss">' + colorZh(cl) + '</span>' : '') + '</p>' : '') + '</div>' +
      '<ul class="lb-sum">' +
      tierRow0(sumRowNear(S.reached, { n: sum.reached }, r.newRecord ? S.newRecord : '', near), sum.tier) + sumRow(S.streak, { n: sum.bestStreak }) + sumRow(S.taken, { n: sum.taken + (ace0 ? 1 : 0) }) + '</ul>' +
      (cpLine.length ? '<p class="sub lb-cps' + (allOwned ? ' lb-keepnone' : '') + '">' + cpLine.map(function (t, i) { return '<span class="' + (allOwned && i === cpLine.length - 1 ? 'kn' : 'cp') + '">' + esc(t) + '</span>'; }).join('<span class="dot" aria-hidden="true">・</span>') + '</p>' : '') +
      (keep || (got.length ? wallHTML(got) : '<p class="sub">' + esc(S.none || '') + '</p>'));
    // 唱片櫃／出門看看：併進底下固定那一列（「再挑戰一趟」上面），矮螢幕也不用捲（審查 #12）
    h += '</div></div><div class="foot lb-endbtns"><div class="row"><button type="button" class="lb-btn key" data-a="shelf">唱片櫃</button><button type="button" class="lb-btn key" data-a="taipei">' + esc(line('taipeiLink') || '出門看看（台北地圖・預告）') + '</button></div>' +
      '<button type="button" class="lb-btn pri big wide key" data-a="again">' + esc((S.again || '') + againTier()) + '</button></div>';
    var box = el('div', 'lb-screen end', h); panel.appendChild(box);
    sfx('lose');
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || UI.going) return;
      var act = b.getAttribute('data-a');
      if (act === 'again') {
        UI.going = true;
        var f = FX(); if (f && save.settings.sound && !f.soundOn()) try { f.unlockFromGesture(true); } catch (_) {}
        // 第 D 波（SPEC-D §2.8-4）：升級、抽到的盤、開了下一階 → 先一張一張過場卡；「去點天賦」＝開樂歷頁、留在結算（再按一次再挑戰）
        careerCards(UI.careerQ).then(function (v) {
          if (UI.screen !== 'end') { UI.going = false; return; }
          if (v === 'talent') { UI.going = false; openTalent(); return; }
          stg('dim', 1); stg('pose', 'p', null);
          startAgain();
        });
      } else if (act === 'cxp') { sfx('tick'); careerGainSheet(r); }
      else if (act === 'shelf') openPage('shelf');
      else if (act === 'taipei') go('taipei', { back: 'end' });
      else if (act === 'keep') { sfx('tick'); keepSheet(r); }
    });
    if (UI.auto && UI.auto.until === 'end') UI.auto = null;
  };
  // ======================================================================= v143 S-05 新牌桌的結算頁（?v9=0 照上面原本那一份，一個字不變）
  //   由上到下：為什麼輸（最後一手；有更好的選擇就說一個）→ 三個數字 → 今晚的唱片（放最多次、最得意的一手、最後一張，旁邊小封面）→ 帶走一張 → 鈕。375×548 也不捲。
  //   第一次進來：一行一行跳出來（啵一聲比一聲高）、數字用跑的、樂歷條慢慢長；升級、抽到的盤、開了下一階在樂歷跑完那一刻就在這頁跳出來（原本要按「再挑戰一趟」才看得到）。
  //   輸的聲音只在盤面打完那一下響，這裡不再響第二次。點一下空白處＝全部直接到底。從別頁回來、減少動態＝不演、直接是最後的樣子
  function ED(k, o) { var e = flowT('end'); return e && typeof e[k] === 'string' ? fill(e[k], o) : ''; }
  // 專輯名放進句子裡：頭尾本來就有的刪節點（《...Keyboard Fantasies...》）拿掉，不然看起來像被切掉（S-18）。只拿連著兩點以上的：《DAMN.》《Born in the U.S.A.》《.hack//SIGN》那一點是名字
  function albTx(c) { var t = String((c && c.album) || ''), x = t.replace(/^\s*(?:\.{2,}|[…⋯])+\s*|\s*(?:\.{2,}|[…⋯])+\s*$/g, ''); return x || t; }
  function albName(c) { return c ? (c.artist ? c.artist : '') + '《' + albTx(c) + '》' : ''; }
  // 為什麼輸：第一行（最後一手誰出什麼、扣多少、你那時剩多少）、第二行（有更好的選擇）、第三行（輸給誰、他只剩多少、第幾手被翻盤、王牌沒播）
  function endWhyHTML(r, lostEn, brief) {               // brief（v15）：只要前兩行；第一行沒有（不是打輸的）才寫輸給誰
    var L = r.lastLoss, la = r.stats && r.stats.lostAt, Z = E.ZH || {}, h = '';
    if (L && la && L.at && la.enemyId !== L.at) L = null;
    var w = L && L.last;
    if (w) {
      var k = w.k === 'countered' ? (w.ace ? 'loseAce' : 'lose') : w.k === 'mirrorLose' ? (w.gap ? 'gap' : 'same') : 'other';
      var lf = w.hp > 0 ? ED('left', { hp: w.hp }) : '。';                                  // 「你只剩 2。」整塊換行，不要拆成「你只／剩 2。」
      h += '<b class="w1">' + colorZh(ED(k, { a: Z[w.a] || '', s: w.s, p: w.p, n: w.n })) + esc(lf.charAt(0)) + (lf.length > 1 ? '<span class="nw">' + esc(lf.slice(1)) + '</span>' : '') + '</b>';
      var b = w.better, bc = b && card(b.id);
      if (bc) h += '<span class="w2" data-tut="better">' + colorZh(ED((b.k === 3 ? 'better' : b.k === 2 ? 'star' : 'tie') + (b.it ? 'It' : ''), { album: '\u0001', a: Z[b.a] || '' })).replace(/\u0001》(.*)$/, function (m, t) { return esc(albTx(bc)) + '》<span class="nw">' + t + '</span>'; }) + '</span>';
    }
    if (lostEn && !(brief && h)) {
      var close = L && L.eHp >= 1 && L.eHp <= Math.max(3, Math.ceil((L.eMax || 12) / 4));
      var t = [close ? ED('byHp', { name: lostEn.name, n: L.eHp }) : ED('by', { name: lostEn.name })];
      var fl = L && L.flip && !(w && w.k === 'countered' && L.flip.k === ((r.lastFight || {}).log || []).length) ? '，' + ED('flip', { k: L.flip.k }) : '';   // 翻盤就是最後那一手＝第一行已經講了
      h += '<span class="w3">' + esc(t[0]) + (fl ? '<span class="xt">' + esc(fl) + '</span>' : '') + '。' + (L && L.noAce && AT('miss') ? '<span class="xt">' + esc(AT('miss')) + '</span>' : '') + '</span>';
    }
    return h ? '<p class="ed-why ed-in">' + h + '</p>' : '';
  }
  // 輸了的選單（再打一次／先回店裡／到這裡就好）上面那行：最後一手怎麼輸的、台上有沒有更好的（v143 試玩：原本只問要不要再打，沒說為什麼輸）。跟結算頁第一、二句同一套字
  function whyLost(r) {
    var w = flowT('end') && r && r.lastLoss && r.lastLoss.last, Z = E.ZH || {}; if (!w) return '';
    var k = w.k === 'countered' ? (w.ace ? 'loseAce' : 'lose') : w.k === 'mirrorLose' ? (w.gap ? 'gap' : 'same') : 'other', b = w.better, bc = b && card(b.id);
    return ED(k, { a: Z[w.a] || '', s: w.s, p: w.p, n: w.n }) + (w.hp > 0 ? ED('left', { hp: w.hp }) : '。') +
      (bc ? ED((b.k === 3 ? 'better' : b.k === 2 ? 'star' : 'tie') + (b.it ? 'It' : ''), { album: albTx(bc), a: Z[b.a] || '' }) : '');
  }
  // 三個數字：一格一個（小標、大字）；數字包在 .rn 裡（用跑的）。新紀錄、差幾位破紀錄、第幾階跟小標同一行
  function statsHTML(r, D0) {
    var S = C.summary || {}, sum = D0.sum;
    var cell = function (cls, lab, tpl, n, tag) {
      var m = String(tpl).split('{n}');                    // 「走到第 {n} 位」→ 小標另外寫，這裡只留「第 n 位」
      return '<li class="' + cls + '"><span class="k">' + esc(lab) + (tag || '') + '</span><b>' + esc(m[0].replace(lab, '').trim()) + '<i class="rn" data-n="' + (n | 0) + '">' + (n | 0) + '</i>' + esc((m[1] || '').trim()) + '</b></li>';
    };
    var tag = r.newRecord ? '<span class="nr">' + esc(S.newRecord || '') + '</span>' : D0.near ? '<span class="nr near" data-tut="to-break">' + esc(fill(S.toBreak, { n: D0.near })) + '</span>' : '';
    var tier = sum.tier > 0 ? '<span class="tp" data-tier="' + (sum.tier | 0) + '">' + esc(TU('tierTag', { k: sum.tier | 0 })) + '</span>' : '';
    return '<ul class="lb-sum f3 ed-in">' + cell('s0', ED('reached'), S.reached, sum.reached, tier + tag) + cell('s1', ED('streak'), S.streak, sum.bestStreak) + cell('s2', ED('taken'), S.taken, sum.taken + (D0.ace0 ? 1 : 0)) + '</ul>';
  }
  // 今晚的唱片（M17）：照這一趟真的打過的算，沒有的那一行就不寫。點封面＝唱片資訊
  //   放最多次＝這一趟出過最多次的那張（run.stats.v8.plays，王牌不算；同樣多＝最後一場出過的先）；最得意的一手＝run.proud；最後一張＝輸的那一手你出的那張
  function tonightHTML(r) {
    var rows = [], P = (r.stats && r.stats.v8 && r.stats.v8.plays) || {}, F = r.lastFight, log = (F && F.log) || [], best = null;
    Object.keys(P).forEach(function (id) {
      if (!card(id)) return; var n = P[id] | 0, k = 0; log.forEach(function (L, i) { if (L && L.pId === id) k = i + 1; });
      if (n > 1 && (!best || n > best.n || (n === best.n && k > best.k))) best = { id: id, n: n, k: k };
    });
    var row = function (cls, covers, lab, tx, n) { return '<li class="' + cls + ' ed-in"><span class="cvs">' + covers + '</span><span class="tx"><small>' + esc(lab) + (n ? '<i>' + esc(n) + '</i>' : '') + '</small><b>' + esc(tx) + '</b></span></li>'; };
    var cv = function (id) { return coverHTML(card(id), { badge: false }); };
    var worn = best && wrOn(r) && wearOf(r, best.id).n > 0;
    // 片況（2026-12-24）：放了幾次是藏起來的數字（播壞的那張等於直接講出來）→ 有片況的一趟改寫它現在怎樣：還在背包＝「VG 有雜音」；播壞了、沒拿回來＝「陪你打到第 8 位」；賣掉的＝不寫
    var bc = best && cdOn(r), bq = bc ? CD().of(best.id, r) : null, bl = bc && !bq ? r.cond.lost.filter(function (x) { return x.id === best.id; })[0] : null, bt = bq ? CD().ui('open', { g: bq.g, zh: CD().zh(bq.g) }) : bl ? CD().ui('brokePos', { pos: bl.pos }) : '';
    if (best) rows.push(row('t-most', cv(best.id), ED('most'), albName(card(best.id)), bc ? bt : ED(worn ? 'mostW' : 'mostN', { n: best.n })));
    var pr = r.proud;
    if (pr && card(pr.p) && card(pr.e)) rows.push(row('t-best', cv(pr.p) + cv(pr.e), ED('best'), ED('bestT', { p: albTx(card(pr.p)), e: albTx(card(pr.e)) }), ED(pr.w === 'read' ? 'bestRead' : pr.w === 'up' ? 'bestUp' : 'bestN', { n: pr.n, p: pr.ps, e: pr.es })));
    var lw = r.lastLoss && r.lastLoss.last, lid = (lw && lw.id) || (log.length && log[log.length - 1] ? log[log.length - 1].pId : null);
    if (lid && card(lid)) rows.push(row('t-last', cv(lid), ED('last'), albName(card(lid))));
    return rows.length ? '<div class="ed-tn ed-in"><div class="ed-h">' + esc(ED('tonight')) + '</div><ul>' + rows.join('') + '</ul></div>' : '';
  }
  function endPage10(r, D0) {
    var S = C.summary || {}, panel = UI.panel, tag = runTag(r), first = UI.endSeen !== tag && !UI.auto;
    UI.endSeen = tag;
    var tn = tonightHTML(r);
    var h = '<div class="lb-scroll"><div class="lb-pad"><div class="lb-endhero"><div class="cx-hrow"><div class="lb-h1">' + esc(S.title || '') + '</div>' + D0.cxBtn + '</div>' + endWhyHTML(r, D0.lostEn) + '</div>' +
      statsHTML(r, D0) +
      (D0.cpLine.length ? '<p class="sub lb-cps">' + D0.cpLine.map(function (t) { return '<span class="cp">' + esc(t) + '</span>'; }).join('<span class="dot" aria-hidden="true">・</span>') + '</p>' : '') +
      tn + (D0.keep || (tn ? '' : D0.got.length ? wallHTML(D0.got) : '<p class="sub">' + esc(S.none || '') + '</p>')) + '</div></div>';
    h += '<div class="foot lb-endbtns"><div class="row"><button type="button" class="lb-btn key" data-a="shelf">唱片櫃</button><button type="button" class="lb-btn key" data-a="taipei">' + '<span><span class="tpl">' + esc(line('taipeiLink') || '出門看看（台北地圖・預告）').replace('（', '</span><span class="tpl">（') + '</span></span>' + '</button></div>' +
      '<button type="button" class="lb-btn pri big wide key" data-a="again">' + esc((S.again || '') + againTier()) + '</button></div>';
    var box = el('div', 'lb-screen end ten', h); panel.appendChild(box);
    var ft = qs('.lb-endbtns', box); if (first) { guardClicks(ft); talkGuard(ft); }   // 老闆那句「……就到這裡吧。」點掉就跳出來：同一個節奏的下一下不會按到「出門看看」（v143 試玩）；點上面照舊＝數字直接到位
    var refit = function () { if (box.isConnected) endFit(box); };
    refit(); W.addEventListener('resize', refit); UI.offs.push(function () { W.removeEventListener('resize', refit); });
    if (D0.cam && D0.cam.then) D0.cam.then(refit);          // 鏡頭停下來（0.6 秒）面板才是最後的高度：再量一次；一行一行跳出來也等那之後
    (UI.careerQ || []).forEach(function (x) { var u = x && x.id && coverSrc(card(x.id)); if (u) { var im = new Image(); im.src = u; } });   // 升級送的那張：數字在跑的時候先抓封面，卡片跳出來就看得到（原本先閃一塊寫著專輯名的白方塊）
    var show = endShow(r, box, D0, first && !rm());
    fastTip(box, show);
    var warned = false;
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]');
      if (!b) { if (!(e.target.closest && e.target.closest('[data-info]'))) show.finish(); return; }
      if (UI.going) return;
      var act = b.getAttribute('data-a');
      if (act === 'again') {
        show.finish(true);
        // 還有唱片可以帶、還沒挑：那顆鈕先變成一句話，再按一次才真的不帶（TP04；跟標題頁「再按一次就放棄這一趟」同一種做法）
        if (!warned && !r.kept && keepIds(r).length && FLU('keepWarn') && !UI.auto) {
          warned = now(); b.textContent = FLU('keepWarn'); b.classList.add('ask'); box.classList.add('warned'); sfx('tick');
          var kb = qs('.lb-keep', box); if (kb) kb.classList.add('nudge');
          return;
        }
        if (warned && e.isTrusted && now() - Math.max(warned, box._cx || 0) < SPOT_GAP) { warned = now(); return; }   // 連點兩下（或按住 Enter）＝那句話還沒看到，不算（v143 試玩）
        UI.going = true;
        var f = FX(); if (f && save.settings.sound && !f.soundOn()) try { f.unlockFromGesture(true); } catch (_) {}
        careerCards(UI.careerQ).then(function (v) {
          if (UI.screen !== 'end') { UI.going = false; return; }
          if (v === 'talent') { UI.going = false; openTalent(); return; }
          stg('dim', 1); stg('pose', 'p', null);
          startAgain();
        });
      } else if (act === 'cxp') { show.finish(); sfx('tick'); careerGainSheet(r); }
      else if (act === 'shelf') openPage('shelf');
      else if (act === 'taipei') go('taipei', { back: 'end' });
      else if (act === 'keep') { show.finish(true); sfx('tick'); keepSheet(r); }
    });
    if (UI.auto && UI.auto.until === 'end') UI.auto = null;
  }
  // 五種尺寸都不捲：放不下就一級一級縮（f1 小封面、間距收緊 → f2 拿掉「今晚的唱片」小標 → f3 不寫「最後一張」〔第一行已經講了那一手〕→ f4 不寫翻盤與王牌那半句）
  function endFit(box) {
    var sc = qs('.lb-scroll', box); if (!sc) return;
    box.classList.remove('f1', 'f2', 'f3', 'f4');
    for (var i = 1; i <= 4 && sc.scrollHeight > sc.clientHeight + 1; i++) box.classList.add('f' + i);
  }
  // 結算頁的演出：回 { finish(quiet) }＝直接到底（quiet：玩家去做別的事了，升級那幾張等他回來按「再挑戰一趟」再出）
  //   o15（v15）：{ t0 第一塊什麼時候出, gap(n) 下一塊隔多久, snd(n) 這一塊出什麼聲音（不給＝啵） }
  //   升級那張面板：v15 的那一頁（o15）不在這裡開，等玩家點第一下（endPage15 的 first1）
  function endShow(r, box, D0, play, o15) {
    var K = 1 / speed(), ts = [], raf = 0, over = false, run1 = null, k = 0;
    var g = D0.cg, L = save.career && save.career.lastGain, live = !!(g && L && L.at === runTag(r) && g.total > 0), btn = qs('.lb-cxp', box);
    var at = function (fn, ms) { ts.push(setTimeout(function () { if (!over && box.isConnected) fn(); }, ms * K)); };
    var cards = function () { if (!o15 && UI.careerQ && UI.careerQ.length && UI.screen === 'end' && box.isConnected && !UI.auto && !UI.going && !UI.modal && !qs('#panel > .lb-sheet') && !UI.backing) careerCards(UI.careerQ).then(function (v) { box._cx = now(); if (v === 'talent' && UI.screen === 'end') openTalent(); }); };
    var last = function () {                                // 最後的樣子
      qsa('.rn', box).forEach(function (n) { n.textContent = n.getAttribute('data-n'); });
      qsa('.ed-in', box).forEach(function (n) { n.classList.remove('pre'); });
      if (btn) btn.classList.remove('wait0');
      if (run1) run1(1);
    };
    var api = { done: function () { return over; }, finish: function (quiet) { if (over) return; over = true; ts.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); last(); if (!quiet) setTimeout(cards, 260 * K); } };
    UI.offs.push(function () { over = true; ts.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); });
    if (!play) { over = true; if (live) setTimeout(cards, 500 * K); return api; }
    // 樂歷：從這一趟之前跑到現在；跨過一級＝條滿、金色閃一下、叮一聲
    if (live && btn) {
      var xp1 = +save.career.xp || 0, xp0 = Math.max(0, xp1 - g.total), bar = qs('.cx-bar i', btn), t = qs('.t', btn), lv = E.careerLevel(C, xp0).level;
      run1 = function (p) {
        var x = E.careerLevel(C, xp0 + (xp1 - xp0) * p);
        if (bar) bar.style.width = (x.need > 0 ? Math.max(0, Math.min(100, x.into * 100 / x.need)) : 100) + '%';
        if (t) t.textContent = CU('endLine', { n: Math.round(g.total * p) });
        if (x.level > lv) { lv = x.level; btn.classList.remove('up'); void btn.offsetWidth; btn.classList.add('up'); sfx('ding'); }
      };
      run1(0); btn.classList.add('wait0');   // 還沒輪到它跑：先不寫「樂歷 +0」（看起來像這一趟沒拿到；v143 試玩）
    }
    var rows = qsa('.ed-in', box), nums = qsa('.rn', box);
    rows.forEach(function (n) { n.classList.add('pre'); });
    nums.forEach(function (n) { n.textContent = '0'; });
    var pop = function (n) { n.classList.remove('pre'); n.classList.add('pop'); var s15 = o15 && o15.snd(n); if (s15) { if (s15 !== '-') sfx(s15); } else sfx('pop', { k: Math.min(6, k++) }); };
    var tw = function (ms, fn, done) { var t0 = now(), step = function () { if (over || !box.isConnected) return; var p = Math.min(1, (now() - t0) / (ms * K)); fn(p); if (p < 1) raf = requestAnimationFrame(step); else if (done) done(); }; raf = requestAnimationFrame(step); };
    var T = o15 ? o15.t0 : 640;
    rows.forEach(function (n) {
      at(function () {
        pop(n);
        if (n.classList.contains('lb-sum')) { var c0 = -1; tw(420, function (p) { var i = Math.floor(p * 4); if (i > c0 && p < 1) { c0 = i; sfx('tick'); } nums.forEach(function (x) { x.textContent = Math.round((+x.getAttribute('data-n')) * p); }); }); }
      }, T);
      T += o15 ? o15.gap(n) : n.classList.contains('ed-why') ? 520 : n.classList.contains('lb-sum') ? 520 : n.classList.contains('ed-tn') ? 140 : 200;
    });
    at(function () {
      if (!run1) { over = true; last(); cards(); return; }
      btn.classList.remove('wait0');
      var c1 = -1; tw(Math.min(1300, 700 + g.total), function (p) { var q = 1 - Math.pow(1 - p, 2), i = Math.floor(p * 5); if (i > c1 && p < 1) { c1 = i; sfx('coin', { k: i }); } run1(q); }, function () { over = true; last(); setTimeout(cards, 420 * K); });
    }, T + 120);
    return api;
  }
  // ======================================================================= v15 一趟結束那一頁（SPEC §5；字、版面、量高度在 endpage.js；run.v15 的一趟才走這裡）
  //   帶一張回去：先挑好最強的那張，按任何一顆離開的鈕（再挑戰一趟、唱片櫃、出門看看）就真的收進唱片櫃（endKeep）；「換一張」開原本那頁自己挑（挑了當下就收）。
  //   一趟一次由引擎把關（keepOne：run.kept）：重新整理、從唱片櫃或地圖回來都不會收第二次；沒按鈕就走的（⏸ 回標題、關掉網頁），下一次推門時補收（abandonRun）
  //   先從背包裡挑（他掉的、當場沒收的也可以帶，可是先幫他挑好的那張不能是他沒收過的）；背包裡一張都沒有才看全部
  function keepBest(r) {
    var ids = r && !r.kept ? keepIds(r) : [], mine = ids.filter(function (id) { return (r.bag || []).indexOf(id) >= 0; });
    return ids.length ? (mine.length ? mine : ids).slice().sort(keepCmp)[0] : null;
  }
  function keepTake(r, id) {
    var res = E.keepOne(r, C, id, save.shelf);
    if (!res.ok) { console.warn('keepOne', res.error, id); return false; }
    shelfOwn(id, 'run');
    if (save.runs.length) { var last = save.runs[save.runs.length - 1]; if (last && last.seedKey === r.seedKey && last.runNo === r.runNo) last.kept = id; }
    persist();
    return true;
  }
  function endKeep(r) {
    if (!r || !r.over || r.kept || !v15r(r) || !flowT('end') || !EP()) return false;
    var id = keepBest(r); return !!id && keepTake(r, id);
  }
  function endPage15(r, D0) {
    var S = C.summary || {}, panel = UI.panel, tag = runTag(r), first = UI.endSeen !== tag && !UI.auto, P = EP(), out = line('taipeiLink') || '出門看看';
    UI.endSeen = tag;
    var box = el('div', 'lb-screen end e15', P.html(r, { sum: D0.sum, why: endWhyHTML(r, D0.lostEn, true).replace(/扣 (?=\d)/g, '扣\u00a0'), cxBtn: D0.cxBtn, cpLine: D0.cpLine, tier: D0.sum.tier > 0 ? TU('tierTag', { k: D0.sum.tier | 0 }) : '', him: D0.lostEn, himSpr: enemySpr(D0.lostEn),
      shelf: '唱片櫃', out: out.split('（')[0], again: (S.again || '') + againTier() }));
    panel.appendChild(box);
    var guard = function () { [qs('.lb-endbtns', box), qs('.lb-keep', box)].forEach(function (n) { if (n) { guardClicks(n); talkGuard(n); } }); };
    if (first) guard();                                        // 老闆那句點掉就跳出來：同一個節奏的下一下不會按到底下的鈕；點空白照舊＝全部直接到底
    // 面板給這一頁剛剛好的高度，其他都留給店裡（東西少的那一種＝店景變大，不要空一大塊）；放不下才照順序收
    var seat = function (ms) {
      if (!box.isConnected) return null;
      if (!UI.stage || typeof UI.stage.camCssH !== 'function') { P.fit(box, panel.clientHeight); return null; }
      var all = app().clientHeight - 32, low = 0; try { low = UI.stage.camCssH('strip', { growPanel: 9999, screen: 'end' }) || 0; } catch (e) { console.error(e); }
      var open = qs('#panel > .lb-sheet'), h = P.fit(box, all - low);     // 開著「換一張」那頁＝面板照最高的（底下這一頁收掉時再量一次）
      return cam('strip', 'end', ms, null, open ? all - low : h).then(function () { if (box.isConnected && !qs('#panel > .lb-sheet')) { box.classList.toggle('roomy', panel.clientHeight > P.tall(box) + 6); var sc = qs('.lb-scroll', box); if (sc && sc.scrollHeight > sc.clientHeight + 1) box.classList.remove('roomy'); } });      // 放大以後片名多折一行就放不下＝不放大
    };
    UI.end15 = { box: box, seat: seat }; UI.offs.push(function () { UI.end15 = null; });
    var re = function () { seat(0); }; W.addEventListener('resize', re); UI.offs.push(function () { W.removeEventListener('resize', re); });
    seat(600);
    (UI.careerQ || []).forEach(function (x) { var u = x && x.id && coverSrc(card(x.id)); if (u) { var im = new Image(); im.src = u; } });
    var show = endShow(r, box, D0, first && !rm(), { t0: 460,
      gap: function (n) { var c = n.classList; return c.contains('c') ? 75 : c.contains('hd') ? 60 : c.contains('ed-why') ? 240 : c.contains('fc') ? 60 : 160; },
      snd: function (n) { var c = n.classList; return c.contains('rec') ? 'ding' : c.contains('hd') || c.contains('fc') ? '-' : c.contains('e-proud') ? 'readHit' : null; } });   // 輸的那一格不另外出聲（v143：到了結算不再播輸的聲音）
    // 樂歷升級那張面板：不自己滑上來蓋住這一頁，等玩家點第一下——點哪裡都算（店裡、空白、封面、底下任何一顆），那一下只叫出面板，不離開、也還沒帶走哪一張；看完收掉再點才照平常。
    //   還在演的時候點空白＝先全部到底（這一頁還沒看完就蓋上去等於沒改），按鈕＝直接叫出面板。沒有升級＝回 false，一切照舊。b＝點到的是鈕
    var fin = 0;
    var first1 = UI.end15.first = function (b) {
      if (!(UI.careerQ || []).length || UI.screen !== 'end' || !box.isConnected || UI.auto || UI.going || UI.modal || UI.backing || qs('#panel > .lb-sheet')) return false;
      if (!b && !show.done()) { show.finish(true); fin = now(); return true; }
      if (!b && now() - fin < 500) return true;               // 剛剛那一下的連點
      show.finish(true); sfx('tick');
      careerCards(UI.careerQ).then(function (v) { if (v === 'talent' && UI.screen === 'end') openTalent(); else guard(); });      // 面板的「繼續」正好疊在「再挑戰一趟」上：連點的第二下不要直接開新的一趟
      return true;
    };
    UI.end15.tap = function () { if (first1()) return true; if (show.done()) return false; show.finish(); return true; };   // 還在演的時候點店裡＝跟點空白一樣，全部直接到底
    fastTip(box, show);
    box.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null; if (!t || t.closest('.arming')) return;      // 剛換到這一頁的那一下照舊擋
      if (first1(t.closest('[data-a]'))) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]');
      if (!b) { if (!(e.target.closest && e.target.closest('[data-info]'))) show.finish(); return; }
      if (UI.going) return;
      var act = b.getAttribute('data-a');
      if (act === 'cxp') { show.finish(); sfx('tick'); careerGainSheet(r); return; }
      if (act === 'keep') { show.finish(true); sfx('tick'); keepSheet(r); return; }
      if (act !== 'again' && act !== 'shelf' && act !== 'taipei') return;
      show.finish(true);
      var took = endKeep(r); if (took) { sfx('pocket'); rerenderKeep(r); }
      if (act === 'shelf') return openPage('shelf');
      if (act === 'taipei') return go('taipei', { back: 'end' });
      UI.going = true;
      var f = FX(); if (f && save.settings.sound && !f.soundOn()) try { f.unlockFromGesture(true); } catch (_) {}
      var on = function () {
        if (UI.screen !== 'end') { UI.going = false; return; }
        careerCards(UI.careerQ).then(function (v) {
          if (UI.screen !== 'end') { UI.going = false; return; }
          if (v === 'talent') { UI.going = false; openTalent(); return; }
          stg('dim', 1); stg('pose', 'p', null);
          startAgain();
        });
      };
      if (took && !rm() && !UI.auto && !FAST) later(on, 420); else on();   // 看得到「收進唱片櫃了」那一下再走
    });
    if (UI.auto && UI.auto.until === 'end') UI.auto = null;
  }
  // 「動畫加速」（S-17）：一輩子講一次——第一趟結束，結算演完、升級那幾張收掉、沒有開著面板才出，一顆等你點的吐司（save.seen.fastTip）
  function fastTip(box, show) {
    if (!FLU('fastTip') || seenQ('fastTip') || save.settings.fastAnim || UI.auto || (save.runs || []).length > 1) return;
    var iv = setInterval(function () {
      if (!box.isConnected || UI.screen !== 'end') { clearInterval(iv); return; }
      if (!show.done() || UI.going || UI.modal || UI.page || UI.backing || (UI.careerQ || []).length || qs('#panel > .lb-sheet') || qs('.lb-toast', app()) || oSayBusy()) return;
      clearInterval(iv); save.seen.fastTip = true; persist(); toast(FLU('fastTip'), 'say');
    }, 700);
    UI.offs.push(function () { clearInterval(iv); });
  }
  // 「去點天賦」：直接開到天賦那一頁（S-17；原本停在上次看的分頁＝常常是「階梯與熟練度」）
  function openTalent() { if (UI.careerTab !== 'tree') UI.careerTab = 'talent'; openPage('career'); }
  // ---- 一趟留一張（店主 11-13 §0；§1 裁定 6）：候選＝這一趟進過包包的（獎勵、買的、特價箱的；送的、種子不算）＋客人掉落（獎勵候選，沒拿的也算）；
  //   已經擁有的、頂點卡不列（engine.keepCandidates）。可以不拿。拿了＝擁有、src 'run'（店內取得：金框），一趟只能一次（engine.keepOne：run.kept）
  function keepIds(r) { return E.keepCandidates(r, C, save.shelf); }
  function keepCmp(a, b) { var A = card(a), B = card(b); return E.peak(B) - E.peak(A) || E.power(B) - E.power(A) || (a < b ? -1 : a > b ? 1 : 0); }   // 好的排前面（「換一張」那頁的順序）
  function keepHTML(r) {
    if (v15r(r) && flowT('end') && EP()) return EP().keepHTML(r);
    var kc = r.kept && card(r.kept);
    if (kc) return '<div class="lb-keep done">' + coverHTML(kc, { store: true }) + '<span class="tx"><b>' + esc(SU('keepTitle')) + '</b><small>' + (FLU('keepDone') ? '<b class="kd">' + esc('《' + albTx(kc) + '》') + '</b>' + esc(FLU('keepDone')) : esc(SU('keepDone', { album: kc.album }))) + '</small></span></div>';
    var ids = keepIds(r);
    if (!ids.length) return '';
    var mini = ids.slice(-3).reverse().map(function (id) { return coverHTML(card(id), { info: false, badge: false }); }).join('');
    return '<button type="button" class="lb-keep key" data-a="keep"><span class="tx"><b>' + esc(SU('keepTitle')) + ' ▸</b><small>' + esc(FLU('keepSub') || SU('keepCount', { n: ids.length })) + '</small></span>' +
      '<span class="mini" aria-hidden="true">' + mini + '</span></button>';
  }
  function keepSheet(r) {
    var ids = keepIds(r);
    if (!ids.length || r.kept) return;
    var ten = !!FLU('keepStar');                              // v143 S-06（新牌桌）：好的排前面、多一行說星數為什麼跟手上那張不一樣、挑了演一段再收進唱片櫃
    if (ten) ids = ids.slice().sort(keepCmp);
    var e15 = v15r(r) && UI.end15, best = e15 ? keepBest(r) : null;  // v15：先挑好的那張框起來、放第一格（不用捲就看得到）；不換＝還是帶那張回去
    if (best) ids = [best].concat(ids.filter(function (id) { return id !== best; }));
    var html = '<div class="hd"><h3>' + esc(SU('keepTitle')) + '</h3></div>' +
      '<p class="note">' + esc(ten ? FLU('keepSub') : SU('keepSub')) + (ten ? '<br>' + esc(FLU('keepStar')) + (((r.stats || {}).bought || []).length ? '<span class="nw">' + esc(FLU('keepBuy')) + '</span>' : '') : '') + '</p>' +
      '<div class="lb-rgrid lb-keeps">' + ids.map(function (id) {
        var drop = (r.entered || []).indexOf(id) < 0;
        return tileHTML(card(id), { sel: id === best, pick: SU('keepPick'), extra: '<span class="src' + (drop ? ' drop' : '') + '">' + esc(SU(drop ? 'fromDrop' : 'fromBag')) + '</span>' });
      }).join('') + '</div>' +
      '<div class="foot"><button type="button" class="lb-btn wide" data-a="close">' + esc(best ? fill(((C.v15 || {}).ui || {}).keepIt, { album: albTx(card(best)) }) : SU('keepLater')) + '</button></div>';
    var s = sheet(html, 'keep' + (ten ? ' ten' : '') + (e15 ? ' k15' : ''));
    if (e15) e15.seat(260);                                   // 這一頁要捲一整面唱片：面板先開到最高，收掉再回來
    var done = false;
    s.addEventListener('click', function (e) {
      if (done) return;
      var pk = e.target.closest && e.target.closest('[data-pick]');
      if (pk) {
        var id = pk.getAttribute('data-pick'); if (!keepTake(r, id)) return;
        done = true; sfx('select');
        if (ten) { closeSheet(s); keepShow(r, id); return; }
        closeSheet(s);
        toast(SU('keepDone', { album: card(id).album }), 'gold');
        rerenderKeep(r);
        return;
      }
      if (e.target.closest && e.target.closest('[data-a=close]')) { done = true; closeSheet(s); if (e15) e15.seat(260); }
    });
  }
  // v143 S-06 帶走那張的演出（領獎那套：金光、名字、等級，放那張的試聽）：挑的當下就存好了；按「收進唱片櫃」＝那張飛進下面「唱片櫃」那顆、結算那塊金框換成它
  function keepShow(r, id) {
    var c = card(id), rk = E.rarity(c), rm0 = rm();
    var s = sheet('<div class="ks"><div class="ks-cv' + (rm0 ? '' : ' go') + '">' + coverHTML(c, { store: true, badge: false }) + '</div>' +
      '<div class="ks-tx"><span class="ks-rk ' + esc(rk) + '">' + esc((C.rarityZh || {})[rk] || '') + '</span><b class="al">' + esc('《' + albTx(c) + '》') + '</b><span class="ar">' + esc(c.artist + (c.year ? '・' + c.year : '')) + '</span>' + starsHTML(c, { cls: 'big' }) + '</div></div>' +
      '<div class="foot"><button type="button" class="lb-btn pri big wide col key" data-a="ok"><span class="lb">' + esc(FLU('keepOk')) + '</span><span class="sub">' + esc(FLU('nextBring')) + '</span></button></div>', 'keepshow');   // 舞台照結算那條橫的、不換鏡頭（換了收掉面板時結算頁會變矮）
    sfx('win');
    var f = FX(); if (f && f.music && soundOn() && c.previewUrl) try { f.music.play(c, { fadeMs: 900 }); } catch (_) {}
    var done = false;
    s.addEventListener('click', function (e) {
      if (done || !(e.target.closest && e.target.closest('[data-a=ok]'))) return;
      done = true;
      var from = coverRects(s, '.ks-cv .lb-cv')[0] || null, to = qs('.lb-screen.end [data-a=shelf]', UI.panel);
      closeSheet(s); if (UI.end15) UI.end15.seat(260);
      var fin = function () {
        sfx('pocket'); rerenderKeep(r);
        var b = qs('.lb-screen.end [data-a=shelf]', UI.panel); if (b) { b.classList.remove('got'); void b.offsetWidth; b.classList.add('got'); }
      };
      if (from && to && !rm()) flyCover(c, from, to, 0).done.then(fin); else fin();
    });
  }
  // 帶走之後：結算那一塊換成金框的那張（不重畫整個結算，不重放聲音）
  function rerenderKeep(r) {
    var old = qs('.lb-screen.end .lb-keep', UI.panel); if (!old) return;
    var box = el('div', '', keepHTML(r)), nw = box.firstChild;
    if (nw) old.parentNode.replaceChild(nw, old);
    if (UI.end15) { if (nw && !rm()) nw.classList.add('pop'); UI.end15.seat(0); return; }   // v15
    var tn = qs('.lb-screen.end.ten', UI.panel); if (tn) { if (nw && !rm()) nw.classList.add('pop'); endFit(tn); }
    var ag = qs('.lb-screen.end.ten [data-a=again].ask', UI.panel);   // v143：挑好了＝「還沒挑一張帶走…」那句收掉，鈕變回「再挑戰一趟」
    if (ag) { ag.classList.remove('ask'); ag.textContent = ((C.summary || {}).again || '') + againTier(); }
  }

  // ======================================================================= 台北地圖預告（同一個渲染器換一份 JSON）
  SCREENS.taipei = function (p) {
    UI.taipeiBack = p.back || 'title';
    // 你家（v5 第六項第三期）：地圖上的小房子；點不準、讀屏的人用頂欄這顆（做同一件事）
    setTop('台北踢館地圖<small>預告・示意</small>', { links: [[line('homeBtn') || '你家', function () { if (!UI.backing) goHome(UI.taipeiBack || 'title'); }, 'home'], [line('backToShop') || '回店裡', backFromTaipei, 'back']] });
    var panel = UI.panel; panel.classList.add('taipei');
    panel.innerHTML = '<div class="lb-pad"><p class="lb-tp"><b>dip vinyl（本店）</b>：' + esc(line('taipeiHere') || '你在這。') + '</p>' +
      (line('taipeiNote') ? '<p class="sub">' + esc(line('taipeiNote')) + '</p>' : '') + '</div>';
    UI.going = true;
    stgP('load', 'taipei', { camera: 'full', screen: 'taipei' }).then(function () {
      if (UI.screen !== 'taipei') return;
      UI.going = false;
      stg('interact', 'taipei'); place('p', 'here', 'player');
    });
  };
  function backFromTaipei() {
    if (UI.backing) return;
    UI.backing = true; UI.going = true;
    var back = UI.taipeiBack || 'title';
    stgP('load', 'dip', { camera: 'full', screen: back === 'end' ? 'end' : 'title' }).then(function () {
      UI.backing = false;
      place('o', 'counter', 'owner');
      if (back === 'end' && save.run && save.run.over) go('end'); else go('title');
    });
  }

  // ======================================================================= 你家（聆聽室，v5 第六項第三期第一步；map-room.md §6、§7、§9）
  // 台北地圖的小房子 → 斜俯視的房間（shops/home.json，kind:room）：唱片架（唱片櫃裡擁有的，分頁面板每頁 12 張）、唱盤（點唱片試聽、放完接下一張收藏）、
  //   小控制台（推近成全螢幕一層，載主站 ../dip-tune.js 的頻率光譜星圖：收藏亮、其他暗；選到你的＝放上唱盤，不是你的＝加進想要清單 save.want，先只記）、門（回本店）。
  //   點家具＝先走過去再開面板（照翻箱）；頂欄下面三顆 DOM 鈕做同一件事（給點不準、讀屏的人）。不碰規則、經濟。
  var HOME_PAGE = 12;                                   // 唱片架分頁：每頁 12 張（六欄兩排）
  var TUNE_V = 77;                                      // ../dip-tune.js 的 ?v＝主站 index.html 那個號（主站改 dip-tune 時這裡跟著加）
  var TUNE_WAIT = 15000;                                // 等 dip-tune.js 最多 15 秒（慢的手機網路 65 KB 壓縮後約 2 秒）：等不到就吐司、收回
  // 擁有的唱片，照唱片櫃頁的排法：店內取得 → 藏家王牌 → 老闆送的（同一類最近收的在前）
  function homeOwnedIds() {
    var ORD = { run: 0, boss: 1, start: 1, daily: 2, lexp: 2, gift: 3 };
    return Object.keys(save.shelf).filter(card).reverse().filter(isOwned).sort(function (a, b) { return (ORD[save.shelf[a].src] | 0) - (ORD[save.shelf[b].src] | 0); });
  }
  function homePlayable() { return homeOwnedIds().filter(function (id) { return !!(card(id) || {}).previewUrl; }); }
  function homeLayout() {
    var SG = W.DipLabStage;
    var p = SG && SG.loadLayout ? SG.loadLayout('home') : Promise.reject(new Error('DipLabStage 不在'));
    return p.then(function (L) {
      var own = homeOwnedIds();
      (L.props || []).forEach(function (o) { if (o.type === 'ledge' && o.fill === 'owned') { var n = (o.n || 7) * Math.max(1, o.rows || 1); o.cards = own.slice(0, n); while (o.cards.length < n) o.cards.push(null); } });
      return L;
    });
  }
  function soundUp() {
    var f = FX(); if (!f || soundOn()) return;
    try { if (f.init) f.init(); if (f.setSound) f.setSound(true); else f.unlockFromGesture(true); } catch (err) { console.error(err); }
    save.settings.sound = true; persist();
  }
  // 唱盤上那張：正在出聲的那張（放完接下一張也跟著換）；沒在出聲＝你最後放上去的那張（還在抓試聽：照轉；抓不到或停了：抬著針），
  //   都沒有才看「唱盤上那張」（靜音時 music 只換那張）。不能直接看 music.current()：剛按「放唱盤」時它還是上一首（抓檔中）
  //   「你最後放上去的那張」只記你擁有的（裁定：不是你的只進想要清單，不上唱盤）；控制台開著時不動（店景凍住、面板蓋著，星圖試聽的那張不是你放上唱盤的）
  function deckRec(id, state) { var c = card(id); return c ? { rec: { card: id, attr: E.topAttr(c), kind: c.tier ? 'ace' : null }, state: state } : null; }
  function homeSyncDeck() {
    if (UI.screen !== 'home' || !UI.stage || UI.going || UI.tune) return;
    var f = FX(), c = f && f.music && f.music.current && f.music.current(), on = !!(c && card(c.id) && f.music.playing()), d = null;
    var pend = !!(UI.homeDeckId && card(UI.homeDeckId) && UI.homeDeckAt && now() - UI.homeDeckAt < 4000 && !(on && c.id === UI.homeDeckId));   // 剛放上去、還在抓試聽：先顯示它（上一首還在響也一樣）
    if (pend) d = deckRec(UI.homeDeckId, 'spin');
    else if (on) { if (isOwned(c.id)) UI.homeDeckId = c.id; d = deckRec(c.id, 'spin'); }
    else if (UI.homeDeckId && isOwned(UI.homeDeckId)) d = deckRec(UI.homeDeckId, 'armMid');
    else if (c && isOwned(c.id)) d = deckRec(c.id, 'armMid');
    stg('deck', d);
    // 面板上「唱盤上」那一行（小封面＋專輯＋藝人；點封面＝唱片資訊）；唱盤空著：有能放的才寫「點唱盤挑一張」，沒有就不出這一行（點了只會吐司「沒東西放」）
    var np = qs('.lb-homenp', UI.panel), id = d && d.rec.card, idle = !d && homePlayable().length > 0, key = (id || '') + '|' + (d ? d.state : idle ? 'idle' : '');
    if (np && np._k !== key) {
      np._k = key;
      var cc = id && card(id);
      np.innerHTML = cc ? coverHTML(cc, { size: 40, badge: false }) + '<div class="tx"><span class="k">' + esc(line('homeNow')) + (d.state === 'spin' ? '<span class="rec" aria-hidden="true"></span>' : '') + '</span><b>' + esc(cc.album) + '</b><span class="ar">' + esc(cc.artist) + '</span></div>'
        : idle ? '<p class="sub">' + esc(hush('notes') ? line('homeIdle').split('。')[0] + '。' : line('homeIdle')) + '</p>' : '';
    }
  }
  function homePut(id, o) {
    o = o || {};
    var c = card(id), f = FX(); if (!c) return;
    soundUp();
    UI.homeDeckId = id; UI.homeDeckAt = now();
    stg('deck', deckRec(id, 'spin'));
    if (f && f.music) { try { f.music.play(c, { fadeMs: 900 }); } catch (err) { console.error(err); } }
    if (!o.quiet) toast(fill(line('homeOnDeck'), { album: c.album }));
  }
  function goHome(back) {
    if (UI.going || UI.backing) return;
    sfx('tick');
    go('home', { back: back || 'title' });
  }
  SCREENS.home = function (p) {
    UI.homeBack = p.back || UI.homeBack || 'title';
    UI.homeTok = (UI.homeTok | 0) + 1;
    setTop(esc(line('homeTitle') || '你家') + '<small>' + esc(line('homeSub') || '聆聽室') + '</small>',
      { links: [['台北', function () { go('taipei', { back: UI.homeBack }); }, 'taipei'], [line('backToShop') || '回店裡', backFromHome, 'back']] });
    var panel = UI.panel; panel.classList.add('home');
    var own = homeOwnedIds();
    panel.innerHTML = '<div class="lb-pad">' + (own.length && hush('notes') ? '' : '<p class="lb-tp">' + esc(own.length ? line('homeNote') : line('homeEmpty')) + '</p>') +
      '<div class="lb-homebtns" role="group" aria-label="' + esc(line('homeSub') || '聆聽室') + '">' +
      [['shelf', line('homeShelf')], ['deck', line('homeDeck')], ['console', line('homeConsole')]].map(function (b) { return '<button type="button" class="lb-btn key" data-a="' + b[0] + '">' + esc(b[1]) + '</button>'; }).join('') +
      '</div><div class="lb-homenp" aria-live="polite"></div>' +
      (own.length ? '<p class="sub">' + esc(SU('shelfOwn', { n: own.length })) + (save.want.length ? '・' + esc(fill(line('homeWantN'), { n: save.want.length })) : '') + '</p>' : '') + '</div>';
    qs('.lb-pad', panel).addEventListener('click', function (e) {   // 掛在這個畫面自己的元素上（#panel 每個畫面共用，掛在它上面會一次一次疊）
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || UI.screen !== 'home') return;
      var a = b.getAttribute('data-a');
      homeAction(a === 'shelf' ? 'shelf:own' : a === 'deck' ? 'deck:play' : a === 'console' ? 'tune' : '');
    });
    UI.going = true;
    var tok = UI.homeTok, f = FX();
    homeLayout().then(function (L) { return stgP('load', L, { camera: 'full', screen: 'home' }); }).then(function () {
      if (UI.screen !== 'home' || UI.homeTok !== tok) return;
      UI.going = false;
      stg('interact', 'home');
      place('p', 'door', 'player');
      homeSyncDeck();
      stgP('walk', 'p', ['in'], 120);
    });
    if (f && f.music && f.music.onChange) { UI.offs.push(f.music.onChange(homeSyncDeck)); if (f.onSound) UI.offs.push(f.onSound(homeSyncDeck)); }
    var iv = setInterval(homeSyncDeck, 1500); UI.offs.push(function () { clearInterval(iv); });
  };
  // 房間的熱點與 DOM 鈕：先走到家具前（照翻箱「走過去才開」），走到了、這中間沒有又點別的，才開面板
  function homeAction(action) {
    if (UI.screen !== 'home' || UI.going || UI.tune || UI.modal || UI.page) return;
    var to = { 'shelf:own': 'atShelf', 'deck:play': 'atDeck', tune: 'atConsole', 'shop:dip': 'door' }[action];
    if (!to) return;
    sfx('tick');
    qsa('.lb-sheet.float', app()).forEach(function (s) { s.remove(); }); syncFloat();
    var tok = UI.homeTok = (UI.homeTok | 0) + 1;
    // 第一次開控制台要下載四樣（dip-tune 0.2 MB、three 0.6 MB、座標 0.6 MB、面板圖 0.7 MB）：一點控制台就先抓程式（走過去的路上）；不在進房間時就抓：只來聽唱片的人不用多下載
    if (action === 'tune') tunePrefetch();
    stgP('walk', 'p', [to], 130).then(function () {
      if (UI.screen !== 'home' || UI.homeTok !== tok || UI.tune) return;
      if (action === 'shelf:own') openHomeShelf(0);
      else if (action === 'deck:play') openHomeDeck();
      else if (action === 'tune') openTuneConsole();
      else if (action === 'shop:dip') backFromHome();
    });
  }
  function backFromHome() {
    if (UI.backing) return;
    if (UI.tune) closeTuneConsole(true);
    UI.backing = true; UI.going = true;
    var back = UI.homeBack || 'title';
    stg('door', 'swing', { quiet: true });
    stgP('load', 'dip', { camera: 'full', screen: back === 'end' ? 'end' : 'title' }).then(function () {
      UI.backing = false;
      place('o', 'counter', 'owner');
      if (back === 'end' && save.run && save.run.over) go('end'); else go('title');
    });
  }
  // 唱片架（分頁）：六欄兩排一頁 12 張；點封面＝唱片資訊，「放唱盤」＝放上唱盤試聽
  function openHomeShelf(pg) {
    var own = homeOwnedIds(), pages = Math.max(1, Math.ceil(own.length / HOME_PAGE));
    pg = Math.max(0, Math.min(pages - 1, pg | 0));
    var ids = own.slice(pg * HOME_PAGE, (pg + 1) * HOME_PAGE), f = FX(), cur = f && f.music && f.music.current && f.music.current();
    var html = '<div class="hd"><h3>' + esc(line('homeShelf')) + '</h3><span class="sub">' + esc(SU('shelfOwn', { n: own.length })) + '</span><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      (own.length ? (hush('notes') ? '' : '<p class="sub">' + esc(line('homeShelfSub')) + '</p>') +
        '<div class="lb-pick hshelf">' + ids.map(function (id) { var c = card(id); return tileHTML(c, { text: false, stars: false, store: isStore(id), pick: line('homePut') || '放唱盤', disabled: !c.previewUrl, sel: !!(cur && cur.id === id) }); }).join('') + '</div>' +
        (pages > 1 ? '<div class="lb-pager"><button type="button" class="lb-btn" data-pg="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + ' aria-label="上一頁">‹</button><span class="pn" aria-live="polite">' + (pg + 1) + '／' + pages + '</span>' +
          '<button type="button" class="lb-btn" data-pg="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + ' aria-label="下一頁">›</button></div>' : '') +
        (save.want.length ? '<p class="sub sm">' + esc(fill(line('homeWantN'), { n: save.want.length })) + '</p>' : '')
        : '<p class="sub">' + esc(line('homeEmpty')) + '</p>');
    var s = floatSheet(html, 'hshelf tall');
    s.setAttribute('data-page', String(pg));
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-pg],[data-pick]'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-pg')) { sfx('tick'); openHomeShelf(+b.getAttribute('data-pg')); return; }
      var id = b.getAttribute('data-pick');
      qsa('.lb-ct', s).forEach(function (x) { x.classList.toggle('sel', x === b.closest('.lb-ct')); });
      homePut(id);
    });
  }
  // 唱盤（照試聽機 openBooth）：擁有、有試聽的；選了就放上唱盤（店景的唱盤 NOW 小窗換那張、轉起來）
  function openHomeDeck() {
    var ids = homePlayable();
    if (!ids.length) { toast(line('homeDeckEmpty')); return; }
    var f = FX(), cur = f && f.music && f.music.current && f.music.current();
    var html = '<div class="hd"><h3>' + esc(line('homeDeck')) + '</h3><span class="np"></span><button type="button" class="lb-btn hdb" data-a="stop">' + esc(line('homeStop') || '停') + '</button><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div>' +
      (hush('notes') ? '' : '<p class="sub">' + esc(line('homeDeckSub')) + '</p>') + '<div class="lb-pick booth">' + ids.map(function (id) { return tileHTML(card(id), { text: false, stars: false, pick: '放這張', sel: !!(cur && cur.id === id) }); }).join('') + '</div>';
    var s = floatSheet(html, 'booth hdeck tall');
    watchPlaying(qs('.np', s));
    s.addEventListener('click', function (e) {
      var st = e.target.closest && e.target.closest('[data-a=stop]');
      if (st) { var f2 = FX(); UI.homeDeckId = null; UI.homeDeckAt = 0; if (f2 && f2.music) f2.music.stop({ fadeMs: 600 }); stg('deck', null); qsa('.lb-ct', s).forEach(function (x) { x.classList.remove('sel'); }); return; }
      var b = e.target.closest && e.target.closest('[data-pick]'); if (!b) return;
      qsa('.lb-ct', s).forEach(function (x) { x.classList.toggle('sel', x === b.closest('.lb-ct')); });
      homePut(b.getAttribute('data-pick'), { quiet: true });
    });
  }

  // ---- 小控制台：推近成頻率光譜的星圖（主站 ../dip-tune.js，同一份；不搬進 game-lab、不複製）
  // ms：等多久就當失敗（請求卡住不回時不要永遠等；逾時後那支程式若晚到，下次 tuneLib 直接用）
  function loadScript(src, ms) {
    return new Promise(function (res, rej) {
      var sc = D.createElement('script'), tm = ms ? setTimeout(function () { rej(new Error('載入逾時 ' + src)); }, ms) : 0;
      sc.src = src; sc.async = true;
      sc.onload = function () { clearTimeout(tm); res(); };
      sc.onerror = function () { clearTimeout(tm); sc.remove(); rej(new Error('載入失敗 ' + src)); };
      D.head.appendChild(sc);
    });
  }
  function threeReady() {
    if (W.THREE && W.THREE.OrbitControls) return Promise.resolve();
    if (!UI.threeP) UI.threeP = (W.THREE ? Promise.resolve() : loadScript('../vendor/three-r128.min.js')).then(function () { if (!W.THREE.OrbitControls) return loadScript('../vendor/three-r128-OrbitControls.js'); })
      .catch(function (e) { UI.threeP = null; console.warn('[home]', e); });
    return UI.threeP;
  }
  function tuneLib() {
    if (W.DipTune) return Promise.resolve(W.DipTune);
    if (!UI.tuneLibP) UI.tuneLibP = loadScript('../dip-tune.js?v=' + TUNE_V, TUNE_WAIT).then(function () { if (!W.DipTune) throw new Error('DipTune 沒載到'); return W.DipTune; }, function (e) { UI.tuneLibP = null; throw e; });
    return UI.tuneLibP;
  }
  // 點了控制台、人還在走過去：先抓 dip-tune.js 與 three（座標檔與面板圖等 DipTune.start() 建星圖時才抓，跟 three 一起等）
  function tunePrefetch() {
    try { threeReady(); tuneLib().catch(function () {}); } catch (_) {}
  }
  function catalogId(c) { return ((c.artist || '') + '|' + (c.album || '')).toLowerCase().replace(/\//g, '-').trim(); }   // ＝主站 cardIdOf
  // 星圖那張 → 遊戲的卡（id 就是 catalogId）
  function tuneCardOf(o) { return o ? (card(o._gid) || card(catalogId(o))) : null; }
  function coverAbs(c) { var u = coverSrc(c); if (!u) return ''; try { return new URL(u, location.href).href; } catch (_) { return u; } }
  // 播放器轉接（dip-tune 的 cfg.player）：playAlbum → fx.js music.play；不掛主站 DipPlayer（遊戲規則：絕不 DipPlayer.mount，fx.js 也不借它的 AudioContext）
  //   onStateChange 回報 {status:'loading'|'playing'|'stopped'|'error', artist, album}：一首自然放完（music.onEnded）＝stopped，收藏電台靠它換下一張
  function tunePlayer() {
    var subs = [], st = null, tok = 0, f = FX();
    var emit = function (x) { st = x; subs.slice().forEach(function (cb) { try { cb(x); } catch (e) { console.error(e); } }); };
    if (f && f.music && f.music.onEnded) f.music.onEnded(function (c) { if (UI.tune && st && st.status === 'playing' && c && st.id === c.id) emit({ status: 'stopped', code: '', artist: st.artist, album: st.album, id: c.id }); });
    return {
      playAlbum: function (o) {
        if (!UI.tune) return Promise.resolve(false);   // 控制台已經收掉（例如建星圖途中按 ↩）：星圖晚到的試聽不准出聲、不開聲音、不上唱盤
        var c = tuneCardOf(o), my = ++tok, fx = FX();
        if (!c || !c.previewUrl || !fx || !fx.music) { emit({ status: 'error', code: 'NO-PREVIEW', artist: o && o.artist, album: o && o.album }); return Promise.resolve(false); }
        if (!soundOn()) { soundUp(); }
        emit({ status: 'loading', artist: c.artist, album: c.album, id: c.id });
        return Promise.resolve(fx.music.play(c, { fadeMs: 600, exclusive: true })).then(function (ok) {
          if (my === tok) emit(ok ? { status: 'playing', artist: c.artist, album: c.album, id: c.id } : { status: 'error', code: '', artist: c.artist, album: c.album, id: c.id });
          return ok;
        });
      },
      stop: function () { tok++; var fx = FX(); if (fx && fx.music) fx.music.stop({ fadeMs: 400 }); if (st && st.status !== 'stopped') emit({ status: 'stopped', code: '', artist: st.artist, album: st.album, id: st.id }); },
      audioContext: function () { var fx = FX(); return fx && fx.audioContext ? fx.audioContext() : null; },
      onStateChange: function (cb) { subs.push(cb); if (st) { try { cb(st); } catch (_) {} } return function () { subs = subs.filter(function (x) { return x !== cb; }); }; },
      debugState: function () { return { code: (st && st.code) || '' }; }
    };
  }
  function tuneConfigure(DT) {
    if (UI.tuneCfg) return;
    UI.tuneCfg = true;
    // 封面／試聽讀活的卡（媒體晚到也補上；SPEC-B B7）；dip-tune 會寫回 coverUrl → setter 存 _cv／_pv
    var pool = { cards: poolIds().map(function (id) { var c = C.cards[id];
      var o = { artist: c.artist, album: c.album, classic: c.c, obscurity: c.o, accessibility: c.h, tier: c.tier || undefined, year: c.year || 0, genres: (c.genres || []).slice(), _gid: id, _cv: '', _pv: '' };
      Object.defineProperty(o, 'coverUrl', { enumerable: true, configurable: true, get: function () { return this._cv || coverAbs(card(this._gid)); }, set: function (v) { this._cv = v || ''; } });
      Object.defineProperty(o, 'previewUrl', { enumerable: true, configurable: true, get: function () { return this._pv || (card(this._gid) || {}).previewUrl || ''; }, set: function (v) { this._pv = v || ''; } });
      return o; }), apex: {} };
    DT.configure({
      host: function () { return UI.tuneHost; },
      threeReady: threeReady,
      loadCardPool: function () { return Promise.resolve(pool); },
      cardIdOf: function (a, b) { return catalogId({ artist: a, album: b }); },
      player: tunePlayer(),
      resolveCover: function (c) { return Promise.resolve(coverAbs(card(c && c._gid)) || (c && c.coverUrl) || ''); },
      listCover: function (c) { return Promise.resolve(coverAbs(card(c && c._gid)) || (c && c.coverUrl) || ''); },
      audioPref: function () { return save.settings.sound !== false; },
      setAudioPref: function (on) { var f = FX(); if (on) soundUp(); else if (f && f.setSound) { try { f.setSound(false); } catch (_) {} save.settings.sound = false; persist(); } },
      onFirstGesture: function (on) { if (on) soundUp(); },
      onGesture: function (on) { if (on) soundUp(); },
      onBack: function () { closeTuneConsole(); },
      onResult: function (r) { tuneResult(r); }
    });
  }
  // 收藏亮、其他暗：唱片櫃擁有的推進星圖（setMine；鍵＝主站 cardIdOf）。0 張＝不開（整片星空照常亮，挑到的都加進想要清單）
  function tuneMine(DT) {
    if (typeof DT.setMine !== 'function') return;
    var own = homeOwnedIds();
    try {
      if (own.length) DT.setMine(new Map(own.map(function (id) { return [id, 1]; })), { on: true });
      else { DT.setMine(null); DT.setMine(new Map()); }
    } catch (e) { console.error(e); }
  }
  function tuneResult(r) {
    var c = tuneCardOf(r && r.card);
    if (!c) return;
    UI.tuneLast = c.id;
    if (isOwned(c.id)) {   // 是你的：收掉星圖、回房間，放上唱盤（星圖上正在試聽的就是這張＝不重播，接著放）
      closeTuneConsole().then(function () { homePut(c.id); });
      return;
    }
    var had = save.want.indexOf(c.id) >= 0;
    if (!had) { save.want.push(c.id); if (save.want.length > 200) save.want.shift(); if (save.run) save.run.want = save.want.slice(-200); persist(); }
    toast(fill(line(had ? 'homeWantAgain' : 'homeWant'), { album: c.album }), 'keep');
    // 留在星圖上：當成「從結果頁回到星圖」（同一張不重播）
    var DT = W.DipTune; if (DT && UI.tune) setTimeout(function () { if (UI.tune) tuneStart(DT); }, 60);
  }
  // DipTune.start()：第一次會建星圖（抓座標檔、等 three，慢的網路要好幾秒）。建的途中收掉又重開：等那一次跑完再 start（不然同一組 DOM 建兩次＝兩條星圖迴圈、輪子與搜尋的監聽兩份）；
  //   跑完時控制台已經收掉：再 stop 一次（建完它會挑最近那張、0.7 秒後試聽；收掉那時 stop 過了，但那時還沒挑）
  function tuneStart(DT) {
    var p = UI.tuneStartP = Promise.resolve(UI.tuneStartP).then(function () {
      if (!UI.tune) return;
      var r = DT.start();
      tuneBackBtn(UI.tuneHost, true);   // build() 一開頭就把面板畫好了（還在等資料）：返回鍵先改名、給焦點
      return r;
    }).catch(function (e) { console.error(e); }).then(function () {
      if (!UI.tune) try { DT.stop(); } catch (e) { console.error(e); }
      if (UI.tuneStartP === p) UI.tuneStartP = null;
    });
    return p;
  }
  // 星圖的返回鍵是主站那顆（讀屏與滑鼠提示寫主站頁名「回找一張來聽」）：遊戲裡改叫「回房間」、看得到字（樣式在 style.css 的 #labTune .tune-back）
  function tuneBackBtn(host, focus) {
    var bk = host && qs('#tuneBack', host); if (!bk) return;
    var t = line('homeTuneBack') || '回房間';
    if (bk.getAttribute('data-lb') !== '1') { bk.setAttribute('data-lb', '1'); bk.setAttribute('aria-label', t); bk.title = t; bk.innerHTML = '<span aria-hidden="true">↩</span>' + esc(t); }
    var a = D.activeElement;
    if (focus && !(a && a !== D.body && a !== bk && host.contains(a))) try { bk.focus({ preventScroll: true }); } catch (_) {}   // 已經在星圖裡點了別的（例如搜尋框）就不搶
  }
  function tuneKey(e) { if (e.key === 'Escape' && UI.tune && !(CI() && CI().isOpen())) { e.preventDefault(); closeTuneConsole(); } }
  // 推近：舞台以控制台為中心放大＋淡出（減少動態＝150 ms 淡入淡出），接著蓋上全螢幕一層、DipTune.start()；店景迴圈停掉（被蓋住了不用畫）
  function openTuneConsole() {
    if (UI.tune || UI.screen !== 'home') return;
    var host = UI.tuneHost;
    if (!host) {
      host = UI.tuneHost = el('div', 'lb-tune'); host.id = 'labTune'; host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', line('homeConsole') || '控制台'); host.hidden = true; app().appendChild(host);
      host.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-a=tuneBack]'); if (b) closeTuneConsole(); });
    } else if (!host.isConnected) app().appendChild(host);
    // 星圖還沒畫（第一次開、dip-tune.js 還在路上）：先放遊戲自己的「載入中」＋「回房間」，不然是一整片空的黑幕、觸控出不去；dip-tune 的 build() 會整個換掉
    if (!qs('#tuneApp', host)) host.innerHTML = '<div class="lb-tune-wait"><p role="status">' + esc(line('homeTuneLoading')) + '</p><button type="button" class="lb-btn" data-a="tuneBack">' + esc(line('homeTuneBack')) + '</button></div>';
    var tok = UI.homeTok, t0 = now(), sh = UI.stageHost, r = stg('hotRect', 'console'), hb = sh.getBoundingClientRect();
    UI.tune = { at: t0, tok: tok, focus: D.activeElement };
    D.body.classList.add('lb-tune-open');
    D.addEventListener('keydown', tuneKey, true);
    var reduced = rm();
    if (r && r.width) sh.style.transformOrigin = Math.round(r.left + r.width / 2 - hb.left) + 'px ' + Math.round(r.top + r.height / 2 - hb.top) + 'px';
    sh.classList.add(reduced ? 'lb-zoom-fade' : 'lb-zoom-in');
    var zoomed = new Promise(function (res) { setTimeout(res, reduced ? 150 : 380); });
    var lib = tuneLib();
    lib.catch(function () {});   // 載入失敗在推近那 0.38 秒內就回來（預抓已經失敗、這裡重抓）：先接住，不然算沒人處理的錯誤；真的處理在下面
    // 新卡媒體還沒到：現在抓、一起等（同一個 15 秒；逾時照開，星圖讀活的卡）
    var media = Promise.race([mediaTry(), new Promise(function (res) { setTimeout(res, TUNE_WAIT); })]);   // 這一次抓到或失敗就開，最多等 15 秒
    return zoomed.then(function () {
      if (!UI.tune || UI.tune.at !== t0) return;
      sh.classList.remove('lb-zoom-in', 'lb-zoom-fade'); sh.classList.add('lb-zoomed');   // 放大完：藏起來（不留著 2.6 倍的變形，#app 量起來才不會多出一截）
      stg('freeze', true);
      host.hidden = false; host.classList.add('in');
      var wb = qs('.lb-tune-wait [data-a=tuneBack]', host); if (wb) try { wb.focus({ preventScroll: true }); } catch (_) {}
      return lib.then(function (DT) { return media.then(function () { return DT; }); }).then(function (DT) {
        if (!UI.tune || UI.tune.at !== t0) return;
        tuneConfigure(DT);
        return tuneStart(DT).then(function () {
          if (!UI.tune || UI.tune.at !== t0) return;
          tuneMine(DT);
          tuneBackBtn(host, true);
        });
      }, function (e) { if (!UI.tune || UI.tune.at !== t0) return; console.error(e); toast(line('homeTuneFail')); closeTuneConsole(); });   // 已經收掉（按了回房間）就不吐司、不記
    });
  }
  // 收掉：DipTune.stop()（停試聽、音效、iOS 內建瀏覽器的鎖）、藏起那一層（不移除：dip-tune 記著裡面的元素，下次開直接重用）、解凍店景、反向縮回
  function closeTuneConsole(instant) {
    if (!UI.tune) return Promise.resolve();
    var t = UI.tune; UI.tune = null;
    D.removeEventListener('keydown', tuneKey, true);
    D.body.classList.remove('lb-tune-open');
    try { if (W.DipTune) W.DipTune.stop(); } catch (e) { console.error(e); }
    var host = UI.tuneHost; if (host) { host.hidden = true; host.classList.remove('in'); }
    stg('freeze', false);
    var sh = UI.stageHost;
    sh.classList.remove('lb-zoom-in', 'lb-zoom-fade', 'lb-zoomed');
    if (t.focus && t.focus.isConnected && t.focus !== D.body) try { t.focus.focus({ preventScroll: true }); } catch (_) {}   // 焦點回到開控制台之前的那顆鈕（讀屏、鍵盤）
    if (instant || rm()) { sh.style.transformOrigin = ''; homeSyncDeck(); return Promise.resolve(); }
    sh.classList.add('lb-zoom-out');
    return new Promise(function (res) { setTimeout(function () { sh.classList.remove('lb-zoom-out'); sh.style.transformOrigin = ''; homeSyncDeck(); res(); }, 320); });
  }

  // ======================================================================= 唱片櫃（整頁蓋在舞台上；舞台不重掛）
  function openPage(kind, p) {
    p = p || {};
    closePage(true);
    var pg = el('div', 'lb-page ' + kind);
    pg.setAttribute('role', 'dialog');
    app().appendChild(pg);
    UI.page = { el: pg, kind: kind }; D.documentElement.classList.add('pg-on');
    bindInfoTaps(pg);
    var held = duelHold(true); UI.page.held = held;
    if (kind === 'career' && careerOk()) renderCareer(pg); else renderShelf(pg, p.filter || 'all');   // 第 D 波：樂歷頁同一個殼
  }
  function closePage(swap) {                         // swap：openPage 換頁時先關舊的（不重畫底下的畫面）
    var pg = UI.page; if (!pg) return;
    UI.page = null; D.documentElement.classList.remove('pg-on');
    if (pg.kind === 'shelf') { Object.keys(save.shelf).forEach(function (id) { save.shelf[id].seen = true; }); persist(); }
    pg.el.remove();
    if (pg.held) duelHold(false);
    // 樂歷頁關掉：標題的第二行（Lv、下一個、小圓點）、第一行「樂歷關」照現在的重畫
    if (swap !== true && pg.kind === 'career' && UI.screen === 'title' && !UI.going && !UI.intro) { UI.camQuick = true; go('title'); }
  }
  // 從唱片櫃挑牌開局（§1 裁定 11）：上面「我的收藏 n 張」（擁有，可以帶來開局；店內取得金框；頂點卡只展示），下面「認識過 m／289」（原本那面牆）。點封面照舊開唱片資訊
  //   擁有的排法：店內取得的在前（最近帶走的先），再來藏家的王牌、老闆送的
  // 唱片櫃頁：兩面牆各先畫 SHELF_BATCH 張，捲到離牆底 600 px 內再補下一批（捲動時每幀看一次；快速滑過、牆底已經在上面＝補上並把捲動位置往下挪同樣的高度）；
  //   篩選只重畫「認識過」那面牆（驗收：認識 3,000 張整頁一次畫要 2.6 秒）
  var SHELF_BATCH = 120;
  function renderShelf(pg, filter) {
    pg.innerHTML = '';
    var total = poolIds().length;                       // 旗標關：試做的 42 張不算（分母維持 316）
    var ids = Object.keys(save.shelf).filter(cardVis).reverse();
    var SRC_ORDER = { run: 0, boss: 1, start: 1, daily: 2, lexp: 2, gift: 3 };
    var own = ids.filter(isOwned).sort(function (a, b) { return (SRC_ORDER[save.shelf[a].src] | 0) - (SRC_ORDER[save.shelf[b].src] | 0); });
    var cxb = careerOk() && !firstEver() ? '<button type="button" class="lnk cx" data-a="career">' + esc(CU('shelfBtn')) + '</button>' : '';   // 第 D 波（SPEC-D §2.8-1）：唱片櫃頁頭的樂歷入口
    var bar = el('div', 'lb-top page', '<div class="tt">唱片櫃<small>' + esc(SU('shelfOwn', { n: own.length })) + '・' + esc(SU('shelfKnown', { n: ids.length, total: total })) + '</small></div>' + cxb + '<button type="button" class="lnk" data-a="close">關閉</button>');
    pg.appendChild(bar);
    qs('[data-a=close]', bar).addEventListener('click', function (e) { stopEv(e); closePage(); });
    if (cxb) qs('[data-a=career]', bar).addEventListener('click', function (e) { stopEv(e); sfx('tick'); openPage('career'); });
    var body = el('div', 'lb-scroll');
    body.style.overflowAnchor = 'none';                // 補牌時捲動位置自己挪（Chrome 的捲動錨點會再挪一次）
    body.innerHTML = '<div class="lb-pad">' +
      (unlockLine() ? '<p class="sub lb-unl">' + lockIcon(10, true) + esc(unlockLine()) + '</p>' : '') +    // 解鎖進度（店主 11-16）
      '<section class="lb-own"><div class="lb-h2">' + esc(SU('shelfOwn', { n: own.length })) + '<small>' + esc(SU('shelfOwnSub')) + '</small></div>' +
      (own.length ? '<div class="lb-wall own"></div><div class="lb-wmore" data-more="own" aria-hidden="true"></div>' : '<p class="sub">' + esc(SU('shelfOwnEmpty')) + '</p>') + '</section>' +
      '<section class="lb-known"><div class="lb-h2">' + esc(SU('shelfKnown', { n: ids.length, total: total })) + '<small>' + esc(SU('shelfKnownSub')) + '</small></div>' +
      '<div class="lb-filters">' + [['all', '全部'], ['new', TU('shelfNew')], ['ace', '名盤']].map(function (f) { return '<button type="button" class="lb-btn' + (filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div class="lb-kw"></div>' +
      '<p class="sub" style="margin-top:14px">點封面＝唱片資訊。</p></section></div>';
    pg.appendChild(body);
    // walls[kind] = {list, n（畫了幾張）, wall, more（牆後面的空格）, cov（一張的 HTML）}
    var walls = {}, raf = 0;
    function fill(w) {
      var to = Math.min(w.list.length, w.n + SHELF_BATCH);
      if (to > w.n) { w.wall.insertAdjacentHTML('beforeend', w.list.slice(w.n, to).map(w.cov).join('')); w.n = to; }
      if (w.n >= w.list.length && w.more) { w.more.remove(); w.more = null; }
    }
    function check() {
      raf = 0;
      if (!body.isConnected) return;
      var box = body.getBoundingClientRect(), again = false;
      ['own', 'known'].forEach(function (k) {
        var w = walls[k]; if (!w || !w.more) return;
        var r = w.more.getBoundingClientRect();
        if (r.top > box.bottom + 600) return;
        var above = r.bottom < box.top, h0 = body.scrollHeight;
        fill(w);
        if (above) body.scrollTop += body.scrollHeight - h0;    // 補在畫面上方：看到的那幾張不跟著跳
        if (w.more) again = true;
      });
      if (again) soon();
    }
    function soon() { if (!raf) raf = (W.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(check); }
    body.addEventListener('scroll', soon, { passive: true });
    function setWall(kind, list, cov) {
      var w = walls[kind] = { list: list, n: 0, cov: cov, wall: qs('.lb-wall.' + kind, body), more: qs('[data-more=' + kind + ']', body) };
      if (w.wall) fill(w);
    }
    if (own.length) setWall('own', own, function (id) { return coverHTML(card(id), { store: isStore(id), lexp: isLexp(id), enc: isEncSrc(id) }); });
    function setKnown(f) {
      var shown = ids.filter(function (id) { return f === 'new' ? isNewOnShelf(id) : f === 'ace' ? !!card(id).tier : true; });
      qs('.lb-kw', body).innerHTML = shown.length ? '<div class="lb-wall known"></div><div class="lb-wmore" data-more="known" aria-hidden="true"></div>' : '<p class="sub">' + (ids.length ? '這一格是空的。' : '還沒認識任何一張。推門進去吧。') + '</p>';
      walls.known = null;
      if (shown.length) setWall('known', shown, function (id) { return coverHTML(card(id), { isNew: isNewOnShelf(id), store: isStore(id) }); });
      [].forEach.call(body.querySelectorAll('.lb-filters [data-f]'), function (b) { b.classList.toggle('on', b.getAttribute('data-f') === f); });
      soon();
    }
    setKnown(filter);
    body.addEventListener('click', function (e) { var f = e.target.closest && e.target.closest('[data-f]'); if (f) setKnown(f.getAttribute('data-f')); });
  }

  // ======================================================================= scene 路由
  SCREENS.scene = function (p) {
    var sc = buildScene(p);
    bindInfoTaps(UI.panel);
    if (p.start) { try { p.start(sc); } catch (e) { console.error(e); } }
  };

  // ======================================================================= 暫代對決（duel.js 不在時才用）
  function stubDuel(wrap, opts) {
    var d = opts.duel, done = false;
    var body = el('div', 'lb-pad');
    wrap.appendChild(body);
    function render() {
      var v = E.view(d);
      body.innerHTML = '<p><b>' + esc(v.eName) + '</b> 聲望 ' + v.eHp + '／' + v.eMax + '</p><p>你 聲望 ' + v.pHp + '／' + v.pMax + '・第 ' + v.n + ' 手</p>' +
        '<div class="lb-opts"><button type="button" class="lb-btn big" data-a="one">出一手（照名牌）</button><button type="button" class="lb-btn pri big" data-a="all">打完這場</button></div>';
    }
    function step() { if (d.over) return; E.resolveTurn(d, E.policies.novice(d)); if (opts.onSave) opts.onSave(d); }
    function finish() { if (done || !d.over) return; done = true; opts.onEnd({ over: d.over.win ? 'win' : 'lose', duel: d }); }
    body.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b) return;
      if (b.getAttribute('data-a') === 'one') step(); else { var g = 0; while (!d.over && g++ < 60) step(); }
      if (d.over) finish(); else render();
    });
    render();
  }
  function autoDuel() {
    var r = save.run, d = r && r.duel;
    if (!UI.auto || !d || UI.screen !== 'duel') return;
    var Dl = DUEL();
    if (UI.auto.animated && Dl && typeof Dl.autoplay === 'function') { try { Dl.autoplay(UI.auto.policy || 'novice'); return; } catch (e) { console.error(e); } }
    var pol = E.policies[UI.auto.policy] || E.policies.novice, R = E.makeRng(7), mem = {};
    var g = 0;
    while (!d.over && g++ < 80) { preNote(d); var lo = loseOutcome(d), dbg = lo || UI.force; var evs = E.resolveTurn(d, pol(d, R, mem, C), dbg ? { debugOutcome: dbg } : undefined); if (!evs || !evs.length) break; }
    persist();
    unmountDuel();
    onDuelEnd({ duel: d });
  }

  // ======================================================================= 除錯鉤子（?debug=1）
  // __lab.loseNext：這一場（無限試煉的真對決；序章、重看教學、對決實驗室不算）第一手就被扣到 0
  function loseOutcome(d) {
    if (!(UI.loseNext > 0) || !d || UI.tutReplay || (UI.duelLab && d === UI.duelLab.duel) || inPrologue(save.run)) return null;
    UI.loseDuel = d;
    return { kind: 'countered', toE: 0, toP: 99 };
  }
  function kick() {
    if (!UI.auto) return;
    if (UI.screen === 'duel') return autoDuel();
    if (UI.lastAct) UI.lastAct();
  }
  function installDebug() {
    W.__lab = { get t22() { return UI.t22; },
      get run() { return save.run; },
      get save() { return save; },
      get stage() { return UI.stage; },
      // v9 盆栽養成（tests/e2e-plant.mjs）：on()、save()＝存檔那一塊（還沒寫過＝一份預設值、不寫進存檔；關著＝存檔裡原本有的，沒有＝null）、now()＝舞台現在畫的、set(o)＝改幾個欄位（過檢查、存檔）、
      //   tick(attrs, at)＝當成打完一位記帳（attrs＝這一場每一手出的屬性；跟 onDuelEnd 同一條路）、grow()＝演還沒演的長大、tap()＝點它、pop()＝特寫小卡的元素、fx()＝現在在演的、
      //   splitAsk()＝開分株確認單、split()＝確定分株（跟按「分株」同一條路）、hintArm()＝重新排一次老闆提醒澆水
      plant: {
        on: plantOn,
        save: function () { return plantOn() ? plantPeek() : (save.plant || null); },
        now: plantNow,
        set: function (o) { var p = plantSave(); if (!p) return null; save.plant = PLC().fix(Object.assign({}, p, o || {}), plantCfg()); persist(); return save.plant; },
        tick: function (attrs, at) { var r = plantFight({ at: at || '', open: true }, { log: (attrs || []).map(function (a) { return { pAttr: a }; }) }); persist(); return r; },
        grow: plantGrow, tap: plantTap, splitAsk: plantSplitAsk, split: plantSplitDo, hintArm: plantHintArm,
        pop: function () { return UI.plantPop ? UI.plantPop.el : null; },
        close: function () { plantPopClose(true); },
        fx: function () { return UI.plantFx ? UI.plantFx.k : null; }
      },
      // 第 I 波背景音樂（tests/e2e-bgm.mjs）：輪播狀態、佇列
      bgm: function (geo) {
        var P = UI.playlist;
        if (geo) { var pop = BGM.pop; return { R: npRadio(), V: npView(), B: npBlocks(), w: pop ? pop.offsetWidth : 0, h: pop ? pop.offsetHeight : 0 }; }   // 泡泡擺放的量測（收音機、鏡頭、不能蓋的）
        return { zone: BGM.zone, first: BGM.first, cur: BGM.cur, mine: BGM.mine, idle: BGM.idle, hidPend: BGM.hidPend, loading: BGM.loading, fetched: BGM.fetched, retry: !!BGM.retryT, popOpen: BGM.popOpen, popAt: BGM.popAt, popLvl: BGM.popLvl, popTap: BGM.popTap, closeWhy: BGM.closeWhy || null, popTry: !!BGM.popTry,
          icMode: BGM.icMode, on: bgmOn(), snd: sndState(), cell: bgmCell(), shelfOpen: bgmShelfOpen(),
          pl: P ? { key: P.key, cycle: P.cycle, queue: P.queue.slice(), bag: (P.bag || []).slice(), last: P.last, front: P.front } : null };
      },
      // 活店（SPEC-H §11.3）：state、spawn(who, stop, o)、freezeAt([stop])、doorLog()、clear()、mode()
      crowd: {
        state: function () { return crowdCall('state'); },
        spawn: function (who, stop, o) { return crowdCall('spawn', who, stop, o); },
        freezeAt: function (ids) { return crowdCall('freezeAt', ids); },
        doorLog: function () { return crowdCall('doorLog') || []; },
        clear: function () { return crowdCall('clear'); },
        mode: function () { return crowdCall('mode'); },
        on: function () { return !!UI.crowdOk && crowdOn(); },
        // 聊天（§5）：chat(slot 或熟客 id)＝點那個人（跟真點同一條路）；talk＝現在誰在講、第幾泡；next＝下一句（點 ▼）；close＝收掉；
        //   owner()＝老闆聊聊一段；regulars()＝save.regulars 複本；enc＝第二階段（切磋）才有
        chat: function (id) {
          var S0 = crowdCall('state'), sl = S0 && (S0.slots || []).filter(function (x) { return x.on && (x.slot === id || x.who === id); })[0];
          if (!sl) return null;
          onStageAction('talk:' + (/^passer/.test(sl.who) ? 'passer' : sl.who), { id: 'cw-' + sl.slot, follow: sl.slot });
          return crowdCall('chatState');
        },
        talk: function () { return crowdCall('chatState'); },
        next: function () { return crowdCall('chatNext'); },
        close: function () { crowdCall('chatClose'); return null; },
        owner: function () { ownerChatBeat(); return crowdCall('chatState'); },
        sayTill: function () { return sayTill(); },
        regulars: function () { return JSON.parse(JSON.stringify(save.regulars || null)); },
        // v8.5 X2：聊天泡泡要避開的東西（♪ 外框＋點擊區、委託開著時那一箱）；沒有 v8 快照＝null（泡泡照現行擺）
        bubAvoid: function () { return crowdBubAvoid(); },
        // v8.6 Y4／Y8：冷知識這一趟實際用的數字（快照有 v8.ask.trivia＝它蓋過的；沒有＝C.trivia 原值）、Y5：委託開著時排掉的那幾張（目標＋像的；沒有＝null）
        tvCfg: function () { return { w: +TVV('w', 15), wz: +TVV('wz', 25), gap: +TVV('gap', 3), maxTrip: +TVV('maxTrip', 3), againP: +TVV('againP', 0.25), v8: !!tvV8() }; },
        tvBan: function () { var b = tvAskBan(); return b ? Object.keys(b) : null; },
        tvSrc: function (who, bin) { return UI.trivia ? tvSources(who, { bin: bin || null }, tvReg().said.slice(), false) : null; },
        // 切磋（棒 4b；v6 第 3 條）：enc(who)＝這一位馬上開一個切磋邀請、指定誰（同一位開過的先清掉；他在店裡逛，主線客人照站）；enc()＝只看狀態
        //   回 { spar（run.spar 複本）, pending（encPending）, ui（UI.enc）, atTable, crowd（導演的 S.enc）, sheet（邀請面板開著）, mode（這次的獎勵模式） }；這一趟沒有切磋＝null
        enc: function (who) {
          var r = save.run; if (!r) return null;
          if (who != null) {
            if (!C.regulars || !C.regulars[who] || UI.screen !== 'night' || E.nextStep(r) !== 'fight' || !guestWaits(r)) return null;
            var pd = E.encPending(r);
            if (pd === 'loot' || pd === 'fighting') return null;
            if (r.spar && r.spar.pos === r.pos) { delete r.spar; persist(); }
            if (UI.enc && UI.enc.key === sparKey(r) && crowdCall('encActive')) { crowdCall('takeBack', null, UI.enc.who); }
            qsa('.lb-sheet.float.enc', app()).forEach(function (s) { s.remove(); }); syncFloat();
            crowdCall('encWant', null);
            UI.enc = null;
            UI.encForce = { pos: r.pos, tag: runTag(r), who: who };
            if (UI.atTable === sparKey(r)) { UI.atTable = null; hideActor('f'); }   // v6 第 3 條：主線客人在對戰台就讓他站著（熟客在店裡逛，不佔對戰台）
            go('night');
          }
          var u = UI.enc && UI.enc.key === sparKey(r) ? UI.enc : null;
          if (!r.spar && !u) return null;                            // 這一趟沒有切磋（?crowd=0、開關關著、還沒開過）＝null（同第一階段的空殼）
          return { spar: r.spar ? JSON.parse(JSON.stringify(r.spar)) : null, pending: E.encPending(r), atTable: UI.atTable, sheet: !!qs('.lb-sheet.float.enc', app()),
            ui: u ? { key: u.key, who: u.who, pos: u.pos, phase: u.phase, waited: Math.round(u.waited || 0), dare: u.dare || '', talk: u.talk || 0 } : null,
            crowd: ((crowdCall('state') || {}).enc) || null, mode: E.sparMode ? E.sparMode(SC(r)) : null, ok: sparOk(r) };
        }
      },
      duel: function () { return save.run && save.run.duel ? E.view(save.run.duel) : null; },
      rawDuel: function () { return save.run && save.run.duel; },
      screen: function () { return UI.screen; },
      trail: function () { return UI.trail.slice(); },
      cam: function () { return UI.camName; },
      going: function () { return !!UI.going; },
      autoplay: function (policy, o) { o = o || {}; UI.auto = { policy: policy || 'novice', until: o.until || 'duelEnd', animated: !!o.animated, tut: !!o.tut, ace: o.ace || null, guess: o.guess || null, apexId: o.apexId || null }; kick(); return true; },
      stop: function () { UI.auto = null; },
      seed: function (n) { UI.seedOverride = String(n); return seedKey(); },
      // 讓之後每一手都照這個結果（e2e #32：7 手同色 → 唱片丟完）；null 取消
      force: function (o) { UI.force = o || null; return UI.force; },
      // 直接跳到第 pos 位（SPEC 無限試煉 §1 裁定 11；engine.jumpTo：序章算完成、特價箱算挑過、清掉進行中的對決與待選；聲望、等級不動）
      //   o：{hp, maxHp, atk, def, level, xp, retryLeft, money} 直接改（e2e 測結算、品味／底氣標籤）
      jump: function (pos, o) {
        var r = save.run; if (!r) return false;
        o = o || {};
        leaveDuel(); UI.ending = null;
        E.jumpTo(r, C, pos);
        ['maxHp', 'hp', 'atk', 'def', 'level', 'xp', 'retryLeft', 'money'].forEach(function (k) { if (o[k] != null) r[k] = Math.max(0, o[k] | 0); });
        if (r.maxHp < 1) r.maxHp = 1;
        r.hp = Math.max(1, Math.min(r.hp, r.maxHp));
        save.prologueDone = true; persist(); go('night'); return true;
      },
      // 舊名：跳到這一輪第 idx 位（0 起）
      skipTo: function (idx) { var r = save.run; if (!r) return false; return W.__lab.jump((r.round - 1) * 5 + Math.max(0, Math.min(4, idx | 0)) + 1); },
      // 下一場強制輸（n 場，預設 1；o.noRetry＝這一輪的說情也用掉，輸了直接結算）：無限試煉不會自己結束，e2e 用它測結算
      loseNext: function (n, o) {
        UI.loseNext = Math.max(0, n == null ? 1 : n | 0); UI.loseDuel = null;
        if (o && o.noRetry && save.run) { save.run.retryLeft = 0; persist(); }
        return UI.loseNext;
      },
      forceLose: function () {
        var r = save.run, d = r && r.duel; if (!d) return false;
        d.p.hp = 0; d.over = { win: false, by: 'hp', pHp: 0, eHp: d.e.hp }; persist();
        unmountDuel(); onDuelEnd({ duel: d }); return true;
      },
      forceWin: function () {
        var r = save.run, d = r && r.duel; if (!d) return false;
        d.e.hp = 0; d.over = { win: true, by: 'hp', pHp: d.p.hp, eHp: 0 }; persist();
        unmountDuel(); onDuelEnd({ duel: d }); return true;
      },
      info: function (id) { return info(id, { from: 'debug' }); },
      // 從唱片櫃挑牌開局（e2e）：唱片櫃裡擁有的、能當種子的；own(ids, src) 直接收進唱片櫃（擁有）；keepIds＝結算「這一趟帶走一張」的候選
      owned: function () { return ownedIds(); },
      seedable: function () { return seedableIds(); },
      seedPool: function (tier) { return seedPool(tier); },          // 挑種子面板會列的（扣掉這次王牌那組送的，審查 #3）
      own: function (ids, src) { [].concat(ids || []).forEach(function (id) { shelfOwn(id, src || 'run'); }); persist(); return ownedIds(); },
      keepIds: function () { return save.run ? keepIds(save.run) : []; },
      rules: openRules, openPage: openPage, go: go, replayTutorial: replayTutorial, stageAction: onStageAction,
      apex: function () { return !!UI.apex; }, aceId: function () { return save.run ? aceIdOf(save.run) : null; },   // 頂點卡試做（?apex=1）
      fac: function () { return !!UI.fac; },             // 第 D 波棒二三流派（?fac=1）：旗標開沒開（run 帶不帶派別看 run.fac）
      // 你家（聆聽室，v5 第六項第三期）：擁有的排法、想要清單、控制台開著沒、唱盤上那張
      home: { owned: function () { return homeOwnedIds(); }, want: function () { return save.want.slice(); }, tune: function () { return !!UI.tune; }, deck: function () { return UI.homeDeckId || null; }, last: function () { return UI.tuneLast || null; },
        close: function () { return closeTuneConsole(); }, ended: function (id) { onMusicEnded(card(id)); return UI.homeNext || null; } },
      // v4（§2.5.2）：設錢、這一輪的貨、逐句執行器的時間軸（§5.4）、經濟介面
      money: function (n) { var r = save.run; if (!r) return null; r.money = Math.max(0, Math.floor(+n || 0)); persist(); return r.money; },
      shop: function () { return save.run ? save.run.shop : null; },
      timeline: function () { return UI.timeline.slice(); },
      tap: function () { if (UI.dlg) UI.dlg.tap(); },
      get beat() { return UI.dlg ? UI.dlg.beat : null; },
      get econ() { return econ(); },
      // 測試對決（e2e-duel 的 index.html 版，C 整合；＝dev/duel-harness.html 的 build()／start()）：
      //   duelLab.start({enemy, seed, ace, hp, hpNow, ehp, relics, pos, atk, def, eAtk, eDef, hold, encore, encCarry})：直接在 index.html 的對決畫面開一場（包包＝禮物＋特價箱每色第一張；
      //     沒給 pos＝角色本來的聲望與牌單、出招 normal；pos＝照無限試煉第 pos 位的曲線；atk／def＝你的品味／底氣、eAtk／eDef＝蓋掉他的），打完停在大章不結算；
      //     hold:true＝照真玩家揭曉後停住等點（11-17；沒給＝照現行時序）
      //   duelLab.setNext({i,attr})：他下一手照這個出；duelLab.ended：打完的結果 {over, win, by, pHp, eHp}
      duelLab: {
        start: function (o) { return duelLabStart(o || {}); },
        setNext: function (spec) { UI.nextPlay = spec && typeof spec === 'object' ? spec : null; return UI.nextPlay; },
        get ended() { return UI.duelLab ? UI.duelLab.ended : null; },
        set ended(v) { if (UI.duelLab) UI.duelLab.ended = v; },
        get duel() { return UI.duelLab ? UI.duelLab.duel : null; }
      }
    };
  }
  function duelLabStart(o) {
    var ace = C.aces[o.ace] ? o.ace : 'hall', eid = C.enemies[o.enemy] ? o.enemy : 'copycat';
    var r = save.run;
    if (!r || r.over || r.prologue === 'pending') {
      r = E.newRun(C, { seedKey: 'duel-lab', runNo: 1, ace: ace, prologue: false, relics: [] });
      var ch = E.bargainPolicy ? E.bargainPolicy(r, C) : null; if (ch) E.choose(r, C, ch);
      save.run = r; save.prologueDone = true; save.tutorialDone = true;
    }
    leaveDuel(); UI.ending = null; UI.force = null; UI.nextPlay = null; UI.auto = null;
    var en = C.enemies[eid], pos = !en.prologue && +o.pos >= 1 ? Math.floor(+o.pos) : null;
    var eDef = E.enemyDef(C, eid, pos ? { pos: pos, seedKey: 'duel-lab', runNo: 1, playerAce: ace } : {});
    if (o.ehp != null) eDef.hp = +o.ehp;
    if (o.eAtk != null) eDef.atk = Math.max(0, o.eAtk | 0);
    if (o.eDef != null) eDef.def = Math.max(0, o.eDef | 0);
    var pick3 = ['c', 'o', 'h'].map(function (a) { return ((C.bargain && C.bargain.pool) || []).filter(function (id) { return C.cards[id] && E.topAttr(C.cards[id]) === a; })[0]; }).filter(Boolean);
    var pSrc = { bag: (C.gifts[ace] || []).concat(pick3), ace: ace, relics: Array.isArray(o.relics) ? o.relics.slice(0, 3) : [], atk: o.atk | 0, def: o.def | 0 };   // relics：e2e-duel #1g（屬性鈕與「你」那一列的發燒配件）
    var apex = UI.apex && o.apex !== false;             // 頂點卡試做（?apex=1）：王牌＝o.aceId 那張（那派名單裡；沒給＝預設）、純輔助卡
    if (apex && apexPickOk(ace, o.aceId)) pSrc.aceId = o.aceId;
    if (apex && save.run && save.run.aceLvs) pSrc.aceLvs = Object.assign({}, save.run.aceLvs);   // v6 第 3 段王牌養成：測試對決照這一趟的等級（跟主線對決一樣）
    var po = apex ? { apex: true } : null;
    // 第 D 波棒二（?fac=1）：測試對決也帶派別（o.fac false＝不帶；o.facPicks＝{id:1} 這幾項本派選項算拿過，e2e 量第二招上限用）
    if (UI.fac && o.fac !== false && TIERS.indexOf(ace) >= 0) { pSrc.fac = { picks: o.facPicks && typeof o.facPicks === 'object' ? Object.assign({}, o.facPicks) : {} }; po = Object.assign(po || {}, { fac: true }); }
    // 第 I 波 I-1 翻面（e2e-encore）：o.encore true＝跟主線對決一樣帶翻面（startFight 的 opts.encore）；o.encCarry＝上一場留下來的 give（'again'|'star'|'hit'）
    var enc = o.encore === true && typeof E.encoreOf === 'function' && !!C.encore && C.encore.on !== false;
    if (enc) po = Object.assign(po || {}, { encore: true });
    var pDef = po ? E.playerDef(C, pSrc, po) : E.playerDef(C, pSrc);
    if (o.hp != null) pDef.hp = pDef.maxHp = +o.hp;
    if (o.hpNow != null) pDef.hp = Math.max(1, Math.min(pDef.maxHp || pDef.hp, +o.hpNow));   // 開打時聲望沒滿（回聲望型的測試）
    var seed = (+o.seed >>> 0) || 1, opts = { seed: seed, hintTable: E.hintTableOf ? E.hintTableOf(C) : undefined };
    if (apex) opts.apex = true;
    if (enc) { opts.encore = true; if (typeof o.encCarry === 'string') opts.encCarry = { give: o.encCarry }; }
    if (!opts.hintTable) { var ht = {}; ['c', 'o', 'h'].forEach(function (a) { ht[a] = ((C.hints || {})[a] || []).map(function (h) { return h.id; }); }); opts.hintTable = ht; }
    if (eDef.ace) opts.enemyAce = eDef.ace;
    else if (eDef.boss) { var others = E.TIERS.filter(function (t) { return t !== ace; }); opts.enemyAce = C.cards[C.aces[others[seed % 2]]]; }
    var res = E.startDuel(pDef, eDef, opts);
    r.duel = res.duel; r.duelEnemy = eid; r.pending = null;
    UI.duelLab = { duel: res.duel, ended: null, hold: !!o.hold };   // hold：照真玩家停住等點（e2e 測停住用；預設不停）
    UI.going = false;
    go('duel', { res: { duel: res.duel, events: res.events, enemyId: eid }, enemyId: eid });
    return true;
  }

  // ======================================================================= 試玩捷徑（v6，店主 11-28；只在預覽站或 ?try=1，TRY）
  //   左上角半透明「試玩」小鈕 → 小面板：一顆鈕直接到一個改過的地方（店主 11-30「測試網址讓我直接測試修改的部分就好」）——
  //   店內背景音樂／熟客找你切磋／市集挖寶攤／王牌獨立一格（直接開打）／老闆第一次來客提示（重看）／跳過序章；在哪個畫面按都行（沒有一趟就開一趟）。
  //   v6 第 2 段（C.repWear）五顆排在最上面：耐聽直接開打（手牌一張黃點、一張 −1）／飲料攤（聲望沒滿、有張聽膩）／聲望沒滿的來客畫面／換輪回耐聽（前後對照）／規則卡。
  //   設狀態只改這份試玩存檔（run.wear、hp、wearFrom），算的都走 engine（startFight 拷貝看手牌、jumpTo、stallSession、luNewRound）
  //   全走現有的除錯鉤子（__lab.jump、__lab.crowd.enc、__lab.bgm、engine jumpTo／stallSession、stalls station），不另寫遊戲邏輯。
  //   正在演序章、開頭旁白、劇情、對決的時候＝改好存檔重新整理（那些流程的計時器換畫面停不掉）；sessionStorage 記著重新整理後接著做哪一件
  var TRY_SS = 'dipGameLab_try';
  //   v7 的一趟（PLAN 裁定 40；N8）：舊的兩句先讀 C.v7.ui（handsLu＝b3 的一趟「第 2 輪起只上場五張…」、backSub＝b2 的一趟「換輪每張回 3 格…」），讀不到才退回 C.tryKit.ui
  function TK(k, o) {
    var U = (C && C.tryKit && C.tryKit.ui) || {}, V = (C && C.v7 && C.v7.ui) || null, r = save && save.run;
    if (tryCondOn() && W.DipLabCond.tryTx(k)) return W.DipLabCond.tryTx(k, o);   // 片況（2026-12-24）：寫到「聽膩、耐聽」的那幾句換掉（C.cond.ui.try 有同名的就用它）
    if (k === 'backSub' && dkOn(r) && dkU('tryBack')) return dkU('tryBack', { n: r && E.deckBack ? E.deckBack(r, C) : (C.v9.duel.deck || {}).back });   // v9 整包輪流：每一輪都一樣、回幾格照 content
    if (V && V[k] && r && r.v7 && ((k === 'handsLu' && v7r(r, 'b3')) || (k === 'backSub' && v7r(r, 'b2')))) return fill(V[k], o);
    return fill(U[k] || '', o);
  }
  // 試玩面板跳進去也要有聲音（2026-12-23）：聲音是推門那一下開的，捷徑沒經過推門＝整場靜音。按面板那一下就開；要重新整理的那幾顆，重新整理之後的第一下點擊再開。玩家自己關過聲音＝不動
  function tryUnlock() {
    var f = FX(), st = save && save.settings; if (!f || !f.unlockFromGesture || !st || st.sound === false) return;
    try { if (f.soundOn && f.soundOn()) return; if (f.init) f.init(); f.unlockFromGesture(true); if (st.sound == null) { st.sound = true; persist(); } } catch (e) { console.error(e); }
  }
  // v159 出錯紀錄（只在有「試玩」鈕的地方；sessionStorage，關掉分頁就沒了）：程式錯誤、頁面被手機關掉重開，各記一行，最多 6 行；試玩面板最上面看得到
  function errLog() { try { return JSON.parse(W.sessionStorage.getItem(TRY_SS + '.err') || '[]'); } catch (_) { return []; } }
  function errPut(m) { try { var L = errLog(), r = save && save.run; L.push(new Date().toTimeString().slice(0, 8) + '｜' + (UI.screen || '開機') + (r ? '｜第 ' + r.pos + ' 位' : '') + '｜' + String(m).slice(0, 220)); W.sessionStorage.setItem(TRY_SS + '.err', JSON.stringify(L.slice(-6))); } catch (_) {} }
  function errWatch() {
    var at = null, SS = null; try { SS = W.sessionStorage; at = SS.getItem(TRY_SS + '.at'); SS.removeItem(TRY_SS + '.at'); } catch (_) { return; }
    if (at) errPut('頁面被關掉重開（停在 ' + at + '）');
    W.addEventListener('error', function (e) { if (e && e.message) errPut(e.message + ' ' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + e.lineno); });
    W.addEventListener('unhandledrejection', function (e) { var x = e && e.reason; errPut(x && (x.stack || x.message) || x); });
    var ce = console.error; console.error = function (x) { if (x instanceof Error) errPut(x.stack || x.message); return ce.apply(console, arguments); };
    W.addEventListener('pagehide', function () { try { SS.removeItem(TRY_SS + '.at'); } catch (_) {} });
    W.addEventListener('pageshow', errAt);
  }
  function errAt() { if (TRY) try { W.sessionStorage.setItem(TRY_SS + '.at', UI.screen || '開機'); } catch (_) {} }
  function tryReload(act) { try { W.sessionStorage.setItem(TRY_SS, act); } catch (_) {} persist(); W.location.reload(); }
  // 試玩鈕的輪流計數（熟客講冷知識輪誰、三種來源、三件組合）＋這次按過講過的冷知識：記在 sessionStorage（從對決裡按會先重新整理，放記憶體會歸零＝一直是第一組；試玩棒實測）
  function tryMem() { var o = null; try { o = JSON.parse(W.sessionStorage.getItem(TRY_SS + '.k') || 'null'); } catch (_) { o = null; } return o && typeof o === 'object' ? o : (UI.tryMemX || {}); }
  function tryMemSet(o) { UI.tryMemX = o; try { W.sessionStorage.setItem(TRY_SS + '.k', JSON.stringify(o)); } catch (_) {} }
  function tryCnt(k, inc) { var o = tryMem(), v = o[k] | 0; if (inc) { o[k] = v + 1; tryMemSet(o); } return v; }   // 回現在的數；inc＝用掉這一個（往下數）
  function trySaid() { var a = tryMem().said; return Array.isArray(a) ? a : []; }
  function trySaidAdd(x) { var o = tryMem(); o.said = (Array.isArray(o.said) ? o.said : []).concat([x]).slice(-200); tryMemSet(o); }
  // 存檔當作序章打完（＝新手剛打完序章）：序章那一趟丟掉、不記成一趟；照序章挑王牌那一步記（今晚那張的那派；王牌、送的四張進唱片櫃）；教學算看過
  function tryNewbie() {
    var un = unlockedNow(), tier = un.length ? (un.indexOf(save.lastAce) >= 0 ? save.lastAce : un[0]) : (tierOfCard(tonightId()) || 'hall');
    if (save.run && (save.run.over || inPrologue(save.run))) save.run = null;
    if (!un.length) shelfOwn(C.aces[tier], 'start');
    shelfAdd(C.aces[tier]); giftsFor(tier).forEach(function (id) { shelfOwn(id, 'gift'); });
    save.lastAce = tier; save.prologueDone = true; save.tutorialDone = true;
    return tier;
  }
  // ① 跳過序章 → 重新整理回標題（推門＝再挑戰一趟那條路）
  function tryFresh() {
    var r = save.run;
    if (save.prologueDone && r && !r.over && !inPrologue(r)) { toast(TK('skipDone')); return; }
    tryNewbie(); tryReload('fresh');
  }
  // ② 直接到市集挖寶攤：沒有一趟在跑（或還在序章）＝當作序章打完、開一趟（createRun）再重新整理接著做；
  //   有＝跳到這一輪結束的市集（＝e2e-market marketAt：jumpTo → stallSession；第一個市集固定有挖寶，沒有就把第一格換成挖寶）→ 來客畫面 → 進挖寶攤
  function tryDig() {
    var r = save.run, fresh = !r || r.over || inPrologue(r);
    if (fresh || UI.intro || UI.screen === 'scene' || !UI.stage || !UI.stallsOk) {
      if (fresh) createRun({ ace: tryNewbie(), prologue: false });
      return tryReload('dig');
    }
    leaveDuel(); UI.ending = null;
    E.jumpTo(r, C, r.idx === 0 && r.pos > 1 ? r.pos : Math.max(6, (r.round | 0) * 5 + 1));   // 打完第 5、10…位那個市集
    if (E.stallSession) E.stallSession(r, C);
    var p = r.pending;
    if (!p || p.type !== 'stall') { persist(); go('night'); toast(TK('digFail')); return; }
    if (p.mode === 'market' && Array.isArray(p.tiles) && p.tiles.indexOf('dig') < 0) p.tiles[0] = 'dig';
    save.prologueDone = true; persist(); go('night');
    if (p.mode === 'market') tryEnterDig(0);
  }
  function tryEnterDig(n) {
    var X = W.DipLabStalls, s = null; try { s = X && X.state ? X.state() : null; } catch (_) {}
    if (s && s.mode === 'market' && s.phase === 'grid' && qs('.st-mk .st-mt', app())) { try { if (X.station('dig')) return; } catch (e) { console.error(e); } }
    if (n < 40 && UI.screen === 'night') setTimeout(function () { tryEnterDig(n + 1); }, 250);
  }
  // 確保在來客畫面、這一位等你開打：沒有一趟（或還在序章）＝當作序章打完、開一趟；正在演開頭旁白／劇情／對決、舞台還沒好＝重新整理接著做（act）
  //   v6 第 3 段出貨後：第 1 位開打前老闆會先說一句、跳挑王牌面板（新存檔、沒看過）＝試玩鈕會卡在面板上 → 除了「挑王牌」那顆，一律先記看過
  function tryNight(act) {
    if (act !== 'acePick') trySeenPick();
    var r = save.run, fresh = !r || r.over || inPrologue(r);
    if (fresh || UI.intro || UI.screen === 'scene' || UI.screen === 'duel' || !UI.stage || !UI.stallsOk) {
      if (fresh) createRun({ ace: tryNewbie(), prologue: false });
      tryReload(act); return false;
    }
    if (UI.screen !== 'night' || E.nextStep(r) !== 'fight') W.__lab.jump(Math.max(1, r.pos | 0));
    return true;
  }
  // 等來客畫面站穩（沒在走位、沒開面板）再做 fn（最多等 10 秒）
  function tryOnNight(fn, n) {
    var r = save.run, ok = r && UI.screen === 'night' && E.nextStep(r) === 'fight' && !UI.going && !qs(':scope > .lb-sheet', UI.panel || D.body);
    if (ok) { setTimeout(fn, 700); return; }
    if ((n | 0) < 40) setTimeout(function () { tryOnNight(fn, (n | 0) + 1); }, 250);
  }
  // 店內背景音樂：直接進店（包包裡的唱片照輪播）＋面板開著看狀態
  function tryBgm() { if (!tryNight('bgm')) return; tryOnNight(function () { tryPanel(true, true); }); }
  // 熟客找你切磋：直接進店再叫一位熟客（③）
  function trySparGo() { if (!tryNight('spar')) return; tryOnNight(function () { trySpar(); }); }
  // 王牌獨立一格：直接開打這一位（＝按「下一位」）
  function tryGo() { UI.skipPre = true; nextGuest(); }      // 試玩面板「直接開打」那幾顆：不停在開打前畫面（v16）
  function tryDuel() { if (!tryNight('duel')) return; tryOnNight(function () { if (UI.screen === 'night') nextGuest(); }); }
  // 老闆第一次來客提示：把「看過」拿掉、重新整理（教學那邊記在記憶體裡的也一起清掉）→ 進店就出
  function tryHint() { if (save.seen) delete save.seen.night; tryReload('hintGo'); }
  // ---- v6 第 2 段（聲望不補滿＋飲料攤、耐聽第 1 位起）
  // 這一趟要算耐聽：舊的一趟（v6 之前開的：沒有 run.wearFrom、還沒到上場制那幾輪）＝改成這一輪起就算（只改這份試玩存檔）
  function tryWearOn(r) {
    if (condK(r)) return;                                             // 片況（2026-12-24）：這一趟沒有聽膩
    if (!E.wearOn(r)) r.wear = {};
    if (E.wearRound && !E.wearRound(r)) r.wearFrom = 1;
  }
  function tryG() { var W0 = (E.wearCfg ? E.wearCfg(C) : C.wear) || {}; return Math.max(1, W0.grooves | 0); }
  // 開局手牌是哪幾張：拷貝存檔照同一個亂數先開一場（startFight 只動拷貝），王牌不算
  function tryHandIds(r) {
    var x = JSON.parse(JSON.stringify(r)), fo = { tutorial: false, apex: !!UI.apex }, res = null, ace = aceIdOf(r);
    x.duel = null; x.duelEnemy = null;
    try { res = E.startFight(x, C, fo); } catch (e) { console.error(e); }
    return res && res.duel && res.duel.p && Array.isArray(res.duel.p.hand) ? res.duel.p.hand.map(function (c) { return c && c.id; }).filter(function (id) { return id && id !== ace; }) : [];
  }
  // 手牌兩張：一張再一次就膩（ear 1＝黃點）、一張聽膩一層（−1）；設完再看一次手牌（上場制那幾輪聽膩的可能被替補頂掉）＝兩張都還在才算好
  function tryWearSet() {
    var r = save.run; if (!r || !(C.wear && C.wear.on)) return false;
    r.duel = null; r.duelEnemy = null;
    if (condK(r)) { var h0 = tryHandIds(r)[0]; if (h0) { tryGr(r, h0, tryLow(r)); persist(); } return !!h0; }   // 片況（2026-12-24）：洗碟機看的是有雜音的那張
    tryWearOn(r); delete r.wearPos;                                   // 這一位第一場＝這場照算（出牌記進耐聽）
    if (save.seen) delete save.seen.wear;                              // 打完聽膩了再看一次老闆那句（C.wear.ui.first 新字）
    var G = tryG(), set = [];
    for (var k = 0; k < 4; k++) {
      set.forEach(function (id) { delete r.wear[id]; });
      var h = tryHandIds(r); if (h.length < 2) return false;
      set = [h[0], h[1]];
      r.wear[h[0]] = { g: G - 1, n: 0 }; r.wear[h[1]] = { g: 0, n: 1 };
      var h2 = tryHandIds(r);
      if (h2.indexOf(h[0]) >= 0 && h2.indexOf(h[1]) >= 0) { persist(); return true; }
    }
    return false;
  }
  // 耐聽：直接開打這一位（手牌一張黃點、一張 −1）；這一位是傳說藏家（進場有一段要點的劇情）＝跳下一位
  function tryWear() {
    if (!tryNight('wear')) return;
    tryOnNight(function go1() {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      if (E.classAt(r.pos) === 'boss') { W.__lab.jump(r.pos + 1); tryOnNight(go1); return; }
      if (!tryWearSet()) { toast(TK('wearFail')); return; }
      toast(TK('wearSet')); tryGo();
    });
  }
  // 到市集（第 minTo 位之前那個；已經在更後面＝這一輪結束那個）：沒有一趟＝開一趟再重新整理接著做（act）；setup(r) 在換好位置、擺攤之前改存檔
  function tryMarket(act, minTo, setup) {
    var r = save.run, fresh = !r || r.over || inPrologue(r);
    if (fresh || UI.intro || UI.screen === 'scene' || !UI.stage || !UI.stallsOk) {
      if (fresh) createRun({ ace: tryNewbie(), prologue: false });
      tryReload(act); return null;
    }
    leaveDuel(); UI.ending = null; closeModal();
    E.jumpTo(r, C, r.idx === 0 && r.pos >= minTo ? r.pos : Math.max(minTo, (r.round | 0) * 5 + 1));
    var info = setup ? setup(r) : null;
    if (E.stallSession) E.stallSession(r, C);
    var p = r.pending;
    if (!p || p.type !== 'stall') { persist(); go('night'); toast(TK('digFail')); return null; }
    save.prologueDone = true; persist(); go('night');
    return { p: p, info: info };
  }
  // 飲料攤（聲望沒滿）：第 2 個市集起（一排三杯那版；第一個市集只有冬瓜茶）；聲望＝上限−(冬瓜茶回的＋1)（杯子寫 +7、喝完還差 1）、包包一張聽膩（冬瓜茶會洗它）、錢夠再點一杯
  function tryDrink() {
    var m = tryMarket('drink', 11, function (r) {
      var T = (((E.fairCfg ? E.fairCfg(C) : null) || {}).drinks || {}).tea || {}, ace = aceIdOf(r), id = null;
      tryWearOn(r);
      for (var i = 0; i < r.bag.length && !id; i++) if (r.bag[i] !== ace && card(r.bag[i])) id = r.bag[i];
      if (id && !condK(r)) r.wear[id] = { g: 2, n: 1 };
      r.hp = Math.max(1, r.maxHp - Math.max(1, (T.hp | 0) + 1));
      r.money = Math.max(r.money | 0, 3000);
    });
    if (!m) return;
    var p = m.p, r = save.run;
    if (p.mode === 'market' && Array.isArray(p.tiles) && p.tiles.indexOf('snack') < 0) { p.tiles[p.tiles.length - 1] = 'snack'; persist(); go('night'); }   // 飲料攤沒擺（C.repWear 關掉）＝換最後一格
    toast(TK('drinkGo', { hp: r.hp, max: r.maxHp }));
  }
  // 聲望沒滿的來客畫面：等開打的這位是一般客人（不是＝跳到下一輪第 1 位），聲望 −5
  function tryHp() {
    if (!tryNight('hp')) return;
    tryOnNight(function () {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      if (E.classAt(r.pos) !== 'normal') { W.__lab.jump(((r.round | 0) * 5) + 1); r = save.run; }
      r.hp = Math.max(1, r.maxHp - 5); persist(); go('night');
      toast(TK('hpGo', { hp: r.hp, max: r.maxHp }));
    });
  }
  // 換輪回耐聽：跳到下一輪起點的市集；換輪前包包三張設 再一次就膩／聽膩 −1／整輪沒出（rested），照 engine 換輪那一步（luNewRound）算 → 面板寫三行「前 → 後」
  function tryWearWord(w) {
    if (w.n > 0) return TK('wWorn', { n: w.n });
    if (w.left === 1) return TK('wAlmost');
    return w.used ? TK('wLeft', { n: w.left, max: w.G }) : TK('wFull');
  }
  function tryBack() {
    var m = tryMarket('back', 6, function (r) {
      var ace = aceIdOf(r), ids = r.bag.filter(function (id) { return id !== ace && card(id); }).slice(0, 3), G = tryG();
      if (ids.length < 3 || !E.luNewRound) return null;
      tryWearOn(r);
      r.wear = {};
      r.wear[ids[0]] = { g: G - 1, n: 0 }; r.wear[ids[1]] = { g: 1, n: 1 }; r.wear[ids[2]] = { g: Math.min(G - 1, 2), n: 0 };
      var before = ids.map(function (id) { return wearOf(r, id); });
      r.rested = [ids[2]];                                              // 第三張這一輪都沒出過（坐板凳）
      E.luNewRound(r, C);
      return ids.map(function (id, i) {
        return TK('backLine', { album: card(id).album, a: tryWearWord(before[i]) + (i === 2 ? TK('wRest') : ''), b: tryWearWord(wearOf(r, id)) });
      });
    });
    if (!m || !m.info) return;
    persist(); go('night');
    tryPanel(true, false, [TK('backHd')].concat(m.info));
  }
  // 片況（2026-12-24）：試玩鈕直接塞進背包的唱片補上片況（老闆送的＝全新）；拿掉的一起清掉
  function tryBagFix(r) { if (!cdOn(r)) return; r.bag.forEach(function (id) { if (!r.cond.c[id]) r.cond.c[id] = { h: r.cond.k.start.own, w: 0 }; }); E.fixCond(r, C); }
  // 規則卡：直接打開（聲望、耐聽、上場那幾段照新規則）
  function tryRules() { closeModal(); openRules(); }
  // 店主 12-01「未來有些天賦能多拿牌…六張就擠一點、四張就鬆一點」：這一趟手牌 6→7→5 張（run.handPlus；包包不夠就從各派送的牌補），直接開打看排法
  function tryHands() {
    if (!tryNight('hands')) return;
    tryOnNight(function go1() {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      if (E.classAt(r.pos) === 'boss') { W.__lab.jump(r.pos + 1); tryOnNight(go1); return; }
      if (E.luRound && E.luRound(r) && E.lineupOn && E.lineupOn(r)) { toast(TK('handsLu')); return; }
      var cur = r.handPlus | 0, next = cur === 0 ? 1 : cur === 1 ? 2 : 0;
      if (next) r.handPlus = next; else delete r.handPlus;
      var want = 5 + next, pool = [];
      Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { if (r.bag.indexOf(id) < 0 && pool.indexOf(id) < 0) pool.push(id); }); });
      while (r.bag.length < want && pool.length) r.bag.push(pool.shift());
      tryBagFix(r);
      r.duel = null; r.duelEnemy = null; persist();
      toast(TK('handsGo').replace('{n}', String(want))); tryGo();
    });
  }
  // ---- v6 第 3 段（王牌＝輔助牌出貨）
  // 挑王牌：第 1 位開打前＝老闆那句＋挑王牌面板（save.seen.apexPick 拿掉、照真的路走 apexIntroOnNight）
  //   這一趟打過第 1 位（換不了王牌）＝開新的一趟（試玩：這一趟丟掉、不記成一趟）；先記看過＝重新整理後來客畫面不自己跳，由這裡照真的路叫出來（不會跳兩次）
  function tryAcePick() {
    if (!assistShip()) { toast(TK('aceOff')); return; }
    trySeenPick();
    var r0 = save.run;
    if (r0 && !r0.over && !inPrologue(r0) && !E.canSwitchAce(r0, C)) { leaveDuel(); UI.ending = null; save.run = null; }
    if (!tryNight('acePick')) return;
    tryOnNight(function () {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      if (!E.canSwitchAce(r, C)) { toast(TK('aceAsFail')); return; }
      if (save.seen) delete save.seen.apexPick;
      // 照真的路：來客畫面重畫＝apexIntroOnNight 先出、這一次其他提示（第一次來客、流派還鎖著、想換王牌）不排
      //   （主線 12-01：原本直接叫面板，進店時已排好的老闆教學泡泡／吐司會疊在挑王牌面板上）
      UI.keepP = true; go('night');
      if (!(save.seen && save.seen.apexPick) && save.run === r && UI.screen === 'night') apexSwapFlow(false);
    });
  }
  // 試玩鈕 1–7 共用：不跳挑王牌面板（save.seen.apexPick 記看過；要看面板按「挑王牌」）
  function trySeenPick() { if (!save.seen) save.seen = {}; save.seen.apexPick = true; }
  // 出貨的 debuff 王牌（照 C.assist.abil 的順序：Exodus 封色、高柳 拿一張、Kollaps 拿兩張）；要在出貨名單裡（沒出貨的 abilLab 不列）
  function tryDbIds() {
    var S = SX(); if (!S) return [];
    return Object.keys(S.abil || {}).filter(function (id) { var t = (card(id) || {}).tier; return !!t && apexPickOk(t, id); });
  }
  // 這一趟的王牌換成 id（只改這份試玩存檔）：同一派＝只換 run.aceId；別派＝第 1 位開打前照真的換派（engine switchAce；那派還鎖著＝這一趟先算解鎖，唱片櫃不動）；
  //   打過第 1 位＝直接改這一趟帶的派（送的牌不動；這一輪藏家剛好是那派＝重抽、藏家帶的那張照 engine 重算）
  function tryAceAs(r, id) {
    var t = (card(id) || {}).tier;
    if (!r || !t || !apexPickOk(t, id)) return false;
    if (r.ace === t) { r.aceId = id; return aceIdOf(r) === id; }
    if (r.unlock && Array.isArray(r.unlock.tiers) && r.unlock.tiers.indexOf(t) < 0) r.unlock.tiers.push(t);
    var res = null;
    if (E.canSwitchAce(r, C)) { try { res = E.switchAce(r, C, t, Object.assign({ aceId: id }, facTalFor(r, t))); } catch (e) { console.error(e); } }
    if (!res || !res.ok) {
      r.ace = t; r.aceId = id;
      if (r.bossAce === t && E.bossAceFor) r.bossAce = E.bossAceFor(r.seedKey, r.runNo, t);
      if (r.unlock && E.bossCardFor) r.bossCard = E.bossCardFor(r, C);
    }
    return aceIdOf(r) === id;
  }
  // 只會回聲望的王牌（OK Computer）聲望滿的時候發動不了（engine canApex）：聲望先扣 3（回 true＝有扣）
  function tryHealRoom(r, id) {
    var A = null; try { A = E.abilityOf(C, id, runAceLv(r, id)); } catch (_) {}
    if (!A || A.op !== 'heal' || r.hp < r.maxHp) return false;
    r.hp = Math.max(1, r.maxHp - 3); return true;
  }
  // 來客畫面站穩、這一位不是傳說藏家（進場有一段要點的劇情＝跳下一位）→ fn(r)；act＝沒有一趟／正在演東西時重新整理後接著做哪一件
  function tryFightWith(act, fn) {
    trySeenPick();
    if (!tryNight(act)) return;
    tryOnNight(function go1() {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      if (E.classAt(r.pos) === 'boss') { W.__lab.jump(r.pos + 1); tryOnNight(go1); return; }
      fn(r);
    });
  }
  // 輔助牌：直接開打（王牌換回這派預設那張＝名單第 1 張：OK Computer／Zodiac／Rallizes）；手牌＋右邊王牌格，點它就發動
  function tryAssist() {
    if (!assistShip()) { toast(TK('aceOff')); return; }
    tryFightWith('assist', function (r) {
      var id = aceDefault(r.ace);
      if (!tryAceAs(r, id)) { toast(TK('aceAsFail')); return; }
      var hp = tryHealRoom(r, id);
      r.duel = null; r.duelEnemy = null; persist();
      toast(hp ? TK('assistHp', { album: (card(id) || {}).album || '' }) : TK('assistGo', { album: (card(id) || {}).album || '' }), 'long');
      tryGo();
    });
  }
  // debuff 王牌（第 k 張）：王牌格就是那張 → 直接開打；發動就看得到（封色＝提示框上緣的章、下一手他出不了那色；拿牌＝「他還有 N 張」少掉、被拿掉的封面蓋章）
  function tryDb(k) {
    if (!assistShip()) { toast(TK('aceOff')); return; }
    var id = tryDbIds()[k | 0]; if (!id) { toast(TK('aceAsFail')); return; }
    tryFightWith('db' + (k | 0), function (r) {
      if (!tryAceAs(r, id)) { toast(TK('aceAsFail')); return; }
      r.duel = null; r.duelEnemy = null; persist();
      var A = E.abilityOf(C, id, runAceLv(r, id)) || {};
      toast(TK('dbGo', { album: (card(id) || {}).album || '', name: A.name || '' }), 'long');
      tryGo();
    });
  }
  // 試玩：開打換一張（樂歷 Lv 3 的獎勵；不管現在幾級，這一趟直接給）→ 背包至少 8 張（換得到東西）→ 直接開打
  function trySwap() {
    tryFightWith('swap', function (r) {
      if (!dkOn(r)) { toast(TK('aceAsFail')); return; }
      r.tableSwap = 1;
      Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { if (r.bag.length < 8 && r.bag.indexOf(id) < 0) r.bag.push(id); }); });
      tryBagFix(r); r.duel = null; r.duelEnemy = null; persist();
      toast(dkU('trySwapGo'), 'long');
      tryGo();
    });
  }
  // ---- 片況（2026-12-24；字在 content C.cond.ui.try）：排在最上面四顆。手上那一趟沒有片況（舊的一趟）＝開新的一趟來試
  //   這幾顆會動背包裡唱片的片況、也真的會壞一張：第一次按之前先把自己那一趟抄一份（動過的那一趟記 r.tryc＝不是自己的），按過就多一顆「回到原本那一趟」
  function tryCondNew() { var K = W.DipLabCond; return !!K && K.live() && dkOn(null) && QS.cond !== '0'; }                  // 現在新開一趟會不會有片況（?v9=0、?cond=0＝不會）
  function tryCondOn() { var r = save.run; return r && !r.over && !inPrologue(r) ? !!condK(r) : tryCondNew(); }              // 手上這一趟（還沒有＝新開的那一趟）有沒有片況
  function tryCondMine(x) {                                          // 自己那一趟：沒給＝讀、null＝清掉、給一趟＝抄起來
    var k = TRY_SS + '.run', LS = W.localStorage, o = null; try { if (x === undefined) { o = JSON.parse(LS.getItem(k) || 'null'); return o && typeof o === 'object' && Array.isArray(o.bag) ? o : null; } if (x) LS.setItem(k, JSON.stringify(x)); else LS.removeItem(k); } catch (_) {}
    return null;
  }
  function tryGr(r, id, i, w) { r.tryc = 1; r.cond.c[id] = { h: r.cond.k.grades[i].at, w: w | 0 }; }                                     // 這張改成第 i 級（照這一趟快照的門檻，不寫死）、洗過 w 次
  function tryLow(r) { return Math.max(0, r.cond.k.grades.findIndex(function (g) { return g.star > 0; })); }                 // 第一個有雜音的等級（VG）
  function tryBest(r, L) { var pk = function (id) { var c = card(id) || {}; return Math.max(c.c | 0, c.o | 0, c.h | 0) * 100 + (c.c | 0) + (c.o | 0) + (c.h | 0); }; return L.slice().sort(function (a, b) { return pk(b) - pk(a); }); }   // 星數高的在前
  function tryWashSet(r, L0) {                                         // 洗片那一套：剛好三張有雜音——快壞的、洗過一次的、沒洗過的；錢至少夠洗兩張。回排好的背包（第一張＝快壞那張）
    var T = r.cond.k.grades, low = tryLow(r), L = L0 || tryBest(r, r.bag);
    r.bag.forEach(function (id) { if (E.condOf(r, id).star > 0) tryGr(r, id, Math.max(0, low - 1)); });
    [[T.length - 1, 0], [low, 1], [low, 0]].forEach(function (x, i) { if (L[i]) tryGr(r, L[i], x[0], x[1]); });
    r.money = Math.max(r.money | 0, 2 * r.cond.k.price); persist(); return L;
  }
  function trySayAfter(r, text) {
    var seen = false, n = 0, q = 0;
    (function go() {
      if (save.run !== r || ++n > 1200) return;                              // 換了一趟、五分鐘都沒開打＝不出了
      var on = UI.screen === 'duel' && r.duel, w = on && qs('.ds-say.wait'); if (w) seen = true;
      if (on && qs('#tutTip .tut-tip')) return;                              // 老闆的小提示先講了（第一次看到 FAIR 那句是同一件事），不用再講一次
      q = on && !w ? q + 1 : 0; if (q > 3 && (seen || n > 24)) { toast(text, 'keep long'); return; }   // 泡泡點掉後靜一秒再出（小提示就在這一秒裡出來）
      setTimeout(go, 250);
    })();
  }
  // ---- v15 結算三顆（C.v15.ui.try；打贏一位、打贏傳說藏家、一趟結束）：按了重新整理，直接開到那一頁。
  //   每次都種新的一趟（r.tryc）：引擎在背後一位一位真的打過去（獎勵、升級、市集照自動玩的選法；聲望快沒了就補一點，免得半路輸掉）——背包、片況、今晚的唱片、最得意的一手都是真的打出來的，不是寫死的假資料。
  //   自己那一趟先抄起來、按「回到原本那一趟」回去（跟片況那幾顆共用 tryCondMine）。畫那一頁時會記的帳（最遠、樂歷、唱片櫃、藏家送的那張、老闆講過第幾句）畫好就還原：試玩不動真的紀錄
  var S15KEEP = ['shelf', 'career', 'best', 'runs', 'trial', 'seen', 'chestDry', 'aceXp', 'relics', 'lexpBank', 'wcLog', 'plant'];
  function TR15(k) { var U = ((C.v15 || {}).ui || {}).try || {}, t = U[k.split('.')[1]]; return typeof t === 'string' ? t : ''; }      // k 照 content 的整條寫（'try.sec'），check-content 才對得到
  function try15Has() { return !!TR15('try.sec') && tryCondNew() && V15Q !== '0' && typeof E.v15Live === 'function' && E.v15Live(C) && !!UI.settleOk && !!EP() && flowT('end'); }
  // 打一場（不出畫面）：他的聲望先打六折（背包很普通也打得贏、唱片不會全打壞；還是打不完就再折一次），先照新手的打法；那一手沒占到便宜（lose＝第 3 手起）就把每一手都先試一遍，挑最有利（最吃虧）的。打完的對決留在 r.duel；打成另一種結果＝null
  function try15Duel(r, lose, cut) {
    var K = cut || 0.6, res = E.startFight(r, C, { tutorial: false, apex: !!UI.apex }), d = res && r.duel, g = 0;
    var after = function (a) { var x = JSON.parse(JSON.stringify(d)); try { E.resolveTurn(x, a); } catch (_) { return null; } return x; };
    if (d && !lose) d.e.hp = d.e.max = Math.max(3, Math.round(d.e.max * K));
    while (d && !d.over && g++ < 40) {
      if (lose) d.e.hp = Math.max(d.e.hp, 6); else d.p.hp = Math.max(d.p.hp, 7);
      var act = E.policies.novice(d), x = after(act), top = null, e0 = d.e.hp, p0 = d.p.hp;
      if (lose ? g > 2 || !x || x.over : !x || (x.over && !x.over.win) || x.e.hp >= e0) E.legalActions(d).forEach(function (a) {
        var y = after(a), v; if (!y || (y.over && !!y.over.win === !!lose)) return;
        v = (e0 - y.e.hp) - (p0 - y.p.hp); if (lose) v = -v; if (y.over) v += 50; if (top === null || v > top) { top = v; act = a; } });
      E.resolveTurn(d, act);
    }
    if (d && d.over && !!d.over.win === !lose) return d;
    r.duel = null; r.duelEnemy = null;
    return !lose && K > 0.2 ? try15Duel(r, lose, K / 2) : null;
  }
  // 一路打到第 pos 位門口（那一位還沒打）；哪一步走不下去就跳到下一位接著打
  function try15To(r, pos) {
    for (var g = 0; g < 400 && r.pos <= pos && !r.over; g++) {
      if (E.nextStep(r) === 'fight') {
        if (r.pos === pos) return true;
        var d = try15Duel(r), b = { pos: r.pos | 0, round: r.round | 0 }, out = d && E.finishFight(r, C, d); if (!out || out.error) { E.jumpTo(r, C, r.pos + 1); continue; }
        tally15(r, d, out, b, null, null, false); delete r.tally; proudNote(r, d); if (condK(r)) E.condSeen(r, 'broke');
      } else {
        var ch = E.runPolicy(r, C), res = ch && E.choose(r, C, ch); if (!res || !res.ok) res = E.choose(r, C, { type: 'skip' });
        if (!res || !res.ok) { E.jumpTo(r, C, r.pos + 1); continue; }
        (res.effects || []).forEach(function (f) { if (f.gainCard) gotCard(r, f.gainCard); });
      }
    }
    E.jumpTo(r, C, pos); return false;
  }
  // ---- v16 四顆（C.v16.ui.try；開打前畫面、店裡的「！」、頂點名盤、鑑定攤）：跟結算那三顆同一種做法——自己那一趟先抄起來，種新的一趟（r.tryc）真的打到那裡；店裡的「！」站在來客畫面就直接換下兩件，不重新整理
  var TRY16_EV = [['sell', 'cat'], ['call', 'corner'], ['swap', 'odd'], ['skip', 'slip'], ['song', 'quiz']];
  function TR16(k) { var U = ((C.v16 || {}).ui || {}).try || {}, t = U[k.split('.')[1]]; return typeof t === 'string' ? t : ''; }
  function try16Has() { return !!TR16('try.sec') && try15Has() && V16Q !== '0' && !!(E.v16Cfg && E.v16Cfg(C)) && !!PR() && !!EV(); }
  function tryEv16(r) { E.evPut(r, C, TRY16_EV[tryCnt('ev16', 1) % TRY16_EV.length], 'try' + tryCnt('ev16')); if (r.hp > r.maxHp - 6) r.hp = Math.max(1, r.maxHp - 6); r.money = Math.max(r.money | 0, 6000); persist(); }
  function tryS16(k, again) {
    var r = save.run;
    if (!again) {
      if (k === 'ev' && r && !r.over && r.tryc && UI.screen === 'night' && !UI.going && E.nextStep(r) === 'fight' && v16r(r, 'ev')) { tryEv16(r); return go('night'); }
      if (r && !r.over && !inPrologue(r) && !r.tryc) tryCondMine(r);
      if (r && r.over) endKeep(r);
      leaveDuel(); UI.ending = null; UI.auto = null; save.run = null; return tryReload('s16:' + k);
    }
    trySeenPick(); save.seen.night = true;
    r = createRun({ ace: tryNewbie(), prologue: false }); delete r.carryAsk; r.tryc = 1;
    if (E.canBargainPick(r)) { var ch = E.bargainPolicy(r, C), res = E.choose(r, C, ch); if (res && res.ok) res.effects.forEach(function (x) { if (x.gainCard) gotCard(r, x.gainCard); }); }
    var keep = {}; S15KEEP.forEach(function (x) { keep[x] = JSON.stringify(save[x]); });
    try {
      try15To(r, k === 'ap' ? 10 : 7);
      if (k === 'ap') { E.jumpTo(r, C, 11); E.stallSession(r, C); var p = r.pending; if (p && Array.isArray(p.tiles) && p.tiles.indexOf('fortune') < 0) p.tiles[p.tiles.length - 1] = 'fortune'; r.money = Math.max(r.money | 0, 5000); }
      else if (k === 'ev') tryEv16(r);
      else r.hp = r.maxHp;
      if (k === 'wall') r.money = 42000;
      if (condK(r)) { r.cond.news = []; r.bag.forEach(function (id) { if (E.condOf(r, id).star > 0) tryGr(r, id, Math.max(0, tryLow(r) - 1)); }); }   // 一路打過來壞掉、快壞的那些通知跟這裡要看的無關
    } catch (e) { console.error(e); }
    S15KEEP.forEach(function (x) { if (x === 'seen') return; if (keep[x] === undefined) delete save[x]; else save[x] = JSON.parse(keep[x]); });
    save.prologueDone = true; persist(); go('night');
    if (k === 'pre') tryOnNight(function () { if (UI.screen === 'night' && save.run === r) nextGuest(); });
    else if (k === 'wall') tryOnNight(function () { if (UI.screen === 'night' && save.run === r && econ() && econ().openBin) econ().openBin('picks'); });
    else if (k === 'ap') later(function () { var b = UI.screen === 'night' && save.run === r && qs('.st-mt[data-k=fortune]'); if (!b) return; b.click(); later(function () { var a = D.activeElement; if (a && a !== D.body && a.blur) a.blur(); }, 60); }, 1500);
  }
  var TRY17_SUP = [['tea', 'copy'], ['pocket', 'sleeve'], ['poster', 'review'], ['borrow', 'polish'], ['reissue', 'give'], ['decor', 'rescue']];
  var TRY17_K = ['sup', 'stay', 'lock', 'tri', 'cat', 'spin', 'dj'];
  function TR17(k) { var t = V17U('try.' + k); return typeof t === 'string' ? t : ''; }
  function try17Has() { return !!TR17('sec') && try16Has() && V17Q !== '0' && !!(E.v17Cfg && E.v17Cfg(C)) && !!EV7(); }
  // 試玩：v18 標籤、移除標籤、配件（走 v17 那條路：回到店裡那一趟）
  function try18Has() { return try17Has() && V18Q !== '0' && !!(E.v18Cfg && E.v18Cfg(C)); }
  function tryPut18(r, k) {
    var N = E.TAG_KINDS.slice(3).concat(['first', 'mint', 'sign']), n = k === 'gear' ? 0 : tryCnt('tag18', 1), B = r.bag.filter(function (id) { var c = card(id); return c && !c.tier && !(E.wallIs && E.wallIs(r, id)); });
    r.money = Math.max(r.money | 0, 9000); if (r.hp < r.maxHp - 6) r.hp = r.maxHp - 6;
    if (k !== 'gear') { r.tag = {}; B.slice(0, 6).forEach(function (id, i) { r.tag[id] = N[(n * 6 + i) % N.length]; }); }
    else { var L = C.v18.gear.add.concat(['tube']), g = tryCnt('gear18', 1); tryGearPut(r, [0, 1, 2].map(function (i) { return L[(g * 3 + i) % L.length]; })); }
    persist();
  }
  function tryOpen18(r, k) {
    tryOnNight(function () { if (UI.screen !== 'night' || save.run !== r || UI.going) return; if (k === 'strip') econCall('openStrip'); else if (k === 'gear') relicSheet(r); else bagSheet(r); });
  }
  function tryPut17(r, k) {
    if (/^18/.test(k)) return tryPut18(r, k.slice(2));
    if (/^21/.test(k)) { r.money = Math.max(r.money | 0, 9000); if (r.hp > r.maxHp - 6) r.hp = Math.max(1, r.maxHp - 6); delete r.sg21; delete r.bn21; delete r.cp21; if (r.nx17) delete r.nx17.sg; r.ev16 = { pos: r.pos, L: [], h: [] }; E.supPut(r, C, []); persist(); return; }
    if (r.hp > r.maxHp - 6) r.hp = Math.max(1, r.maxHp - 6); r.money = Math.max(r.money | 0, 9000); delete r.ask; r.ev16 = { pos: r.pos, L: [], h: [] }; delete r.ui17;
    if (k === 'sup') {
      var L = TRY17_SUP[tryCnt('sup17', 1) % TRY17_SUP.length];
      if (L.indexOf('rescue') >= 0 && condK(r)) { var x = r.bag.filter(function (id) { var c = card(id); return c && !c.tier && id !== r.aceId; }).slice(-1)[0]; if (x && r.bag.length > 6) { r.bag.splice(r.bag.indexOf(x), 1); delete r.cond.c[x]; r.cond.lost = (r.cond.lost || []).concat([{ id: x, pos: r.pos - 1, pk: E.peak(card(x)), pw: E.peak(card(x)) }]); } }
      E.supPut(r, C, L);
    } else if (k === 'spin' || k === 'dj') { E.supPut(r, C, []); E.evPut(r, C, [k], 'try17' + k + tryCnt('ev17', 1)); }
    else {
      E.supPut(r, C, []);
      if (k === 'tri') {   // 背包湊不到三張一樣星數的：補四張 3 星的進去，不然按了只看到「下次再來」
        delete r.tri17; var q3 = E.triOf(r, C), n3 = tryCnt('tri17', 1);
        if (q3 && !q3.can) Object.keys(C.cards).filter(function (id) { var c = C.cards[id]; return !c.tier && c.coverUrl && r.bag.indexOf(id) < 0 && E.peak(c) === 3; }).slice(n3 * 4 % 200).slice(0, 4).forEach(function (id) { r.bag.push(id); if (r.stats && r.stats.bought) r.stats.bought.push(id); });
      }
      if (k === 'cat') { save.cat17 = Math.min(100, Math.max(28, (save.cat17 | 0) + (r.tryc17 ? 30 : 0))); r.tryc17 = 1; r.cat17 = { n: save.cat17 }; }
      if (k === 'lock' && r.lock17 && r.lock17.id && !r.lock17.open) { E.fixLineup(r, C, { v16: true, v17: true, v18: V18Q == null ? true : V18Q, cat: save.cat17 }); (E.lockOf(r) || { q: [] }).q.forEach(function (q) { if (q && q.id && q.d == null) E.choose(r, C, { type: 'x17', w: 'lock', act: 'saw', id: q.id }); }); }
      E.fixLineup(r, C, { v16: true, v17: true, v18: V18Q == null ? true : V18Q, cat: save.cat17 });
    }
    persist();
  }
  function tryS17(k, again) {
    var r = save.run;
    if (!again) {
      if (r && !r.over && r.tryc && UI.screen === 'night' && !UI.going && E.nextStep(r) === 'fight' && v17r(r, 'sup') && k !== 'lock' && k !== 'stay') { tryPut17(r, k); go('night'); return tryOpen17(r, k); }
      if (r && !r.over && !inPrologue(r) && !r.tryc) tryCondMine(r);
      if (r && r.over) endKeep(r);
      leaveDuel(); UI.ending = null; UI.auto = null; save.run = null; return tryReload('s17:' + k);
    }
    trySeenPick(); save.seen.night = true;
    r = createRun({ ace: tryNewbie(), prologue: false }); delete r.carryAsk; r.tryc = 1;
    if (E.canBargainPick(r)) { var ch = E.bargainPolicy(r, C), res = E.choose(r, C, ch); if (res && res.ok) res.effects.forEach(function (x) { if (x.gainCard) gotCard(r, x.gainCard); }); }
    var keep = {}; S15KEEP.forEach(function (x) { keep[x] = JSON.stringify(save[x]); });
    try {
      try15To(r, k === 'stay' || k === 'lock' ? 9 : 7); tryPut17(r, k);
      if (condK(r)) { r.cond.news = []; r.bag.forEach(function (id) { if (E.condOf(r, id).star > 0) tryGr(r, id, Math.max(0, tryLow(r) - 1)); }); }
    } catch (e) { console.error(e); }
    S15KEEP.forEach(function (x) { if (x === 'seen') return; if (keep[x] === undefined) delete save[x]; else save[x] = JSON.parse(keep[x]); });
    save.prologueDone = true; persist(); go('night'); tryOpen17(r, k);
  }
  // 按哪一顆就直接打開哪一樣（店裡最多冒四顆泡泡，櫃子、換片箱常常排不進去，只回到店裡會找不到）；補給、手下敗將留在店裡讓你自己點
  function tryOpen17(r, k) {
    if (/^18/.test(k)) return tryOpen18(r, k.slice(2));
    if (k === 'sup' || k === 'stay') return;
    tryOnNight(function () {
      if (UI.screen !== 'night' || save.run !== r || UI.going || qs('.lb-sheet', app())) return;
      var e = k === 'spin' || k === 'dj' ? E.evOf(r, C).filter(function (x) { return x.k === k && x.st !== 2; })[0] : null; if ((k === 'spin' || k === 'dj') && !e) return;
      onStageAction(e ? 'ev:' + e.i : /^21/.test(k) ? 'x21:' + k.slice(2) : 'x17:' + k);
      later(function () { var f = D.activeElement; if (f && f !== D.body && f.blur) f.blur(); }, 60);   // 不是手指點開的：✕ 不要框起來
    });
  }
  function tryS15(k, again) {
    var r0 = save.run;
    if (!again) {
      if (r0 && !r0.over && !inPrologue(r0) && !r0.tryc) tryCondMine(r0);
      if (r0 && r0.over) endKeep(r0);
      leaveDuel(); UI.ending = null; UI.auto = null; save.run = null; return tryReload('s15:' + k);
    }
    trySeenPick();
    var r = createRun({ ace: tryNewbie(), prologue: false }), d; delete r.carryAsk; r.tryc = 1;
    if (E.canBargainPick(r)) { var ch = E.bargainPolicy(r, C), res = E.choose(r, C, ch); if (res && res.ok) res.effects.forEach(function (x) { if (x.gainCard) gotCard(r, x.gainCard); }); }
    var keep = {}; S15KEEP.forEach(function (x) { keep[x] = JSON.stringify(save[x]); });
    try {
      try15To(r, k === 'end' ? 12 : k === 'boss' ? 5 : 3);
      if (k === 'end') {
        r.retryLeft = 0; r.plea = 0; d = try15Duel(r, true);
        if (d) { r.lastFight = fightRecap(d); r.lastLoss = lossInfo(d); proudNote(r, d); E.finishFight(r, C, d); }
        r.pending = null; if (!r.over) r.over = 'dead';
        // 升級那張面板也看得到：樂歷先排到差一點升級（畫好就還原）
        if (careerOk()) { var lv = careerLv(); if (lv.need > 0 && lv.into < lv.need - 5) save.career.xp = (+save.career.xp || 0) + lv.need - 5 - lv.into; }
        UI.careerQ = []; go('end');
      } else {
        if (k === 'tally' && r.want15) r.want15 = { pos: r.pos, l: { k: 'more' }, r: { k: 'wash' }, pick: 0, u: [], q: [null, null] };   // 講好「多翻一張」：那一行也看得到
        d = try15Duel(r); if (!d) throw new Error('try15');
        if (k === 'tally' && condK(r)) {                              // 三張要洗：挑這場沒出過的（出過的這場打完還會再降一級），其他都還很新
          var pl = (d.p || {}).plays || {}, L = tryBest(r, r.bag); L = L.filter(function (id) { return !pl[id]; }).concat(L.filter(function (id) { return pl[id]; }));
          tryWashSet(r, L); L.slice(3).forEach(function (id) { tryGr(r, id, 0); });
          r.money = Math.max(r.money | 0, 3 * r.cond.k.price);
        }
        UI.trail.push('duel'); onDuelEnd({ duel: d });                // 跟真的打完一樣：從頭演（重新整理回來才是一次到底）
      }
    } catch (e) { console.error(e); save.run = r; r.duel = null; r.pending = null; resumeRun(); }
    S15KEEP.forEach(function (x) { if (keep[x] === undefined) delete save[x]; else save[x] = JSON.parse(keep[x]); });
    persist();
  }
  function tryCond(k, again) {
    var r0 = save.run, mine = !!r0 && !r0.over && !inPrologue(r0), act = 'cond:' + k;
    if (k === 'mine') {
      if (again) return resumeRun();
      var m = tryCondMine(); if (!m) return;
      leaveDuel(); UI.ending = null; save.run = m; tryCondMine(null); return tryReload(act);
    }
    if (mine && !again && !r0.tryc) tryCondMine(r0);
    if (mine && !condK(r0)) { leaveDuel(); UI.ending = null; save.run = null; }
    // 六種片況、播壞一張：直接開打。台上是哪幾張先照同一個亂數算好（tryHandIds），再把片況寫上去
    if (k === 'grade' || k === 'broke') return tryFightWith(act, function go1(r) {
      var T = r.cond.k.grades, n = T.length, plus = 0;
      if (k === 'grade' && r.pos < 2) { W.__lab.jump(2); tryOnNight(function () { go1(save.run); }); return; }              // 第一次看到貼紙那句，第 2 位起才講
      if (k === 'grade') {
        Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { if (r.bag.length < 8 && r.bag.indexOf(id) < 0) r.bag.push(id); }); });
        tryBagFix(r); plus = Math.max(0, n - E.CFG.handSize - (r.handPlus | 0)); if (plus) r.handPlus = (r.handPlus | 0) + plus;           // 六級都擺得上台：這一場多一張（開打後就拿掉）
      }
      var h = tryHandIds(r);
      if (k === 'grade') {
        T.forEach(function (g, i) { if (h[i]) tryGr(r, h[i], i); });
        if (!r.tag) r.tag = {}; if (h[tryLow(r)]) r.tag[h[tryLow(r)]] = 'first';                                            // 有雜音的那張再帶一個「首版」籤：看貼紙跟籤擺在一起
        ['tip_cond', 'tip_fair', 'condLast', 'condNoise'].forEach(function (x) { delete save.seen[x]; });                    // 老闆那幾句再看一次
      } else { var id = tryBest(r, h)[0]; if (id) tryGr(r, id, n - 1); }
      r.duel = null; r.duelEnemy = null; persist();
      if (k === 'broke') trySayAfter(r, W.DipLabCond.tryTx('brokeGo'));                                                    // 牌桌擺好、客人開場那句點掉才出（馬上出會被收掉；跟那句同時出會疊在一起，兩句都讀不到）
      tryGo();
      if (plus) (function off(t) { if (save.run !== r) return; if (r.duel) { r.handPlus -= plus; if (!(r.handPlus > 0)) delete r.handPlus; persist(); } else if (t < 160) setTimeout(function () { off(t + 1); }, 250); })(0);
    });
    if ((k === 'wash' || k === 'washer') && save.run && !save.run.over && !inPrologue(save.run) && condK(save.run)) { save.run.tryc = 1; tryWashSet(save.run); }   // 回到店裡之前就寫好：老闆第一次講「再出就壞了」的才會是洗片頁上那張
    var X0 = econ(); if (UI.screen === 'night' && X0 && X0.isOpen && X0.isOpen()) { X0.close(); setTimeout(function () { tryCond(k, again); }, 450); return; }   // 抽屜開著：先關、等店裡重畫好再來一次
    if (!tryNight(act)) return;
    tryOnNight(function () {
      var r = save.run; if (!r || UI.screen !== 'night' || !condK(r)) return;
      r.tryc = 1; if (k === 'washer') { tryGearPut(r, ['washer']); if (r.relics.indexOf('washer') < 0) { toast(TK('gearFail')); return; } delete r.cond.fu; toastAfter(TK('gearGo', { name: relicOf('washer').name, how: TK('how_washer') }), 'long'); }   // 洗碟機（relic）：先帶上，免費的張數重算
      if (k === 'wash' || k === 'washer') {
        var A = UI.oSayArgs, nm = '《' + String((card(tryWashSet(r)[0]) || {}).album || '').slice(0, 5);
        if (A && A.el && A.el.isConnected && String(A.text).indexOf('《') >= 0 && String(A.text).indexOf(nm) < 0) stg('say', 'o', null);     // 老闆正講到別張（剛剛那顆鈕擺的）：先收掉，不跟洗片頁打架
        econCall('openWash'); return;
      }
      // 找回來了：這一趟真的壞過就找那張，沒有＝拿一張送的牌當作壞過；這一趟第一次一定找得到 → 到下一輪第 1 位（換輪那一刻引擎去找）
      if (!E.condLost(r).length) {
        var g = null; Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { if (!g && card(id) && r.bag.indexOf(id) < 0) g = id; }); });
        if (g) r.cond.lost.push({ id: g, pos: r.pos, pk: 0, pw: 0 });
      }
      r.cond.got = 0; save.seen.night = true;                         // 第一晚那幾句還沒看過，也先講這句（同 tryAce2）
      E.condLost(r).forEach(function (id) { r.money = Math.max(r.money | 0, E.priceOf(C, id) || 0); });                      // 買得回來
      W.__lab.jump((r.round | 0) * 5 + 1);
    });
  }
  // v10 試玩：六張王牌一張一顆（換上、直接開打）、老闆給第二張（照真的那條路說那句、出那顆吐司）、重看開場教學、從第 1 位重來
  function T10(k, o) { var U = ((C.v9 && C.v9.ace && C.v9.ace.ui) || {}).tryk || {}; return fill(typeof U[k] === 'string' ? U[k] : '', o); }
  function try10Ids() { var L = ace10() ? C.v9.ace.list : null, o = []; if (L) TIERS.forEach(function (t) { (L[t] || []).forEach(function (id) { if (card(id) && apexPickOk(t, id)) o.push(id); }); }); return o; }
  function tryA10(k) {
    var id = try10Ids()[k | 0]; if (!id) { toast(TK('aceAsFail')); return; }
    tryFightWith('a10' + (k | 0), function (r) {
      if (!tryAceAs(r, id)) { toast(TK('aceAsFail')); return; }
      tryHealRoom(r, id);
      r.duel = null; r.duelEnemy = null; persist();
      toast(T10('aceGo', { album: (card(id) || {}).album || '' }), 'long');
      tryGo();
    });
  }
  function tryAce2() {
    if (!tryNight('ace2')) return;
    tryOnNight(function give() {
      // 第一晚那幾句剛好在同一刻跳出來（或正排著要跳）＝先收掉：不然老闆一直等它被點掉，這顆鈕按了像沒反應
      var T0 = TUT(); if (T0 && T0.softOn && T0.softOn('night')) { T0.dismissSoft(); if (T0.softOn('night')) { setTimeout(give, 60); return; } }
      var r = save.run, id = r ? ace2nd(r.ace) : null; if (!r || UI.screen !== 'night' || !id) return;
      if (aceIdOf(r) === id) r.aceId = C.v9.ace.list[r.ace][0];   // 已經帶著第二張＝先換回第一張，才看得到「給」跟「換」
      if (!save.seen.ace2) save.seen.ace2 = {};
      save.seen.ace2[r.ace] = 1; save.seen.ace2Say = r.ace;
      UI.f1 = null; v8s().f1 = {}; save.seen.night = true;         // 試玩面板：這一位已經講過別的、第一晚那幾句還沒看過，也照講（真的遊戲裡一位只講一則，v143 S-11）
      persist();
      UI.keepP = true; go('night');
    });
  }
  // 王牌差一點升級：這一趟帶的那張的立功補到「差 1 次就升下一級」（save.aceXp；已經最高級＝從 Lv1 差 1 次重來）→ 直接開打；這場發動＋打贏＝領獎吐司升級（真的那條路）
  function tryAceNear() {
    if (!assistShip() || !growShow()) { toast(TK('aceOff')); return; }
    tryFightWith('aceNear', function (r) {
      var id = aceIdOf(r), G = aceGrowOf(id), need = (SX().grow && SX().grow.need) || [];
      if (!G || !need.length) { toast(TK('aceOff')); return; }
      var xp = G.max ? (need[0] | 0) - 1 : G.next - 1, X = Object.assign({}, save.aceXp || {});
      if (xp > 0) X[id] = xp; else delete X[id];
      save.aceXp = E.fixAceXp ? E.fixAceXp(C, X) : X;
      E.setAceLv(r, C, id, E.aceLvOf(C, xp));
      tryHealRoom(r, id);
      r.duel = null; r.duelEnemy = null; persist();
      var G2 = aceGrowOf(id) || {};
      toast(TK('aceNearGo', { xp: G2.xp, next: G2.next, n: (G2.lv | 0) + 1 }), 'long');
      tryGo();
    });
  }
  // 王牌直接最高級（Lv3：翻面加成 2）：立功補到最高級那格、run.aceLvs 馬上換 → 吐司同真的升級 → 直接開打（王牌格角標、能力框翻面那行；回聲望型聲望先扣 3 才發動得了）
  function tryAceMax() {
    if (!assistShip() || !growShow()) { toast(TK('aceOff')); return; }
    tryFightWith('aceMax', function (r) {
      var id = aceIdOf(r), G = aceGrowOf(id), need = (SX().grow && SX().grow.need) || [];
      if (!G || !need.length) { toast(TK('aceOff')); return; }
      var was = G.max, top = need[need.length - 1] | 0, X = Object.assign({}, save.aceXp || {});
      if ((X[id] | 0) < top) X[id] = top;
      save.aceXp = E.fixAceXp ? E.fixAceXp(C, X) : X;
      var lv = E.aceLvOf(C, save.aceXp[id] | 0);
      E.setAceLv(r, C, id, lv);
      tryHealRoom(r, id);
      r.duel = null; r.duelEnemy = null; persist();
      var A = (aceGrowOf(id) || {}).ability || {}, nx = A.encore && A.encore.n > 1 ? XU('lvEncN', { n: A.encore.n }) : A.encore ? XU('lvEnc') : '';
      toast(was ? TK('aceLvMax') : XU('lvUp', { album: (card(id) || {}).album || '', n: lv }) + (nx ? '：' + nx : ''), 'gold long');
      tryGo();
    });
  }
  // 開局 5 張：這一趟丟掉（試玩：不記成一趟）→ 當作序章打完、開新的一趟（不打序章；engine newRun 照 giftsOf 送 5 張）→ 重新整理 → 第 1 位直接開打（手牌＝送的 5 張＋右邊王牌）
  function tryGift5() {
    trySeenPick();
    var r = save.run;
    if (r && !r.over && !inPrologue(r)) { leaveDuel(); UI.ending = null; save.run = null; }
    tryNight('gift5Go');
  }
  function tryGift5Go() {
    tryFightWith('gift5Go', function (r) {
      var G = (Array.isArray(r.gifts) ? r.gifts : []).filter(function (id) { return card(id); }), last = card(G[G.length - 1]);
      toast(TK('gift5Go', { n: G.length, album: last ? last.album : '' }), 'long');
      tryGo();
    });
  }
  // ③ 叫一位想切磋的熟客進店（__lab.crowd.enc：他照路人一樣推門進來逛，點他聊天才有切磋）。第一次玩那一趟第 1 位店裡還沒開人流、這一位是傳說藏家（不切磋）＝先跳到下一位
  function trySpar() {
    var r = save.run;
    if (!r || r.over || inPrologue(r) || UI.screen !== 'night' || E.nextStep(r) !== 'fight') { toast(TK('sparWhere')); return; }
    if (!crowdChatOn()) { toast(TK('sparOff')); return; }
    var first = !(save.runs && save.runs.length), from = (C.crowd && C.crowd.firstRunFrom) || 2;
    if (first && r.pos < from) W.__lab.jump(from);
    else if (!guestWaits(r)) W.__lab.jump(r.pos + 1);
    var ks = Object.keys(C.regulars || {}).filter(function (k) { return C.regulars[k] && C.regulars[k].enc && k !== UI.tryWho; });
    var who = ks.length ? pickR(ks) : null, res = who ? W.__lab.crowd.enc(who) : null;
    if (!res) { toast(TK('sparBusy')); return; }
    UI.tryWho = who;
    toast(TK('sparCome', { name: C.regulars[who].name }));
  }
  // ---- v6 第 4 段（熟客冷知識 C.trivia、新發燒配件 C.gear2）
  //   熟客講冷知識：輪流叫一位熟客（小魚→阿凱→大頭→阿芳→老陳→周姐）推門進來站在他愛停的箱子前、直接講一段（UI.tvForce：不算這一趟的上限、不記講過）；
  //   第一次見面保證：拿掉 save.regulars.tv.first 與小魚的 met＝照真的路（第一次點熟客那段）；三種來源：輪 包包／架上（先把一張有冷知識的卡塞進他停那箱）／他自己帶的。
  //   先記看過老闆的第一次來客提示、熟客提示（進店時排好的老闆泡泡不疊在聊天泡泡上）；店裡的人清掉再叫（一定有空位）
  var TRY_TV_WHO = ['xiaoyu', 'akai', 'datou', 'afang', 'laochen', 'zhoujie'], TRY_TV_SRC = ['bag', 'shelf', 'own'];
  function trySeenTv() { if (!save.seen) save.seen = {}; save.seen.night = true; save.seen.crowdIntro = true; save.seen.expertIntro = true; save.seen.lotHint = true; save.seen.lotAll = true; UI.dailyNagged = true; }   // 店內通知（每箱換貨、今日推薦）也先記看過：不跟熟客那段搶舞台上緣
  function tryTvWhere(act, fn) {
    if (!tvOn()) { toast(TK('tvOff')); return; }
    trySeenTv(); trySeenPick();
    if (!tryNight(act)) return;
    tryOnNight(function go1() {
      var r = save.run; if (!r || UI.screen !== 'night') return;
      var first = !(save.runs && save.runs.length), from = (C.crowd && C.crowd.firstRunFrom) || 2;
      if (first && r.pos < from) { W.__lab.jump(from); tryOnNight(go1); return; }   // 第一次玩那一趟第 1 位店裡還沒開人流
      if (!crowdChatOn()) { toast(TK('sparOff')); return; }
      loadTrivia().then(function (j) { if (!j) { toast(TK('tvFail')); return; } fn(r); });
    });
  }
  // who 進店站在他愛停的箱子前（店裡先清空）→ setup(stop) → 點他；回 stop
  function tryTvCall(who, setup, msg) {
    var likes = ((C.regulars[who] || {}).likes || []).filter(function (id) { return id !== 'c-listen'; });
    var stops = []; try { stops = UI.stage.crowdStops() || []; } catch (_) {}
    var st = stops.filter(function (x) { return likes.indexOf(x.id) >= 0 && x.bin; })[0] || stops.filter(function (x) { return x.bin; })[0];
    if (!st) { toast(TK('sparOff')); return; }
    W.__lab.crowd.close(); W.__lab.crowd.clear();
    if (setup) setup(st);
    if (!W.__lab.crowd.spawn(who, st.id, { ms: 90000 })) { toast(TK('sparOff')); return; }
    toast(msg);
    // 吐司（這顆鈕的說明、老闆排著的店內通知）還在就等它收掉才開講：吐司在舞台上緣，熟客站上排時第一泡會被蓋住（試玩棒 390 實測：阿凱那泡被兩則吐司蓋掉）
    var t0 = Date.now(), talk = function () {
      if (UI.screen !== 'night') return;
      if (qs('.lb-toast:not(.out)', app()) && Date.now() - t0 < 6000) { setTimeout(talk, 200); return; }
      W.__lab.crowd.chat(who);
    };
    setTimeout(talk, 700 / speed());
    return st;
  }
  function tryTv() {
    tryTvWhere('tv', function () {
      var who = TRY_TV_WHO[tryCnt('tvK', true) % TRY_TV_WHO.length];
      UI.tvForce = { who: who, src: null };
      tryTvCall(who, null, TK('tvGo', { name: C.regulars[who].name }));
    });
  }
  function tryTvFirst() {
    tryTvWhere('tvFirst', function () {
      var reg = regsOf(); tvReg().first = false; delete reg.met.xiaoyu; UI.tvForce = null; UI.chatDirty = true; persist();
      tryTvCall('xiaoyu', null, TK('tvFirstGo'));
    });
  }
  function tryTvSrc() {
    tryTvWhere('tvSrc', function (r) {
      var src = TRY_TV_SRC[tryCnt('tvS', true) % 3], who = TRY_TV_WHO[tryCnt('tvK', true) % TRY_TV_WHO.length];
      if (src === 'bag') {   // 你包包：這一趟的王牌一定有冷知識（輔助王牌 6 張、序章 Filth 都有）
        var ace = aceIdOf(r); if (!tvItems(ace)) { var any = Object.keys(UI.trivia.c).filter(function (id) { return card(id) && !card(id).tier; })[0]; if (any && r.bag.indexOf(any) < 0) r.bag.push(any); tryBagFix(r); }
      }
      UI.tvForce = { who: who, src: src };
      tryTvCall(who, function (st) {
        if (src !== 'shelf') return;
        var bins = r.shop && r.shop.bins; if (!bins) return;
        var arr = Array.isArray(bins[st.bin]) ? bins[st.bin] : (bins[st.bin] = []);
        // 架上要有一張「還有沒講過的冷知識、而且不在你包包」的（不然跟上一下「包包」講同一張）；沒有就塞一張（先挑這箱的）
        var said = tvReg().said.concat(trySaid()), mine = [aceIdOf(r)].concat(r.bag || []);
        var fresh = function (id) { var c = card(id); return !!c && !c.tier && mine.indexOf(id) < 0 && tvFree(id, said) >= 0; };
        if (!arr.some(fresh)) {
          var pick = Object.keys(UI.trivia.c).filter(function (id) { return fresh(id) && card(id).bin === st.bin; })[0] || Object.keys(UI.trivia.c).filter(fresh)[0];
          if (pick) arr.unshift(pick);
        }
        persist();
      }, TK('tvSrcGo', { src: TK(src === 'bag' ? 'srcBag' : src === 'shelf' ? 'srcShelf' : 'srcOwn'), name: C.regulars[who].name }));
    });
  }
  //   新配件：一件一顆直接開打（放進配件格最前面，滿了擠掉最後一件、不賣）；要條件的先擺好：放大鏡／碳纖維刷＝直接打這一輪菁英；軟木唱盤墊＝手牌換兩張大星；
  //   音響櫃＝配件格補滿三件；洗碟機＝手牌一張聽膩（同第 2 段耐聽那顆）；唱片架＝已算贏 4 位；針壓計＝第 2 位以後
  var TRY_G2_COMBO = [['monitor', 'tube', 'loupe'], ['cabinet', 'rack', 'preamp'], ['cabinet', 'diamond', 'gauge']];
  function tryG2Ids() { return g2On() ? Object.keys(C.relics || {}).filter(function (id) { return C.relics[id] && C.relics[id].g2; }) : []; }
  function tryGearPut(r, ids) {
    var slot = function (id) { return !!(E.isSlotRelic && E.isSlotRelic(C, id)); }, max = (E.CFG && E.CFG.relicMax) || 3;
    // 之前按別顆留下的新配件先拿掉（一顆只看那一件的效果：連按放大鏡→碳纖維刷→真空管，真空管那場不會冒出 −3）；舊配件照留
    var rest = r.relics.filter(function (id) { return !slot(id) && ids.indexOf(id) < 0 && !(relicOf(id) || {}).g2; });
    r.relics = ids.concat(rest).slice(0, Math.max(max, ids.length)).concat(r.relics.filter(slot));
    if (r.relics.filter(function (id) { return !slot(id); }).length > max) r.relics = r.relics.filter(function (id) { return slot(id) || ids.indexOf(id) >= 0; }).slice(0, max);
  }
  function tryElite(r) { for (var p = r.pos; p < r.pos + 5; p++) if (E.classAt(p) === 'elite') { if (p !== r.pos) W.__lab.jump(p); return true; } return false; }
  function tryBigHand(r) {
    var bigs = Object.keys(C.cards).filter(function (id) { var c = C.cards[id]; return c && !c.tier && !c.pool && r.bag.indexOf(id) < 0 && Math.max(c.c | 0, c.o | 0, c.h | 0) >= 5; }).slice(0, 12);
    for (var t = 0; t < 4; t++) {
      var h = tryHandIds(r); if (h.length < 2 || bigs.length < 2) return false;
      [h[0], h[1]].forEach(function (id, i) { var k = r.bag.indexOf(id); if (k >= 0) r.bag[k] = bigs[(t * 2 + i) % bigs.length]; });
      var h2 = tryHandIds(r); if (h2.filter(function (id) { var c = card(id); return c && Math.max(c.c | 0, c.o | 0, c.h | 0) >= 5; }).length >= 2) return true;
    }
    return false;
  }
  function tryGearFight(act, ids, msg, pre) {
    if (!g2On()) { toast(TK('gearOff')); return; }
    tryFightWith(act, function go2(r) {
      if (pre && pre.elite && E.classAt(r.pos) !== 'elite' && tryElite(r)) { tryOnNight(function () { go2(save.run); }); return; }   // 跳到這一輪菁英：等來客畫面站穩再擺
      if (pre && pre.pos2 && r.pos < 2) { W.__lab.jump(2); tryOnNight(function () { go2(save.run); }); return; }
      tryGearPut(r, ids);
      if (pre && pre.fill) { ['dustcover', 'cleaner', 'stylus'].forEach(function (id) { if (r.relics.filter(function (x) { return !(E.isSlotRelic && E.isSlotRelic(C, x)); }).length < ((E.CFG && E.CFG.relicMax) || 3) && r.relics.indexOf(id) < 0) r.relics.push(id); }); }
      if (pre && pre.rack) { r.g2rack = 4; if ((r.g2rackHp | 0) >= 3) { r.maxHp -= r.g2rackHp | 0; r.hp = Math.min(r.hp, r.maxHp); r.g2rackHp = 0; } }
      if (pre && pre.big && !tryBigHand(r)) { toast(TK('gearFail')); return; }
      if (pre && pre.worn && !tryWearSet()) { toast(TK('gearFail')); return; }
      r.duel = null; r.duelEnemy = null; save.relics = keepRel(r); persist();
      if (pre && pre.onGo) pre.onGo();
      toast(msg, 'long');
      tryGo();
    });
  }
  function tryGear(id) {
    var R = relicOf(id); if (!R || !R.g2) { toast(TK('gearOff')); return; }
    if (id === 'washer' && tryCondOn()) { tryCond('washer'); return; }   // 片況的一趟：洗碟機（relic）不在對決裡用，直接開洗片那一頁
    var pre = { loupe: { elite: true }, brush: { elite: true }, mat: { big: true }, cabinet: { fill: true }, washer: { worn: true }, rack: { rack: true }, gauge: { pos2: true } }[id] || null;
    tryGearFight('g2:' + id, [id], TK('gearGo', { name: R.name, how: TK('how_' + id) }), pre);
  }
  function tryGearCombo() {
    var k = tryCnt('g2c'), ids = TRY_G2_COMBO[k % 3];   // 真的開打那一刻才往下數（tryGearFight 的 onGo）
    tryGearFight('g2combo', ids, TK('comboGo', { set: TK(['comboA', 'comboB', 'comboC'][k % 3]), names: ids.map(function (id) { return (relicOf(id) || {}).name || id; }).join('、') }), { elite: ids.indexOf('loupe') >= 0, fill: ids.indexOf('cabinet') >= 0, onGo: function () { tryCnt('g2c', true); } });
  }
  // 配件說明框：新配件 11 件（說明、灰字「削弱對手／有代價」、唱片架進度）一次看；哪個畫面都行
  function tryGearBox() {
    if (!g2On()) { toast(TK('gearOff')); return; }
    var html = '<div class="hd"><h3>' + esc(TK('boxTitle')) + '</h3><button type="button" class="x" data-a="close" aria-label="關閉">✕</button></div><div class="lb-opts">' + tryG2Ids().map(function (id) {
      var x = relicOf(id);
      return '<div class="lb-relic static"><span class="pix">' + relicIcon(id, 30) + g2Dot(id) + '</span><span class="tx"><span class="nm">' + esc(x.name) + '</span><span class="ds">' + esc(x.desc) + '</span>' +
        g2More(id).map(function (t) { return '<span class="g2t">' + esc(t) + '</span>'; }).join('') + '</span></div>';
    }).join('') + '</div>';
    floatSheet(html, 'relics');
  }
  // 菁英獎勵挑一件：直接開打這一輪菁英（配件格滿了先空一格）；打贏＝領獎框（rewardTwo：至少一件新的）
  function tryGearRew() {
    if (!g2On()) { toast(TK('gearOff')); return; }
    tryFightWith('g2rew', function go3(r) {
      if (E.classAt(r.pos) !== 'elite' && tryElite(r)) { tryOnNight(function () { go3(save.run); }); return; }
      if (E.relicFull && E.relicFull(r, C, 'monitor')) { var nx = r.relics.filter(function (id) { return !(E.isSlotRelic && E.isSlotRelic(C, id)); }); r.relics.splice(r.relics.indexOf(nx[nx.length - 1]), 1); save.relics = keepRel(r); }
      r.duel = null; r.duelEnemy = null; persist();
      toast(TK('rewGo'), 'long');
      tryGo();
    });
  }
  // ---- v7「讓對決更好玩」（畫面第四段 l；PLAN §1-l）：面板最上面一段六顆。C.v7 沒有或十一條全關＝這一段不畫。
  //   色背直接開打（新開一趟 v7 → 第 3 位）／第 6 位挑五張上場／帶配件開打（存檔放三件 → 新的一趟 → 帶一件面板）／翻面直接看一次／v7 全關對照（同一個種子、舊規則）／休息 3 手↔2 手。
  //   每一顆都開新的一趟（規則是開這一趟時拍進快照的；試玩：原本那一趟丟掉、不記成一趟），設狀態只走 engine（newRun、bargainPolicy、jumpTo、lineupPolicy、startFight、resolveTurn）。
  //   正在演序章、劇情、對決＝新的一趟先開好存檔、再重新整理接著做（v7go:<哪一顆>）。
  //   休息手數只改記憶體裡的 content（重新整理回到出貨值）：換成 2 手時連 TUNING.md §5c 那一組鍵一起換（rest.n 2、decks.main、decks.off 2、arc.late），規則卡那句的數字跟著快照走。
  var TRY_V7_R2 = { main: [[5, 4, 5], [0, 6, 6]], off: 2, late: { from: 26, atkAdd: 3, atkEvery: 5, feintStep: 0.04, feintMax: 0.4 } };
  var TRY_V7_RELICS = ['boost_c', 'dustcover', 'monitor'];
  function tryV7Has() { var R = C && C.v7 && C.v7.rules; return !!(R && typeof E.v7On === 'function' && Object.keys(R).some(function (k) { return R[k] === true; })); }
  function tryV7RestN() { var V = C.v7; return (V && V.rest && V.rest.n) | 0; }
  // 按了換成幾手：出貨值（3）↔ 2 手那一組；出貨值本來就是 2＝只換 rest.n（2↔3，其他鍵不動）
  function tryV7RestAlt() { var d = UI.v7Def ? UI.v7Def.n : tryV7RestN(), n = tryV7RestN(); return n === d ? (d === 2 ? 3 : 2) : d; }
  // 色背：剛拿的蓋著 ↔ 全亮（12-10 回饋七；C.v7.backs.hide 1／0）。只改記憶體裡的 content（重新整理回到出貨值）；規則是開一趟時拍進快照的，所以換了之後新開的一趟（上面那幾顆）才照新的
  function tryV7HideOn() { var V = C.v7; return !!(V && V.backs && V.backs.hide === 1); }
  function tryV7Hide() {
    var V = C.v7; if (!V || !V.backs) return;
    V.backs.hide = tryV7HideOn() ? 0 : 1;
    tryPanel(true);                                                      // 面板重開：鈕上的字跟著換
  }
  function tryV7Rest() {
    var V = C.v7, cp = function (x) { return x == null ? x : JSON.parse(JSON.stringify(x)); };
    if (!V || !V.rest || !V.decks || !V.arc) return;
    if (!UI.v7Def) UI.v7Def = { n: V.rest.n | 0, main: cp(V.decks.main), off: V.decks.off, late: cp(V.arc.late) };
    var D0 = UI.v7Def, to = tryV7RestAlt(), X = to === D0.n ? D0 : D0.n === 2 ? { n: 3, main: D0.main, off: D0.off, late: D0.late } : { n: 2, main: TRY_V7_R2.main, off: TRY_V7_R2.off, late: TRY_V7_R2.late };
    V.rest.n = X.n; V.decks.main = cp(X.main); V.decks.off = X.off;
    if (X.late == null) delete V.arc.late; else V.arc.late = cp(X.late);
    tryPanel(true);                                                      // 面板重開：鈕上的字跟著換
  }
  // 新開一趟（o.v7：'1'＝照 C.v7、'0'＝全關；o.relics＝先放進存檔的配件；o.carry＝留著帶一件面板；o.seedKey 沒給＝今天的種子＋'~v7'、一律第 1 趟）。特價箱照「幫我挑」先挑好（跟 skipStart 一樣）
  function tryV7Run(o) {
    o = o || {};
    trySeenPick();
    leaveDuel(); UI.ending = null; UI.force = null; UI.nextPlay = null; UI.auto = null; closeModal();
    var tier = tryNewbie();
    save.run = null;
    if (o.relics) save.relics = o.relics.slice(0, 3);
    var r = createRun({ ace: tier, prologue: false, seeds: [], v7: o.v7, seedKey: o.seedKey || (seedKey() + '~v7'), runNo: 1 });   // 種子與趟數固定：色背那一顆與全關對照＝同一批客人
    if (!o.carry) delete r.carryAsk;
    if (E.canBargainPick(r)) {
      var ch = E.bargainPolicy ? E.bargainPolicy(r, C) : null, ids = (ch && Array.isArray(ch.ids)) ? ch.ids : r.shop.bargain.slice(0, E.CFG.bargainPick || 3);
      var res = E.choose(r, C, { type: 'bargainPick', ids: ids.slice() });
      if (res && res.ok) res.effects.forEach(function (x) { if (x.gainCard) gotCard(r, x.gainCard); });
    }
    save.prologueDone = true;
    return r;
  }
  // 翻面那一顆：這一手（d）丟哪一步會翻面（拷貝一份各丟一次，看有沒有 encore 事件）→ {i, attr} | null
  function tryV7FlipAct(d) {
    var acts = [];
    try { acts = E.legalActions(d).filter(function (a) { return !a.ace && !a.apex; }); } catch (_) { acts = []; }
    for (var k = 0; k < acts.length; k++) {
      var d2 = JSON.parse(JSON.stringify(d)), evs = [];
      try { evs = E.resolveTurn(d2, { i: acts[k].i, attr: acts[k].attr }, {}) || []; } catch (_) { evs = []; }
      if (evs.some(function (e) { return e && e.t === 'encore'; })) return { i: acts[k].i, attr: acts[k].attr };
    }
    return null;
  }
  // 翻面那一顆：找一場「第 1 手發動王牌、第 2 手他想抓你（plan.why 'read'）、剋中就翻面」的局面。
  //   換種子開一趟（最多 30 個）→ 王牌換成「看穿他一次」那一張 → 拷貝一份跳到第 2 輪的幾位、照「幫我挑」送上場、聲望先少 2（王牌回聲望要沒滿才發動得了）→
  //   第 1 手每一步各試一次。找到＝真的那一趟照同樣的步驟走到第 2 手（對決存進這一趟，畫面照「打到一半回來」接）。找不到＝null（留著最後開的那一趟）
  function tryV7Flip() {
    var base = seedKey(), fo = { tutorial: false, apex: !!UI.apex }, cp = function (x) { return JSON.parse(JSON.stringify(x)); };
    var setUp = function (r, pos) {
      E.jumpTo(r, C, pos);
      if (r.lineupDue && E.lineupPolicy) { var P = E.lineupPolicy(r, C); if (P) E.choose(r, C, { type: 'lineup', ids: P.ids, bench: P.bench }); }
      r.hp = Math.max(1, (r.maxHp | 0) - 2);
      E.startFight(r, C, fo);
      return r.duel || null;
    };
    for (var i = 0; i < 30; i++) {
      var r = tryV7Run({ v7: '1', seedKey: base + '~f' + i });
      if (!r || !r.v7 || !v7r(r, 'a4') || !UI.apex || typeof E.v7AbilityOf !== 'function') return null;
      var fid = TIERS.map(function (t) { return C.aces[t]; }).filter(function (id) { var A = null; try { A = E.v7AbilityOf(C, id, 1, r.v7); } catch (_) {} return !!(A && A.encore && A.encore.when === 'caught'); })[0];
      if (!fid) return null;
      if (aceIdOf(r) !== fid && !tryAceAs(r, fid)) return null;
      var from = (C.v7.lineupFrom | 0) || 6, list = [from + 1, from + 3, from, from + 2];
      for (var p = 0; p < list.length; p++) {
        var pos = list[p]; if (E.classAt(pos) === 'boss') continue;
        var rc = cp(r), d0 = null;
        try { d0 = setUp(rc, pos); } catch (e) { console.error(e); d0 = null; }
        if (!d0 || !E.canApex(d0)) continue;
        var acts = E.legalActions(d0).filter(function (a) { return !a.ace && !a.apex; });
        for (var k = 0; k < acts.length; k++) {
          var a1 = { i: acts[k].i, attr: acts[k].attr, apex: true }, d1 = cp(d0);
          try { E.resolveTurn(d1, a1, {}); } catch (_) { continue; }
          if (d1.over || !d1.plan || d1.plan.why !== 'read' || !tryV7FlipAct(d1)) continue;
          var d = setUp(r, pos);                                         // 真的那一趟照同樣的步驟走
          if (!d) return null;
          E.resolveTurn(d, a1, {});
          tlog('v7', 'tryFlip', { seed: r.seedKey, pos: pos, n: i });
          return r;
        }
      }
    }
    return null;
  }
  function tryV7(kind) {
    if (kind === 'rest') return tryV7Rest();
    if (kind === 'hide') return tryV7Hide();
    if (!tryV7Has()) return;
    var reload = !!(UI.intro || UI.screen === 'scene' || UI.screen === 'duel' || !UI.stage || !UI.stallsOk), r = null;
    if (kind === 'flip') {
      r = tryV7Flip();
      if (!r) { kind = 'flipNone'; r = save.run; if (r && !r.over && !r.duel) E.jumpTo(r, C, 3); }
    } else {
      r = tryV7Run({ v7: kind === 'off' ? '0' : '1', relics: kind === 'relic' ? TRY_V7_RELICS.filter(relicOf) : null, carry: kind === 'relic' });
      var pos = kind === 'lu' ? Math.max(1, (C.v7.lineupFrom | 0) || 6) : kind === 'relic' ? 1 : kind === 'deck' ? 8 : 3;
      if (r && pos > 1) E.jumpTo(r, C, pos);
      if (r && kind === 'deck') {                                        // 整包輪流：店主舉的例子（包包剛好 10 張：五張在台上、五張在卡池）
        var more = [];
        Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { if (r.bag.indexOf(id) < 0 && more.indexOf(id) < 0) more.push(id); }); });
        while (r.bag.length < 10 && more.length) r.bag.push(more.shift());
        r.bag = r.bag.slice(0, 10); tryBagFix(r);
      }
    }
    if (!r) return;
    persist();
    if (reload) { tryReload('v7go:' + kind); return; }
    tryV7Go(kind);
  }
  // 新的一趟開好了（存檔裡）：色背／全關對照＝來客畫面站穩就開打；第 6 位、帶配件＝停在來客畫面（帶一件面板自己出來）；翻面＝直接接第 2 手、吐司寫這一手丟哪一張
  function tryV7Go(kind) {
    var r = save.run; if (!r || r.over) return;
    UI.ending = null;
    if (kind === 'flip' && r.duel) {
      resumeRun();
      var a2 = tryV7FlipAct(r.duel), v = null;
      try { v = E.view(r.duel); } catch (_) { v = null; }
      var c2 = a2 && v && v.hand ? v.hand[a2.i] : null, cd = c2 ? card(c2.id) : null;
      if (cd) setTimeout(function () { if (UI.screen === 'duel' && save.run === r) toast(V7U('tryFlipGo', { album: '《' + cd.album + '》', attr: ZH[a2.attr] }), 'long'); }, 900);
      return;
    }
    go('night');
    if (kind === 'flipNone') toast(V7U('tryFlipNone'), 'long');
    if (kind === 'backs' || kind === 'off' || kind === 'flipNone' || kind === 'deck') tryOnNight(function () { if (UI.screen === 'night' && save.run === r) tryGo(); });
  }
  // ④ 背景音樂狀態（__lab.bgm 的重點＋fx 現在的音量）：面板開著每秒更新
  function tryBgmLines() {
    var b = W.__lab.bgm(), f = FX(), g = null;
    try { g = f && f.music && f.music._gain ? f.music._gain() : null; } catch (_) {}
    var why = !b.zone ? 'whyZone' : !b.on ? 'whyOff' : b.snd === 'off' ? 'whySound' : b.snd === 'locked' ? 'whyLocked' : b.loading ? 'whyLoad' : 'whyNone';
    var c = card(b.cur || (g && g.curId)), gv = g && typeof g.cur === 'number' ? Math.round(g.cur * 100) / 100 : 0;
    return [bgmSounding() ? TK('bgmOn') : TK('bgmOff', { why: TK(why) }),
      c ? TK('bgmNow', { album: c.artist + '《' + c.album + '》' }) : TK('bgmNone'),
      TK('bgmVol', { name: bgmVolName(), v: bgmVol(), g: gv })];
  }
  function tryBgmShow() {
    var bg = UI.tryPanel && qs('[data-bg]', UI.tryPanel); if (!bg || bg.hidden || bg.classList.contains('info') || !W.__lab) return;
    var h = ''; try { h = tryBgmLines().map(function (s) { return '<div>' + esc(s) + '</div>'; }).join(''); } catch (e) { console.error(e); }
    if (bg.innerHTML !== h) bg.innerHTML = h;
  }
  //   lines＝資訊框改放這幾行（換輪回耐聽的前後對照；不每秒更新背景音樂）。資訊框在標題下面（鈕多了面板會捲，放最下面看不到）
  function tryPanel(open, showBgm, lines) {
    if (UI.tryPanel) { UI.tryPanel.remove(); UI.tryPanel = null; clearInterval(UI.tryIv); UI.tryIv = 0; }
    if (UI.tryChip) UI.tryChip.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) return;
    var btn = function (k) { return '<button type="button" class="lb-btn two wide" data-t="' + k + '">' + esc(TK(k)) + '<span class="sub">' + esc(TK(k + 'Sub')) + '</span></button>'; };
    // debuff 王牌一張一顆（照 C.assist.abil）：鈕＝能力名、小字＝《專輯》能力說明（content 的能力字）
    var dbBtn = function (id, k) { var A = {}; try { A = E.abilityOf(C, id) || {}; } catch (_) {}
      return '<button type="button" class="lb-btn two wide" data-t="db' + k + '">' + esc(TK('db', { name: A.name || '' })) + '<span class="sub">' + esc(TK('dbSub', { album: (card(id) || {}).album || '', text: A.text || '' })) + '</span></button>'; };
    // v6 第 3 段：王牌輔助（出貨模式才有）放最上面；第 2 段、剛改的手牌排法、第 1 段依序往下
    var row10 = function (t, a, b) { return '<button type="button" class="lb-btn two wide" data-t="' + t + '">' + esc(a) + '<span class="sub">' + esc(b) + '</span></button>'; };
    // 片況（2026-12-24）：最上面一段
    var CT = W.DipLabCond, own = !save.run || save.run.over || save.run.tryc ? tryCondMine() : null, s15 = !try15Has() ? '' : '<p class="sec">' + esc(TR15('try.sec')) + '</p>' + ['tally', 'boss', 'end'].map(function (k) { return row10('s15:' + k, TR15('try.' + k), TR15('try.' + k + 'Sub')); }).join('') +
      (own ? row10('cond:mine', CT.tryTx('mine'), CT.tryTx('mineSub', { pos: own.pos })) : '');      // v15 結算三顆排最上面；「回到原本那一趟」只出一顆，跟著最上面這一段
    var s17 = !try17Has() ? '' : '<p class="sec">' + esc(TR17('sec')) + '</p>' + TRY17_K.map(function (k) { return row10('s17:' + k, TR17(k), TR17(k + 'Sub')); }).join('');   // v17 每場之間：排最上面
    var s18 = !try18Has() ? '' : '<p class="sec">' + esc(C.v18.ui.try.sec) + '</p>' + ['tag', 'strip', 'gear'].map(function (k) { return row10('s17:18' + k, C.v18.ui.try[k], C.v18.ui.try[k + 'Sub']); }).join('');
    var s21 = !try17Has() || !(E.v21Cfg ? E.v21Cfg(C) : C.v21) ? '' : '<p class="sec">' + esc(C.v21.ui.try.sec) + '</p>' + ['rack', 'bench', 'caps'].map(function (k) { return row10('s17:21' + k, C.v21.ui.try[k], C.v21.ui.try[k + 'Sub']); }).join('');
    var s16 = !try16Has() ? '' : '<p class="sec">' + esc(TR16('try.sec')) + '</p>' + ['pre', 'ev', 'wall', 'ap'].map(function (k) { return row10('s16:' + k, TR16('try.' + k), TR16('try.' + k + 'Sub')); }).join('');   // v16 四顆排最上面
    if (s15) own = null;
    var sCd = !CT || !(condK(save.run) || tryCondNew()) || !CT.tryTx('sec') ? '' : '<p class="sec">' + esc(CT.tryTx('sec')) + '</p>' +
      ['grade', 'wash', 'broke', 'found'].concat(own ? ['mine'] : []).map(function (k) { return row10('cond:' + k, CT.tryTx(k), CT.tryTx(k + 'Sub', { pos: (own || {}).pos })); }).join('');
    var sSw = !dkOn(null) || !dkU('trySwap') ? '' : '<p class="sec">' + esc(dkU('trySwapSec')) + '</p>' + row10('swap', dkU('trySwap'), dkU('trySwapSub'));
    var s10 = !ace10() ? '' : '<p class="sec">' + esc(T10('sec')) + '</p>' + row10('tut10', T10('tut'), T10('tutSub')) + row10('gift5', T10('one'), T10('oneSub')) +
      try10Ids().map(function (id, k) { var A = E.abilityOf(C, id) || {}; return row10('a10' + k, T10('ace', { album: (card(id) || {}).album || '' }), A.text || ''); }).join('') + row10('ace2', T10('two'), T10('twoSub'));
    var s3 = !assistShip() || ace10() ? '' : '<p class="sec">' + esc(TK('sec3')) + '</p>' + btn('assist') + tryDbIds().map(dbBtn).join('') +
      (growShow() ? ['aceNear', 'aceMax'].map(btn).join('') : '') + ['gift5', 'acePick'].map(btn).join('');
    // v6 第 4 段：熟客冷知識（C.trivia 開著）、新配件一件一顆（C.gear2 開著；字＝配件名、小字＝說明）、三件組合、說明框、菁英獎勵 → 排最上面
    var g2Btn = function (id) { var R = relicOf(id) || {}; return '<button type="button" class="lb-btn two wide" data-t="g2:' + esc(id) + '">' + esc(id === 'washer' && tryCondOn() ? W.DipLabCond.tryTx('gearWash', { name: R.name || id }) : TK('gear', { name: R.name || id })) + '<span class="sub">' + esc(TK('gearSub', { desc: R.desc || '' })) + '</span></button>'; };
    var s4 = !tvOn() && !g2On() ? '' : '<p class="sec">' + esc(TK('sec4')) + '</p>' + (tvOn() ? ['tv', 'tvFirst', 'tvSrc'].map(btn).join('') : '') +
      (g2On() ? tryG2Ids().map(g2Btn).join('') + ['combo', 'box', 'rew'].map(btn).join('') : '');
    // v7（畫面第四段 l）：排最上面。字在 C.v7.ui（tryBacks／tryBacksSub…；休息那一顆的 {n}＝現在幾手、{m}＝按了換成幾手）
    var v7Btn = function (k) { var K = 'try' + k.charAt(0).toUpperCase() + k.slice(1), hd = tryV7HideOn(), o = { n: tryV7RestN(), m: tryV7RestAlt(), now: V7U(hd ? 'tryHideOn' : 'tryHideOff'), to: V7U(hd ? 'tryHideOff' : 'tryHideOn') };
      return '<button type="button" class="lb-btn two wide" data-t="v7_' + k + '">' + esc(V7U(K, o)) + '<span class="sub">' + esc(V7U(K + 'Sub', o)) + '</span></button>'; };
    var dk = dkOn(null), dkBtn = !dk || !dkU('tryDeck') ? '' : '<p class="sec">' + esc(dkU('trySec')) + '</p><button type="button" class="lb-btn two wide" data-t="v7_deck">' + esc(dkU('tryDeck')) + '<span class="sub">' + esc(dkU('tryDeckSub')) + '</span></button>';
    var s7 = !tryV7Has() ? '' : dkBtn + '<p class="sec">' + esc(V7U('trySec')) + '</p>' + ['backs', 'lu', 'relic', 'flip', 'off', 'rest'].filter(function (k) { return !dk || (k !== 'lu' && k !== 'rest'); }).concat(C.v7.rules && C.v7.rules.a1 === true && C.v7.backs ? ['hide'] : []).map(v7Btn).join('');
    var p = el('div', 'lb-try', '<div class="hd"><b>' + esc(TK('title')) + '</b><button type="button" class="x" data-t="x" aria-label="' + esc(TK('close')) + '">✕</button></div>' +
      (errLog().length ? '<div class="bg info"><div><b>出錯紀錄（截圖給我就好）</b></div>' + errLog().map(function (s) { return '<div>' + esc(s) + '</div>'; }).join('') + '</div>' : '') +
      '<div class="bg" data-bg hidden aria-live="polite"></div>' + s21 + s18 + s17 + s16 + s15 + sCd + sSw + s10 + s7 + s4 + s3 +
      '<p class="sec">' + esc(TK('sec2')) + '</p>' + ['wear', 'drink', 'hp', 'back', 'rules'].filter(function (k) { return !tryCondOn() || (k !== 'wear' && k !== 'back'); }).map(btn).join('') +
      '<p class="sec">' + esc(TK('sec0')) + '</p>' + ['hands'].map(btn).join('') +
      '<p class="sec">' + esc(TK('sec1')) + '</p>' + ['bgm', 'spar', 'dig', 'duel', 'hint', 'skip'].map(btn).join('') +
      '<p class="nt">' + esc(TK('note')) + '</p>');
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', TK('title'));
    D.body.appendChild(p); UI.tryPanel = p;
    if (lines && lines.length) { var bx = qs('[data-bg]', p); bx.hidden = false; bx.classList.add('info'); bx.innerHTML = lines.map(function (s) { return '<div>' + esc(s) + '</div>'; }).join(''); }
    else if (showBgm) { qs('[data-bg]', p).hidden = false; setTimeout(tryBgmShow, 0); }
    p.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest && e.target.closest('[data-t]'); if (!b) return;
      var t = b.getAttribute('data-t');
      tryUnlock();
      tryPanel(false);
      if (/^v7_/.test(t)) tryV7(t.slice(3));
      else if (/^cond:/.test(t)) tryCond(t.slice(5)); else if (/^s15:/.test(t)) tryS15(t.slice(4)); else if (/^s16:/.test(t)) tryS16(t.slice(4)); else if (/^s17:/.test(t)) tryS17(t.slice(4));
      else if (/^a10\d$/.test(t)) tryA10(+t.slice(3)); else if (t === 'ace2') tryAce2(); else if (t === 'tut10') replayTutorial(); else if (t === 'swap') trySwap();
      else if (t === 'skip') tryFresh(); else if (t === 'dig') tryDig(); else if (t === 'spar') trySparGo();
      else if (t === 'bgm') tryBgm(); else if (t === 'duel') tryDuel(); else if (t === 'hint') tryHint();
      else if (t === 'wear') tryWear(); else if (t === 'drink') tryDrink(); else if (t === 'hp') tryHp(); else if (t === 'back') tryBack(); else if (t === 'rules') tryRules();
      else if (t === 'hands') tryHands(); else if (t === 'acePick') tryAcePick();
      else if (t === 'assist') tryAssist(); else if (/^db\d$/.test(t)) tryDb(+t.slice(2)); else if (t === 'aceNear') tryAceNear(); else if (t === 'aceMax') tryAceMax(); else if (t === 'gift5') tryGift5();
      else if (t === 'tv') tryTv(); else if (t === 'tvFirst') tryTvFirst(); else if (t === 'tvSrc') tryTvSrc();
      else if (/^g2:/.test(t)) tryGear(t.slice(3)); else if (t === 'combo') tryGearCombo(); else if (t === 'box') tryGearBox(); else if (t === 'rew') tryGearRew();
    });
    if (!(lines && lines.length)) UI.tryIv = setInterval(tryBgmShow, 1000);
  }
  function tryKit() {
    if (!TRY || UI.tryChip) return;
    var chip = el('button', 'lb-try-chip', esc(TK('chip')));
    chip.type = 'button'; chip.setAttribute('aria-label', TK('title')); chip.setAttribute('aria-expanded', 'false');
    chip.addEventListener('click', function (e) { e.stopPropagation(); tryPanel(!UI.tryPanel); });
    D.body.appendChild(chip); UI.tryChip = chip;
    var act = null; try { act = W.sessionStorage.getItem(TRY_SS); W.sessionStorage.removeItem(TRY_SS); } catch (_) {}
    if (act) { D.addEventListener('click', function once() { D.removeEventListener('click', once, true); tryUnlock(); }, true); tryResume(act, 0); }
  }
  // 重新整理之後：標題畫好、舞台與攤位接上了才接著做（最多等 12 秒）；封面與試聽的資料也等一下（最多 6 秒，沒到照開，到了再補）
  function tryResume(act, n) {
    if (UI.screen !== 'title' || !UI.stage || !UI.stallsOk || (n < 30 && C.poolLoaded && !C.mediaReady && !MEDIA.bad)) { if (n < 60) setTimeout(function () { tryResume(act, n + 1); }, 200); return; }
    if (act === 'fresh') toast(TK('skipOk'));
    else if (/^v7go:/.test(act)) tryV7Go(act.slice(5));
    else if (/^cond:/.test(act)) tryCond(act.slice(5), true); else if (/^s15:/.test(act)) tryS15(act.slice(4), true); else if (/^s16:/.test(act)) tryS16(act.slice(4), true); else if (/^s17:/.test(act)) tryS17(act.slice(4), true);
    else if (act === 'dig') tryDig();
    else if (act === 'bgm') tryBgm();
    else if (act === 'spar') trySparGo();
    else if (act === 'duel') tryDuel();
    else if (act === 'hintGo') tryNight('hintGo');
    else if (act === 'wear') tryWear();
    else if (act === 'drink') tryDrink();
    else if (act === 'hp') tryHp();
    else if (act === 'back') tryBack();
    else if (act === 'hands') tryHands();
    else if (act === 'acePick') tryAcePick();
    else if (act === 'assist') tryAssist();
    else if (/^a10\d$/.test(act)) tryA10(+act.slice(3)); else if (act === 'ace2') tryAce2(); else if (act === 'swap') trySwap();
    else if (/^db\d$/.test(act)) tryDb(+act.slice(2));
    else if (act === 'aceNear') tryAceNear();
    else if (act === 'aceMax') tryAceMax();
    else if (act === 'gift5Go') tryGift5Go();
    else if (act === 'tv') tryTv(); else if (act === 'tvFirst') tryTvFirst(); else if (act === 'tvSrc') tryTvSrc();
    else if (/^g2:/.test(act)) tryGear(act.slice(3)); else if (act === 'g2combo') tryGearCombo(); else if (act === 'g2rew') tryGearRew();
  }

  // ======================================================================= boot
  function buildShell() {
    var a = app(); a.innerHTML = '';
    UI.top = el('div', 'lb-top'); UI.top.id = 'top';
    UI.stageHost = el('div', 'lb-stage'); UI.stageHost.id = 'stage';
    UI.panel = el('div', 'lb-panel'); UI.panel.id = 'panel';
    a.appendChild(UI.top); a.appendChild(UI.stageHost); a.appendChild(UI.panel);
    UI.panel.innerHTML = '<div class="lb-boot">推門中……</div>';   // v159：舞台還在載的那一兩秒不要一片白（go() 會清掉）
    bindInfoTaps(UI.panel);
    // V03：面板（與裡面的對白框、包包條）高度一變就重算店景下面要不要接木地板
    try { UI.floorRO = new ResizeObserver(function () { floorSoon(); }); UI.floorRO.observe(UI.panel); } catch (_) {}
    W.addEventListener('resize', floorSoon);
  }
  // V03：高螢幕的序章／尾聲（scene）——店景在寬度上已經是整間店，不能再大；面板照內容高之後下面剩的空白，
  //   改成店裡的木地板往下延伸（舞台變高、對白框與包包條緊接在地板下面），不留一大片白。其他畫面一律不延伸。
  function floorSoon() { if (UI.floorRaf) return; UI.floorRaf = requestAnimationFrame(function () { UI.floorRaf = 0; fitFloor(); }); }
  // 現在真的畫出來的木地板（鏡頭在動、還沒看到店的最下面時是 0；停下來之後 shop 照最後要的那個高畫）：
  //   UI.floorX 跟著它，不跟著「上一次 floorExt 回了什麼」——鏡頭移動中回 0、停下來卻畫了 181 px，floorX 一直是 0，
  //   之後開面板 floorRoom 以為沒地板可讓、換 reward 鏡頭把店頂裁掉，地板又長回來（V5 F4：尾聲撿 Fishmans 那張）
  function floorNow() {
    var sh = UI.stage && UI.stage.shop;
    if (sh && typeof sh.view === 'function') { try { return sh.view().ext || 0; } catch (_) {} }
    return UI.floorX || 0;
  }
  function fitFloor() {
    var st = UI.stage; if (!st || typeof st.floorExt !== 'function') return;
    var cur = UI.floorX = floorNow();
    if (UI.econBusy && UI.screen === 'night' && save && save.run && save.run.v9) return;   // v12（MERGED 40）：新牌桌逛箱子＝地板留著不收（以前先收掉：下面那塊往上跳一截、抽屜上面空一塊黑）；抽屜本來就蓋在它前面，關掉再重算
    // 來客也接（V5-play-4：430×932 錢／包包那行下面空 193 px 白）；抽屜（econ）開著、面板蓋了 sheet 時不接——抽屜上面的空隙照 R2 是舞台黑
    var night = UI.screen === 'night' && !UI.econBusy && !qs(':scope > .lb-sheet', UI.panel || D.body);
    // 領獎前的掉落旁白（只有對白框、面板還沒開）：一樣接地板（審查 #7）
    var drop = UI.screen === 'reward' && !!UI.dropDq && UI.dropDq.parentNode === UI.panel && !qs(':scope > .lb-sheet', UI.panel || D.body);
    if ((UI.screen !== 'scene' && !night && !drop) || !UI.panel) { UI.floorX = 0; st.floorExt(0); return; }   // 要過、還沒畫出來的也收掉（floorExt(0) 已經是 0 就不重畫）
    var p = UI.panel, pr = p.getBoundingClientRect(), free = app().getBoundingClientRect().bottom - pr.top; if (!pr.height && free > 0) return;   // free＝店景下面到畫面底還有多少：鏡頭換成比較高的（v160 night 406 列）、地板還沒收，面板會被擠到 0 高，不能拿面板的高來算
    var cs = getComputedStyle(p), need = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + 10;   // 包包條下面留 10 px
    for (var i = 0; i < p.children.length; i++) {
      var c = p.children[i], cc = getComputedStyle(c);
      if (cc.position === 'absolute' || cc.position === 'fixed' || cc.display === 'none') continue;
      if (UI.floorRO && !c.__floorObs) { try { UI.floorRO.observe(c); c.__floorObs = true; } catch (_) {} }
      need += (night ? naturalH(c) : c.getBoundingClientRect().height) + (parseFloat(cc.marginTop) || 0) + (parseFloat(cc.marginBottom) || 0);   // 來客那塊被面板撐滿：量內容本身
    }
    if (UI.sheetNeed && qs(':scope > .lb-sheet', p)) need = Math.max(need, UI.sheetNeed);   // 面板開著：至少讓出面板要的高（RH-5）
    var want = Math.max(0, Math.floor(cur + (ace10() ? Math.min(pr.height || free, free) : pr.height) - need));
    if (want < 24) want = 0;                         // 一點點的空不值得接地板
    if (Math.abs(want - cur) < 2) return;
    UI.floorX = st.floorExt(want);
  }
  function mountStage() {
    if (!W.DipLabStage || !W.DipLabStage.mount) return Promise.resolve(null);
    return W.DipLabStage.mount(UI.stageHost, {
      shop: 'dip', cards: C.cards, coverBase: './', sprites: labSpr(), player: function () { return save && save.player ? playerAv() : { head: 'neat' }; },
      camera: 'full', screen: 'title', speed: speed, onAction: onStageAction
    }).then(function (st) { if (st) st.sayFit = function () { return !!ace10(); }; return st;   // v143 S-18（新牌桌）：泡泡兩邊都放不下就收窄，整句留在舞台框裡
    }).then(function (st) { UI.stage = st; st.onAction = onStageAction; st.onTapFirst = function (x, y, h) { return !!(UI.dlg && UI.dlg.stageTap && UI.dlg.stageTap(h)) || !!(UI.lvTap && UI.lvTap()) || !!(UI.end15 && UI.end15.tap && UI.end15.tap()); }; st.tapSay = function (id) { var w = !selfGo(); if (w && id === 'o') UI.oWaitAt = Date.now(); return w; }; /* v8.6 Y7：老闆等點那句什麼時候出來的（oSayYoung） */ configTut(); configEcon(); configLoot(); configSettle(); configStalls(); configCrowd(); if (plantOn()) stg('plant', plantNow); /* v9 盆栽養成：那一小盆現在的樣子 */ return st; }, function (e) { console.error(e); UI.stageHost.classList.add('nostage'); configEcon(); configLoot(); configSettle(); configStalls(); return null; });
  }
  // 戰利品列＋寶箱（loot.js，第 C 波 SPEC-C §4.1、§4.2）：交易一律走 doChoose（take／relic／skip），面板、鏡頭、錢跳數字用這裡的
  function configLoot() {
    var X = W.DipLabLoot; if (!X || typeof X.configure !== 'function' || UI.lootOk) return;
    var rectAt = function (x, y) { return { left: x - 20, top: y - 20, width: 40, height: 40 }; };
    try {
      X.configure({ content: C, engine: E,
        run: function () { return save.run; },
        alive: function () { return !!save.run && (UI.screen === 'reward' || (UI.screen === 'night' && encLootPending(save.run))); },   // 切磋的戰利品列在來客畫面（§7.3-8）
        // 面板頂邊的演出層（字幕、錢袋、音符）：掛在 #app、top 釘在舞台下緣（舞台 z 3 壓過面板；鏡頭收放時跟著走），換畫面 cleanup 收掉
        overlay: function (node) {
          app().appendChild(node); UI.decor.push(node);
          var put = function () { if (!node.isConnected) return; var sh = UI.stageHost.getBoundingClientRect(), ar = app().getBoundingClientRect(); node.style.top = Math.round(sh.bottom - ar.top) + 'px'; };
          put(); if (W.ResizeObserver) { var ro = new ResizeObserver(put); ro.observe(UI.stageHost); UI.offs.push(function () { ro.disconnect(); }); }
          return node;
        },
        sheet: function (html, cls) { return sheet(/(^| )enc( |$)/.test(cls || '') ? html : wornHd(encCarryHd(html)), ace10() ? cls + ' p12w' : cls); },   // 第 I 波 I-2：這場聽膩的小字（切磋那列不寫：切磋不耗耐聽）   // 第 I 波翻面：「翻面留到下一位」小字（切磋那列不寫：那場沒有翻面）
        probe: function (html, cls) { var s = el('div', 'lb-sheet ' + (ace10() ? cls + ' p12w' : cls), wornHd(encCarryHd(html))); s.style.visibility = 'hidden'; if (qs('.hd .lt-cnd', s)) qs('.hd', s).classList.add('cn'); UI.panel.appendChild(s); var h = naturalH(s); s.remove(); return h; },   // v15：量這一列要多高（不留在畫面上）
        fit: fitRewardSheet, spot: spotGuard, stuck: function (ago) { return stuck(now() - ago); }, stick: stickNo, board12: function () { return !!ace10(); },                  // v12：「收這張」那排鈕剛亮，跟上一下同一個地方的第一下不算
        after: function (fn, ms) { var t = setTimeout(fn, Math.max(0, ms | 0)); UI.timers.push(t); return t; },   // 換畫面 cleanup 清掉；ms 由 loot.js 自己照速度算
        sfx: function (n, o) { sfx(n, o); },
        say: function (id, t, ms) { stageSay(id, t, id === 'o' ? 'owner' : null, ms); var a = UI.stageHost ? qsa('.ds-say', UI.stageHost) : []; return a.length ? a[a.length - 1] : null; },
        unsay: function (id) { stg('say', id, null); },
        stageRect: function () { return UI.stageHost ? UI.stageHost.getBoundingClientRect() : null; },
        emote: function (id, k, ms) { stg('emote', id, k, ms); },
        toast: toast, cashRise: cashRise, cashAfter: cashAfter, xpRise: xpRise,
        coverHTML: function (c, o) { return coverHTML(c, c && talFav(save.run, c.id) ? Object.assign({}, o, { fav: true }) : o); }, starsHTML: function (c, o) { return starsHTML(c, o); }, relicButtonsHTML: relicButtonsHTML,   // v9 天賦：本命唱片「本」字
        bagText: bagText, bagN: bagN, rewardNote: function () { return hush('notes') ? '' : ace10() ? lootNote10() : SU('rewardNote'); }, lootTitle: function (alt) { return alt && ace10() ? P12U('lootTitle') : ''; },   // v12 P-8：有配件可以改拿＝「挑一樣帶走」
        bagGain: function (id) { try { return E.bagGain ? E.bagGain(save.run, C, id) : 0; } catch (e) { return 0; } },
        take: takeCard, relic: takeRelic, skip: function () { return doChoose({ type: 'skip' }); },
        shelfAdd: shelfAdd, shelfHas: function (id) { return !!(save.shelf && save.shelf[id]); },
        hush: hush,                                                // 提示刪減（2026-12-26）
        seen: function (k) { return !!(save.seen && save.seen[k]); }, markSeen: function (k) { if (!save.seen) save.seen = {}; save.seen[k] = true; persist(); },
        fly: function (c, from, to) { return flyCover(c, from, to, 0).done; },
        coverUrl: function (c) { return flowT('seven') ? coverSrc(c) : ''; },   // v143（新牌桌）：木箱、戰利品列一開面板就先抓封面（loot.js preCovers）；舊牌桌＝''＝不抓
        wallRect: function () { var r = UI.stageHost.getBoundingClientRect(); return rectAt(r.left + r.width / 2, r.top + Math.min(40, r.height / 4)); },
        bagRect: function () { var a = app().getBoundingClientRect(); return rectAt(a.left + a.width / 2, a.bottom - 30); },
        topRect: function () { var a = app().getBoundingClientRect(); return { left: a.left + a.width / 2 - 40, top: a.top + 40, width: 80, height: 26 }; },
        auto: autoAct, policy: function () { return E.runPolicy(save.run, C); },
        anim: function () { return { fast: !!(save.settings && save.settings.fastAnim), k: FAST ? 4 : 1, rm: rm() }; },
        floor: function (id) { var c = card(id); if (!c) return; stg('floorRecord', 'duelE', { attr: E.topAttr(c) }); UI.dropFloor = true; },
        log: function (k) { wcLog(k); persist(); },
        // 第 I 波 I-2 上場＋耐聽（上場制關＝null／false／''）：↑ 比上場最弱那張強、第一次那句、收這張＋換上場、耐聽點
        luUp: function (id) {
          var r = save.run; if (!luLive(r) || !Array.isArray(r.lineup) || !r.lineup.length || !E.luScoreOf) return null;
          var ms = E.luMains(r, C), lo = Math.min.apply(null, r.lineup.map(function (x) { return E.luScoreOf(r, C, x, ms); }));
          return { up: E.luScoreOf(r, C, id, ms) > lo + 1e-9, text: LU('upHint') };
        },
        // 第一次那句：下一輪是上場制才換（第 1 輪收的到第 2 輪還是整包上場＝照舊那句「包包越厚，好牌越難抽到」才是真話）
        luFirst: function () { var r = save.run, per = (E.TRIAL && E.TRIAL.classes && E.TRIAL.classes.length) || 5; return luOn(r) && (r.round | 0) * per + 1 >= (r.lineupFrom | 0) && LU('firstLoot') ? LU('firstLoot') : null; },
        swapOk: function () { var r = save.run; return luLive(r) && Array.isArray(r.lineup) && (r.idx | 0) < 4 && UI.screen === 'reward'; },   // 這一輪最後一位（藏家）收完就換輪（重挑上場）：不給
        swapIn: function (id) { return luSwapSheet(id); },
        earDots: function (id) { var r = save.run; return r && r.bag.indexOf(id) >= 0 ? earDotsHTML(r, id) : ''; },   // 戰利品列：只畫包包裡已經有的那張（新的一定 7 顆全亮；修正棒 11-22）
        // v7 a3 的一趟（PLAN §1-h）：戰利品候選裡保留星數的那幾張（run.pending.kept）畫他打出來的那個版本（E.v7Card；剛好 6 星的那一軸實心）
        luStars: function (id) { var r = save.run; if (!cdOn(r) && luCardOf(r, id)) return luStarsHTML(r, id);   // 片況（2026-12-24）：還沒拿到的照它原本的星，不扣背包那張的雜音
          if (v7r(r, 'a3') && E.v7Card) { var k = E.v7Card(C, r, id); if (k && k.kept) return starsHTML(k, { v7: true }); } return ''; },
        v8Tip: function (el) { return v8TipSoft(el); },   // v8：第一次看到唱片籤（v8.1 R2：帶籤那張翻開的當下）＝等點的老闆小提示；回 true＝送出去了
        v8TipOn: v8TipOn,                                  // v8.1 R2：那則還在（或排著）＝老闆第一次那句等它收掉才說
        v8Line: function (id) { var t = v8InfoTag(id, { from: 'reward', plain: true }); return t && t.line ? { k: t.k, line: t.line, html: ace10() ? esc(t.line).replace(/^[^：]{1,6}：/, '<span class="tn">$&</span>') : '' } : null; }   // v8.1 R7：帶籤那張星數下面那一行；v8.3 T2：通用效果句（plain；簽名不看王牌翻過沒，長按唱片資訊才照實）
      });
      UI.lootOk = true;
    } catch (e) { console.error(e); }
  }
  // 今天的攤位＋中繼點開局（stalls.js，第 C 波 SPEC-C §4.3–§4.7）：交易一律走 doChoose（stallPick／stallAct／stallLeave／draft）
  function configStalls() {
    var X = W.DipLabStalls; if (!X || typeof X.configure !== 'function' || UI.stallsOk) return;
    try {
      X.configure({ content: C, engine: E,
        run: function () { return save.run; }, persist: persist, choose: doChoose,
        alive: function () { return UI.screen === 'night' && !!save.run; },
        liveNode: function () { var o = careerLiveOf(save.run); if (!o) return null; var d = el('div', '', o.html).firstChild; careerLiveBind(d, o); return d; },   // v12：市集回攤位時重算樂歷那行
        nine: function () { return ace10(); },                     // v12：新牌桌那一邊（?v9=0＝false＝舊畫面一個字都不動）
        stg: stg, stgP: stgP, cam: cam, sheet: function (html, cls) { return sheet(html, cls); }, closeSheet: closeSheet, room: roomForSheet,
        naturalH: naturalH, vh: function () { return W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight; },
        say: function (id, t, ms) { stageSay(id, t, id === 'o' ? 'owner' : null, ms); }, toast: toast, sfx: function (n, o) { sfx(n, o); },
        // v12（MERGED 37）：「從哪裡開始？」的說明。新開的這一趟是新牌桌才給；shut＝選的這一階打贏本來就會開下一階（從太後面開局不算，要先講）
        cp12: function () { if (!rx9()) return null; var T = trialNow(); return { shut: T.open > 0 && T.pick === T.open && T.open < trialTiersNow().length }; },
        hush: hush,                                                // 提示刪減（2026-12-26）
        first: function (k) { return f1Take(save.run, k); },        // v8.2 S3：一位一則（市集那句輪不輪得到；v8 關＝一律 true）
        // 第 I 波 I-3a 市集：錢跳數字靠右上、兩行（不蓋島台上翻籤那一下；style.css .lb-toast.cash.mk）
        cashRise: function (a, b) { var t = cashRise(a, b); if (t && save.run && E.isMarket && E.isMarket(save.run)) t.classList.add('mk'); return t; },
        after: function (fn, ms) { var t = setTimeout(fn, Math.max(0, ms | 0)); UI.timers.push(t); return t; },
        anim: function () { return { fast: !!(save.settings && save.settings.fastAnim), k: FAST ? 4 : 1, rm: rm() }; },
        auto: autoAct, autoOn: function () { return !!UI.auto; }, policy: function () { return E.cPolicy(save.run, C); },
        coverHTML: function (c, o) { return coverHTML(c, o); }, starsHTML: function (c, o) { return starsHTML(c, o); }, tileHTML: function (c, o) { return tileHTML(c, o); },
        relicButtonsHTML: relicButtonsHTML, relicName: function (id) { return (relicOf(id) || {}).name || ''; }, pix: pix,
        relicOf: relicOf, ds12: ds12, relicIcon: function (id, size) { return relicIcon(id, size); },
        relicMore: function (id) { return g2More(id); }, relicDot: function (id) { return g2Dot(id); },   // v6 第 4 段 gear2：器材行那幾列的灰字、削弱類小紅點
        relicPanel: relicPanel, levelPanel: levelPanel,
        play: function (c) { var f = FX(); if (c && c.previewUrl && soundOn() && f && f.music && f.music.play) try { f.music.play(c, { fadeMs: 600 }); } catch (e) { console.error(e); } },
        bgmFront: function (id) { bgmFront(id); },   // 第 I 波：「店裡唱盤」放上去那張＝插到背景音樂佇列最前面、馬上放
        // 第 I 波 I-3b 算命心情題：那張進想要清單（save.want；滿 200 張＝不加 'full'、已經在＝'had'、加了＝'add'）；moodResult 先挑沒擁有、不在清單的
        want: function (id) { if (!card(id)) return null; if (save.want.indexOf(id) >= 0) return 'had'; if (save.want.length >= 200) return 'full'; save.want.push(id); if (save.run) save.run.want = save.want.slice(-200); persist(); return 'add'; },
        wantList: function () { return save.want.slice(); }, owned: function (id) { return isOwned(id); },
        // 錢、包包、配件那條（今天的攤位底部）照最新的 run 重畫
        refresh: function () { var b = qs('.lb-panel.stall .lb-bagline', app()); if (b && save.run && on21(save.run)) { b.innerHTML = strip21(save.run); res21(save.run); } else if (b && save.run) { b.innerHTML = bagLineInner(save.run); if (ace10()) fitBagLine(); } },
        done: function () { if (UI.screen === 'night' && save.run) { UI.keepP = true; go('night'); } },
        setSpot: function (k) { if (k) UI.lastSpot = k; },
        enemySpr: function (id) { return enemySpr(C.enemies[id]); },
        log: function (k) { wcLog(k); persist(); },
        checkpoints: function () { return (save.best.checkpoints || []).slice(); },
        renderStrip: function (sc) { if (sc) { sc.stripState = null; renderStrip(sc); } },
        // v12 S-08 市集第一次那句：老闆這句講完了沒（等點）、這個存檔講過沒（set＝記起來）
        saying: function () { return !!(UI.oSayEl && (UI.oSayTill || 0) > Date.now()); },
        seen: function (k, set) { if (!save.seen) return true; if (set && !save.seen[k]) { save.seen[k] = true; persist(); } return !!save.seen[k]; },
        // v12 S-09 錄音室的小演出：玩家的小人（SVG／像素）、這一趟結束會到的樂歷（只讀；不記「上次畫的等級」）
        avatar: function (px) { return sprHTML(playerAv(), px); },
        lexpNow: function () { var r = save.run; try { return r && careerOk() && E.careerLive ? E.careerLive(C, r, { best: r.farBefore | 0, tier: r.tier | 0, xp: save.career.xp }) : null; } catch (e) { return null; } }
      });
      UI.stallsOk = true;
      stg('isle', isleNow);                            // 第 I 波 I-3a 市集：島台小道具（攤位圖示、去過的變暗、翻籤）
    } catch (e) { console.error(e); }
  }
  // 經濟介面（econ.js，B3；§2.5.2）：舞台好了、第一個畫面之前接上一次
  function configEcon() {
    var X = econ(); if (!X || typeof X.configure !== 'function' || UI.econOk) return;
    UI.econOk = true;
    stg('blind', blindNow);                           // v8 盲選：新進那箱上的牛皮紙小包
    stg('bang', bangNow);                             // v16 店裡的「！」：現在有哪幾顆
    stg('x17', function () { var b = bubNow(); return b ? Object.assign({}, UI.x17S || {}, { bub: b }) : UI.x17S || null; });   // v17 櫃子、木箱、沙發、檯燈、霓虹燈
    stg('wall', wallNow);                             // v16 牆上的頂點名盤：這一趟掛的那十張
    try {
      X.configure({ content: C, engine: E, stage: UI.stage, ds12: ds12, run: function () { return save.run; }, choose: doChoose,
        // v143 試玩：架上寫「經5」、點封面卻只有 3 格（這裡拿的是原卡；架上畫的是這一輪的版本）→ 新牌桌走 info(id)，跟別的地方同一份星數
        info: function (c) { var ci = CI(); if (ace10() && c && card(c.id)) return info(c.id, { from: 'econ' }); return ci ? ci.open(c, { from: 'econ' }) : Promise.resolve(); },
        sfx: function (n, o) { sfx(n, o); }, toast: toast, app: app, makeRoom: makeRoom, next: function (x) { if (x && x.say && UI.econNext) return; UI.econNext = x; }, goOk: function () { return UI.screen === 'night' && !!save.run; },
        wall0: wall0,                                  // v16 還沒開局（標題畫面）牆上掛的那十張
        p12: function () { return ace10() ? { hint: hush('notes') ? '' : P12U('saleHint'), max: P12U('saleMax'), talk: FAST ? 0 : TALK_MS } : null; },   // v12 P-4：特價箱（挑三張、買三張）
        // 櫃檯「賣給老闆」分頁打開過：「拿去櫃檯賣給老闆」的一次性提示不用再出（第 A 波 5）
        onSellOpen: function () { UI.sellNudge = null; if (!save.seen.counterSell) { save.seen.counterSell = true; persist(); } },
        // 第 I 波 I-2（上場制關＝''）：櫃檯賣給老闆的格子標「上場」／「替補」、畫耐聽點（賣掉上場那張＝那一格空著，下一位開打前補）
        luTag: function (id) { var r = save.run; return luLive(r) && Array.isArray(r.lineup) ? (r.lineup.indexOf(id) >= 0 ? LU('onTag') : (r.bench || []).indexOf(id) >= 0 ? LU('bench') : '') : ''; },
        earDots: function (id) { return earDotsHTML(save.run, id); }, earNote: function () { return earNote(save.run); },
        favTag: function (id) { return talFav(save.run, id) ? favTagHTML() : ''; }, favAria: function (id) { return talFav(save.run, id) ? '・' + TL('markAria') : ''; },   // v9 天賦：本命唱片「本」字（箱子、特價箱、賣給老闆）
        luCard: function (id) { return luCardOf(save.run, id); },
        onAsk: function () { askSync(); },             // v8 委託：交了／留著＝「！」、推門那件收掉（細條等抽屜關掉、來客畫面重畫就不在了）
        // v8.2 S4（NOTES-U5）：拆開、換籤的吐司帶那種籤的效果句＝engine v8TagInfo（這一趟的快照數字）。
        //   v8.3 T2（NOTES-U7）：店裡的吐司一律通用效果句（plain：簽名＝fx.sign，不看這場／上一場王牌翻過沒）
        v8Info: function (k) { try { return E.v8TagInfo && save.run ? E.v8TagInfo(save.run, v8C(save.run), k, { apex: !!UI.apex, plain: true }) : null; } catch (e) { console.error(e); return null; } } });
    } catch (e) { console.error(e); }
  }
  // ======================================================================= 活店（SPEC-H 棒 4：導演在 crowd.js；這裡只接開關、模式、暫停與幾個讓位點）
  //   開關（§11.1）：正式站預設開；自動化瀏覽器（navigator.webdriver＝Playwright e2e、截圖腳本）預設關；?crowd=0 全關、?crowd=1 強制開
  function crowdOn() {
    if (QS.crowd === '0') return false;
    if (QS.crowd === '1') return true;
    if (C && C.crowd && C.crowd.on === false) return false;
    try { if (W.navigator && W.navigator.webdriver) return false; } catch (_) {}
    return true;
  }
  function crowdCall(m) {
    var K = UI.crowdOk ? W.DipLabCrowd : null; if (!K || typeof K[m] !== 'function') return null;
    try { return K[m].apply(K, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.error(e); return null; }
  }
  function configCrowd() {
    var K = W.DipLabCrowd; if (!K || typeof K.configure !== 'function' || UI.crowdOk) return;
    UI.crowdOk = true;
    try {
      K.configure({ on: crowdOn(), content: C, stage: function () { return UI.stage; }, speed: speed, reduced: rm, paused: crowdPaused,
        seqTag: function () { var CC = W.DipCrowdCore; return save && save.run && CC ? CC.seqTag(save.run) : null; },
        titleTag: function () { var CC = W.DipCrowdCore; return CC ? CC.titleTag((save.runs || []).length, seedKey()) : 'title'; },
        ownerFree: crowdOwnerFree, shelfCard: crowdShelfCard,
        // 聊天（§5）：挑句與存檔在這裡（crowdChat）；泡泡、停多久、一次幾段在 crowd.js。fastK＝只有 ?fast=1 的 ÷4（動畫加速不吃，§5.3）
        chat: crowdChat, chatEnd: crowdChatEnd, fastK: function () { return FAST ? 4 : 1; }, hint: crowdHint, quiet: crowdQuiet,
        fewer: function () { return UI.roam && !roamOff() ? Math.max(0, Math.min(2, Object.keys(UI.roam).length - 1)) : 0; },
        auto: function () { return !!UI.auto; },                    // v8.4 V3：自動遊玩＝點人聊天的最後一泡照舊計時（跟 ?fast=1 一樣）
        encHeld: sparHeld, encGone: sparGone,                        // v6 第 3 條：邀請面板開著＝他站著等；他逛完出門＝邀請收尾
        play: askPlay, askIn: askInMark,   // v8 委託：▶ 用唱片資訊同一個播放器；他為這一件進門了（重畫不再推門；v8.6 Y9 重新整理後這一位可以再進來一次：askCame）
        askLive: function (w) { var A = askNow(); return askOpen(A) && A.who === w; },
        bubAvoid: crowdBubAvoid });                       // v6 第 3 條：邀請面板開著＝他站著等；他逛完出門＝邀請收尾
    } catch (e) { console.error(e); }
  }
  // 暫停（§3.1）：抽屜、浮動面板（切磋邀請面板除外）、頁面、〔D〕過場卡（也是浮動面板）、教學泡泡、唱片資訊、你正在走去開打（UI.going）、分頁藏到背景
  function crowdPaused() {
    if (D.hidden || UI.going || UI.page || UI.modal || UI.intro || UI.tune) return true;
    var a = app(); if (!a) return false;
    if (qs('.ec-drawer', a)) return true;
    var X = econ(); try { if (X && X.isOpen && X.isOpen()) return true; } catch (_) {}
    if (qsa('.lb-sheet.float', a).some(function (s) { return !s.classList.contains('enc'); })) return true;
    var tt = D.getElementById('tut'); if (tt && /\bon\b/.test(tt.className)) return true;
    var ci = CI(); try { if (ci && ci.isOpen()) return true; } catch (_) {}
    return false;
  }
  // 客人拿著翻到的那張去櫃檯前結帳（§4.2）：老闆在講話、老闆選單或櫃檯面板開著、老闆不在櫃檯（宵夜、裁判）＝這次不結帳
  function crowdOwnerFree() {
    if (sayTill() > Date.now()) return false;
    var a = app(); if (a && qs('.lb-sheet.float.owner', a)) return false;
    var X = econ(); try { if (X && X.isOpen && X.isOpen()) return false; } catch (_) {}
    var o = stg('pos', 'o'), sp = stg('spot', 'counter');
    return !!(o && sp && !o.hidden && Math.abs(o.x - sp[0]) < 2 && Math.abs(o.y - sp[1]) < 2);
  }
  // 那箱架上的一張（run.shop.bins[那箱]；沒有＝不拿）
  function crowdShelfCard(bin, u) {
    var r = save && save.run, a = r && r.shop && r.shop.bins && r.shop.bins[bin];
    if (!Array.isArray(a) || !a.length) return null;
    var id = a[Math.min(a.length - 1, Math.floor((u || 0) * a.length))];
    return card(id) ? id : null;
  }
  // 畫面 → 導演模式（§3.1 畫面表）：go() 跑完畫面才切
  function crowdSync(id, p) {
    if (!UI.crowdOk || !W.DipLabCrowd) return;
    p = p || {};
    crowdCall('chatClose');                                    // 換畫面（含來客畫面重畫）＝聊天泡泡收掉（§3.1、§5.3）；人和位置照留
    crowdChatEnd();
    if (id !== 'night') stg('removeHot', 'cw-enc');            // 切磋：舊的對戰台熱點（v6 第 3 條起不再加；留著收乾淨）
    var r = save && save.run, mode = 'off', o = {};
    if (id === 'title') mode = firstEver() ? 'off' : 'calm';                     // 第一次＝冷清（接著是序章）；回訪＝0–1 位站著翻
    else if (id === 'night') {
      // 第一次玩的那一趟從第 2 位才開（第 1 位前面是教學提示、特價箱、王牌提示）；之後每一趟從第 1 位就開
      var first = !(save.runs && save.runs.length), from = (C.crowd && C.crowd.firstRunFrom) || 2, stp = r ? E.nextStep(r) : null;
      if (r && save.prologueDone && !(first && r.pos < from)) {
        if (stp === 'fight') mode = encLootPending(r) ? 'still' : 'live';   // 切磋打贏的戰利品列＝照領獎畫面：店裡的人站著不動（§7.3-8）
        else if (stp === 'stall' && E.isMarket && E.isMarket(r)) { mode = 'still'; o.market = true; }   // 第 I 波 I-3a 市集：不進不出；島邊的人讓開（只開試聽桌、櫃檯前；市集沒有站主）
        else if (stp === 'stall') { mode = 'still'; o.reserve = ['c-pay']; }   // 今天的攤位：原地照翻、不進不出；c-pay 給同業調貨的站主
      }
    }
    else if (id === 'duel') { mode = 'still'; o.duel = true; o.camMs = 760; }   // 開打清對戰區、鏡頭收完還被切頭的先藏
    else if (id === 'pre') { mode = 'still'; o.duel = true; o.camMs = 520; }   // v16 開打前畫面：跟開打一樣清出唱盤台那一塊
    else if (id === 'reward') mode = 'still';
    else if (id === 'scene') mode = p.noCrowd ? 'off' : (p.crowd || 'off');     // 序章、收尾、再挑戰開場＝藏；對決後場景（非序章）＝still
    else if (id === 'home' || id === 'taipei') { crowdCall('stop', { keep: true }); return; }   // 換店：藏起來、記著誰在哪，回來照放
    if (mode === 'off') crowdCall('stop'); else crowdCall('start', mode, o);
    if (mode === 'live' && tvOn() && !UI.trivia) loadTrivia();   // v6 第 4 段冷知識：活店第一次進 live 就在背景先抓（不等點人）
    askSync();                                                    // v8 委託：帶委託的熟客（來客畫面＋開著才有；其他＝收掉）
  }
  // ---- 活店聊天（SPEC-H §5、§6.4、§8）：導演（crowd.js）點人時叫 crowdChat(who, info) → { bubbles:[{text, quote?, src?}], cat }（周姐要讀 lore.json 時回 Promise）。
  //   挑句＝DipCrowdCore.chatPick（輪替、need、空格）；這裡組 ctx（這一趟的事、記得你、架上那張、周姐那張卡）、填空格、記 save.regulars（只標 dirty，收泡泡或換畫面才存）。
  //   空格填不出來一律 null（chatPick 判掉那句），不准拿預設字補（C.crowdFact）；樣板填完超過 maxFilled 字的那句這次不用（§5.4）
  function crowdChatOn() { return !!(UI.crowdOk && W.DipLabCrowd && crowdOn()); }
  function chatLen(s) { return (Array.from ? Array.from(String(s)) : String(s).split('')).length; }
  function chatTexts(l) { return Array.isArray(l.text) ? l.text : [l.text]; }
  function chatFill(t, v) { return String(t).replace(/\{([a-zA-Z]+)\}/g, function (m0, k) { return v && v[k] != null ? String(v[k]) : m0; }); }
  var CHAT_TPL = { shelf: 1, fact: 1, loreIn: 1, loreOut: 1 };
  function chatPool(pool, v) {
    var max = (C.crowdFact && C.crowdFact.maxFilled) || 40;
    return pool.filter(function (l) {
      if (!CHAT_TPL[l.cat]) return true;
      return chatTexts(l).every(function (t) { var f = chatFill(t, v); return /\{[a-zA-Z]+\}/.test(f) || chatLen(f) <= max; });
    });
  }
  // 這一趟的事（trip 類台詞的 need；標題回訪沒有 run＝null → trip 不出）
  function chatTrip(r) {
    var far = r.farBefore | 0;
    return { pos: r.pos, streak: r.streak | 0, hpHalf: r.hp * 2 <= r.maxHp, retried: !!(r.stats && (r.stats.retries | 0) > 0),
      dare: !!(r.dare && E.roundOf && r.dare.round === E.roundOf(r.pos)), bag: (r.bag || []).length, ace: r.ace,
      firstRun: !(save.runs && save.runs.length), newFar: far > 0 && r.pos > far,
      encWon: !!(r.stats && r.stats.spar && (r.stats.spar.won | 0) > 0), encLost: !!(r.stats && r.stats.spar && (r.stats.spar.lost | 0) > 0) };   // 這一趟切磋贏過／輸過（trip 的 need，棒 3d）
  }
  // 卡片空格（C.crowdFact）：年份 1950 以前（多半是錄音、作曲年）、其他地區、三軸並列或都 <4 → null
  function factVars(c, binLabel) {
    var F = C.crowdFact || {}, ok = typeof c.year === 'number' && c.year >= (F.minYear || 1950);
    var ax = ['c', 'o', 'h'].map(function (k) { return [k, +c[k] || 0]; }).sort(function (a, b) { return b[1] - a[1]; });
    return { artist: c.artist || null, album: c.album || null, year: ok ? c.year : null, decade: ok ? Math.floor(c.year / 10) * 10 : null,
      genre: (F.genre || {})[(c.genres || [])[0]] || null, bin: binLabel || null, region: (F.region || {})[c.region] || null,
      tune: ((C.tunes && C.tunes.names) || {})[c.tune] || null,
      axis: ax[0][1] >= (F.axisMin || 4) && ax[0][1] > ax[1][1] ? (F.axis || {})[ax[0][0]] || null : null };
  }
  // 行家摘句（game-lab/lore.json，§6.3）：周姐第一次要講知識段才載；2.5 秒逾時、失敗不快取（下次再試），這一段改用欄位樣板
  var ASSET_V = (function () { try { var s = D.querySelector('script[src*="ui.js"]'), m = s && /[?&]v=([^&]+)/.exec(s.getAttribute('src') || ''); return m ? m[1] : ''; } catch (_) { return ''; } })();
  function loreKey(a) { var s = String(a == null ? '' : a); try { s = s.normalize('NFC'); } catch (_) {} return s.trim().toLowerCase(); }
  function loreOf(c) { var L = UI.lore; return L && L.a && c ? (Array.isArray(L.a[loreKey(c.artist)]) && L.a[loreKey(c.artist)].length ? L.a[loreKey(c.artist)] : null) : null; }
  function loadLore() {
    if (UI.lore) return Promise.resolve(UI.lore);
    if (UI.loreP) return UI.loreP;
    if (typeof W.fetch !== 'function' || Date.now() - (UI.loreFailAt || 0) < 30000) return Promise.resolve(null);   // 剛失敗過：30 秒內這幾段直接用樣板，不一直重打
    var ctl = null; try { ctl = W.AbortController ? new AbortController() : null; } catch (_) { ctl = null; }
    var tm = 0;
    var to = new Promise(function (res) { tm = setTimeout(function () { if (ctl) try { ctl.abort(); } catch (_) {} res(null); }, 2500); });
    var get = W.fetch('lore.json' + (ASSET_V ? '?v=' + encodeURIComponent(ASSET_V) : ''), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; });
    UI.loreP = Promise.race([get, to]).then(function (j) {
      clearTimeout(tm); UI.loreP = null;
      if (j && typeof j === 'object' && j.a && typeof j.a === 'object') UI.lore = j; else UI.loreFailAt = Date.now();
      return UI.lore || null;
    });
    return UI.loreP;
  }
  // 同一張卡這一趟只講一次（記憶體，不存檔）
  function loreSaid() {
    var K = W.DipCrowdCore, tag = save.run && K ? K.tripTag(save.run) : 'title';
    if (!UI.loreSaid || UI.loreSaid.tag !== tag) UI.loreSaid = { tag: tag, ids: {} };
    return UI.loreSaid.ids;
  }
  // 周姐挑哪張卡（§6.4，依序挑到第一個有東西的）：① 她停的那箱架上的 ② NOW 正在放的 ③ 你包包裡的（非王牌、非頂點卡）
  function zhouGroups(r, bin) {
    var said = loreSaid(), G = [];
    var bins = r && r.shop && r.shop.bins, lab = bin && C.bins && C.bins[bin] ? C.bins[bin].label : null;
    G.push((bin && bins && Array.isArray(bins[bin]) ? bins[bin] : []).map(function (id) { return { id: id, onShelf: !!lab, bin: lab }; }));
    var f = FX(), cur = null; try { cur = f && f.music && f.music.current && f.music.current(); } catch (_) {}
    G.push(cur && cur.id ? [{ id: cur.id }] : []);
    var ace = r ? aceIdOf(r) : null;
    G.push((r && Array.isArray(r.bag) ? r.bag : []).filter(function (id) { var c = card(id); return id !== ace && c && !c.tier; }).map(function (id) { return { id: id }; }));
    return G.map(function (g) { return g.filter(function (x) { return card(x.id) && !said[x.id]; }); });
  }
  function zhouPick(G, n, pred) {
    var K = W.DipCrowdCore;
    for (var i = 0; i < G.length; i++) {
      var a = pred ? G[i].filter(pred) : G[i];
      if (a.length) return a[Math.min(a.length - 1, Math.floor(K.hash01(n + '#zhoujie#card#' + i + (pred ? '#lore' : '')) * a.length))];
    }
    return null;
  }
  function zhouCard(x, quotes) {
    var c = card(x.id);
    return { id: x.id, o: c.o, h: c.h, c: c.c, onShelf: !!x.onShelf, lore: !!quotes, quotes: quotes || null, vars: factVars(c, x.onShelf ? x.bin : null), artist: c.artist };
  }
  function regsOf() { if (!save.regulars || typeof save.regulars !== 'object' || !save.regulars.met) save.regulars = fixRegulars(save.regulars); return save.regulars; }

  // ---- v6 第 4 段 熟客講唱片冷知識（C.trivia；店主 11-28 第 4 條；設計 scratchpad v6/s4/design.md A）。C.trivia.on false（?trivia=0）＝這一節一行都不走（不抓 trivia.json、權重不加、hello 不改）。
  //   資料 game-lab/trivia.json（tools/build-trivia.mjs；只從 desc-tools/batches/research 已查證的筆記摘、ref＝檔#筆#條）：活店第一次進 live 在背景先抓（loadTrivia；2.5 秒逾時、失敗 30 秒內不重打）。
  //   講哪張：他手上舉起來那張（crowd.js 講之前 Stage.hold、講完放下）——你包包那張（含這一趟的輔助王牌）／他停那箱架上那張／他自己帶來的（他口味的卡：愛停的箱、切磋牌組）。
  //   保證：這份存檔第一次點熟客（save.regulars.tv.first 還沒記）＝hello 第 1 泡＋你王牌那張的冷知識（沒見過）或直接一段（見過）；trivia.json 沒載到＝照舊、不記 first。
  //   之後：權重 w 15（周姐 wz 25）、again 換成冷知識 againP、全店熟客兩段冷知識之間 ≥gap 段（記憶體）、一趟最多 maxTrip 段（保證段、試玩鈕不算）、這次來只講一次、
  //   講過的條目存 save.regulars.tv.said（'卡 id#k'，≤ring；全講完才從最舊那半重來）、同一張卡同一趟只講一次。
  function tvOn() { return !!(C && C.trivia && C.trivia.on); }
  function TVC(k, d) { var T = (C && C.trivia) || {}; return T[k] != null ? T[k] : d; }
  // v8.6 Y4／Y8（dev/v8/build/MAIN.md 第七輪；NOTES-U11b；TUNING.md §8）：冷知識的權重、間隔、一趟上限讀這一趟的 v8 快照（run.v8.ask.trivia＝開趟時 C.v8.ask.trivia 的拷貝，有寫的那幾個鍵蓋過 C.trivia）；
  //   v8 關（?v8=0、沒有快照）、委託那條關著、標題沒有進行中的一趟、快照裡沒有這一節（v8.6 之前開的一趟）＝C.trivia 原值（gap 3／maxTrip 3／w 15／wz 25）。engine／sim 不讀它
  function tvV8() { var r = save && save.run, A = v8r(r, 'ask') && r.v8 && r.v8.ask, T = A && A.trivia; return T && typeof T === 'object' ? T : null; }
  function TVV(k, d) { var V = tvV8(); return V && V[k] != null ? V[k] : TVC(k, d); }
  function loadTrivia() {
    if (UI.trivia) return Promise.resolve(UI.trivia);
    if (UI.triviaP) return UI.triviaP;
    if (!tvOn() || typeof W.fetch !== 'function' || Date.now() - (UI.triviaFailAt || 0) < 30000) return Promise.resolve(null);
    var ctl = null; try { ctl = W.AbortController ? new AbortController() : null; } catch (_) { ctl = null; }
    var tm = 0;
    var to = new Promise(function (res) { tm = setTimeout(function () { if (ctl) try { ctl.abort(); } catch (_) {} res(null); }, +TVC('timeout', 2500) || 2500); });
    var get = W.fetch('trivia.json' + (ASSET_V ? '?v=' + encodeURIComponent(ASSET_V) : ''), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; });
    UI.triviaP = Promise.race([get, to]).then(function (j) {
      clearTimeout(tm); UI.triviaP = null;
      if (j && typeof j === 'object' && j.c && typeof j.c === 'object' && !Array.isArray(j.c)) {
        // 條目形狀不對（t 不是字串陣列、null）的那張整張不用（主線 12-02 複查：原本保證段挑到壞條目會在記完 met 之後丟例外，六位熟客都點不出話）；整張丟＝其他卡的條目索引（tv.said）不動
        var okIt = function (x) { return !!x && typeof x === 'object' && Array.isArray(x.t) && x.t.length > 0 && x.t.every(function (s) { return typeof s === 'string' && !!s; }); };
        Object.keys(j.c).forEach(function (id) { var a = j.c[id]; if (!(Array.isArray(a) && a.length && a.every(okIt))) delete j.c[id]; });
        UI.trivia = j;
      } else UI.triviaFailAt = Date.now();
      return UI.trivia || null;
    });
    return UI.triviaP;
  }
  function tvItems(id) { var T = UI.trivia, a = T && T.c && id ? T.c[id] : null; return Array.isArray(a) && a.length ? a : null; }
  function tvReg() { var reg = regsOf(); if (!reg.tv || typeof reg.tv !== 'object') reg.tv = { first: false, said: [] }; if (!Array.isArray(reg.tv.said)) reg.tv.said = []; return reg.tv; }
  // 這一趟講過幾段、講過哪幾張（記憶體）；標題回訪＝同一天
  function tvTrip() {
    var K = W.DipCrowdCore, tag = save.run && K ? K.tripTag(save.run) : 'title#' + seedKey();
    if (!UI.tvTrip || UI.tvTrip.tag !== tag) UI.tvTrip = { tag: tag, n: 0, cards: {} };
    return UI.tvTrip;
  }
  // 他的口味（同 scratchpad s4/w/lore-cards.mjs 的 taste）：卡的箱在他愛停的那幾箱，或在他的切磋牌組
  function tvTaste(id, who) {
    var c = card(id), R = (C.regulars || {})[who]; if (!c || !R) return false;
    var likes = (R.likes || []).map(function (s) { return String(s).replace(/^c-/, ''); });
    return (!!c.bin && likes.indexOf(c.bin) >= 0) || ((R.enc && R.enc.deck) || []).indexOf(id) >= 0;
  }
  function tvFree(id, said) { var a = tvItems(id); if (!a) return -1; for (var k = 0; k < a.length; k++) if (said.indexOf(id + '#' + k) < 0) return k; return -1; }
  // 三個來源各有哪幾張（排掉這一趟講過的卡、存檔講過的條目）：bag＝你這一趟的輔助王牌＋包包（王牌排第一）；shelf＝他停那箱架上；own＝他口味的
  //   v8.6 Y5（rev6 T；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：委託開著時，目標那張與像的兩張（A.id、A.like）不挑（別的熟客舉著它、小字寫專輯名＝直接給答案）；
  //     交件、放棄、過期之後照舊可講。冷知識的字一個不動。v8 關／沒有快照＝askNow() null＝不排
  function tvAskBan() {
    var A = askNow(); if (!askOpen(A)) return null;
    var out = {}; out[A.id] = true;
    (A.like || []).forEach(function (x) { var id = x && typeof x === 'object' ? x.id : x; if (id) out[id] = true; });
    return out;
  }
  function tvSources(who, info, said, all) {
    var r = save.run, trip = tvTrip(), ban = tvAskBan() || {}, ok = function (id) { return !!card(id) && !ban[id] && (all || !trip.cards[id]) && tvFree(id, said) >= 0; };
    var bag = [];
    if (r) { var ace = aceIdOf(r); if (ace) bag.push(ace); (r.bag || []).forEach(function (id) { if (bag.indexOf(id) < 0) bag.push(id); }); }
    var bins = r && r.shop && r.shop.bins, shelf = info && info.bin && bins && Array.isArray(bins[info.bin]) ? bins[info.bin].slice() : [];
    var own = Object.keys((UI.trivia && UI.trivia.c) || {}).filter(function (id) { return tvTaste(id, who); });
    return { bag: bag.filter(ok), shelf: shelf.filter(ok), own: own.filter(ok) };
  }
  // 挑一條：o.first＝保證段（先找包包＝你的王牌那張）、o.src＝指定來源（試玩鈕）；回 { id, k, item, src, said（挑的時候用的 said：全講完砍過一半的）} | null
  var TV_SRC = ['bag', 'shelf', 'own'];
  function tvPick(who, info, o) {
    o = o || {};
    var K = W.DipCrowdCore; if (!UI.trivia || !K) return null;
    var said = tvReg().said.slice(), S = null, n = regsOf().n;
    if (o.force && TRY) said = said.concat(trySaid());   // 試玩鈕：這個分頁按試玩鈕講過的那幾條先排掉（sessionStorage；連按不重講同一條；不記進存檔）
    for (var pass = 0; pass < 16; pass++) {
      S = tvSources(who, info, said, !!o.force);
      if (S.bag.length || S.shelf.length || S.own.length) break;
      if (!said.length) return null;
      said = said.slice(Math.ceil(said.length / 2));          // 他口味的全講完了：砍掉較舊的一半再挑（同 chatPick level 2）
    }
    var have = TV_SRC.filter(function (k) { return S[k].length > 0; }); if (!have.length) return null;
    var src = null;
    if (o.src && S[o.src] && S[o.src].length) src = o.src;
    else if (o.first) { var f = TVC('firstSrc', 'bag'); src = S[f] && S[f].length ? f : have[0]; }
    else { var SW = TVC('srcW', {}); src = K.weighted(have, function (k) { return +SW[k] || 0; }, K.hash01(n + '#' + who + '#tvSrc')) || have[0]; }
    var list = S[src], id = o.first && src === 'bag' ? list[0] : list[Math.min(list.length - 1, Math.floor(K.hash01(n + '#' + who + '#tvCard#' + src) * list.length))];
    var k = tvFree(id, said);
    return k < 0 ? null : { id: id, k: k, item: tvItems(id)[k], src: src, said: said };
  }
  // 泡泡下緣小字「《專輯》・站名」（專輯名超過 maxAlbum 字截掉補「…」；站名照網址：C.trivia.site 認得的換中文／品牌名，其他＝主機名去掉 www.）
  function tvSrcText(id, url) {
    var c = card(id) || {}, al = Array.from ? Array.from(String(c.album || '')) : String(c.album || '').split(''), max = +TVC('maxAlbum', 12) || 12;
    var album = al.length > max ? al.slice(0, max).join('') + '…' : al.join(''), host = '';
    try { host = new URL(url).hostname; } catch (_) { host = ''; }
    var S0 = TVC('site', {}), site = Object.keys(S0).filter(function (k) { return host.indexOf(k) >= 0; })[0];
    return fill(TVC('srcFmt', '《{album}》・{site}'), { album: album, site: site ? S0[site] : host.replace(/^www\./, '') });
  }
  // 冷知識的開場／收尾句：先把 {album} 填好（chatPick 的空格檢查、maxFilled 照填完的算）
  function tvPool(who, id) {
    var c = card(id) || {}, max = (C.crowdFact && C.crowdFact.maxFilled) || 40;
    return (C.triviaLines || []).filter(function (l) { return l && l.who === who; }).map(function (l) {
      return Object.assign({}, l, { text: chatTexts(l).map(function (t) { return chatFill(t, { album: c.album || null }); }) });
    }).filter(function (l) { return l.text.every(function (t) { return !/\{[a-zA-Z]+\}/.test(t) && chatLen(t) <= max; }); });
  }
  // 這一段能不能講冷知識（不是保證段、試玩鈕的時候）：這一趟 < maxTrip、全店間隔 ≥gap、這次來還沒講過
  function tvGate(info) {
    if (tvTrip().n >= (+TVV('maxTrip', 3) || 0)) return false;
    if ((UI.tvGap == null ? Infinity : UI.tvGap) < (+TVV('gap', 3) || 0)) return false;
    return (info.cats || []).indexOf('trivia') < 0;
  }
  function crowdChat(who, info) {
    info = info || {};
    var ask = who !== 'owner' && who !== 'passer' ? askChat(who, info) : null; if (ask) return ask;   // v8 委託：帶委託的那位＝委託三段（v8.3 T5：保證段沒講過＝接在委託後面）
    // 冷知識：保證段（第一次點熟客）、試玩鈕要 trivia.json：還沒載到就先載（2.5 秒逾時；失敗＝照舊講、不記 first）
    var rg = who !== 'owner' && who !== 'passer' && !!(C.regulars || {})[who];
    if (rg && tvOn() && !info.busy && !UI.trivia && save && (!tvReg().first || (UI.tvForce && UI.tvForce.who === who)))
      return loadTrivia().then(function () { return crowdChatNow(who, info); });
    return crowdChatNow(who, info);
  }
  function crowdChatNow(who, info, o) {
    o = o || {};
    var K = W.DipCrowdCore; if (!K || typeof K.chatPick !== 'function' || !save) return null;
    var R = C.regulars || {}, reg = regsOf(), r = save.run, night = !!r && UI.screen === 'night';
    if (who !== 'owner' && who !== 'passer' && !R[who]) return null;
    var spc = who !== 'owner' && who !== 'passer' && !o.defer ? sparChat(who) : null;   // v8.5 X1：askChat 先問（defer）＝不叫切磋（委託那串先講，邀請留到下一下）。v6 第 3 條：想找你切磋的那位＝他說想切磋那句＋邀請面板（之後照平常聊，面板照開）
    if (spc) return spc;
    var trip = night ? chatTrip(r) : null;
    var runTag = night ? K.tripTag(r) : K.titleDayTag(seedKey());   // 標題回訪：同一天第一次才講開場那句
    var runs = save.runs || [], last = runs.length ? (runs[runs.length - 1] || {}).reached | 0 : 0, far = save.best ? save.best.far | 0 : 0;
    var vars = { title: trip ? (C.aceTitle || {})[r.ace] || null : null, pos: trip ? r.pos : null, last: last > 0 ? last : null, far: far > 0 ? far : null };
    UI.chatRecent = UI.chatRecent || {};
    var ctx = { talk: C.crowd && C.crowd.talk, runs: runs.length, trip: trip, metIds: Object.keys(reg.met), visit: info.cats || [], at: info.at || null,
      vars: vars, recent: UI.chatRecent[who] || [] };
    var pool = who === 'owner' ? (C.ownerChat || []) : (C.chat || []), seen, m = null;
    if (who === 'owner') seen = reg.seen.owner;
    else if (who === 'passer') seen = reg.seen.passer;
    else { m = reg.met[who] || null; seen = m ? m.seen : {}; ctx.met = !!m; ctx.talks = m ? m.talks : 0; ctx.againAt = m ? m.againAt : ''; ctx.runTag = runTag; }
    if (info.busy) ctx.cat = 'busy';
    var expert = !!(R[who] && R[who].expert);
    // 冷知識（v6 第 4 段）：保證段／試玩鈕／過了閘門才找卡；找到＝ctx.trivia＋權重（C.trivia.w／wz）＋那張的開場收尾句（{album} 先填好）
    var tvx = null, tvLines = [];
    if (tvOn() && R[who] && !info.busy && UI.trivia) {
      var force = UI.tvForce && UI.tvForce.who === who ? UI.tvForce : null, first = !tvReg().first;
      if (force) UI.tvForce = null;
      if (force || first || tvGate(info)) tvx = tvPick(who, info, { first: first && !force, src: force ? force.src : null, force: !!force });
      if (tvx) {
        tvx.first = first && !force; tvx.force = !!force;
        tvLines = tvPool(who, tvx.id);
        var T0 = Object.assign({}, K.DEF && K.DEF.talk, (C.crowd && C.crowd.talk) || {}), Tw = +TVV('w', 15) || 0, Tz = +TVV('wz', 25) || 0;
        T0.w = Object.assign({}, T0.w || {}, { trivia: Tw }); T0.expert = Object.assign({}, T0.expert || {}, { trivia: Tz });
        ctx.talk = T0;
        ctx.trivia = { src: tvx.src, first: tvx.first, force: tvx.force, againP: +TVV('againP', 0.25), outP: +TVC('outP', 0.5) };
      }
    }
    // 架上（shelf）：他停那箱架上的一張；只講那張的專輯名、藝人（不說稀有度、星數、剋誰；§5.6）
    var bins = r && r.shop && r.shop.bins, shelf = info.bin && bins && Array.isArray(bins[info.bin]) ? bins[info.bin].filter(function (id) { return !!card(id); }) : [];
    if (shelf.length) {
      ctx.shelf = shelf;
      if (!expert && who !== 'owner') { var sc = card(shelf[Math.min(shelf.length - 1, Math.floor(K.hash01(reg.n + '#' + who + '#shelf') * shelf.length))]); vars.album = sc.album; vars.artist = sc.artist; }
    }
    var pick = function (kc) {
      var v = Object.assign({}, kc ? kc.vars : {}, vars);
      return K.chatPick({ who: who, pool: tvLines.length ? chatPool(pool, v).concat(tvLines) : chatPool(pool, v), seen: seen, n: reg.n, ctx: Object.assign({}, ctx, kc ? { card: kc } : {}) });
    };
    // v8.4 V4（rev4 B1；dev/v8/build/MAIN.md 第五輪；NOTES-U9）：認識他（met）、冷知識講過（tv.first／said）、這一趟講過那張（tvTrip）、全店間隔（tvGap）、周姐講過的那位（loreSaid）
    //   這幾樣「講過了」的記號包成 commit：冷知識那段（含第一次點熟客的保證段）＝那段第一泡真的出現（onShow）才寫；o.defer（askChat 先問、可能不用）＝不管哪一種都等第一泡；
    //   其他＝當場寫（跟以前一樣）。沒出現就收了（點別處、重新整理、離開）＝根本沒寫，下一次照樣保證講。reg.n、chatRecent 只是挑句子的種子，照舊當場記
    var done = function (res, kc) {
      if (!res || !res.lines || !res.lines.length) return null;
      reg.n++;
      var marks = [], commit = function () { if (commit.did) return; commit.did = true; marks.forEach(function (f) { f(); }); UI.chatDirty = true; };
      if (who === 'owner') reg.seen.owner = res.seen && !Array.isArray(res.seen) ? res.seen : reg.seen.owner;
      else if (who === 'passer') reg.seen.passer = Array.isArray(res.seen) ? res.seen : reg.seen.passer;
      else marks.push(function () {
        reg.met[who] = K.noteChat(reg.met[who], res, runTag);
        // 同一次來已經打過招呼（標題認識了他、按繼續他還在店裡）：這一趟算遇過了，之後再來也不講開場那句
        if ((info.cats || []).some(function (c) { return c === 'hello' || c === 'again'; })) reg.met[who].againAt = String(runTag);
      });
      UI.chatRecent[who] = res.recent || [];
      UI.chatDirty = true;
      var v = Object.assign({}, kc ? kc.vars : {}, vars), out = [];
      var quote = null;
      var fin = function (o2, late) {   // late＝等第一泡出現才 commit（掛在第一泡的 onShow）
        //   rev5 A（主線）：第一泡出現就寫進存檔（不等 chatEnd）：v8.4 V3 最後一泡等點、不會自己收，聽完直接重新整理／關分頁＝沒存到、下次整段重講
        if (late && out.length) out[0] = Object.assign({}, out[0], { onShow: function () { commit(); crowdChatEnd(); } }); else commit();
        return o2;
      };
      if (res.mode === 'trivia' && tvx) {
        // 冷知識段：開場（保證段＝hello 第 1 泡＋開場）→ 冷知識 1–2 泡（quote 泡、小字「《專輯》・站名」）→ 收尾；講的時候他手上拿著那張（hold）
        var tq = tvx.item.t.map(function (t) { return { text: t, quote: true, src: tvSrcText(tvx.id, tvx.item.src) }; });
        res.lines.forEach(function (l, i) {
          if (tq && i === res.quoteAt) { out = out.concat(tq); tq = null; }
          chatTexts(l).forEach(function (t) { out.push({ text: chatFill(t, v) }); });
        });
        if (tq) out = out.concat(tq);
        if (tvx.force && TRY) trySaidAdd(tvx.id + '#' + tvx.k);
        if (!tvx.force) marks.push(function () {
          var tv = tvReg();
          tv.said = tvx.said.filter(function (x) { return x !== tvx.id + '#' + tvx.k; }).concat([tvx.id + '#' + tvx.k]).slice(-(+TVC('ring', 400) || 400));
          tv.first = true;
          var tp = tvTrip(); tp.cards[tvx.id] = true; if (!tvx.first) tp.n++;
          UI.tvGap = 0;
        });
        UI.tvLast = { who: who, id: tvx.id, k: tvx.k, src: tvx.src, first: !!tvx.first, force: !!tvx.force, cat: res.cat };   // 測試、試玩面板用
        return fin({ bubbles: out, cat: res.cat === 'hello' ? 'hello' : 'trivia', hold: tvx.id, guar: !!tvx.first && !tvx.force }, !tvx.force || o.defer);   // guar＝這段是第一次點熟客的保證段
      }
      if (R[who] && !info.busy && tvOn()) marks.push(function () { UI.tvGap = (UI.tvGap == null ? +TVV('gap', 3) : UI.tvGap) + 1; });   // 全店熟客聊過幾段（兩段冷知識之間的間隔）
      if (res.mode === 'lore' && kc && kc.quotes) {
        quote = { text: kc.quotes[Math.min(kc.quotes.length - 1, Math.floor(K.hash01(reg.n + '#zhoujie#q') * kc.quotes.length))], quote: true,
          src: chatFill((C.crowdUi && C.crowdUi.src) || '{artist}', { artist: kc.artist }) };
      }
      res.lines.forEach(function (l, i) {
        if (quote && i === res.quoteAt) { out.push(quote); quote = null; }
        chatTexts(l).forEach(function (t) { out.push({ text: chatFill(t, v) }); });
      });
      if (quote) out.push(quote);
      if (kc && res.cat === 'know') marks.push(function () { loreSaid()[kc.id] = true; });
      return fin({ bubbles: out, cat: res.cat }, o.defer);
    };
    if (!expert || info.busy) return done(pick(null), null);
    // 周姐：先用欄位樣板的卡乾挑一次；挑到知識段才去讀 lore.json（不先載、不拖慢開店），讀到了改從「有摘句的藝人」挑卡（摘句 80／樣板 20）
    var G = zhouGroups(r, info.bin), fx = zhouPick(G, reg.n), plain = fx ? zhouCard(fx, null) : null;
    var res0 = pick(plain);
    if (!res0 || res0.cat !== 'know') return done(res0, plain);
    return loadLore().then(function () {
      var lx = UI.lore ? zhouPick(G, reg.n, function (x) { return !!loreOf(card(x.id)); }) : null;
      if (!lx) return done(res0, plain);
      var kc = zhouCard(lx, loreOf(card(lx.id))), rk = pick(kc);
      return rk ? done(rk, kc) : done(res0, plain);
    });
  }
  // 收泡泡、換畫面時才存（聊天計數只標 dirty；§8）
  function crowdChatEnd() { if (UI.chatDirty) { UI.chatDirty = false; persist(); } }   // v8.4 V4：保證段沒講到＝根本沒寫（crowdChatNow defer），不用再退回
  // 第一次的提示（§3.2）：dry＝只問要不要講；不然記 save.seen、存檔、回那句（老闆用聊天泡泡講）
  function crowdHint(kind, dry) {
    var key = kind === 'intro' ? 'crowdIntro' : kind === 'expertIntro' ? 'expertIntro' : null;
    var text = key && C.crowdUi && C.crowdUi[kind];
    if (!key || !text || !save || !save.seen || save.seen[key] || hush(key)) return dry ? false : null;
    // v8.4 V2（dev/v8/build/MAIN.md 第五輪；NOTES-U9）：已經認識任何一位熟客（regulars.met 有人）＝熟客介紹那則記成看過、不講（「想聊就點他們」已經做過了）；
    //   周姐那則（expertIntro）照舊（她是新的人；v8.5 X7 起認識周姐了也記成看過，見下一行）。只在一位一則排程開著時（v8 快照）；?v8=0、沒有快照照舊
    if (key === 'crowdIntro' && f1On(save.run) && Object.keys(regsOf().met || {}).length) { save.seen.crowdIntro = true; persist(); return dry ? false : null; }
    // v8.5 X7（VERIFY5 疑問 2；dev/v8/build/MAIN.md 第六輪；NOTES-U10）：已經認識周姐（regulars.met 有行家那位）＝周姐那則也記成看過、不講（同 V2 的條件：一位一則排程開著時）
    if (key === 'expertIntro' && f1On(save.run) && Object.keys(regsOf().met || {}).some(function (k) { return !!((C.regulars || {})[k] || {}).expert; })) { save.seen.expertIntro = true; persist(); return dry ? false : null; }
    if (dry) return f1Can(save.run, key);                         // v8.2 S3：一位一則（這一位排了別則＝先不講、不記看過）
    if (!f1Take(save.run, key)) return null;
    save.seen[key] = true; persist();
    return text;
  }
  // v8.5 X2（VERIFY5 疑問 4／rev5 E；dev/v8/build/MAIN.md 第六輪；NOTES-U10）：聊天泡泡擺放（shop.js bubbleFor）多看的，照優先：
  //   ♪ 收音機鈕（.np-ic，看得到時；外框＋點擊區 ::before 的延伸 上 4／右 12／下 5）＞委託開著時（來客畫面）那一箱的熱點；說話的人 shop.js 自己算（排最後）。
  //   這一趟沒有 v8 快照（?v8=0、舊一趟、標題沒有進行中的一趟）＝null：泡泡照現行擺（X6 沒把這條列進 v8 關也生效的例外）
  function crowdBubAvoid() {
    var r = save && save.run;
    if (!r || !['tag', 'blind', 'ask', 'doc', 'loot'].some(function (k) { return v8r(r, k); })) return null;
    var out = [], ic = BGM.ic, q = null;
    // v8.6 Y2（rev6 A 附帶；NOTES-U11a）：♪ 是 .off（聲音或背景音樂關：灰、點不了）＝不用讓它（那一項回 null），泡泡不必為了它改去別的位置
    if (ic && ic.isConnected && ic.style.display !== 'none' && !ic.classList.contains('off')) { q = ic.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0)) q = null; }
    out.push(q ? { box: { l: q.left, t: q.top - 4, r: q.right + 12, b: q.bottom + 5 } } : null);
    var A = UI.screen === 'night' ? askNow() : null;
    out.push(askOpen(A) && A.bin ? { hot: 'bin:' + A.bin } : null);
    return out;
  }
  // 老闆其他話講完、沒有別人在講（挑戰者開場白、教學泡泡）
  function crowdQuiet() {
    if ((UI.oSayTill || 0) > Date.now()) return false;
    var a = app(); return !(a && (qs('.ds-say:not(.chat)', a) || qs('.lb-toast:not(.out)', a) || qs('.lb-sheet', a)));   // 店內通知（吐司）、面板也算在講
  }
  // UI.sayTill（§5.2）：老闆或任何聊天中的人講到幾時（挑戰者走到對戰台的開場白等它、客人去結帳看它）
  function sayTill() { return Math.max(UI.oSayTill || 0, +crowdCall('chatTill') || 0); }
  // 老闆「聊聊」：C.ownerChat 一段；一個空檔最多 3 段（同熟客），之後回到 ownerHint
  function ownerTalk9(live) {                             // 小選單的「聊聊」。片況（2026-12-24）：上一位客人那場播壞了一張＝這一晚第一次先講它，之後照舊
    var r = save.run, K = condK(r);
    if (K && UI.brokeTalk !== r.pos && (r.cond.lost || []).some(function (x) { return x && x.pos === r.pos - 1; })) { UI.brokeTalk = r.pos; stageSay('o', K.say('brokeTalk'), 'owner', 2600); return; }
    if (live) ownerChatBeat(); else stageSay('o', line('ownerHint', 'night'), 'owner', 2600);
  }
  function ownerChatBeat() {
    var K = W.DipCrowdCore, tag = save.run && K ? K.seqTag(save.run) : '';
    if (!UI.ownerChatN || UI.ownerChatN.tag !== tag) UI.ownerChatN = { tag: tag, n: 0 };
    var max = (C.crowd && C.crowd.talk && C.crowd.talk.beatsPerVisit) || 3;
    // v8.6 Y4（rev6 D2；dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：X9（最後一泡等點）只在這一趟有 v8 快照時；v8 關（?v8=0、沒有快照）照舊計時
    //   （v8 關沒有 X2 的泡泡擺放，老闆等點那泡會蓋住 ♪、吃掉那一下）
    if (UI.ownerChatN.n < max && crowdChatOn() && crowdCall('ownerTalk', null, { tap: v8Any(save.run) })) { UI.ownerChatN.n++; return; }
    stageSay('o', line('ownerHint', 'night'), 'owner', 2600);
  }
  // 存檔 save.regulars（§8；不升 SAVE_V）：不是物件 → 預設；數字不是非負整數 → 0；againAt 不是字串或超過 40 字 → ''；
  //   seen 每一類只留字串、最多 64 筆（執行期再照池子大小砍、不認得的 id chatPick 自己丟）；met 只留 C.regulars 的鍵
  function fixRegulars(x) {
    var R = C.regulars || {}, o = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    var nn = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v ? v : 0; };
    var obj = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
    var ids = function (a) { return (Array.isArray(a) ? a : []).filter(function (s) { return typeof s === 'string'; }).slice(-64); };
    var cats = function (v) { var out = {}; v = obj(v); Object.keys(v).forEach(function (k) { if (Array.isArray(v[k])) out[k] = ids(v[k]); }); return out; };
    var met = {}, M = obj(o.met);
    Object.keys(M).forEach(function (id) {
      if (!R[id] || !M[id] || typeof M[id] !== 'object' || Array.isArray(M[id])) return;
      var e = M[id];
      met[id] = { talks: nn(e.talks), againAt: typeof e.againAt === 'string' && e.againAt.length <= 40 ? e.againAt : '', seen: cats(e.seen) };
    });
    var sn = obj(o.seen), en = obj(o.enc);
    var out = { v: 1, n: nn(o.n), met: met, seen: { passer: ids(sn.passer), owner: cats(sn.owner) },
      enc: { offered: nn(en.offered), fought: nn(en.fought), won: nn(en.won), lost: nn(en.lost) } };
    // v6 第 4 段冷知識：tv＝{ first（第一次點熟客的保證段講過了）, said（講過的條目 '卡 id#k'，≤400）}；舊檔沒有＝不加（用到才建，C.trivia 關著＝存檔形狀照舊）
    if (o.tv != null) { var tv = obj(o.tv); out.tv = { first: tv.first === true, said: (Array.isArray(tv.said) ? tv.said : []).filter(function (x) { return typeof x === 'string' && x.length <= 300; }).slice(-400) }; }
    return out;
  }
  // iOS < 15.4 沒有 svh：100vh 會比可視區高。改用可視高。
  function svhFallback() {
    var ok = false; try { ok = !!(W.CSS && CSS.supports && CSS.supports('height', '100svh')); } catch (_) {}
    if (ok) return;
    var fit = function () { var a = app(); if (!a) return; var h = W.visualViewport ? Math.min(W.innerHeight, W.visualViewport.height) : W.innerHeight; if (h > 0) a.style.height = Math.round(h) + 'px'; };
    fit(); W.addEventListener('resize', fit); if (W.visualViewport) W.visualViewport.addEventListener('resize', fit);
  }
  function configTut() {
    var T = TUT(); if (!T || typeof T.configure !== 'function') return;
    try {
      T.configure({ stage: UI.stage, content: C, save: function () { return UI.tutReplay ? (UI.replaySave || (UI.replaySave = { seen: {}, learned: {} })) : save; }, persist: persist, selfGo: selfGo, hush: function (k) { return !UI.tutReplay && hush(k); },
        onEnd: function (how) { if ((how === 'done' || how === 'skipped' || how === 'released') && !UI.tutReplay) { save.tutorialDone = true; if (save.run) save.run.tut = false; persist(); } } });
    } catch (e) { console.error(e); }
  }
  // ======================================================================= 背景音樂（第 I 波 §4；店主 11-20 第 4 點「平時沒有對戰的時候 播放自己唱片包裡的專輯 隨機輪流放 並且在收音機那邊彈出顯示正在播放的音樂」）
  //   哪些畫面：有 run 的來客（含攤位）、領獎、說情（go('scene', {bgm:true})）。對決、序章與劇本、你家、台北地圖、結算、標題都不輪播（v6-6：輪播那首約 0.8 秒淡出停；原本放完才停）。
  //   放什麼：這一趟包包裡有試聽的（王牌、頂點卡不放；卡池的卡等 cards-media.json 套上才有試聽）；樂歷 Lv5 起 ⏸ 可選「包包＋唱片櫃」＝每輪包包放完多一張唱片櫃的。
  //   UI.playlist（只在記憶體，重新整理重洗）：hash01(seedKey#runNo#bgm#第幾輪) 排序、照順序放、每張放過一次才重洗（已在快取的排前面、剛放完那張不排第一）；
  //     這一輪新收進包包的插到最前面；賣掉的跳過；攤位「店裡唱盤」放上去那張（bgmFront）馬上放、佇列接著。
  //   優先序：玩家點的（試聽機、唱片資訊、收音機轉頻率、店裡唱盤、你家）＞劇本＞勝利曲＞輪播：輪播只在沒有歌在放時接下一首
  //     （自然放完 400 ms 後；maxMs 淡出靠 fx music.onIdle 1.5 秒；唱片資訊、試聽機、收音機面板關掉 1.5 秒後看一次）。
  //   抓不到跳下一首（連試 3 首都不行＝60 秒後再試）；行動網路、一次造訪新抓滿 30 首＝只放快取裡的；10 分鐘沒點畫面＝淡出停，下一次點擊接著放；
  //   v6-6：不再跟著 iPhone 靜音鍵（fx BGM_MUTE_SWITCH 關；session 'ambient' 只是「這首是輪播的」記號）；淡入 1.2 秒（fadeIn）、淡出約 0.8 秒（fadeOut：換曲、停、⏸ 關聲音、離開輪播畫面）。⏸：背景音樂 開／關（save.settings.bgm；沒設＝開，saveData 時關）、音樂音量（musicVol）、Lv5 起 背景音樂放（bgmSrc）。
  //   收音機旁（.np-ic／.np-pop，DOM，不畫進 canvas）：♪ 小圖示（有歌時一直在；聲音或背景音樂關＝灰、沒字；這次造訪還沒點過畫面＝「點我放歌」）＋
  //     「♪ 正在播放／藝人《專輯》」泡泡：第一首、點 ♪、或距離上一次展開 ≥2 分鐘又換了一張才展開，停 6 秒；試聽機、收音機面板、唱片資訊開著時不展開；
  //     位置照順序試收音機上方、左下、正左、正下，選第一個整個在鏡頭裡、不蓋小熱點（牆上封面、海報、櫃檯「正在放」）、名牌、泡泡、吐司、熟客人物矩形、底部面板的；
  //     自動展開擺不下再試一次「可以蓋小熱點、照樣不蓋人」（post 審查：360／375 上方那兩格一定撞牆上封面）；都不行＝只有小圖示（不吃掉第一首／2 分鐘的額度，8 秒內再試）；
  //     點 ♪ 才依序放寬（不看人物 → 也不看小熱點）。鏡頭在動、熟客在聊天、聊天剛收 0.6 秒內、切磋挑戰者走過來到嗆完（第一次再加老闆提示講完）（自動展開）＝等（等的不算進 8 秒，最多多等 20 秒；第三輪審查 F4／F5）；聊天中點 ♪＝避開聊天泡泡擺。
  //     ♪ 被鏡頭夾到上緣往下移、點擊區疊到點得到的小熱點＝藏起來（第三輪審查 F3：切磋戰利品列）。
  //     展開中：走過的熟客不擠掉（只有名牌、泡泡、面板、出鏡頭才換位置／收）；被吐司疊到＝淡掉、計時停住，吐司走了再出來；還沒停滿就被擠掉＝額度退回、這首再排一次。
  //     熟客聊天泡泡優先：聊天泡泡一出來，展開中的泡泡收成小圖示。泡泡只是字卡（不擋點擊：兩尺寸每個候選位置都蓋得到挖寶箱的點擊點）；
  //     第二行「藝人《專輯》」一行截斷，放不下的展開 1.1 秒後慢慢捲到尾巴（post 審查：專輯名多半在被截掉的那段）。
  //     點 ♪＝展開 6 秒、泡泡開著再點 ♪＝那張的唱片資訊（第 I 波修正輪，審查 L11）。♪ 在名牌、泡泡底下（z 4），右上角被泡泡疊到就換位置。
  //   只顯示卡片欄位（藝人《專輯》），不寫曲名（沒有資料，不編）。櫃檯唱盤的封面跟著正在放的那張（stage.setNow；對決中不換、停了回 dip.json 那張）。
  //   ftok＝fx 那一次 play 的號碼（cancel 用）；hidPend＝切背景期間有一首該接沒接（回前景點一下接著放）；liveAt＝最後一次確定在響；tapWant＝點 ♪ 時還沒響（響了再展開）
  //   popLvl／popIdx＝展開中那個位置放寬到第幾層（NP_LV）／第幾個候選；popTap＝這次是點 ♪ 開的；popPrev＝展開前的「第一首／上一次展開」（提早被擠掉＝退回額度）；
  //   popChat＝展開時熟客已經在聊天（點 ♪ 開的：那一段聊天不收，下一段聊天出來才收）；popRe＝這首提早收掉後已經再排過一次；mqT＝第二行捲動的計時；
  //   popEnd＝該收的時刻（被吐司藏起來的時間往後延）；duckAt＝開始被吐司藏起來的時刻；closeWhy＝上一次提早收的原因（e2e／除錯看）；raf、camKey、camAt＝每一格看鏡頭動了沒（最後動的時間）；radioSt／radioArt＝收音機熱點的美術座標（找一次）
  var BGM = { zone: false, first: false, cur: null, mine: false, tok: 0, ftok: 0, loading: false, fails: 0, retryT: 0, resumeT: 0, idleT: 0, idle: false, hidPend: false, fetched: 0, liveAt: -1e9, tapWant: 0, lastOn: null, chatAt: -1e9,
    popAt: -1e9, popT: 0, popOpen: false, popId: null, popTry: null, popLvl: 0, popTap: false, popIdx: 0, popPrev: null, popChat: false, popRe: false, mqT: 0, popEnd: 0, duckAt: 0, ic: null, pop: null, icMode: null, iv: 0, raf: 0, camKey: '', camAt: -1e9, radioSt: null, radioArt: null };
  function BU(k, o) { var U = (C && C.bgm && C.bgm.ui) || {}; return fill(typeof U[k] === 'string' ? U[k] : '', o || {}); }
  function bgmCfg(k, d) { var v = C && C.bgm && C.bgm[k]; return typeof v === 'number' && isFinite(v) ? v : d; }
  function bgmOn() {
    var b = save && save.settings && save.settings.bgm; if (b === true || b === false) return b;
    try { return !(W.navigator.connection && W.navigator.connection.saveData); } catch (_) { return true; }
  }
  function bgmVols() { var V = C && C.bgm && C.bgm.vols; return Array.isArray(V) && V.length === 3 ? V : [0.3, 0.5, 0.7]; }
  function bgmVol() { var V = bgmVols(), v = save && save.settings && save.settings.musicVol; return V.indexOf(v) >= 0 ? v : V[1]; }
  function bgmVolName() { var N = (C.bgm && C.bgm.ui && C.bgm.ui.volNames) || [], i = bgmVols().indexOf(bgmVol()); return N[i] || ''; }
  function bgmShelfOpen() {
    if (!careerOk() || !E.ladderList) return false;
    try { return E.ladderList(C, careerLv().level, V9Q).some(function (L) { return L.key === 'bgmShelf' && L.open; }); } catch (_) { return false; }
  }
  // 行動網路（沒有 navigator.connection 的瀏覽器照 Wi-Fi 算）
  function bgmCell() { try { var n = W.navigator.connection; return !!(n && (n.type === 'cellular' || /^(slow-2g|2g|3g)$/.test(n.effectiveType || ''))); } catch (_) { return false; } }
  // 'on'｜'locked'（偏好開著、這次造訪還沒點過畫面）｜'off'（玩家自己關了聲音）
  function sndState() {
    var f = FX(); if (!f || (save && save.settings && save.settings.sound === false)) return 'off';
    try { return f.soundState ? f.soundState() : (f.soundOn() ? 'on' : 'off'); } catch (_) { return 'off'; }
  }
  function bgmZoneNow() {
    var r = save && save.run, s = UI.screen;
    if (!r || r.prologue === 'pending' || UI.tune || UI.tutReplay) return false;
    return s === 'night' || s === 'pre' || s === 'reward' || (s === 'scene' && !!(UI.params && UI.params.bgm));
  }
  // 有歌在放（或已經接上、context 正在 resume）／在抓：輪播不另外開一首
  function bgmBusy() { var f = FX(); try { return !!(f && f.music && (f.music.playing() || (f.music.loading && f.music.loading()) || (f.music.session && f.music.session() && !bgmHidden()))); } catch (_) { return false; } }
  // fx 那首接上了（回前景點一下時 AudioContext 還在 resume，playing() 會晚一拍才是 true）
  //   v6-6（店主 11-28「收音機那邊正在播放但沒有背景音樂」）：看 fx music.audible()＝在響、或剛開始放 1.5 秒內 context 還在 resume；
  //   context 卡住更久（iOS 被打斷、resume 被擋）＝不算在響：不寫「正在播放」，fx soundState 回 'locked'＝收音機旁「點我放歌」
  function bgmSounding() { var f = FX(); try { return !!(f && f.music && (f.music.audible ? f.music.audible() : (f.music.playing() || (f.music.session && f.music.session() && !bgmHidden())))); } catch (_) { return false; } }
  function bgmHidden() { try { return !!D.hidden; } catch (_) { return false; } }
  // ---- 對決音樂（C.duelMusic；怎麼放寫在 duel.js「對決音樂」）：⏸「背景音樂」關、10 分鐘沒點畫面＝不放；行動網路、一次造訪新抓滿 fetchMax 首＝只放抓過的
  var MUD = { got: {}, n: 0 };
  function duelMuOn() { var M = C && C.duelMusic; return !!M && M.on !== false && QS.mu !== '0'; }
  function duelMu() {
    var max = C.duelMusic.fetchMax > 0 ? C.duelMusic.fetchMax : 1e9;
    return { on: function () { return duelMuOn() && bgmOn() && !BGM.idle; }, cell: function () { return bgmCell() || MUD.n >= max; }, got: function (u) { if (u && !MUD.got[u]) { MUD.got[u] = 1; MUD.n++; } } };
  }
  // ---- 佇列
  function plAces() { return TIERS.map(function (t) { return C.aces[t]; }); }
  // 王牌、頂點卡不放（§4.2-2）：三張預設王牌、這一趟的王牌（?apex=1 挑了頂點卡當王牌＝那張）、有 tier 的頂點卡（E.canSeed 為 false；?apex=1 打倒藏家拿到的；第三輪審查 F2）
  function plSkip(id) { var r = save.run; return id === aceIdOf(r) || plAces().indexOf(id) >= 0 || !E.canSeed(C, id); }
  function plBag() {
    var r = save.run, out = [];
    (r.bag || []).forEach(function (id) { var c = card(id); if (c && c.previewUrl && cardVis(id) && out.indexOf(id) < 0 && !plSkip(id)) out.push(id); });
    return out;
  }
  function plShelf(P) {
    if (save.settings.bgmSrc !== 'both' || !bgmShelfOpen()) return [];
    var h = function (id) { return E.hash01(P.key + '#bgmShelf#' + id); };
    return Object.keys(save.shelf || {}).filter(function (id) { var c = card(id); return c && c.previewUrl && isOwned(id) && cardVis(id) && P.bag.indexOf(id) < 0 && !plSkip(id); })
      .sort(function (a, b) { return h(a) - h(b); });
  }
  function plCached(id) { var f = FX(), c = card(id); try { return !!(f && f.music && f.music.cached && c && c.previewUrl && f.music.cached(c.previewUrl)); } catch (_) { return false; } }
  // 快取裡有（抓完了或正在抓）＝這一下不會多一次下載
  function plInCache(id) { var f = FX(), c = card(id); try { return !!(f && f.music && c && c.previewUrl && (f.music.inCache ? f.music.inCache(c.previewUrl) : f.music.cached(c.previewUrl))); } catch (_) { return false; } }
  function plOnlyCached() { return bgmCell() || BGM.fetched >= bgmCfg('fetchMax', 30); }
  function plState() {
    var r = save.run, key = r.seedKey + '#' + r.runNo, P = UI.playlist;
    if (!P || P.key !== key) P = UI.playlist = { key: key, cycle: 0, queue: [], known: null, last: null, front: null, shelfDue: false, shelfN: 0, bag: [] };
    var bag = plBag();
    if (!P.known) { P.known = {}; bag.forEach(function (id) { P.known[id] = 1; }); }
    else bag.forEach(function (id) { if (!P.known[id]) { P.known[id] = 1; P.queue = [id].concat(P.queue.filter(function (x) { return x !== id; })); } });   // 這一輪新收的：插到最前面
    P.queue = P.queue.filter(function (id) { return bag.indexOf(id) >= 0; });                                                                                 // 賣掉的跳過
    P.bag = bag;
    if (P.front && cdOn(r) && E.condLost(r).indexOf(P.front) >= 0) P.front = null;          // 片況（2026-12-24）：等著要放的那張播壞了＝跳過
    return P;
  }
  function plShuffle(P) {
    P.cycle++;
    var h = function (id) { return E.hash01(P.key + '#bgm#' + P.cycle + '#' + id); };
    var q = P.bag.slice().sort(function (a, b) { return h(a) - h(b); });
    q = q.filter(plCached).concat(q.filter(function (id) { return !plCached(id); }));   // 已在快取的排前面
    if (q.length > 1 && q[0] === P.last) q.push(q.shift());                             // 剛放完那張不排第一
    P.queue = q; P.shelfDue = true;
  }
  // 下一首：take＝拿走（輪到它了）；false＝只看（預抓）
  function plNext(take) {
    if (!save.run) return null;
    var P = plState(), ok = plOnlyCached() ? plCached : function () { return true; };
    if (P.front) { var fr = P.front; if (take) { P.front = null; P.last = fr; } return fr; }
    var pick = function () { for (var i = 0; i < P.queue.length; i++) if (ok(P.queue[i])) return take ? P.queue.splice(i, 1)[0] : P.queue[i]; return null; };
    var id = pick();
    if (!id && take) {
      if (P.shelfDue) { P.shelfDue = false; var sh = plShelf(P).filter(ok); if (sh.length) id = sh[P.shelfN++ % sh.length]; }   // 包包放完一輪：唱片櫃一張（Lv5 包包＋唱片櫃）
      if (!id && P.bag.length) { plShuffle(P); id = pick(); }
    }
    if (id && take) P.last = id;
    return id;
  }
  // ---- 放
  function bgmNext(o) {
    o = o || {};
    var f = FX(); if (!f || !f.music || !BGM.zone || !save.run) return;
    clearTimeout(BGM.retryT); BGM.retryT = 0; clearTimeout(BGM.resumeT); BGM.resumeT = 0;
    if (!bgmOn() || BGM.idle || sndState() === 'off') { npSync(); return; }
    // 切到背景（審查 H1）：背景裡排著的計時器（接回、重試、放完接下一首）到點也叫到這裡——不放、不拿佇列（B13 切背景停）；回前景點一下再接著放（bgmTap）
    if (bgmHidden()) { BGM.hidPend = true; return; }
    var P = plState();
    try { if (f.music.cacheFor) f.music.cacheFor(P.bag.length + (plShelf(P).length ? 1 : 0)); } catch (_) {}
    var id = plNext(true), c = id ? card(id) : null;
    if (!c) { BGM.cur = null; BGM.mine = false; BGM.liveAt = -1e9; npSync(); return; }   // 沒有可放的（卡池媒體還沒到、行動網路沒有下載過的）：不輪播、不出泡泡
    var tok = ++BGM.tok, why = {}, p = null;
    // 一次造訪新抓上限（審查 M6）：照「這一下會不會真的下載」算——逾時放棄的那首 fetch 照樣整首下載完，也要算
    if (!plInCache(id)) BGM.fetched++;
    BGM.cur = id; BGM.mine = true; BGM.loading = true;
    // giveUpMs：背景音樂沒有動畫要對拍，抓檔等久一點（慢網路 1 MB 要 3 秒上下；fx 預設 2.5 秒會讓每首都逾時、每 3 首停 60 秒）
    try { p = f.music.play(c, { fadeMs: bgmCfg('fadeIn', 1200), session: o.front ? undefined : 'ambient', exclusive: !!o.front, giveUpMs: bgmCfg('giveUpMs', 12000), why: why }); } catch (e) { console.error(e); }
    BGM.ftok = why.tok || 0;
    npSync();
    bgmWatch(tok, id, p, why);
  }
  // 等輪播那一次 play 的結果（bgmNext 自己放的、bgmAdopt 接管 fx 接回的那一次）
  function bgmWatch(tok, id, p, why) {
    Promise.resolve(p).then(function (ok) {
      if (tok !== BGM.tok) return;
      BGM.loading = false; BGM.ftok = 0;
      if (ok) { BGM.fails = 0; bgmPreload(); npSync(); return; }
      if (why.r === 'silent' || why.r === 'hidden') { npSync(); return; }             // 還沒點過畫面／抓到一半切背景：唱盤上那張換了、不出聲（回前景點一下 fx 從頭放這張）
      if (why.r === 'stale') { if (BGM.cur === id) BGM.mine = false; npSync(); return; }   // 玩家點的蓋過去了
      if (!BGM.zone) return;
      BGM.fails++;                                                                     // 抓不到：跳下一首；連 3 首都不行＝60 秒後再試
      if (BGM.fails >= bgmCfg('tries', 3)) {
        BGM.fails = 0; BGM.cur = null; BGM.mine = false; BGM.liveAt = -1e9; npSync();
        BGM.retryT = setTimeout(function () { BGM.retryT = 0; bgmKick(); }, bgmCfg('retryMs', 60000));
        return;
      }
      bgmNext();
    }, function () { if (tok === BGM.tok) { BGM.loading = false; BGM.ftok = 0; } });
  }
  // fx 接回唱盤上那張（music.onResume：「點我放歌」、聲音重開、回前景點一下）：是輪播那張（'ambient'）＝交給輪播管——
  //   抓不到照樣跳下一首、離開輪播畫面／關背景音樂時作廢（第 I 波 post 審查 K：不然慢網路點了「點我放歌」2.5 秒放棄之後就沒人接、一直沒聲音）
  function bgmAdopt(info) {
    if (!info || info.session !== 'ambient' || !info.card || !info.p || !BGM.zone) return;
    clearTimeout(BGM.retryT); BGM.retryT = 0; clearTimeout(BGM.resumeT); BGM.resumeT = 0;
    var tok = ++BGM.tok, id = info.card.id;
    BGM.cur = id; BGM.mine = true; BGM.loading = true; BGM.ftok = info.tok || 0;
    npSync();
    bgmWatch(tok, id, info.p, info.why || {});
  }
  // 取消還在抓的那首輪播（離開輪播畫面、⏸ 關背景音樂、閒置停；審查 H2／M3）：fx 那一次 play 作廢（抓完也不響）、那張放回佇列最前面（下次接著）
  function bgmCancel() {
    if (!BGM.loading) return;
    var f = FX(), id = BGM.cur;
    BGM.tok++; BGM.loading = false;
    try { if (BGM.ftok && f && f.music && f.music.cancel) f.music.cancel(BGM.ftok); } catch (_) {}
    BGM.ftok = 0;
    plBack(id);
    BGM.cur = null; BGM.mine = false;
  }
  // 那張沒放到就作廢了：放回佇列最前面（下次接著；還在包包裡、佇列裡沒有才放）
  function plBack(id) { var P = UI.playlist; if (id && P && P.queue.indexOf(id) < 0 && (P.bag || []).indexOf(id) >= 0) P.queue.unshift(id); }
  // 輪播那首（'ambient'）停掉；玩家點的、店裡唱盤照放。沒在響、但切背景時記下的（回前景會從頭放）是輪播的＝也清掉
  function bgmStopAmbient(ms) {
    var f = FX(); if (!f || !f.music) return;
    try {
      var ss = f.music.session ? f.music.session() : null, pd = f.music.pending ? f.music.pending() : null;
      if (ss === 'ambient') f.music.stop({ fadeMs: ms });
      else if (!ss && pd && pd.session === 'ambient') f.music.stop({ fadeMs: 0 });
    } catch (_) {}
  }
  // 預抓下一首（只抓一首；背景音樂關、行動網路、新抓滿上限、閒置、切背景、已在快取＝不抓）
  function bgmPreload() {
    var f = FX(); if (!f || !f.music || !f.music.preload || !BGM.zone || !bgmOn() || BGM.idle || bgmHidden() || !soundOn() || plOnlyCached()) return;
    var id = plNext(false), c = id ? card(id) : null;
    if (!c || id === BGM.cur || plInCache(id)) return;
    BGM.fetched++;
    try { f.music.preload([c]); } catch (_) {}
  }
  // 進輪播畫面、重畫：沒有歌在放就放下一首（沒點過畫面＝只換唱盤上那張）
  function bgmStart() {
    var f = FX(); if (!f || !f.music || !BGM.zone) return;
    npSync();
    if (!bgmOn() || BGM.idle || BGM.retryT || BGM.loading) return;
    var st = sndState(); if (st === 'off') return;
    if (st === 'locked') { if (!f.music.current()) bgmNext(); return; }
    if (bgmBusy()) { bgmResume(4000); return; }   // 勝利曲、玩家點的在放：等它放完（抓不到不會發 ended：4 秒後再看一次）
    bgmNext();
  }
  // 玩家點的那首放完、唱片資訊／試聽機／收音機面板關掉：一會兒後沒有歌在放就接回輪播（佇列接著）
  function bgmResume(ms) {
    clearTimeout(BGM.resumeT);
    BGM.resumeT = setTimeout(function () { BGM.resumeT = 0; bgmKick(); }, ms == null ? bgmCfg('resumeMs', 1500) : ms);
  }
  // 到點再看一次：沒有歌＝放下一首；輪播自己那首在抓＝等它的結果（bgmWatch）；別人那首（玩家點的）還在抓、沒在響＝過 1.5 秒再看
  //   （抓不到不會發 ended／idle：不再看一次，輪播就整條停到下一次換畫面；第 I 波 post 審查 A）。在響＝放完會發 ended／idle
  function bgmKick() {
    if (!BGM.zone || BGM.loading) return;
    if (!bgmBusy()) { bgmNext(); return; }
    if (!bgmSounding()) bgmResume(1500);
  }
  // 「店裡唱盤」攤（stalls.js）放上去那張：插到佇列最前面、馬上放；不在輪播畫面或背景音樂關＝照舊直接放
  function bgmFront(id) {
    var c = card(id), f = FX(); if (!c || !f || !f.music) return;
    if (!BGM.zone || !bgmOn() || !save.run) { if (c.previewUrl && soundOn()) try { f.music.play(c, { fadeMs: 600 }); } catch (e) { console.error(e); } return; }
    var P = plState(); P.queue = P.queue.filter(function (x) { return x !== id; }); P.front = id;
    BGM.idle = false;
    bgmNext({ front: true });
  }
  // ⏸「背景音樂」切了：關＝還在抓的那首作廢、正在響的輪播停（審查 M3）；玩家點的照放
  function bgmToggled() {
    if (bgmOn()) { BGM.idle = false; if (BGM.zone) bgmStart(); return; }
    clearTimeout(BGM.retryT); BGM.retryT = 0; clearTimeout(BGM.resumeT); BGM.resumeT = 0;
    bgmCancel(); bgmStopAmbient(800);
    BGM.cur = null; BGM.mine = false; npClose(true); npSync();
  }
  // 換畫面（go 的最後）：進／出輪播畫面
  function bgmSync() {
    if (!save) return;
    if (UI.screen !== 'duel') { var f = FX(), cur = null; try { cur = f && f.music && f.music.current ? f.music.current() : null; } catch (_) {} stg('setNow', cur ? cur.id : null); }   // 對決裡響起的勝利曲：出了對決才換上櫃檯
    if (!bgmZoneNow()) { if (BGM.zone) bgmLeave(); return; }
    if (!BGM.zone) { BGM.zone = true; BGM.first = true; BGM.camKey = ''; BGM.camAt = now(); npLoop(true); }   // camAt：進畫面的鏡頭移動常常晚一兩格才開始，先當它在動
    bgmStart();
  }
  // 出輪播畫面：排著的接回／重試收掉、還在抓的那首作廢（不然抓完會在對決、標題、劇本裡響起來；審查 H2）；audioSession 切回 'playback'（對決音效不跟著靜音鍵；審查 M4）
  function bgmLeave() {
    BGM.zone = false; BGM.first = false; BGM.fails = 0; BGM.hidPend = false; BGM.tapWant = 0;
    clearTimeout(BGM.retryT); BGM.retryT = 0; clearTimeout(BGM.resumeT); BGM.resumeT = 0;
    bgmCancel();
    var f = FX();
    // 唱盤上留著的是輪播那首、但已經沒在響（放完、接下一首的空檔）＝收掉（對決、標題的 ⏸ 不會寫「暫停中」那張、回前景也不會又放它）；還在響＝照舊放完
    //   唱盤上還沒有任何一張、但 fx 記著輪播那首要接回（新開頁第一首還在抓時 ⏸ 關聲音：mute() 記成 pending 'ambient'、M.card 還是空的）＝也清掉
    //   （第 I 波第三輪審查 F1：不然在對決裡打開聲音，fx 照 'ambient' 放輪播那首、audioSession 被切成跟著靜音鍵）；別人那首還在抓＝不動（stop 會把它作廢）
    // v6-6（店主 11-28「確保背景音樂可以淡入淡出」）：輪播那首還在響＝約 0.8 秒淡出再停（原本放完才停：回標題、你家、劇本還聽得到二三十秒）；玩家點的照放。
    //   新畫面自己的那首（劇本、切磋的押注曲）已經在抓＝不 stop（會把它作廢）：它一響，fx 就把輪播那首用 0.8 秒淡掉
    try { if (f && f.music && f.music.session && f.music.session() === 'ambient' && !(f.music.loading && f.music.loading())) f.music.stop({ fadeMs: bgmCfg('fadeOut', 800) }); } catch (_) {}
    try { var pd = f && f.music && f.music.pending ? f.music.pending() : null, cu = f && f.music && f.music.current ? f.music.current() : null,
      ld = !!(f && f.music && f.music.loading && f.music.loading());
      var clr = !cu && !ld && pd && pd.session === 'ambient';   // 那首一聲都沒響過＝清掉之後放回佇列最前面（跟 bgmCancel 一樣，這一輪不會少放一張）
      if (!bgmSounding() && ((cu && (cu.id === BGM.cur || cu.id === BGM.lastOn || (pd && pd.session === 'ambient'))) || clr)) { f.music.stop({ fadeMs: 0 }); if (clr) plBack(pd.card.id); } } catch (_) {}
    try { if (f && f.sessionPlayback) f.sessionPlayback(); } catch (_) {}   // 輪播那首還在響（回標題）＝fx 先不切，下一次點畫面再切（bgmTap）
    npLoop(false); npClose(true); npHide();
  }
  // fx music.onChange：櫃檯唱盤換封面；輪播那首真的響了＝看要不要展開泡泡
  function bgmOnChange(c) {
    if (UI.screen !== 'duel') stg('setNow', c && !UI.nowHide ? c.id : null);   // nowHide＝序章猜歌之前；對決中不換；停了回 dip.json 那張
    if (!BGM.zone) return;
    var f = FX(), on = !!(c && bgmSounding()), amb = false;
    try { amb = on && !!f.music.session && f.music.session() === 'ambient'; } catch (_) {}
    if (amb) BGM.cur = c.id;                                      // fx 自己接回來的輪播（回前景點一下、聲音重開、唱片資訊關掉）也是輪播的：⏸ 關背景音樂、閒置停得掉（審查 M5）
    BGM.mine = !!(c && BGM.cur && c.id === BGM.cur);
    if (on) BGM.liveAt = now();
    if (on && BGM.mine) BGM.lastOn = c.id;                       // 最後一首真的響過的輪播（離開輪播畫面時唱盤上還是它、又沒在響＝收掉）
    if (on && BGM.tapWant > now()) { BGM.tapWant = 0; npOpen(c, { tap: true }); }   // 點 ♪ 時還在抓／換歌空檔：響了再展開
    else if (BGM.mine && on) {
      if (BGM.first || now() - BGM.popAt >= bgmCfg('popGap', 120000)) npOpen(c);
      else npBump();
    } else if (on) npBump();
    if (BGM.popOpen && c && BGM.popId !== c.id && BGM.pop) npText(c);   // 展開中換了歌：字跟著換（不重新計時）
    npSync();
  }
  // 點畫面（document 捕獲）：閒置計時重算；閒置停了、切背景期間該接下一首的＝接著放
  function bgmTap() {
    clearTimeout(BGM.idleT);
    BGM.idleT = setTimeout(bgmIdleOut, bgmCfg('idleMs', 600000));
    if (!BGM.zone) { var f = FX(); try { if (f && f.sessionPlayback) f.sessionPlayback(); } catch (_) {} }   // 出了輪播畫面、輪播那首放完之後的第一下：切回 'playback'（審查 M4）
    if (!BGM.idle && !BGM.hidPend) return;
    BGM.idle = false; BGM.hidPend = false;
    if (!BGM.zone) return;
    // 等這一下的其他捕獲處理跑完再看（fx 回前景那一下會先把切走時那首從頭放）：已經有歌在放／在抓＝不另外開一首（審查 M5）
    setTimeout(function () { if (BGM.zone) bgmStart(); }, 0);
  }
  // 10 分鐘沒點畫面：還在抓的作廢、輪播那首淡出停、不再預抓；下一次點擊接著放
  function bgmIdleOut() {
    BGM.idle = true;
    clearTimeout(BGM.retryT); BGM.retryT = 0; clearTimeout(BGM.resumeT); BGM.resumeT = 0;
    if (BGM.zone) {
      bgmCancel();
      var f = FX(); try { if (f && f.music && f.music.session && f.music.session() === 'ambient') f.music.stop({ fadeMs: 2000 }); } catch (_) {}
    }
    npClose(true); npSync();
  }
  // ---- 收音機旁：♪ 小圖示＋「正在播放」泡泡
  //   泡泡只是字卡（pointer-events none；審查 L11）：底下的挖寶箱、熟客照點得到。要看那張的唱片資訊＝泡泡開著時再點一次 ♪
  function npMount() {
    var host = UI.stage && UI.stageHost; if (!host) return false;
    if (!BGM.ic || !BGM.ic.isConnected) {
      if (BGM.ic && BGM.ic.parentNode) BGM.ic.remove();
      var ic = BGM.ic = D.createElement('button'); ic.type = 'button'; ic.className = 'np-ic'; ic.style.display = 'none'; BGM.icMode = null;
      ic.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var f = FX(); if (!f || !f.music) return;
        if (BGM.icMode === 'tap') {                                    // 點我放歌＝手勢：解鎖、開始出聲（唱盤上那張接著放）
          try { if (f.init) f.init(); f.unlockFromGesture(true); } catch (err) { console.error(err); }
          save.settings.sound = true; persist(); npSync(); bgmResume(600); return;
        }
        if (BGM.icMode !== 'on') return;
        var c = null, on = bgmSounding(); try { c = f.music.current(); } catch (_) {}
        if (BGM.popOpen && c && on) { var id = c.id; npClose(true); if (card(id)) info(id, { from: 'np' }); return; }   // 泡泡開著再點 ♪＝那張的唱片資訊
        npBump();                                                      // 先有回饋（擺不下、熟客在聊天時也看得到點到了）
        if (c && on) npOpen(c, { tap: true });
        else BGM.tapWant = now() + 4000;                                // 還在抓／換歌空檔：響了再展開
      });
      host.appendChild(ic);
    }
    if (!BGM.pop || !BGM.pop.isConnected) {
      if (BGM.pop && BGM.pop.parentNode) BGM.pop.remove();
      var pop = BGM.pop = D.createElement('div'); pop.className = 'np-pop'; pop.style.display = 'none'; pop.setAttribute('role', 'status'); pop.setAttribute('aria-live', 'polite');
      host.appendChild(pop);
    }
    return true;
  }
  function npHide() { if (BGM.ic) BGM.ic.style.display = 'none'; if (BGM.pop) BGM.pop.style.display = 'none'; BGM.icMode = null; }
  // 收音機熱點（舞台 host 的 CSS 座標）；沒有（你家）＝null。美術座標只找一次（每一格鏡頭移動都要算）
  function npRadio() {
    var st = UI.stage, h = null; if (!st || !st.hotspots || !st.cssOf) return null;
    if (BGM.radioSt !== st || !BGM.radioArt) {
      try { h = (st.hotspots() || []).filter(function (x) { return x.id === 'radio'; })[0]; } catch (_) { h = null; }
      BGM.radioSt = st; BGM.radioArt = h && h.rect ? h.rect.slice() : null;
    }
    var R = BGM.radioArt; if (!R) return null;
    var a = st.cssOf(R[0], R[1]), b = st.cssOf(R[0] + R[2], R[1] + R[3]);
    return { l: a.x, t: a.y, r: b.x, b: b.y, w: b.x - a.x, h: b.y - a.y };
  }
  // 鏡頭現在看得到的那一塊（host CSS）
  function npView() {
    var st = UI.stage, host = UI.stageHost, v = null; if (!st || !st.view || !host) return null;
    try { v = st.view(); } catch (_) { v = null; } if (!v) return null;
    var a = st.cssOf(0, v.y), b = st.cssOf(v.w || 292, v.y + v.h);
    return { l: Math.max(0, a.x), t: Math.max(0, a.y), r: Math.min(host.clientWidth, b.x), b: Math.min(host.clientHeight, b.y) };
  }
  // 熟客聊天泡泡在畫面上（聊天優先：不展開、展開中的收起來；審查 M8）
  function npChat() { var host = UI.stageHost; return !!host && qsa('.ds-say.chat', host).some(function (e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); }
  // 泡泡不能蓋的（lv＝第幾層，NP_LV）：一律＝名牌、所有泡泡、吐司（第 I 波 post：領獎「唱片櫃 +2」疊在字上）、底部面板；
  //   lv 0 再加 小熱點（牆上封面、海報、櫃檯「正在放」、店貓；收音機本身不算）、熟客與路人的人物矩形；lv 1 不看人物；lv 2 人物、小熱點都不看；
  //   lv 3 不看小熱點、照樣不蓋人（泡泡只是字卡、不擋點擊：小熱點底下照點得到；人不蓋＝活店照看得到人）。
  //   自動展開：lv 0 → lv 3（第 I 波 post 審查：360／375 收音機上方那兩格一定撞牆上封面，左／左下／下又是熟客站的地方，只用 lv 0 第一首常常整首不出）；
  //   點 ♪：lv 0 → 1 → 2（審查 M7：點了要有東西）。展開中：原位置只要不蓋名牌／泡泡／吐司／面板就留著（走過的熟客不擠掉；post 審查）
  var NP_LV = [{ hot: true, ppl: true }, { hot: true, ppl: false }, { hot: false, ppl: false }, { hot: false, ppl: true }];
  var NP_AUTO = [0, 3], NP_TAP = [0, 1, 2];
  // npToasts：吐司（app 上、z 40；host CSS）。擺的時候避開；展開中被吐司疊到＝先藏起來等它走（npDuck），不換位置、不收
  function npToasts() {
    var ap = app(), host = UI.stageHost, out = []; if (!ap || !host) return out;
    var hb = host.getBoundingClientRect();
    qsa('.lb-toast', ap).forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push({ l: r.left - hb.left, t: r.top - hb.top, r: r.right - hb.left, b: r.bottom - hb.top }); });
    return out;
  }
  function npBlocks(lv, noToast) {
    var L = NP_LV[lv || 0] || NP_LV[0];
    var st = UI.stage, host = UI.stageHost, hb = host.getBoundingClientRect(), out = [];
    var rel = function (r) { return { l: r.left - hb.left, t: r.top - hb.top, r: r.right - hb.left, b: r.bottom - hb.top }; };
    if (L.hot) try {
      (st.hotspots() || []).forEach(function (h) {
        if (!h.rect || h.id === 'radio' || h.dyn || h.visible === false || h.rect[2] * h.rect[3] > 600) return;
        var a = st.cssOf(h.rect[0], h.rect[1]), b = st.cssOf(h.rect[0] + h.rect[2], h.rect[1] + h.rect[3]); out.push({ l: a.x, t: a.y, r: b.x, b: b.y });
      });
    } catch (_) {}
    qsa('.ds-tag, .ds-say', host).forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push(rel(r)); });
    if (!noToast) out = out.concat(npToasts());
    var cw = W.DipLabCrowd;
    if (L.ppl && cw && cw.state && st.anchor) {
      try { (cw.state().slots || []).forEach(function (s) { if (!s.on || s.hidden) return; var a = st.anchor(s.slot), r = a && a.getBoundingClientRect(); if (r && r.width > 0) out.push(rel(r)); }); } catch (_) {}
    }
    var p = UI.panel && UI.panel.getBoundingClientRect(); if (p && p.height > 0) out.push({ l: -1e4, t: p.top - hb.top, r: 1e4, b: 1e4 });
    return out;
  }
  // 候選位置照順序：收音機上方（窗框那一帶；置中、靠右對齊）→ 左下（右上角對著收音機；貼齊收音機中線、左緣）→ 正左（置中、對齊上緣、往下半個收音機）→ 正下
  //   同一個方向多試幾個對齊（375×548 牆上封面一格一格排得很密，只試一個點常常整排都撞到）
  function npCands(R, w, h, V) {
    var g = 6, cx = (R.l + R.r) / 2, cy = (R.t + R.b) / 2, mid = function (x) { return Math.max(V.l + 2, Math.min(V.r - 2 - w, x)); };
    return [
      { k: 'up', l: mid(cx - w / 2), t: R.t - g - h },
      { k: 'up', l: mid(R.r - w), t: R.t - g - h },
      { k: 'dl', l: Math.min(R.l + R.w / 2, V.r - 2) - w, t: R.b + g },
      { k: 'dl', l: R.l - 2 - w, t: R.b + g },
      { k: 'lf', l: R.l - g - w, t: cy - h / 2 },
      { k: 'lf', l: R.l - g - w, t: R.t },
      { k: 'lf', l: R.l - g - w, t: R.t + R.h / 2 },
      { k: 'dn', l: mid(cx - w / 2), t: R.b + g }
    ];
  }
  function npFits(c, w, h, V, B) {
    var a = { l: c.l, t: c.t, r: c.l + w, b: c.t + h };
    if (a.l < V.l || a.t < V.t || a.r > V.r || a.b > V.b) return false;
    for (var i = 0; i < B.length; i++) { var o = B[i]; if (a.l < o.r + 2 && a.r > o.l - 2 && a.t < o.b + 2 && a.b > o.t - 2) return false; }
    return true;
  }
  function npPut(c, i, w, h, R) {
    var pop = BGM.pop, cx = (R.l + R.r) / 2, cy = (R.t + R.b) / 2;
    pop.style.left = Math.round(c.l) + 'px'; pop.style.top = Math.round(c.t) + 'px'; pop.setAttribute('data-at', c.k);
    pop.style.setProperty('--tx', Math.round(Math.max(10, Math.min(w - 10, cx - c.l))) + 'px');
    pop.style.setProperty('--ty', Math.round(Math.max(8, Math.min(h - 8, cy - c.t))) + 'px');
    BGM.popIdx = i;
  }
  // 照順序擺（order＝層的順序：自動展開 NP_AUTO、點 ♪ NP_TAP）；擺得下＝回那一層，不然 -1
  function npPlace(order) {
    var pop = BGM.pop, R = npRadio(), V = npView(); if (!pop || !R || !V) return -1;
    var w = pop.offsetWidth, h = pop.offsetHeight; if (!w || !h) return -1;
    var cs = npCands(R, w, h, V);
    for (var k = 0; k < order.length; k++) {
      var B = npBlocks(order[k]);
      for (var i = 0; i < cs.length; i++) if (npFits(cs[i], w, h, V, B)) { npPut(cs[i], i, w, h, R); return order[k]; }
    }
    return -1;
  }
  // 展開中：原本那個位置（跟著收音機重算）只要還不蓋名牌、泡泡、吐司、面板、還在鏡頭裡就留著（不跳來跳去；審查 L13；走過的熟客不擠掉：泡泡不擋點擊；post 審查），
  //   回那個位置現在擺得下的最嚴那一層；不然照這次展開的順序換一個，都不行＝-1（收起來）
  function npKeep() {
    var pop = BGM.pop, R = npRadio(), V = npView(), order = BGM.popTap ? NP_TAP : NP_AUTO; if (!pop || !R || !V) return -1;
    var w = pop.offsetWidth, h = pop.offsetHeight, cs = npCands(R, w, h, V), c = cs[BGM.popIdx];
    if (c) { var ks = [0, 3, 1, 2]; for (var k = 0; k < ks.length; k++) if (npFits(c, w, h, V, npBlocks(ks[k], true))) { npPut(c, BGM.popIdx, w, h, R); return ks[k]; } }
    return npPlace(order);
  }
  // 試聽機、收音機面板、唱片資訊（或 ⏸、整頁）開著：不展開
  function npBlocked() { var ci = CI(); return !!((ci && ci.isOpen && ci.isOpen()) || UI.modal || UI.page || qs('.lb-sheet.float.booth, .lb-sheet.float.radio', app())); }
  // 自動展開先等（第 I 波第三輪審查 F4／F5）：熟客在聊天；聊天剛收不到 popChatGap（下一句、老闆接話常常緊接著出來，字卡先擺好就會被疊到）；
  //   活店切磋：「來一盤」之後他正走向對戰台（UI.enc.talk＝走到幾時；sparAccept 寫）
  function npHold() {
    var t = now();
    if (npChat()) { BGM.chatAt = t; return true; }
    if (t - BGM.chatAt < bgmCfg('popChatGap', 600)) return true;
    var e = UI.enc;
    return !!(e && UI.screen === 'night' && e.phase === 'call' && (e.talk || 0) > t);
  }
  // 要展開（第一首、隔 2 分鐘、點 ♪）：記下來，鏡頭停了、熟客沒在聊天、擺得下才真的出（npTry；每 300 ms 再看一次，到 until 為止）。
  //   真的出了才算「展開過」（BGM.first、popAt；擺不下不吃掉第一首、2 分鐘的額度；審查 M7）
  function npOpen(c, o) {
    o = o || {};
    if (!c || !BGM.zone || !npMount()) return false;
    if (!o.tap && npBlocked()) return false;
    BGM.popTry = { id: c.id, tap: !!o.tap, until: now() + (o.tap ? bgmCfg('popTapWait', 6000) : bgmCfg('popWait', 8000)) };
    if (!o.re) BGM.popRe = false;
    npTry();
    return true;
  }
  function npTry() {
    var T = BGM.popTry; if (!T || !BGM.pop) return;
    if (BGM.popOpen) { BGM.popTry = null; return; }
    var f = FX(), cur = null, on = bgmSounding(); try { cur = f.music.current(); } catch (_) {}
    if (!cur || cur.id !== T.id || BGM.icMode !== 'on') { BGM.popTry = null; return; }
    // 自動展開：馬上就有人要開口（挑戰者走向對戰台、到了還沒嗆、第一次的老闆提示還沒講、聊天剛收）＝先等，等的這段不算進 8 秒（最多多等 popHoldMax）
    //   （第 I 波第三輪審查 F4／F5：字卡 1.3 秒出、挑戰者一嗆就收＝「字一閃就沒了」；聊天一收字卡馬上擺好、老闆那句半拍後疊上來）
    if (!T.tap && npHold()) {
      if (!T.cap) T.cap = now() + bgmCfg('popHoldMax', 20000);
      if (now() < T.cap) { T.until = Math.max(T.until, Math.min(T.cap, now() + 3000)); return; }
    }
    if (now() > T.until) { BGM.popTry = null; return; }
    // 等：還沒響、面板開著、熟客在聊天（自動展開；審查 M8）、鏡頭還在動（停了 0.4 秒才算停；審查 L13）。
    //   點 ♪ 的不等聊天：避開聊天泡泡擺（聊天泡泡要玩家點 ▼ 才走，等 6 秒常常等不到；post 審查）
    if (!on || npBlocked() || (npChat() && !T.tap) || now() - BGM.camAt < 400) return;
    var pop = BGM.pop; npText(cur);
    pop.classList.remove('on'); pop.style.visibility = 'hidden'; pop.style.display = '';
    var lv = npPlace(T.tap ? NP_TAP : NP_AUTO);
    if (lv < 0) { pop.style.display = 'none'; pop.style.visibility = ''; return; }
    BGM.popLvl = lv; BGM.popTap = !!T.tap; npShow(cur);
  }
  function npShow(c) {
    var pop = BGM.pop;
    pop.style.visibility = ''; void pop.offsetWidth; pop.classList.add('on');
    BGM.popPrev = { first: BGM.first, at: BGM.popAt };
    BGM.popOpen = true; BGM.popId = c.id; BGM.popTry = null; BGM.popAt = now(); BGM.first = false; BGM.popChat = npChat();
    BGM.popEnd = now() + bgmCfg('popMs', 6000); BGM.duckAt = 0; pop.classList.remove('duck');
    clearTimeout(BGM.popT); BGM.popT = setTimeout(function () { npClose(); }, bgmCfg('popMs', 6000));
    npMarquee();
    npSync();
  }
  // 第二行「藝人《專輯》」放不下（一行截斷）：展開 1.1 秒後慢慢往左捲到尾巴（專輯名多半在被截掉的那段；post 審查），停在尾巴到收起來。減少動態＝不捲
  function npMarquee() {
    clearTimeout(BGM.mqT); BGM.mqT = 0;
    var b = BGM.pop && BGM.pop.querySelector('b'); if (!b || rm()) return;
    b.style.transition = 'none'; b.style.textIndent = '0px';
    BGM.mqT = setTimeout(function () {
      BGM.mqT = 0; if (!BGM.popOpen || !b.isConnected) return;
      var ov = b.scrollWidth - b.clientWidth; if (ov <= 1) return;
      var d = Math.min(bgmCfg('mqMaxS', 3.2), Math.max(1.2, ov / bgmCfg('mqPxS', 40)));
      BGM.pop.style.width = BGM.pop.offsetWidth + 'px';   // 寬度先定住：text-indent 會改內容寬，泡泡跟著縮＝位置每一格都在變
      b.style.transition = 'text-indent ' + d.toFixed(2) + 's linear'; b.style.textIndent = -Math.ceil(ov + 2) + 'px';
      if (flowT('seven')) BGM.mqT = setTimeout(function () { BGM.mqT = 0; if (BGM.popOpen && b.isConnected) { b.style.transition = 'text-indent .3s ease-out'; b.style.textIndent = '0px'; } }, d * 1000 + 700);   // v143 S-18（新牌桌）：捲到尾巴停一下就回到開頭（原本停在尾巴：「子樂團《Cheers!Land》」）
    }, bgmCfg('mqDelay', 1100));
  }
  // 展開中的泡泡被擠掉（熟客聊天泡泡出來、吐司、鏡頭）、還沒停滿就收：這次不算展開過（第一首、2 分鐘的額度退回）；
  //   自動展開的再排一次（這首還在放就照規則再試 8 秒：聊天完、吐司走了再出來；一首只再排一次）
  function npEarly() { npEarlyAt(now()); }
  // shownTil：看得到的最後一刻（被吐司藏起來的那段不算看過）
  function npEarlyAt(shownTil) {
    if (!BGM.popOpen || !BGM.popPrev || shownTil - BGM.popAt >= bgmCfg('popMs', 6000) * 0.6) return;
    BGM.first = BGM.popPrev.first; BGM.popAt = BGM.popPrev.at;
    var id = BGM.popId, tap = BGM.popTap, f = FX(), c = null; try { c = f && f.music ? f.music.current() : null; } catch (_) {}
    npClose();
    if (!tap && !BGM.popRe && c && c.id === id) { BGM.popRe = true; npOpen(c, { re: true }); }
  }
  function npText(c) {
    var pop = BGM.pop, nm = c.artist + '《' + c.album + '》';
    pop.style.width = ''; pop.classList.toggle('ten', !!flowT('seven'));
    pop.innerHTML = '<span class="k"><i aria-hidden="true">♪</i>' + esc(BU('np')) + '</span><b>' + esc(nm) + '</b>';
    pop.setAttribute('aria-label', BU('np') + '：' + nm); pop.setAttribute('data-cid', c.id);
    if (BGM.popOpen) { BGM.popId = c.id; npMarquee(); }
  }
  function npClose(quick) {
    clearTimeout(BGM.popT); BGM.popT = 0; BGM.popTry = null; clearTimeout(BGM.mqT); BGM.mqT = 0; BGM.duckAt = 0;
    var was = BGM.popOpen; BGM.popOpen = false; BGM.popId = null;
    var pop = BGM.pop; if (!pop) return;
    pop.classList.remove('on'); pop.classList.remove('duck');
    if (quick || !was || rm()) pop.style.display = 'none';
    else setTimeout(function () { if (!BGM.popOpen) pop.style.display = 'none'; }, 200);
    if (BGM.ic && BGM.ic.classList) BGM.ic.classList.remove('open');
  }
  // 換歌但不展開：♪ 輕跳一下（不出字）
  function npBump() {
    var ic = BGM.ic; if (!ic || ic.style.display === 'none' || rm()) return;
    ic.classList.remove('bump'); void ic.offsetWidth; ic.classList.add('bump');
    setTimeout(function () { ic.classList.remove('bump'); }, 700);
  }
  // 有歌（在響、在抓、換歌的空檔 3 秒內）：♪ 才是「有歌」的樣子（審查 L9：沒聲音時點 ♪ 不能說「正在播放」上一首）
  function npLive() {
    if (bgmSounding()) { BGM.liveAt = now(); return true; }
    var f = FX(); try { if (BGM.loading || (f && f.music && f.music.loading && f.music.loading())) return true; } catch (_) {}
    return !BGM.retryT && now() - BGM.liveAt < 3000;
  }
  // ♪ 小圖示的樣子與位置：off＝灰（聲音或背景音樂關，沒字）、tap＝「點我放歌」、on＝有歌（輪播或玩家點的）、''＝藏起來（沒有在放）
  function npSync() {
    if (!BGM.zone) { npHide(); return; }
    if (!npMount()) return;
    var f = FX(), st = sndState(), cur = null; try { cur = f && f.music && f.music.current ? f.music.current() : null; } catch (_) {}
    var mode = (!bgmOn() || st === 'off') ? 'off' : st === 'locked' ? (cur ? 'tap' : '') : npLive() ? 'on' : '';
    var ic = BGM.ic;
    if (mode !== BGM.icMode) {
      BGM.icMode = mode;
      ic.innerHTML = '<i aria-hidden="true">♪</i>' + (mode === 'tap' ? '<span>' + esc(BU('tapPlay')) + '</span>' : '');
      ic.setAttribute('aria-label', mode === 'tap' ? BU('tapPlay') : BU('icon'));
      ic.tabIndex = mode === 'off' ? -1 : 0;
    }
    ic.className = 'np-ic' + (flowT('seven') ? ' ten' : '') + (mode ? ' ' + mode : '') + (BGM.popOpen ? ' open' : '') + (ic.classList.contains('bump') ? ' bump' : '');
    if (!mode || mode === 'off' || mode === 'tap') npClose(true);
    npPosIc();
  }
  // ♪ 擺在收音機右上角（不蓋收音機熱點的中心：真點收音機＝點那一下；375×548 收音機只有 24 px 寬 → e2e-econ #28）；
  //   右邊放不下（「點我放歌」膠囊約 76 px；審查 L10）＝改試收音機正上方、正下方（靠收音機右緣）、正左，挑第一個在鏡頭裡、不蓋牆上封面等小熱點、名牌、泡泡、面板的；
  //   都不行＝正下方（不出鏡頭、不蓋收音機熱點中心）
  function npPosIc() {
    var ic = BGM.ic; if (!ic) return;
    var R = BGM.icMode ? npRadio() : null, V = R ? npView() : null;
    if (!R || !V || R.b < V.t + 4 || R.t > V.b - 4) { ic.style.display = 'none'; return; }
    ic.style.display = '';
    var w = ic.offsetWidth || 20, h = ic.offsetHeight || 22;
    var nat = R.t - 4, l = Math.max(V.l + 2, R.l + R.w / 2 + 4, Math.min(V.r - 2, R.r + 14) - w), t = Math.max(V.t + 2, nat);   // nat＝沒被鏡頭夾的時候 ♪ 的上緣
    var wide = l + w > V.r - 2, say = !wide && npSayHit({ l: l, t: t, r: l + w, b: t + h });
    // 右邊放不下，或熟客／老闆的泡泡、名牌疊到右上角那個位置（post 審查：♪ 蓋住聊天泡泡的字、吃掉 ▼ 那一點）＝換位置；泡泡疊到又都換不了＝留在原位（z 在泡泡底下）
    if (wide || say) {
      var ra = Math.max(V.l + 2, Math.min(R.r, V.r - 2) - w), cy = (R.t + R.b) / 2;
      var cs = [{ l: ra, t: R.t - 2 - h }, { l: ra, t: R.b + 4 }, { l: R.l - 4 - w, t: cy - h / 2 }], B = npBlocks(1), pick = null;
      for (var i = 0; i < cs.length && !pick; i++) if (npFits(cs[i], w, h, V, B)) pick = cs[i];
      if (pick || wide) {
        pick = pick || cs[1];
        nat = pick.t; l = Math.max(V.l + 2, pick.l); t = Math.max(V.t + 2, Math.min(V.b - 2 - h, pick.t));
      }
    }
    // 鏡頭把收音機上半截裁掉（切磋戰利品列照領獎鏡頭收）、♪ 被夾在鏡頭上緣往下移：連點擊區（::before 上 4、下 5、右 12）一起疊到點得到的小熱點（牆上封面…）＝藏起來
    //   （第 I 波第三輪審查 F3：375 ♪ 整個壓在 rack:steely dan 上、點封面開成 ♪ 字卡）；主線領獎畫面熱點是關的＝照舊留著
    if (t > nat + 0.5 && npIcHot({ l: l, t: t - 4, r: l + w + 12, b: t + h + 5 })) { ic.style.display = 'none'; return; }
    ic.style.left = Math.round(l) + 'px'; ic.style.top = Math.round(t) + 'px';
  }
  // 那一塊（host CSS）疊到點得到的小熱點（跟 npBlocks 的小熱點同一套：牆上封面、海報、櫃檯「正在放」、店貓；收音機、跟著人走的、大的不算）
  function npIcHot(a) {
    var st = UI.stage, sh = st && st.shop, L = null; if (!sh || !sh.hotList || !st.cssOf) return false;
    try { L = sh.hotList() || []; } catch (_) { return false; }
    return L.some(function (h) {
      if (!h || !h.enabled || h.occluder || h.dyn || h.id === 'radio' || !h.rect || h.rect[2] * h.rect[3] > 600) return false;
      var p = st.cssOf(h.rect[0], h.rect[1]), q = st.cssOf(h.rect[0] + h.rect[2], h.rect[1] + h.rect[3]);
      return a.l < q.x && a.r > p.x && a.t < q.y && a.b > p.y;
    });
  }
  // 展開中被吐司（領獎「唱片櫃 +2」、提示）疊到：先淡掉、6 秒的計時停住，吐司走了再出來、接著算（post 審查：吐司字跟泡泡字疊在一起）；
  //   藏超過 6 秒（一直留著的提示吐司）＝收起來、算提早收（npEarly：額度退回、再排一次＝換個不撞吐司的位置）
  function npDuck() {
    var pop = BGM.pop; if (!pop || !BGM.popOpen) return;
    var r = pop.getBoundingClientRect(), hb = UI.stageHost.getBoundingClientRect(), a = { l: r.left - hb.left, t: r.top - hb.top, r: r.right - hb.left, b: r.bottom - hb.top };
    var hit = npToasts().some(function (o) { return a.l < o.r && a.r > o.l && a.t < o.b && a.b > o.t; });
    if (hit && !BGM.duckAt) { BGM.duckAt = now(); pop.classList.add('duck'); clearTimeout(BGM.popT); BGM.popT = 0; }
    else if (hit && now() - BGM.duckAt > bgmCfg('popMs', 6000)) { BGM.closeWhy = 'toast'; npEarlyAt(BGM.duckAt); if (BGM.popOpen) npClose(); }
    else if (!hit && BGM.duckAt) {
      BGM.popEnd += now() - BGM.duckAt; BGM.duckAt = 0; pop.classList.remove('duck');
      clearTimeout(BGM.popT); BGM.popT = setTimeout(function () { npClose(); }, Math.max(300, BGM.popEnd - now()));
    }
  }
  // ♪ 那一塊（host CSS）疊到熟客／老闆的泡泡或名牌
  function npSayHit(a) {
    var host = UI.stageHost; if (!host) return false;
    var hb = host.getBoundingClientRect();
    return qsa('.ds-tag, .ds-say', host).some(function (e) { var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false;
      var o = { l: r.left - hb.left, t: r.top - hb.top, r: r.right - hb.left, b: r.bottom - hb.top };
      return a.l < o.r + 2 && a.r > o.l - 2 && a.t < o.b + 2 && a.b > o.t - 2; });
  }
  // 輪播畫面上每 300 ms：♪ 的樣子、要展開的再試一次；展開中＝熟客聊天泡泡出來、面板打開就收，被名牌、泡泡擋到就換位置（都不行就收）、被吐司疊到就先藏著
  function npTick() {
    if (!BGM.zone) return;
    npSync();
    if (npChat()) BGM.chatAt = now();   // 聊天最後一次還在的時刻（npHold：聊天剛收先等一拍）
    if (BGM.popTry && !BGM.popOpen) { npTry(); return; }
    if (!BGM.popOpen || !BGM.pop) return;
    // 熟客聊天泡泡出來＝收（聊天優先）；點 ♪ 時已經在聊的那一段不收（避開它擺），聊完了下一段出來才收
    var ch = npChat();
    if (npBlocked() || (ch && !BGM.popChat)) { BGM.closeWhy = ch ? 'chat' : 'panel'; npEarly(); if (BGM.popOpen) npClose(); return; }
    if (!ch) BGM.popChat = false;
    var lv = npKeep(); if (lv < 0) { BGM.closeWhy = 'tick'; npEarly(); if (BGM.popOpen) npClose(); } else { BGM.popLvl = lv; npDuck(); }
  }
  // 每一格：鏡頭動了（進畫面的鏡頭移動、面板開關）＝♪ 跟著收音機走、展開中的泡泡跟著搬（擺不下就收）；記下最後動的時間（動的時候不展開；審查 L13）
  function npFrame() {
    BGM.raf = 0; if (!BGM.zone) return;
    BGM.raf = W.requestAnimationFrame(npFrame);
    var st = UI.stage, host = UI.stageHost, v = null; if (!st || !st.view || !host) return;
    try { v = st.view(); } catch (_) { v = null; } if (!v) return;
    var k = [v.y, v.h, v.x, v.w, v.scale, host.clientWidth, host.clientHeight].join(',');
    if (k === BGM.camKey) return;
    var first = !BGM.camKey; BGM.camKey = k; if (!first) BGM.camAt = now();
    if (!BGM.ic || !BGM.icMode) return;
    npPosIc();
    if (BGM.popOpen && BGM.pop) { var lv = npKeep(); if (lv < 0) { BGM.closeWhy = 'cam'; npEarly(); if (BGM.popOpen) npClose(true); } else { BGM.popLvl = lv; npDuck(); } }
  }
  function npLoop(on) {
    clearInterval(BGM.iv); BGM.iv = 0;
    if (BGM.raf && W.cancelAnimationFrame) W.cancelAnimationFrame(BGM.raf); BGM.raf = 0;
    if (on) { BGM.iv = setInterval(npTick, 300); if (W.requestAnimationFrame) BGM.raf = W.requestAnimationFrame(npFrame); }
  }
  // ⏸ 選單：「聲音」同一列的 背景音樂 開／關＋音樂音量 小／中／大；下面 Lv5 起 背景音樂放 包包／包包＋唱片櫃、說明小字
  function bgmRowsHTML() {
    return '<button type="button" class="lb-btn big sp" data-a="bgm">' + esc(BU('bgm')) + ' ' + swHTML(bgmOn()) + '</button>' +
      '<button type="button" class="lb-btn big sp" data-a="mvol">' + esc(BU('vol')) + ' <span class="sw on">' + esc(bgmVolName()) + '</span></button>';
  }
  function bgmMoreHTML() {
    var both = save.settings.bgmSrc === 'both';
    return (bgmShelfOpen() ? '<button type="button" class="lb-btn big sp" data-a="bsrc">' + esc(BU('src')) + ' <span class="sw on">' + esc(BU(both ? 'srcBoth' : 'srcBag')) + '</span></button>' : '') +
      '<p class="lb-bgmnote">' + esc(BU('note')) + '</p>';
  }
  // 一首試聽自然放完（fx.js music.onEnded）：對決以外接下一首（來客／領獎／說情＝背景音樂佇列的下一首（第 I 波）、你家＝下一張收藏），其他畫面重播同一首
  function onMusicEnded(c) {
    var f = FX();
    if (!c || !f || !f.music || UI.screen === 'duel' || !soundOn() || UI.tune) return;   // 你家的控制台開著：星圖的電台自己接下一張（轉接器回報 stopped）
    if (BGM.zone) { setTimeout(function () { bgmKick(); }, 400); return; }
    if (BGM.mine && BGM.cur === c.id && UI.screen !== 'home') { BGM.mine = false; return; }   // 輪播那首在不輪播的畫面放完：不重播（你家照舊接唱片架）
    var next = c;
    // 你家：唱盤放完接下一張收藏（照唱片架的順序，最後一張接回第一張）
    if (UI.screen === 'home') { var hp = homePlayable(), hi = hp.indexOf(c.id); if (hp.length) next = card(hp[(hi + 1) % hp.length]) || c; UI.homeNext = next.id; }
    setTimeout(function () { if (UI.screen !== 'duel' && soundOn()) try { f.music.play(next, { fadeMs: 1200 }); } catch (e) { console.error(e); } }, 400);
  }
  // ======================================================================= 新卡封面／試聽（SPEC-B §1.6、C3/C4）
  //   標題畫好後閒置 fetch cards-media.json?v=poolVersion → 閒置時 attachMedia → 發 'dip:media'。版本不合不重試；
  //   逾時看「卡住」不看「慢」：20 秒內沒拿到回應標頭、或之後 20 秒都沒收到新的一段就放棄；總共最多 5 分鐘
  //     （驗收：原本 20 秒連 body 一起算，128 kbps 跟店牆封面搶頻寬時快抓完就被砍、再從頭抓）
  //   網路失敗 5 秒後重試一次；之後換畫面再試，但要隔 15、30、60… 秒，一次開頁最多抓 MEDIA_MAX 次（降速吃到飽不要每換畫面燒 300 KB）
  //   mediaReady()：套好 true、不合／沒卡池 false、網路失敗不 resolve。mediaTry()：這一次抓的結果（成功 true、失敗 false；聆聽室控制台等它）
  var MEDIA = { kicked: false, busy: false, bad: false, fails: 0, tries: 0, next: 0, p: null, done: null, cur: null };
  var MEDIA_MAX = 6;
  function mono() { return W.performance && performance.now ? performance.now() : now(); }   // 退避計時（e2e 會把 Date 定住）
  function mediaReady() {
    if (!MEDIA.p) MEDIA.p = new Promise(function (res) { MEDIA.done = res; });
    if (C && C.mediaReady) MEDIA.done(true);
    else if (!C || !C.poolLoaded || MEDIA.bad) MEDIA.done(false);
    return MEDIA.p;
  }
  function idle(fn, ms) {
    if (W.requestIdleCallback) { try { W.requestIdleCallback(function () { fn(); }, { timeout: 2000 }); return; } catch (_) {} }
    setTimeout(fn, ms);
  }
  function mediaKick() {
    if (MEDIA.kicked) return; MEDIA.kicked = true;
    idle(function () { mediaLoad(); }, 300);
  }
  function mediaRetry() { if (MEDIA.kicked && MEDIA.fails >= 2 && MEDIA.tries < MEDIA_MAX && mono() >= MEDIA.next) mediaLoad(); }
  // 聆聽室控制台：還沒到就現在抓（不等退避；次數照算），等這一次的結果；抓不了（次數用完、版本不合）＝不等
  function mediaTry() {
    if (C && C.mediaReady) return Promise.resolve(true);
    MEDIA.kicked = true;
    if (!MEDIA.busy && MEDIA.tries < MEDIA_MAX) mediaLoad();
    return MEDIA.busy && MEDIA.cur ? MEDIA.cur : Promise.resolve(!!(C && C.mediaReady));
  }
  // 一段一段讀 body（每收到一段 kick 重設「卡住」計時）；沒有串流的瀏覽器照 r.json()（只剩總共 5 分鐘那道）
  function mediaJson(r, kick) {
    if (!r.body || typeof r.body.getReader !== 'function' || !W.TextDecoder) return r.json();
    var rd = r.body.getReader(), dec = new TextDecoder(), parts = [];
    function pump() {
      return rd.read().then(function (x) {
        if (x.done) { parts.push(dec.decode()); return JSON.parse(parts.join('')); }
        kick(); parts.push(dec.decode(x.value, { stream: true }));
        return pump();
      });
    }
    return pump();
  }
  function mediaLoad() {
    if (!C || !C.poolLoaded || !C.poolVersion || C.mediaReady || MEDIA.busy || MEDIA.bad || !W.fetch) { mediaReady(); return; }
    MEDIA.busy = true; MEDIA.tries++;
    var fin, ac = W.AbortController ? new AbortController() : null, abort = function () { if (ac) ac.abort(); };
    MEDIA.cur = new Promise(function (res) { fin = res; });
    var tm = setTimeout(abort, 20000), cap = setTimeout(abort, 300000), opt = {};
    var kick = function () { clearTimeout(tm); tm = setTimeout(abort, 20000); };
    if (ac) opt.signal = ac.signal;
    W.fetch('cards-media.json?v=' + encodeURIComponent(C.poolVersion), opt).then(function (r) {
      kick();
      if (!r.ok) throw new Error('cards-media.json HTTP ' + r.status);
      return mediaJson(r, kick);
    }).then(function (m) {
      clearTimeout(tm); clearTimeout(cap);
      return new Promise(function (res) { idle(function () { var n = 0; try { n = C.attachMedia(m); if (E && E.dupSync && save && save.run) E.dupSync(C, save.run); } catch (e) { console.error(e); } res(n); }, 0); });
    }).then(function (n) {
      MEDIA.busy = false;
      if (!n) { MEDIA.bad = true; console.warn('[media] cards-media.json 版本或列數跟 cards-pool.js 不合，不套（新卡先用專輯名字卡）'); mediaReady(); fin(false); return; }
      mediaReady(); fin(true);
      try { D.dispatchEvent(new CustomEvent('dip:media', { detail: { n: n } })); } catch (e) { console.error(e); }
    }).catch(function (e) {
      clearTimeout(tm); clearTimeout(cap); MEDIA.busy = false; MEDIA.fails++;
      console.warn('[media]', e && e.message ? e.message : e);
      if (MEDIA.fails === 1) setTimeout(mediaLoad, 5000);
      else MEDIA.next = mono() + 15000 * Math.pow(2, Math.min(4, MEDIA.fails - 2));
      fin(false);
    });
  }
  function boot() {
    if (UI.booted) return; UI.booted = true;
    E = W.DipLabEngine; C = W.DipLabContent;
    if (!E || !C || !app() || !E.newRun) { if (app()) app().innerHTML = '<div class="lb-boot">載入失敗，請重新整理。</div>'; return; }
    apexBoot();
    s4Boot();                                          // v6 第 4 段：冷知識（?trivia=0 關）、新發燒配件（?gear2=0 關）的退回開關；要在 loadSave 之前（讀檔照開關收掉新配件）
    giftBoot();
    facBoot();                                         // 第 D 波棒二：三流派（?fac=1）
    lineupBoot();                                      // 第 I 波 I-2：上場＋耐聽（施工期間 ?lineup=1；要在 loadSave 之前：讀檔整理照 content 的開關）
    D.body.classList.add('in-battle');
    svhFallback();
    loadDaily();                                       // loadSave 拿它的 log 自癒唱片櫃
    save = loadSave(); ace2Keep(save); half7(save.run);
    takeBring();
    careerBoot();                                      // 第 D 波（SPEC-D §2.6）：C 版頁面記的樂歷（lexpBank）入帳；每次開機都看，全 0 就不做
    var f = FX();
    if (f) { try { if (f.init) f.init(); if (f.setSpeed) f.setSpeed(speed()); } catch (e) { console.error(e); } }
    // 對決以外：一首試聽自然放完就接下一首（背景音樂佇列；你家＝下一張收藏）
    if (f && f.music && f.music.onEnded) f.music.onEnded(onMusicEnded);
    // 第 I 波背景音樂：音量、maxMs 淡出後接回、櫃檯唱盤與收音機旁的 ♪、聲音開關、閒置計時
    if (f && f.music) {
      try { if (f.music.setVolume) f.music.setVolume(bgmVol()); if (f.music.level) f.music.level(!!(C.bgm && C.bgm.level)); } catch (e) { console.error(e); }
      if (f.music.onIdle) f.music.onIdle(function () { bgmKick(); });
      if (f.music.onChange) f.music.onChange(bgmOnChange);
      if (f.music.onResume) f.music.onResume(bgmAdopt);
    }
    if (f && f.onSound) f.onSound(function () { if (BGM.zone) npSync(); });
    // v6-6：精選新卡的試聽（cards-media.json）比來客畫面晚到＝包包裡原本沒有可放的、現在有了：接著輪播（原本要等下一次換畫面才放）
    D.addEventListener('dip:media', lateCovers);
    D.addEventListener('dip:media', function () { if (BGM.zone && !BGM.cur && !BGM.loading && !BGM.retryT) bgmStart(); });
    D.addEventListener('pointerdown', bgmTap, true); D.addEventListener('keydown', bgmTap, true); bgmTap();
    // 出了輪播畫面後的點擊（click＝iOS 認得的手勢）：audioSession 切回 'playback'、舊 iOS 的循環靜音 <audio> 再開（審查 M4）
    D.addEventListener('click', function () { if (!BGM.zone && f && f.sessionPlayback) try { f.sessionPlayback(); } catch (_) {} }, true);
    if (PR()) PR().config({ content: function () { return C; }, head: headHTML, cover: function (id) { return coverHTML(card(id), { badge: false }); } });
    configEv();
    if (WT()) WT().config({ run: function () { return save && save.run; }, content: function () { return C; }, cover: function (c) { return coverHTML(c, { info: false, badge: false, frame: false }); }, relic: function (px) { return pix(LAB_ICONS.headphone, px); } });
    if (CD()) CD().config({ run: function () { return save && save.run; }, content: function () { return C; }, v15: V15Q === '0' ? false : null });   // 片況（cond.js；2026-12-24）：每一次都讀現在這一趟，讀檔、開新的一趟、放棄都跟得上（序章那一場它自己回「沒有」）
    var ci = CI();
    if (ci) {
      ci.config({ onSoundUnlock: function () { save.settings.sound = true; persist(); }, cardOf: function (id) { return card(id); } });
      if (UI.apex) ci.config({ apex: true });
      if (growShow()) ci.config({ grow: function (id) { var G = aceGrowOf(id); return G ? { lv: G.lv, label: XU('lvNow', { n: G.lv }), line: aceLvLine(id), how: G.max ? '' : XU('lvHow') } : null; } });   // v6 第 3 段王牌養成（出貨模式）          // 頂點卡試做：頂點卡的唱片資訊多一塊「王牌能力」（旗標關時不設，一字不變）
      ci.config({ run: function () { return save.run; }, noCond: function () { return UI.screen === 'duel' && rxTut(); } });
      ci.config({ big: ace10 });                            // v12：新牌桌那一邊＝唱片資訊的字都 12 px 以上（.drawmask.p12）
      ci.config({ v8tag: function (id, o) { return v8InfoTag(id, o); } });   // v8 唱片籤：唱片資訊多一行（照這一趟／這一場的快照；沒有＝null）   // 第 D 波棒二：帶派別的 run＝王牌能力照換一格（cardinfo apexOf 走 apexAbilityOf）；第 I 波修正輪：一律設（?fac=1 單開、續玩沒帶旗標時 7 星王牌翻面句照 run.fac 換條件）
      ci.on('close', function () { flushToasts(); if (BGM.zone) bgmResume(); });   // 第 I 波：唱片資訊的試聽收掉了＝1.5 秒後接回輪播
    }
    labSpr();
    // 第 C 波（SPEC-C §5.2、CRITIQUE 1.8）：引擎抽金邊盤、公關片時先扣唱片櫃擁有的、公關片偏常聽的兩個頻率（呼叫時才讀存檔；sim 不設）
    if (E.setCtx) { try { E.setCtx({ owned: function (id) { return isOwned(id); }, tunes: function () { try { return dailyTunes(); } catch (_) { return []; } } }); } catch (e) { console.error(e); } }
    if (DEBUG || TRY) installDebug();                  // v6 試玩捷徑也走 __lab（預覽站、?try=1）
    if (TRY) errWatch();
    buildShell();
    tryKit();
    configTut();
    if (UI.discardedOld || UI.migratedUnlock || UI.migrated7 || UI.migrated8) persist();   // 第 C 波 v7 → 8：版號寫回一次   // 解鎖制遷移、v7 換 id／自癒寫回去：下次載入不再補、不再提示
    // 跨午夜回到前景：發今天的推薦；停在標題沒開東西就重畫
    D.addEventListener('visibilitychange', function () {
      if (D.visibilityState !== 'visible' || !save || !dailyTick()) return;
      if (UI.screen === 'title' && !UI.going && !UI.intro && !UI.modal && !UI.page && !qs('.lb-sheet', app()) && !(econ() && econ().isOpen())) { UI.camQuick = true; go('title'); }
    });
    // rev5 A（主線）：分頁藏起來／離開頁面時，聊天標過 dirty 的先存（crowd tick 在 hidden 時不跑、chatEnd 不會來）
    D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'hidden') crowdChatEnd(); });
    W.addEventListener('pagehide', function () { crowdChatEnd(); });
    // 舞台最多等 1.2 s：標題要在 2 s 內出來；晚到的舞台照樣接上（B-slow-stage-empty-scene：標題的鈕等舞台好了才收點擊）
    var started = false;
    var start = function () { if (started) return; started = true; UI.firstScreen = true; go('title'); UI.firstScreen = false; };
    var stageReady = false;
    mountStage().then(function (st) {
      stageReady = true;
      if (!started) start();
      else if (st && UI.screen === 'title' && !UI.intro) { UI.camQuick = true; go('title'); }   // 開頭旁白中不重畫標題（審查 F7）
      D.body.classList.remove('stage-wait');
    }).catch(function (e) { console.error(e); start(); });
    setTimeout(function () { if (!stageReady) D.body.classList.add('stage-wait'); start(); setTimeout(function () { D.body.classList.remove('stage-wait'); }, 2500); }, 1200);
  }
  W.DipLabUI = { boot: boot, go: go, info: info, openRules: openRules, openHelp: openRules, openSettings: openSettings, openPage: openPage,
    sprite: sprHTML, relicIcon: relicIcon, labSpr: labSpr, get stage() { return UI.stage; }, get save() { return save; }, get screen() { return UI.screen; } };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();

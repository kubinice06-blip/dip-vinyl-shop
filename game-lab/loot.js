/* game-lab/loot.js：第 C 波 戰利品列＋藏家寶箱（scratchpad v5/wave-c SPEC-C §4.1、§4.2；介面代理 A）。
 *
 * window.DipLabLoot = {
 *   configure(host)   // ui.js boot 接一次（host 見下）；沒接就呼叫 lootFlow／chestFlow → console.error、什麼都不做
 *   lootFlow(o)       // 打贏一般／菁英：pending reward kind 'loot'。o = { p, out, finish(res) }
 *                     //   out（剛打完才有；重新整理回來＝null）：{ earn, packetCash, money, xp:{gain, from, to, need, up}|null }
 *   chestFlow(o)      // 打贏藏家：pending reward kind 'chest'。o = { p, out, finish(res) }；out：{ dareCash, money, pity }
 *   redraw()          // 配件滿了按「算了」回來：同一列照目前翻開的樣子重畫
 *   flipAll()         // 還蓋著的直接翻開（自動玩、測試）
 *   （切磋，活店第二階段 SPEC-H §7.3-8、§7.5）lootFlow(o) 的 o.enc＝{ mode:'shelf'|'bag', title, note?（格子下面一行小字）, skip（不收的鈕字「改拿 $200」）, take(id)→Promise<res|null>, skipFn()→res, owned(id) }：
 *                     同一個戰利品列面板，收／不收改走 host 的 encTake／encSkip（ui.js）；字幕「對方似乎掉落了什麼」、錢袋與經驗兩格、地上那張、第一次那句、自動玩都不做；
 *                     唱片櫃模式不畫「↑」（不進包包）、不判「包包裡有了」、收下飛向唱片櫃；包包模式照主線（飛向包包）。面板 class 多一個 enc
 *   state() → { kind, flipped:[bool…], open, busy } | null   // 測試用
 * }
 *
 * host（ui.js 給；交易一律走 ui 的 doChoose：take／relic／skip）：
 *   content, engine, run(), alive()（還在領獎畫面）, overlay(node)（掛在 #app、top 釘在舞台下緣；換畫面收掉）, sheet(html, cls) → el, fit(el), after(fn, ms)（換畫面就清掉；ms 不再除速度）,
 *   sfx(n, o), say(id, text, ms) → 泡泡 el, unsay(id), stageRect(), emote(id, k, ms), toast(text, cls), cashRise(from, to), cashAfter(from, to), xpRise(o),
 *   coverHTML(c, o), starsHTML(c, o), relicButtonsHTML(ids, attr), bagText(n), bagGain(id), rewardNote(),
 *   take(id) → Promise<res|null>, relic(id, autoDrop) → Promise<res|null>, skip() → res,
 *   （第 I 波 I-2 上場＋耐聽，選填；上場制關＝不給或回 null／false／''，畫面一字不變）luUp(id) → {up, text}|null（↑ 比上場最弱那張強）、luFirst() → 第一次那句|null、
 *   swapOk() → 這一列可以「收這張＋換上場」、swapIn(id) → Promise（收完開「換掉哪一張？」）、earDots(id) → 耐聽 7 顆點 html，
 *   shelfAdd(id), shelfHas(id), seen(k), markSeen(k), fly(c, fromEl, toRect) → Promise, wallRect(), bagRect(), topRect(),
 *   auto(fn, ms)（自動玩登記）, policy() → choice, anim() → { fast（動畫加速）, k（?fast=1 的倍率）, rm（減少動態） }, floor(card|null),
 *   log(k)（save.wcLog 計數；這裡只記 'ground'：這一列玩家自己點了蓋牌／木箱，一列最多算一次）
 *   （v8 唱片籤，選填；dev/v8/SPEC.md §6-1、§6-5）coverHTML(c, {tag}) 畫封面左下角的籤（翻開才給：pending.tags）；v8Tip(el)＝第一次看到籤的等點小提示（ui.js 管只在真的一趟、一輩子一次；回 true＝送出去了）
 *   （v8.1，dev/v8/build/NOTES-U3.md）v8TipOn()＝那則小提示還在（或排著）；v8Line(id) → {k, line}｜null＝帶籤那張星數下面那一行（v8.3 T2：通用效果句；首版／近全新＝唱片資訊同一句，簽名不看王牌翻過沒）
 *   v8.1 R7：帶籤那張最後翻、前面多停一下（tagWait）、籤 pop 一下（減少動態不 pop）；R2：pop 完就出唱片籤小提示（等點），老闆第一次那句排在它後面；翻開後 300 ms 內點封面不開唱片資訊
 *
 * 時間線（SPEC-C §4.1；「動畫加速」開著：自己翻 1.5→0.6 秒、其他減半；?fast=1 再除 4）：
 *   0 秒 他轉身走（ui.js）、字幕「對方似乎掉落了什麼……」（C.script.drop G1，店主句；不用點、1.8 秒淡掉）
 *   0.3 秒 面板頂邊跳出錢袋、音符（有紅包多一包）、三張蓋牌，每樣一聲「啵」（一次比一次高）
 *   0.9 秒 點哪張翻哪張（金邊盤蓋著就有金邊；翻開多一聲「叮」、冒火花）
 *   1.35 秒 錢、經驗飛進頂上（cashRise、xpRise）；紅包：酬勞那筆再演一段 cashRise／樂歷 +15 一顆吐司
 *   1.5 秒起 沒翻的自己翻
 *   必點：每張下面「收這張」（翻開才能按）；底下「不收（+$400）」一開始就能按；菁英多一行「或改拿一件發燒配件」
 * 寶箱（§4.2）：面板裡一只木箱（點一下或 1.2 秒自己掀）→ 三張（踢館帖撐完四張）每 0.35 秒翻一張；保底：掀蓋前老闆驚嘆號＋「這箱有好東西。」；
 *   踢館帖撐完：掀蓋前「踢館帖撐完 +$5,000」（cashRise）。鎮店盤格（src 'apex'）C 波畫成金邊盤。
 * 減少動態：不飛不彈、直接淡進、三張一開始就翻開；重新整理回來（out null）也直接翻開（同一列同三張，存在 pending）。
 * 前綴 lt-；樣式在 loot.css。只掛 window.DipLabLoot；不碰 localStorage。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var H = null;           // host
  var S = null;           // 這一列的狀態（同時只有一列）

  // 時間線（毫秒，正常速度）
  var T0 = { cap: 1800, pop: 300, popGap: 110, arm: 900, fly: 1350, autoflip: 1500, flipGap: 150, lid: 1200, lidWait: 4000, chestGap: 350, turn: 110,
    qpop: 150, qflip: 800, qlid: 460,   // v15（out.quick）：從小結算按「翻開他掉的三張」過來的：三張馬上跳出來、0.6 秒後自己一張一張翻；傳說那頁按「掀開他的木箱」＝木箱落下來直接掀
    tagWait: 650, tagPop: 420 };   // v8.1 R7（NOTES-U3）：帶籤那張最後翻、前面多停一下（tagWait：上一張翻開到它翻開）；籤 pop 一下（tagPop）之後才出第一次的小提示
  var GUARD = 300;                 // v8.1 R7：翻開之後這麼久（真的毫秒，不照速度）點封面不開唱片資訊（不跟自動翻牌搶同一下）

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(s, o) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function C() { return H.content; }
  function E() { return H.engine; }
  function U(k, o) { var u = (C().waveC && C().waveC.ui) || {}; return fill(u[k] == null ? '' : u[k], o); }
  function card(id) { return (C().cards && C().cards[id]) || null; }
  function mt(n) { return E().moneyText ? E().moneyText(n) : String(n); }
  function money(n) { return fill((C().shopUi && C().shopUi.money) || '${n}', { n: mt(n) }); }
  // 片況（2026-12-24；dev/v13/SPEC-cond.md §1-6）：這一趟有片況才有（cond.js window.DipLabCond）；沒有＝null＝這一列照舊、一個字都不變
  function CN() { var K = W.DipLabCond, r = H.run(); return K && r && K.on(r) ? K : null; }
  // 這一列都是同一級＝標題列寫一次（「都是 NM，很乾淨」；木箱 NM+；data-s＝放不下時換的短句「NM 很乾淨」）。切磋收進唱片櫃的那一列不寫：那張不進背包、不會放舊
  function condHTML() {
    var K = CN(), w = S.enc ? 'spar' : S.kind === 'chest' ? 'chest' : 'loot', g = K && !(S.enc && S.enc.mode !== 'bag') ? K.offer(w, null, H.run()) : '';
    return g ? '<span class="lt-cnd" data-s="' + esc(K.ui('open', { g: g, zh: K.zh(g) })) + '"><i>' + esc((S.p.cards || []).some(function (id) { return tagAt(id) === 'seal'; }) ? K.ui('open', { g: g, zh: K.zh(g) }) : K.allAre(w, H.run())) + '</i></span>' : '';   // 有一張未拆封（NEW）＝不寫「都是」
  }
  // 標題列放不下（「他掉的唱片：挑一張收進背包」很長，360、375 寬）：先收「背包 n 張」——v143 矮螢幕「聽膩了」那句也是換掉那一格。旁邊已經換成「有雜音了」、或多了「↑＝…」那句＝這句先換短的，還是放不下就讓開（loot.css：整句不見）
  function condHd(s) {
    var c = s && qs('.hd .lt-cnd', s), t = c && c.firstChild, hd = c && c.parentNode; if (!c) return;
    var out = function () { return t.offsetTop - c.offsetTop > 4; };
    hd.classList.add('cn');
    if (out() && qs('.sub', hd) && !qs('.lb-worn', hd)) hd.classList.add('nb');
    if (out()) t.textContent = c.getAttribute('data-s');
  }
  function ok(fn) { if (H && H.content && H.engine) return true; console.error('[loot] ' + fn + '：先呼叫 DipLabLoot.configure()'); return false; }
  function A() { var a = {}; try { a = H.anim() || {}; } catch (_) {} return { fast: !!a.fast, k: a.k > 0 ? a.k : 1, rm: !!a.rm }; }
  // 時間：動畫加速＝減半（自己翻 1.5→0.6 秒）；?fast=1 再除 k
  function ms(key) { var a = A(), v = T0[key]; if (a.fast) v = key === 'autoflip' ? 600 : key === 'chestGap' ? 150 : v / 2; return Math.round(v / a.k); }
  function sfx(n, o) { try { H.sfx(n, o); } catch (e) { console.error(e); } }
  function after(fn, t) { var tok = S; return H.after(function () { if (S !== tok || !S || !S.el || !S.el.isConnected) return; fn(); }, t); }
  function qs(sel, root) { return (root || D).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
  function isGoldSrc(s) { return s === 'gold' || s === 'apex'; }

  // ------------------------------------------------------------------ 卡片格
  // 蓋著：卡背（黑膠）＋金邊盤先有一圈金邊；字與鈕的位置照翻開的留著（翻開時面板不跳）
  function tileDown(i) {
    var g = isGoldSrc(S.p.src && S.p.src[i]);
    return '<div class="lb-ct lt-c down' + (g ? ' gold' : '') + '" data-k="' + i + '">' +
      '<button type="button" class="lt-face lt-back" data-flip="' + i + '" aria-label="' + esc(U('lootFlip')) + '"><i class="rec" aria-hidden="true"></i></button>' +
      '<div class="ar">&nbsp;</div><div class="al">&nbsp;</div><span class="stars lt-st">&nbsp;</span>' + fxHTML(i, true) +
      '<button type="button" class="lb-pickb key" disabled>' + esc(U('take')) + '</button></div>';
  }
  // v8.1 R7（NOTES-U3）：帶籤那張星數下面多一行效果（ui.js v8Line → v8InfoTag(...).line；字由 content／引擎決定，這裡不寫死）。
  //   v8.3 T2（dev/v8/build/MAIN.md 第四輪；NOTES-U7）：這一行＝通用效果句（plain；簽名不看王牌翻過沒），點封面的唱片資訊才照實寫（signNone／signDone）
  //   蓋著時那一行先佔好位置（visibility:hidden，翻開時面板不跳、鏡頭不重算）；這一列有籤＝每張多一個撐開的空格（.lt-sp），「收這張」對齊在底下
  function fxOf(i) {
    var id = S.p.cards[i], k = tagAt(id); if (!k || !H.v8Line) return null;
    var x = null; try { x = H.v8Line(id); } catch (e) { console.error(e); }
    return x && x.line ? x : null;
  }
  function fxRow() { if (S.fxRow == null) { S.fxRow = false; for (var i = 0; i < (S.p.cards || []).length; i++) if (fxOf(i)) { S.fxRow = true; break; } } return S.fxRow; }
  function fxHTML(i, down) {
    if (!fxRow()) return '';
    var x = fxOf(i);
    return (x ? '<div class="lt-tx ' + esc(/\+/.test(x.k) ? 'full' : x.k) + '"' + (down ? ' aria-hidden="true"' : '') + '>' + (x.html || esc(x.line)) + '</div>' : '') + '<i class="lt-sp" aria-hidden="true"></i>';
  }
  function tileUpInner(i) {
    var id = S.p.cards[i], c = card(id); if (!c) return '';
    var gain = 0;
    var K = CN();
    try { gain = +H.bagGain(id) || 0; } catch (_) {}
    // 包包裡已經有這張（舊存檔的列、引擎退路沒擋到）：鈕寫「包包裡有了」、按不下去（不讓「收這張」變成死鈕）
    var r = H.run(), shelf = !!(S.enc && S.enc.mode !== 'bag'), have = !shelf && !!r && Array.isArray(r.bag) && r.bag.indexOf(id) >= 0;   // 切磋唱片櫃模式：不進包包（不判包包裡有了、不畫 ↑）
    // 第 I 波 I-2 上場制（SPEC-I §5.4；CRITIQUE 2-8）：↑ 改成「比你上場最弱那張強」（H.luUp 回 {up, text}；上場制關＝null 照舊看 bagGain）
    var lu = null; try { lu = !S.enc && H.luUp ? H.luUp(id) : null; } catch (_) {}
    var upTx = lu ? lu.text : U('upHint'), isUp = lu ? lu.up : gain > 0.005;
    var up = !have && !shelf && isUp ? '<span class="lt-up" role="img" aria-label="' + esc(upTx) + '" title="' + esc(upTx) + '">↑</span>' : '';
    // 一輪中途收新唱片＝可以順手換上場（收這張＋換掉上場的一張；H.swapOk：這一輪是上場制、挑過了、不是這一輪最後一位）
    var sw = false; try { sw = !S.enc && !have && !!H.swapOk && !!H.swapOk(); } catch (_) {}
    var ear = ''; try { ear = H.earDots ? H.earDots(id) || '' : ''; } catch (_) {}
    var tk = tagAt(id);                                    // v8 唱片籤（翻開才畫：蓋著的 tileDown 不給）
    var fv = !S.enc && !!S.p.src && S.p.src[i] === 'fav';  // v9 天賦「多看一張」：多的那一張（engine pending.src 'fav'）封面下緣一條「多看的一張」（「本」字由 ui.js 的 coverHTML 照這一趟的本命加）
    return '<span class="lt-face">' + H.coverHTML(c, fv || tk ? Object.assign({ tag: tk }, fv ? { favLoot: true } : null, sealG(id, tk)) : undefined) + up + '</span>' +
      '<div class="ar">' + esc(c.artist) + '</div><div class="al">' + esc(c.album) + '</div>' + ((H.luStars && !(K && r.bag.indexOf(id) >= 0) && H.luStars(id)) || H.starsHTML(c)) + ear + fxHTML(i, false) +   // luStars：包包裡那張聽膩了＝扣過的星（第 I 波 I-2；沒有＝''）；片況：背包裡那張有雜音是那一張的事，這裡寫這張原本的星；fxHTML：v8.1 帶籤那張的效果那一行
      (have ? '<button type="button" class="lb-pickb key" disabled>' + esc((C().shopUi && C().shopUi.owned) || '背包裡有了') + '</button>'
        : sw ? '<span class="lt-bb"><button type="button" class="lb-pickb key" data-pick="' + esc(id) + '">' + esc(U('take')) + '</button>' +
          '<button type="button" class="lb-pickb key lt-sw" data-swap="' + esc(id) + '">' + esc(((C().lineup || {}).ui || {}).swapIn || '') + '</button></span>'
        : '<button type="button" class="lb-pickb key" data-pick="' + esc(id) + '">' + esc(U('take')) + '</button>');
  }
  // v8 唱片籤（dev/v8/SPEC.md §2.3、§6-1）：這一列哪張帶籤（engine finishFight 寫的 pending.tags；v8 關＝沒有這一欄）。切磋那列不帶
  function tagAt(id) { var t = !S.enc && S.p && S.p.tags && typeof S.p.tags === 'object' ? S.p.tags[id] : null; return typeof t === 'string' && t ? t : null; }
  // v18 未拆封：片況一律 NEW（店主 12-27），跟這一列其他張不同級＝那張自己貼一顆片況貼紙
  function sealG(id, tk) { var K = tk === 'seal' ? CN() : null; return K ? { cnd: K.offer(S.kind === 'chest' ? 'chest' : 'loot', id, H.run()) } : null; }
  function tileUp(i) {
    var g = isGoldSrc(S.p.src && S.p.src[i]);
    return '<div class="lb-ct lt-c up' + (g ? ' gold' : '') + '" data-k="' + i + '" data-cid="' + esc(S.p.cards[i]) + '">' + tileUpInner(i) + '</div>';
  }
  function tileEl(i) { return S && S.el ? qs('.lt-c[data-k="' + i + '"]', S.el) : null; }
  // 翻開第 i 張：2D 翻（scaleX 收起 → 換封面 → 打開；WebKit 不用 3D）；減少動態＝直接亮
  function flip(i, quiet) {
    if (!S || S.flipped[i]) return;
    S.flipped[i] = true;
    var t = tileEl(i); if (!t) return;
    var g = isGoldSrc(S.p.src && S.p.src[i]), tk = tagAt(S.p.cards[i]);
    // v8.1 R7（NOTES-U3）：翻牌中到翻開後 GUARD 毫秒內點封面不開唱片資訊（ui.js bindInfoTaps 看 .arming：吃掉那一下、什麼都不做）。
    //   「點一下翻開」跟自動翻牌搶同一下時，那一下落在剛翻開的封面上＝不算
    if (!quiet) t.classList.add('arming');
    S.upAt = Date.now() + (A().rm || quiet ? 0 : ms('turn'));   // 最後一張什麼時候翻好的（early15）
    var swap = function () {
      if (!t.isConnected) return;
      t.classList.remove('down', 'turn'); t.classList.add('up');
      t.setAttribute('data-cid', S.p.cards[i]);
      t.innerHTML = tileUpInner(i);
      if (g && !A().rm) { t.classList.add('spark'); after(function () { t.classList.remove('spark'); }, 900); }
      if (!quiet) setTimeout(function () { t.classList.remove('arming'); }, GUARD);
      if (!quiet && !S.spotted && H.spot) { S.spotted = true; H.spot(S.el); }   // v12：第一顆「收這張」亮起來那一刻
      // v8.1 R7：帶籤那張翻開＝籤 pop 一下（減少動態不 pop）；R2：pop 完出第一次的小提示（等點）
      if (tk) {
        var pop = !quiet && !A().rm;
        if (pop) { t.style.setProperty('--tp', ms('tagPop') + 'ms'); t.classList.add('tagpop'); after(function () { t.classList.remove('tagpop'); }, ms('tagPop') + 40); }
        tagTip(pop ? ms('tagPop') : 0);
      }
    };
    if (!quiet) sfx(g ? 'ding' : 'flip');
    if (A().rm || quiet) return swap();
    t.classList.add('turn');
    after(swap, ms('turn'));
  }
  function flipAll(quiet) { if (!S) return; for (var i = 0; i < S.p.cards.length; i++) flip(i, quiet); }
  function allFlipped() { return !!S && S.flipped.every(Boolean); }
  // 三張自己翻（每張隔 flipGap）。v8.1 R7：帶籤那張排最後、前面多停一下（上一張翻開到它翻開＝tagWait，比 gap 長）
  function autoFlip(gap) {
    var k = 0, last = [], at = 0;
    for (var i = 0; i < S.p.cards.length; i++) (function (j) {
      if (S.flipped[j]) return;
      if (tagAt(S.p.cards[j])) { last.push(j); return; }
      at = k++ * gap;
      after(function () { ripe(j, function () { flip(j); if (allFlipped()) whenAllUp(); }); }, at);
    })(i);
    last.forEach(function (j, n) {
      after(function () { ripe(j, function () { flip(j); if (allFlipped()) whenAllUp(); }); }, (k ? at + Math.max(gap, ms('tagWait')) : 0) + n * gap);
    });
  }
  // 全部翻開之後：第一次出戰利品列，老闆提醒一次（save.seen.firstLoot；真的說了才記）。
  //   錢、經驗那兩條（頂上，約 3 秒）收掉才說：泡泡在店景右上，會被錢那條蓋住
  //   v8（NOTES-U1）：寶箱也走這裡（只為了唱片籤那則小提示；第一次那句照舊只有戰利品列講）
  function whenAllUp() {
    if (!S || S.saidFirst || S.enc) return;   // 切磋那列不講第一次那句（那句講的是主線的「不收」）
    S.saidFirst = true;
    // 帶籤那張一開始就翻開了（減少動態、重新整理回來）或早就被點開了：小提示現在出（翻牌那一下已經送過＝tagTip 自己不重送）；還在翻＝翻開那一刻 flip 送
    if (S.el && qs('.lt-c.up .v8t', S.el)) tagTip(0);
    //   減少動態也一樣等（錢那條照樣在 1.35 秒出、停約 2 秒；而且一開始鏡頭還沒定，量泡泡出不出界會量錯）
    var wait = S.out && S.out.quick && !(S.out.packetCash > 0) ? ms('pop') : S.out && S.kind === 'loot' ? Math.max(0, (S.t0 || 0) + ms('fly') + Math.round(3000 / A().k) - Date.now()) : 0;
    if (S.kind === 'loot') after(sayFirst, wait);
  }
  // 第一次出戰利品列：老闆提醒一次（save.seen.firstLoot；真的說了才記）。
  //   v8.1 R2（NOTES-U3）：唱片籤小提示排在前面：它還在（或正要出）＝等它被點掉才說（同一時間只有一則老闆的話）
  function sayFirst() {
    if (!S || S.kind !== 'loot') return;
    if (S.tipPend || tipOn()) { after(sayFirst, 250); return; }
    try { if (!H.seen('firstLoot') && !(H.hush && H.hush('firstLoot'))) { var lf = H.luFirst ? H.luFirst() : null; H.markSeen('firstLoot'); ownerLine(lf ? fill(lf, { n: mt(S.p.skipCash || 400) }) : U('firstLoot', { n: mt(S.p.skipCash || 400) }), 3800); } } catch (e) { console.error(e); }   // 第 I 波 I-2：上場制的一趟換那句（包包多一張不會稀釋）
  }
  // v8 第一次看到唱片籤（SPEC §6-5）：等點的老闆小提示圈住翻開那張的籤（ui.js host.v8Tip 管「只在真的一趟、一輩子一次」）。
  //   v8.1 R2（NOTES-U3）：帶籤那張翻開的當下就出（籤 pop 完），不等錢條、不等老闆第一次那句（那句排在它後面）；真的等點（tutorial o.hold：出現後 READ_MS 內的點擊不算、它還在時收不走那張）。
  //   一列只送一次；這一列沒送出去（例如自動玩、已經看過）＝對決裡手牌第一次有籤時那則備援照舊（duel.js；真的沒看到才出）
  function tagTip(delay) {
    if (!S || S.enc || S.tipAsked || !H.v8Tip || !S.p || !S.p.tags) return;
    S.tipAsked = true; S.tipPend = true;
    var me = S, n = 0;
    var go = function () {
      if (S !== me) return;
      if (S.busy) { S.tipPend = false; return; }
      var t = S.el && qs('.lt-c.up .v8t', S.el);
      if (!t) { if (++n < 30) after(go, 100); else S.tipPend = false; return; }
      try { H.v8Tip(t); } catch (e) { console.error(e); }
      S.tipPend = false;
    };
    after(go, delay | 0);
  }
  function tipOn() { try { return !!(H.v8TipOn && H.v8TipOn()); } catch (_) { return false; } }
  // 老闆說一句：店景泡泡；泡泡被舞台邊切掉（375 寬的領獎鏡頭，老闆在右上、泡泡只能往右放）就改成一顆吐司（整句看得到）。
  //   鏡頭可能還在動（重新整理回來、減少動態直接換鏡頭）：泡泡還在就多量幾次，哪一次出界就改吐司
  function ownerLine(text, ms) {
    var b = null; try { b = H.say('o', text, ms); } catch (e) { console.error(e); }
    var moved = false;
    var chk = function () {
      if (moved || !b || !b.isConnected) return;
      var r = b.getBoundingClientRect(), st = null; try { st = H.stageRect(); } catch (_) {}
      if (st && (r.left < st.left - 1 || r.right > st.right + 1 || r.top < st.top - 1)) { moved = true; try { H.unsay('o'); H.toast(text, 'keep long say'); } catch (e) { console.error(e); } }
    };
    if (W.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(chk); }); else setTimeout(chk, 32);
    [250, 700, 1400].forEach(function (t) { setTimeout(chk, t); });
  }

  // ------------------------------------------------------------------ 面板
  function gridHTML() {
    var n = S.p.cards.length, h = '';
    for (var i = 0; i < n; i++) h += S.flipped[i] ? tileUp(i) : tileDown(i);
    return '<div class="lb-rgrid lt-row n' + Math.max(3, Math.min(4, n)) + (fxRow() ? ' v8fx' : '') + (S.popped ? '' : ' hold') + '" role="group">' + h + '</div>';   // v8fx：這一列有帶籤那張的效果那一行（v8.1 R7）
  }
  // v15 講好的「配件也給你」到手（engine pending.need 'cardThenRelic'）：唱片、配件都拿得到，誰先都行；唱片那一下過了（收了或不收）＝這一頁換成只剩配件（gearHTML）
  function both15() { var p = S.p; return !!(p && p.kind && p.need === 'cardThenRelic' && !p.prologue); }
  function V15(k) { return (((C().v15 || {}).ui) || {})[k] || ''; }
  function gearHTML(relics) {
    return '<div class="hd"><h3>' + esc(V15(relics.length > 1 ? 'gearPick' : 'gear')) + '</h3></div><div class="lb-opts lt-gear">' + H.relicButtonsHTML(relics, 'data-r') + '</div>' +
      '<div class="foot"><button type="button" class="lb-btn wide lt-skip" data-a="skip">' + esc(V15('gearNo')) + '</button></div>';
  }
  function footHTML() {
    var p = S.p, relics = (p.relics || []).filter(function (id) { return (C().relics || {})[id]; });
    var skipTx = esc(S.enc ? S.enc.skip : U('skip', { n: mt(p.skipCash || 0) }));   // 切磋：「改拿 $200」
    if (p.relicDone || !relics.length) return '<div class="foot"><button type="button" class="lb-btn wide lt-skip" data-a="skip">' + skipTx + '</button></div>';
    var skip = '<button type="button" class="lb-btn lt-skip" data-a="skip">' + skipTx + '</button>';
    var cap = both15() ? V15('gear') : S.kind === 'chest' ? U('chestRelic') : U('orRelic');
    // 第 D 波（SPEC-D §2.8-6）：樂歷 Lv10 起菁英／藏家的配件三選一＝三件排成一列三格，「不收 +$200」移到下一行的小字鈕（站面板照捲，三格在第一屏）
    if (relics.length > 1) return '<div class="lt-rel3"><span class="cap">' + esc(cap) + '</span><div class="row3">' + H.relicButtonsHTML(relics, 'data-r', { cell: true }) + '</div></div>' +
      '<div class="foot"><button type="button" class="lb-btn wide lt-skip sm" data-a="skip">' + skipTx + '</button></div>';
    return '<div class="foot two rel"><div class="orr"><span class="cap">' + esc(cap) + '</span>' + H.relicButtonsHTML(relics, 'data-r') + '</div>' + skip + '</div>';
  }
  // 木箱（保底那箱：箱子底下也寫老闆那句，店景右上的泡泡常被頂上錢那條蓋住）
  function crateHTML() {
    var pity = S.out && S.out.pity;
    return '<button type="button" class="lt-crate' + (pity ? ' pity' : '') + '" data-a="lid" aria-label="' + esc(U('chestOpen')) + '"><span class="box" aria-hidden="true"><i class="lid"></i><i class="body"></i></span>' +
      (pity ? '<span class="pt">' + esc(U('chestPity')) + '</span>' : '') + '<span class="cap">' + esc(U('chestOpen')) + '</span></button>';
  }
  function sheetHTML() {
    var p = S.p, r = H.run(), b15 = both15(), RL = b15 && p.cardDone && !p.relicDone ? (p.relics || []).filter(function (id) { return (C().relics || {})[id]; }) : [];
    if (RL.length) return gearHTML(RL);
    var title = S.enc ? S.enc.title : S.kind === 'chest' ? U('chestTitle') : (H.lootTitle && H.lootTitle(!b15 && !p.relicDone && (p.relics || []).length > 0)) || U('lootTitle');
    var bag = r && Array.isArray(r.bag) && !(S.enc && S.enc.mode !== 'bag') ? H.bagText(H.bagN ? H.bagN(r) : r.bag.length) : '';   // 切磋唱片櫃模式：包包不變，不寫張數
    var cards = p.cards && p.cards.length, cn = cards ? condHTML() : '';
    return '<div class="hd"><h3>' + esc(title) + '</h3>' + cn + '<span class="sub">' + esc(bag) + '</span></div>' +
      (cards ? '<div class="lt-area' + (S.kind === 'chest' && !S.open ? ' shut' : '') + '">' + gridHTML() + (S.kind === 'chest' && !S.open ? crateHTML() : '') + '</div>' +
        (S.enc && S.enc.note ? '<p class="note en-note">' + esc(S.enc.note) + '</p>' : '') +   // 切磋：盤面上補過星、收下的是原本的星數（審查修正 p2b）
        (H.rewardNote() ? '<p class="note">' + esc(H.rewardNote()) + '</p>' : '') : '') +
      footHTML();
  }
  // v143：面板一開就先抓這一列的封面（原本翻開那一刻才抓：先看到一塊寫著專輯名的白方塊）；翻的時候最多等 1.2 秒（coverIn）
  var PRE = {};
  function preCovers() {
    if (!H.coverUrl) return;
    (S.p.cards || []).forEach(function (id) { var u = card(id) && H.coverUrl(card(id)); if (!u || PRE[u]) return; try { var im = new Image(); im.decoding = 'async'; im.src = u; PRE[u] = im; } catch (_) {} });
  }
  function coverIn(i) {
    var c = S && card((S.p.cards || [])[i]), im = c && H.coverUrl && PRE[H.coverUrl(c)];
    return !im || im.complete;
  }
  function ripe(i, fn, n) {                       // 圖還沒到：再等一下（一次 0.1 秒、最多 12 次）再翻
    if (coverIn(i) || (n | 0) >= 12) { fn(); return; }
    var me = S; after(function () { if (S === me) ripe(i, fn, (n | 0) + 1); }, 100);
  }
  function render() {
    preCovers();
    var html = sheetHTML();
    var s = H.sheet(html, 'reward lt-sheet ' + S.kind + (S.enc ? ' enc' : '') + (fxRow() ? ' v8fx' : ''));   // v8fx：這一列有帶籤那張的效果那一行（v8.1 R7；矮螢幕收緊間距）
    S.el = s;
    s.addEventListener('click', onClick);
    condHd(s);
    H.fit(s);
    condHd(s);                                    // 量完高度，矮螢幕那行灰字可能收掉、「↑＝…」搬進標題列：再看一次放不放得下
    return s;
  }

  // ------------------------------------------------------------------ 點擊
  function onClick(e) {
    if (!S || S.busy) return;
    var t = e.target, el;
    if ((el = t.closest && t.closest('[data-flip]'))) {
      if (!S.armed) return;
      var i = +el.getAttribute('data-flip');
      groundTap();
      flip(i); if (allFlipped()) whenAllUp();
      return;
    }
    if ((el = t.closest && t.closest('[data-a=lid]'))) { if (!S.open) groundTap(); openLid(); return; }
    if ((el = t.closest && t.closest('[data-pick]'))) { if (!el.disabled) takeIt(el.getAttribute('data-pick'), el); return; }
    if ((el = t.closest && t.closest('[data-swap]'))) { if (!el.disabled) takeIt(el.getAttribute('data-swap'), el, true); return; }   // 第 I 波 I-2：收這張＋換上場
    if ((el = t.closest && t.closest('[data-r],[data-a=skip]')) && early15(e, el)) return;
    if ((el = t.closest && t.closest('[data-r]'))) { relicIt(el.getAttribute('data-r')); return; }
    if ((el = t.closest && t.closest('[data-a=skip]'))) { skipIt(); return; }
  }
  // v15：從結算那一頁按黑鈕過來的（out.quick），同一個位置換成「不收」「配件」：三張全翻開之後 1.5 秒內真手指按到不算、晃一下（還沒全翻開時按到＝先翻開給他看，showFirst）。「收這張」不擋
  var LATE15 = 1500;
  function early15(e, el) {
    if (!S.out || !S.out.quick || S.enc || !e.isTrusted || !e.detail || A().k > 1 || !allFlipped()) return false;
    var ago = Date.now() - (S.upAt || 0);
    if (ago >= LATE15) { if (!(S.upAt && H.stuck && H.stuck(ago))) return false; }      // 從結算頁、還沒翻好之前就在同一個地方一直點過來的那一串：停一下才算（ui.js stuck）
    H.stick(el);                                     // 晃一下；同一處第二下起寫「停一下再按」
    return true;
  }
  // 上線後記（SPEC-C §15「點地上東西的比例」）：這一列玩家自己點了蓋牌／木箱（不是等它自己翻）；一列最多算一次，÷ lootRows 就是比例
  function groundTap() { if (!S || S.tapped) return; S.tapped = true; try { if (H.log) H.log('ground'); } catch (e) { console.error(e); } }
  // 錢還沒飛（玩家很快就選了）：剩下的幾段併成一段，排到下一個畫面才跳（ui.js cashAfter）
  function flushMoney(extra) {
    if (!S) return;
    var segs = S.money.filter(function (x) { return !x.shown; });
    S.money.forEach(function (x) { x.shown = true; });
    var r = H.run(), now = r ? r.money | 0 : 0;
    var from = segs.length ? segs[0].from : now - (extra | 0);
    if (now > from) H.cashAfter(from, now);
  }
  // 這一列的唱片全部算「認識」（rewardNote「沒收的也都算認識了」）；回新認識的張數
  function shelveAll() {
    var n = 0;
    (S.p.cards || []).forEach(function (id) { if (!card(id)) return; var had = false; try { had = !!H.shelfHas(id); } catch (_) {} if (!had) n++; try { H.shelfAdd(id); } catch (e) { console.error(e); } });
    return n;
  }
  function done(res) {
    var fin = S.finish;
    S.busy = true;
    lexpToast();                                  // 紅包是樂歷那種、還沒演到就選了：吐司照出（.keep，換畫面也留著）
    fin(res);
  }
  function lexpToast() {
    var pk = S && S.out && S.p.packet;
    if (!pk || pk.kind !== 'lexp' || S.lexpShown) return;
    S.lexpShown = true;
    try { H.toast(U('packetLexp', { n: pk.n }), 'gold keep'); } catch (e) { console.error(e); }
  }
  function takeIt(id, btn, swap) {
    S.busy = true; sfx('pocket');
    var tile = btn && btn.closest('.lt-c'), cv = tile && qs('.lb-cv', tile), c = card(id);
    shelveAll();
    try { if (cv && c) H.fly(c, cv, S.enc && S.enc.mode !== 'bag' ? H.wallRect() : H.bagRect()); } catch (e) { console.error(e); }   // 切磋唱片櫃模式：飛向唱片櫃
    (S.enc ? S.enc.take(id) : H.take(id)).then(function (res) {
      if (!res) { S.busy = false; return; }
      flushMoney(0);
      // 第 I 波 I-2：收完再問「換掉哪一張？」（不換＝留在包包）；問完才往下走
      if (swap && H.swapIn) return Promise.resolve(H.swapIn(id)).catch(function (e) { console.error(e); }).then(function () { done(res); });
      done(res);
    });
  }
  // v143（新牌桌）：木箱還沒掀、唱片還蓋著就按到底下的「改拿配件／不收」＝先掀開、翻開給你看，這一下不算（試玩：打贏藏家連點，木箱一眼都沒看到就沒了）
  function showFirst() {
    if (!H.board12 || !H.board12() || !S || S.enc || allFlipped()) return false;
    if (S.kind === 'chest' && !S.open) { groundTap(); openLid(); return true; }
    flipAll(); if (allFlipped()) whenAllUp();
    return true;
  }
  function relicIt(rid) {
    if (showFirst()) return;
    S.busy = true; sfx('select');
    H.relic(rid).then(function (res) {
      var r = H.run();
      if (!res || (r && r.pending === S.p && !S.p.relicDone)) { S.busy = false; if (H.alive()) redraw(); return; }   // 配件滿了按「算了」：同一列放回來
      shelveAll();
      flushMoney(0);
      done(res);
    });
  }
  function skipIt(auto) {
    if (!auto && showFirst()) return;
    S.busy = true;
    flipAll(true);
    var n = shelveAll();
    var res = S.enc ? S.enc.skipFn() : H.skip();
    var cash = 0; ((res && res.effects) || []).forEach(function (f) { if (f.cash) cash += f.cash; });
    if (n > 0) {
      sfx('select');
      try { H.toast(U('shelfPlus', { n: n }), 'keep'); } catch (e) { console.error(e); }
      if (!A().rm) qsa('.lt-c .lb-cv', S.el).forEach(function (cv, j) { var c = card(S.p.cards[j]); try { if (c) H.fly(c, cv, H.wallRect()); } catch (e) { console.error(e); } });
    }
    flushMoney(cash);
    done(res);
  }

  // ------------------------------------------------------------------ 面板頂邊的演出（字幕、錢袋、音符、紅包）
  //   掛在 #app、壓在舞台上（舞台 z 3 比面板高）：ui.js overlay() 把它的 top 釘在舞台下緣＝面板頂邊（鏡頭收放時 ResizeObserver 跟著走）；換畫面 cleanup 收掉
  function fxLayer() {
    qsa('.lt-fx').forEach(function (x) { x.remove(); });
    var f = D.createElement('div'); f.className = 'lt-fx';
    try { H.overlay(f); } catch (e) { console.error(e); return null; }
    return f;
  }
  function caption(fx) {
    var beats = (C().script && C().script.drop) || [], b = beats[0];
    if (!b || !b.text || !fx) return;
    var cap = D.createElement('div'); cap.className = 'lt-cap'; cap.textContent = b.text;
    cap.setAttribute('role', 'status'); cap.setAttribute('aria-live', 'polite');
    fx.appendChild(cap);
    after(function () { cap.classList.add('out'); after(function () { cap.remove(); }, 400); }, ms('cap'));
  }
  function itemHTML(cls, label) { return '<span class="lt-it pre ' + cls + '"><i class="ic" aria-hidden="true"></i><b>' + esc(label) + '</b></span>'; }
  // 錢、經驗飛向頂欄（WAAPI；減少動態＝淡掉）
  function flyUp(node, then) {
    if (!node) { if (then) then(); return; }
    var top = null; try { top = H.topRect(); } catch (_) {}
    var r = node.getBoundingClientRect();
    if (A().rm || !top || !node.animate) { node.classList.add('gone'); if (then) then(); return; }
    var dx = top.left + top.width / 2 - (r.left + r.width / 2), dy = top.top + top.height / 2 - (r.top + r.height / 2);
    var a = node.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px) scale(.55)', opacity: 0.2 }],
      { duration: Math.round(420 / A().k), easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
    a.onfinish = function () { node.classList.add('gone'); if (then) then(); };
  }
  function drops(fx, out) {
    if (!fx || !out) return [];
    var row = D.createElement('div'); row.className = 'lt-drops'; fx.appendChild(row);
    var items = [];
    if (out.earn > 0) items.push(['bag', '+' + money(out.earn)]);
    if (out.xp && out.xp.gain > 0) items.push(['note', U('xpGain', { n: out.xp.gain })]);
    var pk = S.p.packet;
    if (pk && pk.kind === 'cash' && out.packetCash > 0) items.push(['pk', U('packetCash') + ' +' + money(out.packetCash)]);
    else if (pk && pk.kind === 'lexp') items.push(['pk lexp', U('packetLexp', { n: pk.n })]);
    row.innerHTML = items.map(function (x) { return itemHTML(x[0], x[1]); }).join('');
    return qsa('.lt-it', row);
  }

  // ------------------------------------------------------------------ 戰利品列
  function lootFlow(o) {
    if (!ok('lootFlow')) return;
    o = o || {};
    var p = o.p, out = o.out || null, a = A();
    S = { kind: 'loot', p: p, out: out, finish: o.finish || function () {}, el: null, busy: false, armed: false, popped: false, open: true, t0: Date.now(),
      flipped: (p.cards || []).map(function () { return !out || a.rm; }), money: [], enc: o.enc || null };
    // 錢：先酬勞（起點扣掉紅包那筆，CRITIQUE 1.9b）、再紅包那一段
    if (out) {
      var m = out.money | 0, pk = out.packetCash | 0;
      if (out.earn > 0) S.money.push({ from: m - pk - out.earn, to: m - pk });
      if (pk > 0) S.money.push({ from: m - pk, to: m, packet: true });
    }
    if (!out || a.rm) { S.popped = true; S.armed = true; }
    render();
    if (p.cards && p.cards.length && !S.enc) try { H.floor(p.cards[0]); } catch (e) { console.error(e); }   // 切磋：他還站在對戰台，地上不放那張
    if (!S.enc) policyHook();                        // 切磋不給自動玩（UI.auto 不開邀請）
    if (!out) { if (allFlipped()) whenAllUp(); return; }
    var fx = S.enc ? null : fxLayer();               // 切磋：沒有字幕「對方似乎掉落了什麼」、沒有錢袋與經驗那兩格（只有三張蓋牌跳出來）
    if (fx) caption(fx);
    var its = drops(fx, out);
    // 0.3 秒：錢袋、音符、紅包、三張蓋牌一樣一樣跳出來（每樣一聲啵，一次比一次高）
    var Q = !!out.quick;
    after(function () {
      var grid = qs('.lt-row', S.el), tiles = qsa('.lt-c', S.el), k = 0;
      if (grid) grid.classList.remove('hold');
      S.popped = true;
      if (Q && !a.rm && out.from && out.from.length === tiles.length) { fromPeeks(tiles, out.from); tiles = []; }   // v15：從小結算那一頁露出上緣的位置跳上來
      its.concat(tiles).forEach(function (node, j) {
        if (a.rm) { node.classList.remove('pre'); node.classList.add('in'); return; }   // 減少動態：直接淡進（不彈）
        node.classList.add('pre');
        after(function () { node.classList.remove('pre'); node.classList.add('in'); sfx('pop', { k: Math.min(6, k++) }); }, j * ms('popGap'));
      });
    }, a.rm ? 0 : ms(Q ? 'qpop' : 'pop'));
    after(function () { S.armed = true; }, a.rm ? 0 : ms(Q ? 'qflip' : 'arm'));
    // 1.35 秒：錢、經驗飛進頂上那條
    if (fx) after(function () {
      var bag = qs('.lt-it.bag', fx), note = qs('.lt-it.note', fx), pkEl = qs('.lt-it.pk', fx);
      flyUp(bag, function () { var s0 = S.money[0]; if (s0 && !s0.shown && !s0.packet) { s0.shown = true; H.cashRise(s0.from, s0.to); } });
      if (note) after(function () { flyUp(note, function () { try { H.xpRise(out.xp); } catch (e) { console.error(e); } }); }, 120);
      if (pkEl) after(function () {
        flyUp(pkEl, function () {
          var s1 = S.money.filter(function (x) { return x.packet; })[0];
          if (s1 && !s1.shown) { s1.shown = true; sfx('coin', { k: 4 }); H.cashRise(s1.from, s1.to); }
          else lexpToast();
        });
      }, 900);
    }, ms('fly'));                                   // 減少動態也等到 1.35 秒（錢袋、音符先停在面板頂邊看得到，時間到直接收、不飛）
    // 1.5 秒起：沒翻的自己翻
    if (!a.rm) after(function () { autoFlip(ms('flipGap')); }, ms(Q ? 'qflip' : 'autoflip'));
    else whenAllUp();
  }

  // v15：三張從小結算那一頁的位置跳到自己那一格（2D 位移＋縮放；一張接一張，每張一聲啵）
  function fromPeeks(tiles, R) {
    tiles.forEach(function (t, j) {
      var f = qs('.lt-face', t), b = f && f.getBoundingClientRect(), r = R[j]; if (!f || !f.animate || !b.width) return;
      var d = Math.round((60 + j * 0) / A().k), dx = r.left - b.left, dy = r.top - b.top, s = r.width / b.width;
      f.style.transformOrigin = '0 0';
      var an = f.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', offset: 0 }, { transform: 'translate(' + dx * .1 + 'px,' + (dy * .1 - 14) + 'px) scale(' + (1 + (s - 1) * .2) + ')', offset: .7 }, { transform: 'none', offset: 1 }],
        { duration: Math.round(320 / A().k), delay: j * d, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
      an.onfinish = function () { f.style.transformOrigin = ''; };
      after(function () { sfx('pop', { k: j }); }, j * d + Math.round(200 / A().k));
    });
  }

  // ------------------------------------------------------------------ 藏家寶箱
  function chestFlow(o) {
    if (!ok('chestFlow')) return;
    o = o || {};
    var p = o.p, out = o.out || null, a = A();
    var instant = !out || a.rm;
    S = { kind: 'chest', p: p, out: out, finish: o.finish || function () {}, el: null, busy: false, armed: true, popped: true, open: instant,
      flipped: (p.cards || []).map(function () { return instant; }), money: [] };
    if (out && out.dareCash > 0) S.money.push({ from: (out.money | 0) - out.dareCash, to: out.money | 0, dare: true });
    render();
    sfx('crate');
    policyHook();
    if (instant) {
      if (out && out.dareCash > 0) { S.money[0].shown = true; H.toast(U('dareDone', { n: mt(out.dareCash) }), 'gold keep'); H.cashRise(S.money[0].from, S.money[0].to); }
      whenAllUp();                                   // v8.1 R2：一開始就翻開（減少動態、重新整理回來）＝唱片籤小提示現在出
      return;
    }
    // 掀蓋前：保底（這箱一定有鎮店盤格）＝老闆驚嘆號＋泡泡；踢館帖撐完＝+$5,000
    after(function () {
      if (out.pity) { try { H.emote('o', 'excl', 1600); H.say('o', U('chestPity'), 2200); } catch (e) { console.error(e); } }
      var d = S.money.filter(function (x) { return x.dare; })[0];
      if (d && !d.shown) { d.shown = true; H.toast(U('dareDone', { n: mt(out.dareCash) }), 'gold keep'); H.cashRise(d.from, d.to); }
    }, ms('pop'));
    // v143（新牌桌）：上面寫「點一下掀開」就真的等你點；1.2 秒起蓋子自己晃一晃提醒，4 秒沒點才自己開（原本 1.2 秒就自己開了，手還沒伸過去）
    var cap15 = out.quick && qs('.lt-crate .cap', S.el); if (cap15) cap15.style.visibility = 'hidden';
    if (out.quick) after(openLid, ms('qlid') + (out.pity ? 700 : 0));   // v15：按過「掀開他的木箱」了，不用再點一次
    else if (H.board12 && H.board12()) { after(function () { var cr = S && !S.open && S.el && qs('.lt-crate', S.el); if (cr) cr.classList.add('nud'); }, ms('lid')); after(openLid, ms('lidWait')); }
    else after(openLid, ms('lid'));
  }
  function openLid() {
    if (!S || S.kind !== 'chest' || S.open) return;
    S.open = true;
    var area = qs('.lt-area', S.el), crate = qs('.lt-crate', S.el);
    sfx('crate');
    if (crate) { crate.classList.add('open'); after(function () { crate.remove(); }, A().rm ? 0 : 320); }
    if (area) area.classList.remove('shut');
    autoFlip(ms('chestGap'));
  }

  // ------------------------------------------------------------------ 自動玩（__lab.autoplay）：先全部翻開，再照引擎策略收／換配件／不收
  function policyHook() {
    try {
      H.auto(function () {
        if (!S || S.busy) return;
        if (S.kind === 'chest' && !S.open) { S.open = true; var cr = qs('.lt-crate', S.el); if (cr) cr.remove(); var ar = qs('.lt-area', S.el); if (ar) ar.classList.remove('shut'); }
        flipAll(true);
        var ch = H.policy() || { type: 'skip' };
        if (ch.type === 'take' && S.p.cards.indexOf(ch.cardId) >= 0) takeIt(ch.cardId, qs('[data-pick="' + (W.CSS && CSS.escape ? CSS.escape(ch.cardId) : ch.cardId) + '"]', S.el));
        else if (ch.type === 'relic') { S.busy = true; H.relic(ch.relicId, ch.dropRelicId).then(function (res) { if (!res) { S.busy = false; skipIt(true); return; } shelveAll(); flushMoney(0); done(res); }); }
        else skipIt(true);
      }, 300);
    } catch (e) { console.error(e); }
  }

  function redraw() {
    if (!S || !H || !H.alive()) return;
    S.busy = false; S.armed = true; S.popped = true;
    if (S.kind === 'chest' && !S.open) S.open = true;
    for (var i = 0; i < S.flipped.length; i++) S.flipped[i] = true;
    render();
    if (both15() && S.p.cardDone) try { H.unsay('o'); } catch (e) { console.error(e); }   // 只剩配件：老闆教「背包越厚……」那句收掉
    if (!S.enc) policyHook();
  }

  // v15：這一列唱片的面板要多高（小結算那一頁跟它一樣高，按下去鏡頭才不用再動一次）。只量、不留在畫面上
  function measure(p) {
    if (!H || !H.probe || !p || !(p.cards || []).length) return 0;
    var keep = S, h = 0;
    S = { kind: p.kind, p: p, out: null, el: null, open: true, popped: true, flipped: p.cards.map(function () { return true; }), money: [] };
    try { h = H.probe(sheetHTML(), 'reward lt-sheet ' + p.kind + (fxRow() ? ' v8fx' : '')); } catch (e) { console.error(e); }
    S = keep; return h;
  }

  W.DipLabLoot = {
    measure: measure,
    configure: function (host) { H = host || null; },
    lootFlow: lootFlow,
    chestFlow: chestFlow,
    redraw: redraw,
    flipAll: function () { flipAll(true); if (S && S.kind === 'chest' && !S.open) { S.open = true; var cr = S.el && qs('.lt-crate', S.el); if (cr) cr.remove(); var ar = S.el && qs('.lt-area', S.el); if (ar) ar.classList.remove('shut'); } },
    state: function () { return S ? { kind: S.kind, flipped: S.flipped.slice(), open: S.open, busy: S.busy, armed: S.armed } : null; }
  };
})();

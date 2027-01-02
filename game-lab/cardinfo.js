/* game-lab/cardinfo.js：唱片資訊（店主 roguelike 版 openCardInfo 移植；SPEC-v2 §4）。Agent U。
 *
 * window.DipLabCardInfo = {
 *   open(card | cardId, { attr, from }) → Promise<void>   // 關掉時 resolve（duel.js 用它暫停結算、教學用它等「關閉」）
 *   close(), isOpen(), current() → card|null
 *   on('open'|'close', cb) → off()
 *   fetchDesc(card) → Promise<string>                      // /album-desc（只在 DESC_OK 網域打；2.5 s 逾時、快取）
 *   config({ onSoundUnlock(), cardOf(id), apex })          // ui.js：唱機第一次開聲音時寫存檔；id → 帶改造（洗過）的卡；apex＝頂點卡試做（?apex=1）
 *     apex 開著時，頂點卡（試做名單裡的）三軸改成灰字＋「王牌不比星。」，下面多一塊「王牌能力」：能力名・時機＋說明（他丟的那張不出：客人的王牌照舊 7 星）
 *     第 I 波 I-1「翻面」（content.encore 開著）：「王牌能力」那塊多一行「王牌翻面：看穿他一次，再發動一次。」；
 *       沒開 apex 時三張 7 星王牌也多這一行（「王牌翻面：丟出之後看穿他一次，王牌回到手上（5 星）。」；這一趟 ?fac=1 的異端＝連剋）。他丟的那張不出
 *     v8 唱片籤：config({v8tag}) 有設＝你帶籤的那張三軸下面多一行「首版：剋中多扣 2，被剋多扣 1。」（他丟的那張不出）
 *     v12 P 線：config({big}) 回 true（ui.js ace10()＝新牌桌那一邊）＝整頁掛 .p12、字都 12 px 以上；open(c, {plain:true})＝猜歌那一步，只給看唱片本身：
 *       沒有星數、等級徽章、「王牌不比星。」與王牌黃框（還沒教王牌；挑王牌那一頁的小 i 照出）
 *     名盤不列屬性（店主 2026-12-30）：config({assist}) 有設、這張是幫你一次的名盤（assist(id) 回 {flow, a, story}）＝沒有三軸、沒有等級徽章、沒有「名盤不比星。」，
 *       「名盤」那一塊寫哪一派＋能力＋怎麼翻 B 面＋一句故事（老闆那句介紹就不再出，免得兩句並排）。他手上那張（from 結尾 -e）照舊列星數，徽章寫「7 星」
 *     v6 第 3 段（輔助牌出貨：ui.js 不加網址也設 apex）：config({grow}) 有設＝「王牌能力」那塊照養成等級算能力，多一行「王牌 Lv1　立功 3／10，下一級：學會翻面」＋小字怎麼立功
 * }
 *
 * 版面（由上到下，置中、最寬 360）：唱片資訊 → 封面 200px → 藝人 → 專輯 → 年份 → 王牌徽章 → 三軸色格（這一手的那軸標籤金色）
 *   → 頻率「頻率 ● 暴躁」＋「在頻率光譜找它 ↗」（新分頁到主站 /tune/?q=；v5 第六項）
 *   → 像素唱機（FX().music；點一下停／播）→ 老闆推薦語 → 店家簡介框 → 四平台鈕（烘焙好的連結；執行期不打網路）
 *   → Preview provided courtesy of iTunes → 「關閉」黑色整條（sticky，永遠在畫面底部）。
 * 原始碼：roguelike.html openCardInfo R:L4915–4949、closeCardInfo R:L4874、starsHTML R:L1726、streamingBtnsHtml R:L3748、
 *   .drawmask／.drawcard R:L444–466、.pip R:L69–72、.rogue-mini-player R:L312–326（改名 .lb-mini-player）。CSS 在 style.css。
 * 規則：不用 Firebase；絕不 DipPlayer.mount；只有 #cardInfoMask 吃點擊；封面 draggable=false＋-webkit-touch-callout:none。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  var ACE_ZH = { hall: '殿堂', pearl: '流亡', heresy: '異端' };
  // worker 只對正式站、Pages 預覽與 localhost:5179 開 CORS；其他來源（例如本機 8765）不打，主控台不噴錯（B07）
  var DESC_OK = (function () { try { var h = location.hostname; return /(^|\.)dipvinyl\.tw$/.test(h) || /\.pages\.dev$/.test(h) || location.port === '5179'; } catch (_) { return false; } })();
  var CFG = { onSoundUnlock: null, cardOf: null, apex: false, run: null, grow: null, v8tag: null, big: null, noCond: null, assist: null };   // v8tag：(id, opts) → {k, name, line}｜null（v8 唱片籤那一行；ui.js 照這一趟／這一場的快照給，他的牌一律 null）   // grow：(id) → {lv, label, line, how}｜null（v6 第 3 段王牌養成；ui.js 出貨模式設）   // apex：頂點卡純輔助卡試做（?apex=1；ui.js 設）；run：() → 這一趟（第 D 波棒二 ?fac=1&apex=1 換一格；ui.js 設）
  var S = { mask: null, card: null, resolve: null, offMusic: null, offSound: null, prev: null, started: false, keyH: null, lastFocus: null, cbs: { open: [], close: [] } };

  function FX() { return W.DipLabFx || null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function emit(n, a) { S.cbs[n].slice().forEach(function (cb) { try { cb(a); } catch (e) { console.error(e); } }); }
  function lookup(id) {
    if (CFG.cardOf) { try { var m = CFG.cardOf(id); if (m) return m; } catch (_) {} }
    var C = W.DipLabContent; if (C && C.cards && C.cards[id]) return C.cards[id];
    var K = W.DipLabCards; return (K && K[id]) || null;
  }

  // cards.js 的卡 → 原版卡物件（SPEC-v2 §4.3）
  function toOrigCard(c) {
    return { id: c.id, artist: c.artist || '', album: c.album || '', year: c.year || '', coverUrl: c.coverUrl || c.localCover || '',   // 本機那 9 張只有 168 見方，這裡畫 200：有遠端的先用遠端，載不到退回本機（下面 onerror）
      coverLocal: c.coverUrl && c.localCover ? c.localCover : '',
      classic: c.c | 0, obscurity: c.o | 0, accessibility: c.h | 0, ace: c.tier || null, gold: !!c.gold, previewUrl: c.previewUrl || '', yt: c.yt || null, previewResolved: true,
      junk: !!c.junk, pitch: c.pitch || '', _attr: c._attr || null, painted: !!c.painted,
      appleUrl: c.appleUrl || '', spotifyUrl: c.spotifyUrl || '', bandcampUrl: c.bandcampUrl || '', tune: c.tune || null };
  }
  // 頻率（v5 第六項第二期）：「頻率 ● 暴躁」（主站結果頁同一個寫法）；顏色、名字照 DipLabContent.tunes（抄主站）。只上色、不進規則；手繪封面（不在卡池）沒有
  // 後面接「在頻率光譜找它 ↗」（v5 第六項第一期）：開新分頁到主站 /tune/?q=藝人 專輯（頻率光譜載入後搜這串、轉到那張；同名專輯靠 dip-tune findCards 的整串加分）。
  //   class 不能用 streaming-btn：遊戲也載 ../dip-player.js，它把點 a.streaming-btn 當「去聽串流」→ 關掉這個分頁的自動試聽，回到遊戲就沒聲音（map-site 坑 3）
  //   手繪封面（店裡的，同一張專輯）沒有頻率，只出連結
  function tuneLinkHTML(o) {
    var q = ((o.artist || '') + ' ' + (o.album || '')).trim();
    return q ? '<a class="ci-tune" href="/tune/?q=' + encodeURIComponent(q) + '" target="_blank" rel="noopener">在頻率光譜找它 ↗</a>' : '';
  }
  function tuneHTML(o) {
    var T = (W.DipLabContent || {}).tunes, col = T && T.colors && T.colors[o.tune], link = tuneLinkHTML(o);
    if (o.painted || !col) return link ? '<div class="tn">' + link + '</div>' : '';
    return '<div class="tn" data-tune="' + esc(o.tune) + '"><span class="k">' + esc(T.label || '頻率') + '</span><i style="--tn:' + esc(col) + '" aria-hidden="true"></i>' + esc((T.names || {})[o.tune] || '') + link + '</div>';
  }
  // 片況（2026-12-24；cond.js）：你背包裡的那張，星數照現在的畫。呼叫端給的可能是對決裡那張（已經扣好、帶 cnd），也可能是原卡（店裡、打完看紀錄）→ 一律照這一趟重算，不會外面 4 顆、點進來 5 顆，也不會扣兩次。
  //   他的那張（from 結尾 -e）、猜歌那一步（plain）、手繪封面、王牌與不在背包裡的、沒有片況的一趟＝null：這一頁一個字都不變
  function condOwn(c, opts) {
    var X = W.DipLabCond, E = W.DipLabEngine, r = null;
    if (!X || opts.plain || c.painted || /-e$/.test(String(opts.from || '')) || (CFG.noCond && CFG.noCond())) return null;   // noCond：正在上教學（教學台上那幾張不算片況）
    try { r = CFG.run ? CFG.run() : null; if (!r || !X.of(c.id, r)) return null;
      var d = { run: r, card: E.effCard(W.DipLabContent, r, c.id) };
      // v15 剛洗好：從對決裡打開＝照台上那一份（cnd.fx 還沒播＝已經各多 1 星；沒有 fx＝這場播過了，就不再寫「第一次播」），星數才會跟外面一樣
      if (/^duel:/.test(String(opts.from || '')) && c.cnd) { d.fr = !!c.cnd.fx; if (d.fr) d.card = Object.assign({}, d.card, { c: c.c, o: c.o, h: c.h }); }
      return d; } catch (_) { return null; }
  }
  // 原版 starsHTML：平常 5 格；王牌那軸 7 格。這一手出的那軸（act）標籤金色粗體
  //   low（片況 {ax 哪一種, n 少幾星}）：有雜音少掉的那格畫成橘框空心，看得出原本幾星
  function starsHTML(o, act, low) {
    var rows = [['c', 'classic'], ['o', 'obscurity'], ['h', 'accessibility']];
    return rows.map(function (r) {
      var n = o[r[1]] | 0, x = low && low.ax === r[0] ? low.n | 0 : 0, tot = n + x > 5 ? 7 : 5, pips = '';
      for (var i = 0; i < tot; i++) pips += '<span class="pip' + (i < n ? ' on ' + r[0] : i < n + x ? ' lost' : '') + '"></span>';
      return '<div class="st' + (act === r[0] ? ' act' : '') + '" data-axis="' + r[0] + '"><span class="sl">' + ZH[r[0]] + '</span><div class="pips" aria-label="' + ZH[r[0]] + ' ' + n + (x ? '，' + W.DipLabCond.ui('infoLow', { a: W.DipLabCond.ui('lowTag'), n: x }) : '') + '">' + pips + '</div></div>';
    }).join('');
  }
  // 原版 streamingBtnsHtml：四平台；Apple／Spotify／Bandcamp 用烘焙的直連，沒有就灰（Apple 退回搜尋連結）；YT Music 永遠是搜尋
  function streamingBtnsHtml(o) {
    var q = encodeURIComponent((o.artist + ' ' + o.album).trim());
    var a = function (plat, label, url) {
      return url ? '<a class="streaming-btn" data-platform="' + plat + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + label + '</a>'
        : '<a class="streaming-btn" data-platform="' + plat + '" aria-disabled="true" tabindex="-1">' + label + '</a>';
    };
    return '<div class="streaming-btns">' +
      a('apple', 'Apple Music', o.appleUrl || ('https://music.apple.com/tw/search?term=' + q)) +
      a('spotify', 'Spotify', o.spotifyUrl) +
      a('yt', 'YT Music', 'https://music.youtube.com/search?q=' + q) +
      a('bandcamp', 'Bandcamp', o.bandcampUrl) +
      '</div><div class="stream-attribution">Preview provided courtesy of iTunes</div>';
  }

  // 頂點卡試做（?apex=1）：這張的能力（engine.abilityOf；不在名單＝null）。他丟的那張（牌桌他那格、上一手小列他那張）不露他王牌的能力
  function apexOf(o, opts) {
    if (!CFG.apex || !o.ace || (opts && /^duel:(slot|last|recap)-e$/.test(String(opts.from || '')))) return null;
    var E = W.DipLabEngine, C = W.DipLabContent;
    try {
      var run = CFG.run ? CFG.run() : null;          // 第 D 波棒二（?fac=1&apex=1）：帶派別的 run＝換一格之後的能力（engine.apexAbilityOf；沒有 run.fac＝跟 abilityOf 一樣）
      if (run && run.fac && E && E.apexAbilityOf && C && C.apexTrial) return E.apexAbilityOf(C, o.id, run);
      var G = CFG.grow ? CFG.grow(o.id) : null;        // v6 第 3 段王牌養成：照等級（Lv2 起有翻面）
      // v7 a4 的一趟（dev/v7/ui/PLAN.md 裁定 37）：照這一趟的快照查（Lv1 就會翻面；跟對決裡王牌框、規則卡、挑王牌面板同一句）。沒有快照、或正在打的這一場沒有快照（切磋）＝下面那一行照舊
      if (run && run.v7 && run.prologue !== 'pending' && !(run.duel && !run.duel.v7) && E && typeof E.v7On === 'function' && E.v7On(run, 'a4') && typeof E.v7AbilityOf === 'function' && C && C.apexTrial) return E.v7AbilityOf(C, o.id, G && G.lv > 1 ? G.lv : 1, run.v7);
      return E && E.abilityOf && C && C.apexTrial ? E.abilityOf(C, o.id, G && G.lv > 1 ? G.lv : undefined) : null;
    } catch (_) { return null; }
  }
  // 第 I 波翻面：「王牌翻面：{條件}，{加成}。」一行（engine encoreLine 的「翻面：」換成 infoTitle「王牌翻面：」）。enc＝{when, give}；ace＝7 星王牌那句
  function encHTML(enc, ace) {
    var E = W.DipLabEngine, C = W.DipLabContent, X = C && C.encore;
    if (!enc || !X || X.on === false || !E || typeof E.encoreLine !== 'function') return '';
    var l = ''; try { l = E.encoreLine(C, enc, ace ? { ace: true } : null); } catch (_) {}
    if (!l) return '';
    var k = l.indexOf('：'), U = X.ui || {};
    return '<div class="enc" data-tut="info-enc"><b>' + esc(U.infoTitle || '') + '</b>' + esc(k >= 0 ? l.slice(k) : '：' + l) + '</div>';
  }
  // 沒開 apex 時的 7 星王牌（三張預設王牌；他丟的那張不出）
  function aceEncOf(o, opts) {
    if (CFG.apex || !o.ace || (opts && /^duel:(slot|last|recap)-e$/.test(String(opts.from || '')))) return '';
    var E = W.DipLabEngine, C = W.DipLabContent;
    if (!E || typeof E.aceEncoreOf !== 'function' || !C || !C.aces || C.aces[o.ace] !== o.id) return '';
    var run = null; try { run = CFG.run ? CFG.run() : null; } catch (_) {}
    try { return encHTML(E.aceEncoreOf(C, o.ace, !!(run && run.fac)), true); } catch (_) { return ''; }
  }
  // v6 第 3 段王牌養成：「王牌 Lv1　立功 3／10，下一級：學會翻面」＋小字「有發動、打贏一場＝立功一次。」（ui.js CFG.grow 給字；沒設＝不出）
  function growHTML(id) {
    var G = null; try { G = CFG.grow && id ? CFG.grow(id) : null; } catch (_) { G = null; }
    if (!G) return '';
    return '<div class="lv" data-tut="info-lv"><b>' + esc(G.label || '') + '</b>' + esc(G.line || '') + '</div>' + (G.how ? '<div class="how">' + esc(G.how) + '</div>' : '');
  }
  // v8 唱片籤（dev/v8/SPEC.md §6-1）：三軸下面多一行「首版：剋中多扣 2，被剋多扣 1。」（籤名用跟封面上一樣的白底小字；字色照籤）。沒設 v8tag、不是你帶籤的那張＝不出
  function v8HTML(o, opts) {
    var t = null; try { t = CFG.v8tag ? CFG.v8tag(o.id, opts || {}) : null; } catch (_) { t = null; }
    if (!t || !t.line || !/^[a-z0-9+]+$/.test(t.k)) return '';
    if (t.parts) return '<div class="v8line t3" data-tut="info-v8">' + t.parts.map(function (x) { return '<span class="' + x.k + '"><b>' + esc(x.name) + '</b>' + esc(x.line.slice(x.name.length)) + '</span>'; }).join('') + '</div>';   // v18 三個標籤：一行一個
    var L = String(t.line), nm = String(t.name || ''), h = nm && L.indexOf(nm) === 0 ? '<b>' + esc(nm) + '</b>' + esc(L.slice(nm.length)) : esc(L);
    return '<div class="v8line ' + t.k + '" data-tut="info-v8">' + h + '</div>';
  }
  function apexHTML(A, X10) {
    var U9 = (((W.DipLabContent.v9 || {}).ace || {}).ui) || {}, src9 = ((((W.DipLabContent.v9 || {}).ace || {}).abil || {})[A.card] || {}).src || '';
    if (U9.flip && W.DipLabEngine && typeof W.DipLabEngine.ace9 === 'function' && W.DipLabEngine.ace9(W.DipLabContent)) {          // v10 王牌：叫什麼、會做什麼、怎麼翻面（沒有時機小字、沒有等級）
      return '<div class="apx ten" data-ab="' + esc(A.id) + '"><div class="k">名盤' + (X10 && X10.flow ? '<span class="fl ' + esc(X10.a) + '">' + esc(X10.flow) + '</span>' : '') + '</div><div class="nm"><b>' + esc(A.name) + '</b>' + (src9 ? '<small class="or">' + esc('〈' + src9 + '〉') + '</small>' : '') + '</div><div class="tx">' + esc(A.text) + '</div><div class="enc" data-tut="info-enc">' + esc(U9.flip) + '</div>' +
        (X10 && X10.story ? '<div class="sy">' + esc(X10.story) + '</div>' : '') + '</div>';
    }
    var U = (W.DipLabContent.apexTrial || {}).ui || {}, tm = (U.timing || {})[A.timing] || '';
    var X = W.DipLabContent.assist;   // v6 第 3 段：封幾手的（seal params.n）寫「下一手」不寫「整場」
    if (A.op === 'seal' && A.params && A.params.n > 0 && X && X.on === true && X.ui && X.ui.tmNext) tm = X.ui.tmNext;
    return '<div class="apx" data-ab="' + esc(A.id) + '"><div class="k">' + esc(U.infoTitle || '') + '</div><div class="nm"><b>' + esc(A.name) + '</b>' + (tm ? '<span class="tm">' + esc(tm) + '</span>' : '') + '</div>' +
      '<div class="tx">' + esc(A.text) + '</div>' + encHTML(A.encore) + growHTML(A.card) +
      (A.swapped && W.DipLabContent.factions && W.DipLabContent.factions.ui ? '<div class="sw">' + esc(W.DipLabContent.factions.ui.swapped || '') + '</div>' : '') + '</div>';   // 第 D 波棒二：換過能力
  }
  // ---- 簡介（ui.js 舊 fetchDesc 搬過來；兩邊共用這一份）
  var descCache = {};
  function fetchDesc(c) {
    if (!c || !DESC_OK) return Promise.resolve('');
    if (descCache[c.id] != null) return Promise.resolve(descCache[c.id]);
    var ctl = W.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 2500);
    var url = WORKER + '/album-desc?artist=' + encodeURIComponent(c.artist) + '&album=' + encodeURIComponent(c.album);
    return Promise.race([
      fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { return (j && typeof j.desc === 'string') ? j.desc.trim() : ''; }),
      new Promise(function (r) { setTimeout(function () { r(''); }, 2600); })
    ]).catch(function () { return ''; }).then(function (d) { clearTimeout(to); if (d) descCache[c.id] = d; return d; });
  }

  // ---- 平台連結：打開時跟主站問同一個地方（/spotify-search、/bandcamp-search＋dip-bandcamp.js），主站補了連結這裡就有。
  //   店主 2027-01-01「杏里的coool有上Spotify啊」：精選新卡 4,677 張本來沒烘連結，Spotify 鈕全是灰的。問不到＝照 cards.js 烘的那一份
  var linkCache = {};
  function fetchLinks(c) {
    if (!c || !DESC_OK) return Promise.resolve({});
    if (linkCache[c.id]) return linkCache[c.id];
    var q = '?artist=' + encodeURIComponent(c.artist) + '&album=' + encodeURIComponent(c.album), miss = false;
    var get = function (path) {
      var ctl = W.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
      return fetch(WORKER + path + q, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { miss = true; return {}; }).then(function (j) { clearTimeout(to); return j || {}; });
    };
    var put = function (k, re) { return function (u) { if (re.test(u || '')) out[k] = u; }; }, out = {};
    var sp = get('/spotify-search').then(function (j) { put('spotify', /^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]{22}/)(j.spotifyUrl); showLinks(c, out); });
    var bc = W.DipBandcamp ? get('/bandcamp-search').then(function (j) { return W.DipBandcamp.check(c.artist, c.album, j); }).then(function (j) { put('bandcamp', /^https:\/\//)(j && j.bandcampUrl); showLinks(c, out); }, function () {}) : null;
    return linkCache[c.id] = Promise.all([sp, bc]).then(function () { if (miss) delete linkCache[c.id]; return out; });   // 有一邊沒問到：下次打開再問
  }
  function showLinks(c, L) {
    if (!S.mask || !S.card || S.card.id !== c.id) return;
    Object.keys(L).forEach(function (k) {
      var b = S.mask.querySelector('.streaming-btn[data-platform="' + k + '"]'); if (!b) return;
      b.href = L[k]; b.target = '_blank'; b.rel = 'noopener'; b.removeAttribute('aria-disabled'); b.removeAttribute('tabindex');
    });
  }

  // ---- 像素唱機（狀態永遠跟 FX().music 的真實狀態走：B05／B13）
  function syncPlayer() {
    var m = S.mask; if (!m) return;
    var b = m.querySelector('.lb-mini-player'); if (!b) return;
    var f = FX(), c = S.card;
    var cur = f && f.music && f.music.current ? f.music.current() : null;
    var mine = !!(c && cur && cur.id === c.id);
    var playing = !!(mine && f.music.playing());
    b.classList.toggle('playing', playing);
    b.classList.toggle('muted', !playing && !b.classList.contains('loading'));
    b.setAttribute('aria-pressed', String(playing));
    b.setAttribute('aria-label', playing ? '停止試聽' : '播放試聽');
  }
  function playCard(c, fromTap) {
    var f = FX(); if (!f || !f.music || !c || !(c.previewUrl || c.yt)) return;
    var b = S.mask && S.mask.querySelector('.lb-mini-player');
    if (fromTap && !f.soundOn()) {
      try { f.unlockFromGesture(true); } catch (_) {}
      if (CFG.onSoundUnlock) try { CFG.onSoundUnlock(); } catch (_) {}
    }
    if (!f.soundOn()) { syncPlayer(); return; }
    S.started = true;
    if (b) { b.classList.add('loading'); b.classList.remove('muted'); }
    f.music.play(c, { fadeMs: 1500 }).then(function () {
      if (b) b.classList.remove('loading');
      syncPlayer();
    });
  }
  function toggleMusic(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var f = FX(), c = S.card; if (!f || !c) return;
    var cur = f.music.current && f.music.current();
    if (cur && cur.id === c.id && f.music.playing()) { f.music.stop({ fadeMs: 600 }); S.started = false; syncPlayer(); return; }
    playCard(c, true);
  }

  // ---- 開／關
  function close() {
    var m = S.mask; if (!m) return;
    S.mask = null;
    var c = S.card; S.card = null;
    if (S.offMusic) { S.offMusic(); S.offMusic = null; }
    if (S.offSound) { S.offSound(); S.offSound = null; }
    if (S.keyH) { D.removeEventListener('keydown', S.keyH, true); S.keyH = null; }
    if (m.parentNode) m.remove();
    D.body.classList.remove('ci-open');
    // 試聽：資訊卡換了歌才收（淡出）；原本在放的那張（例：押盤翻開那張）接著放
    var f = FX();
    if (f && f.music && S.started && c) {
      try { var cur = f.music.current && f.music.current();
      if (cur && cur.id === c.id) {
        var prev = S.prev;
        if (prev && prev.id !== c.id && f.soundOn()) f.music.play(prev, { fadeMs: 1200, session: S.prevSess === 'ambient' ? 'ambient' : undefined });
        else if (!prev || prev.id !== c.id) f.music.stop({ fadeMs: 1500 });
      } } catch (e) { console.error(e); }   // 放歌出錯不能擋住下面的收尾（對決會一直停著等它關）
    }
    S.prev = null; S.prevSess = null; S.started = false;
    try { if (S.lastFocus && S.lastFocus.focus && S.lastFocus.isConnected) S.lastFocus.focus({ preventScroll: true }); } catch (_) {}
    S.lastFocus = null;
    var r = S.resolve; S.resolve = null;
    try { emit('close', c); } catch (e) { console.error(e); }
    if (r) r();
  }
  // 連點偵測：跟上一下按下隔不到 SERIES_MS 的算同一串，seriesAt＝這一串第一下的時間（document 捕獲階段先記，面板自己的監聽再看）
  var SERIES_MS = 350, lastDown = -1e9, seriesAt = -1e9;
  function tnow() { return (W.performance && performance.now) ? performance.now() : Date.now(); }
  D.addEventListener('pointerdown', function () { var t = tnow(); if (t - lastDown >= SERIES_MS) seriesAt = t; lastDown = t; }, true);
  function open(card, opts) {
    opts = opts || {};
    if (typeof card === 'string') card = lookup(card);
    if (!card) return Promise.resolve();
    if (S.mask) close();
    var cd = condOwn(card, opts);                        // 片況：星數下面多一行「片況 VG 有雜音，經典少 1 星」（cond.js line），排在籤那一行上面
    var o = toOrigCard(cd ? Object.assign({}, card, { c: cd.card.c, o: cd.card.o, h: cd.card.h }) : card);
    var act = opts.attr || o._attr || null;
    var his = /-e$/.test(String(opts.from || '')), X10 = null;
    if (o.ace && !opts.plain && !his && CFG.assist) try { X10 = CFG.assist(o.id) || null; } catch (_) { X10 = null; }
    var aceTag = opts.plain || X10 ? '' : o.ace ? (his && CFG.big && CFG.big() ? '<span class="acebadge k7">7 星</span>' : '<span class="acebadge ' + o.ace + '">' + ACE_ZH[o.ace] + '</span>') : (o.gold ? '<span class="acebadge gold">私藏</span>' : '');
    var mods = o.painted ? '<span class="mod">店裡的手繪封面</span>' : '';
    var apx = opts.plain ? null : apexOf(o, opts), apxU = apx ? ((W.DipLabContent.apexTrial || {}).ui || {}) : null;
    var cover = o.coverUrl
      ? '<img class="cov" src="' + esc(o.coverUrl) + '" alt="' + esc(o.artist + '《' + o.album + '》') + '" draggable="false">'
      : '<div class="cov noimg"><span>' + esc(o.album) + '</span></div>';
    var m = D.createElement('div');
    m.className = 'drawmask' + (CFG.big && CFG.big() ? ' p12' : ''); m.id = 'cardInfoMask';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', '唱片資訊');
    if (opts.from) m.setAttribute('data-from', String(opts.from));
    m.innerHTML = '<div class="drawcard" data-card="' + esc(o.id) + '">' +
      '<div class="lab">唱片資訊</div>' + cover +
      '<div class="ar">' + esc(o.artist) + '</div>' +
      '<div class="al">' + esc(o.album) + '</div>' +
      '<div class="yr">' + esc(o.year) + mods + '</div>' + tuneHTML(o) +
      (aceTag ? '<div class="acerow">' + aceTag + '</div>' : '') +
      (o.painted || opts.plain || X10 ? '' : '<div class="stats' + (apx ? ' apxdim' : '') + '">' + starsHTML(o, act, cd && cd.card.cnd) + '</div>') + (cd ? W.DipLabCond.line(o.id, cd.run, cd.fr) : '') + v8HTML(o, opts) +
      (apx ? (X10 ? '' : '<div class="apxns">' + esc(apxU.noStar || '') + '</div>') + apexHTML(apx, X10) : opts.plain ? '' : aceEncOf(o, opts)) +
      (o.previewUrl || o.yt ? '<button class="lb-mini-player muted" type="button" aria-pressed="false" aria-label="播放試聽"><span class="note n1">♪</span><span class="note n2">♫</span><span class="note n3">♪</span></button>' : '<div class="lb-mini-none">（這張沒有試聽）</div>') +
      (o.pitch && !(X10 && X10.story) ? '<div class="pitch">' + esc(o.pitch) + '</div>' : '') +
      '<div class="intro wait">介紹載入中…</div>' +
      streamingBtnsHtml(o) +
      '<div class="ci-foot"><button class="btn pri" type="button" id="ciClose" data-tut="info-close">關閉</button></div>' +
      '</div>';
    // 封面讀不到：有本機那張先換本機，再不行才換成斜紋底＋專輯名（原版 .cov.noimg）
    var img = m.querySelector('img.cov'), local = o.coverLocal;
    if (img) img.addEventListener('error', function () { if (local) { img.src = local; local = ''; return; } var d = D.createElement('div'); d.className = 'cov noimg'; d.innerHTML = '<span>' + esc(o.album) + '</span>'; if (img.parentNode) img.parentNode.replaceChild(d, img); });
    // 點遮罩（面板外）關掉：只認「在遮罩上按下」的那一下。長按封面開資訊時手指還按著，放開補送的 click 會落在遮罩上——那一下不算（notes-B2 請求）
    var downOnMask = false;
    // 整個面板也一樣（H3／RV11-1）：手牌攤開時那一排在畫面最底下，正好是「關閉」那條（sticky）；疊著時介紹文還沒到，手指底下是串流鈕。
    //   打開之後還沒在面板裡按下過（armed＝false）的 click 一律吞掉——放開長按補送的那一下不會關掉面板、不會開串流連結、不會按到唱機。
    //   鍵盤（Enter／空白鍵，detail＝0）與程式 el.click()（detail＝0）照常。
    //   連點（V5-play-1）：揭曉時連點盤面加速，點到牌桌那兩張就開了這個面板，下一下 150 ms 後正好落在串流鈕上。
    //   打開之前就在連點的那一串（每下隔不到 SERIES_MS）都不算按下過；停一下（≥ SERIES_MS）再點才 armed。
    var armed = false, openAt = tnow();
    m.addEventListener('pointerdown', function () { if (seriesAt >= openAt || tnow() - openAt > 1200) armed = true; }, true);   // v186：開了 1.2 秒以上，一直連點也算（以前一直快點「關閉」永遠關不掉）
    m.addEventListener('click', function (e) {
      if (armed || e.detail === 0) return;
      e.preventDefault(); e.stopPropagation();
    }, true);
    m.addEventListener('pointerdown', function (e) { downOnMask = e.target === m; });
    m.addEventListener('click', function (e) {
      if (e.target === m) { if (!downOnMask) return; downOnMask = false; close(); return; }
      var t = e.target.closest && e.target.closest('#ciClose');
      if (t) { e.preventDefault(); close(); return; }
      if (e.target.closest && e.target.closest('.streaming-btn[aria-disabled=true]')) { e.preventDefault(); }
    });
    m.addEventListener('contextmenu', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
    var pb = m.querySelector('.lb-mini-player');
    if (pb) pb.addEventListener('click', toggleMusic);
    S.lastFocus = D.activeElement;
    S.mask = m; S.card = card; S.started = false;
    var f = FX();
    S.prev = (f && f.music && f.music.current && f.music.playing && f.music.playing()) ? f.music.current() : null;
    S.prevSess = S.prev && f.music.session ? f.music.session() : null;   // 第 I 波：原本那首是背景音樂（'ambient'）＝關掉時照 'ambient' 接回（跟著 iPhone 靜音鍵）
    D.body.appendChild(m);
    D.body.classList.add('ci-open');
    S.keyH = function (e) { if (e.key === 'Escape' && S.mask) { e.preventDefault(); e.stopPropagation(); close(); } };
    D.addEventListener('keydown', S.keyH, true);
    if (f && f.music && f.music.onChange) S.offMusic = f.music.onChange(function () { syncPlayer(); });
    if (f && f.onSound) S.offSound = f.onSound(function () { syncPlayer(); });
    syncPlayer();
    // 原版：開了就放這張（只有已經開聲音的人才會出聲）
    if ((o.previewUrl || o.yt) && f && f.soundOn && f.soundOn()) playCard(card, false);
    fetchLinks(card).then(function (L) { showLinks(card, L); }).catch(function () {});
    // 簡介：載不到就寫灰字，框留著（B07）
    var intro = m.querySelector('.intro');
    fetchDesc(card).then(function (d) {
      if (!intro.isConnected) return;
      intro.classList.remove('wait');
      if (d) intro.textContent = d;
      else { intro.textContent = '（介紹文載不到）'; intro.classList.add('none'); }
    });
    try { var cb = m.querySelector('#ciClose'); if (cb) cb.focus({ preventScroll: true }); } catch (_) {}
    emit('open', card);
    return new Promise(function (res) { S.resolve = res; });
  }

  W.DipLabCardInfo = {
    open: open,
    close: close,
    isOpen: function () { return !!S.mask; },
    current: function () { return S.card; },
    on: function (n, cb) { if (!S.cbs[n]) return function () {}; S.cbs[n].push(cb); return function () { var i = S.cbs[n].indexOf(cb); if (i >= 0) S.cbs[n].splice(i, 1); }; },
    fetchDesc: fetchDesc,
    config: function (o) { if (o) for (var k in o) CFG[k] = o[k]; },
    _toOrigCard: toOrigCard,
    DESC_OK: DESC_OK
  };
})();

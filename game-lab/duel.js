// game-lab/duel.js — 品味對決 v4：店內舞台下方的對決盤面（Agent B1；SPEC-v4 §2.5.1、§2.2.7、§2.3.3；手牌 FIXLIST 11：H2）
//
// ── v4 contract（tutorial.js／ui.js／e2e 照這些名字找）────────────────────────────────────────────────────
// data-tut  他的一塊：e-hud e-name e-hp e-stats e-hint e-rec e-sleeve e-pile（名牌只有名字：副標與誠實度都拿掉，FIXLIST 6）
//           牌桌    ：table slot-e slot-p tri tri-oc tri-ch tri-ho rounds result（浮框 .l1 .l2 .l3） lastline
//                     lastplay lp-e lp-p（上一手小列：牌桌最上面一列，第 2 手起才有；店主 11-16「打完要把上一手的專輯留在檯面上」）
//           你的一塊：p-hud p-hp p-stats relics relic-<id> hand hand-<i> hand-ace card-<i> card-ace pop chip-<i>-<attr> chip-ace
//             （e-stats／p-stats：無限試煉的品味／底氣小籤「品 n」「底 n」（content.trial.ui.atkShort／defShort；view 的 eAtk eDef／pAtk pDef，大於 0 才有）。
//              你那一列的在發燒配件右邊，算進屬性鈕的讓位清單（nameRowItems）；結果句的品味／底氣那句（clash.notes 的 stat）出現時那顆閃一下）
//             （v5 手風琴（店主 11-09「專輯尺寸相同、往旁邊攤開、只有點擊的專輯秀出來、其他維持疊著」）：手牌疊成水平一排（每張往右錯開、露出左邊一條，像新接龍；不轉角），
//              每張封面一樣大、不管疊著還是打開；點一張（露出來那一條）＝在那張打開：它右邊的牌往右滑開、那張整張露出來並浮起，其他照樣疊著；
//              正上方跳屬性鈕（pop；chip-<i>-<attr>／王牌 chip-ace 只有打開的那張有）；點屬性鈕＝照那個屬性丟出。沒有星鈕列、沒有「丟！」、沒有整排攤開）
// el(name)：上面的名字；
//           'card:best:<attr>'／'chip:best:<attr>'（＋':ace'＝王牌也算）＝那一色星最多的那張封面／屬性鈕（engine.bestChip）；
//           'card:id:<cardId>'＝那張的封面；'chip:id:<cardId>:<attr>'＝那張那色的屬性鈕（打開時才有）；
//           'card:blocked:<attr>'／'chip:blocked:<attr>'＝engine.blockedChoice 那張的封面／屬性鈕；
//           'card:<cardId>'＝那張的整格（v3）；'@f'|'@p'|'@o'＝舞台錨點。
//
// DipLabDuel.mount(panelEl, { duel, events, run, content, enter, onEnd(result), onSave(duel),
//   hooks: { stage, cardInfo(card,{attr,from}), hint(id,targets), settings()->{fastAnim, autoNext}, onEvent(ev,duel), tut, resolveOpts(act),
//            beforeEnd(result)->Promise, endText(result, 預設 {title,sub,cls})->{title,sub,cls,chip,holdMs}|null（第 A 波：險勝章、連勝小章；holdMs＝大章至少停多久）, relicIcon(id,size)->html } })
//   result（onEnd／'over'）＝{ over:'win'|'lose', win, by:'hp'|'rounds'|'pile', pHp, eHp, duel }
// DipLabDuel.unmount() rerender() el(name) on(evt,cb)->off hold(bool)->count select(i|'ace'|null, attr?) preview(attr) play(act)->Promise recap('hand',n|'list'|false)
//           tri(lit|null, peek)（教學：強制亮哪幾條箭頭，'oc'|'ch'|'ho' 或陣列；peek＝新牌桌揭曉時相剋圖擺回結果框左邊） autoplay(policy) stopAuto() debug()
//           _fmt.clashText(clashEvent, T, hints) → { l1, l2, l3, cls, rule, notes, bluff, read, saw, gotRead }（e2e 比對浮框）
//             11-17 讀牌加難：正式對局結果句不念關鍵字（honestPlain／bluffPlain／seeThroughPlain、他讀到你 readHit＋readCounter|Mirror|Third）；
//             事件有 script（教學那場）才照舊「『key』是 X」。提示分級：hint.kind 'one'|'half'|'none'（半指的 not＝他說不出的那色）
//           _fmt.hintOf(hints, hint, hintLines?)：id → 句子（先 C.hints，再 C.hintLines）
// gate（hooks.tut.gate(action) 回 false 就擋）：{kind:'card',i,attr,id}（點一張封面＝在那張打開、浮起，attr＝topAttr）
//   {kind:'throw',i,attr,id}（點屬性鈕＝出手，唯一的出手方式） {kind:'collapse'}（再點打開的那張、或點手牌外面＝收回疊好）
//   {kind:'chip',i,attr,id}（只有 API select(i, attr) 送：換預覽的屬性，不出手） {kind:'info',where} {kind:'close'}；i＝0..handSize−1 或 'ace'
// 11-17 上一手細節（scratchpad v5/recap）：hooks.settings().autoNext === false＝揭曉後停住等點（'waitTap' true／false）；上一手詳情＝recap.js 面板 .dl-rc
//   （蓋住整個盤面；'recap'({open,view,k})／'recapClosed'）；api.recap／recapRows／recapReady／recapOpen／waiting；info 的 where 多 recap-e／recap-p（面板裡點封面）
//   12-10 店主試玩回饋三：點上一手小列＝那一邊那張的唱片資訊（last-e／last-p；任何時候，停住等點時也不算「繼續」）；上一手詳情只從頂欄「紀錄」的列表進（教學那一場照舊）
// 事件：'phase'(choose|resolve|over) 'selected'({i,attr}|null：打開哪張／收回) 'resolved'(evs：560 ms 浮框剛出現時，同步) 'settled'(evs：1460 浮框收成一行)
//       'handStart'(view) 'over'(result) 'info'(where) 'infoClosed'(where) 'relic'(id) 'apex'({open}|{t:'apex',…}：頂點卡試做的能力框開關／發動)
//       info 的 where：hand｜hand-ace｜slot-e｜slot-p｜last-e｜last-p（上一手小列；cardinfo 收到的 from＝'duel:' + where）
//
// 頂點卡純輔助卡試做（?apex=1；view().apex 有才走，旗標關時下面這些一個元素都不建）：王牌格＝輔助卡格，不能拿來比星（不跳屬性鈕）。
//   點它＝正上方跳能力框（能力名・時機、說明、「王牌不比星。」＋「發動」；用過了只寫「這場用過了」）；點框外／點別張＝收起（不發動）。
//   「發動」＝engine.activateApex（不佔這一手，照樣出一張唱片）：王牌那格彈一下＋金光、提示框下面跳一行「王牌《專輯》：能力名」1.2 秒；
//   看穿＝提示框蓋章「真話／唬人！」到這手揭曉；回聲望＝你的聲望條往上長＋「聲望 +2」。結果句那一行（王牌：…）是引擎的 notes。
//   王牌格狀態：可發動＝金框；發動中＝發亮＋「這手／整場」；用過＝變淡＋「用過」；留著型還沒發動＝封面角小金點。
//   API：apex(open?)＝開／收能力框；fireApex()＝發動（同按鈕）。data-tut：apex-box、apex-go。
//   v6 第 3 段（content.assist.on：出貨＝不加網址就是輔助牌；字在 content.assist.ui）：王牌格在最右獨立一格（slotGeom）、用過＝變淡＋外圍虛線框；
//     養成 Lv2 起右上角標「Lv2」（view.apex.lv）；封幾手的能力（seal params.n）時機小字寫「下一手」（生效那手「這手」、過了＝用過）；
//     debuff：拿牌（ev.cut）＝「他還有 N 張」那條剛拿掉的幾格閃紅、條上飄「他的牌組 −n」、被拿掉的封面蓋「被拿掉」章往上飄走（.cutfx，≈1.5 秒）；
//     封色＝提示框角上的章 .sealst（view.eSealNext 有、eSeal 還沒＝灰「下一手封：冷門」；生效那手「封：冷門」那色；到期收起）；
//     第一次帶拿牌型／封色型王牌開打＝老闆小提示 tip_assistCut／tip_assistSeal
//
// 第 I 波 I-1「翻面」（王牌條件加成；view().enc 有才走，content.encore 關／序章／直接開打沒有＝一個元素都不建；scratchpad v5/wave-i SPEC-I §1.6、build1/CONTRACT §3、§7）：
//   王牌格封面下緣一條籤 .enctag（data-tut enc-tag）：「看穿→再丟」「連剋→再一次」灰＝還在等、金＝翻面了／這手吃加成（字換成「下一手 +1 星」）／上一場留下來的「翻面×1」；用掉就收起。
//   預設 7 星王牌：丟出去之後在等條件＝王牌格留著（.ghost 變淡、不能丟；點一下＝上面一行說明「翻面：丟出之後看穿他一次…」）；
//     成立＝王牌回到手上，星數照 view.aceStar（6），金框脈動到再丟出去；再丟完就不在手牌裡（跟以前用過的王牌一樣）。
//   頂點卡（?apex=1）：成立＝能力格回到可以發動（金框），能力框多一行說明；整場型吃「下一手」加成時籤寫「下一手 +1 星」。
//   成立那手：結果句小字多一行「翻面！{加成句}」（clashText 吃 clash 形狀的 enc；recap.js 同一套）、你頭上飄「翻面！」、回聲望型的聲望條長回來＋飄字；
//     換手（揭曉收起）之後 hooks.encore(ev, {album, verb}) → ui.js 吐司「翻面！《專輯》可以再丟一次」（停 3 秒、點了收）、第一次老闆那句。事件 'encore'(ev)。
//
// 規則：畫面上每個數字都來自引擎的 view()／resolveTurn() 事件；UI 不算傷害、不讀 duel.plan。提示只寫句子，不寫屬性名（D §5）。
// 一手（T_FLIP 280／T_HIT 560／T_LINE 1460／T_NEXT 2060）：0 你的牌飛上牌桌、手牌收回疊好、他那格「蓋著」、舞台一台唱盤開演 → 280 他那格翻面
//   → 560 浮框三行、聲望 → 1460 收成「上一手」→ 2060 下一手（牌桌兩張縮小、搬進最上面的上一手小列）。結算中點畫面任一處（牌桌兩張除外：那是唱片資訊；淡掉的上一手小列算牌桌）＝這手 4 倍速；停住等點時點任一處（牌桌兩張也算）＝繼續；?fast=1 全程 4 倍速；?debug=1 → window.__dl。
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  const BASE = (function () {
    try { const s = document.currentScript && document.currentScript.src; if (s) return new URL('.', s).href; } catch (_) {}
    try { return new URL('.', location.href).href; } catch (_) { return ''; }
  })();
  const ZH = { c: '經典', o: '冷門', h: '硬蕊' }, ZH1 = { c: '經', o: '冷', h: '硬' }, ATTRS = ['c', 'o', 'h'];
  const EDGES = [['o', 'c'], ['c', 'h'], ['h', 'o']];   // 三角的箭頭（畫圖用；輸贏一律看引擎事件）：冷→經、經→硬、硬→冷
  // 相剋圖例的 SVG（純函式；盤面與序章「唱盤前」那個面板共用）。tone：{oc|ch|ho: 'k' 黑｜'g' 亮綠｜'r' 亮紅｜'f' 淡}；ring：哪一圈加黑框；idp：marker id 前綴（同頁兩張圖不撞）
  //   rev（名盤「磁極對調」正在播）：三條箭頭都反過來指；tone 的鍵不變（ab＝a、b 之間那一條）
  function triMarkup(tone, ring, idp, rev) {
    const P = { c: [66, 23], h: [107, 94], o: [25, 94] }, R = 21;
    const col = { c: 'var(--c,#1f5fae)', o: 'var(--o,#6a3fa0)', h: 'var(--h,#c11628)' };
    const STROKE = { k: '#111', g: '#2e7d52', r: 'var(--red,#c11628)', f: '#d6d6d6' };   // r＝--red：新牌桌那一趟是橘（紅色只給硬蕊；style.css html.v9c），?v9=0 照舊
    tone = tone || {};
    let s = `<svg viewBox="0 0 132 118" aria-label="${rev ? '經剋冷、硬剋經、冷剋硬' : '冷剋經、經剋硬、硬剋冷'}" role="img"><defs>`;
    Object.keys(STROKE).forEach(k => { s += `<marker id="${idp}${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${STROKE[k]}"/></marker>`; });
    s += '</defs>';
    EDGES.forEach(([a, b]) => {
      const p0 = P[rev ? b : a], p1 = P[rev ? a : b], dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const x1 = p0[0] + ux * (R + 3), y1 = p0[1] + uy * (R + 3), x2 = p1[0] - ux * (R + 7), y2 = p1[1] - uy * (R + 7);
      const k = tone[a + b] || 'k', w = k === 'f' ? 3 : (k === 'k' ? 4 : 6);
      s += `<g data-tut="tri-${a}${b}" class="eg ${k}"><line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${STROKE[k]}" stroke-width="${w}" marker-end="url(#${idp}${k})"/></g>`;
    });
    ATTRS.forEach(a => {
      const p = P[a];
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="${R}" fill="${col[a]}"${ring === a ? ' stroke="#111" stroke-width="5"' : ''}/>`;
      s += `<text x="${p[0]}" y="${p[1] + 8.5}" text-anchor="middle" font-size="24" font-weight="900" fill="#fff">${ZH1[a]}</text>`;
    });
    return s + '</svg>';
  }
  // 只亮 lit 那幾條（綠）、其他淡；lit 空＝三條照常黑（序章「唱盤前」面板用）
  function triLit(lit, idp) {
    const on = [].concat(lit || []), tone = {};
    EDGES.forEach(([a, b]) => { tone[a + b] = on.length ? (on.includes(a + b) ? 'g' : 'f') : 'k'; });
    return triMarkup(tone, null, idp || 'dlx');
  }
  const TIER_AXIS = { hall: 'c', pearl: 'o', heresy: 'h' };
  const LONG_MS = 450;     // 長按手牌封面＝唱片資訊
  const STACK_DX = 0.3;   // 疊著（店主 17:1x：不要扇形，水平直線像舊版新接龍）：同一條線上每張往右錯開 3 成寬，不轉角、不成弧形
  const OPEN_MIN = 0.22;   // 打開一張時寬度不夠：其他疊著的牌露出來的那一條先收窄（3 成 → 最窄 22%），還不夠才把所有封面一起縮小（sizeBoard）
  const OPEN_GAP = 4;      // 打開那張跟右邊那疊之間留的縫
  const REST_WIDE = 36;    // v7 休息籤：每張露出的寬 ≥36 px＝橫籤「休息 n」，不到＝兩行小籤（dev/v7/ui/PLAN.md 裁定 11）
  const ACE_GAP = 12;      // v6（店主 11-30「王牌移到右側獨立位子，其他牌平均放在剩下的空位」）：王牌一格固定在手牌區最右、跟左邊那組隔開這麼寬
  const MIN_STRIP = 24;     // v6 多拿牌：疊著每張至少露出這麼寬（點得到）；放不下才縮封面
  const LIFT = 6, POP_GAP = 4;   // 打開那張浮起 6 px；屬性鈕在它上面 4 px（屬性鈕往上蓋「你」那一列，不能再高：390／375 會蓋到相剋圖例的「硬」）
  const RUSH_MS = 350;     // 丟出後 350 ms 內的點擊不算「加速這一手」
  const DBL_MS = 320, DBL_PX = 24;   // 點一張打開後，同一個位置 320 ms 內的第二下＝雙擊的第二下：不算「再點打開那張＝收回」（不會一開就關）
  const T_FLIP = 280, T_HIT = 560, T_LINE = 1460, T_NEXT = 2060;
  // 看字的時間（跟對白同一條：約每秒 6–7 字，最多 6.5 秒；店主 11-12「他唬我 我還沒看清楚被唬了什麼就過去了」）
  const readMs = t => Math.min(6500, 1400 + 140 * String(t || '').length);
  const HOLD_GUARD = 500;  // 唬你／剋不動的結果框停住後 500 ms 內的點擊不算（連點不會一閃就過）
  const HOLD9 = 250, STAMP9 = 460;   // 新牌桌（v12 D-9）：停住後 250 ms「點一下繼續 ▼」才亮，亮之前點不算、亮了一定算（h.ok，不看時間）；打完的大章要先蓋下來（約 210 ms），所以是 460
  // 11-17 揭曉後停住等點（店主「上一場發生了什麼事的細節還是來不及看清楚，一閃就沒了」；scratchpad v5/recap DESIGN §A）：
  //   hooks.settings().autoNext === false（ui.js 給真玩家；⏸「揭曉後自動換手」預設關）而且不在教學、不是 autoplay、沒有 ?fast=1 → 結果框出現後停住、不倒數，
  //   點盤面任何地方（含牌桌兩張大封面；按住封面＝唱片資訊、發燒配件＝說明，不放行）、盤面外的舞台、Enter／空白鍵＝放行；放行後不再停「上一手」那一行，T_GO 後直接換手。
  //   harness／duelLab 沒給 autoNext（或給 true）＝照現行時序（含唬你／剋不動的 readHold）
  const T_GO = 220;        // 放行後：結果框淡掉（200 ms）就換手
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const Eng = () => window.DipLabEngine;
  const Fx = () => window.DipLabFx || null;
  const sfx = (n, o) => { const f = Fx(); if (f && f.sfx) try { f.sfx(n, o); } catch (_) {} };
  const qs = new URLSearchParams(location.search || '');
  const FAST = qs.get('fast') === '1';
  const rmq = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
  const cssEsc = s => (window.CSS && CSS.escape ? CSS.escape(String(s)) : String(s).replace(/["\\]/g, '\\$&'));

  // ------------------------------------------------------------------ covers
  // 對決裡的卡是開打當下的複本（存檔也存複本）：精選新卡的封面要等 cards-media.json，開打時還沒到／404＝複本沒有封面 → 查活的那張（驗收 F3）
  function coverOf(card) {
    if (!card || card.localCover || card.coverUrl || !card.id) return card;
    const live = (typeof window !== 'undefined' && window.DipLabCards) ? window.DipLabCards[card.id] : null;
    return live && (live.localCover || live.coverUrl) ? live : card;
  }
  // 本機封面（art/covers，卡池裡 9 張有）只有 168 見方，手牌 150、打開 276 都會糊（店主 12-22 截圖的《Low》）：有遠端的先用遠端，載不到才退回本機那張
  function localSrc(card) { try { return card && card.localCover ? new URL(card.localCover, BASE).href : ''; } catch (_) { return ''; } }
  function coverSrc(card) {
    card = coverOf(card);
    return card ? card.coverUrl || localSrc(card) : '';
  }
  const coverFb = card => { const c = coverOf(card); return c && c.coverUrl ? localSrc(c) : ''; };   // 遠端載不到時退回的那張（沒有本機的＝沒有，直接變成名稱卡）
  function img(card) {
    if (!card) return '<span class="cv noimg"></span>';
    const src = coverSrc(card), f = coverFb(card);
    if (!src) return `<span class="cv noimg"><span>${esc(card.album)}</span></span>`;
    const fb = f ? ` data-fb="${esc(f)}"` : '';
    return `<img class="cv" src="${esc(src)}"${fb} alt="${esc((card.artist || '') + '《' + (card.album || '') + '》')}" draggable="false" decoding="async">`;
  }
  // v9 新牌桌 D19（SPEC 1-1；D1 3-6）：打開的封面抓大張。網址照 content.js coverOf 的那幾種換：Apple 300x300bb → 600x600bb、Spotify 300（ab67616d00001e02）→ 640（ab67616d0000b273）、
  //   Cover Art Archive 250 → 500（D19 只寫了前兩家；CAA 佔卡池一半，一起換，NOTES-UI B6）；本機、Discogs、Bandcamp 照原圖。
  //   每一手開始時預抓手上那幾張（prefetchBig；BIG＝網址 → { st: 'load'｜'ok'｜'bad', im }），沒到之前畫面用小圖撐著（bigSrc 回小圖）。Open 那一段打開一張牌時用 bigSrc
  //   D-6（打開封面有時整塊空白）：抓好的那張 Image 一定要留著（im）。以前只記「抓好了」，圖被瀏覽器收走之後打開時同一個網址要再抓一次，Cover Art Archive 的轉址不能快取，
  //     那 0.6–0.9 秒（有時一直掛著）大封面是一整塊灰。'ok'＝載好而且解碼好了才算；回 404、一直不回、斷線、解不開＝停在小圖。超過 BIG_MAX 張從最舊的丟（丟了就當沒抓過）
  const BIG = new Map(), BIG_MAX = 14;   // v185：40 → 14（600 見方一張解開約 1.4 MB；台上五張＋背包輪上來的夠用）
  const bigSt = u => { const b = BIG.get(u); return b ? b.st : ''; };
  function bigUrl(card) {
    const s = coverSrc(card); if (!s || !/^https:\/\//.test(s)) return '';
    const b = s.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/, '/600x600bb.jpg').replace('/image/ab67616d00001e02', '/image/ab67616d0000b273')
      .replace(/^(https:\/\/coverartarchive\.org\/.*\/front)-250$/, '$1-500').replace(/^(https:\/\/coverartarchive\.org\/.*)-250\.jpg$/, '$1-500.jpg');
    return b !== s ? b : '';
  }
  function prefetchBig(cards) {
    (cards || []).forEach(c => {
      const u = bigUrl(c), had = u && BIG.get(u); if (!u) return;
      if (had) { BIG.delete(u); BIG.set(u, had); return; }   // 還在手上的排到最後面，先丟的是很久沒看到的
      const rec = { st: 'load', im: null };
      BIG.set(u, rec);
      const fire = st => { if (rec.st !== 'load') return; rec.st = st; const cb = BIG_CB.get(u); BIG_CB.delete(u); if (st !== 'ok') rec.im = null; else if (cb) cb.forEach(f => { try { f(); } catch (e) { console.error(e); } }); };
      try {
        const im = rec.im = new Image(); im.decoding = 'async';
        im.onload = () => { const ok = () => fire(im.naturalWidth > 0 ? 'ok' : 'bad'); if (im.decode) im.decode().then(ok, () => fire('bad')); else ok(); };
        im.onerror = () => fire('bad'); im.src = u;
      } catch (_) { fire('bad'); }
    });
    for (const [u, b] of BIG) { if (BIG.size <= BIG_MAX) break; if (b.st !== 'load') BIG.delete(u); }
  }
  // 他公開牌單（view().eDeck；整副牌單本來就公開）還沒出過的那幾張的封面（小圖）：每一手開始先抓，揭曉翻面時他那張已經有圖（修正・不擋路 2、3）。
  //   整副一起抓、不挑舉的與也可能那兩張：不碰他手上是哪幾張（view 不給），也就不洩漏
  const EIMG = new Map(), EIMG_MAX = 40;
  function keepSmall(c) {
    const u = c ? coverSrc(c) : ''; if (!u || EIMG.has(u)) return;
    try { const im = new Image(); im.decoding = 'async'; im.src = u; EIMG.set(u, im); } catch (_) {}
  }
  function prefetchE(v, cardsOf) {
    if (!v || !Array.isArray(v.eDeck)) return;
    const out = new Set(v.eThrownIds || []), want = new Set();
    v.eDeck.forEach(x => { if (x && !out.has(x.id)) { const c = cardsOf(x.id); keepSmall(c); if (c) want.add(coverSrc(c)); } });
    for (const u of EIMG.keys()) { if (EIMG.size <= EIMG_MAX) break; if (!want.has(u)) EIMG.delete(u); }   // v185b：從最舊的丟，這一副還會用到的留著（整包清掉會讓下一次翻牌來不及有圖）
  }
  // 打開的那張大圖還在抓：到了再換上（Open；duel.js renderV9Open → v9BigLater）。同一個網址只記一次（重畫不會越掛越多）
  const BIG_CB = new Map();
  function bigWait(u, fn) { if (!BIG_CB.has(u)) BIG_CB.set(u, new Set()); const set = BIG_CB.get(u); set.clear(); set.add(fn); }
  function bigSrc(card) { const u = bigUrl(card); return u && bigSt(u) === 'ok' ? u : coverSrc(card); }
  // 封套背面（他蓋著的那張；跟舞台 holdDraw 的背面同一個樣子：深色紙＋白色內圈標）
  const sleeveHTML = cls => `<span class="sleeve-bk${cls ? ' ' + cls : ''}" aria-hidden="true"><i></i></span>`;
  const title = c => c ? `${c.artist || ''}《${c.album || ''}》` : '';
  const starOf = (c, a) => (c && c[a] | 0) || 0;
  // 峰值那軸，並列 c→o→h（＝engine.topAttr；引擎沒載入時的退路）
  function topAttrOf(c) {
    const E = Eng(); if (E && typeof E.topAttr === 'function') try { return E.topAttr(c); } catch (_) {}
    let b = 'c'; for (const a of ['o', 'h']) if (starOf(c, a) > starOf(c, b)) b = a; return b;
  }
  const aceAxisOf = c => c ? (TIER_AXIS[c.tier] || topAttrOf(c)) : 'c';

  // ------------------------------------------------------------------ 字
  // 盤面上的字：content.duelText 有就用（lint 掃 content.js），沒有就用這份（同一套字，SPEC-v4 §2.2.7）
  const DT0 = {
    hintLabel: '提示', sleeve: '蓋著', rounds: '第 {n}／{max} 手', hp: '聲望', aceSlot: '名盤', aceWord: '名盤',
    he: '他・', you: '你・', slotE: '他丟的', slotP: '你丟的', lastPrefix: '上一手', pileLeft: '他還有 {n} 張',
    counter: '{a}剋{b}，剋中！', countered: '{b}剋{a}，被剋了。',
    blockedYou: '{a}剋{b}，但他高你 2 星以上，剋不動。比星數，', blockedHim: '{b}剋{a}，但你高他 2 星以上，他剋不動。比星數，',
    mirror: '同樣是{a}，比星數，', tie: '一樣大，不扣。',
    hitE: '他 −{n}', hitP: '你 −{n}',
    bluff: '他唬你！『{key}』是{hint}，他出的是{e}。', honest: '『{key}』是{hint}，他照實出。',
    bluffNoKey: '他唬你！提示是{hint}，他出的是{e}。', honestNoKey: '提示是{hint}，他照實出。',
    koWin: '品味勝出', koWinSub: '你贏了【{name}】。', koLose: '聲望歸零',
    roundsOut: '六手打完，比聲望條', roundsScore: '你剩 {p}%，他剩 {e}%：{who}贏', roundsEven: '你剩 {p}%，他剩 {e}%：一樣，算你贏',
    tapOn: '點一下繼續',
    readRight: '讀對了。', seeThrough: '你看穿了！『{key}』是{hint}，他出的是{e}。', seeThroughNoKey: '你看穿了！提示是{hint}，他出的是{e}。',   // 第 A 波 4
    lpAria: '上一手{who}丟的：{t}，點一下看這手細節，按住看唱片資訊', lpAriaInfo: '上一手{who}丟的：{t}，點一下看唱片資訊',
    // 11-17 讀牌加難：結果句不念關鍵字（教學那場照舊用上面幾句）
    honestPlain: '他照實出。', bluffPlain: '他唬你！他出的是{e}。', seeThroughPlain: '你看穿了！他出的是{e}。',
    bluffSwitch: '他唬你！他換成{e}了。', bluffAgain: '他唬你！他還是出{e}。', sawSwitch: '你看穿了！他換成{e}了。', sawAgain: '你看穿了！他還是出{e}。',   // v9 換花樣
    rcHand: '第 {n} 手', readHit: '他讀到你了！他出的是{e}。',
    readCounter: '你上一手照提示剋，他就在等這招。', readMirror: '你上一手跟提示同色，他換了一招。', readThird: '你防他唬人，他偏偏照實來。',
  };
  function dtOf(content) {
    const src = (content && content.duelText) || {};
    return (k, vars) => {
      let s = src[k] != null ? String(src[k]) : (DT0[k] != null ? DT0[k] : k);
      if (vars) s = s.replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? vars[n] : ''));
      return s;
    };
  }
  const T0 = dtOf(null);
  // 提示句：view().hint.line（id）→ C.hints 那句 { id, text, key }（A1 notes 請求：字串＝C.hints[attr] 裡 id === line 那句）
  //   11-17 句庫：C.hints 找不到再查 C.hintLines（明指 one、半指 half、不露 none；{ id, text, voice?, form }，沒有 key）
  const LINE_MAP = typeof WeakMap === 'function' ? new WeakMap() : null;
  function linesById(L) {
    if (!L || typeof L !== 'object') return null;
    if (LINE_MAP && LINE_MAP.has(L)) return LINE_MAP.get(L);
    const m = {}, put = arr => (Array.isArray(arr) ? arr : []).forEach(x => { if (x && x.id) m[x.id] = x; });
    for (const k of ['one', 'half', 'more']) for (const a of ATTRS) put((L[k] || {})[a]);
    put(L.none);
    if (LINE_MAP) LINE_MAP.set(L, m);
    return m;
  }
  function hintOf(hints, h, lines) {
    if (!h || !h.line) return null;
    const H = hints || (window.DipLabContent && window.DipLabContent.hints) || null;
    const find = arr => Array.isArray(arr) ? arr.find(x => x && (x.id === h.line)) : null;
    let x = H ? find(H[h.attr]) : null;
    if (!x && H) for (const a of ATTRS) { x = find(H[a]); if (x) break; }
    if (!x) { const m = linesById(lines || (typeof window !== 'undefined' && window.DipLabContent && window.DipLabContent.hintLines) || null); x = m ? m[h.line] || null : null; }
    return x || null;
  }
  // 一手的結果字（SPEC-v4 §2.5.1）。c＝clash 事件（或 view().last）；hints＝C.hints。
  //   l1＝唬人時 bluff；否則規則句（counter｜countered｜blockedYou｜blockedHim｜mirror）；王牌沒有「不會被剋」（FIXLIST 2）：被 ≤5 星剋＝剋不動（gap）
  //   l2＝hitE｜hitP｜tie；l3＝照實時 honest（關鍵字那句）；唬人且剋不動時放規則句（句尾「，」改「。」）；其他空
  //   D 的三個例句：l1＋l2 逐字＝「冷門剋經典，命中！他 −4」「冷門剋經典，但他高你 2 星以上，剋不動。比星數，你 −3」「他唬你！『紀念版』是經典，他出的是硬蕊。你 −4」
  function ruleText(c, T) {
    const ace = c.ace ? T('aceWord') : '';
    const a = ace + ZH[c.pAttr], a0 = ZH[c.pAttr], b = ZH[c.eAttr];
    if (c.rest) return Cn10().restRule || '';                                                          // 名盤「沒有拍子」：他停一手，沒有唱片可以比
    if (c.blocked === 'gap') return T(c.by === 'e' ? 'blockedHim' : 'blockedYou', { a, b });
    if (c.tr && c.tr.flip && Tr9().hit) return fillU(Tr9().hit.flipRule, { a, b });                    // 天賦樹「唱反調」：被剋，反過來算
    if (c.tieHit && Cn10().tieRule) return fillU(Cn10().tieRule, { a, b });                            // v188 口是心非：平手也算你剋中
    if (c.kind === 'counter') return T('counter', { a, b });
    if (c.kind === 'countered') return T('countered', { a, b });
    return T('mirror', { a: a0, b });                                                                  // 「同樣是經典」：同色不加「王牌」
  }
  // 頂點卡試做（?apex=1）的畫面字：content.apexTrial.ui（e2e 直接呼叫 _fmt.clashText 時沒給 U → 讀頁面上的 DipLabContent）
  const BEATS_OF = { o: 'c', c: 'h', h: 'o' };          // x 剋 BEATS_OF[x]（＝engine BEATS）
  const apexUIOf = () => { const Cn = (typeof window !== 'undefined' && window.DipLabContent) || null; return (Cn && Cn.apexTrial && Cn.apexTrial.ui) || {}; };
  // 第 I 波翻面：content.encore（e2e 直接呼叫 _fmt.clashText 時讀頁面上的 DipLabContent）。成立那手的小字「翻面！{加成句}」：
  //   enc＝{give, mode, src, heal?}（clash 事件本身沒有：play() 從同一手的 {t:'encore'} 事件補上；recap.js 從 duel.log 那手的 enc 補上）。
  //   enc.carry＝成立在這場最後一手（engine finish 標的）：寫「翻面！留到下一位」。7 星王牌的「再發動」寫「王牌回到手上（{aceStar} 星）」；回聲望寫真的回了幾（回 0＝滿聲望，不寫這句：跟頂點卡「不寫回 0 聲望」同一個規矩）
  const Tr9 = () => { const Cn = (typeof window !== 'undefined' && window.DipLabContent) || null; return (Cn && Cn.v9 && Cn.v9.tal && Cn.v9.tal.ui && Cn.v9.tal.ui.fac) || {}; };   // 天賦樹的字（C.v9.tal.ui.fac）
  const TR9_X = ['ramp', 'pent', 'mix', 'owe', 'bass', 'keep', 'dig', 'full', 'long', 'two'], TR9_A = { ramp: 'h', pent: 'h', full: 'h', dig: 'o', two: 'o' };   // clash.tr.x 的格子（照引擎加減的順序）、各是哪一派的（沒寫＝經典）
  const Cn10 = () => { const Cn = (typeof window !== 'undefined' && window.DipLabContent) || null; return (Cn && Cn.v9 && Cn.v9.ace && Cn.v9.ace.ui) || {}; };
  const encCfgOf = () => { const Cn = (typeof window !== 'undefined' && window.DipLabContent) || null; return (Cn && Cn.encore) || null; };
  function encLitText(e) {
    const X = encCfgOf(), U = (X && X.ui) || {}; if (!e || !U.lit) return '';
    if (e.any) { const A = Cn10(); return (e.src === 'pre' ? A.litPre : A.lit) || ''; }   // v10：看穿了＝王牌翻到 B 面（還沒播 A 面也算）
    const G = U.give || {}, num = k => (X && Number.isInteger(X[k]) ? X[k] : ({ star: 1, hit: 2, heal: 2, aceStar: 6 })[k]);
    if (e.carry && U.litCarry) return U.litCarry;      // 修正輪：成立在這場最後一手＝留到下一位（王牌這時候不會回來，領獎畫面也寫「翻面留到下一位」）
    let g;
    if (e.give === 'again') g = e.mode === 'ace' ? fillU(G.ace, { star: num('aceStar') }) : G.again;
    else if (e.give === 'heal') { if (!((e.heal | 0) > 0)) return ''; g = fillU(G.heal, { n: e.heal | 0 }); }
    else g = fillU(G[e.give], { n: num(e.give) });
    return g ? fillU(U.lit, { give: g }) : '';
  }
  const fillU = (t, o) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
  // v7 畫面第二段（dev/v7/ui/PLAN.md §1-e、裁定 23；BUILD.md 第二段裁定）：第五個參數 o＝{ v7: true, ui?: C.v7.ui }，由這一場有沒有 v7 快照決定（createDuel 的 SNAP；recap.js 經 ctx.o 帶進來）。
  //   沒給＝逐字舊算法。給了改兩件事：
  //   (1) 有線索才加「讀對了。」：提示有指顏色（hint.kind 不是 none）而且你剋中；提示沒指顏色、或這一手是下面 (2) 那種，不加
  //   (2) 他想抓你上一手而唬人（why 'read'；readHonest 不算）被你剋中＝翻面成立的那一手（engine enc.via 'read' 同一個條件）：第三行換成
  //       readDodge「他想抓你上一手，被你看穿了。」；第一行已經是現成的看穿句（「你看穿了！…」）時用 readWhy「他想抓你上一手。」，同一個框裡「看穿」只講一次
  const v7UIOf = () => { const Cn = (typeof window !== 'undefined' && window.DipLabContent) || null; return (Cn && Cn.v7 && Cn.v7.ui) || {}; };
  // v12（D 線；只在新牌桌：o.v9＝C.v9.duel.ui，沒給＝一字不改）：
  //   (a) 猜對他要唬你、但他高你 2 星以上剋不動：不寫「你看穿了！」，寫 sawGap（照實寫高幾顆）；第一行的規則句換成 gapRule（「高你 2 星」不講兩次）。王牌翻到 B 面另外一顆籤，不寫進這句
  //   (b) 封面蓋「他唬你！」的那一手，下面也寫「他唬你！」，不寫「他讀到你了！」（gotRead 照樣是 true，紀錄的籤不變）
  //   (c) 「他還是出經典」會讀成他照說的出 → bluffSaid／sawSaid「他說冷門，出的是經典」
  function clashText(c, T, hints, U, o) {
    T = T || T0;
    const v7 = !!(o && o.v7), U7 = v7 ? (o.ui || v7UIOf()) : null, V9 = (o && o.v9) || null;
    const rule = ruleText(c, T);
    const apx = !!c && 'apex' in c;                    // 頂點卡試做的對決（clash 事件才有 apex 鍵；旗標關時沒有 → 下面三種情形都不會發生，一字不改）
    if (apx && !U) U = apexUIOf();
    let l1 = rule, l2, l3 = '', cls = 'z', miss = false;
    const tE = c.toE | 0, tP = c.toP | 0;
    if (tE > 0 && tP > 0) {                            // 同一手兩邊都扣（彈回：被剋的一半彈回去扣他）：兩個數字都寫，顏色看誰扣得多
      l2 = fillU((U && U.hitBoth) || '你 −{p}，他 −{e}', { p: tP, e: tE }); cls = tP > tE ? 'r' : tE > tP ? 'g' : 'z';
    }
    else if (tE > 0) { l2 = T('hitE', { n: c.toE }); cls = 'g'; }
    else if (tP > 0) { l2 = T('hitP', { n: c.toP }); cls = 'r'; }
    else if (c.tr && c.tr.dodge && Tr9().hit) l2 = Tr9().hit.zero;   // 天賦樹：這一下不算
    else if (apx && c.kind === 'mirrorLose') l2 = (U && U.loseFree) || '你輸了，但不扣。';   // 比星輸了、王牌免扣（不是「一樣大」）
    else if (V9 && V9.zeroHit && c.kind === 'countered') l2 = V9.zeroHit;   // v12：被剋，但防塵套整個擋掉（不是「一樣大」）
    else l2 = T('tie');
    const h = c.hint && !c.rest && ATTRS.includes(c.hint.attr) ? c.hint : null;
    // 11-17：提示分級（kind one 明指｜half 半指｜none 不露）。看得出來的唬（lie）：明指＝他出的不是提示那色；半指＝他正好出他說不出的那色；不露＝沒說什麼，不算
    const hk = h ? (h.kind || 'one') : null;
    const made = c.kind === 'counter' && !!(c.tieHit || c.rev || (c.ax && c.ax.op === 'improv' && c.ax.was && c.ax.was !== c.ax.attr));   // 靠名盤才剋中的（口是心非、磁極對調、即興翻開之後換的；引擎 ax9Made）
    const opened = !!c.mark || made || (c.notes || []).some(n => n && n.apex && n.op === 'reveal' && n.hit);   // v10：王牌掀開的、靠名盤才剋中的那一手＝不是你自己看穿的（不翻面，也不寫「你看穿了」）
    const lie = !opened && !!h && (hk === 'one' ? !!c.bluff : hk === 'half' ? c.eAttr === h.not : false);
    // 讀對了就說出來（第 A 波 4）：剋中他＝結果句前加「讀對了。」；他唬人、你出的是剋他真正那張的顏色＝「你看穿了！」取代「他唬你！」（字沒有就照舊）。
    //   看穿了但他高你 2 星以上、剋不動（blocked gap）也算看穿（審查 A-4；引擎 stats.caught 也算這手抓到）：l3 照舊寫「…剋不動。」
    const read = c.kind === 'counter' && !c.rest, saw = lie && (read || (c.blocked === 'gap' && (c.rev ? BEATS_OF[c.eAttr] === c.pAttr : BEATS_OF[c.pAttr] === c.eAttr)));
    // 他讀到你（11-17）：他照你上一手的應付方式出（why read／readHonest）而且剋中你 → l1「他讀到你了！」、l3 講你上一手（rel）
    const gotRead = !!h && (c.why === 'read' || c.why === 'readHonest') && c.kind === 'countered';
    const caught = v7 && read && c.why === 'read';     // v7：他想抓你上一手、唬人、被你剋中
    if (read && !saw && !made && !(c.tr && c.tr.flip) && T('readRight') && (!v7 || (!!h && hk !== 'none' && !caught))) l1 = T('readRight') + l1;
    if (h && c.script) {                               // 教學那場（有劇本）：照舊念關鍵字「『key』是 X」
      const x = hintOf(hints, h), key = x && x.key ? x.key : null, hz = ZH[h.attr], e = ZH[c.eAttr];
      if (c.bluff) {
        const st = (saw && T(key ? 'seeThrough' : 'seeThroughNoKey', { key, hint: hz, e })) || (opened && fillU(Cn10()[key ? 'openedKey' : 'opened'] || '', { key, hint: hz, e }));   // v10：王牌先掀開了＝他沒唬到你
        l1 = st || (key ? T('bluff', { key, hint: hz, e }) : T('bluffNoKey', { hint: hz, e }));
        if (c.blocked) l3 = rule.replace(/[，,]\s*$/, '。');
      } else l3 = key ? T('honest', { key, hint: hz }) : T('honestNoKey', { hint: hz });
    } else if (opened) l3 = hk === 'one' && c.bluff ? fillU(Cn10().opened || '', { hint: ZH[h.attr], e: ZH[c.eAttr] }) : '';
    else if (h) {                                    // 正式對局：不念關鍵字（提示句不再是對照表），只說真假
      const e = ZH[c.eAttr];
      if (gotRead && !(V9 && lie)) {
        l1 = T('readHit', { e });
        const rk = c.rel === 'counter' ? 'readCounter' : c.rel === 'mirror' ? 'readMirror' : c.rel === 'third' ? 'readThird' : null;
        if (rk) l3 = T(rk);
      } else if (lie) {
        const tk = c.trick === 'switch' ? 'Switch' : c.trick === 'again' ? 'Again' : '';   // v9 換花樣：說跟上一手一樣、其實換了／說要換、其實還是那一種
        l1 = (tk && T((saw ? 'saw' : 'bluff') + tk, { e })) || (saw ? T('seeThroughPlain', { e }) : T('bluffPlain', { e }));
        if (c.blocked) l3 = rule.replace(/[，,]\s*$/, '。');
        if (V9 && saw && c.blocked === 'gap' && V9.sawGap) { l1 = fillU(V9.sawGap, { n: Math.abs((c.eStar | 0) - (c.pStar | 0)) }); l3 = ''; miss = true; }   // 高幾顆已經寫在這句裡，補充句不再講一次
        else if (V9 && tk !== 'Switch' && hk === 'one' && V9.bluffSaid && V9.sawSaid) l1 = fillU(saw ? V9.sawSaid : V9.bluffSaid, { hint: ZH[h.attr], e });
        if (V9 && gotRead) { const rk = c.rel === 'counter' ? 'readCounter' : c.rel === 'mirror' ? 'readMirror' : c.rel === 'third' ? 'readThird' : null; if (rk) l3 = T(rk); }   // 他照你上一手出的：理由句照舊進紀錄
      } else if (hk !== 'none') l3 = T('honestPlain');
    }
    if (caught) { const t3 = saw ? U7.readWhy : U7.readDodge; if (t3) l3 = t3; }
    const notes = (c.notes || []).map(n => (typeof n === 'string' ? n : n && n.text) || '').filter(Boolean);
    if (apx && c.eAce && U && U.eAceNote) notes.push(U.eAceNote);   // 旗標下你的王牌不比星，他帶的照舊 7 星：丟出來那手寫明（審查 11-16）
    const encLine = c.enc ? encLitText(c.enc) : '';                // 第 I 波翻面：成立那手多一行（結果框金字、上一手那行、紀錄都看得到）
    if (encLine) notes.push(encLine);
    const cost = (c.notes || []).filter(n => n && typeof n === 'object' && n.cost && n.text).map(n => n.text);   // v6 第 4 段 gear2：代價那下（鑽石唱針被剋多扣）＝紅字
    const out = { l1, l2, l3, cls, rule, notes, bluff: (c.script ? !!c.bluff && !opened : lie || gotRead) && !saw, read, saw, gotRead, encLine, cost };
    if (opened) out.opened = true;                     // v10：王牌掀開的那一手（揭曉不蓋「他唬你！」的章）
    if (miss) { out.miss = true; if (V9.gapRule) out.rule = fillU(V9.gapRule, { a: (c.ace ? T('aceWord') : '') + ZH[c.pAttr], b: ZH[c.eAttr] }); }   // v12：猜對了、可是剋不動
    if (v7) out.caught = caught;                       // v7 才多這個鍵（沒給 o 的回傳值一個鍵都不多）
    return out;
  }

  // v12 D-3 結果框的帳：大字（他 −n／你 −n）怎麼來的。照引擎結算的順序（engine outcome → tagStep）一項一項列，數字都從 clash 事件與這一場的配件、品味、底氣來，不解析句子：
  //   回 { e: [{ t, n, k, d }…], p: […], nE, nP, side: [{ t, k }…] }：e＝扣他的那一筆、p＝扣你的那一筆。第一項（k 'base'）＝底數：剋中＝你的星數（冷門流、「一定剋得動」的王牌＝照他那張）、
  //   被剋＝他的星數、比星＝差幾顆；星數裡已經含的加星寫在後面括號（「你 5 星（重量盤 +1）」）。其餘每一項 ±n，d＝對你好（'g'）還是不好（'b'）。加起來一定＝c.toE／c.toP；
  //   對不起來的那一份（沒寫到的效果）補一顆「其他 ±n」：寧可看到它，也不要帳是錯的（tests/e2e-v12-d.mjs D3 要求正常對局一顆都不會出現）。
  //   side＝跟這一手扣分無關的：回聲望、王牌做了什麼、不認得的句子（畫面另外一行）。D＝duel、W＝C.v9.duel.ui.sum、tagName(k)＝唱片籤的名字
  function ledgerOf(c, D, W, tagName) {
    W = W || {};
    const G = (Eng() || {}).CFG || {}, P = (D && D.p) || {}, En = (D && D.e) || {}, FX = P.fac && P.fx ? P.fx : null, fk = c.fac || {}, A = c.apex || null;
    const out = { e: [], p: [], nE: c.toE | 0, nP: c.toP | 0, side: [] }, sum = s => out[s].reduce((t, x) => t + x.n, 0);
    const put = (s, t, n, k) => {
      if (!n) return;
      const old = out[s].find(x => x.nm === t && x.k === (k || '') && x.k !== 'base' && (x.n > 0) === (n > 0));   // 同一件東西扣兩下（監聽喇叭：他唬你、又被你看穿）＝合成一顆
      const x = old || { nm: t, n: 0, k: k || '' };
      x.n += n; x.t = `${t} ${x.n > 0 ? '+' : '−'}${Math.abs(x.n)}`; x.d = (s === 'e') === (x.n > 0) ? 'g' : 'b';
      if (!old) out[s].push(x);
    };
    const head = t => String(t || '').split(/[：:！!]/)[0].replace(/\s*[+−-]?\d+\s*$/, '');           // 「原版側標：多扣 2」→「原版側標」
    const rel = id => (P.relics || []).find(x => x && x.id === id) || null, fx = (id, key) => { const g = rel(id); return g && g.fx ? g.fx[key] | 0 : 0; };
    const N = (c.notes || []).filter(n => n && typeof n === 'object'), stat = k => N.find(n => n.stat === k) || null, facN = k => N.find(n => n.fac && n.kind === k) || null;
    // aceIn＝名盤那句已經算在帳裡（差的那一份寫「名盤 ±n」）；改的是星數、相剋、他出不出的那幾種不算（底數本來就寫了），那句另外列在下面。斷頭台賭錯＝多扣你，也要寫
    const aceIn = !!A && (!!A.hit || A.op === 'bet') && !['theirStar', 'tieHit', 'eOne', 'duo', 'revenge', 'aged', 'rev', 'improv', 'rest'].includes(A.op) && !!((A.dE | 0) || (A.dP | 0));
    // 底數
    const ps = A && A.pStar != null ? A.pStar | 0 : c.pStar | 0, es = A && A.eStar != null ? A.eStar | 0 : c.eStar | 0, plus = [];
    let more = ps - (c.pBase == null ? ps : c.pBase | 0);
    if (c.mate) more = 0;                                                                          // v188 兩張一起出：你的星數本來就是兩張加起來的，不當成別的東西加的
    const star = (t, n) => { if (n > 0) { plus.push(`${t} +${n}`); more -= n; } };
    N.forEach(n => { if (n.relic && /^boost_/.test(n.relic)) star(head(n.text), G.boostStar || 1); else if (n.enc === 'star') star(W.enc || '', n.n | 0); });
    if (more > 0) star(W.fac || '', more);                                                         // 本派選項加的星（識貨、失真）：引擎沒有另外寫一句
    const tail = plus.length ? fillU(W.plus || '（{list}）', { list: plus.join('、') }) : '';
    const base = (s, tpl, n) => out[s].push({ t: fillU(tpl || '{n}', { n }) + tail, n, k: 'base', d: '' });
    if (c.kind === 'counter') {
      const big = A && A.op === 'theirStar' && A.hit, his = FX && FX.counterAlways ? (c.ace ? Math.max(ps, es) : es) : big ? Math.max(ps, es) : ps;
      base('e', his === ps ? W.you : W.he, his);
    } else if (c.kind === 'countered') base('p', W.he, es);
    else if (fk.full) { base('e', W.full, ps); put('e', W.fac || '', Math.max(0, FX ? FX.fullPlus | 0 : 0)); }
    else if (c.kind === 'mirrorWin') base('e', W.gap, ps - es);
    else if (c.kind === 'mirrorLose') base('p', W.gap, es - ps);
    // 配件（顏色配件、防塵套、洗碟水、gear2 那幾件；照引擎寫進 notes 的順序）
    let mat = 0, mon = 0, gauge = null;
    for (const n of N) {
      const id = n.relic; if (!id || /^boost_/.test(id)) continue;
      const nm = head(n.text), g = rel(id) || {};
      if (id === 'damp') continue;                                                                   // v18 避震墊：全部算完才壓（下面）
      if (id === 'dustcover') { const x = sum('p'); put('p', nm, Math.max(0, x - (fx(id, 'guard') || G.dustcoverCut || 1)) - x); }
      else if (id === 'cleaner') put('e', nm, fx(id, 'sameHit') || G.cleanerTie || 1);
      else if (id === 'gauge') gauge = n;                                                             // 針壓計：他的品味少算 n（下面跟他的品味一起寫）
      else if (id === 'mat') { put('e', nm, !mat++ && fx(id, 'blockHit') > 0 && c.blocked === 'gap' && c.by === 'e' ? fx(id, 'blockHit') : fx(id, 'backHit')); }
      else if (id === 'monitor') put('e', nm, (g.notes && n.text === g.notes.caughtHit) || (mon++ && fx(id, 'caughtHit') > 0) || !fx(id, 'bluffHit') ? fx(id, 'caughtHit') : fx(id, 'bluffHit'));
      else if (id === 'preamp') put('e', nm, g.notes && n.text === g.notes.combo3 ? fx(id, 'combo3') : fx(id, 'combo'));
      else if (n.cost) put('p', nm, fx(id, 'hurt'));
      else put('e', nm, fx(id, 'colorHit') || fx(id, 'fullHit') || fx(id, 'hit') || fx(id, 'wornHit') || fx(id, 'mixHit') || (/^(obi|testpress|stylus)$/.test(id) ? G.colorRelicBonus || 1 : 0));
    }
    // 扣他的：你的品味 → 拆穿 → 翻面多扣 → 他的底氣 → 回授
    if (stat('atk')) put('e', W.atk || '', stat('atk').n | 0);
    { const cr = facN('crit') || facN('crit2'); if (cr) put('e', head(cr.text), cr.n | 0); }
    const t9 = c.tr || null, H9 = Tr9().hit || {}, X9 = (t9 && t9.x) || {}, nm9 = k => (Tr9().node || {})[k] || k;
    if (t9) {                                                                                      // 天賦樹：爆音（倍數那一份）→ 哪一格再加減幾點
      if (t9.boom) put('e', H9.boom, (t9.boom | 0) - (X9.ramp | 0) - (X9.pent | 0), 'tr9 h');
      TR9_X.forEach(k => { if (X9[k]) put('e', nm9(k), X9[k] | 0, 'tr9 ' + (TR9_A[k] || 'c')); });
    }
    N.forEach(n => { if (n.enc === 'hit') put('e', W.enc || '', n.n | 0); });
    if (stat('eDef')) put('e', W.eDef || '', -(stat('eDef').n | 0));
    if (fk.thorn) put('e', head((facN('thorn') || {}).text), FX ? FX.thorn | 0 : 0);
    // 扣你的：異端代價 → 他的品味（刺蝟、針壓計擋掉的另外寫）→ 被唬到 → 冷門代價／高粱 → 你的底氣 → 第一次被剋少扣 → 經典代價
    if (fk.loseCost) put('p', head((facN('loseCost') || {}).text), FX ? FX.loseCost | 0 : 0);
    { const sp = facN('spine') ? facN('spine').n | 0 : 0, ga = gauge ? Math.min(Math.max(0, (En.atk | 0) - sp), fx('gauge', 'atkFirst')) : 0;
      put('p', W.eAtk || '', (stat('eAtk') ? stat('eAtk').n | 0 : 0) + sp + ga);
      if (sp) put('p', head(facN('spine').text), -sp);
      if (ga) put('p', head(gauge.text), -ga); }
    if (stat('feint')) put('p', W.feint || '', stat('feint').n | 0);
    if (fk.cCost) put('p', head((facN('cCost') || {}).text), FX ? FX.counteredCost | 0 : 0);
    N.forEach(n => { if (n.drink) put('p', head(n.text), n.n | 0); });
    if (stat('def')) put('p', W.def || '', -(stat('def').n | 0));
    if (fk.cut) { const x = sum('p'); put('p', W.cut || '', Math.max(1, x - (FX ? FX.counteredCut | 0 : 0)) - x); }
    if (fk.tieCost) put('p', head((facN('tieCost') || {}).text), FX ? FX.tieCost | 0 : 0);
    (c.tags || (c.tag ? [c.tag] : [])).forEach(g => { if (g.n | 0) put(g.to === 'p' ? 'p' : 'e', (tagName && tagName(g.k)) || '', g.n | 0, 'v8c ' + g.k); });   // 唱片籤：全部算完最後才加減
    { const d = N.find(n => n.relic === 'damp'), x = sum('p'), k = fx('damp', 'capIn'); if (d && k > 0 && x > k) put('p', head(d.text), k - x); }   // v18 避震墊：最多扣 k
    if (t9) {                                                                                      // 天賦樹：殘響 → 不算（撲空換他扣）→ 少扣（全部算完、店貓之前）
      if (t9.echo) put('e', nm9('echo'), t9.echo | 0, 'tr9 h');
      if (t9.dodge) put('p', t9.by === 'first' ? nm9('first') : H9.dodge, -t9.dodge, 'tr9 o');
      if (t9.back) put('e', nm9('dodge'), t9.back | 0, 'tr9 o');
      if (t9.cut) put('p', H9.cut, -t9.cut, 'tr9 c');
      if (t9.heal) out.side.push({ t: fillU(H9.heal, { t: nm9('tie'), n: t9.heal }), k: 'heal' });
    }
    if (c.cat > 0) put('p', W.cat || '店貓', -c.cat);                                              // v17 店貓幫你擋掉的（全部算完之後才擋）
    for (const s of ['e', 'p']) {
      if (c.kind === 'tie' && out[s].length) out[s].unshift({ t: (W.same || '') + tail, n: 0, k: 'base', d: '' });     // 一樣大（底數 0）卻有加減：洗碟水、經典代價。兩邊都扣的那一手，只靠配件扣到的那一邊沒有底數＝直接從第一項開始
      const ace = aceIn && (s === 'e' ? A.dE | 0 : A.dP | 0) !== 0;
      put(s, ace ? W.ace || '' : W.more || '其他', (s === 'e' ? out.nE : out.nP) - sum(s), ace ? 'acen' : 'more');   // 舊王牌（改版前就開打的那一場、?fac=1 換的那一格）會動到扣分：差的那一份就是它
    }
    const both = !!A && (A.op === 'bet' || A.op === 'stand');                                    // 斷頭台、真人進棚：帳裡寫了多少，那句還要講是怎麼回事（賭對賭錯、是哪張替你擋的）
    out.aceIn = aceIn && !both;                                                                             // 王牌那句已經算在帳裡（結果框不再另外寫一次）
    if (c.kind === 'tie' && plus.length && !out.e.length && !out.p.length) out.side.push({ t: plus.join('、'), k: '' });   // 一樣大、兩邊都沒有加減：手上寫 5、翻開是 6 的那 1 顆還是要講是誰加的
    // 跟扣分無關的：回聲望、不認得的句子；王牌、翻面、簽名、開場那幾句由結果框另外排
    for (const n of c.notes || []) {
      if (typeof n === 'string') { if (n) out.side.push({ t: n, k: '' }); continue; }
      if (!n || !n.text) continue;
      if (n.apex ? !aceIn || both : n.fac && /^(heal|leech|insider)$/.test(n.kind)) out.side.push({ t: n.text, k: n.apex ? 'ace' : 'heal' });
    }
    return out;
  }

  // ------------------------------------------------------------------ module state
  let CUR = null;
  const LISTEN = {};
  function emit(evt, ...a) { const set = LISTEN[evt]; if (set) [...set].forEach(cb => { try { cb(...a); } catch (e) { console.error(e); } }); }
  function on(evt, cb) { (LISTEN[evt] = LISTEN[evt] || new Set()).add(cb); return () => { if (LISTEN[evt]) LISTEN[evt].delete(cb); }; }
  function mount(panel, opts) { unmount(); CUR = createDuel(panel, opts || {}); return CUR.api; }
  function unmount() { if (CUR) { const c = CUR; CUR = null; try { c.destroy(); } catch (e) { console.error(e); } } }

  // ================================================================== instance
  function createDuel(panel, opts) {
    const E = Eng();
    if (!E) throw new Error('DipLabDuel: DipLabEngine not loaded');
    const duel = opts.duel, content = opts.content || window.DipLabContent || {}, run = opts.run || null;
    const hooks = opts.hooks || {};
    const tut = hooks.tut || null;
    const eid = duel && duel.e ? duel.e.id : null;
    const enemy = Object.assign({ id: eid, name: duel && duel.e && duel.e.name }, (content.enemies && content.enemies[eid]) || {});
    const lines = (content.lines && content.lines[eid]) || {};
    const hints = content.hints || null;
    const T = dtOf(content);
    const settings = () => { try { return (hooks.settings && hooks.settings()) || {}; } catch (_) { return {}; } };
    const view = () => E.view(duel);
    // v7 畫面第一段（dev/v7/ui/PLAN.md §0-1、BUILD.md）：照這一場的快照判斷（a1＝色背），不照 content 開關。
    //   管：他那格的三欄色背與底下的詞、封色那一欄、手牌小標、收掉的舊記號（頻率圓點、稱號籤、品底小籤、「？」「蓋著」、相剋說明那行、封面上的 −1／黃點／壓）、
    //   點他名字的小框、王牌能力框縮窄。序章那一場、切磋、?v7=0＝沒有快照＝false：下面每一處都走原本那條路，一個元素都不建、一個 class 都不加
    const V7 = !!(duel && typeof E.v7On === 'function' && E.v7On(duel, 'a1'));
    const U7 = (V7 && content.v7 && content.v7.ui) || {};
    // v7 畫面第二段（PLAN §1-c、d、e；裁定 36）：兩個判斷跟 V7（a1）分開，?v7=b2,b3 這種只開一部分的場也要對。
    //   REST＝這一場有休息表（上場五張＋b2：view().rest 是陣列）：休息中的牌壓暗＋休息籤、點了抖一下、揭曉時丟出去那張留空位（.v7out）、不補牌。根節點 .dl.v7r
    //   SNAP＝這一場有 v7 快照：結果句（有線索才「讀對了。」、他想抓你上一手那兩句）、大場面的章、結果框放不下先壓一行再收補充句
    //   沒有快照的場（序章、切磋、?v7=0）兩個都是 false：下面每一處都走原本那條路
    const REST = !!(duel && Array.isArray(view().rest));
    const SNAP = !!(duel && duel.v7 && duel.v7.rules);
    const UR = ((REST || SNAP) && content.v7 && content.v7.ui) || {};
    let CT_O = SNAP ? { v7: true, ui: UR } : undefined;   // clashText 的第五個參數（結果框、上一手那行、這場紀錄同一套）；新牌桌再多 v9（下面 V9B 那裡補）
    const A4 = !!(duel && typeof E.v7On === 'function' && E.v7On(duel, 'a4'));   // v7 翻面：這種場沒有「被唬多扣 1」，不送 tip_hit
    // v8 唱片籤（dev/v8/SPEC.md §6-1、§6-2；NOTES-U1）：照這一場的快照（duel.v8 tag 開著、duel.pTag 有拍）。沒有快照的場（序章、切磋、?v8=0）＝false：一個元素都不建、一個鍵都不多。
    //   手牌（view().tags 對齊 hand）、牌桌你那格、上一手小列你那張：封面左下角一行小字 .v8t；結果框數字那行後面一顆小籤「首版 +2」（.v8c）、
    //   簽名剋中而且那手真的因簽名翻面（v8.2 S6：tag.flip）多一行「簽名：王牌翻面」（.v8s）
    const V8T = !!(duel && duel.pTag && typeof E.v8On === 'function' && E.v8On(duel, 'tag'));
    const U8 = (V8T && content.v8 && content.v8.ui) || {};
    const tagK = id => (V8T && id && duel.pTag && typeof duel.pTag[id] === 'string' && duel.pTag[id]) || null;   // 你那張帶的籤（王牌不帶：引擎 startDuel 已經濾掉）
    // 片況（2026-12-24；dev/v13/SPEC-cond.md）：引擎給你的每張唱片多帶 cnd（等級、有沒有雜音、快壞）＝這一場有片況。切磋的卡也有（星數照扣，只是不磨損），所以認卡、不認 duel.condOn，也不看開關與網址。
    //   一張都沒有 cnd 的場（舊的一趟、序章、?v9=0、?cond=0）＝CD 是 null：貼紙、小標、籤名下面每一處一個字都不多。貼紙的樣子與字都在 cond.js
    const CD = window.DipLabCond && duel && duel.p && ['hand', 'draw', 'disc'].some(z => (duel.p[z] || []).some(c => c && c.cnd)) ? window.DipLabCond : null;
    // v17 口袋小物、檯燈、店貓（engine duel.p.t17；dev/v17/SPEC.md）：沒有的場 T17 是 null，下面每一處一個元素都不多。倒轉會把 duel.p 整個換掉，所以每次現拿
    const T17 = duel && duel.p && duel.p.t17 && typeof E.pocketOf === 'function' ? () => duel.p.t17 : null, U17 = () => (content.v17 && content.v17.ui) || {};
    const pkTx = k => ((U17().pk || {})[k] || ['', '']).map(x => fillU(x, { n: T17().brush | 0 }));
    const up17 = (c, a) => !!(c && c.t17 && starOf(c, a) > (c.t17[a] | 0));     // 這一手另外加了星的那個數字（黃底）
    const WR15 = !!(CD && duel.p.cond);                    // v15 每出一次降一級（dev/v15/SPEC.md §8；引擎 duel.p.cond）：只有 v15 的一趟的主線對決有。舊的一趟、切磋＝false：下面每一處都不多畫、不多寫
    const CDT = (CD && V8T && CD.tagMap(run)) || null;     // 有片況的一趟，「近全新」改叫「平整」（近全新就是 NM 的中文，撞名）；這場紀錄（recap.js）吃同一份：CT_O.tag
    const tagName = k => (CDT && CDT[k]) || (U8.tag && U8.tag[k]) || (k && /\+/.test(k) ? String(k).split('+').map(tagName).filter(Boolean).join('・') : '');
    // 結果框那顆小籤（clash 事件／log 的 tag＝{k, to, n}）：首版、近全新＝ct.v8.chip「首版 +2」「近全新 −2」（n＝實際加減，照扣的那一邊寫正負）；
    //   簽名＝ct.v8.line「簽名：王牌翻面」（另起一行）。v8.2 S6（dev/v8/build/MAIN.md 第三輪；BUGS C；NOTES-U5）：只在那手真的因簽名翻面（引擎在 clash 事件／log 的 tag 記 flip：
    //   encore via 'sign'）才出；王牌還沒丟、這場已經翻過的簽名剋中＝什麼都不多（封面那顆籤照在）。簽名不再蓋「看穿」的章（bigOf），翻面本身的演出（翻面那一行、王牌那格）照走。
    //   沒有 tag（或 v8 關）＝ct 一個鍵都不多
    //   v15 剛洗好（clash.fx／fxKey；cond.js hitLine）：掛在同一支，ct.fx15＝「剛洗好，多 1 星」｜「就靠剛洗好那 1 星」。不是剛洗好的那張＝一個鍵都不多
    //   v15 每出一次降一級（clash.wear）：ct.wr15＝「有雜音了，下次少 1 星」｜「再出就壞」｜「《X》壞了」，wr15k＝vg｜fair｜broke。一手最多一行：有這行就沒有剛洗好那行；靠剛洗好那 1 星才有的結果（fxKey）例外，寫剛洗好、不寫有雜音
    function v8Ct(ct, c) {
      const h = CD && ct && c ? CD.hitLine(c, alb9(c.pCard)) : null;
      if (h && h.k !== 'fx') { ct.wr15 = h.t; ct.wr15k = h.k; ct.wr15g = c.wear.g; } else if (h) { ct.fx15 = h.t; if (c.fxKey) ct.fx15Key = true; }
      if (ct && c && T17) {   // v17
        const U = (U17().duel || {}), K = T17().pk;
        if (c.lay > 0) ct.lay17 = fillU(U.lay, { n: c.lay, x: [(c.n | 0) === 1 && T17().lamp > 0 ? (((U17().decor || {}).lamp || [])[0]) : '', (c.n | 0) === 1 && T17().sg > 0 ? ((((C.v21 || {}).ui || {}).rack || {}).fx || { intro: [''] }).intro[0] : '', K && K.used === (c.n | 0) ? pkTx(K.k)[0] : ''].filter(Boolean).join('、') });
        if (c.slv && !ct.wr15 && !ct.fx15) ct.slv17 = U.slv; if (c.cat > 0) ct.cat17 = U.cat;
      }
      if (ct && c && (T18 || TR)) {   // v18：標籤、配件讓這一張多（少）幾星＝一行；回聲望、標價貼紙、拆封、自動回臂＝一行。復仇、越老越硬加的星（g 2）不在這裡寫：「名盤：多 n 星」那句已經講了（再見理想那 2 星要寫，它那句只說換一張上台）
        const l8 = l18Tx((c.l18 || []).filter(x => x.g !== 2 || !(c.apex && /^(revenge|aged)$/.test(c.apex.op)))), gs = c.tags || (c.tag ? [c.tag] : []), e8 = [];
        gs.forEach(g => { if (g.heal) e8.push(fillU(U18.heal, { n: g.heal })); if (g.cash) e8.push(fillU(U18.cash, { n: g.cash })); });
        if (c.un) e8.push(U18.unseal); if (c.arm) e8.push(U18.arm);
        if (l8) ct.l18 = l8; if (e8.length) ct.e18 = e8.join('・');
        if (gs.length > 1) {
          const L = gs.filter(g => g.n | 0), fl = gs.some(g => g.k === 'sign' && g.flip === true);
          if (L.length || fl) ct.v8 = Object.assign({ k: 'full' }, L.length ? { chip: L.map(g => fillT(U8.chip || '{name} {d}', { name: tagName(g.k), d: ((g.n | 0) > 0 ? '+' : '−') + Math.abs(g.n | 0) })).join('・') } : {}, fl && U8.signLine ? { line: String(U8.signLine) } : {});
          return ct;
        }
      }
      const t = V8T && c && c.tag; if (!ct || !t || !tagName(t.k)) return ct;
      if (t.k === 'sign') { if (t.flip === true && U8.signLine) ct.v8 = { k: 'sign', line: String(U8.signLine) }; return ct; }
      const n = t.n | 0; if (!n) return ct;
      ct.v8 = { k: t.k, chip: fillT(U8.chip || '{name} {d}', { name: tagName(t.k), d: (n > 0 ? '+' : '−') + Math.abs(n) }) };
      if (t.k === 'full' && t.flip === true && U8.fullLine) ct.v8.line = String(U8.fullLine);   // v16 牆上的頂點名盤：剋中同時讓王牌翻面
      return ct;
    }
    // v18（標籤、配件；engine duel.p.t18）：沒有的場 T18＝false，一個元素都不多
    const TR = !!(duel && duel.p && duel.p.tr);          // 天賦樹（這一場帶不帶）
    const T18 = !!(duel && duel.p && duel.p.t18), U18 = (content.v18 && content.v18.ui) || {};
    const l18Tx = L => (Array.isArray(L) ? L : []).map(x => `${x.g === 3 ? (Tr9().node || {})[x.k] || '' : x.g === 2 ? T('aceWord') || '' : x.g ? ((content.relics || {})[x.k] || {}).name || '' : tagName(x.k)}\u00a0${x.n > 0 ? '+' : '−'}${Math.abs(x.n)}`).join('・');
    const tagSpan = (k, extra) => k && T18 && E.tagGood(k) ? (extra && extra.all ? E.tagKs(k).map(x => tagSpan(x, extra)).join('') : `<span class="v8t full${extra && extra.cls ? ' ' + extra.cls : ''}"${extra && extra.tut ? ` data-tut="${esc(extra.tut)}"` : ''} data-v8t="${esc(k)}" aria-hidden="true">${esc(U18.tags3 || '')}</span>`) : k && tagName(k) ? `<span class="v8t ${esc(k)}${extra && extra.cls ? ' ' + extra.cls : ''}"${extra && extra.tut ? ` data-tut="${esc(extra.tut)}"` : ''} data-v8t="${esc(k)}" aria-hidden="true">${esc(tagName(k))}</span>` : '';
    // v9 新牌桌（dev/v9/SPEC.md 第 1 節；施工筆記 dev/v9/build/NOTES-UI.md）：這一場舉牌（engine v9Raise）而且快照的 board 開著才畫，根節點 .dl.v9b。
    //   他手上三張封套一排（舉的推高、也可能虛線、這一手不會出的變淡）、相剋圖只亮指向舉的那色的一條箭頭、他那句話放泡泡、手牌屬性標底下的詞（view().words）、
    //   版面照 J-ux 5-3（手牌在「你」那一列上面）。序章那一場（duel.v9show，沒有 duel.v9）看這一趟的 run.v9：教學劇本那一場（hooks.tut）也在這張牌桌上教（SPEC D15；Tutorial 段），
    //   老闆每一步框住、指著的東西換成新牌桌的元素（elByName 的 v9 那幾條、tutorial.js 的 'v9-say'），劇本與字一個都不動。
    //   沒有快照（?v9=0、舊存檔、切磋、試玩）＝false：下面每一處都走原本那條路，一個元素都不多畫、一個 class 都不加
    const V9B = !!(duel && typeof E.v9Raise === 'function' && E.v9Raise(duel)
      && (duel.v9 ? E.v9On(duel, 'duel.board') : duel.v9show === true && !!run && E.v9On(run, 'duel.board')));
    const U9 = (V9B && content.v9 && content.v9.duel && content.v9.duel.ui) || {};
    if (V9B) CT_O = Object.assign({}, CT_O || {}, { v9: U9 });   // v12：新牌桌的結果句（D-4）；序章那一場沒有 v7 快照也要有
    if (CDT) CT_O = Object.assign({}, CT_O || {}, { tag: CDT });   // 片況：這場紀錄裡的籤也叫「平整」（clashText 不讀這個鍵）
    const UF = U9.feel || {};                              // v12 R 線・揭曉與打擊感的字（content C.v9.duel.ui.feel）
    const U7B = (V9B && content.v7 && content.v7.ui) || {};   // 新牌桌借用 v7 的幾個字（他手上：…、蓋著、「？」、王牌、封住）：序章那一場沒有 v7 快照（V7 false）也要有
    // v10 王牌融進牌桌（content.v9.ace；引擎 view().apex.v10；規格 dev/v10/SPEC.md）：字在 content.v9.ace.ui。
    //   A10＝這一場你的王牌是新的那一套；apx9＝又在新牌桌上（點開＝大封面那一頁、用下去＝老闆放上唱盤、效果的證據留在封套上到揭曉）；
    //   apxOpen9＝那一頁正開著；backAceT＝他帶的那張照舊 7 星比星：封套上寫星數，不跟你的「王牌」叫同一個名字
    const U10 = (content.v9 && content.v9.ace && content.v9.ace.ui) || {};
    const A10 = () => !!(S.v && S.v.apex && S.v.apex.v10), apx9 = () => V9B && A10();
    const apxOpen9 = () => apx9() && !!S.apxOpen && !S.busy && !isOver();
    const backAceT = U => (A10() && U10.backAce) || (U && U.backAce) || '';
    const W9 = k => k === 'unk' ? String(U7B.backHidMark || '？') : String((U9.word && U9.word[k]) || '');
    // v12 D-1：手牌、頁籤、封套底下、「或改出」寫的詞一律讀引擎的 tag／tagMay（剋他／難剋／比星／被剋；engine v9Tag），不再讀 raise／may（被剋、差 2 星都寫成「比星」）。
    //   教學一手多教一個（T-3）：hooks.tut.words() 回這一手已經教到的詞（例 ['tie','win']）；沒有這個掛點、回 null＝全部畫；沒教到的詞那一格先空著，讀屏也不念
    function tutWords() { if (!tut || typeof tut.words !== 'function') return null; try { const L = tut.words(); return Array.isArray(L) ? L : null; } catch (e) { console.error(e); return null; } }
    const word9 = k => { if (!k) return ''; const L = tutWords(); return L && L.indexOf(k) < 0 ? '' : W9(k); };
    const tag9 = w => (w ? { raise: w.tag !== undefined ? w.tag : w.raise, may: w.tagMay !== undefined ? w.tagMay : w.may } : null);   // view().words[i]／aceWord → 要畫的那兩個詞
    function tagOf9(act, which) { try { return (typeof E.v9Tag === 'function' && E.v9Tag(duel, act, which)) || null; } catch (_) { return null; } }
    // 教學那一場（新牌桌）：劇本這一手要教的那張照要教的那一色標、打開也先選那一色（pearl 第 4 手 1000 Fragments 冷門 4／硬蕊 4 → 硬蕊，老闆說「出硬蕊。」；
    //   第 5 手特價箱那張 → 冷門，老闆說「拿特價箱這張冷門」：舊牌桌在 commit 那步 preview('o') 也是同一件事），手牌上的詞跟著那一色現算（engine v9Tag）。
    //   tut.attrFor(id)＝這一手要教的那張、要教的那一色（別張、王牌、教學以外＝null）
    function tutAttr(c) {
      if (!V9B || !tut || typeof tut.attrFor !== 'function' || !c) return null;
      let a = null; try { a = tut.attrFor(c.id); } catch (_) { a = null; }
      return a && ATTRS.includes(a) && a !== autoAttr9(c) && starOf(c, a) > 0 ? a : null;
    }
    // v10：Zodiac 正在播、要換一個屬性才剋得到他的那幾張——屬性標、打開時先選的都是那個屬性（engine view().words[i].alt；詞翻成「剋他」）
    function altAttr9(c) {
      const v = S.v; if (!c || !v || !Array.isArray(v.words) || !Array.isArray(v.hand)) return null;
      const w = v.words[v.hand.findIndex(x => x && x.id === c.id)];
      return w && w.alt && ATTRS.includes(w.attr) ? w.attr : null;
    }
    // v12：並列最高的那幾張（例：經典 5・冷門 5）引擎已經換成對你最好的那一面（words[i].eq）——屬性標、打開時先選的都照那一面；不是王牌換的，不畫金框
    function eqAttr9(c) {
      const v = S.v; if (!c || !v || !Array.isArray(v.words) || !Array.isArray(v.hand)) return null;
      const w = v.words[v.hand.findIndex(x => x && x.id === c.id)];
      return w && w.eq && ATTRS.includes(w.attr) ? w.attr : null;
    }
    const autoAttr9 = c => altAttr9(c) || eqAttr9(c) || topAttrOf(c);
    const topAttr9 = c => tutAttr(c) || autoAttr9(c);
    const S = {
      v: view(), phase: 'choose', sel: null, busy: false, destroyed: false, speed: 1,
      anims: new Set(), timers: new Set(), infoOpen: 0, held: 0, table: null, flash: null, triForce: null,
      lp: null, swallow: null, enterDone: !opts.enter, ending: false, auto: false, tagged: false, lay: null, pendTap: null, openTap: null,
      rush: false, playAt: 0, fitRaf: 0, ro: null, lastLine: {}, lastCt: null, debug: { log: [], hands: [] },
      apxOpen: false, apxAt: 0, apxEv: null,
      readRun: 0, sounds: [],
      lpd: null, lpOn: false, lpFade: false,   // 上一手小列：放的那一手（{e,p,n} 快照）、有沒有長出來（第一次換手起）、揭曉中變淡
      np: null,   // v7：點他名字跳的小框（掛在 body）
      big: null,  // v7：大場面的章（掛在牌桌；跟結果框一起收）
      hold: null, shown: 0, rc: null, rcInfo: false,   // 11-17：停住（{at, done, tap}）、紀錄列到第幾手（揭曉那一刻才算；續玩＝log 有幾手）、上一手詳情／這場紀錄面板、面板裡開了唱片資訊
    };
    S.shown = ((duel && duel.log) || []).length;
    // 越讀越響（第 A 波 4）：同一場連續讀對（剋中）幾手了——續玩時從引擎的 duel.log 尾巴數回來
    for (let k = ((duel && duel.log) || []).length - 1; k >= 0 && duel.log[k] && duel.log[k].kind === 'counter'; k--) S.readRun++;
    const paused = () => !!(S.infoOpen || S.held);
    // 頻率（v5 第六項第二期，主線 11-15）：提示籤前一顆小圓點＝這位客人的「常聽頻率」（C.enemies[id].tune；content.tunes 的顏色）。
    //   不洩漏他這手（不看 plan、不看他要出哪張）；只上色、不進規則。不放進 .tx（e2e 逐字比 .tx）；1 px 墨框（淺色格在白底才看得到）；
    //   不染字、不染框（頻率色跟三軸色撞）；.done 時變灰；教學裡不出（多一個沒解釋的東西）
    function tuneDot() {
      const TN = content.tunes || {}, k = enemy.tune, col = TN.colors && TN.colors[k];
      if (tut || !col || V7) return '';   // v7：頻率圓點收掉（PLAN §1-a）
      const lab = String(TN.guestAria || '{name}').replace('{name}', (TN.names && TN.names[k]) || '');
      return `<i class="tn" data-tune="${esc(k)}" role="img" style="--tn:${esc(col)}" aria-label="${esc(lab)}" title="${esc(lab)}"></i>`;
    }
    const baseSpeed = () => FAST ? 4 : (settings().fastAnim ? 2 : 1);
    // 揭曉後停住等點（11-17）：外殼明說 autoNext === false 才停（harness／duelLab 沒給＝照現行時序）；教學、autoplay、?fast=1 一律不停
    const holdOn = () => settings().autoNext === false && !tutOn() && !S.auto && !FAST;
    // v12：教學還在教（hooks.tut.off()＝這一場的教學已經收掉了：跳過、放手、講完）。收掉之後照沒有教學的規矩走：揭曉停住等你點、紀錄打得開
    function tutOn() { if (!tut) return false; try { return !(typeof tut.off === 'function' && tut.off()); } catch (_) { return true; } }
    S.speed = baseSpeed();
    const rm = () => { const f = Fx(); try { return f && f.reducedMotion ? f.reducedMotion() : rmq(); } catch (_) { return rmq(); } };
    const log = s => { S.debug.log.push(s); if (S.debug.log.length > 400) S.debug.log.shift(); };

    // ---------------- timing (speed- and pause-aware) ----------------
    // brk（新牌桌揭曉）：每一格都問一次，回 true＝不等了（演出中點一下＝跳到停住那一格）
    function wait(ms, brk) {
      return new Promise(res => {
        if (S.destroyed || (brk && brk())) return res();
        let left = ms, last = performance.now(), h;
        const tick = () => {
          S.timers.delete(h);
          if (S.destroyed || (brk && brk())) return res();
          const now = performance.now();
          if (!paused()) left -= (now - last) * S.speed;
          last = now;
          if (left <= 0) res(); else { h = setTimeout(tick, 16); S.timers.add(h); }
        };
        h = setTimeout(tick, Math.min(16, ms)); S.timers.add(h);
      });
    }
    const MU = V9B && opts.music ? { said: {}, t: 0, off: null, due: null } : null;   // 對決音樂（規則見「對決音樂」那一段）
    function later(fn, ms) { const h = setTimeout(() => { S.timers.delete(h); if (!S.destroyed) fn(); }, ms); S.timers.add(h); return h; }
    function A(el, kf, o) {
      if (!el || !el.animate) return null;
      let a; try { a = el.animate(kf, o); } catch (_) { return null; }
      try { a.playbackRate = S.speed; if (paused()) a.pause(); } catch (_) {}
      S.anims.add(a);
      const done = () => S.anims.delete(a); a.finished.then(done, done);
      return a;
    }
    function setSpeed(s) {
      S.speed = s;
      S.anims.forEach(a => { try { a.playbackRate = s; } catch (_) {} });
      const f = Fx(); if (f && f.setSpeed) try { f.setSpeed(s); } catch (_) {}
      if (hasStage('speed')) stg('speed', s);
    }
    const pauseAnims = () => { S.anims.forEach(a => { try { a.pause(); } catch (_) {} }); rvSettle(); };
    // 新牌桌揭曉的撞牌（tutorial.js bumpPair：自己的計時與動畫，不在 S.anims 裡）：撞到之前暫停（⏸、?、唱片資訊、hold）＝那一段直接做完、不出聲，
    //   撞到那一刻的結果框、聲望條、音效等關掉視窗才出（reveal9 等 !paused() 再 hit；修正 M1，比照 ui.js modal 的 settleBump／A1b 9）
    function rvSettle() { const R = S.rv; if (R && R.live && !R.hit && R.ctl && R.ctl.running()) { log('rv:bump:settle'); try { R.ctl.finish(); } catch (_) {} } }
    // 結果框的進場動畫（showCallout）在 hold 時直接跳到終點：不然教學在浮框剛出現時 hold，浮框會停在 scale .3／透明（notes-B2 請求）
    const finishCallIn = () => S.anims.forEach(a => { try { const ef = a.effect; if (ef && ef.target === els.call && a.playState !== 'finished') { const kf = ef.getKeyframes(); if (kf.length && +kf[kf.length - 1].opacity === 1) a.finish(); } } catch (_) {} });
    const resumeAnims = () => S.anims.forEach(a => { try { if (a.playState === 'paused') a.play(); } catch (_) {} });
    // 外殼開 ⏸／登場卡、教學要停在浮框上時 hold(true)，收掉 hold(false)（計數，可巢狀）：結算停在原地、盤面不收點擊
    function hold(onOff) {
      const was = S.held;
      S.held = Math.max(0, S.held + (onOff ? 1 : -1));
      if (S.held && !was) { finishCallIn(); pauseAnims(); if (S.lp) { clearTimeout(S.lp.h); S.lp = null; } root.classList.add('held'); if (hasStage('pause')) stg('pause', true); }
      else if (!S.held && was) {
        root.classList.remove('held'); if (!paused()) resumeAnims(); if (hasStage('pause')) stg('pause', false);
        if (S.hold && S.hold.tap && !holdOn()) S.hold.done();   // 停住中在 ⏸ 打開「揭曉後自動換手」：關選單就放行
      }
      return S.held;
    }

    // ---------------- stage（常駐 DipLabStage；duel.js 只呼叫 API） ----------------
    function stg(m, ...a) { const s = hooks.stage; if (!s || typeof s[m] !== 'function') return null; try { return s[m](...a); } catch (e) { console.error(e); return null; } }
    const hasStage = m => !!(hooks.stage && typeof hooks.stage[m] === 'function');
    // 他說話時先收起他頭上的名牌（矮螢幕的橫條鏡頭裡泡泡會被壓到名牌上），說完再掛回去；keepOff＝說完也不掛（打完那一句）
    function say(id, text, ms, keepOff) {
      if (!text) return;
      // 泡泡照字數給時間（真實時間：舞台會再除以動畫速度，這裡先乘回去）
      ms = Math.max(ms || 1500, readMs(text)) * baseSpeed();
      const tagOff = id === 'f' && S.tagged;
      if (tagOff) stg('untag', 'f');
      // 12-10 店主試玩回饋六：真玩家＝泡泡等點（外殼 stage.tapSay → .ds-say.wait，不計時）。名牌等泡泡不見了（被點掉、被換掉）才掛回去；計時的泡泡照舊到時掛回去
      //   掛回去之前先看他是不是又在講下一句（上一句被點掉的同一下、或被下一句換掉時，名牌不能蓋到新的泡泡上）
      const retag = () => { if (S.tagged && !S.destroyed && !(S.fSayEl && S.fSayEl.isConnected)) stg('tag', 'f', enemy.name || '他', 'e', 'L'); };
      let waits = false;
      const el = stg('say', id, text, { ms, lift: 7, onClose: () => { if (waits && tagOff && !keepOff) later(retag, 80); } });
      waits = !!(el && el.classList && el.classList.contains('wait'));
      if (id === 'f') S.fSayEl = waits ? el : null;
      if (tagOff && !keepOff && !waits) later(retag, ms + 80);
    }
    function pickLine(keys) {
      for (const key of keys) {
        let arr = lines[key]; if (arr == null) continue;
        if (!Array.isArray(arr)) arr = [arr];
        if (!arr.length) continue;
        let i = Math.floor(Math.random() * arr.length);
        if (arr.length > 1 && i === S.lastLine[key]) i = (i + 1) % arr.length;
        S.lastLine[key] = i;
        return arr[i];
      }
      return null;
    }
    function tags(onOff) {
      if (onOff && !S.tagged) { stg('tag', 'f', enemy.name || '他', 'e', 'L'); stg('tag', 'p', '你', 'p', 'R'); S.tagged = true; }
      else if (!onOff && S.tagged) { stg('untag', 'f'); stg('untag', 'p'); S.tagged = false; }
    }
    // 舞台上手裡拿的：你＝選了哪張就拿哪張（王牌＝'ace'）；他＝選牌階段一直拿著背面朝外的封套（§2.3.3）
    function holdSleeve(side, card, ace) {
      if (!hasStage('hold')) return;
      stg('hold', side, card ? (ace ? 'ace' : { sleeve: card.id }) : null);
    }
    function holdBack() { if (hasStage('hold')) stg('hold', 'e', { back: true }); }

    // ---------------- hooks: tutorial / hints / info ----------------
    function gate(action) {
      if (!tut || typeof tut.gate !== 'function') return true;
      try { return tut.gate(action) !== false; } catch (e) { console.error(e); return true; }
    }
    const hinted = new Set();
    // 新牌桌（SPEC D14）：出牌前的一次性小提示目標 0 則；只留三則、都在事情發生的那一手：六手打完怎麼算、第一次用王牌（輔助牌）、第一次有牌休息。其餘停送（字留在檔裡，舊規則的一趟還要用）
    const V9_TIPS = ['tip_rounds', 'tip_ace', 'tip_apex', 'tip_rest'];
    function hint(id, targets) {
      if (!hooks.hint || hinted.has(id)) return;        // 一場只送一次；一輩子只出一次由外殼／教學記
      if (V9B && !V9_TIPS.includes(id)) return;
      hinted.add(id);
      try { hooks.hint(id, targets || []); } catch (e) { console.error(e); }
      log('hint:' + id);
    }
    // v12 T-8 第一次遇到的事，老闆當場講一句（只在新牌桌）：每一手開始把「這一手成立」的那幾則照規格的順序列出來，交給外殼挑第一則沒看過的（ui.js v12Firsts：字、一輩子一次、只在真的一趟；
    //   tutorial.js 那條不擋手的小泡泡：一手最多一則）。沒出到的不記，下次再遇到又會列進來。
    //   to＝要圈的東西，照順序圈第一個看得到的（打開一張牌之後疊著的那排收起來，就換圈打開之後的那一個；都看不到＝不圈）；x＝句子要用的數字
    // 聲望剩沒幾點時老闆提醒「王牌還沒播」：剋得動的那一種（Zodiac、高柳以外的 theirStar）要真的有幫助才說——播了之後台上要有一張『剋』、而且他偷換成「也可能」那張也剋不到你；本來就有這樣的一張＝不催
    //   （v143 試玩：聲望 4，台上有一張兩排都不會被剋的，照著老闆的話播了、出被唬、歸零）。補聲望、掀開他那張、不准出、拿走他的唱片：播了都不會變差，照說
    function helps10(v) {
      const L = typeof E.apexLook === 'function' ? E.apexLook(duel) : null; if (!L || L.op !== 'theirStar') return true; if (L.any || v.raise == null) return false;
      const t = (i, a, w, x) => { try { return E.v9Tag(duel, Object.assign({ i, attr: a }, x || {}), w); } catch (_) { return null; } }, safe = x => (v.hand || []).some((c, i) => c && ATTRS.some(a => t(i, a, 'raise', x) === 'win' && (v.may == null || !['lose', 'unk'].includes(t(i, a, 'may', x)))));
      return !safe() && safe({ apex: true });
    }
    function firsts(v) {
      const F = [], put = (id, to, x) => F.push({ id, to, x: x || {} });
      const X = v.apex, W = Array.isArray(v.words) ? v.words : [], H = v.hand || [], L = Array.isArray(duel.log) ? duel.log : [], B = Array.isArray(v.eBacks) ? v.eBacks : [];
      const pos = (duel.e && duel.e.pos) || (run && run.pos) || 0, may = v.may != null, up = v.raise != null && duel.plan && Number.isInteger(duel.plan.ri) ? (duel.e.hand || [])[duel.plan.ri] : null;
      const tag = (i, a, w) => { try { return typeof E.v9Tag === 'function' ? E.v9Tag(duel, { i, attr: a }, w) : null; } catch (_) { return null; } };
      if (v.pHp <= 5 && X && X.v10 && X.can && helps10(v)) put('tip_low', ['.dl.v9open [data-tut="v9-tab-ace"]', 'hand-ace'], { b: X.side === 'B' });
      { const i = CD ? H.findIndex(c => c && c.cnd && c.cnd.fx) : -1; if (i >= 0) put('fresh15', [`.dl .hand .tile[data-i="${i}"] .cnd:not(.cndx)`]); }   // v15：第一次有剛洗好的上台（圈那顆黑底的貼紙）；只有第一次播多 1 星，出掉就沒了，所以排在前面
      if (v.raise == null && v.hint && v.hint.kind === 'none' && B.length) put('tip_mute', ['v9-encs']);   // 他什麼都沒說（第 16 位起）：台上的標籤整排不見、三張封套都掛「可能」
      if (may) put('tip_may', ['.dl .v9s .bk.may']);
      // 這一場他真的偷換過（說一種、出另一種），而且台上真的有一張兩排都沒寫「被剋」可以挑
      if (may && L.some(l => l && l.hk === 'one' && l.hint && l.eAttr !== l.hint) && W.some(w => w && w.tag && w.tagMay && ![w.tag, w.tagMay].some(t => t === 'lose' || t === 'unk'))) put('tip_swap', ['v9-row']);
      // 台上沒有一張寫「剋他」（上排），但有一張換一個屬性就是「剋他」：挑換過去之後下排不是「被剋」、星數最高的那張；每一張換過去都可能反被剋＝這一手先不教（v143 試玩：照著做被唬、扣 7，旁邊明明有兩排都不會被剋的）
      if (v.raise != null && W.some(Boolean) && !W.some(w => w && w.tag === 'win')) {
        let best = null;
        H.forEach((c, i) => { if (c && W[i]) ATTRS.forEach(a => { if (a === W[i].attr || tag(i, a, 'raise') !== 'win') return; const s = starOf(c, a) - (may && tag(i, a, 'may') === 'lose' ? 10 : 0); if (!best || s > best.s) best = { i, a, s }; }); });
        if (best && !(may && tag(best.i, best.a, 'may') === 'lose')) put('tip_alt', [`.dl.v9open .v9o[data-id$="|${best.i}"] [data-tut="v9-alt-${best.a}"]`, `.dl.v9open [data-tut="v9-tab-${best.i}"]`, 'strip:' + best.i], { one: !may });
      }
      // v15 每出一次降一級：這一場第一次降過級（教相剋的那幾則先講；這位客人已經講過一則＝下一位再說）。圈台上出過的那張，沒有＝圈台上第一顆看得到的貼紙
      if (WR15 && !S.tipN && L.some(l => l && l.wear)) { const pl = duel.p.plays || {}, i = H.findIndex(c => c && pl[c.id] > 0); put('wear15', [i >= 0 ? `.dl .hand .tile[data-i="${i}"] .cnd:not(.cndx)` : '', '.dl .hand .tile .cnd:not(.cndx)'].filter(Boolean)); }
      if (v.pool > 0 && L.length) put('tip_pool', ['pool'], { n: H.filter(Boolean).length });
      // 片況（2026-12-24）：台上第一次有快壞的（這場還沒出過、來得及收手的才講；切磋不算磨損＝不講），第 2 位起台上的貼紙第一次不是同一級——各圈那顆貼紙。有片況的卡沒有 worn，下面的 tip_worn 自己就不會送
      if (CD) {
        const st = f => { const i = H.findIndex(c => c && c.cnd && f(c)); return i < 0 ? null : [`.dl .hand .tile[data-i="${i}"] .cnd:not(.cndx)`]; };
        const fa = duel.condOn === true ? st(c => c.cnd.last && (WR15 || !((duel.p.plays || {})[c.id] > 0))) : null, mx = pos >= 2 && new Set(H.map(c => (c && c.cnd && c.cnd.g) || '').filter(Boolean)).size > 1 ? st(c => c.cnd.i > 0) : null;
        if (fa) put('tip_fair', fa);
        if (mx) put('tip_cond', mx);
      }
      { const i = H.findIndex(nearWorn); if (i >= 0) put('tip_worn', [`.dl .hand .tile[data-i="${i}"] .v7c .n`]); }   // 同 chipHTML 畫黃點的條件；圈星數＋黃點那一格（點只有 6 px，圈它會蓋到星數）
      if (v.eAtk > 0 || v.eDef > 0) put('tip_atk', ['e-stat', 'e-stats', 'e-name'], { a: v.eAtk > 0, d: v.eDef > 0 });   // 第 2 位只有品味、後面才兩個都有：外殼分開記，沒講過的那一半第一次遇到再講。第 1 手先講了別的、或他的開場白還沒點掉就出手了＝下一手補
      if (pos >= 2 && may && v.hint && (content.hintAct || []).includes(v.hint.line)) put('tip_tell', ['e-hint']);   // 他做了什麼的那幾句：引擎只在他照實出的那一手用
      if (up && !up.tier && v.hint && E.star(up, v.hint.attr) >= 6) put('tip_six', ['.dl .v9s .bk.up'], { n: E.star(up, v.hint.attr) });   // 他帶的那張 7 星王牌不算（第一次到傳說藏家老闆在店裡講）
      // 蓋著那張可能是哪幾種（公開資訊；掛著「也可能」的那張不會是王牌、也不會是他說的那一色＝引擎 v9HidCands 同一條）：只剩一種就不必講
      const hk = B.findIndex(b => b && b.hid);
      if (hk >= 0) { let D = []; try { D = E.v7HidDist(v) || []; } catch (_) {} const K = ATTRS.filter(a => D.some(h => h && h.a === a && (hk !== v.may || (!h.ace && a !== (v.hint && v.hint.attr))))); if (K.length > 1) put('tip_hid', ['.dl .v9s .bk.hid'], { k: K }); }
      return F;
    }
    // ---------------- v12 D-13／D-15：打到一半舞台上冒的那一句（字在 U9.feel；哪幾句、一趟各一次由外殼管：hooks.egg） ----------------
    //   不擋手、不用點：揭曉停住、小舞台那一段演完才冒，停到你出下一張（或老闆有提示要講）才收；一手最多一句；分出勝負那一手不冒（他有打完那句）。
    //   hooks.egg.can(k, clash, 翻面沒)＝這一趟還沒講過、而且這一手真的是；done(k)＝講了，記下來；turn(n)＝平手那幾句輪到第幾句；busy()＝老闆的提示或等點的泡泡還在。沒給 hooks.egg＝不冒（切磋、教學、試打、?fast=1）
    const artKey = a => String(a || '').toLowerCase().replace(/^the\s+/, '').trim();
    const eggBusy = () => { const g = hooks.egg; try { return !!(g && typeof g.busy === 'function' && g.busy()); } catch (e) { console.error(e); return false; } };
    function quipOf(cl, ee) {
      const g = hooks.egg; if (!V9B || tut || S.auto || !g || typeof g.can !== 'function') return null;
      const pc = cl.pCard || {}, ec = cl.eCard || {}, pS = cl.pStar | 0, eS = cl.eStar | 0, can = k => { try { return !!UF[k] && !!g.can(k, cl, !!ee); } catch (e) { console.error(e); return false; } };
      if (cl.eAttr === 'c' && eS >= 5 && (cl.kind === 'counter' || cl.kind === 'mirrorWin') && can('sale')) return { k: 'sale', id: 'o', t: UF.sale };
      if (enemy.boss && eS >= 7 && can('boss')) return { k: 'boss', id: 'f', t: UF.boss };
      const a1 = artKey(pc.artist);
      if (a1 && a1 === artKey(ec.artist) && pc.id !== ec.id && !/various|合輯|群星/.test(a1) && can('same')) {
        const nm = String(pc.artist);
        return { k: 'same', id: 'f', t: fillT(UF.same, { a: (/^[\x21-\x7e]/.test(nm) ? ' ' : '') + nm }), alt: UF.sameLong || '' };
      }
      const TG = content.v9EggTg; if (TG && (pc.id === TG || ec.id === TG) && can('tg')) return { k: 'tg', id: 'o', t: UF.tg };
      if (cl.kind === 'tie') {                           // 連續第 2 次起（照這一場的紀錄往回數：中途重新整理也接得上）
        const L = Array.isArray(duel.log) ? duel.log : [], T1 = Array.isArray(UF.tie) ? UF.tie : [];
        let run = 0; for (let i = L.length - 1; i >= 0 && L[i] && L[i].kind === 'tie'; i--) run++;
        if (run >= 2) {
          if (pc.id && pc.id === ec.id && UF.tieSame && !S.tieSame && can('tie')) return { k: 'tieSame', id: 'f', t: UF.tieSame };
          if ((S.tieN | 0) < T1.length && can('tie')) return { k: 'tie', id: 'f', t: T1[0], list: T1 };
        }
      }
      if (((cl.pAttr === 'h' && pS >= 5) || (cl.eAttr === 'h' && eS >= 5)) && can('cat')) return { k: 'cat', id: 'o', t: UF.cat };
      return null;
    }
    // 小舞台那一段演完（他頭上的方塊收掉，泡泡才不會疊上去）才冒，最多等 0.7 秒；點得快＝換手那一刻冒。這時已經出了下一張＝這句不講、也不算講過
    function quipAfter(cl, pr, ee) {
      const q = quipOf(cl, ee), at = S.playAt; if (!q) return;
      let done = false; const go = () => { if (done) return; done = true; if (S.playAt === at && !S.destroyed) quipShow(q); };
      if (pr && typeof pr.then === 'function') pr.then(go, go);
      later(go, 700);
    }
    function quipShow(q) {
      if (S.quip || !hasStage('say') || eggBusy()) return;
      const g = hooks.egg; let t = q.t;
      try {
        if (q.list) { t = q.list[(g.turn(q.list.length) | 0) % q.list.length]; S.tieN = (S.tieN | 0) + 1; }
        else if (q.k === 'tieSame') S.tieSame = true; else g.done(q.k);
      } catch (e) { console.error(e); }
      if (!t) return;
      // 頭上的名牌先收：他講話收他的；老闆站中間、泡泡寬，矮的店景條上會被兩邊名牌蓋到，兩邊都收（quipOff 掛回去）
      const tagOff = !S.tagged ? [] : q.id === 'o' ? ['f', 'p'] : ['f']; tagOff.forEach(x => stg('untag', x));
      const tell = x => stg('say', q.id, x, { ms: 0, lift: 7, tone: q.id === 'o' ? 'owner' : null });   // ms 0＝不計時、也不等點（stage.js say）
      let el = tell(t);
      if (q.alt && el && el.offsetHeight > 30) { t = q.alt; el = tell(t); }   // 帶名字的那句一行寫不下（兩行會蓋住他的臉）＝換短的那句
      if (el && el.classList) el.classList.add('v9q');
      if (q.id === 'f') S.fSayEl = el || null;           // 他的名牌要等這句收了才掛回去（say 的 retag）
      S.quip = { id: q.id, k: q.k, t, tagOff, el }; log('quip:' + q.k + ':' + t);
    }
    function quipOff() {
      const q = S.quip; if (!q) return; S.quip = null;
      if (!q.el || q.el.isConnected) stg('say', q.id, null);   // 已經被別句換掉（開打後老闆插話）＝不要把那句一起收掉
      if (q.id === 'f' && S.fSayEl === q.el) S.fSayEl = null;
      if (!S.tagged || S.destroyed) return;
      if (q.tagOff.includes('f') && !(S.fSayEl && S.fSayEl.isConnected)) stg('tag', 'f', enemy.name || '他', 'e', 'L');   // fSayEl 可能還指著早就點掉的開場那句：看它還在不在畫面上
      if (q.tagOff.includes('p')) stg('tag', 'p', '你', 'p', 'R');
    }
    function onEvent(ev) { if (hooks.onEvent) try { hooks.onEvent(ev, duel); } catch (e) { console.error(e); } }
    function setPhase(p) {
      S.phase = p;
      if (p === 'choose') muFar();
      if (S.pk) packClose();
      if (root) root.dataset.phase = p;
      if (tut && typeof tut.onPhase === 'function') try { tut.onPhase(p); } catch (e) { console.error(e); }
      emit('phase', p);
    }
    // v15：上一手你那張播的時候是剛洗好的（這場紀錄最後一筆 fx），重新整理之後拿到的是換回普通的那一份 → 照播的時候的星數給唱片資訊（跟那一列寫的一樣）
    //   v15 每出一次降一級：出過的那張（牌桌上、上一手、紀錄裡）點開＝照它現在的樣子（背包裡那一份），跟封面上的貼紙、背包裡看到的一樣；剛播壞的＝唱片資訊寫「壞了」（cond.js line）
    function nowCard(c) { if (!WR15 || !c) return c; const P = duel.p; for (const a of [P.hand, P.draw, P.disc]) for (const x of a || []) if (x && x.id === c.id) return x; return c; }
    function playedCard(c) { if (WR15) return nowCard(c); const L = (Array.isArray(duel.log) ? duel.log : []).slice(-1)[0]; return CD && L && L.fx && c && L.pId === c.id ? CD.asFresh(c) : c; }
    async function openInfo(card, where, attr) {
      if (!card || S.destroyed || S.held) return;
      if (!gate({ kind: 'info', where })) return;
      emit('info', where);
      const fn = typeof hooks.cardInfo === 'function' ? hooks.cardInfo
        : (window.DipLabCardInfo && typeof window.DipLabCardInfo.open === 'function' ? (c, o) => window.DipLabCardInfo.open(c, o) : null);
      log('info:' + where + ':' + card.id);
      if (!fn) return;
      S.infoOpen++; pauseAnims();
      try { await Promise.resolve(fn(card, { attr: attr || null, from: 'duel:' + where })); } catch (e) { console.error(e); }
      S.infoOpen = Math.max(0, S.infoOpen - 1);
      if (!paused()) resumeAnims();
      if (S.destroyed) return;
      if (tut && typeof tut.gate === 'function') try { tut.gate({ kind: 'close' }); } catch (_) {}
      emit('infoClosed', where);
    }

    // ---------------- 上一手詳情／這場紀錄（11-17；recap.js DipLabRecap；scratchpad v5/recap DESIGN §B §C） ----------------
    //   資料＝引擎的 duel.log（每手多記卡、星、notes…）→ recap.js 組回 clash 形狀 → 本檔 clashText（＝當時浮框的字）。只列已揭曉的手（S.shown）。
    //   面板蓋住整個盤面（舞台留著）；開著＝infoOpen 計數（對決停住、動畫停住），關掉回到原狀（手牌開著的照樣開著、停住的照樣停住）。教學那場不開。
    function recapOn() { return !tutOn() && !!(window.DipLabRecap && typeof window.DipLabRecap.mount === 'function'); }
    function rcCard(id) {
      if (!id) return null;
      const P = (duel && duel.p) || {}, X = (duel && duel.e) || {};
      for (const a of [P.hand, P.draw, P.disc, [P.ace], X.thrown, X.hand, X.pile]) if (Array.isArray(a)) for (const c of a) if (c && c.id === id) return c;
      return (content.cards && content.cards[id]) || null;
    }
    function recapRows() {
      const RC = window.DipLabRecap;
      if (!RC || !duel) return [];
      return RC.rowsOf(duel.log, { T, hints, hintLines: content.hintLines, cardOf: rcCard, pMax: duel.p.max, eMax: duel.e.max, shown: S.shown, U: apexMode() ? apxUI() : undefined, o: CT_O });
    }
    // view：'hand'（k＝第幾手）｜'list'
    function openRecap(view, k) {
      if (!recapOn() || S.destroyed || S.held) return false;
      view = view === 'hand' ? 'hand' : 'list';
      const rows = recapRows();
      if (view === 'hand' && !rows.some(r => r.n === k)) view = 'list';
      if (S.rc) { S.rc.update(rows); S.rc.set(view, k); emit('recap', { open: true, view, k: view === 'hand' ? k : null }); return true; }
      if (S.apxOpen) closeApex();
      if (!els.pop.hidden) els.pop.hidden = true; els.pop.classList.remove('tr9p');
      if (!els.cheat.hidden) setCheat(false);
      S.infoOpen++; pauseAnims();
      S.rc = window.DipLabRecap.mount(root, {
        rows, view, k, cls: V9B ? 'v9' : '', max: (S.v && S.v.maxRounds) || (E.CFG && E.CFG.maxRounds) || 6, T,
        onCard: (side, r) => {                           // 面板裡點封面＝唱片資訊（where recap-e／recap-p）；關掉回到面板
          const d = r && r[side]; if (!d || !d.card || S.rcInfo) return;
          S.rcInfo = true;
          const dc = side === 'p' && r.fx && CD && !WR15 ? CD.asFresh(d.card) : d.card;   // v15：那一手播的時候是剛洗好的＝星數跟那一列寫的一樣
          Promise.resolve(openInfo(dc, 'recap-' + side, d.attr)).then(() => { S.rcInfo = false; }, () => { S.rcInfo = false; });
        },
        onClose: () => { S.rc = null; S.infoOpen = Math.max(0, S.infoOpen - 1); if (!paused()) resumeAnims(); log('recap:close'); emit('recapClosed'); },
      });
      log('recap:' + view + (view === 'hand' ? ':' + k : ''));
      emit('recap', { open: true, view, k: view === 'hand' ? k : null });
      return true;
    }
    function closeRecap() { if (!S.rc) return false; S.rc.close(); return true; }

    // ---------------- DOM skeleton（§2.5.1 的樹） ----------------
    const root = document.createElement('div');
    root.className = 'dl';
    if (V7) root.classList.add('v7');
    if (REST) root.classList.add('v7r');
    if (V9B) root.classList.add('v9b');
    root.dataset.phase = 'choose';
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', '品味生死鬥');
    root.innerHTML = `
      <section class="dl-e" data-tut="e-hud">
        <div class="nmrow"><b class="nm" data-tut="e-name"></b><span class="ttl" data-tut="e-title" hidden></span>
          <div class="rec" data-tut="e-rec"><div class="pile" data-tut="e-pile"><span class="bars"></span><small></small></div></div><span class="st" data-tut="e-stats"></span><span class="sp"></span>
          <span class="hpn" data-tut="e-hp"><span>${esc(T('hp'))}</span><b class="num key"></b></span></div>
        <div class="hp"><i class="lost"></i><i class="fill"></i>${V9B ? '<i class="v9pk e" hidden></i><b class="v9pn e" data-tut="v9-pn-e" hidden></b>' : ''}</div>
      </section>
      <section class="dl-t" data-tut="table">
        <div class="lastplay" data-tut="lastplay" hidden></div>${V9B ? '<div class="v9s" data-tut="v9-backs" role="group" hidden></div>' : ''}
        <div class="slot e" data-tut="slot-e"></div>
        <div class="slot p" data-tut="slot-p"></div>
        <div class="tcol"><div class="rounds num" data-tut="rounds"></div><div class="tri" data-tut="tri" role="button" aria-expanded="false"></div></div>
        <div class="trileg" data-tut="trileg" hidden></div>
        <div class="hint" data-tut="e-hint">${tuneDot()}<span class="lb">${esc(T('hintLabel'))}</span><span class="tx"></span></div>
        <div class="callout" data-tut="result" aria-live="polite"><div class="l1"></div><div class="l2"></div>${V9B ? '<div class="v9sd" hidden></div><div class="v9r3"><div class="l3"></div><div class="l4" aria-hidden="true"></div></div>' : '<div class="l3"></div><div class="l4" aria-hidden="true"></div>'}</div>
        <div class="lastline" data-tut="lastline"></div>
        <div class="cheat" data-tut="cheat" hidden></div>
      </section>
      <section class="dl-p" data-tut="p-hud">
        <div class="nmrow"><b>你</b><span class="relics" data-tut="relics"></span><span class="st" data-tut="p-stats"></span><span class="sp"></span>${V9B ? '<span class="v9z" data-tut="v9-zero" role="status"></span>' : ''}
          <span class="hpn" data-tut="p-hp"><span>${esc(T('hp'))}</span><b class="num key"></b></span></div>
        <div class="hp"><i class="lost"></i><i class="fill"></i>${V9B ? '<i class="v9pk p" hidden></i><b class="v9pn p" data-tut="v9-pn-p" hidden></b>' : ''}</div>
        <div class="hand" data-tut="hand" role="group" aria-label="你台上的唱片（點一張專輯）"><div class="tiles"></div><div class="pop" data-tut="pop" role="group" aria-label="選一個屬性出" hidden></div></div>
      </section>${V9B ? '<div class="v9o" data-tut="v9-open" role="group" hidden></div>' : ''}
      <div class="dl-pop" role="status" hidden></div>
      <div class="kost" aria-hidden="true"></div>
      <div class="dl-fx" aria-hidden="true"></div>`;
    panel.innerHTML = '';
    panel.appendChild(root);
    const $ = s => root.querySelector(s);
    const els = {
      e: $('.dl-e'), enm: $('.dl-e .nm'), ettl: $('.dl-e .ttl'), ehpn: $('.dl-e .hpn .num'), ehp: $('.dl-e .hp'), est: $('.dl-e .st'), pst: $('.dl-p .st'),
      hint: $('.hint'), htx: $('.hint .tx'), rec: $('.rec'), bars: $('.pile .bars'), pileTx: $('.pile small'),
      table: $('.dl-t'), se: $('.slot.e'), sp: $('.slot.p'), tri: $('.tri'), rounds: $('.rounds'), call: $('.callout'), last: $('.lastline'), lp: $('.lastplay'), cheat: $('.cheat'), leg: $('.trileg'),
      p: $('.dl-p'), relics: $('.relics'), phpn: $('.dl-p .hpn .num'), php: $('.dl-p .hp'),
      hand: $('.hand'), tiles: $('.hand .tiles'), abpop: $('.hand .pop'), tcol: $('.tcol'),
      pop: $('.dl-pop'), kost: $('.kost'), fx: $('.dl-fx'), v9s: $('.v9s'), v9o: $('.v9o'), v9z: $('.dl-p .v9z'), epk: $('.dl-e .v9pk'), ppk: $('.dl-p .v9pk'), epn: $('.dl-e .v9pn'), ppn: $('.dl-p .v9pn'),
    };
    // 封面載入失敗：遠端（打開的大圖先退回小圖）→ 本機（有的話，data-fb2）→ 文字
    root.addEventListener('error', ev => {
      const t = ev.target; if (!t || t.tagName !== 'IMG') return;
      if (t.dataset.fb && t.src !== t.dataset.fb) { const fb = t.dataset.fb, f2 = t.dataset.fb2; if (f2) { t.dataset.fb = f2; t.removeAttribute('data-fb2'); } else t.removeAttribute('data-fb'); t.src = fb; return; }
      const d = document.createElement('span'); d.className = 'cv noimg'; const s = document.createElement('span'); s.textContent = (t.alt || '').replace(/^.*《|》$/g, ''); d.appendChild(s);
      t.replaceWith(d);
    }, true);

    // ---------------- helpers ----------------
    const pct = (x, m) => Math.max(0, Math.min(100, (x / (m || 1)) * 100));
    function setHp(bar, numEl, hp, max, animate) {
      const fill = bar.querySelector('.fill'), lost = bar.querySelector('.lost');
      const w = pct(Math.max(0, hp), max);
      numEl.textContent = `${Math.max(0, hp)}/${max}`;
      if (!animate) { fill.style.transition = 'none'; lost.style.transition = 'none'; fill.style.width = w + '%'; lost.style.width = w + '%'; void fill.offsetWidth; fill.style.transition = ''; lost.style.transition = ''; return; }
      const dur = Math.round(500 / S.speed);
      fill.style.transitionDuration = dur + 'ms';
      const old = parseFloat(fill.style.width) || 0;
      if (w < old) { lost.style.transition = 'none'; lost.style.width = old + '%'; void lost.offsetWidth; lost.style.transition = ''; fill.style.width = w + '%'; later(() => { lost.style.transitionDuration = dur + 'ms'; lost.style.width = w + '%'; }, dur + 250); }
      else { fill.style.width = w + '%'; lost.style.width = w + '%'; }
    }
    // 數字旁的小飄字（不吃點擊）：聲望數字正下方（蓋在聲望條上、右緣對齊數字）往下飄——不再放在數字左邊，那裡是品／底小籤（審查 #17）
    function floatAt(el, text, cls) {
      if (!el || !text || S.destroyed) return;
      const a0 = (el.closest && el.closest('.hpn')) || el, r = a0.getBoundingClientRect(), rr = root.getBoundingClientRect();
      if (!r.width) return;
      const d = document.createElement('span'); d.className = 'fl ' + (cls || ''); d.textContent = text;
      els.fx.appendChild(d);
      // 新牌桌你那一列：從聲望數字上緣往上飄（修正・不擋路 4：你那一列在畫面最底下，往下飄會被下緣切掉一半）；
      // 他那一列在盤面最上面，往上飄會被盤面上緣切掉（打中他的「−5」整個看不到），照舊往下；舊牌桌兩邊都往下
      const up = V9B && els.p.contains(el), k = up ? -1 : 1;
      d.style.left = Math.round(r.right - rr.left) + 'px'; d.style.top = Math.round(up ? r.top - rr.top - (d.offsetHeight || 19) + 2 : r.bottom - rr.top - 2) + 'px';
      const kf = rm() ? [{ opacity: 0, transform: 'translate(-100%,0)' }, { opacity: 1, transform: 'translate(-100%,0)', offset: .2 }, { opacity: 1, transform: 'translate(-100%,0)', offset: .8 }, { opacity: 0, transform: 'translate(-100%,0)' }]
        : [{ transform: `translate(-100%,${-4 * k}px)`, opacity: 0 }, { transform: `translate(-100%,${2 * k}px)`, opacity: 1, offset: .2 }, { transform: `translate(-100%,${5 * k}px)`, opacity: 1, offset: .75 }, { transform: `translate(-100%,${8 * k}px)`, opacity: 0 }];
      d.style.transform = 'translate(-100%,0)';
      const a = A(d, kf, { duration: 1300, easing: 'ease-out', fill: 'forwards' });
      const rmv = () => d.remove(); if (a) a.finished.then(rmv, rmv); else later(rmv, 1300);
    }
    // 手牌的一格：i＝0..2 或 'ace'。王牌用過了仍留在王牌格（變淡、寫「用過」）
    const cardOf = (v, i) => i === 'ace' ? (v.aceCard || v.ace || null) : (v.hand || [])[i] || null;
    const aceLive = v => !!(v.ace && !v.aceUsed);
    const aceAx = v => v.aceAxis || aceAxisOf(v.aceCard || v.ace);
    function actOf(sel) { return sel.i === 'ace' ? { ace: true, attr: aceAx(S.v) } : sel.j != null ? { i: sel.i, attr: sel.attr, j: sel.j } : { i: sel.i, attr: sel.attr }; }
    function legal(sel) {
      if (!sel) return false;
      try { return !!E.isLegal(duel, actOf(sel)); } catch (_) { return false; }
    }
    function idxOfCard(v, id) {
      const k = (v.hand || []).findIndex(c => c && c.id === id);
      if (k >= 0) return k;
      const ac = v.aceCard || v.ace;
      return ac && ac.id === id ? 'ace' : null;
    }

    // ---------------- render: 他的一塊 ----------------
    function hintText(v) { const x = hintOf(hints, v.hint, content.hintLines || null); return x ? x.text : ''; }
    // 品味／底氣小籤（無限試煉；大於 0 才有）：「品 2」「底 1」
    const TU = (content.trial && content.trial.ui) || {};
    //   讀屏念全名（品味 2／底氣 1；審查 #11）
    // 第 I 波 I-3b：這場喝著熱美式／高粱（view.drink；品味／底氣已經算進品、底兩籤）＝兩籤後面一個小杯子；高粱「第一次被剋多扣」還沒扣＝杯子右上一個紅點
    function drinkHTML(v) {
      const d = v && v.drink; if (!d) return '';
      const MK = window.DipPropsO && window.DipPropsO.MK_ICON, rows = MK && MK[d.kind], N = ((((content.waveC || {}).ui) || {}).drinkNames || {})[d.kind] || '';
      let h = ''; try { h = rows && typeof window.pixArtHTML === 'function' ? window.pixArtHTML(rows, 14, 'dk') : ''; } catch (_) {}
      return h ? `<span class="sk${d.pen ? ' pen' : ''}" data-st="drink" role="img" aria-label="${esc(N)}">${h}</span>` : '';
    }
    // 天賦樹（2026-12-30）：你那一列的小牌子，一派一顆（主修在前、副修在後）。硬蕊＝爆音幾倍、現在再多扣幾；經典＝少扣幾（出過一次經典才亮）；冷門＝存著幾次不算（沒存＝虛線）。
    //   點一下＝那一派這一趟點了哪些（hooks.trInfo）。沒有樹的場一顆都沒有
    const TR9_K = { heresy: 'h', hall: 'c', pearl: 'o' };
    function trChips(v) {
      const T = TR && v && v.tr, H = (Tr9().hit || {}).chip; if (!T || !H) return '';
      const one = (a, t, on) => `<span class="s9 ${a}${on ? '' : ' off'}" data-st="tr${a}" role="button" aria-label="${esc(t)}">${esc(t)}</span>`;
      const tx = a => {
        if (a === 'h' && T.h) { const m = (T.h.ramp | 0) + (T.h.pent | 0); return one(a, fillU(m ? H.boomUp : H.boom, { n: T.h.mul, m }), true); }
        if (a === 'c' && T.c) return one(a, fillU(H.cut, { n: T.c.cut || T.c.base }), T.c.cut > 0);
        if (a === 'o' && T.o) return T.o.dead && !(T.o.s > 0) ? '' : one(a, fillU(T.o.s > 0 ? H.save : H.save0, { n: T.o.s | 0 }), T.o.s > 0);
        return '';
      };
      return [T.f, T.sub].map(f => (TR9_K[f] ? tx(TR9_K[f]) : '')).join('');
    }
    // 名盤接下來好幾手都有效的那幾張（view().apex.ax）、打贏要還的聲望（apex.loan）：金色的一顆，跟天賦樹那幾顆排在一起。點一下＝這張名盤做什麼
    function axChips(v) {
      const X = apx9() && v && !v.over ? v.apex : null, H = U10.ax || {}; if (!X) return '';
      const one = t => (t ? `<span class="s9 g" data-st="axx" role="button" aria-label="${esc(t)}">${esc(t)}</span>` : ''), A = X.ax;
      return (A && H[A.op] ? one(fillU(H[A.op], { n: A.n, k: A.left, x: ZH[A.a] || '' })) : '') + (X.loan > 0 ? one(fillU(H.loan, { n: X.loan })) : '');
    }
    const pstHTML = v => trChips(v) + axChips(v) + statsHTML(v.pAtk, v.pDef) + drinkHTML(v);
    // 這一手用到（存到）哪一派的：那顆換成打完的樣子、跳一下
    function trPulse(cl, v1) {
      if (!els.pst || (!TR && !apx9())) return;
      const t = cl.tr || {}, X = t.x || {}, hot = new Set();
      if (cl.ax && (cl.ax.d > 0 || cl.ax.end)) hot.add('x');
      if (t.boom || t.echo || X.full) hot.add('h');
      if (t.cut || t.heal || t.more || X.long || X.mix) hot.add('c');
      if (t.dodge || t.save || t.dig || t.flip || X.two) hot.add('o');
      const was = [...els.pst.querySelectorAll('.s9')].map(e => e.textContent).join('|');
      els.pst.innerHTML = pstHTML(v1);
      const now = [...els.pst.querySelectorAll('.s9')]; if (!hot.size && now.map(e => e.textContent).join('|') === was) return;
      if (!rm()) now.forEach(e => { if (hot.has(e.dataset.st.slice(2))) A(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }); });
    }
    // 封面上的章：爆音、唱反調蓋在他那張；不算蓋在你那張（跟「他唬你！」同一種章，顏色跟著那一派）。下一手重畫就沒了
    function trStamp(cl) {
      const t = cl.tr, B = (Tr9().hit || {}).big; if (!TR || !t || !B) return;
      const k = t.flip ? 'flip' : t.boom ? 'boom' : t.dodge ? 'dodge' : ''; if (!B[k]) return;
      const slot = k === 'dodge' ? els.sp : els.se, cv = slot && slot.querySelector('.cvw'); if (!cv) return;
      const b = document.createElement('span'); b.className = 'v9stamp tr9 ' + (k === 'boom' ? 'h' : 'o'); b.dataset.tut = 'tr-stamp'; b.setAttribute('role', 'status'); b.textContent = B[k];
      const r = cv.getBoundingClientRect(), q = slot.getBoundingClientRect(); b.style.left = Math.round(r.left - q.left + r.width / 2) + 'px'; b.style.top = Math.round(r.top - q.top + r.height * .6) + 'px'; slot.appendChild(b);   // 掛在格子上、不掛在封面裡：輸的那張會變暗，章不跟著暗
      say9(k === 'boom' ? 'boom' : 'whiff');
      if (!rm()) A(b, [{ transform: 'translate(-50%,-50%) rotate(-9deg) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-9deg) scale(.92)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%) rotate(-9deg) scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.7,.3,1)' });
      log('tr9:' + k);
    }
    // 餘音：上一位扣過頭的，這一位開場先扣（第 1 手；跟配件的開場效果同一種寫法：數字浮在他的聲望旁、第一手的結果框寫一行）
    function trStart(v) {
      const n = v && v.tr && v.tr.start ? v.tr.start.over | 0 : 0, H = Tr9().hit; if (!(n > 0) || S.trDone || !H) return;
      S.trDone = true; S.g2Notes = [fillU(H.start, { n })].concat(S.g2Notes || []);
      later(() => { if (S.destroyed) return; floatAt(els.ehpn, '−' + n, 'g'); if (!rm()) A(els.ehp, [{ filter: 'none' }, { filter: 'drop-shadow(0 0 3px rgba(193,22,40,.9))', offset: .35 }, { filter: 'none' }], { duration: 700 }); log('tr9:start:' + n); }, 620 / S.speed);
    }
    function statsHTML(a, d) {
      const tag = (k, n, t, full) => n > 0 ? `<span class="s${k}" data-st="${k}" role="img" aria-label="${esc(String(full || t || '').replace('{n}', n))}">${esc(String(t || '').replace('{n}', n))}</span>` : '';
      return tag('a', a | 0, TU.atkShort, TU.atk) + tag('d', d | 0, TU.defShort, TU.def);
    }
    // 名字列放不下（360 寬、七個字的名字＋品／底兩籤；審查 #8）：先收「他還有 N 張」的字（條留著）→ 再收「聲望」兩字、名字可以省略號；聲望數字永遠在畫面裡
    function fitRow(sec) {
      const nm = sec && sec.querySelector('.nmrow'); if (!nm || !nm.clientWidth) return;
      nm.classList.remove('tight', 'tight2');
      if (nm.scrollWidth > nm.clientWidth + 1) { nm.classList.add('tight'); if (nm.scrollWidth > nm.clientWidth + 1) nm.classList.add('tight2'); }
    }
    function renderE(v, opt) {
      opt = opt || {};
      els.enm.textContent = enemy.name || v.eName || '';
      // 稱號（第 A 波 3；view.eTitle：藏家、跟名字一樣、序章＝null）：名字旁一塊小名牌，寫成「○○級」（C.trial.ui.titleFmt；稱號多半是別的客人的名字，審查 A-6）
      const tf = ((content.trial || {}).ui || {}).titleFmt;
      if (V7) { els.ettl.textContent = ''; els.ettl.hidden = true; els.est.innerHTML = V9B ? statsHTML(v.eAtk, v.eDef) : ''; nameBtn(v); }   // v7：稱號籤、品底小籤收進點名字的小框；v12 D-7：新牌桌照你那邊的樣式掛回名字旁邊（有才掛）
      else {
      els.ettl.textContent = v.eTitle ? (tf ? String(tf).replace('{t}', v.eTitle) : v.eTitle) : ''; els.ettl.hidden = !v.eTitle;
      els.est.innerHTML = statsHTML(v.eAtk, v.eDef);
      }
      if (V9B) els.est.dataset.tut = els.est.firstChild ? 'e-stat' : 'e-stats';   // v12 D-7：老闆第一次講品味／底氣要圈這裡（沒有小籤＝找不到，圈他的名字）
      if (!opt.keepHp) setHp(els.ehp, els.ehpn, v.eHp, v.eMax, false);
      renderHint(v);
      renderRec(v);
      fitRow(els.e);
    }
    // ---- v7：點他名字的小框（PLAN 裁定 26）。稱號（金字）一行、品味／底氣一行；往上開、掛 body（舞台橫條不在 .dl 裡，position:fixed）；點任何地方關掉。
    //   沒有東西可寫（沒有稱號、品味與底氣都是 0）＝不放鈕、名字後面也沒有「▾」
    function namePopLines(v) {
      const out = [], tf = ((content.trial || {}).ui || {}).titleFmt, st = [];
      const tl = apx9() && content.flow ? ((content.trial || {}).ui || {}).titleLine : null, t0 = v && v.eTitle ? (tf ? String(tf).replace('{t}', v.eTitle) : v.eTitle) : '';   // v143 S-07（新牌桌）：「稱號：文青同好級」，跟同名的客人分開
      if (t0) out.push({ t: tl ? String(tl).replace('{t}', t0) : t0, gold: true });
      if (v && (v.eAtk | 0) > 0 && U7.eTaste) st.push(fillU(U7.eTaste, { n: v.eAtk | 0 }));
      if (v && (v.eDef | 0) > 0 && U7.eGrit) st.push(fillU(U7.eGrit, { n: v.eDef | 0 }));
      if (st.length) out.push({ t: st.join('・') });
      return out;
    }
    function nameBtn(v) {
      const on = namePopLines(v).length > 0; let b = els.e.querySelector('.v7nb');
      root.classList.toggle('v7pop', on);
      if (!on) { if (b) b.remove(); closeNamePop(); return; }
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'v7nb'; b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); els.e.appendChild(b); }
      b.setAttribute('aria-label', els.enm.textContent || '');
    }
    function closeNamePop() {
      if (!S.np) return false;
      try { S.np.remove(); } catch (_) {}
      S.np = null;
      const b = els.e.querySelector('.v7nb'); if (b) b.setAttribute('aria-expanded', 'false');
      return true;
    }
    function namePop() {
      if (S.np) return closeNamePop();
      const L = namePopLines(S.v); if (!L.length) return false;
      const rr = root.getBoundingClientRect(), nb = els.enm.getBoundingClientRect();
      const p = document.createElement('div'); p.className = 'v7np'; p.setAttribute('role', 'status');
      p.innerHTML = L.map(x => (x.gold ? `<b>${esc(x.t)}</b>` : esc(x.t))).join('<br>');
      p.style.left = Math.round(rr.left + 10) + 'px'; p.style.maxWidth = Math.max(120, Math.round(rr.width - 20)) + 'px';
      p.style.bottom = Math.round(window.innerHeight - nb.top + 7) + 'px';   // 下緣＝名字上緣往上 7px（箭頭 5px＋2px 縫）
      document.body.appendChild(p); S.np = p;
      const b = els.e.querySelector('.v7nb'); if (b) b.setAttribute('aria-expanded', 'true');
      log('v7:namepop');
      return true;
    }
    // ---- v12 D-7：點「品 n」「底 n」＝它自己那一句（C.v9.duel.ui.stat）。他的＝往上開在舞台上（跟點名字的小框同一種），你的＝開在小籤上面（跟點配件的小框同一種）；點任何地方關掉
    // 點天賦那顆：這一趟這一派點了哪些（ui.js hooks.trInfo 組字）
    function trTap(x) {
      const f = Object.keys(TR9_K).find(k => 'tr' + TR9_K[k] === x.dataset.st), h = f && typeof hooks.trInfo === 'function' ? hooks.trInfo(f) : ''; if (!h) return false;
      const br = x.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.innerHTML = h; els.pop.classList.add('tr9p'); els.pop.hidden = false;
      els.pop.style.left = Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left - 8)) + 'px';
      els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
      popHold(6000); log('tr9:info:' + f); return true;
    }
    // 點名盤那一顆：這張名盤做什麼（跟打開它看到的同一句）
    function axTap(x) {
      const c = S.v && S.v.aceCard, X = S.v && S.v.apex; if (!c || !X) return false;
      const br = x.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.innerHTML = `<b>${esc(T('aceWord'))}《${esc(alb9(c))}》</b>${esc(X.text || '')}`; els.pop.classList.add('tr9p'); els.pop.hidden = false;
      els.pop.style.left = Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left - 8)) + 'px';
      els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
      popHold(4000); log('ax:info'); return true;
    }
    function statTap(x) {
      if (/^tr/.test(x.dataset.st)) return trTap(x);
      if (x.dataset.st === 'axx') return axTap(x);
      const k = x.dataset.st, mine = els.p.contains(x), v = S.v || {}, n = (mine ? (k === 'a' ? v.pAtk : v.pDef) : (k === 'a' ? v.eAtk : v.eDef)) | 0;
      const t = fillU((U9.stat || {})[(mine ? '' : 'e') + (k === 'a' ? (mine ? 'atk' : 'Atk') : (mine ? 'def' : 'Def'))] || '', { n });
      if (!V9B || !t || n <= 0 || (k !== 'a' && k !== 'd')) return false;
      const br = x.getBoundingClientRect(), rr = root.getBoundingClientRect();
      if (mine) {
        const m = t.split('：');
        els.pop.innerHTML = m.length > 1 ? `<b>${esc(m[0])}</b>${esc(m.slice(1).join('：'))}` : esc(t);
        els.pop.hidden = false;
        els.pop.style.left = Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left - 8)) + 'px';
        els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
        popHold(2600);
      } else {
        const same = S.np && S.np.dataset.st === k;
        closeNamePop();
        if (same) return true;
        const p = document.createElement('div'); p.className = 'v7np v9st'; p.dataset.st = k; p.setAttribute('role', 'status'); p.textContent = t;
        p.style.bottom = Math.round(window.innerHeight - br.top + 7) + 'px';
        document.body.appendChild(p); S.np = p;
        const c = br.left + br.width / 2, l = Math.max(rr.left + 10, Math.min(rr.right - 10 - p.offsetWidth, c - 23));   // 尖角對準那顆小籤
        p.style.left = Math.round(l) + 'px'; p.style.setProperty('--ax', Math.round(c - l - 5) + 'px');
      }
      log('v9:stat:' + (mine ? 'p' : 'e') + k);
      return true;
    }
    // ---- v7：他那格的色背（PLAN §1-a、b、f、g；裁定 3、4、5、34、35）。三欄固定的直立封套，最上面一塊屬性色寫全名、最下面放詞；
    //   手上不到三張＝從最右邊開始虛線空位（三欄位置不動）；封色那一手被封的那一色變淡＋斜線＋「封住」；碳纖維刷開場拿掉的那張＝最右邊 26px 虛線框（只有第 1 手）。
    //   只讀公開欄位：view().eBacks（照 經典→冷門→硬蕊 排、不照他的手牌位置）、eSeal、g2Start；不讀他這手出哪張
    const BK_GAP = 3, BK_PAD = 3, BK_CUT = 26;
    function cutBacksOf(v) {
      const out = []; if (!v || (v.n | 0) > 1) return out;
      (Array.isArray(v.g2Start) ? v.g2Start : []).forEach(x => { if (x && Array.isArray(x.backs)) x.backs.forEach(a => { if (ZH[a]) out.push(a); }); });
      return out.slice(0, 2);
    }
    // 蓋一張（店主 12-10 試玩回饋七；C.v7.backs.hide）：他剛拿的那張＝view().eBacks 最後一格 {hid:true}（引擎不給顏色）→ 深色封套＋「？」，整格沒有 data-a、沒有屬性色的 class、讀屏只念「蓋著」。
    //   下一手它翻開（那一格多 rev）：那一欄演一次短的翻面（FLIP_MS；先是深色那一面轉走、再轉出顏色）。減少動態＝直接換。同一手重畫用負的 delay 接著演，演完就不再加
    const FLIP_MS = 360;
    function flipOf(v) {
      if (!v.eBacks.some(b => b && b.rev) || rm()) return null;
      if (!S.flip || S.flip.n !== v.n) S.flip = { n: v.n, t: performance.now() };
      const dt = Math.max(0, Math.round(performance.now() - S.flip.t));
      return dt < FLIP_MS ? dt : null;
    }
    function backsHTML(v) {
      const list = v.eBacks.slice(0, 3), seal = v.eSeal || null, cuts = cutBacksOf(v), fl = flipOf(v), qm = esc(U7.backHidMark || '');
      const one = (b, k) => {
        if (b.hid) return `<span class="bk hid" data-k="${k}"><span class="sq"><b class="q" aria-hidden="true">${qm}</b></span><span class="wd"></span></span>`;
        const sealed = !!seal && b.a === seal, flip = !!b.rev && fl != null;
        return `<span class="bk${b.ace ? ' ace' + (A10() ? ' s7' : '') : ''}${sealed ? ' seal' : ''}${flip ? ' flip' : ''}" data-a="${b.a}" data-k="${k}"${flip ? ` style="--fd:-${fl}ms"` : ''}><span class="sq">${b.ace ? `<span class="at">${esc(backAceT(U7))}</span>` : ''}<span class="nm">${ZH[b.a]}</span></span>`
          + `${flip ? `<span class="fq" aria-hidden="true"><b class="q">${qm}</b></span>` : ''}${sealed ? '<span class="sl" aria-hidden="true"></span>' : ''}<span class="wd"></span></span>`;
      };
      const aria = fillU(U7.backsAria || '{list}', { list: list.map(b => (b.hid ? (U7.backHid || '') : (b.ace ? backAceT(U7) : '') + ZH[b.a] + (seal && b.a === seal ? '（' + (U7.backSeal || '') + '）' : ''))).join('、') });
      // 老闆第一次講色背那句（畫面第四段 k；ui.js v7BacksSay）：金框閃三下後留著，丟第一手才收。重畫時用負的 delay 接著閃，不從頭來
      const pt = S.ptBacks ? ` pt" style="--ptd:-${Math.max(0, Math.round(performance.now() - S.ptBacks))}ms` : '';
      return `<span class="v7bk${pt}" data-tut="e-sleeve" role="group" aria-label="${esc(aria)}" data-cut="${cuts.length}">` + list.map(one).join('')
        + '<span class="bk none" aria-hidden="true"></span>'.repeat(Math.max(0, 3 - list.length))
        + cuts.map(a => `<span class="bk cut" data-a="${a}"><span class="nm">${ZH[a]}</span><span class="wd">${esc(U7.backCut || '')}</span></span>`).join('')
        + (U7.backCap ? `<span class="cap" aria-hidden="true">${esc(U7.backCap)}</span>` : '') + '</span>';   // 說明字「他出這張，你會」：打開一張牌、底下有詞時才亮（renderBackWords 加 .look）
    }
    // 欄寬＝floor((格寬 − 2×3 − 2×3 − 拿掉那幾條) / 3)、欄高＝格高 − 12；字級跟著欄寬走（裁定 5；最小 11px）。牌桌封面的邊長換了（第 2 手起小列長出來）就重算
    function sizeBacks() {
      const bk = els.se.querySelector('.v7bk'); if (!bk) return;
      const scv = (S.lay && S.lay.scv) || els.se.offsetWidth || 0; if (!scv) return;
      const nCut = +bk.dataset.cut || 0, s = Math.max(20, Math.floor((scv - BK_PAD * 2 - BK_GAP * 2 - nCut * (BK_CUT + BK_GAP)) / 3)), h = Math.max(s + 20, scv - 12);
      bk.style.setProperty('--bks', s + 'px'); bk.style.setProperty('--bkh', h + 'px');
      bk.style.setProperty('--bkf', (s >= 50 ? 14 : s >= 44 ? 13 : s >= 34 ? 12 : 11) + 'px');
      bk.style.setProperty('--bwf', (s >= 44 ? 13 : s >= 38 ? 12 : 11) + 'px');
      bk.classList.toggle('tight', s < 38);
    }
    // 每張色背底下的詞（打開一張牌才有；只跟著那張的主打色＝最大那顆屬性鈕）。顏色只代表「這張出下去對你的結果」：g 綠＝他被扣、r 紅＝你被扣、沒有＝灰（還不一定或平手）；字講原因。
    //   算法＝engine.backLook（那一色還沒丟、沒被拿掉的每一張各套一次 preview；王牌與一般牌分開）。封色那一手被封的那一色：不管開哪張、沒開也寫「封住」。
    //   王牌是輔助牌（不比星）：打開它不寫詞
    //   蓋著的那一格（b.hid）：打開一張牌時寫「？」（灰；engine.backLook 回 hid＝不知道），沒開牌不寫
    function backWord(b, v) {
      if (!b.hid && v.eSeal && b.a === v.eSeal) return { t: U7.backSeal || '', k: '' };
      const sel = S.sel; if (!sel || S.busy) return null;
      if (sel.i === 'ace' && v.apex) return null;
      const c = cardOf(v, sel.i); if (!c) return null;
      const act = sel.i === 'ace' ? { ace: true } : { i: sel.i, attr: topOf(c) };
      let L = null; try { L = E.backLook(duel, act, b.hid ? { hid: true } : { a: b.a, ace: !!b.ace }); } catch (e) { console.error(e); }
      if (L && L.hid) return { t: U7.backHidMark || '', k: '' };
      if (!L || !L.of) return null;
      const allG = L.good === L.of, allB = L.bad === L.of;
      if (L.rel === 'beat') return allG ? { t: fillU(U7.backHit, { n: L.minE }), k: 'g' } : allB ? { t: U7.backMiss, k: 'r' } : { t: U7.backMaybe, k: '' };
      if (L.rel === 'lose') return L.bad > 0 ? { t: U7.backLose, k: 'r' } : { t: U7.backHold, k: allG ? 'g' : '' };
      return allG ? { t: U7.backSameWin, k: 'g' } : allB ? { t: U7.backSameLose, k: 'r' } : { t: U7.backSame, k: '' };
    }
    function renderBackWords() {
      const v = S.v; if (!V7 || !v || !Array.isArray(v.eBacks)) return;
      let look = false;                                  // 打開了一張牌、色背底下有結果的詞（只有「封住」不算）：上面多一行說明字「他出這張，你會」
      els.se.querySelectorAll('.v7bk .bk[data-k]').forEach(el => {
        const b = v.eBacks[+el.dataset.k], wd = el.querySelector('.wd'); if (!b || !wd) return;
        const w = backWord(b, v), t = w ? String(w.t || '') : '';
        if (wd.textContent !== t) wd.textContent = t;
        wd.className = 'wd' + (w && w.k ? ' ' + w.k : '');
        if (t && S.sel && !S.busy && t !== (U7.backSeal || '')) look = true;
      });
      const bk7 = els.se.querySelector('.v7bk');
      if (bk7) bk7.classList.toggle('look', look && !!U7.backCap);
      if (look) { hint('tip_v7look', ['e-sleeve']); hint('tip_v7tone', ['e-sleeve']); }   // 第一次看到那一行詞：老闆講它在說什麼、紅綠是什麼（一次性）
    }
    // 他那句話太長、中間又沒有標點（「他把一張燙金的精選輯擺上檯面。」）：360 寬原本從最後一個字斷，句號自己掉到第二行。
    //   先給它幾個好斷的地方（「的」後面、「那、永遠、從沒」前面；都沒有＝倒數第三個字）。一行放得下就不會斷，字也沒變
    function softTx(el, tx) {
      el.textContent = tx; const m = V9B && /^(「?)([^，。？！、；：…]{13,})([。？！…]*」?)$/.exec(tx || ''); if (!m) return;
      const s = m[2], at = [], ok = i => i >= 4 && s.length - i >= 3; let q, re = /的|(?=那|永遠|從沒|從來)/g;
      while ((q = re.exec(s))) { const i = q.index + q[0].length; if (ok(i) && at.indexOf(i) < 0) at.push(i); if (!q[0]) re.lastIndex++; }
      if (!at.length) at.push(s.length - 3);
      el.textContent = m[1] + s.slice(0, at[0]);
      at.forEach((i, k) => { el.appendChild(document.createElement('wbr')); el.appendChild(document.createTextNode(s.slice(i, at[k + 1]) + (k === at.length - 1 ? m[3] : ''))); });
    }
    // 打完了（v.over）：引擎不再給提示 → 留著最後一手那句、變淡（不留一個空框）
    function renderHint(v) {
      const tx = v.over ? '' : hintText(v);
      if (tx || !v.over) softTx(els.htx, tx);
      els.hint.classList.toggle('empty', !tx && !(v.over && els.htx.textContent));
      els.hint.classList.toggle('done', !!v.over);
      if (v.apex) { renderStamp(v); renderSeal(v); }
      if (T18 || apx9()) {   // v18 附歌詞本：抽上台那一手看得出他有沒有騙人；名盤「正負號」：接下來幾手，他說完就標是真是假（兩個都有＝寫名盤那個）
        let y = els.hint.querySelector('.ly18'); const M9 = !v.over && apx9() && v.real != null && v.apexReveal ? { lie: v.apexReveal === 'bluff' } : null, Y = M9 || (T18 && !v.over && v.lyric);
        if (!Y) { if (y) y.remove(); } else { if (!y) { y = document.createElement('span'); y.setAttribute('role', 'status'); els.hint.appendChild(y); } y.className = 'ly18 ' + (Y.lie ? 'lie' : 'ok') + (M9 ? ' ax9' : ''); y.innerHTML = `<small>${esc(M9 ? T('aceWord') : U18.lyricBy)}</small>${esc(M9 ? (Y.lie ? U10.markNo : U10.markOk) : Y.lie ? U18.lyricLie : U18.lyricTrue)}`; }
      }
      els.hint.classList.toggle('rest9', !v.over && !!v.rest9);   // 名盤「沒有拍子」：他說的那句劃掉（這一手他不出）
    }
    // 頂點卡試做・看穿：提示框上蓋的章（發動那手、揭曉前；view().apexReveal）
    function renderStamp(v) {
      const mute = A10() && !!v.hint && v.hint.kind === 'none';   // 他這一手沒開口＝沒有真話唬人可說，不蓋章（那張已經翻開了）
      const r = v.apexReveal && !v.over && !apx9() && !mute ? v.apexReveal : null, U = apxUI();   // 新牌桌：封套那一格已經換成他真的要出的那張，不蓋章
      let st = els.hint.querySelector('.apxst');
      els.hint.classList.toggle('stamped', !!r);         // 11-17：蓋章那手章換到「提示」籤的位置（句庫的句子較長，章跟籤並排時 360／375 寬會換三行被切）
      if (!r) { if (st) st.hidden = true; return; }
      if (!st) { st = document.createElement('span'); st.className = 'apxst'; st.setAttribute('role', 'status'); els.hint.appendChild(st); }
      st.className = 'apxst ' + r; st.textContent = r === 'bluff' ? (U.revealBluff || '') : (U.revealHonest || ''); st.hidden = false;
    }
    // 他還有 N 張＝他手牌＋牌堆；丟出的那一刻（t=0）他已經把一張放上牌桌 → thrown＝1 先少一張（不等下一手的 view）
    // 不限手數（v9 noCap）：他出掉的牌會輪回去，張數永遠不變、寫了只會誤會，整條不畫（新牌桌本來就不畫；看得到差別的是切磋）
    function renderRec(v, thrown) {
      els.rec.hidden = v.maxRounds === Infinity;
      const n = Math.max(0, (v.pile | 0) + (v.eHandN | 0) - (thrown | 0)), max = Math.max(n + (thrown | 0), v.pileMax | 0);
      els.bars.innerHTML = Array.from({ length: max }, (_, k) => `<i${k < n ? '' : ' class="x"'}></i>`).join('');
      els.pileTx.textContent = T('pileLeft', { n });
    }

    // ---------------- render: 牌桌 ----------------
    // 出牌前（店主 FIXLIST 9：中間不留空帶）：他那格＝蓋著的封套＋「？」，你那格＝目前選的那張（半透明預覽＋屬性與星數），沒選才是空格。
    // 上一手的兩張不留在大格：換手時縮小、搬進牌桌最上面的上一手小列（renderStrip）；打完（over）大格照舊留著最後一手
    function preSlot(side) { return (!S.busy || !!S.apxRun) && !(S.v && S.v.over) && (!S.table || S.table.dim); }
    // ---- v9 新牌桌：他手上的封套一排（els.v9s；出牌前才有，揭曉時收起來讓給牌桌兩格）。只讀公開欄位：view().eBacks／raise／may／eOut／hint.attr／eSeal。
    //   舉的那張（raise）：推高、3 px 黑框、底下影子、上緣小旗「他說要出」；小旗的顏色照 hint.attr（封色角落跟封套色不同；NOTES-DUEL m2），封套照它自己的色背。
    //   也可能（may）：虛線框＋白底虛線小旗「也可能」（蓋著的那張也一樣，裡面寫「？」）。這一手不會出的（eOut）：封套縮小、變淡，小籤「這張不出」不跟著淡。
    //   不舉牌的手（raise null）：三張照常、沒有淡，各掛一面虛線小旗「可能出這張」（被封的那張不掛）。
    //   每張都有字、由左到右固定排 舉的 → 也可能 → 不出的（店主 2026-12-22 兩次問這幾張是什麼意思；原本照 經典→冷門→硬蕊 排，不出的那張夾在中間、又沒有字）。data-k 照舊是 eBacks 的第幾格。
    //   小旗的後半（raiseTail／mayTail／anyTail，包在 <i>）只在平常那一排寫；打開一張牌時封套小，只留前半
    //   讀屏（D20）：「他手上：經典、冷門、硬蕊。他說要出冷門、也可能硬蕊、不出的是經典」
    //   打開一張牌時（Open；SPEC D6、O3）：封套縮小（--v9bw），舉的與也可能兩張底下各一條詞（.bw；engine v9Word 照目前選的屬性現算，跟手牌上的詞同一套樣子，也可能那張虛線）；不會出的那張底下空著
    //   v10 王牌用下去之後，證據留在這一排到揭曉（只讀公開欄位；重新整理回來也畫得出來）：
    //     掀開（view().eOpen）＝那一格換成他真的要出的那張（封面＋屬性＋星數、金框、小旗「他真的要出」），其他兩格「這張不出」；
    //     封住（view().eBan）＝那一格貼一條金膠帶「不准出」；拿走（view().apex.cut）＝空出來的格子留虛線框、裡面淡淡那張封面＋「拿走了」
    function v9BacksHTML(v) {
      const list = (v.eBacks || []).slice(0, 3), R = v.raise, M = v.may, out = Array.isArray(v.eOut) ? v.eOut : [], seal = v.eSeal || null;
      const said = v.hint && ZH[v.hint.attr] ? v.hint.attr : null, a10 = apx9(), sure = v.tr && v.tr.honest && Tr9().hit ? Tr9().hit.sure : '';   // sure：天賦樹「嚇住」，他這一手不敢唬
      const O = a10 && v.eOpen && Number.isInteger(v.eOpen.k) && list[v.eOpen.k] ? v.eOpen : null, ban = a10 ? (Array.isArray(v.eBans) ? v.eBans : Number.isInteger(v.eBan) ? [v.eBan] : []) : [];   // 同一手 A 面、B 面連著播＝封了兩張（eBans）
      const ow = v9Open() ? { r: R != null ? v9WordNow('raise') : null, m: M != null ? v9WordNow('may') : null, o: O ? v9WordNow(O.k) : null } : null;
      const bwT = (w, d) => (w && word9(w) ? `<b class="bw v9w ${w}${d ? ' d' : ''}" data-w="${w}">${esc(word9(w))}</b>` : ''), bw = (k, d) => bwT(ow && (d ? ow.m : ow.r), d);
      const tail = t => (t ? `<i>${esc(t)}</i>` : '');
      const known = a10 && !O && Number.isInteger(v.real) && list[v.real] ? v.real : null;   // 名盤「正負號」：真的要出的是哪一格（封套不翻開，只換小旗；別的格都變淡）
      const real = () => {
        const c = (content.cards || {})[O.id] || null;
        return `<span class="bk real" data-k="${O.k}" data-a="${O.attr}"><span class="fg rl">${esc(U10.real || '')}${tail(U10.realTail)}</span><span class="sq">${img(c)}<span class="rb" data-a="${O.attr}"><b class="a">${ZH[O.attr] || ''}</b><b class="n">${O.star | 0}</b></span></span>${bwT(ow && ow.o, false)}</span>`;
      };
      const one = (b, k) => {
        if (O && k === O.k) return real();
        const up = !O && (known != null ? k === known : R === k), may = !O && known == null && M === k, faded = !!O || (!up && !may && out.includes(k)), sealed = !b.hid && !!seal && b.a === seal, tape = ban.includes(k);
        const cls = 'bk' + (b.hid ? ' hid' : '') + (b.ace ? ' ace' + (A10() ? ' s7' : '') : '') + (up ? ' up' : '') + (may ? ' may' : '') + (faded ? ' out' : '') + (sealed ? ' seal' : '') + (tape ? ' ban' : '');
        const face = b.hid ? `<b class="q">${esc(U7B.backHidMark || '？')}</b>` : `${b.ace ? `<span class="at">${esc(backAceT(U7B))}</span>` : ''}<span class="nm">${ZH[b.a] || ''}</span>${sealed ? `<span class="sld">${esc(U7B.backSeal || '')}</span>` : ''}`;   // 不叫 .sw：style.css 的全域 .sw（⏸ 開關鈕）會加框
        const flag = up && known != null ? `<span class="fg rl">${esc(U10.real || '')}${tail(U10.realTail)}</span>` : up ? `<span class="fg up" data-a="${esc(said || b.a || '')}">${esc(sure || U9.raise || '')}${tail(U9.raiseTail)}</span>` : may ? `<span class="fg may">${esc(U9.may || '')}${tail(U9.mayTail)}</span>`
          : tape && U10.ban ? '' : faded ? (U9.out ? `<span class="fg no">${esc(U9.out)}</span>` : '') : R == null && M == null && !sealed && U9.any ? `<span class="fg may any">${esc(U9.any)}${tail(U9.anyTail)}</span>` : '';
        return `<span class="${cls}" data-k="${k}"${b.hid ? '' : ` data-a="${b.a}"`}>${flag}<span class="sq">${face}</span>${tape && U10.ban ? `<b class="tape">${esc(U10.ban)}</b>` : ''}${up ? bw(k, false) : may ? bw(k, true) : ''}</span>`;
      };
      const ord = list.map((_, k) => k), rk = k => (O ? (k === O.k ? 0 : 2) : known != null ? (k === known ? 0 : 2) : k === R ? 0 : k === M ? 1 : 2);
      if (O || R != null || M != null) ord.sort((x, y) => rk(x) - rk(y) || x - y);
      const cut = a10 && v.apex && Array.isArray(v.apex.cut) ? v.apex.cut : [];
      const hole = j => { const c = cut[j] && (content.cards || {})[cut[j]]; return c ? `<span class="bk none cutd"><span class="sq">${img(c)}</span><b class="tape">${esc(U10.cut || '')}</b></span>` : '<span class="bk none"><span class="sq"></span></span>'; };
      return ord.map(k => one(list[k], k)).join('') + Array.from({ length: Math.max(0, 3 - list.length) }, (_, j) => hole(j)).join('') + (v.rest9 && a10 ? `<b class="tape rst">${esc(U10.restWord || '')}</b>` : '');   // 名盤「沒有拍子」：三張都不出，一條膠帶橫過去
    }
    function v9BacksAria(v) {
      const list = (v.eBacks || []).slice(0, 3), seal = v.eSeal || null;
      const nm = b => b ? (b.hid ? (U7B.backHid || '') : (b.ace ? backAceT(U7B) : '') + (ZH[b.a] || '') + (seal && b.a === seal ? '（' + (U7B.backSeal || '') + '）' : '')) : '';
      let t = fillU(U7B.backsAria || '{list}', { list: list.map(nm).join('、') });
      if (apx9() && v.rest9) return t + '。' + (U10.restAria || '');
      if (apx9() && Number.isInteger(v.real) && list[v.real]) return t + '。' + (U10.real || '') + '：' + nm(list[v.real]);
      const O = apx9() && v.eOpen ? v.eOpen : null;       // v10 掀開了：只念真的要出的那張
      if (O) { const c = (content.cards || {})[O.id]; return t + '。' + fillU(U10.realAria || '', { t: c ? title(c) : '', a: ZH[O.attr] || '', n: O.star | 0 }); }
      if (apx9() && U10.banAria) (Array.isArray(v.eBans) ? v.eBans : Number.isInteger(v.eBan) ? [v.eBan] : []).filter(k => list[k]).forEach(k => { t += '。' + fillU(U10.banAria, { a: nm(list[k]) }); });
      const said = v.hint && ZH[v.hint.attr] ? ZH[v.hint.attr] : (list[v.raise] ? nm(list[v.raise]) : '');
      if (v.raise != null && U9.raiseAria) t += '。' + (v.tr && v.tr.honest && Tr9().hit ? Tr9().hit.sure + said : fillU(U9.raiseAria, { a: said }));
      if (v.may != null && list[v.may] && U9.mayAria) t += (v.raise != null ? '、' : '。') + fillU(U9.mayAria, { a: nm(list[v.may]) });
      const no = (Array.isArray(v.eOut) ? v.eOut : []).filter(k => list[k]);
      if (no.length && U9.outAria) t += (v.raise != null || v.may != null ? '、' : '。') + fillU(U9.outAria, { a: no.map(k => nm(list[k])).join('、') });
      if (v9Open()) t += v9WordsAria({ raise: v.raise != null ? v9WordNow('raise') : null, may: v.may != null ? v9WordNow('may') : null }).replace(/^，/, '。');   // 打開一張牌：接這張對兩張封套的詞（D20）
      return t;
    }
    function renderV9Backs() {
      if (!V9B || !els.v9s) return;
      const v = S.v, on = preSlot('e') && !!v && Array.isArray(v.eBacks) && v.eBacks.length > 0;
      els.v9s.hidden = !on;
      if (!on) { els.hint.classList.remove('pt'); return; }
      const h = v9BacksHTML(v), key = v.n + '|' + h;
      if (els.v9s.dataset.k !== key) { els.v9s.dataset.k = key; els.v9s.innerHTML = h; }
      els.v9s.setAttribute('aria-label', v9BacksAria(v));
      placeV9Pointer();
    }
    // 泡泡的尖角指著舉的那張（沒舉＝沒有尖角）：量封套與泡泡的位置（泡泡左右各留 14 px 給尖角）
    function placeV9Pointer() {
      if (!V9B || !els.v9s || els.v9s.hidden) return;
      const up = els.v9s.querySelector('.bk.up');         // v10 掀開之後沒有「說要出」那格：尖角收起來
      els.hint.classList.toggle('pt', !!up);
      if (!up || root.classList.contains('v9open')) return;   // 打開的時候泡泡收著：尖角留在原來的位置（收起來會再量一次），不然淡掉那一下尖角會先跳
      const hr = els.hint.getBoundingClientRect(), ur = up.getBoundingClientRect();
      if (!hr.width || !ur.width) return;
      const x = Math.max(16, Math.min(hr.width - 16, Math.round(ur.left + ur.width / 2 - hr.left)));
      els.hint.style.setProperty('--ptx', x + 'px');
    }
    // D-5（v12）：看得到是誰的唱片。揭曉時兩張封面底下多兩行：藝人一行、《專輯》一行（擠成一行的話全池 5,045 張有一半以上要切字，分兩行八成四放得下）；
    //   字放在「他・冷門 5」那一塊（.who）裡：教學亮的洞、量有沒有被結果框壓到，都跟著算進去。
    //   上一手那一列只有一行：藝人先放完，剩下的給專輯。寬度用畫布量（txW），放不下的切成刪節號、》留著；之後畫面變窄還有 CSS 的 ellipsis 墊底
    const txW = (() => {
      let cx = null, fam = ''; const memo = new Map();
      return (t, w) => {
        const k = w + '|' + t; if (memo.has(k)) return memo.get(k);
        let n = 0;
        try { if (!cx) { cx = document.createElement('canvas').getContext('2d'); fam = getComputedStyle(root).fontFamily || 'sans-serif'; } cx.font = w + ' 12px ' + fam; n = cx.measureText(t).width; }
        catch (_) { n = [...t].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e80 ? 12 : 6.6), 0); }
        if (memo.size > 600) memo.clear();
        memo.set(k, n); return n;
      };
    })();
    function cutW(t, w, wt) {
      if (txW(t, wt) <= w) return t;
      const a = [...t]; let lo = 1, hi = a.length;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (txW(a.slice(0, m).join('').trimEnd() + '…', wt) <= w) lo = m; else hi = m - 1; }
      return a.slice(0, lo).join('').trimEnd() + '…';
    }
    const nmK = () => root.classList.contains('roomy') ? 12 / 13 : 1;   // 430×932 那一級字是 13px：寬度換算成 12px 的
    const arHTML = (c, w) => c.artist ? `<b class="nar">${esc(cutW(c.artist, w, 700))}</b>` : '';
    const alb9 = c => { const t = (c && c.album) || ''; return V9B ? t.replace(/^\s*(?:\.{2,}|[…⋯])+\s*|\s*(?:\.{2,}|[…⋯])+\s*$/g, '') || t : t; };   // 頭尾本來就有的刪節點拿掉（跟 ui.js albTx 同一條）：《...Keyboard Fantasies...》再切一次看不出哪裡是名字
    const alHTML = (c, w) => c.album ? `<span class="nal">《<i>${esc(cutW(alb9(c), w - 24.5, 400))}</i>》</span>` : '';   // 24.5＝《》兩個字
    function nm9HTML(c) {
      if (!V9B || !c) return '';
      const w = (((S.lay || {}).rv || {}).RC || 150) * nmK();
      return `<span class="v9nm" aria-hidden="true">${arHTML(c, w)}${alHTML(c, w + 6)}</span>`;   // ＋6：《》外側那半格白往外讓（duel.css）
    }
    // 上一手那一行：兩個都放得下＝都寫；專輯短（不到一半）＝專輯寫完、藝人切；藝人寫完還剩四、五個字的位置＝專輯切；再不夠就只寫藝人（點一下看得到整張）
    function lpNm9(c, less) {                       // less＝前面那顆小籤（首版、近全新…）佔掉的寬
      const w = (Math.floor(((root.clientWidth || 390) - 24 - 6) / 2) - ((S.lay || {}).lpH || 30) - 12 - 2) * nmK() - (less || 0), al = c.album ? txW(alb9(c), 400) + 24.5 : 0, ar = c.artist ? txW(c.artist, 700) : 0;
      if (ar + al <= w || !al) return arHTML(c, w) + alHTML(c, w);
      if (al <= w / 2) return arHTML(c, w - al) + alHTML(c, al + 1);
      return arHTML(c, w) + (w - ar >= 62 ? alHTML(c, w - ar) : '');
    }
    function renderSlot(side) {
      const el = side === 'e' ? els.se : els.sp, Tb = S.table;
      el.removeAttribute('data-card'); el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-label');
      const who = esc(T(side === 'e' ? 'he' : 'you'));
      if (side === 'e') renderV9Backs();
      if (preSlot(side) && V9B) { el.className = 'slot ' + side + ' pre v9x'; el.innerHTML = ''; return; }   // 新牌桌：出牌前牌桌兩格不畫（他那格換成封套一排；你那格的預覽與「你丟的」空框拿掉，D13）
      if (preSlot(side)) {
        if (side === 'e') {
          if (V7 && S.v && Array.isArray(S.v.eBacks) && S.v.eBacks.length) {   // v7：三欄色背＋「他・手上三張」（沒有「？」、沒有「蓋著」）
            el.className = 'slot e pre v7b';
            el.innerHTML = backsHTML(S.v) + `<div class="who">${who}<span class="z">${esc(U7['backs' + Math.min(3, S.v.eBacks.length)] || '')}</span></div>`;
            sizeBacks(); renderBackWords();
            return;
          }
          el.className = 'slot e pre';
          const O = A10() && S.v.eOpen ? S.v.eOpen : null, oc = O && (content.cards || {})[O.id];   // v10：王牌把他那張掀開了（切磋、舊存檔的牌桌）
          if (oc) { el.innerHTML = `<span class="cvw">${img(oc)}</span><div class="who">${who}<span class="${O.attr}">${ZH[O.attr]} <span class="num">${O.star | 0}</span></span></div>`; return; }
          el.innerHTML = `<span class="cvw esl" data-tut="e-sleeve">${sleeveHTML('cv')}<b class="q" aria-hidden="true">?</b><span class="sl">${esc(T('sleeve'))}</span></span><div class="who">${who}<span class="z">${esc(T('sleeve'))}</span></div>`;
          return;
        }
        const v = S.v, c = S.sel && v ? cardOf(v, S.sel.i) : null;
        if (!c) { el.className = 'slot p empty'; el.innerHTML = `<span class="ph">${esc(T('slotP'))}</span>`; return; }
        const a = S.sel.attr, ace = S.sel.i === 'ace';
        el.className = 'slot p pre' + (ace ? ' ace' : '');
        const cd = ace ? '' : condOpen(c);                    // 片況：切磋打開一張就是看這一格，左下寫全文（台上那顆只寫等級）。放在 .cvw 外面：那一格是半透明的，字要清楚
        el.innerHTML = `<span class="cvw">${img(c)}${ace ? `<span class="acetag">${esc(T('aceWord'))}</span>` : tagSpan(tagK(c.id))}</span>${cd ? `<span class="cnd ${CD.openKind(c)}" aria-hidden="true">${esc(cd)}</span>` : ''}<div class="who">${who}<span class="${a}">${ZH[a]} <span class="num">${ace ? aceStarOf(v, c, a) : starOf(c, a)}</span></span></div>`;
        return;
      }
      const d = Tb && Tb[side];
      el.className = 'slot ' + side + (Tb && Tb.dim ? ' dim' : '') + (d ? '' : ' empty') + (d && d.hidden ? ' back' : '');
      if (!d) { el.innerHTML = `<span class="ph">${esc(T(side === 'e' ? 'slotE' : 'slotP'))}</span>`; return; }
      if (d.rest) { el.classList.add('v9rst'); el.innerHTML = `<span class="cvw"><span class="cv"></span><b class="tape">${esc(U10.restWord || '')}</b></span><div class="who">${who.replace(/・$/, '')}</div>`; el.setAttribute('aria-label', U10.restAria || ''); return; }   // 名盤「沒有拍子」：他停一手，沒有唱片
      if (d.hidden) { el.innerHTML = `<span class="cvw">${sleeveHTML('cv')}</span><div class="who">${who}<span class="z">${esc(T('sleeve'))}</span></div>`; return; }
      // 王牌：封面左上角掛「王牌」小標（跟手牌一樣），字只寫「你・經典 7」——字短才不會伸進中間的浮框
      el.innerHTML = `<span class="cvw">${V9B ? `<span class="v9ld" data-a="${esc(d.attr)}" aria-hidden="true">${esc(ZH[d.attr] || '')}</span>` : ''}${img(d.card)}${d.ace ? `<span class="acetag">${esc(side === 'e' && A10() && U10.backAce ? U10.backAce : T('aceWord'))}</span>` : side === 'p' && d.card ? wearHTML(d) + tagSpan(tagK(d.card.id)) + mateHTML(d) : ''}${V9B ? rvMarksHTML(side, d) : ''}</span><div class="who">${who}<span class="${d.attr}">${ZH[d.attr]} <span class="num">${d.star}</span></span>${nm9HTML(d.card)}</div>`;
      el.classList.toggle('ace', !!d.ace); el.classList.toggle('s7', side === 'e' && !!d.ace && !!A10());   // s7：他帶的那張 7 星（黑白框，不是你的金色王牌）
      if (V9B) el.classList.toggle('v9hurt', !!d.hurt);
      if (WR15 && side === 'p' && d.card && !d.ace) { el.classList.add('wr'); if (d.wr) wearSet(el, d); }
      // 新牌桌偷換那一手（D20）：他那張的讀屏字接「他說要出冷門」（他唬你那句在結果框的 aria-live 裡）
      if (d.card) { el.dataset.card = d.card.id; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', (side === 'e' ? '他丟的：' : '你丟的：') + title(d.card) + (d.mate ? '＋' + title(d.mate.card) : '') + (V9B && side === 'e' && d.said && U9.raiseAria ? '。' + fillU(U9.raiseAria, { a: ZH[d.said] || '' }) : '')); }
    }
    // ---- v15 每出一次降一級（SPEC §8 第 7 條；引擎 clash.wear）----
    //   丟出去的那張封面左下角帶著原本的貼紙；停住那一刻（撞完、數字跳完）貼紙往下翻一格（0.25 秒，一聲輕的），不擋點、不多等：這時候本來就要停 0.25 秒才收點。
    //   壞了＝翻成「壞了」、封面裂成兩半變灰（播壞小卡同一個畫法，cond.js crackHTML），換手時掉下去不見，不飛回背包（wearGone）。
    //   翻完的貼紙掛在 .cvw 外面（輸的那張封面會變暗、歪掉，貼紙的字要看得清楚）。減少動態、快轉、自動＝直接換字
    const wearHTML = d => (WR15 && !d.ace && !d.wr ? CD.tileStk(d.card) : '');
    function wearSet(el, d) {
      const w = d.wr, old = el.querySelector('.cnd'); if (old) old.remove();
      el.insertAdjacentHTML('beforeend', CD.wearStk(w));
      if (w.broke && !el.classList.contains('v9bk')) {
        const cv = el.querySelector('.cvw'), b = document.createElement('span'); b.className = 'v9brk'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = CD.crackHTML(img(d.card));
        cv.insertBefore(b, cv.querySelector('.v8t,.v9st')); el.classList.add('v9bk');
      }
      return el.querySelector('.cnd');
    }
    function wearFlip(cl) {
      const mt = cl && cl.mate && cl.mate.wear, me = els.sp && els.sp.querySelector('.v9mt'); if (WR15 && mt && me && !me.querySelector('.cnd')) { me.insertAdjacentHTML('beforeend', CD.wearStk(mt)); if (mt.broke) me.classList.add('bk'); }   // v188 第二張也降一級：直接貼上新的等級
      const w = cl && cl.wear, d = S.table && S.table.p, el = els.sp; if (!WR15 || !w || !d || d.ace || d.wr) return;
      d.wr = w; if (w.broke) d.bk = true;
      const old = el.querySelector('.cnd'), go = !!old && !rm() && !FAST && !S.auto; log('wear:' + w.from + '>' + (w.broke ? 'x' : w.g) + (go ? '' : ':still'));
      if (!go) { wearSet(el, d); return; }
      el.appendChild(old);
      const a = A(old, [{ transform: 'perspective(80px) rotateX(0deg)' }, { transform: 'perspective(80px) rotateX(-90deg)' }], { duration: 100, easing: 'ease-in', fill: 'forwards' });
      const land = () => {
        if (S.destroyed || !S.table || S.table.p !== d || !old.isConnected) return;
        const n = wearSet(el, d); if (rm()) return;
        A(n, [{ transform: 'perspective(80px) rotateX(90deg) scale(1.25)' }, { transform: 'perspective(80px) rotateX(-12deg) scale(1.25)', offset: .6 }, { transform: 'perspective(80px) rotateX(0deg) scale(1)' }].map(k => Object.assign({ transformOrigin: '0 100%' }, k)), { duration: 150, easing: 'ease-out' });
        if (w.broke) el.querySelectorAll('.v9brk .h').forEach(h => A(h, [{ transform: 'none' }, { transform: getComputedStyle(h).transform }], { duration: 220, easing: 'cubic-bezier(.2,1.6,.5,1)' }));
        say9(w.broke ? 'scratch' : 'tick');
      };
      if (a) a.finished.then(land, () => {}); else land();
    }
    // 名盤讓台上別張也掉一級（真人進棚替你擋的那張、掃射一起播的那四張）：停住那一刻，那幾格的貼紙當場換成新的、頓一下；壞了＝裂開（換手時補一張）
    function sideWear(L) {
      if (!WR15) return;
      L.filter(e => e.t === 'wear').forEach((w, k) => {
        const t = els.tiles.querySelector(`.tile[data-i="${w.i}"]`), cv = t && t.querySelector('.cvw'); if (!t || !cv) return;
        const old = t.querySelector('.cnd'), box = document.createElement('div'); box.innerHTML = CD.wearStk(w); const nw = box.firstElementChild; if (!nw) return;
        if (old) { nw.style.cssText = old.style.cssText; old.replaceWith(nw); } else t.appendChild(nw);
        const c = cardOf(S.v, w.i); if (w.broke && c) { const b = document.createElement('span'); b.className = 'v9brk'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = CD.crackHTML(img(c)); cv.appendChild(b); t.classList.add('v9bk'); }
        if (!rm() && !FAST) A(cv, [{ transform: 'none' }, { transform: 'translateX(-3px) rotate(-2deg)', offset: .3 }, { transform: 'translateX(3px) rotate(2deg)', offset: .6 }, { transform: 'none' }], { duration: 260, delay: k * 60 });
        log('wear:side:' + w.i + ':' + w.from + '>' + (w.broke ? 'x' : w.g));
      });
    }
    // 換手：壞了的那張不飛回背包，在原地往下掉、淡掉（from＝換手前牌桌上的位置）
    function wearGone(from, card, dark) {
      if (!from || !card || rm()) return;
      const rr = root.getBoundingClientRect(), k = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1, g = document.createElement('div'), w = from.width / k;
      g.className = 'v9pg v9brk'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = CD.crackHTML(img(card));
      g.style.cssText = `left:${(from.left - rr.left) / k}px;top:${(from.top - rr.top) / k}px;width:${w}px;height:${w}px${dark ? ';filter:brightness(.55)' : ''}`;
      root.appendChild(g);
      const a = A(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) rotate(5deg)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }), end = () => g.remove();
      if (a) a.finished.then(end, end); else end();
    }
    // ---- 新牌桌揭曉：封面上的記號（都在 .cvw 裡，撞牌時跟著封面走；讀屏不念，字在下面那行與結果框裡）----
    //   屬性＋星數的小牌（.v9st；他那張在右上、你那張在左上＝兩張相鄰的那一側；比星時撞的就是這兩塊）、
    //   偷換那一手他那張左上角「他說 冷門」（屬性劃掉；d.said＝他說的那一色）、他唬你（沒被看穿）的橘章（d.stamp）
    const rvSaidHTML = a => `<span class="v9said" aria-hidden="true">${esc(U9.said || '')}<s data-a="${esc(a)}">${esc(ZH[a] || '')}</s></span>`;
    const rvStampHTML = () => `<span class="v9stamp" aria-hidden="true">${esc(U9.stamp || '')}</span>`;
    function rvMarksHTML(side, d) {
      if (!d || !ZH[d.attr]) return '';
      const st = `<span class="v9ab v9st" data-a="${d.attr}" aria-hidden="true"><b class="a">${ZH[d.attr]}</b><b class="n">${d.star}</b></span>`;
      return side === 'e' ? st + (d.said ? rvSaidHTML(d.said) : '') + (d.stamp ? rvStampHTML() : '') : st;
    }
    // 相剋圖例（店主 2026-11-08：相剋圖縮小、專輯當主角）：牌桌中間一個約 64 px 的小三角，圓大一點、箭頭粗一點、不寫「剋」字（箭頭就是剋）；
    // 選了一顆星：你剋得到的那條亮綠、剋你的那條亮紅；揭曉：剋中的那條亮起
    function triSVG() {
      let ring = null;
      const tone = {}, rev = !!(apx9() && S.v && S.v.rev);   // 磁極對調：這一手相剋反過來
      EDGES.forEach(([a, b]) => { tone[a + b] = 'k'; });
      const o9 = V9B && A10() && S.v && S.v.eOpen && ZH[S.v.eOpen.attr] ? S.v.eOpen.attr : null;   // v10 王牌掀開了：指真的要出的那一色，不指他說的
      const r9 = V9B && !S.busy && S.v && !S.v.over ? o9 || (S.v.raise != null && S.v.hint && ZH[S.v.hint.attr] ? S.v.hint.attr : null) : null;
      if (S.triForce) { EDGES.forEach(([a, b]) => { tone[a + b] = S.triForce.includes(a + b) ? 'g' : 'f'; }); }
      else if (r9 && !S.flash) { EDGES.forEach(([a, b]) => { tone[a + b] = (rev ? a : b) === r9 ? 'g' : 'f'; }); }   // 新牌桌：只亮指向他說要出那一色的一條（剋它的那色 → 它）
      else if (V9B && !S.flash) { /* 新牌桌不舉牌的手：三條照常，不跟著打開的那張變色 */ }
      else if (S.flash) {
        const f = S.flash;
        EDGES.forEach(([a, b]) => { tone[a + b] = 'f'; });
        if (f.edge) tone[f.edge] = f.tone; else ring = f.ring;
      } else if (S.sel && !S.busy) {
        const x = S.sel.attr; ring = x;
        EDGES.forEach(([a, b]) => { tone[a + b] = a === x ? 'g' : b === x ? 'r' : 'f'; });
      }
      return triMarkup(tone, ring, 'dlm', rev);
    }
    function renderTri() { els.tri.innerHTML = triSVG(); renderLeg(); }
    // 選屬性時相剋圖旁那一行（v5 第二項小尾巴）：「冷門：剋經典｜怕硬蕊」。跟相剋圖的綠／紅同一個條件（選了一顆、還沒丟、不在揭曉閃那一下）；
    //   字放在提示框下面、貼著中間字帶下緣（相剋圖右下）；提示框會先往上讓出這一行（placeLeg），所以打開手牌時版面不跳
    function legHTML(x) {
      const b = (EDGES.find(e => e[0] === x) || [])[1], c = (EDGES.find(e => e[1] === x) || [])[0];
      const tpl = content.triLegend;
      if (!tpl || !b || !c) return '';
      const nm = a => `<span class="an"><span class="${a}">${ZH[a][0]}</span>${ZH[a][1]}</span>`;
      return esc(tpl).replace(/\{([abc])\}|剋|怕|｜/g, (m, k) => k ? nm(({ a: x, b, c })[k]) : m === '剋' ? '<span class="g">剋</span>' : m === '怕' ? '<span class="r">怕</span>' : '<span class="sep">｜</span>');
    }
    function renderLeg() {
      // 教學裡不出（審查 11-15：教學強制亮邊時圖上沒有紅箭頭、「怕」對不上；教學遮罩的洞邊會從這行字中間切過去）
      const x = !V7 && !V9B && !tut && !S.triForce && S.sel && !S.busy && !S.flash && S.v && !S.v.over ? S.sel.attr : null;   // v7：相剋說明那一行收掉（色背底下的詞直接講結果）；新牌桌也收（手牌上的詞直接講）
      const key = x || '';
      if (els.leg.dataset.a === key) return;
      els.leg.dataset.a = key;
      els.leg.innerHTML = x ? legHTML(x) : '';
      els.leg.hidden = !x || !els.leg.innerHTML;
      if (!els.leg.hidden && els.apxf) hideApxf();   // 頂點卡試做：「王牌《…》：…」那行跟相剋圖那行同一個位置——選了唱片就讓給相剋圖那行
    }
    // 提示框（中間字帶垂直置中）兩行時會蓋到最下面那一行字：先往上讓（只看提示框自己的高，不看有沒有選牌 → 打開手牌時不跳）
    function placeLeg() {
      if (V9B) { els.hint.style.setProperty('--hs', '0px'); return; }   // 新牌桌沒有相剋說明那行（.trileg 收掉）；泡泡撐滿泡泡帶、上下置中
      const band = parseFloat(root.style.getPropertyValue('--band-h')) || els.tcol.offsetHeight || 0;
      const cs = getComputedStyle(els.leg), h = els.hint.offsetHeight, lh = parseFloat(cs.lineHeight) || 14, off = parseFloat(cs.getPropertyValue('--leg-off')) || 0;
      if (!band || !h) return;
      const shift = Math.max(0, Math.ceil(h / 2 + 4 + lh + off - band / 2));   // 4＝提示框陰影 3 px＋1 px 縫；off＝這行字離字帶下緣（讓屬性鈕的黑框與陰影）
      els.hint.style.setProperty('--hs', shift + 'px');
    }
    function renderRounds(v) {
      const n = Math.max(1, v.n | 0), max = v.maxRounds || (E.CFG && E.CFG.maxRounds) || 6, tx = max === Infinity ? T('rcHand', { n }) : T('rounds', { n, max });   // 不限手數（v9 noCap）＝「第 n 手」
      els.rounds.textContent = tx;
      // 新牌桌（J-ux 5-3 頂欄）：「第 n 手」搬到頂欄（外殼 hooks.rounds 畫）；牌桌上那一行藏起來（duel.css .dl.v9b .rounds）
      if (V9B && typeof hooks.rounds === 'function' && S.r9 !== n + '/' + max) { S.r9 = n + '/' + max; try { hooks.rounds(tx, n, max); } catch (e) { console.error(e); } }
    }
    function lastLineHTML(ct) {
      const nt = ct.encLine ? ct.notes.filter(x => x !== ct.encLine) : ct.notes;   // 第 I 波翻面：那句另外上金色
      const s8 = ct.v8 && ct.v8.line ? `<span class="v8s">${esc(ct.v8.line)}</span>` : '';   // v8 唱片籤（小籤接在數字後面；簽名那句接在補充句裡）
      return `<span class="lb">${esc(T('lastPrefix'))}</span><b>${esc(ct.l1)}<span class="${ct.cls}">${esc(ct.l2)}</span></b>${ct.v8 && ct.v8.chip ? `<span class="v8c ${esc(ct.v8.k)}">${esc(ct.v8.chip)}</span>` : ''}`
        + (nt.length || ct.encLine || s8 ? `<span class="nt">${esc(nt.join('・'))}${s8 ? `${nt.length ? '・' : ''}${s8}` : ''}${ct.encLine ? `${nt.length || s8 ? '・' : ''}<span class="enc">${esc(ct.encLine)}</span>` : ''}</span>` : '');
    }
    function renderLast() { els.last.innerHTML = S.lastCt ? lastLineHTML(S.lastCt) : ''; }
    // ---- 上一手小列（店主 11-16「打完要把上一手的專輯留在檯面上，不然玩家無法看清楚對方打的專輯，就無法認識新專輯」）----
    //   牌桌最上面一列：左＝他上一手（小封面＋「［上一手］他・冷門 4」＋專輯名一行），右＝你上一手（鏡像）。點一下＝唱片資訊（where＝last-e／last-p）。
    //   兩項各自在字首掛深灰「上一手」籤、屬性字灰色（審查 11-16：他那項疊在他蓋著的袖套正上方，只靠中間一個淡籤＋全彩「他・經典 5」會被讀成他這手）。
    //   第一手沒有上一手：不佔位置（照現行）。換手（t=2060）時牌桌兩張大封面縮小、搬進小列——第一次是長出來，之後是換掉；換掉的那一刻只有這一個。
    //   你丟出去（t=0）到換手前：小列淡到 40%、「上一手」籤藏起（這時中間那行「上一手 …」指的是這一手；畫面上的「上一手」永遠只指一手）。
    //   打完（over）：照樣淡著留在原位（不收起：收起會在牌桌上緣留一條空帶，審查 11-16）。他這手的大格照樣整格蓋著，不洩漏。
    const lpSnap = d => d && d.rest ? { rest: true } : d && d.card ? Object.assign({ card: d.card, attr: d.attr, star: d.star, ace: !!d.ace }, d.bk ? { bk: true } : null) : null;   // rest＝他停了一手（名盤「沒有拍子」）：那一格寫字，沒有唱片可以點
    const lpHas = () => !!(S.lpOn && S.lpd && S.lpd.e && S.lpd.p);
    // 每顆按鈕畫出來時放的那一手：長按跨過換手（innerHTML 整列重建、S.lpd 換成新的一手）時，開的仍是手指按下去那張（審查 11-16）
    const lpData = new WeakMap();
    function lpItem(side, d) {
      if (d.rest) return `<span class="lp ${side} rst" data-side="${side}" role="note" aria-label="${esc(U10.restAria || '')}"><span class="lpc"></span><span class="lpt"><span class="lpw"><span class="lpk">${esc(T('lastPrefix'))}</span>${esc(T(side === 'e' ? 'he' : 'you').replace(/・$/, ''))}</span><span class="lpn">${esc(U10.restWord || '')}</span></span></span>`;
      const c = d.card, ac = d.ace && !(side === 'e' && A10()), lab = T('lpAriaInfo', { who: side === 'e' ? '他' : '你', t: title(c) });   // 12-10 回饋三：點一下一律是唱片資訊（lpAria「點一下看這手細節」那句不再用）。ac（v10）＝金框只給你的王牌，他那張 7 星不加框
      return `<button type="button" class="lp ${side}${ac ? ' ace' : ''}" data-side="${side}" data-card="${esc(c.id)}" data-tut="lp-${side}" aria-label="${esc(lab + (d.bk ? '，' + CD.ui('brokeStamp') : ''))}">`
        + `<span class="lpc${d.bk ? ' v9brk' : ''}">${d.bk ? CD.crackHTML(img(c)) : img(c)}</span><span class="lpt"><span class="lpw"><span class="lpk">${esc(T('lastPrefix'))}</span>${esc(T(side === 'e' ? 'he' : 'you'))}<span class="lpa">${ZH[d.attr]} <span class="num">${d.star}</span></span></span>`
        + `<span class="lpn">${side === 'p' && !d.ace ? tagSpan(tagK(c.id), { cls: 'lp' }) : ''}${V9B && c.artist ? lpNm9(c, side === 'p' && !d.ace && tagK(c.id) && tagName(tagK(c.id)) ? txW(tagName(tagK(c.id)), 700) + 10 : 0) : esc(c.album || '')}</span></span></button>`;   // v8：你那張帶的籤（小封面太小放不下一行字，掛在專輯名前面）
    }
    function renderStrip() {
      const on = lpHas(), d = S.lpd;
      const key = on ? [d.e.rest ? 'rest' : d.e.card.id, d.e.attr, d.e.star, d.p.card.id, d.p.attr, d.p.star].concat(V9B ? [root.clientWidth] : []).join('|') : '';
      if (els.lp.dataset.k !== key) {
        els.lp.dataset.k = key;
        els.lp.innerHTML = on ? lpItem('e', d.e) + lpItem('p', d.p) : '';
        if (on) els.lp.querySelectorAll('.lp').forEach(b => lpData.set(b, Object.assign({ n: d.n }, d[b.dataset.side])));
      }
      els.lp.hidden = !on;
      els.lp.classList.toggle('fade', on && S.lpFade);
    }
    // 換手時：牌桌兩張大封面（換手前量的 rect）縮小、飛進小列；字（含「上一手」籤）淡入。減少動態＝直接換
    function lpFly(bigE, bigP) {
      if (els.lp.hidden || rm()) return;
      fly(els.lp.querySelector('.lp.e .cv'), bigE, 300); fly(els.lp.querySelector('.lp.p .cv'), bigP, 300);
      els.lp.querySelectorAll('.lpt').forEach(x => fadeIn(x, 300));
    }
    function renderTable(v) { renderSlot('e'); renderSlot('p'); renderStrip(); renderTri(); renderRounds(v); renderLast(); }

    // ---------------- render: 你的一塊、手牌、星鈕 ----------------
    function relicIconHTML(r) {
      const sz = 16;
      try { if (typeof hooks.relicIcon === 'function') { const h = hooks.relicIcon(r.id, sz); if (h) return h; } } catch (_) {}
      try { const U = window.DipLabUI; if (U && typeof U.relicIcon === 'function') { const h = U.relicIcon(r.id, sz); if (h && !/lb-ri/.test(h)) return h; } } catch (_) {}
      return `<span class="rl-t">${esc(String(r.name || '?').slice(0, 1))}</span>`;
    }
    function renderP(v, opt) {
      opt = opt || {};
      if (!opt.keepHp) setHp(els.php, els.phpn, v.pHp, v.pMax, false);
      els.pst.innerHTML = pstHTML(v);
      els.relics.innerHTML = k7HTML(v) + (v.relics || []).slice(0, 3).map(r => `<button type="button" class="rl" data-tut="relic-${esc(r.id)}" data-relic="${esc(r.id)}" aria-label="發燒配件：${esc(r.name || '')}">${relicIconHTML(r)}</button>`).join('');
      fitRow(els.p);
    }
    // ---------------- render: 手牌（v5 手風琴：疊成水平一排（錯開）；點一張＝在那張打開（右邊的往右滑開、它整張露出來並浮起），正上方跳屬性鈕） ----------------
    // 順序：手牌 0..n−1，王牌（還沒用）放最右＝疊著時最上面那張（金框）；用過的王牌不在手牌裡
    function handIds(v) {
      const ids = [];
      (v.hand || []).forEach((c, i) => { if (c) ids.push(i); });
      if (v.apex ? !!v.aceCard : aceLive(v) || encGhost(v)) ids.push('ace');   // 頂點卡試做：輔助卡格一直在（用過變淡），不是可以丟的唱片；第 I 波翻面：丟出去之後在等條件＝留著變淡
      return ids;
    }
    // ---------------- 第 I 波 I-1 翻面（view().enc；沒有＝一個元素都不建、一個 class 都不加） ----------------
    const encUI = () => (content.encore && content.encore.ui) || {};
    // 這場的數字先看對決狀態（engine startDuel 給的 duel.encNum：v6 第 3 段王牌養成 Lv3 翻面加成 2 只寫在這場），沒有才照 content
    const encNum = k => { const D = duel && duel.encNum; if (D && Number.isInteger(D[k]) && D[k] > 0) return D[k]; const X = content.encore || {}; return Number.isInteger(X[k]) ? X[k] : ({ star: 1, hit: 2, heal: 2 })[k]; };
    // 預設 7 星王牌丟出去了、在等條件（王牌格留著、不能丟）
    const encGhost = v => !!(v && v.enc && v.enc.mode === 'ace' && v.enc.state === 'wait' && v.aceCard && !aceLive(v));
    // 籤的顏色：金＝翻面了（王牌／能力回來了、這手吃加成、上一場留下來的）；灰＝還在等；用掉＝收起
    const encTone = Q => !Q ? '' : Q.next || Q.state === 'hit' || Q.state === 'next' || Q.state === 'carry' ? 'lit' : Q.state === 'done' ? 'done' : 'wait';
    function encTagText(Q) {
      const U = encUI();
      if (Q.next) return fillT((U.next || {})[Q.next], { n: encNum(Q.next) });   // 這手吃加成：「下一手 +1 星」
      if (Q.state === 'carry') return U.carryTag || '';                          // 上一場留下來的：「翻面×1」
      return typeof E.encoreTag === 'function' ? E.encoreTag(content, Object.assign({}, Q, { n: encNum(Q.give) }), { ace: Q.mode === 'ace' }) : '';
    }
    function encTagHTML(v) {
      const Q = v && v.enc; if (!Q || Q.state === 'done') return '';
      const t = encTagText(Q); if (!t) return '';
      // 新牌桌：王牌格比較小（64–80）、字放到 12 級：放不下就在「→」後面或空白處換行（.dl.v9b .enctag 可以兩行）；數字跟它旁邊的字不拆開（「多扣 2」「+1 星」）
      return `<span class="enctag ${encTone(Q)}${[...t].length > 7 ? ' long' : ''}" data-tut="enc-tag" data-enc="${esc(Q.state)}">${V9B ? esc(t).replace(/→/g, '→<wbr>').replace(/ (?=\d)/g, '&nbsp;').replace(/(\d) /g, '$1&nbsp;') : esc(t)}</span>`;
    }
    const encCls = v => v && v.enc ? ' enc ' + encTone(v.enc) + (encGhost(v) ? ' ghost' : '') : '';
    // 說明句（王牌格點一下／能力框）：「翻面：丟出之後看穿他一次，王牌回到手上（6 星）。」
    const encLineOf = v => v && v.enc && typeof E.encoreLine === 'function' ? E.encoreLine(content, Object.assign({}, v.enc, { n: encNum(v.enc.give) }), { ace: v.enc.mode === 'ace' }) : '';
    // 7 星王牌這次丟出去是幾星（翻面回來的＝view.aceStar 6；沒有翻面＝封面那軸的星）
    const aceStarOf = (v, c, a) => v && v.aceStar != null && a === aceAx(v) ? v.aceStar : starOf(c, a);
    // 小說明框（發燒配件、屬性幾星、變淡的王牌格）幾時收（12-10 回饋六）：真人玩＝不計時，留到下一次點畫面（onClick 那一行本來就會收）；
    // ?fast=1 與自動遊玩照舊計時收（沒有人會去點）
    const popHold = ms => { clearTimeout(S.popT); S.popT = 0; if (S.auto || FAST) S.popT = later(() => { els.pop.hidden = true; }, ms); };
    // 變淡的王牌格點一下：上面一行說明（跟按住發燒配件同一個小框；真人玩留到下一次點）
    function encTip(tl) {
      const t = encLineOf(S.v); if (!t || !tl) return false;
      els.pop.innerHTML = esc(t);
      els.pop.hidden = false;
      const br = tl.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.style.left = Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left + br.width / 2 - els.pop.offsetWidth / 2)) + 'px';
      els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
      popHold(2600);
      emit('encTip', t);
      return true;
    }
    // ---------------- 頂點卡試做（view().apex；旗標關時不走） ----------------
    const apxUI = () => { const U = (content.apexTrial && content.apexTrial.ui) || {}; return A10() && U10.box ? Object.assign({}, U, U10.box) : U; };
    const asxUI = () => (content.assist && content.assist.on === true && content.assist.ui) || {};   // v6 第 3 段輔助牌出貨的畫面字（Lv 角標、被拿掉、封色章）
    const apexMode = () => !!(S.v && S.v.apex);
    const fillT = (t, o) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
    // v6 第 3 段：封幾手的（seal params.n）時機小字寫「下一手」；封住那幾手過了＝王牌格回到「用過」（engine live 照 duel 型一直是 on）
    const sealN = X => !!(X && X.op === 'seal' && X.params && X.params.n > 0 && asxUI().tmNext);
    const tmOf = X => sealN(X) ? asxUI().tmNext : ((apxUI().timing || {})[X.timing] || '');
    function apexState(X, v) { return X.live === 'on' && !(sealN(X) && v && !v.eSealNext) ? 'live' : X.used ? 'used' : X.can ? 'can' : 'idle'; }
    // 王牌格下緣那行小字：發動中＝時機（這手／整場；封色生效那手＝「這手」）、用掉了＝「用過」、其他＝沒有（手牌那格與打開時底下那排都用這個）
    function apexLab(X, v) {
      const U = apxUI(), st = apexState(X, v), tm = tmOf(X);
      return st === 'live' ? (sealN(X) && v.eSeal ? (U.timing || {}).hand || tm : tm) : st === 'used' ? U.used || '' : '';
    }
    // v10 王牌格：左上「王牌」（翻到 B 面、還能播＝金底「B 面」），最底下一條只寫一件事：能播＝這張做什麼（效果 ≤6 字）、播了＝「正在播」、
    //   在等看穿＝「看穿他／再播一次」、兩面都播過＝「播過了」、現在播了沒用＝原因。沒有等級、沒有時機那幾個字
    //   狀態 st10：can（按得下去）｜live（這一手正在播）｜used（A 面播過、等看穿）｜done（播完了）｜idle（現在播沒用：聲望是滿的／他只剩一張）
    function st10(X, v) { return X.why == null ? 'can' : X.on === v.n ? 'live' : X.why === 'used' || X.why === 'done' ? X.why : 'idle'; }
    function tile10Text(X, v) {
      const st = st10(X, v), L = U10.tile || {};
      return st === 'can' ? (X.heal > 0 && L.heal ? fillT(L.heal, { n: X.heal }) : X.take > 0 && L.cut ? fillT(L.cut, { n: X.take }) : X.short || X.text || '') : st === 'live' ? L.live || '' : st === 'used' ? own10(X, L) : st === 'done' ? L.done || '' : (U10.why || {})[X.why] || '';
    }
    // 等看穿的那兩個字：會掀開他那張的王牌（Filth、’77 Live）掀開的那一手不算你看穿的＝寫「自己看穿」（不然剛掀開他就看到「看穿他，再播一次」，像是已經成立了）
    //   tab＝打開唱片時底下那排的小格（最窄 46 px）：用短的那句，兩行各兩個字
    //   （2026-12-30）標真假、靠名盤才剋中的那幾張一樣：那一手不算看穿，寫「自己看穿」
    const OWN9 = ['reveal', 'mark', 'tieHit', 'rev', 'improv'];
    function own10(X, L, tab) { return (X && OWN9.includes(X.op) && !((E.ace9(content) || {}).flip || {}).open && (tab && L.usedOpenTab || L.usedOpen)) || L.used || ''; }
    const two10 = v => (v.enc && v.enc.state === 'idle' && v.enc.lit != null ? (U10.tile || {}).twice || '' : '');   // 還沒播 A 面就看穿過他了：「王牌×2」＝這一場可以播兩次
    const br10 = t => String(t || '').split('／').map(esc).join('<br>');
    function apexTile10(v, c) {
      const X = v.apex, st = st10(X, v), t = tile10Text(X, v), B = X.side === 'B' && st === 'can', two = two10(v);
      const lab = (T('aceSlot') || '') + (two ? ' ' + two : '') + '：' + title(c) + '。' + (X.text || '') + (st === 'can' ? (B ? (U10.sideB || '') + '，' + (U10.st || {}).can : (U10.st || {}).can || '') : t.replace(/／/g, '')) + '（' + (U10.hold || '') + '）';
      return `<div class="tile ace apx a10 ${st}${B ? ' sb' : ''}${S.apxOpen ? ' apxon' : ''}" data-tut="hand-ace" data-card="${esc(c.id)}" data-i="ace" data-apex="${st}">`
        + `<button type="button" class="cvw" data-tut="card-ace" data-act="pick" aria-label="${esc(lab)}">${img(c)}<span class="a10t">${esc(B ? U10.sideB || '' : T('aceSlot') + two)}</span><span class="a10b${t.includes('／') ? ' two' : ''}">${br10(t)}</span></button></div>`;
    }
    function apexTileHTML(v, c) {
      if (v.apex && v.apex.v10) return apexTile10(v, c);
      const X = v.apex, U = apxUI(), st = apexState(X, v), tm = tmOf(X);   // 封色生效那手的小字＝「這手」
      const lt = apexLab(X, v), lab = lt ? `<span class="apxs${st === 'live' ? ' on' : ''}">${esc(lt)}</span>` : '';
      const et = encTagHTML(v), ea = et ? '・' + encTagText(v.enc) : '';   // 第 I 波翻面：封面下緣的籤（能力那行「這手／整場／用過」往上挪一格）
      const lv = X.lv > 1 ? fillT(asxUI().lv || 'Lv{n}', { n: X.lv }) : '';   // v6 第 3 段王牌養成：右上角標（Lv2 起；view.apex.lv）
      return `<div class="tile ace apx ${st}${X.live === 'hold' ? ' hold' : ''}${S.apxOpen ? ' apxon' : ''}${encCls(v)}${et ? ' etag' : ''}" data-tut="hand-ace" data-card="${esc(c.id)}" data-i="ace" data-apex="${st}">`
        + `<button type="button" class="cvw" data-tut="card-ace" data-act="pick" aria-label="${esc(T('aceSlot') + '：' + title(c) + '・' + X.name + '（' + tm + '）' + (lv ? '・' + lv : '') + ea)}">${img(c)}<span class="acetag">${esc(U.slot || T('aceSlot'))}</span>${lab}${X.live === 'hold' ? '<i class="apxdot" aria-hidden="true"></i>' : ''}${lv ? `<span class="lvb" aria-hidden="true">${esc(lv)}</span>` : ''}${et}</button></div>`;
    }
    function apexTileEl() { return els.tiles.querySelector('.tile[data-i="ace"]'); }
    function ensureApexEls() {
      if (els.apx) return;
      els.apx = document.createElement('div'); els.apx.className = 'apx-box'; els.apx.dataset.tut = 'apex-box'; els.apx.setAttribute('role', 'dialog'); els.apx.hidden = true;
      root.appendChild(els.apx);
      els.apxf = document.createElement('div'); els.apxf.className = 'apxf'; els.apxf.setAttribute('aria-live', 'polite'); els.apxf.hidden = true;
      els.table.appendChild(els.apxf);
    }
    function apexBoxHTML(X) {
      if (X.v10) {                                         // v10（切磋、舊存檔的牌桌）：做什麼、現在播會怎樣、按鈕
        const nt = now10(S.v);
        return `<div class="hd"><b>${esc(T('aceSlot'))}</b>${S.v.enc ? `<span class="tm">${esc(X.side === 'B' ? U10.sideB || '' : U10.sideA || '')}</span>` : ''}</div><p class="tx">${esc(X.text)}</p>`
          + `<div class="ft"><small>${esc(nt)}</small><button type="button" class="go key" data-tut="apex-go"${X.can ? '' : ' disabled'}>${esc(X.side === 'B' ? U10.goB || '' : U10.go || '')}</button></div>`;
      }
      const U = apxUI(), tm = tmOf(X);
      const el = encLineOf(S.v), en = el && S.v.enc.state !== 'done' ? `<p class="enc ${encTone(S.v.enc)}">${esc(el)}</p>` : '';   // 第 I 波翻面：這張的條件與加成（用掉了就不寫）
      return `<div class="hd"><b>${esc(X.name)}</b><span class="tm">${esc(tm)}</span></div>`
        + (X.used ? `<p class="tx used">${esc(U.usedNote || '')}</p>${en}`
          : `<p class="tx">${esc(X.text)}</p>${en}<div class="ft">${X.full ? `<small class="full">${esc(U.full || '')}</small>` : `<small>${esc(U.noStar || '')}</small>`}<button type="button" class="go key" data-tut="apex-go"${X.can ? '' : ' disabled'}>${esc(U.use || '')}</button></div>`);   // 只會回聲望的王牌、聲望滿＝不能發動，寫原因
    }
    // 能力框：右緣對齊王牌格（夾在左右 16 px 裡）；放在提示框上面（蓋牌桌那兩格：出牌前只有蓋著的封套與空格）——要發動之前還看得到提示那句。
    //   提示框上面放不下（很矮的盤面）才放王牌格正上方
    function placeApex() {
      if (!els.apx || els.apx.hidden) return;
      const tl = apexTileEl(); if (!tl) return;
      // v7：左緣對齊你那格、右緣＝盤面右邊 −12（先定寬再量高：下緣照舊貼提示框上面，往上長）
      const spr = V7 && els.sp ? els.sp.getBoundingClientRect() : null, v7x = spr && spr.width > 0 ? Math.round(spr.left - root.getBoundingClientRect().left) : null;   // v10：你那格沒有寬度（新牌桌的殼）＝照舊靠右緣放，不然視窗寬過 430 會跑到盤面外面
      if (v7x != null) { els.apx.classList.remove('v7s'); els.apx.style.maxWidth = 'none'; els.apx.style.width = Math.max(150, Math.round(root.getBoundingClientRect().width - 12 - v7x)) + 'px'; }
      const tr = tl.getBoundingClientRect(), rr = root.getBoundingClientRect(), bw = els.apx.offsetWidth, bh = els.apx.offsetHeight;
      const hr = els.hint.getBoundingClientRect(), tb = els.table.getBoundingClientRect();
      const left = v7x != null ? v7x : Math.max(16, Math.min(rr.width - 16 - bw, tr.right - rr.left - bw));
      const overHint = hr.height ? hr.top - rr.top - bh - 8 : -1, floor = tb.top - rr.top + 2;
      els.apx.style.left = Math.round(left) + 'px';
      if (v7x != null) { els.apx.style.top = Math.round(apexTop7(bh, tr, rr, hr, tb)) + 'px'; return; }
      els.apx.style.top = Math.round(overHint >= floor ? overHint : Math.max(4, tr.top - rr.top - bh - 6)) + 'px';
    }
    // v7：框縮窄以後變高（375 寬：四行字 174px、五行字 190px；舊的 230 寬只有 110px），矮盤面的第 1 手放不進「牌桌上緣到提示框」之間，會掉到王牌格正上方、蓋住提示那句。
    //   要發動之前要看得到提示，所以：(1) 上緣最高到他的聲望條下面 2px（不是牌桌上緣）；(2) 跟提示框的縫 8px，不夠就縮，最少 3px；
    //   (3) 還放不下＝精簡版 .v7s（註腳「王牌不比星。」收掉、內距縮小；「聲望是滿的」那句是不能發動的原因，不收）再量一次；(4) 再不行才照舊放王牌格正上方
    function apexTop7(bh, tr, rr, hr, tb) {
      const hp = els.ehp ? els.ehp.getBoundingClientRect() : null, fl = (hp && hp.height ? hp.bottom : tb.top) - rr.top + 2;
      const room = h => (hr.height ? hr.top - rr.top - h - fl : -1);
      if (room(bh) < 3) { els.apx.classList.add('v7s'); const h2 = els.apx.offsetHeight; if (room(h2) >= 3) bh = h2; else els.apx.classList.remove('v7s'); }
      const r = room(bh);
      return r >= 3 ? hr.top - rr.top - bh - Math.min(8, r) : Math.max(4, tr.top - rr.top - bh - 6);
    }
    // ---- v10 王牌點開的那一頁（新牌桌；跟打開一張唱片同一個殼：大封面、右欄、底下那排小封面） ----
    //   封面：金框、左上「王牌」、底下實色一條寫它做什麼（一句話）與專輯；右欄：A 面、B 面各一塊（可以播／要看穿他／正在播／播過了）、金色大鈕「播這張」；
    //   封套那一排底下空出來的那一條（打開唱片時放詞的地方）寫「現在播：…」＝照場上算好的結果，或現在不能播的原因
    function look10(v) {
      let L = null; try { L = (typeof E.apexLook === 'function' && E.apexLook(duel)) || null; } catch (_) { return null; }
      // 並列最高的那幾張、會留著安全那一面的那幾張：引擎的張數跟 view().words 同一份算法（v9Cell），寫幾張＝真的翻綠幾張
      return L;
    }
    function now10(v) {
      const X = v && v.apex; if (!X || (content.quiet && content.quiet.on && (X.why === 'full' || X.why === 'done'))) return '';
      const N = U10.now || {}, st = st10(X, v), L = look10(v);
      if (X.why != null) return st === 'live' ? N[{ boom: 'liveBoom', rest: 'liveRest', improv: 'liveImprov', steal: 'liveLend', guest: 'liveLend' }[X.op]] || (X.stay && (X.op === 'guard' ? N.liveGuard : X.op === 'crit' ? N.liveCrit : N.liveStay)) || (X.duo && N.liveDuo) || N.live || '' : (X.why === 'used' && OWN9.includes(X.op) && !((E.ace9(content) || {}).flip || {}).open && N.usedOpen) || N[X.why] || '';   // 會掀開他那張的王牌：掀開的那一手不算看穿，要自己看穿一次
      if (!L) return '';
      const nb = Array.isArray(v.eBacks) ? v.eBacks.length : 0;   // 他沒說要出哪張（或切磋沒有封套）＝照張數寫，不寫「他只掛一張」；剋不剋得動說不準＝寫它做什麼
      const k = L.op === 'theirStar' ? (L.any ? 'theirAny' : L.n > 0 ? 'theirStar' : L.up > 0 ? 'theirUp' : L.may > 0 && N.theirMay ? 'theirMay' : X.stay && N.theirStay ? (L.can && N.theirAny ? 'theirAny' : 'theirStay') : 'theirNone')
        : L.op === 'reveal' ? (L.any ? (nb > 2 ? 'reveal3' : nb === 2 ? 'reveal2' : nb === 1 ? 'reveal1' : 'revealAny') : L.two ? 'reveal2' : 'reveal1') : L.op === 'resay' && !L.attr ? 'resay0' : L.op === 'resay' && N.resayTo && (L.to || []).length ? 'resayTo' : L.op === 'deckCut' && L.hit > 0 && N.deckCutHit ? 'deckCutHit' : L.op === 'tieHit' ? (L.any ? 'tieHitAny' : L.n > 0 ? 'tieHit' : 'tieHitNone') : L.op === 'eOne' ? (L.n > 0 ? 'eOne' : 'eOneNone')
        // 三十張名盤的另外 18 張
        : L.op === 'revenge' ? (L.n > 0 ? 'revengeN' : 'revenge') : L.op === 'improv' ? (L.n > 0 ? 'improvN' : 'improv') : L.op === 'aged' ? (L.n > 0 ? 'agedN' : 'aged')
        : L.op === 'rev' ? (L.any ? 'revAny' : L.n > 0 ? (L.less > 0 ? 'revLess' : 'rev') : 'rev0') : L.op === 'sweep' ? (L.any ? 'sweepAny' : L.hits > 0 ? 'sweep' : 'sweep0') : L.op;
      return fillT(N[k], Object.assign({}, L, { a: ZH[L.attr] || '' }, k === 'theirMay' ? { n: L.may } : k === 'resayTo' ? { b: L.to.map(a => ZH[a]).join(N.or || '或') } : {}));
    }
    function cover10(v, c) {
      const X = v.apex, sub = [c.artist ? esc(c.artist) : '', c.year ? '・' + esc(String(c.year)) : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('');   // 專輯／藝人／年份各一段：放不下的整段不寫（不切成「Bob Mar…」），全文在「i」
      const AB = (((content.v9 || {}).ace || {}).abil || {})[c.id] || {}, nm = AB.name ? `<span class="a10nm">${esc(AB.name)}${AB.src ? `<i>${esc('〈' + AB.src + '〉')}</i>` : ''}</span>` : '';   // 歌名＋原文（店主 2026-12-31「怎麼這一頁沒有寫歌名？」）：跟挑名盤、唱片資訊同一個寫法
      return `<button type="button" class="v9cv a10" data-tut="v9-cover" data-card="${esc(c.id)}" aria-label="${esc(T('aceSlot') + '：' + title(c))}${AB.name ? '，' + esc(AB.name + (AB.src ? '〈' + AB.src + '〉' : '')) : ''}（${esc(U10.hold || '')}）">${v9BigImg(c)}`
        + `<span class="a10tag" aria-hidden="true">${esc(T('aceWord'))}</span>`
        + `<span class="a10cap">${nm}<b data-t="${esc(X.text || '')}">${esc(X.text || '')}</b><small aria-hidden="true"><span>《${esc(c.album || '')}》</span>${sub}</small></span></button>`
        + `<button type="button" class="v9i" data-tut="v9-info" aria-label="${esc(T('rcCover', { t: title(c) }))}"><i aria-hidden="true">i</i></button>`;
    }
    // 那句照標點斷成一行或兩行（不從詞中間斷開），17 px 放不下就縮到 14；最後一行右邊讓開「i」那顆。還是放不下＝照瀏覽器自己斷
    function fitCap10() {
      const b = els.v9o && els.v9o.querySelector('.v9cv.a10 .a10cap b'), w = b ? b.parentNode.clientWidth - 20 : 0; if (!b || !(w > 0) || b.dataset.w === String(w)) return;
      b.dataset.w = String(w);
      const sm = b.nextElementSibling, al = sm && sm.firstElementChild; if (al) { sm.classList.remove('lg'); if (al.scrollWidth > al.clientWidth + 1) sm.classList.add('lg'); }   // 專輯名一行放不下＝排兩行、只寫專輯名（Hear Nothing See Nothing Say Nothing）
      const seg = String(b.dataset.t || '').match(/[^，。]+[，。]?/g) || [], em = s => [...s].reduce((n, ch) => n + (ch === ' ' ? .3 : /[\x21-\x7e]/.test(ch) ? .6 : 1), 0);
      for (let fs = 17; fs >= 14; fs--) {
        const L = []; for (const s of seg) { const k = L.length - 1; if (k >= 0 && (em(L[k]) + em(s)) * fs <= w - (s === seg[seg.length - 1] ? 36 : 0)) L[k] += s; else L.push(s); }
        if (L.length && L.length <= 2 && L.every((s, i) => em(s) * fs <= w - (i === L.length - 1 ? 36 : 0))) { b.style.fontSize = fs + 'px'; b.innerHTML = L.map(s => `<span>${esc(s)}</span>`).join(''); return; }
      }
      b.style.fontSize = '14px'; b.textContent = b.dataset.t || '';
    }
    function col10(v) {
      const X = v.apex, U = U10.st || {}, B = X.side === 'B', can = X.why == null, on = X.on === v.n, Q = v.enc;
      // A 面：沒播＝可以播；播了＝這一手正在播、之後播過了。B 面：這一場還沒看穿他＝要看穿他；看穿了＝可以播；播了＝同上。切磋沒有 B 面（沒有 view.enc）
      //   有得播、但這一手播了沒用（聲望是滿的、他只剩一張、這一手已經在播）＝「先留著」，不亮金框（底下大鈕是灰的，兩邊要說同一件事）
      //   金框的那一塊長得跟唱片頁「或改出」那幾顆一樣：點下去就播（同底下的大鈕，見 apxTap9）
      const av = can ? 'can' : 'hold', q = Q ? Q.state : null, sa = q === 'idle' ? av : on && q !== 'done' ? 'live' : 'done', sb = !Q || Q.lit == null ? 'lock' : q === 'done' ? (on ? 'live' : 'done') : q === 'idle' ? 'next' : av;
      const side = (k, t, s) => `<span class="a10s ${s}" data-side="${k}"><b>${esc(t || '')}</b><small>${esc(U[s] || '')}</small></span>`;
      const w = can ? (B ? U10.goB : U10.go) || '' : !on && X.why === 'used' ? own10(X, U10.off || {}) : (U10.off || {})[on ? 'live' : X.why] || '';
      return (Q ? side('A', U10.sideA, sa) + side('B', U10.sideB, sb) : '')
        + `<button type="button" class="a10go${can ? '' : ' off'}" data-tut="apex-go"${can ? '' : ' aria-disabled="true"'} aria-label="${esc(w.replace(/／/g, '') + '：' + (X.text || ''))}">${can ? '<i class="nt" aria-hidden="true">♪</i>' : ''}<span class="gw">${br10(w)}</span></button>`;
    }
    function openApex9() {
      const v = S.v, c = v && v.aceCard; if (!c || !gate({ kind: 'apex', op: 'open' })) return false;
      const f9 = Fx(); if (S.v.apex && S.v.apex.why == null && f9 && f9.music && f9.music.preload) try { f9.music.preload([songCard(c)], { cue: true }); } catch (_) {}   // 打開看的時候先抓，按下去歌名跟歌一起出來
      if (cut10(c)) window.DipLabCutin.preload();
      ensureApexEls();
      const had = !!S.sel;
      S.apxOpen = true; S.apxAt = performance.now();
      if (had) { S.sel = null; S.openTap = null; }
      renderPop(); layoutHand(true); renderTri(); renderSlot('p');
      holdSleeve('p', c, true);
      sfx('select');
      log('apex:open');
      if (had) emit('selected', null);
      emit('apex', { open: true });
      return true;
    }
    // 玩家收起來（再點一次、點旁邊、Esc）：先問教學；換手、打完、放下去的那幾處直接 closeApex
    function userCloseApex() { return gate({ kind: 'apex', op: 'close' }) ? closeApex() : false; }
    function apxTap9(t, ev) {
      let x;
      if (!canAct()) return;
      const young = !!(ev && ev.isTrusted) && performance.now() - S.apxAt < 300;   // 點開那一下的雙擊第二下
      if ((x = t.closest('.a10go, .a10s.can'))) { if (!young && !fireApex()) bumpEl(x); return; }
      if ((x = t.closest('.v9i'))) { const c = S.v.aceCard; if (c && !young) openInfo(c, 'hand-ace'); return; }
      if ((x = t.closest('.v9tab'))) {
        if (x.dataset.i === 'ace') { if (!young) userCloseApex(); return; }
        const i = +x.dataset.i; if (!cardOf(S.v, i)) return;
        S.apxOpen = false;                                  // 換去看另一張唱片（不收回手牌再打開）：教學沒放行就回到王牌這一頁
        if (!v9Lift(i, ev && ev.detail ? { x: ev.clientX, y: ev.clientY } : null)) { S.apxOpen = true; bumpEl(x); return; }
        emit('apex', { open: false });
        return;
      }
      if (t.closest('.v9col')) return;                       // 右欄的空白、A／B 面那兩塊：什麼都不做
      if (!young) userCloseApex();                           // 再點大封面、點縫＝收起來
    }
    function openApex() {
      const v = S.v, X = v && v.apex; if (!X || !canAct()) return false;
      if (apx9()) return openApex9();
      if (X.v10 && !gate({ kind: 'apex', op: 'open' })) return false;
      ensureApexEls();
      S.v9ret = V9B && S.sel ? { i: S.sel.i, attr: S.sel.attr, id: (cardOf(v, S.sel.i) || {}).id } : null;   // 新牌桌：從打開的那張點王牌頁籤開能力框，再點王牌收起來時回到那張（J-ux 5-4）
      if (S.sel) clearSel();
      els.apx.innerHTML = apexBoxHTML(X); els.apx.setAttribute('aria-label', (X.v10 ? T('aceSlot') : X.name) || '');
      els.apx.classList.toggle('v7n', V7); els.apx.classList.toggle('t10', !!X.v10);   // v7：框縮窄（左緣對齊你那格），不蓋他那格的色背（裁定 13）
      els.apx.hidden = false; S.apxOpen = true; S.apxAt = performance.now();
      const tl = apexTileEl(); if (tl) tl.classList.add('apxon');
      placeApex();
      if (!rm()) A(els.apx, [{ opacity: 0, transform: 'translateY(6px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
      sfx('select');
      if (!X.used && !X.v10) hint('tip_apex', ['hand-ace']);
      log('apex:open');
      emit('apex', { open: true });
      return true;
    }
    function hideApxf() { if (els.apxf && !els.apxf.hidden) { els.apxf.hidden = true; clearTimeout(S.apxfT); } }
    function closeApex() {
      if (!S.apxOpen) return true;
      S.apxOpen = false;
      if (els.apx) els.apx.hidden = true;
      const tl = apexTileEl(); if (tl) tl.classList.remove('apxon');
      if (V9B && root.classList.contains('v9apx')) { renderPop(); if (!S.sel) holdSleeve('p', null); }   // v10：收掉大封面那一頁
      emit('apex', { open: false });
      return true;
    }
    function apexTap() {
      if (!canAct()) return false;
      if (!S.apxOpen) return openApex();
      if (A10()) return userCloseApex();
      closeApex();
      const r = S.v9ret; S.v9ret = null;
      if (V9B && r && !S.sel) { const c = cardOf(S.v, r.i); if (c && c.id === r.id && (v9Rest(r.i) || legal(r))) applySel({ i: r.i, attr: r.attr }, c); }
      return true;
    }
    // 發動（＝按「發動」）：engine.activateApex（不推進手數、不取亂數）；演出 ≤400 ms＋提示框下面那行 1.2 秒
    function fireApex(pick) {
      if (!canAct() || typeof E.canApex !== 'function' || !E.canApex(duel)) return false;
      if (A10() && !gate({ kind: 'apex', op: 'use' })) return false;
      if (S.v.apex && S.v.apex.op === 'fetch' && pick == null && packOn() && !S.auto) return fetchOpen();   // v188 再見理想：先挑好哪一張才播
      if (S.v.apex && CHOOSE9.includes(S.v.apex.op) && pick == null && V9B && apx9() && !S.auto) return chooseOpen(0);   // 沒簽約、外援、砸場、關門：先挑好才播
      if (apx9()) return fireApex9(pick);
      let evs; try { evs = E.activateApex(duel, pick) || []; } catch (e) { console.error(e); return false; }
      const ev = evs.find(e => e.t === 'apex'); if (!ev) return false;
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      closeApex();
      S.apxEv = ev;
      const n0 = S.v ? (S.v.pile | 0) + (S.v.eHandN | 0) : 0;   // v6 第 3 段 debuff：拿牌之前「他還有 N 張」
      S.v = view();
      renderHand(S.v); renderHint(S.v); renderP(S.v, { keepHp: true });
      if ((V7 || A10()) && preSlot('e')) renderSlot('e');   // v7：拿牌（那一色剩哪幾張變了）、封色之後色背與詞照新的畫
      if (Array.isArray(ev.cut)) cutFx(ev.cut, n0);          // 他的牌組少 n 張：條跟著少（被拿掉的那幾格閃紅收掉）＋被拿掉的封面蓋章飛走
      if (ev.seal) sealFx();                                  // 封色：提示框角上的章（發動那手灰「下一手封：冷門」）蓋下去
      const U = apxUI(), tl = apexTileEl(), cv = tl && tl.querySelector('.cvw');
      if (cv && !rm()) {
        A(cv, [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)', offset: .35 }, { transform: 'translateY(0)' }], { duration: 360, easing: 'cubic-bezier(.2,.7,.3,1)' });
        const sw = document.createElement('span'); sw.className = 'apxsw'; cv.appendChild(sw);
        const a = A(sw, [{ backgroundPosition: '120% 0' }, { backgroundPosition: '-20% 0' }], { duration: 400, easing: 'ease-out' });
        const rmv = () => sw.remove(); if (a) a.finished.then(rmv, rmv); else later(rmv, 400);
      }
      sfx('readHit');
      // 提示框下面那一行：「王牌《Filth》：揭穿髒招」1.2 秒；專輯名太長只截專輯名（能力名一定看得到）。點唱片（相剋圖那行出來）、出手時就收掉，不蓋那行、不蓋結果框
      ensureApexEls();
      const f = els.apxf, fp = String(U.fired || '').split('{album}'), alb = (ev.card && ev.card.album) || '', nm = (S.v && S.v.apex && S.v.apex.v10 && S.v.apex.short) || ev.name || '';
      f.innerHTML = fp.length === 2 ? `<span class="f0">${esc(fillT(fp[0], { name: nm }))}</span><span class="al">${esc(alb)}</span><span class="f1">${esc(fillT(fp[1], { name: nm }))}</span>`
        : `<span class="f1">${esc(fillT(U.fired, { album: alb, name: nm }))}</span>`;
      f.hidden = false; clearTimeout(S.apxfT);
      if (!rm()) A(f, [{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
      S.apxfT = later(() => { f.hidden = true; }, 1200);
      if ((ev.heal | 0) > 0) { setHp(els.php, els.phpn, S.v.pHp, S.v.pMax, true); floatAt(els.phpn, fillT(U.healToast, { n: ev.heal }), 'g'); }
      log('apex:fire:' + ev.id);
      onEvent(ev);
      emit('apex', ev);
      return true;
    }
    // ---- v10 播下去那一段（約 1.4 秒；點一下畫面＝直接看結果；減少動態＝大字照停、東西不飛；?fast=1＝不等）----
    //   老闆把王牌放上店裡那台唱盤（舞台上看得到、那首歌響起來，留到這一手有人贏了換別張）；
    //   他那句話的位置蓋一條金底大字「♪《專輯》／做了什麼」；然後落在它碰到的東西上：回聲望＝你的條長回來、掀開／封住／拿走＝他那一排封套當場換樣子、剋得動＝你台上的詞翻成「剋他」。
    //   那個樣子一直留到揭曉（view() 給的，重新整理也在）。S.apxRun＝這一段；S.busy 開著＝不能出唱片
    //   v193（店主 2026-12-31 定案）：C.v9.ace.cutin 開著（v194 起每一張），名盤改演「甩出唱片」（cutin.js：你捏的那個人把唱片往對手那邊甩、掃回來就是歌名），演完效果才落下、金底那一條寫做了什麼（回聲望的不寫，數字自己會飄）
    //   content 的 abil：src＝歌名原文、play＝那首歌的試聽（專輯平常放的是別首時才寫；發動時放這一首）
    const cut10 = c => { const X9 = ((content.v9 || {}).ace) || {}, X = c && (X9.abil || {})[c.id]; return !FAST && window.DipLabCutin && X9.cutin && X ? X : null; };
    const songCard = c => { const X = cut10(c); return X && X.play ? Object.assign({}, c, { previewUrl: X.play }) : c; };
    function fireApex9(pick) {
      const v0 = S.v, c = v0.aceCard;
      let evs; try { evs = E.activateApex(duel, pick) || []; } catch (e) { console.error(e); return false; }
      const ev = evs.find(e => e.t === 'apex'); if (!ev) return false;
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      closeApex();
      S.apxEv = ev; S.busy = true;
      S.pendHand = null; S.goPt = null;                      // goPt＝上一手點掉結果框的那一點（只擋那一手的連點）：留著會讓「演到一半點台上那張」剛好同一處的那張打不開（v143 審查）
      const run = S.apxRun = { ev, skip: false, t: performance.now(), at: S.down ? { x: S.down.x, y: S.down.y } : null };
      const v1 = view();
      root.classList.add('a10run');
      stg('deck', { rec: { attr: aceAx(v0), card: c.id, kind: 'ace' }, state: 'spin', by: 'p' });
      sfx('needle');
      const f = Fx(); if (f && f.music && typeof f.music.play === 'function') try { const p = f.music.play(songCard(c), muLive() ? { fadeMs: 500, tone: muTone(c) } : { fadeMs: 500, maxMs: 9000 }); if (p && p.then) p.then(ok => { if (ok && muLive() && !S.ending) { f.music.tone(muTone(c), 300); muHold(8000); } }, () => {}); } catch (e) { console.error(e); }
      const cut = cut10(c), say = ev.op === 'heal' || ev.op === 'loan'; if (!cut) ban10(v1, ev, c);
      const br = () => run.skip || S.destroyed, quick = rm() || FAST;   // 減少動態：不飛、不放大，但那句大字照樣停在畫面上（跟 fx.js 其他大字一樣）；?fast=1（測試）才整段不等
      (async () => {
        if (cut) { await cutIn10(cut, br, quick); if (S.destroyed) return; if (!run.skip && !say) ban10(v1, ev, c); }   // 演完才寫「做了什麼」（聲望直接飄數字的那兩種不用寫）
        else if (!FAST) await wait(520, br);
        if (S.destroyed) return;
        S.v = v1;                                            // 效果落在它碰到的東西上
        land10(v0, v1, ev, quick);
        if (!FAST) await wait(cut && !say ? 1300 : 900, br);
        if (S.destroyed) return;
        if (els.a10b) els.a10b.hidden = true;
        root.classList.remove('a10run');
        S.apxRun = null; S.busy = false;
        if (S.relHp) relHp();                                // 演到一半按了跳過教學：他的聲望上限已經縮了，現在就換上去（原本整手停在 3/19，v143 審查）
        renderHint(S.v); renderHand(S.v); renderSlot('e'); renderSlot('p'); renderTri();
        log('apex:done:' + ev.id);
        emit('apexDone', ev);
        if (V9B) pendGo();
      })().catch(e => { console.error(e); S.apxRun = null; S.busy = false; root.classList.remove('a10run'); if (els.a10b) els.a10b.hidden = true; S.v = view(); renderAll(); });
      log('apex:fire:' + ev.id);
      onEvent(ev);
      emit('apex', ev);
      return true;
    }
    // 甩出唱片：蓋在他那一排封套到你台上的唱片（兩條聲望都留著看得到）；br＝點一下就直接看結果
    function cutIn10(X, br, still) {
      const q = els.p.querySelector('.hpn'), rr = root.getBoundingClientRect(), k = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1, y = e => (e.getBoundingClientRect().top - rr.top) / k;
      if (!q) return wait(520, br);
      const src = X.src && (((content.v9 || {}).ace || {}).cutSrc || []).includes((S.v.aceCard || {}).tier);   // 這一派寫原文；cut＝大字另外寫法（「|」斷行）
      const SF = { throw: 'pop', sweep: 'scratch', land: 'readHit', out: 'pop' };
      return window.DipLabCutin.play({ host: root, top: Math.round(y(els.table)), bottom: Math.round(y(q)) - 3, name: src ? X.cut || X.src : X.name, label: src ? X.src : X.name, spec: opts.player && opts.player.avatar, still, speed: () => S.speed, paused, stop: br, cue: n => sfx(SF[n]) });
    }
    // 金底那一條：蓋在相剋圖與他那句話上面（提示那一帶）
    function ban10(v, ev, c) {
      if (!els.a10b) { els.a10b = document.createElement('div'); els.a10b.className = 'a10ban'; els.a10b.setAttribute('role', 'status'); els.table.appendChild(els.a10b); }
      const Q = U10.big || {}, k = ev.op === 'heal' ? 'heal' : ev.op;
      els.a10b.innerHTML = `<small>♪《${esc(c.album || '')}》${ev.side === 'B' ? '・' + esc(U10.sideB || '') : ''}</small><b>${esc(fillT(Q[k], { n: ev.op === 'heal' || ev.op === 'loan' ? ev.heal | 0 : Array.isArray(ev.cut) ? ev.cut.length : ev.ax ? ev.ax.n | 0 : ev.op === 'revenge' ? ev.star | 0 : ev.op === 'smash' ? ev.hit | 0 : 0, x: ZH[ev.seal] || '' }))}</b>`;
      els.a10b.hidden = false;
      if (!rm()) A(els.a10b, [{ opacity: 0, transform: 'scaleX(.7)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    function land10(v0, v1, ev, quick) {
      const op = ev.op;
      if (op === 'heal' || op === 'loan') { setHp(els.php, els.phpn, v1.pHp, v1.pMax, true); if (ev.heal > 0) floatAt(els.phpn, '+' + (ev.heal | 0), 'g'); sfx('readHit'); }
      if (ev.pay > 0) { setHp(els.php, els.phpn, v1.pHp, v1.pMax, true); floatAt(els.phpn, '−' + (ev.pay | 0), 'r'); }   // 播之前先付的聲望（關門、正負號、沒有拍子）
      if (ev.hit > 0) { setHp(els.ehp, els.ehpn, v1.eHp, v1.eMax, true); floatAt(els.ehpn, '−' + (ev.hit | 0), 'g'); }   // 拿走一張、他再少幾點聲望（侵蝕）
      // 拿走：原本那幾格先往上飛走，再畫剩下的
      const ghosts = [];
      if (Array.isArray(ev.cut) && ev.cut.length && !quick && els.v9s && !els.v9s.hidden) {
        const rr = root.getBoundingClientRect(), left = (v1.eBacks || []).slice(), gone = [];
        (v0.eBacks || []).forEach((b, k) => { const j = left.findIndex(x => (b.hid ? x.hid || x.rev : x.a === b.a && !!x.ace === !!b.ace)); if (j >= 0) left.splice(j, 1); else gone.push(k); });
        gone.slice(0, ev.cut.length).forEach(k => {
          const el = els.v9s.querySelector(`.bk[data-k="${k}"] .sq`), r = el && el.getBoundingClientRect(); if (!r || !r.width) return;
          const g = el.cloneNode(true); g.className = 'sq a10fly'; g.style.cssText = `left:${Math.round(r.left - rr.left)}px;top:${Math.round(r.top - rr.top)}px;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px`;
          const bk = el.parentNode; g.dataset.a = bk.dataset.a || ''; if (bk.classList.contains('hid')) g.classList.add('hid');
          ghosts.push(g);
        });
      }
      const F = op === 'fetch' ? ev.fetch : null, LN = ev.lend || null, SM = ev.smash || null, F9 = F || LN || SM, fr = F9 && !quick ? rectOf(els.tiles.querySelector(`.tile[data-i="${F9.i}"] .cv`)) : null;
      renderV9Backs(); renderHand(v1);
      if (V9B) { renderP(v1, { keepHp: true }); renderTri(); if (v1.apexReveal || v1.rest9 || ev.seal) renderHint(v1); }   // 接下來好幾手的小牌子、相剋反過來的圖、真話／在唬你、換過的那句話
      if (LN) { if (!quick) { slotGone(fr, (content.cards || {})[LN.out]); riseIn(LN.i); } sfx('pop'); }   // 沒簽約、外援：原本那張先讓開，借來的上台
      if (SM) { if (!quick) { if (CD) wearGone(fr, SM.card || (content.cards || {})[SM.id], false); else slotGone(fr, (content.cards || {})[SM.id]); riseIn(SM.i); } sfx('scratch'); }   // 砸場：裂開往下掉，背包補一張
      if (F) { if (!quick) poolTurn(fr, (content.cards || {})[F.out], F.i); sfx('pop'); }   // 換下去的那張飛回背包、挑的那張上台（跟平常換手同一段）
      ghosts.forEach((g, i) => {
        els.fx.appendChild(g);
        const a = A(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-26px) rotate(-8deg)', opacity: 1, offset: .35 }, { transform: 'translate(40vw,-120px) rotate(28deg)', opacity: 0 }], { duration: 620, delay: i * 90, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'both' });
        const off = () => g.remove(); if (a) a.finished.then(off, off); else later(off, 620);
      });
      if (ghosts.length) sfx('pop');
      if (quick) return;
      const pop = (el, d) => el && A(el, [{ transform: 'scale(.9)', opacity: .2 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: d || 0, easing: 'cubic-bezier(.2,.7,.3,1)' });
      if (op === 'reveal') { const sq = els.v9s.querySelector('.bk.real .sq'); if (sq) A(sq, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 260, easing: 'ease-out' }); const fg = els.v9s.querySelector('.bk.real .fg'); if (fg) A(fg, [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: 380 }); sfx('flip'); }
      else if (op === 'resay') { const tp = els.v9s.querySelector('.bk.ban .tape'); if (tp) A(tp, [{ opacity: 0, transform: 'translateY(-50%) rotate(-8deg) scale(1.7)' }, { opacity: 1, transform: 'translateY(-50%) rotate(-8deg) scale(1)' }], { duration: 220, easing: 'cubic-bezier(.3,0,.6,1)' }); sfx('scratch'); }
      else if (op === 'rest') { const tp = els.v9s.querySelector('.tape.rst'); if (tp) A(tp, [{ opacity: 0, transform: 'translateY(-50%) rotate(-3deg) scale(1.5)' }, { opacity: 1, transform: 'translateY(-50%) rotate(-3deg) scale(1)' }], { duration: 220, easing: 'cubic-bezier(.3,0,.6,1)' }); sfx('scratch'); }
      else if (op === 'shut') { els.v9s.querySelectorAll('.bk.seal .sld').forEach(w => pop(w)); sfx('scratch'); }
      else if (op === 'mark') { pop(els.hint.querySelector('.ly18')); sfx('readHit'); }
      else if (op === 'sweep') { els.tiles.querySelectorAll('.tile:not(.ace) .cvw').forEach((w, i) => A(w, [{ transform: 'none' }, { transform: 'translateY(-9px)', offset: .4 }, { transform: 'none' }], { duration: 300, delay: i * 55, easing: 'ease-out' })); sfx('needle'); }
      else if (['guard', 'crit', 'boom', 'streak', 'capIn', 'regen', 'ghost', 'stand', 'loan', 'bet'].includes(op)) { const el = op === 'crit' || op === 'bet' ? els.ehp : els.php; if (el) A(el, [{ boxShadow: '0 0 0 0 rgba(184,134,11,0)' }, { boxShadow: '0 0 0 5px rgba(184,134,11,.9)', offset: .35 }, { boxShadow: '0 0 0 0 rgba(184,134,11,0)' }], { duration: 760 }); sfx('readHit'); }   // 擋一次＝你的聲望條亮一圈；看穿兩倍＝他的
      else if (op === 'duo') { els.tiles.querySelectorAll('.tile .v9d2').forEach((w, i) => pop(w, i * 70)); sfx('readHit'); }
      else if (['theirStar', 'tieHit', 'eOne', 'revenge', 'aged', 'rev', 'improv'].includes(op)) { if (op === 'rev') pop(els.tri); els.tiles.querySelectorAll('.tile .v9w.win:not(.d)').forEach((w, i) => { pop(w, i * 70); const q = w.closest('.v7c'); if (q) A(q, [{ boxShadow: '0 0 0 0 rgba(184,134,11,0)' }, { boxShadow: '0 0 0 4px rgba(184,134,11,.9)', offset: .4 }, { boxShadow: '0 0 0 0 rgba(184,134,11,0)' }], { duration: 700, delay: i * 70 }); }); sfx('readHit'); }
    }
    // 台上那一格讓出來：原本那張往下滑、淡掉（from＝換之前的位置）
    function slotGone(from, card) {
      if (!from || !card || rm()) return;
      const rr = root.getBoundingClientRect(), k = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1, w = from.width / k, g = document.createElement('div');
      g.className = 'v9pg'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = img(card);
      g.style.cssText = `left:${(from.left - rr.left) / k}px;top:${(from.top - rr.top) / k}px;width:${w}px;height:${w}px`; root.appendChild(g);
      const a = A(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(34px)', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }), end = () => g.remove();
      if (a) a.finished.then(end, end); else end();
    }
    // ---- v6 第 3 段 debuff 的演出（content.assist；view().eCutIds／eSeal／eSealNext）----
    // 拿牌（deckCut）：「他還有 N 張」那條先重畫成新的張數，剛拿掉的那幾格（新張數…舊張數）閃紅收掉；條上方飄「他的牌組 −n」；
    //   被拿掉的封面（最多兩張）從他那一列下面浮出來、蓋「被拿掉」章、往上飄走（≈1.4 秒；減少動態＝停一下就收）。不吃點擊、不擋出牌
    //   那條張數沒畫的盤面（新牌桌、不限手數的場）：封面對齊他的名字列右緣、浮字飄在他的聲望那裡（少這一段就整個看不到）
    function cutFx(ids, n0) {
      const U = asxUI(), v = S.v; if (!v || S.destroyed) return;
      renderRec(v);
      const n1 = Math.max(0, (v.pile | 0) + (v.eHandN | 0)), bars = els.bars ? [...els.bars.children] : [];
      for (let k = n1; k < Math.min(n0, bars.length); k++) bars[k].classList.add('cut');
      later(() => bars.forEach(b => b.classList.remove('cut')), 900);
      log('apex:cut:' + ids.length);
      if (!ids.length) return;
      const bar = els.rec.getBoundingClientRect().width > 0;
      floatAt(bar ? els.pileTx : els.ehpn, fillT(U.cutFly || '−{n}', { n: ids.length }), V9B ? 'g' : 'r');   // 新牌桌：橘是你吃虧，他少牌是綠
      const rr = root.getBoundingClientRect(), pr = (bar ? els.rec : els.e.querySelector('.nmrow')).getBoundingClientRect(), hb = els.ehp && els.ehp.getBoundingClientRect();
      if (!pr.width) return;
      const box = document.createElement('div'); box.className = 'cutfx'; box.setAttribute('aria-hidden', 'true');
      box.innerHTML = ids.slice(0, 2).map(id => { const c = (content.cards || {})[id]; return c ? `<span class="cc">${img(c)}<b>${esc(U.cut || '')}</b></span>` : ''; }).join('');
      if (!box.innerHTML) return;
      els.fx.appendChild(box);
      box.style.left = Math.round(pr.right - rr.left) + 'px'; box.style.top = Math.round(Math.max(pr.bottom, hb && hb.height ? hb.bottom : 0) - rr.top + (bar ? 6 : 20)) + 'px';   // 他的聲望條下面、右緣對齊「他還有 N 張」（出牌前那裡是牌桌空格）
      const kf = rm() ? [{ opacity: 1 }, { opacity: 1, offset: .85 }, { opacity: 0 }]
        : [{ opacity: 0, transform: 'translate(-100%,6px) scale(.8)' }, { opacity: 1, transform: 'translate(-100%,0) scale(1)', offset: .18 }, { opacity: 1, transform: 'translate(-100%,0) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-100%,-22px) scale(.92)' }];
      box.style.transform = 'translate(-100%,0)';
      const a = A(box, kf, { duration: 1500, easing: 'ease-out', fill: 'forwards' });
      const rmv = () => box.remove(); if (a) a.finished.then(rmv, rmv); else later(rmv, 1500);
    }
    // 封色（seal）：提示框角上一個小章。eSealNext 有、eSeal 還沒＝灰「下一手封：冷門」（發動那手）；eSeal＝生效那手「封：冷門」；到期／沒有＝收起
    function renderSeal(v) {
      const U = asxUI(), x = v && !v.over ? (v.eSeal || v.eSealNext || null) : null;
      let st = els.hint.querySelector('.sealst');
      if (!x || !ZH[x]) { if (st) st.hidden = true; els.hint.classList.remove('sealed'); return; }
      if (!st) { st = document.createElement('span'); st.className = 'sealst'; st.setAttribute('role', 'status'); els.hint.appendChild(st); }
      const on = !!v.eSeal;
      st.className = 'sealst ' + x + (on ? ' on' : ' next'); st.textContent = fillT(on ? (U.seal || '{x}') : (U.sealNext || U.seal || '{x}'), { x: ZH[x] }); st.hidden = false;
      els.hint.classList.add('sealed');
    }
    // ---- v6 第 4 段 gear2（content.gear2；view().g2Start／clash.notes 的 relic）----
    const g2UI = () => (content.gear2 && content.gear2.on === true && content.gear2.ui) || {};
    // 開場 debuff（第 1 手、提示出來前後）：每件生效的配件那顆圖示依序閃一下；拿牌＝照第 3 段拿牌演出（條少一格閃紅、「他的牌組 −n」、被拿掉的封面蓋章）；
    //   扣聲望＝他的聲望條缺口閃一下＋「他的聲望 −n」（兩件都帶＝一次浮合計）。第 1 手結果行最前面寫那幾件的 note（S.g2Notes）
    function g2StartFx(v) {
      S.g2Done = true;
      const L = v.g2Start, R = content.relics || {}, U = g2UI();
      const cut = [].concat(...L.map(x => Array.isArray(x.cut) ? x.cut : [])), hp = L.reduce((a, x) => a + Math.abs(x.eHp | 0), 0);
      S.g2Notes = L.map(x => (R[x.relic] && R[x.relic].note) || '').filter((x, k, a) => x && a.indexOf(x) === k);
      log('g2:start:' + L.map(x => x.relic).join(','));
      const flash = id => { const b = els.relics.querySelector(`[data-relic="${cssEsc(id)}"]`); if (b && !rm()) A(b, [{ transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(184,134,11,0)' }, { transform: 'scale(1.3)', boxShadow: '0 0 0 3px rgba(184,134,11,.65)', offset: .4 }, { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(184,134,11,0)' }], { duration: 700 }); };
      L.forEach((x, k) => later(() => { if (!S.destroyed) flash(x.relic); }, (260 + k * 240) / S.speed));
      const t1 = (520 + L.length * 240) / S.speed;
      if (cut.length) later(() => { if (!S.destroyed && S.v) cutFx(cut, Math.max(0, (S.v.pile | 0) + (S.v.eHandN | 0)) + cut.length); }, t1);
      if (hp > 0) later(() => {
        if (S.destroyed) return;
        floatAt(els.ehpn, fillT(U.hpCut || '−{n}', { n: hp }), 'g');
        if (els.ehp && !rm()) A(els.ehp, [{ filter: 'none' }, { filter: 'drop-shadow(0 0 3px rgba(200,40,30,.9))', offset: .35 }, { filter: 'none' }], { duration: 700 });
        log('g2:hp:' + hp);
      }, t1 + (cut.length ? 380 : 0) / S.speed);
    }
    // 監聽喇叭：他第一次唬人那手揭曉，他那張封面蓋紅章「唬」（樣式同第 3 段看穿章；一場一次，換手收掉）
    function g2Stamp() {
      const U = g2UI(), cv = els.se && els.se.querySelector('.cvw'); if (!cv || !U.stampBluff) return;
      const st = document.createElement('span'); st.className = 'g2st'; st.setAttribute('role', 'status'); st.textContent = U.stampBluff;
      cv.appendChild(st);
      if (!rm()) A(st, [{ transform: 'rotate(-8deg) scale(1.9)', opacity: 0 }, { transform: 'rotate(-8deg) scale(.92)', opacity: 1, offset: .6 }, { transform: 'rotate(-8deg) scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.3,1)' });
      log('g2:stamp');
    }
    function sealFx() {
      const st = els.hint.querySelector('.sealst:not([hidden])'); if (!st || rm()) return;
      A(st, [{ transform: 'rotate(-5deg) scale(1.9)', opacity: 0 }, { transform: 'rotate(-5deg) scale(.92)', opacity: 1, offset: .6 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.3,1)' });
      log('apex:seal');
    }
    // 第 I 波 I-2 耐聽（view.hand 每張有 worn／ear 才畫；SPEC-I §3.6 手牌只兩種記號）：聽膩＝封面淡灰斜紋＋左上紅字「−n」（主打軸那顆屬性鈕旁也寫）；
    //   再一次就膩（ear 1、還沒到最多層）＝左上一顆黃點。沒膩、還早的不畫（第一輪看不到任何新東西）
    function wearMax() { const W0 = (content.wear && typeof content.wear === 'object') ? content.wear : {}; return W0.maxLayers != null ? W0.maxLayers | 0 : 2; }
    // 再出一次就聽膩（黃點、「再一次就膩」、第一次遇到那句）：聽膩是打完這一位才算；這一輪最後那一位打完接著換輪，每張先回幾格（deck.back）＝那一場多撐得住那幾次（v143 審查 words-D：第 5 位那 149 次裡 141 次沒有少星）
    const nearWorn = c => !!c && c.worn != null && c.ear != null && !(c.worn | 0) && wearMax() > 0 && (c.ear | 0) + wearGive() === 1;
    function wearGive() {
      if (!V9B || !duel.deck || !(duel.e && duel.e.pos > 0) || typeof E.roundOf !== 'function' || E.roundOf(duel.e.pos + 1) === E.roundOf(duel.e.pos)) return 0;
      try { return Math.max(0, E.v9Num(duel, 'duel.deck.back', (((content.v9 || {}).duel || {}).rules || {}).deck.back) | 0); } catch (_) { return 0; }
    }
    function wearMark(c) {
      if (c && c.cnd) return { cls: '', html: '', aria: CD ? CD.tileAria(c) : '' };   // 片況：沒有斜紋、−n、黃點，左下那顆貼紙就是；讀屏只念有雜音、快壞的（每張都念太長）
      if (!c || c.worn == null) return { cls: '', html: '', aria: '' };
      const W0 = content.wear && content.wear.ui || {}, n = c.worn | 0;
      if (V7) {   // v7：封面上只留斜紋（店主看過的「這張聽膩了」記號）；「−n」、黃點併進左上的小標（chipHTML），讀屏字照舊
        if (n > 0) return { cls: ' worn', html: '<span class="sk" aria-hidden="true"></span>', aria: '・' + fillT(W0.worn || '', { n }) };
        if (nearWorn(c)) return { cls: ' almost', html: '', aria: '・' + (W0.almost || '') };
        return { cls: '', html: '', aria: '' };
      }
      if (n > 0) return { cls: ' worn', html: `<span class="sk" aria-hidden="true"></span><span class="wn" aria-hidden="true">−${n}</span>`, aria: '・' + fillT(W0.worn || '', { n }) };   // .sk＝斜紋（不用 ::after：打開那張的 ::after 是封面下緣的點擊延伸）
      if (nearWorn(c)) return { cls: ' almost', html: '<i class="al" aria-hidden="true"></i>', aria: '・' + (W0.almost || '') };
      return { cls: '', html: '', aria: '' };
    }
    const lentHTML = c => (c && c.lent && U10.lentWord ? `<span class="lnt" aria-hidden="true">${esc(U10.lentWord)}</span>` : '');   // 名盤「沒簽約」「外援」借來的那張：打完這一手就換回來
    function tileHTML(v, i) {
      const isAce = i === 'ace', c = cardOf(v, i); if (!c) return '';
      if (isAce && v.apex) return apexTileHTML(v, c);
      const et = isAce ? encTagHTML(v) : '', ea = et ? '・' + encTagText(v.enc) : '';   // 第 I 波翻面：封面下緣的籤
      const wm = isAce ? { cls: '', html: '', aria: '' } : wearMark(c);
      // 第 I 波 I-3b：唱片醫生重壓過的（view.hand 那張帶 pressed＝壓的那軸）＝封面右上角小「壓」
      const pzT = !isAce && c.pressed ? String((((content.waveC || {}).ui) || {}).mkPressTag || '') : '';
      if (pzT) { if (!V7) wm.html += `<span class="pz" aria-hidden="true">${esc(pzT)}</span>`; wm.aria += '・' + pzT; }   // v7：「壓」掛在小標下面（chipHTML）
      // v7 休息（REST）：這一格還要休息幾手（0＝可以出）。休息中＝.v7rest（封面壓暗、不畫斜紋）＋休息籤＋aria-disabled，讀屏字接「，休息 n 手」；位置不動、不收起來
      const rn = REST && !isAce ? restAt(v, i) : 0;
      const ra = rn > 0 ? '，' + fillT(UR.rest || '', { n: rn }) : '';
      // v8 唱片籤：封面左下角一行小字（疊著時露出來的那一條也看得到：layoutHand 照露出的寬換直排 .v；休息中疊在休息籤上面）。讀屏字接「・首版」
      const tk = V8T && !isAce && Array.isArray(v.tags) ? v.tags[i] : null, tg = tk ? tagSpan(tk, { tut: 'v8t-' + i }) : '', ta = tg ? '・' + tagName(tk) : '';
      // 新牌桌：屬性標底下的詞（view().words 對齊手牌；王牌＝view().aceWord）。休息中、不舉牌的手＝沒有詞（照樣留「本」那一格）
      let w9 = V9B ? tag9(isAce ? (v.apex ? null : v.aceWord || null) : (Array.isArray(v.words) ? v.words[i] || null : null)) : null;
      const ta9 = V9B && !isAce && w9 ? tutAttr(c) : null;
      if (ta9) w9 = { raise: tagOf9({ i, attr: ta9 }, 'raise'), may: w9.may ? tagOf9({ i, attr: ta9 }, 'may') : null };
      const wa = v9WordsAria(w9), d2 = !isAce && v.apex && v.apex.duo ? mate9({ i, attr: topAttr9(c) }) : null;   // v188 兩張一起出：有得配的那幾張寫「＋n」
      return `<div class="tile${isAce ? ' ace' + encCls(v) : ''}${wm.cls}${rn > 0 ? ' v7rest' : ''}${tg ? ' v8tg' : ''}" data-tut="${isAce ? 'hand-ace' : 'hand-' + i}" data-card="${esc(c.id)}" data-i="${i}">`
        + `<button type="button" class="cvw" data-tut="${isAce ? 'card-ace' : 'card-' + i}" data-act="pick"${rn > 0 ? ' aria-disabled="true"' : ''} aria-label="${esc((isAce ? '名盤：' : '') + title(c) + ta + ea + wm.aria + ra + wa)}（按住看唱片資訊）">${img(c)}${isAce ? `<span class="acetag">${esc(T('aceSlot'))}</span>` : ''}${et}${wm.html}</button>${(V7 || V9B) && !isAce ? chipHTML(c, pzT, w9) : ''}${V9B && isAce && !v.apex ? `<span class="v9aw" aria-hidden="true">${v9WordsHTML(w9)}</span>` : ''}${rn > 0 ? restTagHTML(rn, i) : ''}${d2 ? `<span class="v9d2" aria-hidden="true">${esc(fillU((U10.duo || {}).plus || '', { n: d2.add }))}</span>` : ''}${CD && !isAce ? CD.tileStk(c) : ''}${lentHTML(c)}${tg}</div>`;   // 片況貼紙排在籤前面：籤自己站到它上面（cond.css .cnd~.v8t）
    }
    // 新牌桌：手牌屬性標底下的詞（SPEC D4、D12、D17；v12 D-1 起讀 tag）。實線＝對他說要出的那張、虛線（.d）＝對也可能那張；剋他綠底白字、難剋與比星灰底深字、被剋白底橘框橘字；
    //   'unk'（也可能那張蓋著）＝「？」。兩顆底下留一格給天賦的「本」（.v9h：佔位、不畫）
    function v9WordsHTML(w) {
      return v9WordPair(w) + '<i class="v9h"></i>';
    }
    function v9WordPair(w) {
      const one = (x, d) => !x ? '' : word9(x) ? `<b class="v9w ${x}${d ? ' d' : ''}" data-w="${x}">${esc(word9(x))}</b>` : `<i class="v9w0${d ? ' d' : ''}"></i>`;   // 教學還沒教到的詞：那一格空著，別的詞不往上補
      return w ? one(w.raise, false) + one(w.may, true) : '';
    }
    function v9WordsAria(w) {
      if (!w) return '';
      const say = x => (word9(x) ? (x === 'unk' ? U7B.backHid || W9(x) : W9(x)) : '');
      return (say(w.raise) && U9.wordAria ? '，' + fillU(U9.wordAria, { w: say(w.raise) }) : '') + (say(w.may) && U9.wordMayAria ? '，' + fillU(U9.wordMayAria, { w: say(w.may) }) : '');
    }
    // v7 休息籤（裁定 11）：「休息」＋還要休息幾手。兩種樣子由 layoutHand 照每張露出的寬決定（≥36＝貼封面下緣的橫籤 .h；不到＝左下兩行小籤）；讀屏字在封面那顆鈕
    const restAt = (v, i) => { const R = v && v.rest; return Array.isArray(R) ? Math.max(0, R[i] | 0) : 0; };
    //   .v7rz＝這張露出來的那一條（看不到、不收點擊；寬由 layoutHand 給）：第一次休息的小提示圈的是它，不是整張封面（整張的框會圈到隔壁兩張）
    function restTagHTML(n, i) { return `<span class="v7r" aria-hidden="true"><i class="a">${esc(UR.restTag || '')}</i><b class="n">${n}</b></span><i class="v7rz" data-tut="rest-${i}" aria-hidden="true"></i>`; }
    // v7 手牌小標（PLAN §1-a、h、m；裁定 8、10、14）：每張非王牌的牌一顆，貼封面左上角（打開一張後右邊那疊露的是右緣＝換到右上，layoutHand 給 .r）。
    //   兩行：上＝主打色全名（屬性色底白字）、下＝那一軸的星數（白底黑字；6 星＝整格屬性色實心，不用金色）。
    //   聽膩＝星數旁紅字「−n」（主打軸被扣的那張才寫：星數已經是扣過的）；再出一次就膩＝一顆黃點；唱片醫生壓過＝下面多掛一格「壓」。讀屏字在封面那顆鈕的 aria-label，小標 aria-hidden
    function chipHTML(c, pzT, w9) {
      const a = V9B ? topAttr9(c) : topAttrOf(c), n = starOf(c, a), wn = c.worn == null ? 0 : c.worn | 0;
      const w = wn > 0 && (c.wornAxis == null || c.wornAxis === a) ? `<i class="w">−${wn}</i>` : '';
      const al = nearWorn(c) ? '<i class="al"></i>' : '';
      return `<span class="v7c${V9B && !tutAttr(c) && altAttr9(c) ? ' z10' : ''}" data-a="${a}" aria-hidden="true"><b class="a">${ZH[a]}</b><b class="n${n >= 6 ? ' s6' : ''}${up17(c, a) ? ' u17' : ''}">${n}${w}${al}</b>${pzT ? `<b class="pz">${esc(pzT)}</b>` : ''}${V9B ? v9WordsHTML(w9) : ''}</span>`;
    }
    // ---------------- v9 整包輪流（C.v9.duel.rules.deck；店主 2026-12-22：「台上固定五張，丟完之後回到卡池，再從卡池抽一張上來」） ----------------
    //   view().pool＝卡池還有幾張；沒有這個鍵（別的規則的場、序章、教學）＝一個元素都不建、換手照舊從底下滑上來。
    //   畫在王牌格上面那塊空的（.v9pl，不收點擊）：最上面那張內袋露出唱片，圓標裡寫張數，後面最多露兩張邊；手牌 6、7 張、放不下方塊＝只寫「卡池 n」一小條。
    //   換手（poolTurn，約 0.6 秒、不擋操作）：出掉的那張從牌桌飛回那一疊（張數 +1）→ 從那一疊抽一張到原本那一格（張數 −1）。
    //     打開一張牌、出牌、重畫手牌＝當場收掉（poolStop）；減少動態＝不飛，直接換好。位置用手牌區自己的座標算（揭曉收起時手牌正在放大，量畫面會量到一半）
    const POOL_L = 6, POOL_GAP = 4, POOL_MIN = 36, POOL_BACK = 240, POOL_HOLD = 120, POOL_DRAW = 280;   // 後面露的邊、離王牌格的縫、方塊最小、飛回去／停一下／抽上來（ms）
    const poolN = v => (V9B && v && Number.isInteger(v.pool) ? v.pool : null);
    function setPool(n) {
      const el = els.pool; if (!el || n == null) return;
      el.querySelector('.n').textContent = String(n);
      el.dataset.l = String(Math.min(2, Math.max(0, n - 1)));
      el.classList.toggle('none', n <= 0);
      el.setAttribute('aria-label', fillU(swapOn(S.v) && U9.swapPool ? U9.swapPool + (poolTaps() ? U9.swapPoolTap || '' : '') : (U9.poolAria || '') + (packOn() ? UF.packTap || '' : ''), { n: poolN(S.v) }));
    }
    function layoutPool(g) {
      const n = poolN(S.v), room = g.slotS ? g.slotY - g.y0 - POOL_GAP : 0;
      if (n == null || g.slotX == null || room < 16) { if (els.pool) els.pool.hidden = true; S.poolBox = null; return; }
      if (!els.pool) {
        const d = els.pool = document.createElement('div');
        d.className = 'v9pl'; d.dataset.tut = 'pool'; d.setAttribute('role', 'img');
        d.innerHTML = `<span class="sq" aria-hidden="true"><i class="dk"></i><b class="n"></b></span><span class="lb" aria-hidden="true">${esc(U9.pool || '')}</span>`;
        els.hand.appendChild(d);
      }
      const q = Math.min(g.slotS, room - 2) - POOL_L, sm = q < POOL_MIN, x = sm ? g.slotX : g.slotX + Math.floor((g.slotS - q - POOL_L) / 2);
      els.pool.hidden = false; els.pool.classList.toggle('sm', sm);
      els.pool.style.cssText = sm ? `left:${x}px;top:${g.y0}px;width:${g.slotS}px;height:16px` : `left:${x}px;top:${g.y0}px;width:${q}px;height:${q}px`;
      S.poolBox = sm ? { x: x + g.slotS / 2 - 8, y: g.y0, s: 16 } : { x, y: g.y0, s: q };
      els.pool.classList.toggle('ti', !sm && q < 56); els.pool.classList.toggle('na', !sm && q < 48);   // 太窄：側標往外繞；再窄（360 台上六張）側標會壓到張數，那幾秒先不畫
      if (!S.poolAn) setPool(n);
      poolSwap();
    }
    function poolStop() {
      const P = S.poolAn; if (!P) return;
      S.poolAn = null;
      P.a.forEach(a => { try { if (a) a.cancel(); } catch (_) {} });
      if (P.g) P.g.remove();
      P.t.classList.remove('v9pw', 'v9pf'); P.t.style.zIndex = P.z;
      setPool(poolN(S.v));
    }
    // v188 同時換兩格的第二格：不另外飛，等第一張抽上來的時候一起從底下滑上來
    function riseIn(i) { const t = els.tiles.querySelector(`.tile[data-i="${i}"] .cvw`); if (t && !rm()) A(t, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(40px)', opacity: 0, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' }); }
    // from＝出掉的那張在牌桌上的位置（rectOf）、card＝那張、i＝空出來的那一格。三段接著演（每一段都掛在 A() 上：⏸ 會一起停）：飛回去 → 那一疊頓一下（張數 +1）→ 抽上來（張數 −1）
    function poolTurn(from, card, i) {
      poolStop();
      const B = S.poolBox, t = els.tiles.querySelector(`.tile[data-i="${i}"]`), n = poolN(S.v), EASE = 'cubic-bezier(.2,.7,.3,1)';
      if (!t || rm()) return;
      if (!B) { A(t.querySelector('.cvw'), [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE }); return; }   // 沒地方畫那一疊：照舊從底下滑上來
      const P = S.poolAn = { a: [], g: null, t, z: t.style.zIndex }, live = () => S.poolAn === P;
      const then = (a, fn) => { P.a.push(a); if (a) a.finished.then(() => { if (live()) fn(); }, () => {}); else fn(); };
      const done = () => { S.poolAn = null; t.classList.remove('v9pf'); t.style.zIndex = P.z; };
      const draw = () => {                               // 飛的時候蓋在別張上面、不收點擊（點到的是底下那張），到了才回到自己的疊放順序（layoutHand 重排時也照這樣）
        t.classList.remove('v9pw'); t.classList.add('v9pf'); t.style.zIndex = '60'; setPool(n);
        const s0 = `translate(${B.x}px,${B.y}px) scale(${(B.s / (t._w || B.s)).toFixed(3)})`, o = { transformOrigin: '0 0' };
        then(A(t, [Object.assign({ transform: s0 }, o), Object.assign({ transform: (t._tf || 'translate(0px,0px)') + ' scale(1)' }, o)], { duration: POOL_DRAW, easing: EASE }), done);
      };
      if (!from || !card) return draw();
      // 座標用盤面自己的；手牌區在盤面裡的位置用 offset 走，不吃揭曉收起那一下的縮放
      let hx = 0, hy = 0; for (let e = els.hand; e && e !== root; e = e.offsetParent) { hx += e.offsetLeft; hy += e.offsetTop; }
      const rr = root.getBoundingClientRect(), k = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1;
      const w = from.width / k, x = (from.left - rr.left) / k, y = (from.top - rr.top) / k, g = P.g = document.createElement('div');
      g.className = 'v9pg'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = img(card);
      g.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w}px`;
      root.appendChild(g);
      t.classList.add('v9pw');                           // 還沒抽上來：那一格先空著
      then(A(g, [{ transform: 'none' }, { transform: `translate(${hx + B.x - x}px,${hy + B.y - y}px) scale(${B.s / w})` }], { duration: POOL_BACK, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'forwards' }), () => {
        g.remove(); P.g = null; setPool(n + 1);
        then(A(els.pool, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: POOL_HOLD, easing: 'ease-out' }), draw);
      });
    }
    // ---------------- 開打換一張（樂歷 Lv 3；店主 2026-12-23「樂歷 Lv 3 就改成開打換一張台上的唱片」；規格 dev/v10/SPEC-swap.md；引擎 canTableSwap／tableSwap／view().tswap） ----------------
    //   出第一張之前、一場一次：打開台上任何一張（王牌除外），大封面右上角多一顆紙色的鈕「換掉這張／從背包抽」；按下去＝那張放到背包最底下、背包最上面那張上來同一格，停在新那張的大封面。
    //   沒打開時只有背包那一疊下緣束一條「可換一張」；點那一疊＝直接打開台上最弱那張（E.weakOnTable）、那顆鈕頓一下。那個位置打開之後正好是「出這張」：S.openTap 記成那一疊的範圍，連點＝再點同一處＝不會出掉（v9SameSpot）。
    //   換過了、出了第一張（S.swGone）＝兩處一起收掉；這場沒有這個獎勵（view 沒有 tswap）＝一個元素都不建。
    //   按下去那一刻引擎就換好並存檔（重新整理不能重抽）；後面的演出約 0.65 秒，跟平常換手（poolTurn）同一套：大封面縮回背包那一疊底下（張數 +1）→ 那一疊頓一下 → 最上面那張飛回來、長成大封面（張數 −1）。
    //     打開一張的時候背包那一疊被右欄蓋住：演出中在原本的位置放一份複本（.v9o .v9pl）。新那張的圖先解碼好才翻上來（最多等 SW_DEC），不然第一格是灰的。
    //   演出中（S.swRun）不能出唱片；過了 RUSH_MS 再點一下＝直接看結果，那一下不算別的動作；減少動態、?fast=1＝直接換好
    const SW_DEC = 200;
    const swapOn = v => V9B && !!v && !v.over && (v.tswap | 0) > 0 && !S.swGone;
    const poolTaps = () => !!els.pool && swapOn(S.v) && !els.pool.classList.contains('sm');   // 那一疊現在點了有沒有反應（縮成一小條字＝太矮，不收點擊）
    function poolSwap() {
      const el = els.pool; if (!el) return;
      const on = swapOn(S.v), sw = el.querySelector('.swt'), tap = poolTaps();
      if (!on) { if (sw) sw.remove(); }
      else {                                             // 那一疊縮成一小條字（台上 6、7 張）＝沒有「背包」兩個字可以靠，寫「背包可換」
        const x = sw || el.appendChild(document.createElement('span')), t = (!tap && U9.swapTagSm) || U9.swapTag || '';
        if (!sw) { x.className = 'swt'; x.setAttribute('aria-hidden', 'true'); }   // 不叫 .sw：style.css 的 .sw 是選單的開關鈕（有框、左右 6px）
        if (x.textContent !== t) x.textContent = t;
      }
      const info = packOn();                             // D-14：沒有「可換一張」的時候，點那一疊＝看背包裡還有哪些
      if (el.classList.contains('can') === on && el.classList.contains('tip') === info && (el.getAttribute('role') === 'button') === (tap || info)) return;
      el.classList.toggle('can', on); el.classList.toggle('tip', info);
      el.setAttribute('role', tap || info ? 'button' : 'img');
      if (tap || info) el.tabIndex = 0; else el.removeAttribute('tabindex');
    }
    function poolTap(ev) {
      if (!canAct() || !poolTaps() || S.sel) return;
      const i = typeof E.weakOnTable === 'function' ? E.weakOnTable(duel) : -1, r = rectOf(els.pool); if (i < 0 || !r) return;
      const at = ev && ev.detail ? { x: ev.clientX, y: ev.clientY } : null;
      if (!v9Lift(i, at)) { bumpEl(els.pool); return; }
      S.openTap = at ? { i, x: at.x, y: at.y, t: performance.now(), r: { left: r.left - 8, right: r.right + 8, top: r.top, bottom: r.bottom + 7 } } : null;   // 手指會偏：左右各多 8、下多 7（那一疊後面露的邊）
      const b = els.v9o && els.v9o.querySelector('.v9sw');
      if (b && !rm() && !FAST) A(b, [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: .4 }, { transform: 'scale(1.14)', offset: .7 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
      log('swap:pool:' + i);
    }
    // ---------------- D-14 點背包那一疊（v12；沒有「可換一張」的時候） ----------------
    //   一張小卡蓋在手牌上面那一塊（手牌不蓋、照樣點得到，點了就換成打開那張）：規則一句＋還在背包裡的唱片（小封面、最高那個屬性與星數；點封面＝唱片資訊）。
    //   排法＝經典、冷門、硬蕊各自由大到小，跟抽牌的順序無關（下一張是哪張看不出來）。點外面、再點那一疊、打開一張、出唱片、Esc＝收
    const packOn = () => V9B && !!els.pool && poolN(S.v) != null && !swapOn(S.v);
    function packList() {
      return (duel.p.draw || []).filter(Boolean).map(c => { const a = topAttrOf(c); return { c, a, n: starOf(c, a) }; })
        .sort((x, y) => ATTRS.indexOf(x.a) - ATTRS.indexOf(y.a) || y.n - x.n || String(x.c.id).localeCompare(String(y.c.id)));
    }
    // v188 自己挑一張上台：同一塊背包小卡，標題換成「挑一張換上台」＋會換下去的是哪張；換上去就剋得到他的排前面、綠框。點一張＝就換這張；太多張＝最後一格翻頁
    const fetchList = out => rankOn(packList(), out);
    function rankOn(L, out) {
      let D = null; try { D = JSON.parse(JSON.stringify(duel)); } catch (_) { return L; }
      const q = ((duel.p.ability || {}).params || {}).star | 0, up = c => (q ? Object.assign({}, c, ...ATTRS.map(a => ({ [a]: Math.min(7, starOf(c, a) + q) }))) : c);   // 換上台那一手多幾星（再見理想、外援）：標籤照加完的算
      L.forEach(x => { D.p.hand[out] = up(x.c); let w = null; try { w = E.v9Tag(D, { i: out, attr: x.a }, 'raise'); } catch (_) {} x.w = w; });
      const R = { win: 3, hard: 2, tie: 1 };
      return L.map((x, k) => ({ x, k })).sort((p, q) => (R[q.x.w] | 0) - (R[p.x.w] | 0) || p.k - q.k).map(o => o.x);
    }
    function fetchOpen() { const out = S.v.apex.out; if (!(out >= 0) || !cardOf(S.v, out)) return false; closeApex(); return packOpen({ out, page: 0 }); }
    function packClose() { const el = S.pk; if (!el) return false; if (el._pick) els.tiles.querySelectorAll('.tile.v9out').forEach(t => t.classList.remove('v9out')); S.pk = null; el.remove(); if (els.pool) els.pool.removeAttribute('aria-expanded'); return true; }
    // 那塊小卡放得下多大（手牌上面那一塊）：hy＝手牌的上緣、cw＝每格多寬、cols＝一排幾格、show＝這一頁放幾格（放不下＝少一格，留給翻頁）；lab＝封面以外的高
    function pkGeom(n, lab) {
      const PAD = 10, PADY = 8, GAP = 6;
      let hy = 0; for (let e = els.hand; e && e !== root; e = e.offsetParent) hy += e.offsetTop;
      const room = hy - 8 - 6, inW = root.clientWidth - 24 - 2 * PAD - 2, inH = room - 2 * PADY - 4 - 18 - 16 - 8;   // 上面留 8、跟手牌隔 6（給小尖角）；兩行字 18＋16
      let cw = 0, cols = 0, best = 99;                       // 每格多寬：行數最少的裡面挑最大的；太多張放不下才縮到 42
      for (const w of [60, 54, 48, 42]) {
        const c = Math.max(1, Math.floor((inW + GAP) / (w + GAP))), r = Math.ceil(n / c), fits = r * (w + lab + GAP) - GAP <= inH;
        if (w === 42 ? best === 99 : fits && r < best) { cw = w; cols = c; best = r; }
      }
      const cap = cols * Math.max(1, Math.floor((inH + GAP) / (cw + lab + GAP)));
      return { hy, cw, cols, show: n > cap ? cap - 1 : n };
    }
    // ---- 要先挑一樣才播的四張名盤（沒簽約、外援、砸場、關門）：跟「挑一張換上台」同一塊小卡，尖角指著名盤那一格 ----
    //   沒簽約、外援＝借得到的那幾張（view().apex.list；換上去剋得到他的排前面、綠框，太多張翻頁）；砸場＝台上的唱片，每張底下寫會扣他幾點（apex.smash）；
    //   關門＝三種屬性（apex.shut＝封得住的；封不住的灰）。點一格＝就播；右上「先不播」、點外面、Esc＝收起來，名盤還在
    const CHOOSE9 = ['steal', 'guest', 'smash', 'shut'];
    function chooseList(X) {
      const row = c => { const a = topAttrOf(c); return { c, a, n: starOf(c, a), pick: c.id }; };
      if (X.op === 'shut') return ATTRS.map(a => ({ a, pick: a, off: !(X.shut || []).includes(a) }));
      if (X.op === 'smash') return (S.v.hand || []).map((c, i) => (c ? Object.assign(row(c), { d: (X.smash || [])[i] | 0 }) : null)).filter(Boolean);
      return rankOn((X.list || []).map(row), X.out);
    }
    function chooseOpen(page) {
      const X = S.v && S.v.apex, Ch = U10.choose || {}, op = X && X.op; if (!X || !X.can || !CHOOSE9.includes(op) || !canAct()) return false;
      const L = chooseList(X), at3 = op === 'shut', sm = op === 'smash', lend = !at3 && !sm; if (!L.some(x => !x.off)) return false;
      closeApex(); if (S.pk) packClose(); if (S.sel) closeHand(true);
      const { hy, cw, cols, show } = at3 ? Object.assign(pkGeom(3, 0), { cw: 84, cols: 3, show: 3 }) : pkGeom(L.length, sm ? 34 : 16), at = page * show, out = lend && X.out >= 0 ? cardOf(S.v, X.out) : null;
      const sub = lend ? (out ? fillU(Ch.lend || '', { album: out.album }) : '') : sm ? Ch.smashOut || '' : '', el = document.createElement('div');
      const cell = ({ x, k }) => at3 ? `<button type="button" class="pk at" data-k="${k}" data-a="${x.a}"${x.off ? ' aria-disabled="true"' : ''}>${ZH[x.a]}</button>`
        : `<button type="button" class="pk${x.w === 'win' ? ' win' : ''}" data-k="${k}" data-card="${esc(x.c.id)}" data-a="${x.a}" aria-label="${esc(fillU(Ch.aria || '', { t: title(x.c), a: ZH[x.a], n: x.n }) + (CD ? CD.tileAria(x.c) : '') + (sm ? '，' + fillU(Ch.smashN || '', { n: x.d }) : ''))}"><span class="tl" aria-hidden="true"><b>${ZH[x.a]}</b><b class="n">${x.n}</b></span>${img(x.c)}${CD ? CD.tileStk(x.c) : ''}${sm ? `<b class="dm" aria-hidden="true">${esc(fillU(Ch.smashN || '', { n: x.d }))}</b>` : ''}</button>`;
      el.className = 'v9bag pick ch' + (sm ? ' sm' : at3 ? ' k3' : ''); el.dataset.tut = 'choose'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', Ch[op] || '');
      el.innerHTML = `<p>${esc(Ch[op] || '')}</p>${sub ? `<small>${esc(sub)}</small>` : ''}<button type="button" class="pkx">${esc(Ch.close || '')}</button><div class="g">`
        + L.map((x, k) => ({ x, k })).slice(at, at + show).map(cell).join('') + (show < L.length ? `<button type="button" class="pk more pg">${esc((U10.fetch || {}).next || '')}</button>` : '') + '</div>';
      el.style.setProperty('--pw', cw + 'px'); el.style.setProperty('--pc', String(Math.min(cols, Math.max(1, L.length)))); el.style.bottom = (root.clientHeight - hy + 6) + 'px';
      const tr = rectOf(apexTileEl()), rr = root.getBoundingClientRect(); if (tr) el.style.setProperty('--px', Math.max(10, Math.round(rr.right - 12 - (tr.left + tr.width / 2) - 7)) + 'px');
      el._list = L; el._pick = { ch: op, page }; el._pages = Math.ceil(L.length / show); el._t = performance.now();
      if (out) { const t = els.tiles.querySelector(`.tile[data-i="${X.out}"]`); if (t) t.classList.add('v9out'); }   // 會換下去的是哪張
      root.appendChild(el); S.pk = el;
      if (!rm()) A(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
      sfx('select'); log('choose:' + op + ':' + L.length); emit('choose', op);
      return true;
    }
    function packOpen(pick) {
      if (!canAct() || !packOn() || S.sel) return false;
      const UFt = U10.fetch || {}, L = pick ? fetchList(pick.out) : packList(), { hy, cw, cols, show } = pkGeom(L.length, 16);
      const at = pick ? pick.page * show : 0;
      const PL9 = pick ? UFt.say || '' : CD ? CD.ui('pack') : UF.packLine || '';     // 片況的一趟不寫「不會用完」
      const el = document.createElement('div'); el.className = 'v9bag'; el.dataset.tut = 'pack'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', PL9);
      el.innerHTML = `<p>${esc(L.length ? PL9 : UF.packEmpty || '')}</p>` + (L.length ? `<small>${esc(pick ? fillU(UFt.out || '', { album: cardOf(S.v, pick.out).album }) : fillU(UF.packLeft || '', { n: L.length }))}</small>${pick ? `<button type="button" class="pkx">${esc(UFt.close || '')}</button>` : ''}<div class="g">`
        + L.map((x, k) => ({ x, k })).slice(at, at + show).map(({ x, k }) => `<button type="button" class="pk${pick && x.w === 'win' ? ' win' : ''}" data-k="${k}" data-card="${esc(x.c.id)}" data-a="${x.a}" aria-label="${esc(fillU((pick ? UFt.aria : UF.packCell) || '', { t: title(x.c), a: ZH[x.a], s: x.n }) + (CD ? CD.tileAria(x.c) : ''))}"><span class="tl" aria-hidden="true"><b>${ZH[x.a]}</b><b class="n">${x.n}</b></span>${img(x.c)}${CD ? CD.tileStk(x.c) : ''}</button>`).join('')
        + (show < L.length ? pick ? `<button type="button" class="pk more pg">${esc(UFt.next || '')}</button>` : `<span class="pk more">${br10(fillU(UF.packMore || '', { n: L.length - show }))}</span>` : '') + '</div>' : '');
      el.style.setProperty('--pw', cw + 'px'); el.style.setProperty('--pc', String(Math.min(cols, Math.max(1, L.length))));
      el.style.bottom = (root.clientHeight - hy + 6) + 'px';
      const pr = els.pool.getBoundingClientRect(), rr = root.getBoundingClientRect(); el.style.setProperty('--px', Math.max(10, Math.round(rr.right - 12 - (pr.left + pr.width / 2) - 7)) + 'px');   // 尖角對著那一疊
      el._list = L; if (pick) { el.classList.add('pick'); el._pick = pick; el._pages = Math.ceil(L.length / show); el._t = performance.now(); const t = els.tiles.querySelector(`.tile[data-i="${pick.out}"]`); if (t) t.classList.add('v9out'); }
      root.appendChild(el); S.pk = el; els.pool.setAttribute('aria-expanded', 'true');
      if (!rm()) A(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
      sfx('select'); log('pack:' + L.length); emit('pack', L.length);
      return true;
    }
    function swapHTML(v, sel, c) {
      if (!swapOn(v) || sel.i === 'ace') return '';
      return `<button type="button" class="v9sw${tagSpan(tagK(c.id)) ? ' tg' : ''}${CD && CD.lowTx(c) ? ' cl' : ''}" data-tut="v9-swap" data-i="${sel.i}" aria-label="${esc(fillU(U9.swapAria || '', { t: title(c) }))}"><b>${esc(U9.swap || '')}</b><small>${esc(U9.swapSub || '')}</small></button>`;
    }
    function srSay(t) {
      if (!els.v9sr) { const d = els.v9sr = document.createElement('div'); d.className = 'v9sr'; d.setAttribute('role', 'status'); root.appendChild(d); }
      els.v9sr.textContent = t;
    }
    function swapTap(btn) {
      const i = S.sel ? S.sel.i : null;
      if (!canAct() || !swapOn(S.v) || !Number.isInteger(i)) return false;
      if (!gate({ kind: 'swap', i })) { bumpEl(btn); return false; }
      let ev = null; try { ev = typeof E.tableSwap === 'function' ? E.tableSwap(duel, i) : null; } catch (e) { console.error(e); }
      if (!ev) { bumpEl(btn); return false; }
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      prefetchBig([ev.card]);
      mvStop();
      const o = els.v9o, run = S.swRun = { t: performance.now(), skip: false }, br = () => run.skip || S.destroyed, kb = document.activeElement === btn;
      // 換好的樣子：整頁照新的那張重畫（最高屬性先選好；詞、聲望條預告、底下小封面、胸前那張都跟著換）
      const land = () => {
        S.v = view();
        const c = cardOf(S.v, i);
        S.sel = { i, attr: topAttr9(c) }; S.openTap = null;
        root.classList.remove('v9swg');
        o.dataset.id = '';                               // 抽到的剛好是同一張也要重畫（鈕要收掉）
        renderHand(S.v); renderTri(); renderSlot('p'); if (V7) renderBackWords();
        holdSleeve('p', c, false);
        emit('selected', { i, attr: S.sel.attr });
      };
      const end = () => {
        const c = cardOf(S.v, i), w = v9WordNow('raise');
        S.swRun = null; S.swEnd = { t: performance.now(), skip: run.skip };
        if (kb) { const cv = o.querySelector('.v9cv'); if (cv) try { cv.focus({ preventScroll: true }); } catch (_) {} }   // 鍵盤按的：鈕收掉了，焦點留在新的那張
        freshShine(0);                                   // v15：換上來的那張剛洗好
        srSay(fillU(U9.swapDone || '', { t: title(c), a: ZH[S.sel.attr], s: starOf(c, S.sel.attr) }) + (w && W9(w) ? '，' + W9(w) : '') + (CD ? CD.tileAria(c) : ''));
        if (U9.swapOk && !tutOn()) {                     // 看得見的「換好了」：那顆鈕原本的位置停一下就淡掉（不擋點擊；試玩：按完只看到封面不一樣，不確定有沒有換成）
          const k = document.createElement('span'); k.className = 'v9swk' + (tagSpan(tagK(c.id)) ? ' tg' : ''); k.setAttribute('aria-hidden', 'true'); k.textContent = U9.swapOk; o.appendChild(k);
          k.addEventListener('animationend', () => k.remove()); later(() => k.remove(), 2200);
        }
        log('swap:done:' + ev.card.id);
        emit('swapDone', { i, out: ev.out.id, in: ev.card.id });
      };
      log('swap:' + i + ':' + ev.out.id + '>' + ev.card.id);
      emit('swap', { i, out: ev.out.id, in: ev.card.id });
      sfx('select');
      const P = S.poolBox;
      if (rm() || FAST || !P || !els.pool) { land(); end(); return true; }
      (async () => {
        const cw = o.querySelector('.v9cw'), n = poolN(S.v), g = els.pool.cloneNode(true), sm = g.classList.contains('sm'), num = k => { g.querySelector('.n').textContent = String(k); };
        // 那一疊在大封面那一層裡的位置（都用版面座標，不量畫面：⏸ 的時候也不會歪）
        let hx = 0, hy = 0; for (let e = els.hand; e && e !== root; e = e.offsetParent) { hx += e.offsetLeft; hy += e.offsetTop; }
        const px = hx + P.x - o.offsetLeft, py = hy + P.y - o.offsetTop, home = `translate(${px - cw.offsetLeft}px,${py - cw.offsetTop}px) scale(${(P.s / cw.offsetWidth).toFixed(4)})`;
        g.classList.remove('can', 'ti', 'na'); ['role', 'tabindex', 'aria-label', 'data-tut'].forEach(k => g.removeAttribute(k)); g.setAttribute('aria-hidden', 'true'); { const x = g.querySelector('.swt'); if (x) x.remove(); }
        g.style.cssText = `left:${sm ? hx + els.pool.offsetLeft - o.offsetLeft : px}px;top:${py}px;width:${els.pool.offsetWidth}px;height:${els.pool.offsetHeight}px`;
        o.appendChild(g); btn.style.visibility = 'hidden'; renderV9Peek(null); root.classList.add('v9swg');
        A(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 90 });
        cw.style.zIndex = '4';                           // 縮到那一疊底下
        A(cw, [{ transform: 'none' }, { transform: home }], { duration: POOL_BACK, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'forwards' });
        await wait(POOL_BACK, br);
        if (!br()) {
          cw.style.visibility = 'hidden'; num(n + 1);
          A(g, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: POOL_HOLD, easing: 'ease-out' });
          await wait(POOL_HOLD, br);
        }
        if (!br()) { const im = new Image(); im.src = bigSrc(ev.card); await Promise.race([im.decode ? im.decode().catch(() => {}) : null, wait(SW_DEC, br)]); }
        if (S.destroyed) return;
        land();                                          // 重畫會把複本一起清掉：還要演就再放回去
        if (!run.skip) {
          const c2 = o.querySelector('.v9cw'), im = c2.querySelector('img.cv'); if (im) im.decoding = 'sync';
          num(n); o.appendChild(g); c2.style.zIndex = '6';   // 從那一疊上面抽出來
          sfx('flip');
          A(c2, [{ transform: home }, { transform: 'none' }], { duration: POOL_DRAW, easing: 'cubic-bezier(.2,.7,.3,1)' });
          A(g, [{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: POOL_DRAW, fill: 'forwards' });
          els.v9s && els.v9s.querySelectorAll('.bw').forEach(x => A(x, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: POOL_DRAW, easing: 'ease-out' }));
          await wait(POOL_DRAW, br);
          c2.style.zIndex = '';
        }
        g.remove();
        if (S.destroyed) return;
        end();
      })().catch(e => { console.error(e); S.swRun = null; root.classList.remove('v9swg'); o.innerHTML = ''; o.dataset.id = ''; S.v = view(); S.sel = null; renderAll(); });
      return true;
    }
    function renderHand(v, opt) {
      opt = opt || {};
      poolStop(); mvStop();
      // 換手時重畫：留下來的牌從原本的位置滑到新位置（FLIP，跟打開／收回同一個 180 ms 轉場），不在一格裡跳過去（RH-2）
      const prev = {};
      if (!rm()) els.tiles.querySelectorAll('.tile:not(.gone)').forEach(t => { if (t._tf && !prev[t.dataset.card]) prev[t.dataset.card] = { tf: t._tf, w: t._w }; });
      els.tiles.innerHTML = handIds(v).map(i => tileHTML(v, i)).join('');
      renderPop();
      layoutHand(false);
      const moves = [];
      els.tiles.querySelectorAll('.tile').forEach(t => {
        const p = prev[t.dataset.card];
        if (p && (p.tf !== t._tf || p.w !== t._w)) moves.push([t, p]);
      });
      if (moves.length) {
        els.hand.classList.add('noanim');
        moves.forEach(([t, p]) => { t.style.transform = p.tf; t.style.width = t.style.height = p.w + 'px'; });
        void els.hand.offsetWidth;
        els.hand.classList.remove('noanim');
        moves.forEach(([t]) => { t.style.transform = t._tf; t.style.width = t.style.height = t._w + 'px'; });
      }
      if (opt.slideNew != null) {
        const t = els.tiles.querySelector(`.tile[data-i="${opt.slideNew}"] .cvw`);
        if (t && !rm()) A(t, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
    }
    // 打開那張的屬性鈕：經 n／冷 n／硬 n（最高那顆大一點、黑框＝.top）；王牌只有一顆「王牌 經 7」。點了就丟
    function popHTML() {
      const v = S.v, sel = S.sel;
      if (!sel || S.busy || isOver()) return '';
      const c = cardOf(v, sel.i); if (!c) return '';
      if (sel.i === 'ace') {
        const a = aceAx(v);
        const n = aceStarOf(v, c, a);                     // 第 I 波翻面：回到手上的那張 6 星
        return `<button type="button" class="ab ace top ${a}${v.aceStar != null && n !== starOf(c, a) ? ' enc' : ''}" data-tut="chip-ace" data-i="ace" data-a="${a}" aria-label="${esc('名盤 ' + ZH[a] + ' ' + n + ' 星：丟出')}"><span class="aw">${esc(T('aceWord'))}</span><i>${ZH1[a]}</i><b class="key">${n}</b></button>`;
      }
      const top = topOf(c);
      // 第 I 波 I-2：聽膩的那張，主打軸（wornAxis）那顆星數旁紅字「−n」（星數已經是扣過的）
      const wn = a => c.worn > 0 && c.wornAxis === a ? `<span class="wn" aria-hidden="true">−${c.worn | 0}</span>` : '';
      // 鈕與鈕之間的縫（.abgap）什麼都不做：手指落在縫上被觸控校正吸到隔壁那顆時，用按下那一刻的原始座標認出來（inChipGap；RV11-2、V5 F5）
      return ATTRS.map(a => `<button type="button" class="ab ${a}${a === top ? ' top' : ''}" data-tut="chip-${sel.i}-${a}" data-i="${sel.i}" data-a="${a}" aria-label="${esc(ZH[a] + ' ' + starOf(c, a) + ' 星：丟出')}"><i>${ZH1[a]}</i><b class="key">${starOf(c, a)}</b>${wn(a)}</button>`).join('<span class="abgap" aria-hidden="true"></span>');
    }
    // 大一點、黑框的那顆（.top）：最高星那色；並列最高時給正在預覽的那色（教學指冷 4 時不讓經 4 看起來才是該按的；RH-6）
    function topOf(c) {
      const t = topAttrOf(c), a = S.sel && S.sel.attr;
      return a && ATTRS.includes(a) && starOf(c, a) === starOf(c, t) ? a : t;
    }
    function renderPop(opt) {
      if (V9B) {   // 新牌桌：舊的三顆屬性鈕不畫，換成打開一張牌的大封面＋右欄＋頁籤（renderV9Open）
        if (!els.abpop.hidden || els.abpop.innerHTML) { els.abpop.hidden = true; els.abpop.innerHTML = ''; els.abpop.dataset.k = ''; }
        renderV9Open(opt);
        return;
      }
      const h = popHTML(), c = S.sel ? cardOf(S.v, S.sel.i) : null, key = h && c ? S.sel.i + ':' + c.id : '';
      if (els.abpop.dataset.k !== key) {          // 換了一張才重畫（滑鼠換預覽的屬性不重畫，按鈕不閃）
        els.abpop.innerHTML = h; els.abpop.dataset.k = key; els.abpop.hidden = !h;
        if (h && !rm()) A(els.abpop, [{ opacity: 0, transform: 'translateY(6px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
      } else if (h && c && S.sel.i !== 'ace' && !(opt && opt.hover)) {   // 預覽換了色（教學 preview）：並列最高時 .top 跟著換（滑鼠移過去不換：按鈕大小一變會在游標底下跳）
        const t = topOf(c);
        els.abpop.querySelectorAll('.ab').forEach(b => b.classList.toggle('top', b.dataset.a === t));
      }
      els.abpop.querySelectorAll('.ab').forEach(b => b.classList.toggle('pv', !!(S.sel && b.dataset.a === S.sel.attr)));
    }
    // ---------------- v9 新牌桌・打開一張牌（Open；SPEC D5、D6、D17、D19、D20、第 2 節；J-ux 5-3「打開一張牌」、5-4；施工筆記 NOTES-UI Open） ----------------
    //   點一張手牌＝打開：.dl.v9open。疊著的手牌、泡泡、相剋圖、上一手小列收起來（visibility），他那一列、封套一排（縮小、底下加詞）、你那一列不動；
    //   盤面上蓋一層 .v9o（位置與大小由 sizeBoardV9 給：--v9ot、--v9B、--v9colw、--v9tabh、--v9tg）：
    //     左：大封面（.v9cv；D19 的大圖 bigSrc，沒到先用小圖、到了換上）。左上屬性標（目前選的屬性與星數）、右上唱片籤＋留給「本」的一格、下緣專輯名與藝人・年份、右下「i」（看得到 28、可點 44）
    //     右欄（.v9col）：「或改出」＋兩顆白底小鈕（另外兩個屬性；點了只換屬性、不出牌）、黑色大鈕「出這張」（全畫面唯一會出牌的；屬性標＝目前選的）
    //     底下一排小封面（.v9tabs；店主 12-22：「下面變成封面很小張，也保留最高屬性」）：手牌每張一格＝上緣一條屬性色寫「冷門 5」、下面那張的封面、對他舉的那張的詞縮成右下角的小籤；
    //       目前這張粗框，王牌金框寫「王牌」、在最右多隔 6；屬性字前面留「本」的位置（.v9h，D17）。詞留著：差 2 星剋不動，光看屬性看不出來
    //   動作：再點大封面或目前這張的頁籤、點盤面空白＝收起來；點別的頁籤＝直接換（120 ms 淡入）；長按大封面／頁籤＝唱片資訊；王牌（輔助牌）頁籤＝能力框
    //   聲望條預告（D6）：engine v9Peek（畫面不自己算）。他的條＝綠色斜紋到 e.to；你的條＝橘色斜紋到 p.to；zero＝整條斜紋＋橘框＋「可能歸零」。不寫數字
    //   休息中的牌（v7 REST）：點了看得到大封面，大鈕灰的寫「休息 n」、按了沒反應；王牌（當唱片丟）沒有「或改出」
    const v9Open = () => V9B && !!S.sel && !S.busy && !isOver() && !!S.v && !!cardOf(S.v, S.sel.i);
    const v9Rest = i => REST && i !== 'ace' ? restAt(S.v, i) : 0;
    const v9WordNow = which => (S.sel ? tagOf9(actOf(S.sel), which) : null);
    function v9PeekNow() { if (!S.sel) return null; try { return (typeof E.v9Peek === 'function' && E.v9Peek(duel, actOf(S.sel))) || null; } catch (_) { return null; } }
    // v188 兩張一起出（view.apex.duo）：打開這張、照這個屬性，會跟哪一張一起出 {i, c, n, sum, more（還有別張可以換）}；沒有＝null
    function mate9(sel) {
      const X = S.v && S.v.apex; if (!X || !X.duo || !sel || sel.i === 'ace' || typeof E.duoMate !== 'function') return null;
      let j = -1; try { j = E.duoMate(duel, actOf(sel)); } catch (e) { console.error(e); }
      const m = j >= 0 ? cardOf(S.v, j) : null, c = cardOf(S.v, sel.i); if (!m || !c) return null;
      const n = starOf(m, sel.attr), L = E.duoMates(duel, sel.i, sel.attr); let sum = starOf(c, sel.attr) + n;
      try { sum = E.actPlay ? E.actPlay(duel, actOf(sel)).star : sum; } catch (_) {}
      return { i: j, c: m, n, sum, add: Math.max(0, sum - starOf(c, sel.attr)), L };   // add＝實際多幾星（有上限：5 星配 5 星、最多 7 星＝＋2，畫面寫 ＋2，才加得起來）
    }
    function duoHTML(sel) {
      const m = mate9(sel), D = U10.duo || {}; if (!m) return '';
      const more = m.L.length > 1;
      return `<button type="button" class="v9duo" data-tut="v9-duo"${more ? '' : ' aria-disabled="true"'} aria-label="${esc(fillU(D.aria || '', { t: title(m.c), n: m.add }))}"><span class="dc">${img(m.c)}</span><span class="dt"><b>${esc(fillU(D.plus || '', { n: m.add }))}</b><small>${esc(more ? D.swap || '' : D.one || '')}</small></span></button>`;
    }
    function duoTap() {                                  // 換一起出的那張：照順序輪
      const m = mate9(S.sel); if (!m || m.L.length < 2) return false;
      S.sel = { i: S.sel.i, attr: S.sel.attr, j: m.L[(m.L.indexOf(m.i) + 1) % m.L.length] };
      sfx('select'); renderPop(); layoutHand(false);
      const d = els.v9o && els.v9o.querySelector('.v9duo .dc'); if (d && !rm()) A(d, [{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
      log('duo:' + S.sel.j);
      return true;
    }
    const v9Star = (i, c, a) => i === 'ace' ? aceStarOf(S.v, c, a) : starOf(c, a);
    // D-6：大圖底下永遠墊著小圖（同一個 <img> 的背景）：大圖萬一又要重抓、解碼慢一格，看到的是小圖，不會是一塊灰
    const v9Under = u => u ? 'background-image:url(\x22' + String(u).split('\x22').join('%22') + '\x22)' : '';   // \x22＝雙引號（直接寫，lint-copy 會把後面整段程式當成字串）
    function v9BigImg(c) {
      if (!c) return '<span class="cv noimg"></span>';
      const small = coverSrc(c), src = bigSrc(c);
      if (!src) return `<span class="cv noimg"><span>${esc(c.album)}</span></span>`;
      const big = src !== small, lf = coverFb(c), fb = big ? small : lf, f2 = big ? lf : '';
      return `<img class="cv" src="${esc(src)}"${fb ? ` data-fb="${esc(fb)}"` : ''}${f2 ? ` data-fb2="${esc(f2)}"` : ''}${big ? ` style="${esc(v9Under(small))}"` : ''} alt="${esc(title(c))}" draggable="false" decoding="${big ? 'sync' : 'async'}">`;
    }
    function v9CoverHTML(v, sel, c) {
      const ace = sel.i === 'ace', a = sel.attr, n = v9Star(sel.i, c, a), tg = ace ? '' : tagSpan(tagK(c.id), { all: 1 });
      const sub = [c.artist || '', c.year && txW((c.artist || '') + '・' + c.year, 400) <= (((S.lay || {}).o || {}).B || 276) - 61 ? String(c.year) : ''].filter(Boolean).join('・');   // D-5：藝人先放完，年份放不下就不寫（61＝左右留白 10＋50、多 1）
      const gf = !ace && c.lent ? U10.lentWord || '' : !ace && typeof hooks.gift === 'function' ? hooks.gift(c.id) || '' : '';   // v10：老闆送的那幾張認得出來
      const al = !ace && nearWorn(c) ? String((content.wear && content.wear.ui || {}).almost || '') : '';   // v12 D-11：黃點那張打開＝「再一次就膩」
      const cd = ace ? '' : condOpen(c);                    // 片況：跟「老闆送的」同一排寫全文「VG 有雜音」「FAIR 這場出過就壞」；那一排整條寬，375 也一行放得下
      return `<button type="button" class="v9cv" data-tut="v9-cover" data-card="${esc(c.id)}" aria-label="${esc((ace ? T('aceSlot') + '：' : '') + title(c) + (cd ? condAria(c, cd) : ''))}（按住看唱片資訊）">${v9BigImg(c)}`
        + `<span class="v9ab big" data-a="${a}" aria-hidden="true">${ace ? `<i class="at">${esc(T('aceWord'))}</i>` : ''}<b class="a">${ZH[a]}</b><b class="n${up17(c, a) ? ' u17' : ''}">${n}</b></span>`
        + `<span class="v9wn" data-tut="v9-worn" aria-hidden="true"${wornTx9(sel) ? '' : ' hidden'}>${esc(wornTx9(sel))}</span>`
        + `<span class="v9tr" aria-hidden="true">${tg}<i class="v9h" hidden></i></span>`
        + `<span class="v9cap" aria-hidden="true">${cd ? '<span class="cdr">' : ''}${gf ? `<i class="gf">${esc(gf)}</i>` : ''}${al ? `<i class="gf al" data-tut="v9-almost">${esc(al)}</i>` : ''}${cd ? `<i class="gf cd ${CD.openKind(c)}" data-tut="v9-cond">${esc(cd)}</i></span>` : ''}<b>${esc(alb9(c))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`
        + `<button type="button" class="v9i" data-tut="v9-info" aria-label="${esc(T('rcCover', { t: title(c) }))}"><i aria-hidden="true">i</i></button>`;
    }
    // 片況寫全文（打開一張、切磋牌桌你那格）：快壞的主線才講「這場出過就壞」，這場已經出過又抽回來＝「打贏就壞」；切磋不磨損，照寫「快壞了」。沒有片況＝''
    const condOpen = c => (CD ? CD.openTx(c, { spar: duel.condOn !== true, played: ((duel.p.plays || {})[c.id] | 0) > 0 }) : '');
    // 大封面底下那塊讀屏不念，念在按鈕上：「・片況 VG 有雜音，經典少 1 星」
    const condAria = (c, t) => '・' + CD.ui('k') + ' ' + t + (c.cnd.noisy && c.cnd.n > 0 ? '，' + CD.ui('infoLow', { a: ZH[c.cnd.ax], n: c.cnd.n }) : '');
    // v12 D-11 前半：打開一張聽膩的，屬性標旁邊寫「5→4 聽膩」；現在選的不是被扣的那一種＝前面寫是哪一種「經典 5→4 聽膩」
    //   原本幾星＝現在＋層數×每層幾星（engine wornCard；扣到剩 1 星的看原卡）
    function wornTx9(sel) {
      const t = wornTx0(sel), c = (T18 || TR) && sel && sel.i !== 'ace' && S.v ? cardOf(S.v, sel.i) : null, l = c && Array.isArray(c.l18) ? l18Tx(c.l18.filter(x => x.d[sel.attr]).map(x => ({ k: x.k, g: x.g, n: x.d[sel.attr] }))) : '';
      return [t, l].filter(Boolean).join('・');
    }
    function wornTx0(sel) {
      const c = sel && sel.i !== 'ace' && S.v ? cardOf(S.v, sel.i) : null, wn = c && c.worn != null ? c.worn | 0 : 0;
      if (c && c.cnd) return CD ? CD.lowTx(c, sel.attr) : '';   // 片況：「5→4 雜音」，原本幾星引擎直接給（cnd.from），不用往回推
      if (!wn || !U9.worn) return '';
      const a = ATTRS.includes(c.wornAxis) ? c.wornAxis : sel.attr, n = starOf(c, a), st = (content.wear && content.wear.star != null ? content.wear.star | 0 : 1);
      const from = n > 1 ? n + wn * st : Math.max(n + 1, starOf((content.cards || {})[c.id], a));
      return fillU(a === sel.attr ? U9.worn : U9.wornOther || U9.worn, { a: ZH[a], from, to: n });
    }
    // v12 D-2：右欄每一顆屬性（或改出那兩顆、現在選的那一顆）都寫自己的詞：實線＝對他說要出的那張、虛線＝對也可能那張（跟台上同一套）。改這個就剋得到、現在選的剋不到＝那顆整顆綠框
    const words9 = (i, attr) => { const act = actOf({ i, attr }); return { raise: tagOf9(act, 'raise'), may: tagOf9(act, 'may') }; };
    const wordRow9 = w => { const h = v9WordPair(w); return h.includes('<b') ? `<span class="v9ww" aria-hidden="true">${h}</span>` : ''; };
    // 或改出那兩顆的位置：換過去之後，原來那一種留在剛剛點的那一格——同一個地方再點一下＝換回來，不會跳成第三種（S.alt9：這次打開之後的順序，applySel 換一張就歸零）
    const alts9 = a => (S.alt9 && !S.alt9.includes(a) ? S.alt9 : ATTRS.filter(x => x !== a));
    function v9ColHTML(v, sel, c, pk) {
      const i = sel.i, ace = i === 'ace', rn = v9Rest(i), a = sel.attr, dm = mate9(sel), n = dm ? dm.sum : v9Star(i, c, a);   // 兩張一起出＝大鈕上寫加起來的
      const alts = ace || rn ? [] : alts9(a), wn = rn ? null : words9(i, a);
      const z = pk && pk.zero && U9.zero ? '，' + U9.zero : '';
      const go = rn ? `${UR.restTag || ''} ${rn}` : (U9.go || '');
      return (alts.length ? `<span class="v9al" aria-hidden="true">${esc(U9.alt || '')}</span>` + alts.map(x => {
        const m = starOf(c, x), w = words9(i, x), best = w.raise === 'win' && word9('win') && wn.raise !== 'win';
        return `<button type="button" class="v9alt${best ? ' best' : ''}" data-a="${x}" data-tut="v9-alt-${x}" aria-label="${esc((U9.alt || '') + ' ' + ZH[x] + ' ' + m + ' 星' + v9WordsAria(w))}"><span class="t"><b class="a">${ZH[x]}</b><b class="n">${m}</b></span>${wordRow9(w)}</button>`;
      }).join('') : '')
        + `<button type="button" class="v9go${rn ? ' rest' : ''}${ace ? ' ace' : ''}" data-tut="v9-go" data-i="${i}" data-a="${a}"${rn ? ' aria-disabled="true"' : ''} aria-label="${esc(go + ' ' + ZH[a] + ' ' + n + ' 星' + v9WordsAria(wn) + z)}">`
        + `<span class="gw">${esc(go)}</span><span class="v9ab" data-a="${a}" aria-hidden="true"><b class="a">${ZH[a]}</b><b class="n${up17(c, a) ? ' u17' : ''}">${n}</b></span>${wordRow9(wn)}</button>`;
    }
    function v9TabsHTML(v, sel) {
      const cover = c => `<span class="v9tc" aria-hidden="true">${img(c)}</span>`;
      return handIds(v).map(i => {
        const c = cardOf(v, i); if (!c) return '';
        const ace = i === 'ace', cur = sel.i === i, rn = v9Rest(i);
        if (ace && v.apex && v.apex.v10) {       // v10 王牌：封面＋「王牌」（B 面能播＝金底「B 面」）；播過了＝變淡
          const st = st10(v.apex, v), B = v.apex.side === 'B' && st === 'can', tx = st === 'can' ? '' : st === 'live' ? (U10.st || {}).live : st === 'used' ? own10(v.apex, U10.off || {}, true) : (U10.st || {}).done, w2 = String(tx || '').includes('／');
          return `<button type="button" class="v9tab ace apx a10 ${st}${cur ? ' cur' : ''}" data-i="ace" data-k="${esc(c.id)}" data-tut="v9-tab-ace"${cur ? ' aria-current="true"' : ''} aria-label="${esc(T('aceSlot') + '：' + title(c) + '，' + tile10Text(v.apex, v).replace(/／/g, ''))}"><span class="tl"><b class="a">${esc(B ? U10.sideB || '' : T('aceSlot') + two10(v))}</b></span>${cover(c)}${tx && st !== 'idle' ? `<b class="rs${st === 'live' ? ' on' : ''}${w2 ? ' two' : ''}">${br10(tx)}</b>` : ''}</button>`;
        }
        if (ace && (v.apex || !aceLive(v))) {   // 輔助牌：封面＋「王牌」；發動中寫「這手」、用掉了變淡寫「用過」（跟手牌那格一樣）
          const st = v.apex ? apexState(v.apex, v) : 'used', u = v.apex ? apexLab(v.apex, v) : '';
          return `<button type="button" class="v9tab ace apx ${st}" data-i="ace" data-k="${esc(c.id)}" data-tut="v9-tab-ace" aria-label="${esc(T('aceSlot') + '：' + title(c) + (u ? '，' + u : ''))}"><span class="tl"><b class="a">${esc(T('aceSlot'))}</b></span>${cover(c)}${u ? `<b class="rs${st === 'live' ? ' on' : ''}">${esc(u)}</b>` : ''}</button>`;
        }
        const a = cur ? sel.attr : ace ? aceAx(v) : topAttr9(c), n = v9Star(i, c, a);   // 當唱片丟的王牌只寫「王牌」（屬性與星數在打開之後的大鈕上）
        const w = rn ? null : cur ? v9WordNow('raise') : ace ? (tag9(v.aceWord) || {}).raise || null : tutAttr(c) && Array.isArray(v.words) && v.words[i] ? tagOf9({ i, attr: a }, 'raise') : (tag9(Array.isArray(v.words) ? v.words[i] : null) || {}).raise || null;
        const right = rn ? `<b class="rs">${esc(UR.restTag || '')} ${rn}</b>` : w && word9(w) ? `<b class="v9w ${w}" data-w="${w}">${esc(word9(w))}</b>` : '';
        // 他要是換成掛虛線那張、這張就被剋：下面多一顆虛線小籤（順序跟台上一樣；v143 試玩：台上寫「難剋／被剋」，打開別張之後只剩「難剋」，照著換過去就輸了）
        const wm = A10() && !rn && !cur && !ace ? (tag9(Array.isArray(v.words) ? v.words[i] : null) || {}).may || null : null, mb = wm === 'lose' && w && w !== 'lose' && word9(w) && word9(wm);
        const lab = (ace ? T('aceSlot') + '：' : '') + title(c) + '，' + ZH[a] + ' ' + n + ' 星' + (rn ? '，' + fillT(UR.rest || '', { n: rn }) : '') + v9WordsAria(w && !rn ? (mb ? { raise: w, may: wm } : { raise: w }) : null);
        return `<button type="button" class="v9tab${cur ? ' cur' : ''}${ace ? ' ace' : ''}${rn ? ' rest' : ''}${mb ? ' two9' : ''}" data-i="${i}" data-a="${a}" data-k="${esc(c.id)}" data-tut="v9-tab-${i}"${cur ? ' aria-current="true"' : ''} aria-label="${esc(lab)}">`
          + `<span class="tl${!ace && !cur && !tutAttr(c) && altAttr9(c) ? ' z10' : ''}"><i class="v9h" hidden></i>${ace ? `<b class="a at">${esc(T('aceSlot'))}</b>` : `<b class="a">${ZH[a]}</b><b class="n">${n}</b>`}</span>${cover(c)}${right}${mb ? `<b class="v9w may9" data-w="lose">${esc(word9(wm))}</b>` : ''}</button>`;
      }).join('');
    }
    // 一排幾格、縫一共多寬（.v9tab 的寬由 CSS 用這兩個算；每格最寬＝高＋4，牌少的時候不拉成長條，王牌照樣在最右）。old＝上一次那排：同一張的封面沿用舊的那個圖（換屬性、換一張時不閃）
    function v9TabsFill(el, v, sel, old) {
      const ids = handIds(v).filter(i => cardOf(v, i)), n = ids.length, had = new Map();
      (old || el).querySelectorAll('.v9tab').forEach(t => { const x = t.querySelector('.v9tc'); if (x) had.set(t.dataset.i + '|' + t.dataset.k, x); });
      el.style.setProperty('--n', String(Math.max(1, n)));
      el.classList.toggle('many', n > 6);   // 手牌 6、7 張：一格剩 38–48 寬，屬性字與星數靠近一點
      el.style.setProperty('--gp', (V9_TABGAP * Math.max(0, n - 1) + (n > 1 && ids[n - 1] === 'ace' ? V9_ACETAB : 0)) + 'px');
      el.innerHTML = v9TabsHTML(v, sel);
      el.querySelectorAll('.v9tab').forEach(t => { const x = had.get(t.dataset.i + '|' + t.dataset.k); if (x) t.querySelector('.v9tc').replaceWith(x); });
    }
    // 大圖晚到（D19）：預抓好了就把打開那張的小圖換成大圖（同一張還開著才換；小圖連名稱卡都退到了，大圖有就換回圖）
    function v9BigLater(c) {
      const u = bigUrl(c); if (!u) return;
      if (!BIG.has(u)) prefetchBig([c]);
      if (bigSt(u) !== 'load') return;
      bigWait(u, () => {
        if (S.destroyed || !els.v9o || els.v9o.hidden) return;
        const box = els.v9o.querySelector(`.v9cv[data-card="${cssEsc(c.id)}"]`), im = box && box.querySelector('.cv'); if (!im) return;
        if (im.tagName !== 'IMG') { const d = document.createElement('div'); d.innerHTML = v9BigImg(c); im.replaceWith(d.firstChild); return; }
        if (im.getAttribute('src') === u) return;
        const sm = im.getAttribute('src');
        if (!im.dataset.fb) im.dataset.fb = sm; else if (im.dataset.fb !== sm && !im.dataset.fb2) { im.dataset.fb2 = im.dataset.fb; im.dataset.fb = sm; }
        im.style.cssText = v9Under(sm); im.decoding = 'sync'; im.src = u;
      });
    }
    // ---------------- 打開／收起來的轉場（店主 2026-12-24：「點擊專輯後放大與縮小的動畫做得更順一點 現在轉換的有點突兀」） ----------------
    //   以前：點開只有那張封面長大 180 ms，手牌、泡泡、他那三張封套同一格就跳成小的；收起來整頁一格換掉，沒有動畫。
    //   現在：每一塊都從剛剛的位置走到新的位置（只動 transform／opacity／clip-path），同一條曲線、同一段時間，放大和縮小走同一條路：
    //     大封面 ↔ 手牌裡那張（疊著的只露左邊那一條，頭尾用淡入淡出接起來）；手牌每一張 ↔ 底下那排自己的小封面（飛的是真的手牌，到了才換成小封面）；
    //     他那三張封套 大 ↔ 小；泡泡、相剋圖、上一手、背包那一疊、右欄＝淡入淡出。
    //   點下去的那一刻，版面就已經是停好的樣子（點擊、教學量位置都照停好的認），動的只是看得見的那一層。還在長大就收、還在縮就再點開＝從現在的位置接著走。
    //   減少動態、?fast=1＝直接到位（跟以前一樣）
    const MV_GROW = 360, MV_SHRINK = 300, MV_TURN = 300, MV_EASE = 'cubic-bezier(.2,0,0,1)';
    const mvOk = () => V9B && !!els.v9o && !rm() && !FAST && !S.swRun && !S.destroyed && typeof root.animate === 'function';
    const mvIdx = () => { const q = (els.v9o.dataset.id || '').split('|'); if (q[q.length - 1] === 'apx') q.pop(); return q.pop() || null; };   // 打開的是第幾張（卡的 id 裡本來就有「|」，從後面認）
    const mvMid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    const mvSq = r => ({ left: r.left, top: r.top + r.height / 2 - r.width / 2, width: r.width, height: r.width, right: r.left + r.width, bottom: r.top + r.height / 2 + r.width / 2 });   // 小封面那一格比較扁（圖置中裁切）：換算成整張正方形在哪
    // 他那一排封套：每張的色塊、字、小旗現在看起來在哪；cp＝另外留一份「照現在的樣子」的複本（樣式寫死在元素上：版面換成另一種之後，它還是原來的樣子）
    const MV_CSS = ('position,box-sizing,left,top,right,bottom,width,height,margin-top,margin-left,padding-top,padding-right,padding-bottom,padding-left,display,align-items,justify-items,justify-content,grid-auto-flow,column-gap,overflow-x,overflow-y,z-index,opacity,'
      + ['top', 'right', 'bottom', 'left'].map(x => `border-${x}-width,border-${x}-style,border-${x}-color`).join(',') + ',outline-width,outline-style,outline-color,outline-offset,box-shadow,background-color,background-image,'
      + 'color,font-family,font-style,font-size,font-weight,line-height,letter-spacing,word-spacing,text-align,text-decoration-line,white-space,writing-mode,text-orientation,transform,transform-origin,filter').split(',');
    const mvPart = b => ({ b, sq: b.querySelector('.sq'), nm: b.querySelector('.nm, .q'), fg: b.querySelector('.fg') });
    function mvBks(cp) {
      const m = {};
      if (els.v9s && !els.v9s.hidden) els.v9s.querySelectorAll('.bk').forEach((b, j) => {
        const P = mvPart(b), o = m[b.dataset.k || 'x' + j] = { sq: rectOf(P.sq), nm: rectOf(P.nm), fg: rectOf(P.fg), thin: b.classList.contains('out') || b.classList.contains('none') };
        if (!cp) return;
        const c = b.cloneNode(true), src = [b, ...b.querySelectorAll('*')], dst = [c, ...c.querySelectorAll('*')]; o.cp = mvPart(c);
        src.forEach((x, n) => { const cs = getComputedStyle(x), st = dst[n].style; MV_CSS.forEach(k => { st.setProperty(k, cs.getPropertyValue(k)); }); });
        Object.assign(c.style, { position: 'absolute', left: '0', top: '0', right: 'auto', bottom: 'auto', margin: '0', transform: 'none', opacity: '1', zIndex: 'auto' });
        if (o.cp.nm) o.cp.nm.style.transform = 'none';
        if (o.cp.fg) { o.cp.fg.style.transform = 'translateX(-50%)'; o.cp.fg.style.transformOrigin = '50% 0'; }
        dst.forEach(x => { if (x.classList.contains('sq') && b.classList.contains('seal')) x.dataset.z = '1'; x.className = ''; ['data-k', 'data-a', 'data-w', 'data-tut', 'data-card', 'role', 'aria-label'].forEach(k => x.removeAttribute(k)); });
      });
      return m;
    }
    // 變之前：每一塊現在看起來在哪（還在動的，量到的就是動到一半的位置）
    function mvCap() {
      const M = S.mv, open = root.classList.contains('v9open'), cap = { sel: mvIdx(), tiles: {}, z: {}, bks: mvBks(true), cv: null, pk: [els.epk, els.ppk, els.epn, els.ppn].filter(x => x && !x.hidden) };
      const strip = open && !(M && M.kind === 'grow');     // 停好的打開狀態：手牌藏著，看得到的是底下那排小封面
      els.tiles.querySelectorAll('.tile:not(.gone)').forEach(t => {
        const tc = strip ? rectOf(els.v9o.querySelector(`.v9tab[data-i="${t.dataset.i}"] .v9tc`)) : null, r = tc ? mvSq(tc) : rectOf(t.querySelector('.cvw'));
        if (r) cap.tiles[t.dataset.i] = r;
        cap.z[t.dataset.i] = t.style.zIndex || '0';
      });
      const cv = open ? els.v9o.querySelector('.v9cv') : M && M.kind === 'shrink' ? M.cv : null, r = rectOf(cv);
      if (r) cap.cv = { id: open ? cv.dataset.card : M.id, r };
      cap.pk = open ? cap.pk.map(x => [x.parentNode, x.cloneNode(true)]) : [];   // 聲望條上「會掉多少」的預告：收起來時也慢慢淡掉
      return cap;
    }
    function mvStop() {
      const M = S.mv; S.mv = null; S.mvTok = null;
      root.classList.remove('v9mv', 'v9mg');
      if (!M) return;
      M.a.forEach(a => { try { a.cancel(); } catch (_) {} });
      M.tmp.forEach(x => x.remove());
    }
    const MV_AT = ['data-tut', 'data-i', 'data-k', 'data-w', 'data-card', 'role', 'aria-label', 'aria-current'], MV_ATS = MV_AT.map(k => '[' + k + ']').join(',');
    const mvBare = g => { MV_AT.forEach(k => g.removeAttribute(k)); g.querySelectorAll(MV_ATS).forEach(x => MV_AT.forEach(k => x.removeAttribute(k))); g.setAttribute('aria-hidden', 'true'); return g; };   // 只給眼睛看的複本：讀屏不念、程式也找不到
    // 收起來時留一份給眼睛看的：打開那一層的東西整個搬過去（圖不重抓、不閃），不收點擊
    function mvGhost() {
      const o = els.v9o, g = document.createElement('div');
      g.className = 'v9o v9og'; try { g.inert = true; } catch (_) {}
      while (o.firstChild) g.appendChild(o.firstChild);
      g.querySelectorAll('.v9pv, .v9colg, .v9swk').forEach(x => x.remove());
      mvBare(g);
      o.after(g);
      return g;
    }
    // 等這一輪都畫好了（手牌排好、封套換好字）再量新的位置、開始走；還沒畫到畫面上，看不到中間那一下
    function mvSoon(kind, cap, g) {
      const tok = S.mvTok = {}, bad = () => { if (g) g.remove(); };
      Promise.resolve().then(() => {
        if (S.mvTok !== tok || S.destroyed) { bad(); return; }
        try { mvGo(kind, cap, g); } catch (e) { console.error(e); mvStop(); bad(); }
      });
    }
    function mvGo(kind, cap, g) {
      const grow = kind === 'grow', box = grow ? els.v9o : g, cw = box.querySelector('.v9cw'), cv = cw && cw.querySelector('.v9cv'), C = rectOf(cw);
      if (!cv || !C) { mvStop(); if (g) g.remove(); return; }
      const D = grow ? MV_GROW : MV_SHRINK, i = grow ? mvIdx() : cap.sel, q = s => box.querySelectorAll(s), rd = x => Math.round(x * 1e3) / 1e3;
      const M = S.mv = { kind, a: [], tmp: g ? [g] : [], cv: g ? cv : null, id: cap.cv ? cap.cv.id : null };
      const Q = [], an = (el, kf, o) => { if (el) Q.push([el, kf, Object.assign({ duration: D, easing: MV_EASE, fill: 'both' }, o)]); };   // 先排隊：要量的全部量完才一起開始動（邊量邊動，瀏覽器每一次都要重排）
      const op = el => +getComputedStyle(el).opacity || 1, lin = { easing: 'linear' };
      const show = (el, a, b) => { if (el) { const o = op(el); an(el, [{ opacity: 0 }, { opacity: 0, offset: a }, { opacity: o, offset: b }, { opacity: o }], lin); } };   // 走到 a 才開始出現、b 之前全出現
      const hide = (el, b) => { if (el) { const o = op(el); an(el, [{ opacity: o }, { opacity: 0, offset: b }, { opacity: 0 }], lin); } };
      // ---- 手牌每一張 ↔ 底下那排自己的小封面
      const tiles = [...els.tiles.querySelectorAll('.tile:not(.gone)')], hr = els.tiles.getBoundingClientRect(), z = hr.width / (els.tiles.offsetWidth || 1) || 1;
      const at = (t, r) => { const w = t._w || 1, s = r.width / (w * z); return `translate(${rd((r.left - hr.left) / z - .5 * w * (1 - s))}px,${rd((r.top - hr.top) / z - .6 * w * (1 - s))}px) scale(${rd(s)})`; };   // 牌的 transform-origin＝50% 60%（duel.css .dl .tile）
      tiles.forEach(t => {
        const from = cap.tiles[t.dataset.i], tab = grow ? els.v9o.querySelector(`.v9tab[data-i="${t.dataset.i}"]`) : null, tc = tab && rectOf(tab.querySelector('.v9tc')), rest = (t._tf || 'none') + ' scale(1)';
        if (grow) {
          if (from && tc) an(t, [{ transform: at(t, from) }, { transform: at(t, mvSq(tc)) }]);
          an(t, [{ zIndex: cap.z[t.dataset.i] || '0' }, { zIndex: cap.z[t.dataset.i] || '0' }]);
          an(t, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .8 }, { opacity: 0 }], lin); show(tab, .34, .62);
        } else if (t.dataset.i !== i) { if (from) { an(t, [{ transform: at(t, from) }, { transform: rest }]); an(t, [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1 }], lin); } }
        else an(t, [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .5 }, { opacity: 1 }], lin);   // 打開的那張：大封面縮回來蓋住它，快到了才在底下放好（字才會在），大封面再淡掉
      });
      // ---- 大封面 ↔ 手牌裡那張
      const tl = tiles.find(t => t.dataset.i === i), R = grow ? cap.tiles[i] : tl ? restRect(tl) : null, back = grow && cap.cv && cap.cv.id === cv.dataset.card ? cap.cv.r : null;
      const tf = r => `translate(${rd((r.left - C.left) / z)}px,${rd((r.top - C.top) / z)}px) scale(${rd(r.width / C.width)})`, full = 'translate(0px,0px) scale(1)';
      if (grow) {
        if (back || R) an(cv, [{ transform: tf(back || R) }, { transform: full }]); else show(cv, 0, .5);
        if (!back && R) an(cv, [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1 }], lin);   // 疊著的時候右邊那幾張蓋住它：先淡進來兩三格，不是整張一下子蓋上去
        q('.v9cap, .v9tr, .v9wn').forEach(x => show(x, .25, .7)); q('.v9i, .v9sw').forEach(x => show(x, .5, .9));
        q('.v9col').forEach(x => { an(x, [{ transform: 'translateX(16px)' }, { transform: 'translateX(0px)' }]); show(x, .22, .62); });
        q('.a10now').forEach(x => show(x, .3, .8));
      } else {
        const from = (cap.cv && cap.cv.r) || C;
        if (R) { an(cv, [{ transform: tf(from) }, { transform: tf(R) }]); an(cv, [{ opacity: 1 }, { opacity: 1, offset: .52 }, { opacity: 0, offset: .86 }, { opacity: 0 }], lin); } else hide(cv, .5);
        q('.v9cap, .v9tr, .v9wn').forEach(x => hide(x, .35)); q('.v9i, .v9sw').forEach(x => hide(x, .2));
        q('.v9col').forEach(x => { an(x, [{ transform: 'translateX(0px)' }, { transform: 'translateX(16px)' }]); hide(x, .35); });
        q('.v9tabs, .a10now').forEach(x => hide(x, .3));
      }
      // ---- 泡泡、相剋圖、上一手、背包那一疊…：打開時淡掉、收起來淡回來
      [els.hint, root.querySelector('.dl-t .tcol'), root.querySelector('.dl-t .lastplay'), els.pool, els.aceSlot, els.noSay].forEach(x => { if (x && !x.hidden) { if (grow) hide(x, .22); else show(x, .34, .8); } });
      // 聲望條上「會掉多少」的預告：跟著淡進來、淡掉
      if (grow) [els.epk, els.ppk, els.epn, els.ppn].forEach(x => { if (x && !x.hidden) show(x, .1, .5); });
      mvSleeves(M, an, cap.bks, rd);
      if (!grow) cap.pk.forEach(([bar, x]) => { bar.appendChild(x); M.tmp.push(x); an(x, [{ opacity: 1 }, { opacity: 0, offset: .4 }, { opacity: 0 }], lin); });
      Q.forEach(([el, kf, o]) => { const a = A(el, kf, o); if (a) M.a.push(a); });
      Promise.all(M.a.map(a => a.finished)).then(() => { if (S.mv === M) mvStop(); }, () => {});
    }
    // 他那一排封套 大 ↔ 小：原來的樣子（複本，疊在上面）跟新的樣子走同一條路——色塊一樣寬、字疊在同一個位置，看起來是一張；複本淡掉，底下那條詞、少掉的字、變矮的那一截就跟著淡接
    function mvSleeves(M, an, old, rd) {
      if (!els.v9s || els.v9s.hidden) return;
      const now = mvBks(false), box = document.createElement('div'), bks = [...els.v9s.querySelectorAll('.bk')], L = [];
      box.className = 'v9sx'; box.setAttribute('aria-hidden', 'true');
      bks.forEach((b, j) => {
        const key = b.dataset.k || 'x' + j, o = old[key], n = now[key]; if (!o || !o.sq || !n || !n.sq) return;
        let bx = 0, by = 0; { const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(b).transform || ''); if (m) { const v = m[1].split(',').map(Number); bx = v[4] || 0; by = v[5] || 0; } }   // 停好時自己的位移（說要出的那張推高一點）
        L.push({ o, n, thin: o.thin && n.thin, P: mvPart(b), bx, by });
      });
      L.forEach(x => { if (x.o.cp) box.appendChild(x.o.cp.b); }); els.v9s.after(box); M.tmp.push(box);
      const u = (els.v9s.getBoundingClientRect().width / (els.v9s.offsetWidth || 1)) || 1;   // 整個盤面有沒有被縮放（寬螢幕）
      // 先把要量的都量完，再一起開始動
      const go = (P, bx, by, a, c, rest) => {
        const B = P.b.getBoundingClientRect(), q = rectOf(P.sq); if (!q) return null;
        const px = B.left - bx * u, py = B.top - by * u, z = q.width / ((P.sq.offsetWidth || 1) * u) || 1;      // z＝「這張不出」那張自己縮成 .86
        const at = R => { const k = R.width / q.width; return { k, x: R.left - px - k * (q.left - B.left), y: R.top - py - k * (q.top - B.top) }; };
        const T0 = at(a.sq), T1 = rest ? { k: 1, x: bx * u, y: by * u } : at(c.sq), tf = t => `translate(${rd(t.x / u)}px,${rd(t.y / u)}px) scale(${rd(t.k)})`;
        const out = [[P.b, [{ transform: tf(T0) }, { transform: tf(T1) }]]];
        if (P.nm && a.nm && c.nm) {
          const N = rectOf(P.nm), l = mvMid(N), f = (t, R) => { const g = mvMid(R); return `translate(${rd(((g.x - px - t.x) / t.k - (l.x - B.left)) / z / u)}px,${rd(((g.y - py - t.y) / t.k - (l.y - B.top)) / z / u)}px) scale(${rd(R.height / (N.height * t.k))})`; };
          out.push([P.nm, [{ transform: f(T0, a.nm) }, { transform: f(T1, c.nm) }]]);
        }
        if (P.fg && a.fg && c.fg) {
          const F = rectOf(P.fg), l = mvMid(F).x, f = (t, R) => `translate(-50%,0px) translate(${rd(((mvMid(R).x - px - t.x) / t.k - (l - B.left)) / u)}px,${rd(((R.top - py - t.y) / t.k - (F.top - B.top)) / u)}px) scale(${rd(R.height / (F.height * t.k))})`;
          out.push([P.fg, [{ transform: f(T0, a.fg) }, { transform: f(T1, c.fg) }]]);
        }
        return out;
      };
      L.map(x => ({ x, a: go(x.P, x.bx, x.by, x.o, x.n, true), b: x.o.cp ? go(x.o.cp, 0, 0, x.o, x.n, false) : null })).forEach(({ x, a, b }) => {
        const lin = { easing: 'linear' };
        [a, b].forEach(w => (w || []).forEach(([el, kf]) => an(el, kf)));
        if (!b) return;
        if (x.P.fg && x.o.cp.fg && x.o.fg && x.n.fg && Math.abs(x.o.fg.width - x.n.fg.width) > 2) { an(x.o.cp.fg, [{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: 0, offset: .3 }, { opacity: 0 }], lin); an(x.P.fg, [{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .3 }, { opacity: 1 }], lin); }   // 小旗的字不一樣長：換快一點，不要兩面疊成一團
        if (x.thin) { an(x.P.b, [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 1 }], lin); an(x.o.cp.b, [{ opacity: 1 }, { opacity: 0, offset: .5 }, { opacity: 0 }], lin); }   // 半透明的那張：一進一出剛好接起來，疊在一起會變深
        else { an(x.P.b, [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1 }], lin); an(x.o.cp.b, [{ opacity: 1 }, { opacity: 1, offset: .12 }, { opacity: 0, offset: .5 }, { opacity: 0 }], lin); }
      });
    }
    function renderV9Open(opt) {
      if (!V9B || !els.v9o) return;
      opt = opt || {};
      const apx = apxOpen9(), on = apx || v9Open(), was = root.classList.contains('v9open');   // apx＝v10 王牌的那一頁
      const cap = on !== was && !S.busy && !isOver() && mvOk() ? mvCap() : null;   // 轉場：變之前先記下每一塊在哪
      if (on !== was || S.busy) mvStop();
      if (cap) { root.classList.add('v9mv'); root.classList.toggle('v9mg', on); }   // v9mg＝打開的那一段：手牌、泡泡還看得到
      root.classList.toggle('v9apx', apx);
      if (!on) {
        root.classList.remove('v9open');
        const g = cap && els.v9o.firstChild ? mvGhost() : null;
        if (!els.v9o.hidden || els.v9o.innerHTML) { els.v9o.hidden = true; els.v9o.innerHTML = ''; els.v9o.dataset.id = ''; }
        renderV9Peek(null);
        if (was) renderV9Backs();
        if (g) { S.movedAt = performance.now() + MV_SHRINK - MOVE_MS; mvSoon('shrink', cap, g); } else if (cap) mvStop();   // movedAt：手牌還在飛的那一小段，點擊照停好之後的位置認（同換手 D-10）
        return;
      }
      poolStop();
      const v = S.v, sel = apx ? { i: 'ace', attr: aceAx(v) } : S.sel, c = cardOf(v, sel.i), pk = apx ? null : v9PeekNow();
      const cid = c.id + '|' + sel.i + (apx ? '|apx' : ''), covH = () => (apx ? cover10(v, c) : v9CoverHTML(v, sel, c)), colH = () => (apx ? col10(v) : v9ColHTML(v, sel, c, pk)), nowH = () => (apx ? `<div class="a10now" role="status">${esc(now10(v))}</div>` : '');
      // 從疊著打開：mvGo（上面）整頁一起走。從底下那排換一張：從那張小封面長到定位，原本那張墊在底下（.v9pv），長滿才拿掉——中間不露白
      const prevId = els.v9o.dataset.id || '', turn = was && !!prevId && prevId !== cid;
      const from = turn ? rectOf(els.v9o.querySelector(`.v9tab[data-i="${sel.i}"] .v9tc`)) : null;
      if (turn && S.mv) mvStop();                        // 還在長大就點了別張：其他的先到位
      root.classList.add('v9open');
      if (prevId !== cid) {
        const oldTabs = els.v9o.querySelector('.v9tabs'), keep = turn && from && !rm() && !FAST && !S.swRun, oldCv = keep ? els.v9o.querySelector('.v9cv') : null, oldCol = keep ? els.v9o.querySelector('.v9col') : null;
        els.v9o.innerHTML = `${nowH()}<div class="v9cw">${covH()}</div>${apx ? '' : duoHTML(sel) + swapHTML(v, sel, c)}<div class="v9col" role="group">${colH()}</div><div class="v9tabs" role="group"></div>`;
        v9TabsFill(els.v9o.querySelector('.v9tabs'), v, sel, oldTabs);
        if (oldCv) { const pv = document.createElement('div'); pv.className = 'v9pv'; pv.appendChild(oldCv); els.v9o.append(mvBare(pv)); }   // 放在最後面：程式找 .v9cv／.v9col 找到的是新的那張
        if (oldCol) { oldCol.className = 'v9col v9colg'; els.v9o.append(mvBare(oldCol)); }
        els.v9o.dataset.id = cid;
        v9BigLater(c);
      } else if (apx) {
        els.v9o.querySelector('.v9col').innerHTML = colH();
        const nw = els.v9o.querySelector('.a10now'); if (nw) nw.textContent = now10(v);
        v9TabsFill(els.v9o.querySelector('.v9tabs'), v, sel);
      } else {   // 同一張換屬性（或改出）：大封面不重畫（圖不閃），只換屬性標、右欄、頁籤
        const ab = els.v9o.querySelector('.v9cv .v9ab.big'), n = v9Star(sel.i, c, sel.attr);
        if (ab) { ab.dataset.a = sel.attr; ab.querySelector('.a').textContent = ZH[sel.attr]; ab.querySelector('.n').textContent = String(n); ab.querySelector('.n').classList.toggle('u17', up17(c, sel.attr)); }
        { const o = els.v9o.querySelector('.v9duo'), h = duoHTML(sel); if (o) o.remove(); if (h) els.v9o.querySelector('.v9cw').insertAdjacentHTML('afterend', h); }
        const wx = els.v9o.querySelector('.v9cv .v9wn'); if (wx) { wx.textContent = wornTx9(sel); wx.hidden = !wx.textContent; }
        els.v9o.querySelector('.v9col').innerHTML = v9ColHTML(v, sel, c, pk);
        v9TabsFill(els.v9o.querySelector('.v9tabs'), v, sel);
      }
      els.v9o.hidden = false;
      if (apx) fitCap10();
      renderV9Backs();
      renderV9Peek(pk);
      if (cap) { mvSoon('grow', cap, null); return; }
      const cw = els.v9o.querySelector('.v9cw'), cv = cw && cw.querySelector('.v9cv'), old = [...els.v9o.querySelectorAll('.v9pv, .v9colg')];
      if (!turn || !cv || rm() || FAST || S.swRun) return;   // 開打換一張：從背包那一疊長回來（swapTap 自己演）
      const to = from && rectOf(cw);
      if (!to) { old.forEach(x => x.remove()); A(cv, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' }); return; }
      // 長大的時候不擋手指（動的是裡面那一層 .v9cv，.v9cw 照樣停在定位；.v9mv 期間 .v9cv 不收點擊）：很快連點底下兩張，第二下要點得到那張小封面
      const M = S.mv = { kind: 'turn', a: [], tmp: old, cv: null, id: null }, s0 = mvSq(from), o = { duration: MV_TURN, easing: MV_EASE, fill: 'both' }, side = Math.round((1 - from.height / from.width) * 500) / 10;
      const add = (el, kf, x) => { const a = el ? A(el, kf, Object.assign({}, o, x)) : null; if (a) M.a.push(a); };
      root.classList.add('v9mv');
      add(cv, [{ transform: `translate(${Math.round(s0.left - to.left)}px,${Math.round(s0.top - to.top)}px) scale(${(s0.width / to.width).toFixed(3)})` }, { transform: 'translate(0px,0px) scale(1)' }]);
      add(cv, [{ clipPath: `inset(${side}% 0% ${side}% 0%)` }, { clipPath: 'inset(0% 0% 0% 0%)' }], { duration: Math.round(MV_TURN * .6) });   // 小封面那一格比較扁：上下先裁掉，長大時打開
      [...cw.querySelectorAll('.v9cap, .v9tr, .v9wn, .v9i'), ...els.v9o.querySelectorAll('.v9sw')].forEach(x => add(x, [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1 }], { easing: 'linear' }));
      old.filter(x => x.classList.contains('v9colg')).forEach(x => add(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'linear' }));   // 右欄：原本的字疊在新的上面淡掉（新的已經在底下，按得到）
      Promise.all(M.a.map(a => a.finished)).then(() => { if (S.mv === M) mvStop(); }, () => {});
    }
    // 聲望條預告（D6；J-ux 5-4 歸零預告）：斜紋那一段＝要掉的那段（揭曉時「要掉的那一段先變斜紋再消失」是同一個樣子）
    function renderV9Peek(pk) {
      if (!V9B) return;
      const v = S.v; if (!v) return;
      const seg = (el, hp, max, to, on) => {
        if (!el) return;
        const a = pct(Math.max(0, to), max), b = pct(Math.max(0, hp), max);
        if (!on || !(b > a)) { el.hidden = true; return; }
        el.style.left = a + '%'; el.style.width = (b - a) + '%'; el.hidden = false;
      };
      // v12 D-8：斜紋末端（還剩的那一段右邊）寫這一段是幾點：他＝保底扣多少、你＝最慘扣多少；0 不寫。數字貼著斜紋的左緣，左邊放不下＝壓在斜紋上（不蓋到上面那行的聲望數字）
      const num = (el, hp, max, to, n) => {
        if (!el) return;
        const bar = el.parentNode, on = n > 0 && hp > 0;
        el.hidden = !on; if (!on) return;
        el.textContent = '−' + n;
        el.style.left = Math.max(0, Math.round(bar.clientWidth * pct(Math.max(0, to), max) / 100) - el.offsetWidth) + 'px';
      };
      const e = pk && pk.e, p = pk && pk.p, z = !!(pk && pk.zero);
      num(els.epn, v.eHp, v.eMax, e ? e.to : 0, e ? e.hit | 0 : 0);
      num(els.ppn, v.pHp, v.pMax, z ? 0 : p ? p.to : 0, p ? p.hit | 0 : 0);
      seg(els.epk, v.eHp, v.eMax, e ? e.to : 0, !!(e && (e.hit | 0) > 0));
      seg(els.ppk, v.pHp, v.pMax, z ? 0 : p ? p.to : 0, !!(p && ((p.hit | 0) > 0 || z)));
      els.php.classList.toggle('v9zero', z);
      if (els.v9z) { const t = z ? String(U9.zero || '') : ''; if (els.v9z.textContent !== t) { els.v9z.textContent = t; fitRow(els.p); } }
    }
    function v9TabTap(x, ev) {
      const i = x.dataset.i === 'ace' ? 'ace' : +x.dataset.i;
      if (i === 'ace' && apexMode()) { if (!apexTap()) bumpEl(x); return; }
      if (i === 'ace' && encGhost(S.v)) { bumpEl(x); return; }
      if (S.sel && S.sel.i === i) { closeHand(true); return; }
      if (!v9Lift(i, ev && ev.detail ? { x: ev.clientX, y: ev.clientY } : null)) bumpEl(x);
    }
    // 打開（疊著那一排、頁籤都走這裡）：跟 liftCard 一樣，只差休息中的牌也可以打開來看（大鈕是灰的）
    function v9Lift(i, at) {
      if (!canAct()) return false;
      const v = S.v, c = cardOf(v, i); if (!c) return false;
      if (i === 'ace' && !aceLive(v)) return false;
      if (S.sel && S.sel.i === i) return true;
      const attr = i === 'ace' ? aceAx(v) : topAttr9(c), sel = { i, attr };
      if (!v9Rest(i) && !legal(sel)) return false;
      if (!gate(at ? { kind: 'card', i, attr, id: c.id, at } : { kind: 'card', i, attr, id: c.id })) return false;
      return applySel(sel, c);
    }
    // 再點同一處（修正 B1、M3）：點下去打開的那張，原本的位置在打開之後蓋的是打開那一層（王牌格上半＝「出這張」〔現在讓開了〕、375 第 5 張＝「i」與「出這張」左下）。
    //   點在那張原本的範圍裡：DBL_MS 內＝雙擊的第二下，什麼都不做；V9_SAME_MS 內落在「出這張」「或改出」「i」上、或落在右欄空白＝「再點那張」＝收起來（不出牌、不開唱片資訊）；
    //   過了 V9_SAME_MS 照按鈕本來的作用（看著「出這張」按下去的）
    const V9_SAME_MS = 1500;
    function v9SameSpot(ev) {
      const o = S.openTap, r = o && o.r;
      if (!r || !S.sel || o.i !== S.sel.i || !ev || !ev.detail) return false;
      return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    }
    // 轉場那 0.3 秒大封面還在飛（.v9mv 期間 .v9cv 不收點擊）：點在「i」停好的那個位置＝點到它，不當成點封面（收起來）
    function mvInfo(t, ev) {
      const cw = ev && ev.detail && root.classList.contains('v9mv') ? t.closest('.v9cw') : null, i = cw && cw.querySelector('.v9i'); if (!i) return null;
      const r = cw.getBoundingClientRect(); let x = r.left + i.offsetWidth / 2, y = r.top + i.offsetHeight / 2;
      for (let e = i; e && e !== cw; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      return Math.abs(ev.clientX - x) <= Math.max(22, i.offsetWidth / 2) && Math.abs(ev.clientY - y) <= Math.max(22, i.offsetHeight / 2) ? i : null;
    }
    function v9OpenTap(t, ev) {
      let x;
      if (!canAct() || !S.sel) return;
      const inf = t.closest('.v9i') || mvInfo(t, ev);
      const same = v9SameSpot(ev), dt = same ? performance.now() - S.openTap.t : Infinity;
      if (dt < DBL_MS) { log('v9:tap:dbl'); return; }
      if (dt < V9_SAME_MS && (inf || t.closest('.v9go, .v9alt, .v9sw, .v9duo'))) { log('v9:tap:same'); closeHand(true); return; }
      const sd = S.swEnd;                          // 剛換好：連點的那一下落在新的大封面上不算「再點＝收起來」；點一下跳過演出之後，手指還沒看到新的那張，那一小段什麼都不算
      if (sd && ev && ev.detail && performance.now() - sd.t < RUSH_MS && (sd.skip || t.closest('.v9cw'))) { log('swap:guard'); return; }
      if ((x = t.closest('.v9duo'))) { if (!duoTap()) bumpEl(x); return; }
      if ((x = t.closest('.v9sw'))) { swapTap(x); return; }
      if ((x = t.closest('.v9go'))) {
        if (v9Rest(S.sel.i)) return;               // 休息中：大鈕灰的，按了沒反應（J-ux 5-4）
        throwAttr(S.sel.i, S.sel.attr, x);
        return;
      }
      if ((x = t.closest('.v9alt'))) { const a = S.sel.attr, to = x.dataset.a, L = S.alt9; S.alt9 = alts9(a).map(y => (y === to ? a : y)); if (previewAttr(S.sel.i, to)) S.openTap = null; else { S.alt9 = L; bumpEl(x); } return; }   // 或改出：只換屬性，不出牌；按過別顆鈕＝不是連點，「再點同一處」的保護收掉
      if (inf) { const c = cardOf(S.v, S.sel.i); if (c) openInfo(c, S.sel.i === 'ace' ? 'hand-ace' : 'hand', S.sel.attr); return; }
      if ((x = t.closest('.v9tab'))) { v9TabTap(x, ev); return; }
      if (t.closest('.v9cw')) {                    // 再點大封面＝收起來（剛打開那一下的雙擊第二下不算）；.v9cw＝停好的那一格，還在長大時點的也算
        const o = S.openTap;
        if (o && o.i === S.sel.i && ev && ev.detail && performance.now() - o.t < DBL_MS && Math.hypot(ev.clientX - o.x, ev.clientY - o.y) < DBL_PX) return;
        closeHand(true);
        return;
      }
      if (t.closest('.v9col')) { if (same) closeHand(true); return; }   // 右欄的空白、「或改出」那幾個字：什麼都不做（手指偏一點不會把整張收掉）；落在打開那張原本的位置（王牌格）＝再點那張＝收起來
      closeHand(true);                             // 大封面與頁籤之間的縫：收起來
    }
    function infoOfOpen(x) {
      if (apxOpen9()) { const tb = x.closest('.v9tab'), i = tb && tb.dataset.i !== 'ace' ? +tb.dataset.i : 'ace', c = cardOf(S.v, i); if (c) openInfo(c, i === 'ace' ? 'hand-ace' : 'hand'); return !!c; }
      if (!S.sel) return false;
      const tb = x.closest('.v9tab'), i = tb ? (tb.dataset.i === 'ace' ? 'ace' : +tb.dataset.i) : S.sel.i, c = cardOf(S.v, i);
      if (c) openInfo(c, i === 'ace' ? 'hand-ace' : 'hand', i === S.sel.i ? S.sel.attr : null);
      return !!c;
    }
    // 手牌一排的位置（每張絕對定位；transform＝位移，打開／換一張／收回時 CSS 轉場 180 ms；減少動態＝直接換）。
    //   每張封面一樣大（F），疊著與打開都一樣；疊著＝每張往右錯開 dx（3 成寬）。
    //   打開第 k 張（不是最右那張）：只有 k 右邊的牌整疊往右滑開，k 整張露出來（跟右邊那疊隔 OPEN_GAP）並浮起 LIFT；
    //     k 和它左邊那幾張不動（店主：「往旁邊攤開…其他維持疊著的狀態」；審查 F4）。
    //     所以疊著那排不置中：起點 x0 盡量置中，但不超過「打開倒數第二張時左邊那幾張都不用動」的位置（390／430／360 等於靠左，375 放得下就偏左一點）。
    //     右邊那疊露出來的那一條先收窄（最窄 OPEN_MIN）；還放不下（360 打開後面幾張、390／430 打開倒數第二張）才把 k 左邊那幾條收窄、k 往左挪一點（最多 22 px，360）。
    //     要改回整排置中：x0 改成 xc（那時候打開一張，k 和左邊會一起往左挪 30–50 px）。
    //   打開最右那張（王牌／最後一張）：本來就整張露出來，只浮起，其他不動。
    // 王牌獨立一格（v6 店主 11-30）：這場有王牌（S.v.aceCard）就開。王牌固定在最右、整張露出；其他手牌平均排在左邊剩下的寬（疊著等距錯開），
    //   打開一張＝那張浮起來、蓋到最上面整張露出，右邊那幾張改成露右緣一條（左邊那組放不下「往旁邊攤開」的兩張整張＋縫）；王牌用掉了＝那一格留著（虛線框），手牌不跟著跳
    const aceSlotOn = () => !!(S.v && S.v.aceCard);
    function slotGeom(n, W, H, openIdx, hasAce) {
      const L = S.lay || {}, m = hasAce ? n - 1 : n;
      // 滿手＝min(這場手牌上限 pHand, 這場你總共有幾張 pCards)：開局包包只有 4 張＝4 張就排滿到王牌格左邊、不留一格空白（店主 12-01「把空白塞滿」）；
      //   天賦多拿牌（pHand 6、7）＝封面一樣大、間距擠一點，擠到每張露出不到 MIN_STRIP 才縮封面（店主 12-01「拿六張就再擠一點 四張就鬆一點」）
      const base = (E.CFG && E.CFG.handSize) || 5, cap = S.v && Number.isInteger(S.v.pHand) && S.v.pHand > 0 ? S.v.pHand : base;
      const tot = S.v && Number.isInteger(S.v.pCards) && S.v.pCards > 0 ? S.v.pCards : cap;
      const HS = Math.max(m, Math.min(cap, tot));
      let F = L.F || 80;
      F = Math.min(F, Math.floor((W - 8 - ACE_GAP) / (2 + STACK_DX * Math.max(0, Math.min(m, base) - 1))));
      if (HS > 1) F = Math.min(F, Math.floor((W - ACE_GAP - MIN_STRIP * (HS - 1)) / 2));
      F = Math.max(30, F);
      const y0 = Math.max(Math.min(LIFT + 3, H - F), Math.round((H - F) / 2 + 1));
      const R = W - F - ACE_GAP;                              // 左邊那組可以用的寬（王牌格左緣再往左 ACE_GAP）
      // 間距照滿手（HS）算、不照現在幾張：丟出一張＝右邊那幾張往左補位，抽新牌＝接在最右；不會每手整排重新攤開又收回（e2e-encore 375 抓到）
      const dx = HS > 1 ? Math.min(F + 8, (R - F) / (HS - 1)) : 0;
      const x0 = HS > 1 && dx >= F + 8 ? Math.round((R - F - dx * (HS - 1)) / 2) : 0;   // 滿手也排得開（不會發生在 5 張）：那組在左邊置中
      const pos = [];
      for (let k = 0; k < m; k++) pos.push({ x: Math.round(x0 + k * dx), y: y0, s: F, z: k + 1 });
      if (hasAce) pos.push({ x: W - F, y: y0, s: F, z: m + 1 });
      // 打開那張蓋到最上面；它右邊那幾張改成「左邊壓右邊」——每張露出右緣一條（寬跟疊著時一樣），左邊那幾張照舊露左緣一條：
      //   位置都不動，只換疊的順序，每張都還點得到（店主 11-30「這樣豈不是點不到下面的牌了嗎」）
      if (openIdx != null && openIdx >= 0 && openIdx < m) {
        pos[openIdx].z = m + 2;
        for (let k = openIdx + 1; k < m; k++) pos[k].z = m + 1 - (k - openIdx);
      }
      return { F, dx: Math.round(dx), w: Math.round(dx), wl: Math.round(dx), x0, y0, pos, slotX: W - F };
    }
    // 新牌桌（J-ux 5-3 第 5 列；SPEC D16）：封面 F 由 sizeBoardV9 給；王牌格比較小（AW）、貼最右、跟手牌下緣對齊；左邊那組照滿手（5、6、7 張）等距疊，
    //   每張露出至少 V9_STRIP（可點範圍 J-ux 5-8：30 以上×封面高），放不下先縮封面（sizeBoardV9 已經算好，這裡再保險一次）。打開一張的疊放順序照 slotGeom
    function v9Geom(n, W, H, openIdx, hasAce) {
      const L = S.lay || {}, slot = aceSlotOn() || !!hasAce, m = hasAce ? n - 1 : n, HS = Math.max(m, v9Full());   // 畫了王牌就一定有那一格（保險：aceCard 沒有時也不會把王牌排到畫面外）
      const AW = slot ? (L.AW || 64) : 0, AG = slot ? (L.AG != null ? L.AG : V9_AG) : 0;
      let F = L.F || 120;
      if (HS > 1) F = Math.min(F, Math.floor(W - AG - AW - V9_STRIP * (HS - 1)));
      F = Math.max(44, Math.min(F, H));
      const y0 = Math.max(0, H - F), R = W - AG - AW;
      const dx = HS > 1 ? Math.min(F + 8, (R - F) / (HS - 1)) : 0;
      const pos = [];
      for (let k = 0; k < m; k++) pos.push({ x: Math.round(k * dx), y: y0, s: F, z: k + 1 });
      if (hasAce) pos.push({ x: W - AW, y: y0 + F - AW, s: AW, z: m + 1 });
      if (openIdx != null && openIdx >= 0 && openIdx < m) {
        pos[openIdx].z = m + 2;
        for (let k = openIdx + 1; k < m; k++) pos[k].z = m + 1 - (k - openIdx);
      }
      return { F, dx: Math.round(dx), w: Math.round(dx), wl: Math.round(dx), x0: 0, y0, pos, slotX: slot ? W - AW : null, slotY: y0 + F - AW, slotS: AW };
    }
    // 滿手幾張（不含王牌）：這場手牌上限與這場總共有幾張取小（slotGeom 的 HS；換手時間距不跳）
    function v9Full() {
      const base = (E.CFG && E.CFG.handSize) || 5, cap = S.v && Number.isInteger(S.v.pHand) && S.v.pHand > 0 ? S.v.pHand : base;
      const tot = S.v && Number.isInteger(S.v.pCards) && S.v.pCards > 0 ? S.v.pCards : cap;
      return Math.max(1, Math.min(cap, tot));
    }
    function handGeom(n, W, H, openIdx, hasAce) {
      if (V9B) return v9Geom(n, W, H, openIdx, hasAce);
      if (aceSlotOn()) return slotGeom(n, W, H, openIdx, hasAce);
      const L = S.lay || {};
      let F = L.F || 80;
      F = Math.min(F, Math.floor((W - 8) / (1 + STACK_DX * Math.max(0, n - 1))));
      if (n >= 2) F = Math.min(F, Math.floor((W - OPEN_GAP) / (2 + OPEN_MIN * Math.max(0, n - 2))));
      F = Math.max(30, F);
      const dx = Math.round(F * STACK_DX), wmin = Math.max(1, Math.min(dx, Math.floor(F * OPEN_MIN)));
      const y0 = Math.max(Math.min(LIFT + 3, H - F), Math.round((H - F) / 2 + 1));   // 上下置中（往下 1 px：屬性鈕離相剋圖例遠一點）；浮起那張的框不能被手牌區上緣切到
      const xc = Math.round((W - F - dx * Math.max(0, n - 1)) / 2);
      const x0 = n >= 2 ? Math.max(0, Math.min(xc, W - 2 * F - OPEN_GAP - (n - 2) * dx)) : Math.max(0, xc);
      const pos = [];
      if (openIdx == null || openIdx < 0 || openIdx >= n - 1) {
        for (let k = 0; k < n; k++) pos.push({ x: x0 + k * dx, y: y0, s: F, z: k + 1 });
        return { F, dx, w: dx, wl: dx, x0, y0, pos };
      }
      const K = openIdx, m = n - K - 2;                    // m＝k 右邊、最後一張以外的那幾條
      let xk = x0 + K * dx, wl = dx, w = dx;
      const room = W - xk - 2 * F - OPEN_GAP;              // 右邊那幾條可以用的寬
      if (m > 0) w = Math.min(dx, Math.floor(room / m));
      if (m > 0 ? w < wmin : room < 0) {                   // 右邊收到最窄還放不下：k 和左邊那幾條往左收（第 0 張盡量不動）
        w = m > 0 ? wmin : dx;
        const want = W - 2 * F - OPEN_GAP - m * (m > 0 ? wmin : 0);
        if (K > 0) { wl = Math.max(wmin, (want - x0) / K); xk = Math.round(Math.min(xk, x0 + wl * K, want)); }
        else xk = Math.min(xk, want);
      }
      const xl = K > 0 ? Math.min(x0, xk - wmin * K) : xk;   // 第 0 張（只有收到最窄還不夠時才動）
      for (let k = 0; k < n; k++) {
        const x = k < K ? Math.round(xl + (xk - xl) * k / K) : k === K ? xk : xk + F + OPEN_GAP + (k - K - 1) * w;
        pos.push({ x, y: y0, s: F, z: k + 1 });
      }
      return { F, dx, w, wl: K > 0 ? (xk - xl) / K : dx, x0, y0, pos };
    }
    // 「你」那一列裡會被屬性鈕蓋到的東西（手牌區座標）：「你」、每個發燒配件、品味／底氣小籤、聲望數字；w＝藏起來的代價（聲望數字最不想藏）
    function nameRowItems() {
      const nm = els.p.querySelector('.nmrow'); if (!nm) return [];
      const hr = els.hand.getBoundingClientRect();
      const list = [[nm.querySelector(':scope > b'), 1], ...[...els.relics.children].map(e => [e, 1]), ...[...els.pst.children].map(e => [e, 1]), [nm.querySelector('.hpn'), 3]];
      return list.filter(x => x[0]).map(([el, w]) => { const r = el.getBoundingClientRect(); return { el, w, l: r.left - hr.left, r: r.right - hr.left, t: r.top - hr.top, b: r.bottom - hr.top }; }).filter(x => x.r > x.l);
    }
    function unhideNameRow() { els.p.querySelectorAll('.nmrow .under').forEach(e => e.classList.remove('under')); unshiftHp(); }
    // 聲望數字讓位（v6 王牌獨立一格：王牌在最右，它的屬性鈕一定蓋到最右的聲望數字）：往左挪到屬性鈕左邊，不藏
    function unshiftHp() { const h = els.p.querySelector('.nmrow .hpn'); if (h && h._dx) { h._dx = 0; h.style.transform = ''; } }
    // 屬性鈕放哪：跟著打開那張（正上方置中，夾在手牌區裡）。往上蓋到「你」那一列時，先試讓開「你」＋發燒配件／聲望數字，
    //   但只在讓開之後整組的中心還在那張上面（離左右緣 CHIP_IN 以上）時才讓——不然屬性鈕跑到右邊那疊上面、看起來像別張的（審查 F1）。
    //   讓不開就蓋過去：被蓋到的那幾個先藏起來（.under），不露出半截、也不會點到被蓋住的配件（F2）；收回時再出來。
    const CHIP_IN = 6;
    function placeChips(p, W) {
      unshiftHp();   // 先回原位再量（nameRowItems 量的是現在的位置）
      const pw = els.abpop.offsetWidth, ph = els.abpop.offsetHeight, top = Math.round(p.y - POP_GAP - ph);
      const clampL = l => Math.max(0, Math.min(W - pw, Math.round(l)));
      const nat = clampL(p.x + p.s / 2 - pw / 2);
      const all = nameRowItems(), items = all.filter(it => it.t < top + ph && it.b > top);   // 跟屬性鈕同一個高度的那幾個
      const hits = l => items.filter(it => it.l < l + pw + 2 && it.r > l - 2);
      let best = nat;
      if (items.length) {
        const lo = Math.max(...items.filter(it => it.w === 1).map(it => it.r + 6), 0), hpn = items.find(it => it.w > 1), hi = hpn ? hpn.l - 6 - pw : W - pw;
        const inCard = l => l + pw / 2 >= p.x + CHIP_IN && l + pw / 2 <= p.x + p.s - CHIP_IN;
        const cost = l => hits(l).reduce((s, it) => s + it.w, 0);
        const cands = [nat, Math.max(nat, lo), Math.min(nat, hi), hi >= lo ? Math.max(lo, Math.min(hi, nat)) : nat].map(clampL).filter((l, j) => j === 0 || inCard(l));
        cands.sort((a, b) => cost(a) - cost(b) || Math.abs(a - nat) - Math.abs(b - nat));
        best = cands[0];
      }
      els.abpop.style.left = best + 'px';
      els.abpop.style.top = top + 'px';
      const under = new Set(hits(best).map(it => it.el));
      // 聲望數字被蓋到：往左挪到屬性鈕左邊 6 px（挪過去蓋到的「你」／配件／品味底氣改藏起來）；挪不下（會出到左緣）才照舊藏
      const hp = items.find(it => it.w > 1);
      if (hp && under.has(hp.el)) {
        const dx = Math.round(best - 6 - hp.r);
        if (hp.l + dx >= 0) {
          under.delete(hp.el);
          hp.el._dx = dx; hp.el.style.transform = `translateX(${dx}px)`;
          all.forEach(it => { if (it.w === 1 && it.t < hp.b && it.b > hp.t && it.l < hp.r + dx + 2 && it.r > hp.l + dx - 2) under.add(it.el); });
        }
      }
      all.forEach(it => it.el.classList.toggle('under', under.has(it.el)));
    }
    // v8 唱片籤在手牌（NOTES-U1）：每張露出來的寬（右邊有牌壓著＝到下一張左緣；整張露出來＝整張寬）放得下一行字＝橫的貼左下角；放不下＝直排（.v，貼左緣往上長）。
    //   露右緣的那一疊（王牌獨立一格、打開第 k 張之後它右邊那幾張；v7 小標同一條）＝換到右下（.r）
    function layoutTags(tiles, pos, g, n, open, openIdx, hasAce) {
      const m = hasAce ? n - 1 : n, flip = aceSlotOn() && open && openIdx < m;
      tiles.forEach((t, k) => {
        const tg = t.querySelector('.v8t'); if (!tg) return;
        const right = flip && k > openIdx && k < m, p = pos[k], w = p.s || g.F, z = p.z | 0;
        // 露出來的寬：疊在它上面（z 比較大）而且壓到它的那幾張，左緣（或右緣）最近的那一張到它的距離
        let vis = w;
        pos.forEach((q, j) => {
          if (j === k || (q.z | 0) <= z) return;
          const qw = q.s || g.F;
          if (!right && q.x > p.x && q.x < p.x + w) vis = Math.min(vis, q.x - p.x);
          if (right && q.x + qw > p.x && q.x + qw < p.x + w) vis = Math.min(vis, p.x + w - (q.x + qw));
        });
        tg.classList.toggle('r', right);
        tg.classList.remove('v');
        const k18 = tg.getAttribute('data-v8t'), S18 = T18 && U18.tagS ? U18.tagS[E.tagGood(k18) ? 'full' : k18] : null, full = S18 ? tg._full || (tg._full = tg.textContent) : '';
        if (S18 && tg.textContent !== full) tg.textContent = full;
        if (S18 && vis > 0 && vis < tg.offsetWidth + 1) tg.textContent = S18;   // v18：露出來的那一條放不下全名＝寫兩個字的短名（打開那張照寫全名）
        const need = tg.offsetWidth + 1;
        tg.classList.toggle('v', vis > 0 && vis < need);
      });
    }
    // 片況貼紙（2026-12-24）：露右緣的那一疊（切磋：打開一張之後它右邊那幾張）換到右下，跟屬性標、籤同一條。
    //   左下放不下貼紙＋籤兩行（手牌 6、7 張封面縮小、屬性標底下又多一格「壓」）＝先收籤：籤整趟不變、打開那張右上角照寫；貼紙會變，留著。
    //   連貼紙都碰到「剋他／被剋」（360 寬 7 張）＝屬性標那串先排緊一點（.cndt），再不夠才連貼紙也收：詞要看得到
    function layoutCond(tiles, pos, g, n, open, openIdx, hasAce) {
      const m = hasAce ? n - 1 : n, flip = aceSlotOn() && open && openIdx < m;
      const L = tiles.map((t, k) => {
        const cd = t.querySelector('.cnd'); if (!cd) return null;
        cd.classList.toggle('rt', flip && k > openIdx && k < m);   // 不叫 .r：duel.css 有一條 .dl .r 是紅字
        return { k, cd, tg: t.querySelector('.v8t'), ch: t.querySelector('.v7c'), F: pos[k].s || g.F, up: false };
      }).filter(Boolean);
      const low = ch => [...ch.children].reduce((b, x) => /^v9(h|w0)\b/.test(x.className) ? b : Math.max(b, x.offsetTop + x.offsetHeight), 0);   // 那串真的有字的下緣（留給「本」、還沒教到的那格是空的）
      const fit = x => { const h = x.cd.offsetHeight; x.ch.classList.remove('cndt'); let b = low(x.ch); if (b + h > x.F) { x.ch.classList.add('cndt'); b = low(x.ch); } return b; };   // 放不下＝那串先排緊；回下緣
      // v15「剛洗好」比等級字寬：露出來的那一條放不下＝字排緊（.cdt），還不夠＝直排（.cdv，貼左緣往上長）；直排會碰到底下的詞（台上七張）＝只留後兩個字「洗好」（.cdw）
      //   疊著的那幾張一起換（SPEC §9.4-29）：430 寬五張時露出來 34、35 px 交錯，各自判斷會一張橫一張直。最上面整張露出來的那張自己算
      const fr = L.filter(x => x.cd.classList.contains('fr')); fr.forEach(x => {
        x.cd.classList.remove('cdt', 'cdv', 'cdw');
        x.vis = x.F; pos.forEach((q, j) => { if (j !== x.k && (q.z | 0) > (pos[x.k].z | 0) && q.x > pos[x.k].x) x.vis = Math.min(x.vis, q.x - pos[x.k].x); });
      });
      [fr.filter(x => x.vis < x.F), fr.filter(x => !(x.vis < x.F))].forEach(G => {
        const over = () => G.some(x => x.cd.offsetWidth > x.vis), all = (a, b) => G.forEach(x => { if (a) x.cd.classList.remove(a); x.cd.classList.add(b); });
        if (over()) all('', 'cdt');
        if (over()) { all('', 'cdv'); G.forEach(x => { x.up = true; }); }
        if (G.some(x => x.up && x.ch && fit(x) + x.cd.offsetHeight > x.F)) { all('cdv', 'cdw'); G.forEach(x => { x.up = false; }); }
      });
      L.forEach(x => {
        if (!x.ch) return;
        const b = fit(x), h = x.cd.offsetHeight;
        if (x.tg) x.tg.classList.toggle('cndx', x.up || b + x.tg.offsetHeight + h > x.F);
        x.cd.classList.toggle('cndx', b + h > x.F);
      });
    }
    function layoutHand(animate) {
      const W = els.hand.clientWidth, H = els.hand.clientHeight;
      if (!W || !H) return;
      const tiles = [...els.tiles.querySelectorAll('.tile')].filter(t => !t.classList.contains('gone'));
      const n = tiles.length;
      const idOf = t => (t.dataset.i === 'ace' ? 'ace' : +t.dataset.i);
      const openIdx = S.sel && !V9B ? tiles.findIndex(t => idOf(t) === S.sel.i) : -1;   // 新牌桌：打開的時候手牌整排藏著（上面蓋一層），位置不動——打開、收起來的轉場才接得起來
      const open = openIdx >= 0;
      els.hand.classList.toggle('open', open); root.classList.toggle('hopen', open);
      const still = !animate || rm();
      const hasAce = n > 0 && idOf(tiles[n - 1]) === 'ace';
      const g = handGeom(n, W, H, open ? openIdx : null, hasAce), pos = g.pos;
      // 王牌格用掉了（不在手牌裡）：那一格留虛線框（v6 王牌獨立一格）
      if (aceSlotOn() && g.slotX != null) {
        if (!els.aceSlot) { els.aceSlot = document.createElement('div'); els.aceSlot.className = 'aceslot'; els.aceSlot.setAttribute('aria-hidden', 'true'); els.aceSlot.textContent = T('aceSlot'); els.hand.appendChild(els.aceSlot); }
        els.aceSlot.hidden = hasAce;
        els.aceSlot.style.cssText = g.slotS ? `left:${g.slotX}px;top:${g.slotY}px;width:${g.slotS}px;height:${g.slotS}px` : `left:${g.slotX}px;top:${g.y0}px;width:${g.F}px;height:${g.F}px`;
      } else if (els.aceSlot) els.aceSlot.hidden = true;
      layoutPool(g);
      if (open) { const p = pos[openIdx]; p.y -= LIFT; p.up = true; }   // 疊放順序照舊（右邊那疊在上面）：打開＝右邊那疊滑開把它露出來，像新接龍
      S.handGeom = { F: g.F, dx: g.dx, w: g.w, wl: g.wl, x0: g.x0, y0: g.y0, n, open: open ? openIdx : null };
      // 位置沒變的那張不碰（fit() 每次都會重排一次：不能把正在滑的那張打斷成直接跳到終點）
      //   （比的是上次寫進去的值 t._tf／t._w：style.transform 讀回來的字串瀏覽器會重排空白，不能直接比）
      const changed = tiles.some((t, k) => t._tf !== `translate(${pos[k].x}px,${pos[k].y}px)` || t._w !== pos[k].s);
      if (still && changed) els.hand.classList.add('noanim');
      tiles.forEach((t, k) => {
        const p = pos[k], tf = `translate(${p.x}px,${p.y}px)`;
        if (t._w !== p.s) { t._w = p.s; t.style.width = p.s + 'px'; t.style.height = p.s + 'px'; }
        if (t._tf !== tf) { t._tf = tf; t.style.transform = tf; }
        t.style.zIndex = String(p.z);
        if (S.poolAn && S.poolAn.t === t) { S.poolAn.z = String(p.z); t.style.zIndex = '60'; }   // 整包輪流：正從卡池抽上來的那張
        t.classList.toggle('up', !!p.up);
      });
      if (V7 || V9B || REST) {   // v7 小標跟著露出的那一側（裁定 9）：王牌獨立一格的排法，打開第 k 張之後它右邊那幾張改成露右緣（slotGeom 的疊放順序）＝小標換到右上
        const m = hasAce ? n - 1 : n, flip = aceSlotOn() && open && openIdx < m;
        if (V7 || V9B) tiles.forEach((t, k) => { const ch = t.querySelector('.v7c'); if (ch) ch.classList.toggle('r', flip && k > openIdx && k < m); });
        if (REST) {   // 休息籤（裁定 11）：每張露出的寬 ≥36＝橫籤（寬＝露出的那一條）；不到 36（六張手牌）＝兩行小籤。露右緣的那一疊跟小標一樣換到右邊
          //   露出的寬照真的排出來的位置量（相鄰兩張的 x 差裡最小的那個；g.dx 是四捨五入過的，375 寬五張時 41.75 → 位置差有 41 也有 42）
          let strip = g.F; for (let k = 0; k + 1 < n; k++) strip = Math.min(strip, pos[k + 1].x - pos[k].x);
          strip = Math.max(0, Math.floor(strip)); const wide = strip >= REST_WIDE;
          tiles.forEach((t, k) => {
            const rt = t.querySelector('.v7r'); if (!rt) return;
            const right = flip && k > openIdx && k < m, full = !right && (k + 1 >= n || pos[k + 1].x - pos[k].x >= g.F);   // 右邊沒有牌壓著（左邊那組最右那張）＝整張露出來
            rt.classList.toggle('h', wide); rt.style.width = wide ? strip + 'px' : ''; rt.classList.toggle('r', right);
            const rz = t.querySelector('.v7rz'); if (rz) { rz.style.width = (full ? g.F : strip) + 'px'; rz.classList.toggle('r', right); }
          });
        }
      }
      if (V8T) layoutTags(tiles, pos, g, n, open, openIdx, hasAce);
      if (CD) layoutCond(tiles, pos, g, n, open, openIdx, hasAce);
      // v12（MERGED 10）：他什麼都沒說的那一手（第 16 位起），屬性標底下那排「剋他／被剋」整排沒有。原地寫一句「他沒說，自己猜」，才不會像畫面壞掉。最右邊整張露出來的那張上面
      if (V9B && U9.noSay) {
        const q = tiles[hasAce ? n - 2 : n - 1], say = !!q && !open && !tutOn() && S.v && Array.isArray(S.v.eBacks) && S.v.eBacks.length > 0 && S.v.raise == null && !S.v.rest9 && !S.busy && !isOver();
        if (say && !els.noSay) { els.noSay = document.createElement('div'); els.noSay.className = 'v9nosay'; els.noSay.textContent = U9.noSay; els.hand.appendChild(els.noSay); }
        if (els.noSay) { els.noSay.hidden = !say; if (say) { const p = pos[tiles.indexOf(q)]; const w = Math.max(0, (p.s || g.F) - 38); els.noSay.style.left = p.x + 34 + 'px'; els.noSay.style.width = w + 'px'; els.noSay.style.fontSize = w < 92 ? '12px' : ''; els.noSay.style.top = p.y + 4 + 'px'; } }
      }
      // 屬性鈕：打開那張正上方（往上蓋到「你」那一列——.dl.hopen 讓你那一塊疊在牌桌上面；讓開或藏起那一列的東西見 placeChips）
      if (open && !els.abpop.hidden) placeChips(pos[openIdx], W);
      else unhideNameRow();
      if (S.apxOpen) placeApex();
      if (still && els.hand.classList.contains('noanim')) { void els.hand.offsetWidth; if (!rm()) els.hand.classList.remove('noanim'); }
      else if (rm()) els.hand.classList.add('noanim');
    }

    // ---------------- 尺寸：沒有捲動；依盤面可用高度換一級 ----------------
    function fit() {
      S.fitRaf = 0;
      if (S.destroyed) return;
      if (S.pk) packClose();
      const H = root.clientHeight;
      root.classList.remove('roomy', 'compact', 'short', 'tighter');
      if (H > 0) {
        if (H >= 580) root.classList.add('roomy');   // 580：430×932 的橫條往上長之後盤面約 584（shops/dip.json strip.grow.panel）
        else if (H < 450) root.classList.add('short');
        else if (H < 500) root.classList.add('compact');
      }
      sizeBoard();
      if (root.scrollHeight > root.clientHeight + 1) { root.classList.add('tighter'); sizeBoard(); }
      fitRow(els.e); fitRow(els.p);
      placeLeg();
    }
    // 牌桌（兩張封面＋下面那行字＋中間字帶）與手牌區：
    //   手牌區至少 handMin（疊著那一排放得下；v4 的數字照留，牌桌的大小不變）；其餘給牌桌，兩張封面照剩下的高與寬放大（空出來的高度給牌桌）；
    //   封面到上限還有多的，給手牌區（疊著的那一排大一點、上下置中）——中間不留空帶（FIXLIST 9）。
    //   打開一張時屬性鈕在那張正上方、往上蓋到「你」那一列（不再要手牌區自己放得下屬性鈕；v5 手風琴）。
    //   兩張封面中間只留 --gap（相剋圖例與「第 n／6 手」搬到中間字帶的左邊）。
    //   [上緣 --tp, 字高 --lab, 中間字帶高, 封面最小, 封面最大, 手牌區最低]（上緣、字高跟 duel.css 的 .dl-t 一致）
    const BOARD = { short: [4, 17, 66, 84, 176, 120], compact: [6, 19, 72, 96, 176, 120], base: [6, 19, 74, 100, 176, 127], roomy: [12, 20, 80, 110, 196, 135] };
    const PAIR_GAP = 10, TX = 12;
    // 上一手小列的高（小封面＝高 − 2）與它跟兩張大封面之間的縫；小列出現時 --lp＝高＋縫（第一手 0）
    const LP_H = { short: 28, compact: 30, base: 32, roomy: 36 }, LP_GAP = 3;
    const HAND_R = 0.68, HAND_K = 1.15, HAND_PAD = 8;   // 手牌封面＝牌桌封面 × 0.68（上限）；手牌區要 F × 1.15 ＋ 8 才放得下（跟下面 F 的算法同一組數字）
    // 新牌桌（J-ux 5-3「出牌前」；NOTES-UI B4）：由上到下 他那一列｜縫｜（上一手小列｜縫）｜封套一排｜縫｜相剋圖＋泡泡｜縫｜手牌｜縫｜你那一列。
    //   [封套邊長, 相剋圖＋泡泡那一列高, 手牌封面, 王牌格, 上一手小列高]；封套一排高＝封套＋推高 16＋小旗 12；手牌區高＝封面＋打開時浮起 6。
    //   縫＝剩下的高平分（第 1 手四條、第 2 手起五條：上一手小列的高從縫裡出，手牌第 1 手到第 6 手一樣大）。放不下：先縮手牌封面、再縮封套（縫最少 4）
    const V9SZ = { short: [80, 48, 126, 64, 28], compact: [96, 54, 144, 64, 30], base: [100, 60, 150, 72, 32], roomy: [128, 68, 176, 80, 36] };
    const V9_LIFT = 16, V9_FLAG = 12, V9_STRIP = 30, V9_AG = 12, V9_AGMIN = 8, V9_HL = 6, V9_SGAP = 22, V9_SGMIN = 12, V9_GAPV = 24, V9_BANDX = 32;
    // 打開一張牌（J-ux 5-3「打開一張牌」；D1 3-1、3-2）：[封套寬, 封套色塊高, 底下那條詞高, 大封面目標邊長, 頁籤列高, 舉的那張推高]。封套那一排＝小旗 12＋推高＋色塊＋詞（390／375／430／360＝90／78／104／92；375×548 推高只有 6）。
    //   大封面＝目標、右欄至少 64＋縫 8、上下放得下（四條縫每條至少 2）三者取小；縫＝剩下的高平分四條（他那一列｜封套｜大封面｜小封面那排｜你那一列）
    //   店主 12-22：底下那排從 44 高的字換成小封面（52–66 高）——多出來的高從封套色塊（少 2 到 8）與縫（留 2）出，大封面照舊
    const V9OP = { short: [64, 38, 22, 228, 52, 6], compact: [72, 48, 24, 264, 56, 8], base: [76, 46, 24, 276, 58, 8], roomy: [84, 56, 28, 320, 66, 8] };
    const V9_COLMIN = 64, V9_COLGAP = 8, V9_OGAP = 2, V9_TABFLEX = 8, V9_TABGAP = 4, V9_ACETAB = 6, V9_ACEGO = 8;
    // 揭曉（J-ux 5-5 預算表）：[牌桌封面目標, 封面下那行字高（3–4 px 縫＋行高）, 結果框最低, 手牌縮到多高]（375×548 手牌只剩一排淡淡的小封面）
    const V9RV = { short: [150, 20, 104, 44], compact: [163, 23, 104, 92], base: [176, 23, 104, 96], roomy: [196, 23, 85, 108] };
    // D-5（v12）：那兩行字的高從縮小的手牌來（375×548 再從封面讓 6）：[藝人＋專輯兩行, 手牌縮到多高, 封面最大]
    const V9NM = { short: [28, 40, 144], compact: [30, 64, 163], base: [30, 68, 176], roomy: [32, 84, 196] };
    function sizeBoardV9() {
      const k = ['short', 'compact', 'roomy'].find(c => root.classList.contains(c)) || 'base';
      let [sl, band, F, AW, lpH] = V9SZ[k];
      const total = root.clientHeight, W = root.clientWidth;
      if (!total || !W) return;
      const hw = els.hand.clientWidth || (W - 2 * TX), slot = aceSlotOn(), HS = v9Full();
      const AWx = slot ? AW : 0;
      // 每張露出至少 V9_STRIP；放不下先把王牌格前的縫從 12 收到 8，還不夠才縮封面（修正・不擋路 9：360 寬 5 張照 SPEC 給 144）
      let AG = slot ? V9_AG : 0;
      if (HS > 1) { if (slot) AG = Math.max(V9_AGMIN, Math.min(V9_AG, hw - AWx - F - V9_STRIP * (HS - 1))); F = Math.min(F, Math.floor(hw - AG - AWx - V9_STRIP * (HS - 1))); }
      const eH = els.e.offsetHeight, nm = els.p.querySelector('.nmrow');
      const pRow = nm ? (els.php.offsetTop + els.php.offsetHeight - nm.offsetTop) + (parseFloat(getComputedStyle(els.p).paddingBottom) || 0) : 34;
      const lp = lpHas() ? lpH : 0, gaps = lp ? 5 : 4;
      // 不舉牌的手：推高＋小旗那一段用不到（封套一排只剩封套），那段高也算多出來的（修正・不擋路 7）
      const lift = S.v && Array.isArray(S.v.eBacks) && S.v.eBacks.length && S.v.raise == null && !S.v.rest9 ? 0 : V9_LIFT + V9_FLAG;
      let RH = sl + lift;
      let room = total - eH - lp - RH - band - (F + V9_HL) - pRow - 1;
      if (room < gaps * 4) { const c = Math.max(0, Math.min(F - 90, gaps * 4 - room)); F -= c; room += c; }
      if (room < gaps * 4) { const c = Math.max(0, Math.min(sl - 56, gaps * 4 - room)); sl -= c; RH -= c; room += c; }
      F = Math.max(44, F);
      // 空帶 ≤24（J-ux 5-9 第 1 條；修正・不擋路 7）：縫最多到 gMax（24 扣掉縫旁邊自己帶的白：他那一列聲望條底下的留白、手牌上緣浮起那 6）。
      //   多出來的高（第 1 手沒有上一手小列、不舉牌的手、手牌 6／7 張封面縮小）不平分成縫：先給封套（寬放得下、封套之間至少 12），
      //   再給泡泡帶（泡泡撐滿那一帶，最多多 V9_BANDX），還有剩才回到縫。手牌封面 F 不受影響（第 1 手與第 2 手一樣大）
      const hpE = els.e.querySelector('.hp'), rE = els.e.getBoundingClientRect(), kE = rE.height && eH ? rE.height / eH : 1;
      const padE = hpE ? Math.max(0, Math.round((rE.bottom - hpE.getBoundingClientRect().bottom) / kE)) : 0;
      //   最上面那條縫（他那一列到封套一排）另外算：tp 最多 24 − padE
      const gMax = V9_GAPV - V9_HL, tpC = Math.max(2, Math.min(gMax, V9_GAPV - padE));
      let g = Math.max(2, Math.floor(room / gaps)), tp = g;
      if (g > tpC) {
        let extra = room - tpC - (gaps - 1) * gMax;
        if (extra <= 0) { tp = tpC; g = Math.floor((room - tpC) / (gaps - 1)); }
        else {
          const slCap = Math.floor((W - 2 * TX - 2 * V9_SGMIN) / 3), d1 = Math.max(0, Math.min(extra, slCap - sl));
          sl += d1; RH += d1; extra -= d1;
          const d2 = Math.min(extra, V9_BANDX); band += d2; extra -= d2; room -= d1 + d2;
          const e1 = Math.floor(extra / gaps); g = gMax + e1; tp = tpC + e1 + (extra - e1 * gaps);
        }
      }
      band += Math.max(0, room - tp - (gaps - 1) * g);   // 分不完的那幾 px 給泡泡帶：第 1 手與之後每一手，你那一列都在同一個位置（打開一張時大封面才不會忽大忽小）
      const handH = F + V9_HL;
      const tableH = tp + (lp ? lp + g : 0) + RH + g + band;
      els.table.style.height = tableH + 'px';
      els.table.style.setProperty('--tp', tp + 'px');
      els.hand.style.height = handH + 'px';
      root.style.setProperty('--lp', (lp ? lp + g : 0) + 'px'); root.style.setProperty('--lp-h', lpH + 'px');
      root.style.setProperty('--v9g', g + 'px'); root.style.setProperty('--v9sl', sl + 'px'); root.style.setProperty('--v9rh', RH + 'px');
      root.style.setProperty('--v9sg', Math.max(6, Math.min(V9_SGAP, Math.floor((W - 2 * TX - 3 * sl) / 2))) + 'px');
      root.style.setProperty('--band-h', band + 'px');
      // 出牌前牌桌兩格不畫；--scv 只給打完（over）之後、揭曉以外的那幾個地方一個合理的大小（邊長＝那一排的高＋縫 − 封面下那行字）
      const lab = k === 'short' ? 17 : k === 'roomy' ? 20 : 19, byW = Math.floor((W - 2 * TX - PAIR_GAP) / 2);
      const scv = Math.max(44, Math.min(byW, RH + g - lab - 6));
      root.style.setProperty('--scv', scv + 'px');
      // 揭曉（.dl.v9rv；J-ux 5-5 停住那一格的預算）：牌桌上緣到手牌下緣這一段蓋一層，版面的高不動（你那一列不跳）。
      //   由上到下：縫｜兩張封面（--v9rvc）｜封面下那行字｜縫｜結果框（至少 --v9rvch）｜縫｜手牌縮小（高 HS，貼著原本手牌的下緣）。
      //   縫＝剩下的平分三條（4–12）；結果框不到最低：先縮手牌（最小 40）、再縮封面（最小 120）
      const [rc1, rlab1, rch, rhs1] = V9RV[k], hb = tableH + g + handH, NM = V9NM[k], rc0 = Math.min(rc1, NM[2]), rlab = rlab1 + NM[0] + (tut ? 6 : 0), rhs0 = Math.min(rhs1, NM[1]);   // 教學：框住結果框的金框往外多 6 px，字跟框之間就多留 6，《專輯》那一行才不會被蓋掉
      let RC = Math.min(rc0, byW), HSr = rhs0;
      const X = hb - RC - rlab - HSr, gr = Math.max(4, Math.min(12, Math.floor((X - rch) / 3)));
      let CH = X - 3 * gr;
      if (CH < rch) { const c = Math.max(0, Math.min(HSr - 40, rch - CH)); HSr -= c; CH += c; }
      if (CH < rch) { const c = Math.max(0, Math.min(RC - 120, rch - CH)); RC -= c; CH += c; }
      root.style.setProperty('--v9rvc', RC + 'px'); root.style.setProperty('--v9rvt', gr + 'px');
      root.style.setProperty('--v9rvb', (gr + RC + rlab + gr) + 'px'); root.style.setProperty('--v9rvch', CH + 'px');
      root.style.setProperty('--v9rhs', (Math.round(HSr / handH * 1000) / 1000) + '');
      // 打開一張牌的版面（.dl.v9open；renderV9Open）：他那一列下緣到你那一列上緣之間，照 V9OP 排；疊著的手牌高與牌桌高不動（打開＝上面蓋一層，你那一列不跳）
      //   上下不夠時先縮底下那排小封面（最多 V9_TABFLEX），再不夠才縮大封面
      const [ow, ob, owh, oB, otab0, olift] = V9OP[k], rho = V9_FLAG + olift + ob + owh;
      const rr = root.getBoundingClientRect(), pTop = nm ? Math.floor(nm.getBoundingClientRect().top - rr.top) : total - pRow, avail = pTop - eH;
      const oBw = Math.min(oB, hw - V9_COLMIN - V9_COLGAP), otab = Math.max(otab0 - V9_TABFLEX, Math.min(otab0, avail - rho - oBw - 4 * V9_OGAP));
      const B = Math.max(120, Math.min(oBw, avail - rho - otab - 4 * V9_OGAP));
      const og = Math.max(V9_OGAP, Math.floor((avail - rho - B - otab) / 4));
      root.style.setProperty('--v9og', og + 'px'); root.style.setProperty('--v9rho', rho + 'px');
      root.style.setProperty('--v9bw', ow + 'px'); root.style.setProperty('--v9bb', ob + 'px'); root.style.setProperty('--v9bwh', owh + 'px');
      root.style.setProperty('--v9ot', (eH + og + rho + og) + 'px'); root.style.setProperty('--v9B', B + 'px'); root.style.setProperty('--v9colw', (hw - B - V9_COLGAP) + 'px');
      root.style.setProperty('--v9tabh', otab + 'px'); root.style.setProperty('--v9tg', og + 'px'); root.style.setProperty('--v9olift', olift + 'px');
      root.style.setProperty('--v9osg', Math.max(6, Math.min(V9_SGAP, Math.floor((W - 2 * TX - 3 * ow) / 2), 12)) + 'px');
      // 打開王牌（7 星，沒有或改出）：「出這張」下緣讓開王牌格（上緣再往上 V9_ACEGO），再點王牌原本的位置＝右欄空白＝收起來，不會出掉（修正 B1）
      const kz = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1, hTop = (els.hand.getBoundingClientRect().top - rr.top) / kz;
      const agb = slot ? Math.max(0, Math.min(B - 96, Math.ceil(eH + og + rho + og + B - (hTop + handH - AWx) + V9_ACEGO))) : 0;
      root.style.setProperty('--v9agb', agb + 'px');
      S.lay = { F, handH, handMin: handH, scv, AW: AWx, AG, g, sl, band, lpH, v9: true, o: { B, og, rho, tab: otab, col: hw - B - V9_COLGAP, bw: ow },
        rv: { RC, gr, lab: rlab, CH, HS: HSr, top: gr + RC + rlab + gr, lim: hb - HSr - Math.max(2, gr - 2) } };
      layoutHand(false);
      placeV9Pointer();
    }
    function sizeBoard() {
      if (V9B) return sizeBoardV9();
      const k = ['short', 'compact', 'roomy'].find(c => root.classList.contains(c)) || 'base';
      const [tp, lab, band, mn, mx, handMin] = BOARD[k];
      const total = root.clientHeight, W = root.clientWidth;
      if (!total || !W) return;
      // 你的一塊除了手牌區以外的高（上框線＋名字列＋聲望條＋留白；.dl-p 是 flex:1，不能用它自己的高去減）
      const eH = els.e.offsetHeight, pFixed = 1 + els.hand.offsetTop + (parseFloat(getComputedStyle(els.p).paddingBottom) || 0);
      const hw = els.hand.clientWidth || (W - 2 * TX), n = ((E.CFG && E.CFG.handSize) || 5) + 1;   // 一排照最多 6 張（手牌＋王牌）算，換手時不跳
      const lp = lpHas() ? LP_H[k] + LP_GAP : 0;
      root.style.setProperty('--lp', lp + 'px'); root.style.setProperty('--lp-h', LP_H[k] + 'px');
      const fixedT = tp + lp + lab + 6 + band + 6;
      const byW = Math.floor((W - 2 * TX - PAIR_GAP) / 2);
      let scv = Math.round(Math.max(mn, Math.min(mx, byW, total - eH - pFixed - handMin - fixedT - 1)));
      // 小列吃掉的高，牌桌封面跟手牌一起分攤：手牌封面被「不超過牌桌封面 7 成」卡住時，手牌區多出來的高還給牌桌封面（不然手牌上下留一大塊白）。
      //   只在小列出現時才分攤；第一手的算法跟以前一樣
      const handNeed = s2 => Math.round(s2 * HAND_R) * HAND_K + HAND_PAD;
      if (lp) { const room = total - eH - pFixed - fixedT - 1, cap = Math.min(mx, byW); for (let s2 = scv + 1; s2 <= cap && room - s2 >= handNeed(s2); s2++) scv = s2; }
      const tableH = fixedT + scv;
      const handH = Math.max(lp ? Math.min(handMin, Math.ceil(handNeed(scv))) : handMin, total - eH - pFixed - tableH - 1);
      els.table.style.height = tableH + 'px';
      els.hand.style.height = handH + 'px';
      root.style.setProperty('--scv', scv + 'px');
      root.style.setProperty('--band-h', band + 'px');
      // 手牌封面（疊著、打開都同一個大小）：手牌區放得下的最大，不超過牌桌封面的 7 成、128 px（牌桌那兩張才是主角）；
      //   直線疊法上下各留的空不能超過約 24 px（FIXLIST 9）→ 430×932 牌桌封面上限 196、手牌 128；
      //   寬：疊著一排（F＋5×3 成）放得下，而且打開一張（兩張整張＋其他四條收到最窄 22%＋縫）也放得下——寬度不夠先收窄那幾條，還不夠才整排一起縮小
      const slot = aceSlotOn();   // 王牌獨立一格：左邊那組（n − 1 張）疊著＋縫＋王牌整張放得下就好（打開＝浮到最上面，不用多留攤開的寬）
      const byWStack = slot ? Math.floor((hw - 8 - ACE_GAP) / (2 + STACK_DX * (n - 2))) : Math.floor((hw - 8) / (1 + STACK_DX * (n - 1))),
        byWOpen = slot ? Infinity : Math.floor((hw - OPEN_GAP) / (2 + OPEN_MIN * (n - 2)));
      const F = Math.max(44, Math.min(Math.round(scv * HAND_R), 128, Math.floor((handH - HAND_PAD) / HAND_K), byWStack, byWOpen));
      S.lay = { F, handH, handMin, scv };
      if (V7) sizeBacks();
      layoutHand(false);
    }
    function scheduleFit() { if (!S.fitRaf) { fit(); S.fitRaf = requestAnimationFrame(() => { S.fitRaf = 0; fit(); }); } }
    try { S.ro = new ResizeObserver(() => scheduleFit()); S.ro.observe(root); } catch (_) {}
    try { S.roCall = new ResizeObserver(() => { if (els.call.classList.contains('on')) placeCallout(); }); S.roCall.observe(els.call); } catch (_) {}   // 字型晚到、換行變了：結果框重新擺（RH-3）
    try { S.roHint = new ResizeObserver(() => placeLeg()); S.roHint.observe(els.hint); } catch (_) {}   // 提示句換了、變兩行：提示框往上讓出相剋圖旁那一行
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleFit()); } catch (_) {}

    // ---------------- input（v5 手風琴：點一張＝在那張打開＋跳屬性鈕；點別張＝換那張打開；再點打開那張或點手牌外面＝收回；點屬性鈕＝照那個屬性丟出） ----------------
    function bumpEl(el) { if (el && !rm()) A(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 300 }); }
    const isOver = () => !!(S.v && S.v.over) || S.ending;
    const canAct = () => !S.busy && !S.swRun && S.enterDone && !isOver() && !S.held;   // swRun＝開打換一張的演出中
    const idxOfTile = tl => (tl.dataset.i === 'ace' ? 'ace' : +tl.dataset.i);
    function applySel(sel, c) {
      const changedCard = !S.sel || S.sel.i !== sel.i;
      if (S.pk) packClose();
      S.sel = sel;
      if (changedCard) S.alt9 = null;
      if (changedCard) sfx('select');
      renderPop(); layoutHand(true); renderTri(); renderSlot('p');
      if (V7) renderBackWords();
      if (changedCard) holdSleeve('p', c, sel.i === 'ace');
      emit('selected', { i: sel.i, attr: sel.attr });
      return true;
    }
    function clearSel() {
      if (!S.sel) return true;
      S.sel = null; S.openTap = null; renderPop(); layoutHand(true); renderTri(); renderSlot('p'); if (V7) renderBackWords(); holdSleeve('p', null); emit('selected', null); return true;
    }
    // 收回疊好：user＝玩家點的（再點打開那張、點手牌外面、Esc）→ 經 gate 'collapse'（教學中一律不收；gate 不罵，但教學的遮罩蓋著時手指那兩下根本到不了這裡，是遮罩在罵）
    function closeHand(user) {
      if (!S.sel) return true;
      if (user && (!canAct() || !gate({ kind: 'collapse' }))) return false;
      return clearSel();
    }
    // 點一張封面（疊著時露出來那一條、或打開時整張）：在那張打開、浮起，預覽的屬性＝topAttr（王牌＝它那軸）；已經打開的那張不變（API select(i)）
    //   at＝真的點下去的位置（教學：點在洞裡、洞的邊緣多挖的 4 px 被算給隔壁那張時不罵；V5 F2 的同一件事）
    function liftCard(i, at) {
      if (!canAct()) return false;
      const v = S.v, c = cardOf(v, i); if (!c) return false;
      if (i === 'ace' && !aceLive(v)) return false;
      if (S.sel && S.sel.i === i) return true;
      const attr = i === 'ace' ? aceAx(v) : topAttrOf(c), sel = { i, attr };
      if (!legal(sel)) return false;
      if (!gate(at ? { kind: 'card', i, attr, id: c.id, at } : { kind: 'card', i, attr, id: c.id })) return false;
      return applySel(sel, c);
    }
    // API select(i, attr)：打開這張、預覽那個屬性（不出手；e2e／harness 用）
    function previewAttr(i, attr) {
      if (!canAct()) return false;
      if (i === null) return clearSel();
      const v = S.v, c = cardOf(v, i); if (!c) return false;
      if (i === 'ace') { if (!aceLive(v)) return false; attr = aceAx(v); }
      if (!ATTRS.includes(attr)) return false;
      if (S.sel && S.sel.i === i && S.sel.attr === attr) return true;
      const sel = { i, attr };
      if (!legal(sel)) return false;
      if (!gate({ kind: 'chip', i, attr, id: c.id })) return false;
      return applySel(sel, c);
    }
    // 點屬性鈕＝照那個屬性丟出（原版：點牌 → 選屬性＝出招；沒有「丟！」）
    function throwAttr(i, attr, btn) {
      if (!canAct()) return false;
      const v = S.v, c = cardOf(v, i); if (!c) return false;
      if (i === 'ace') attr = aceAx(v);
      const sel = { i, attr };
      if (!legal(sel)) { bumpEl(btn); return false; }
      if (!gate({ kind: 'throw', i, attr, id: c.id })) { bumpEl(btn); return false; }
      if (btn && !rm()) A(btn, [{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 90 });
      S.sel = sel;
      play(actOf(sel), sel);
      return true;
    }
    function abTap(btn) {
      const i = btn.dataset.i === 'ace' ? 'ace' : +btn.dataset.i;
      if (!canAct() || !S.sel || S.sel.i !== i) return;
      throwAttr(i, btn.dataset.a, btn);
    }
    // ---------------- D-10 換手那一下點錯張（新牌桌） ----------------
    //   出掉的那張飛回背包、抽一張上來（那一格先空著，再從背包飛過去）、剩下的補位、整排從揭曉時的小張放大回來，加起來約 0.65 秒。
    //   以前照「現在演到哪」認：那一格是空的＝點到底下隔壁那張。現在照停好之後的位置認：手指下是哪一格就打開哪一格的那張（還沒飛到的直接翻開）。
    //   點掉結果框、還沒換手的那一小段（約 0.25 秒）點手牌也記著，一換手就打開；看得到的（縮小的那排）照看到的那張，不在那排上照停好之後的位置
    const MOVE_MS = 260;                             // 換手那一刻起：整排放大回來 180 ms、補位 180 ms
    const handMoving = () => V9B && (!!S.poolAn || performance.now() - (S.movedAt || -9999) < MOVE_MS);
    // 手指的位置換成手牌區自己的座標。now＝照現在畫面上的大小（揭曉時縮小的那排）；不給＝照停好之後
    function handPt(x, y, now) {
      if (now) { const h = els.hand.getBoundingClientRect(), k = h.width / (els.hand.offsetWidth || 1); return k > 0 ? { x: (x - h.left) / k, y: (y - h.top) / k } : null; }
      const r = root.getBoundingClientRect(), k = r.width / (root.offsetWidth || 1); if (!(k > 0)) return null;
      let hx = 0, hy = 0; for (let e = els.hand; e && e !== root; e = e.offsetParent) { hx += e.offsetLeft; hy += e.offsetTop; }
      return { x: (x - r.left) / k - hx, y: (y - r.top) / k - hy };
    }
    const restXY = t => { const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(t._tf || ''); return m ? [+m[1], +m[2]] : null; };
    function tileAt(p) {
      let best = null, bz = -1;
      if (p) els.tiles.querySelectorAll('.tile:not(.gone)').forEach(t => {
        const q = restXY(t), w = t._w || 0, z = S.poolAn && S.poolAn.t === t ? +S.poolAn.z || 0 : +t.style.zIndex || 0;
        if (q && p.x >= q[0] && p.x < q[0] + w && p.y >= q[1] && p.y < q[1] + w && z > bz) { best = t; bz = z; }
      });
      return best;
    }
    // 停好之後那張在畫面上的範圍（再點同一處＝收起來，要跟停好之後比）
    function restRect(t) {
      const q = restXY(t), o = handPt(0, 0), r = root.getBoundingClientRect(), k = r.width / (root.offsetWidth || 1); if (!q || !o) return null;
      const l = (q[0] - o.x) * k, tp = (q[1] - o.y) * k, w = (t._w || 0) * k; return { left: l, top: tp, right: l + w, bottom: tp + w, width: w, height: w };
    }
    function pendHand(ev) {                          // 還沒換手就點了：先記著（跟點掉結果框的那一下同一處＝連點兩下，不算）
      const g = S.goPt; if (tutOn() || (g && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) < DBL_PX)) return;
      const a = handPt(ev.clientX, ev.clientY, true), p = tileAt(a) ? a : handPt(ev.clientX, ev.clientY); if (p) S.pendHand = { p, x: ev.clientX, y: ev.clientY };
    }
    function pendGo() {
      const q = S.pendHand; S.pendHand = null; S.leave = false; if (!q || !canAct() || S.sel) return;
      const t = tileAt(q.p), cv = t && t.querySelector('.cvw'); if (cv) { log('hand:pend:' + t.dataset.i); handTap(cv, { detail: 1, clientX: q.x, clientY: q.y }); }
    }
    function handTap(t, ev) {
      const cv = t.closest('.cvw[data-act="pick"]'), tl = cv && cv.closest('.tile');
      if (!S.enterDone && !S.busy && !S.held && !isOver()) {   // 盤面還在滑進來（約 0.6 s）就點了一張：記著，進場一完就打開那張；教學照它自己的手指走，只抖一下（V5-play-10）
        if (!tl) return;
        if (tutOn()) bumpEl(els.tiles); else S.pendTap = { i: idxOfTile(tl), x: ev && ev.detail ? ev.clientX : null, y: ev && ev.detail ? ev.clientY : null };
        return;
      }
      if (!canAct()) return;
      if (!tl) return;            // 手牌區的空白（那一排左右、上下，打開那張旁邊的縫）：什麼都不做——收回只在再點打開那張、或點手牌外面（RV11-3）
      const i = idxOfTile(tl);
      if (i === 'ace' && apexMode()) { if (!apexTap()) bumpEl(cv); return; }   // 頂點卡試做：輔助卡格＝開／收能力框（不跳屬性鈕、不能拿來比星）
      if (i === 'ace' && encGhost(S.v)) { if (S.sel) closeHand(true); encTip(tl); bumpEl(cv); return; }   // 第 I 波翻面：丟出去在等條件的王牌格＝說明那句（不能丟）
      if (REST && !V9B && i !== 'ace' && restAt(S.v, i) > 0) { restShake(tl); return; }   // v7 休息中的牌：不打開、不出屬性鈕，整張抖一下（不等引擎回不合法；打開著的別張照樣開著）。新牌桌：打開來看得到，大鈕灰的（v9Lift）
      if (S.sel && S.sel.i === i) {
        const o = S.openTap;      // 雙擊的第二下（同一點 320 ms 內）：剛打開就又收回不算（RV11-5 的同一件事）
        if (o && o.i === i && ev && ev.detail && performance.now() - o.t < DBL_MS && Math.hypot(ev.clientX - o.x, ev.clientY - o.y) < DBL_PX) return;
        closeHand(true);
        return;
      }
      const at = ev && ev.detail ? { x: ev.clientX, y: ev.clientY } : null;
      const r0 = V9B && at ? (handMoving() ? restRect(tl) : rectOf(cv)) : null;   // 新牌桌：打開前那張的位置（打開之後那裡蓋的是打開那一層；再點同一處＝v9OpenTap 認得是「再點那張」）
      if (!(V9B ? v9Lift(i, at) : liftCard(i, at))) { if (!(tut && typeof tut.quiet === 'function' && tut.quiet())) bumpEl(cv); return; }   // 教學說「當沒點到」的那一下不抖（V5 F2）
      S.openTap = at ? { i, x: at.x, y: at.y, t: performance.now(), r: r0 } : null;
    }
    // v7 休息中的牌被點：整張左右抖一下（fx.js shake；牌本身的 transform 是位置，所以抖的是裡面每一塊：封面、小標、休息籤）。減少動態＝籤閃一下。
    //   .v7shk 掛 420 ms（e2e 認這個 class）
    function restShake(tl) {
      if (!tl) return;
      const f = Fx(), tag = tl.querySelector('.v7r');
      tl.classList.add('v7shk'); clearTimeout(tl._shk); tl._shk = later(() => tl.classList.remove('v7shk'), 420);
      if (rm()) { if (tag) A(tag, [{ opacity: 1 }, { opacity: .25 }, { opacity: 1 }], { duration: 260 }); }
      else if (f && f.shake) [...tl.children].forEach(el => { try { f.shake(el, 2, 160); } catch (_) {} });
      else bumpEl(tl.querySelector('.cvw'));
      log('rest:tap:' + tl.dataset.i);
    }
    // 屬性鈕之間的縫：觸控校正會把 click 吸到最近那顆（座標也跟著改），pointerdown 的座標是手指真正的位置。
    //   那一下按在兩顆中間的縫裡＝不做事（RV11-2）。縫本身不掛 click 監聽：掛了它就變成校正的候選，鈕的內緣 2–6 px 反而被它吸走（V5 F5）
    function inChipGap(ev) {
      const d = S.down; if (!ev.detail || !d || performance.now() - d.t > 1500) return false;
      const bs = [...els.abpop.querySelectorAll('.ab')].map(b => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      for (let k = 0; k + 1 < bs.length; k++) {
        const a = bs[k], b = bs[k + 1];
        if (d.x > a.right && d.x < b.left && d.y > Math.min(a.top, b.top) - 16 && d.y < Math.max(a.bottom, b.bottom) + 16) return true;
      }
      return false;
    }
    // 按住屬性鈕：上面一行小字「經典 5 星」（像按住封面看唱片資訊一樣，按住不會出牌；RV11-6）
    function chipTip(btn) {
      if (!canAct() || !btn.isConnected) return false;
      const i = btn.dataset.i === 'ace' ? 'ace' : +btn.dataset.i, c = cardOf(S.v, i), a = btn.dataset.a;
      if (!c || !ATTRS.includes(a)) return false;
      els.pop.innerHTML = `<b>${esc((i === 'ace' ? T('aceWord') + ' ' : '') + ZH[a] + ' ' + (i === 'ace' ? aceStarOf(S.v, c, a) : starOf(c, a)) + ' 星')}</b>`;
      els.pop.hidden = false;
      const br = btn.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.style.left = Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left + br.width / 2 - els.pop.offsetWidth / 2)) + 'px';
      els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
      popHold(1600);
      return true;
    }
    // v12（MERGED 1）：點他那三張封套＝跳一句這張是什麼、唱片上哪一排字在講它（字＝C.v9.duel.ui.backTip；虛線那張＝第一次遇到時老闆講的同一句 tips.may）。只有新牌桌、五張疊著等你挑的時候；開著一張唱片時點封套照舊＝收回疊好；教學那一場不跳（老闆在講）
    function backTap(x) {
      const b = U9.backTip; if (!V9B || !b || tutOn() || S.sel || S.apxOpen || !canAct() || x.classList.contains('none') || x.classList.contains('real')) return false;
      const v = S.v || {}, t = x.classList.contains('may') && !x.querySelector('.fg.any') && v.raise != null ? ((U9.tips || {}).may || '') : x.classList.contains('up') ? (v.may != null ? b.up : b.up1) : v.raise == null ? b.any : b.no;
      if (!t) return false;
      els.pop.innerHTML = esc(t); els.pop.hidden = false;
      const br = x.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.style.left = Math.round(Math.max(8, Math.min(rr.width - els.pop.offsetWidth - 8, br.left - rr.left + br.width / 2 - els.pop.offsetWidth / 2))) + 'px';
      els.pop.style.top = Math.round(br.bottom - rr.top + 6) + 'px';                      // 往下跳：蓋到他那句提示一下子，封套自己看得到
      popHold(2600);
      emit('back', x.classList.contains('up') ? 'up' : x.classList.contains('may') ? 'may' : 'no');
      return true;
    }
    // 牌桌小抄（店主 11-12）：點相剋圖打開、再點一下（哪裡都行）收起；別處那一下照常有作用（點手牌照樣打開那張）
    function cheatHTML() {
      const rows = (content.cheatSheet || []).concat(V9B && S.v && S.v.may != null && S.v.raise != null && Array.isArray(U9.cheatMay) ? [U9.cheatMay] : []);   // v12：這一手有虛線那張＝多一行
      // 店主 11-12：屬性寫全名，第一個字照屬性色、第二個字黑；「剋」灰
      const tint = s => esc(s).replace(/(經典|冷門|硬蕊)|剋/g, (m, name) => name ? `<span class="${({ 經典: 'c', 冷門: 'o', 硬蕊: 'h' })[name]}">${name[0]}</span>${name[1]}` : '<span class="kx">剋</span>');
      return rows.map(r => `<b>${tint(r[0])}</b><span>${esc(r[1])}</span>`).join('');
    }
    function setCheat(on) {
      on = !!on && !!(content.cheatSheet || []).length;
      if (on && (V9B || !els.cheat.innerHTML)) els.cheat.innerHTML = cheatHTML();
      els.cheat.hidden = !on;
      els.tri.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) emit('cheat', true);
    }
    // ---------------- v17 口袋小物：你那一列名字後面的黑框小方塊。點了跳小框寫它做什麼，按「用掉」才用；倒轉＝打完一手到下一次出牌之前，打輸的那最後一手另外問一次（k7Ask） ----------------
    const pkOf = () => (T17 ? E.pocketOf(duel) : null), ic17 = k => { const I = window.DipLabIcons; return I && I.has(k) ? I.svg(k) : ''; };
    function k7HTML(v) {
      const K = pkOf(); if (!K) return ''; const t = pkTx(K.k), L = v && v.last;
      return `<button type="button" class="rl k17${K.used ? ' used' : K.k === 'rewind' && K.can && L && (L.toP | 0) > 0 ? ' hot' : ''}" data-tut="pocket" data-k17="${esc(K.k)}" aria-label="${esc(t.join('：') + (K.used ? '，' + ((U17().duel || {}).used || '') : ''))}">${ic17(K.k)}</button>`;
    }
    // 結果停著等點的時候也能按倒轉：這一手收掉、直接倒回去（打贏整場的那一手不用）
    const k7Hold = () => { const K = pkOf(); return !!S.hold && !S.hold.end && !!K && K.k === 'rewind' && K.can && !(duel.over && duel.over.win); };
    function k7Tap(btn) {
      const K = pkOf(); if (!K) return; const t = pkTx(K.k), U = U17().duel || {}, P = els.pop;
      if (!P.hidden && P.classList.contains('k17p')) { P.hidden = true; return; }
      P.className = 'dl-pop k17p'; P.innerHTML = `<b>${esc(t[0])}</b><span>${esc(t[1])}</span>` + (K.used ? `<i class="ud">${esc(U.used)}</i>` : K.can && (canAct() || k7Hold()) ? `<button type="button" class="go17">${esc(U.use)}</button>` : '');
      P.hidden = false; const br = btn.getBoundingClientRect(), rr = root.getBoundingClientRect();
      P.style.left = Math.max(8, Math.min(rr.width - P.offsetWidth - 8, br.left - rr.left - 8)) + 'px'; P.style.top = Math.max(4, br.top - rr.top - P.offsetHeight - 8) + 'px';
      sfx('select'); emit('pocket', K);
    }
    function k7Use() {
      const K = pkOf(); if (!K || !K.can) return false; if (k7Hold()) { els.pop.hidden = true; S.rwGo = true; S.hold.done(); return true; } if (!canAct()) return false;
      els.pop.hidden = true; if (K.k === 'rewind') return k7Back();
      if (!E.pocketUse(duel)) return false;
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      mvStop(); poolStop(); S.v = view();
      if (S.sel && S.sel.i !== 'ace') { S.openTap = null; if (els.v9o) els.v9o.dataset.id = ''; }   // 打開的那張重畫；已經選好哪一派的，照他選的
      renderP(S.v, { keepHp: true }); renderHand(S.v); renderTri(); renderSlot('p'); if (V7) renderBackWords();
      if (S.sel) emit('selected', { i: S.sel.i, attr: S.sel.attr });
      sfx('reward'); log('pocket:' + K.k);
      if (!rm()) root.querySelectorAll('.tile .v7c .u17, .v9go .u17, .v9cv .v9ab.big .n').forEach(x => A(x, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .4 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.7,.5,1)' }));
      return true;
    }
    // 倒轉：整份對決回到剛剛那一手開始的時候（engine rw17），畫面照續玩那一套重擺一次；演一道往回掃的白光
    function k7Back() {
      S.rwGo = false; if (!E.pocketUse(duel)) return false;
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      mvStop(); poolStop(); hideCallout(); quipOff();
      S.v = view(); S.sel = null; S.openTap = null; S.alt9 = null; S.flash = null; S.lastCt = null; S.table = null; S.lpd = null; S.lpOn = false; S.lpFade = false; S.pendHand = null; S.leave = false; S.rv = null; S.busy = false; S.rush = false;
      S.shown = (duel.log || []).length; S.readRun = 0; for (let k = S.shown - 1; k >= 0 && duel.log[k] && duel.log[k].kind === 'counter'; k--) S.readRun++;
      if ((S.v.n | 0) === 1) S.swGone = false;
      root.classList.remove('busy', 'revealed', 'v9rv', 'v9rvx'); S.speed = baseSpeed(); setSpeed(S.speed);
      initialTable(); renderAll({ keepHp: true }); setHp(els.ehp, els.ehpn, S.v.eHp, S.v.eMax, true); setHp(els.php, els.phpn, S.v.pHp, S.v.pMax, true);
      stg('clashGo', 'end'); stg('pose', 'p', null); stg('pose', 'f', null); sfx('flip'); log('pocket:rewind');
      if (!rm()) { const d = document.createElement('div'); d.className = 'rw17'; d.innerHTML = `<b>${ic17('rewind')}</b>`; root.appendChild(d); const a = A(d, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: 620 }), x = () => d.remove(); if (a) a.finished.then(x, x); else x(); }
      setPhase('choose'); handStart(S.v); emit('rewind', S.v.n);
      return true;
    }
    // 打輸的那最後一手：還有倒轉沒用＝先問一次（用掉＝這一手重來；不用＝照舊輸）。自動打、?fast=1＝不問
    function k7Ask() {
      const K = pkOf(); if (!K || K.k !== 'rewind' || !K.can || S.auto || FAST) return Promise.resolve(false);
      const U = U17().duel || {}, d = document.createElement('div'); d.className = 'ask17'; d.setAttribute('role', 'dialog');
      d.innerHTML = `<span class="ic">${ic17('rewind')}</span><b>${esc(U.back)}</b><div class="bt"><button type="button" data-k="no">${esc(U.no)}</button><button type="button" class="go" data-k="go">${esc(U.use)}</button></div>`;
      root.classList.add('asking17'); root.appendChild(d); if (!rm()) A(d, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
      log('pocket:ask'); emit('pocketAsk', true);
      return new Promise(res => { S.q17 = k => { S.q17 = null; root.classList.remove('asking17'); d.remove(); emit('pocketAsk', false); res(k === 'go' && k7Back()); }; });
    }
    function relicTap(btn) {
      const id = btn.dataset.relic, r = (S.v.relics || []).find(x => x.id === id); if (!r) return;
      emit('relic', id);
      let more = []; try { if (typeof hooks.relicMore === 'function') more = hooks.relicMore(id) || []; } catch (e) { console.error(e); }   // v6 第 4 段 gear2：灰字「削弱對手／有代價」、唱片架進度
      let ln = ''; try { if (typeof hooks.relicLine === 'function') ln = hooks.relicLine(id, r.line) || ''; } catch (e) { console.error(e); }   // v12 S-15：新牌桌＝「誰做什麼、扣誰」那一句（ui.js relicLine12；''＝照引擎那一句）
      els.pop.className = 'dl-pop'; els.pop.innerHTML = `<b>${esc(r.name || '')}</b>${ln ? esc(ln).replace(/[^，；：。]+[，；：。]*/g, '<i class="ph12">$&</i>') : esc(r.line || r.desc || '')}${more.map(x => `<i class="g2t">${esc(x)}</i>`).join('')}`;
      els.pop.hidden = false;
      const br = btn.getBoundingClientRect(), rr = root.getBoundingClientRect();
      els.pop.style.left = Math.max(8, Math.min(rr.width - 230, br.left - rr.left - 8)) + 'px';
      els.pop.style.top = Math.max(4, br.top - rr.top - els.pop.offsetHeight - 6) + 'px';
      popHold(2600);
    }
    // 唱片資訊：手牌封面長按（疊著、打開都可以）；牌桌上兩張（揭曉後）點一下（停住等點時＝繼續，要按住）；上一手小列點一下或長按（12-10 回饋三；11-17～12-09 點一下是上一手詳情）；他蓋著的封套不給看
    //   小列：開這顆按鈕畫出來時的那一手（lpData），不是當下的 S.lpd——長按跨過 t=2060 換手時，x 已是被重建掉的舊按鈕，開的仍是手指按下去那張
    function infoOfLast(x) {
      const side = x.dataset.side, d = lpData.get(x);
      if (d && d.card && d.card.id === x.dataset.card) { openInfo(side === 'p' ? playedCard(d.card) : d.card, 'last-' + side, d.attr); return true; }
      return false;
    }
    function infoOfSlot(x) {
      const side = x.classList.contains('e') ? 'e' : 'p', d = S.table && S.table[side];
      if (d && d.card && !d.hidden) { openInfo(side === 'p' && !d.ace ? nowCard(d.card) : d.card, 'slot-' + side, d.attr); return true; }
      return false;
    }
    function infoOfTile(x) {
      const tl = x.closest('.tile'); if (!tl) return false;
      const i = tl.dataset.i === 'ace' ? 'ace' : +tl.dataset.i, c = cardOf(S.v, i);
      if (c) openInfo(c, i === 'ace' ? 'hand-ace' : 'hand');
      return !!c;
    }
    function onClick(ev) {
      const t = ev.target;
      const sw = S.swallow; S.swallow = null;
      if (sw && ev.detail && sw.el.contains(t)) { ev.preventDefault(); return; }   // 長按之後放開的那一下 click（不限時：按多久都一樣；下一次按下就作廢，V5 F6）
      if (S.held) { ev.preventDefault(); return; }
      if (S.q17) { const b = t.closest('.ask17 [data-k]'); if (b) S.q17(b.dataset.k); return; }   // v17 倒轉那一問開著：別的都不收
      if (!els.pop.hidden && t.closest('.go17')) { k7Use(); return; }
      if (S.apxRun) {                                // v10：王牌正在放＝點一下直接看結果；點的是台上那幾張（不是「播這張」那個位置的連點）＝看完順便打開它（v143 試玩：原本那一下只收掉大字）
        const q = S.apxRun; if (performance.now() - q.t <= RUSH_MS) return;
        q.skip = true; if (V9B && ev.detail && !(q.at && Math.hypot(ev.clientX - q.at.x, ev.clientY - q.at.y) <= 24)) { pendHand(ev); const t9 = S.pendHand && tileAt(S.pendHand.p); if (t9 && t9.dataset.i === 'ace') S.pendHand = null; }   // 點的是正在播的那張王牌＝只是想看結果，不要演完又打開王牌那一頁
        return;
      }
      if (S.swRun) { if (performance.now() - S.swRun.t > RUSH_MS) S.swRun.skip = true; return; }      // 開打換一張正在演＝點一下直接看結果
      if (S.apxOpen && !apx9()) {                    // 頂點卡試做：能力框開著——框裡只有「發動」有作用；框外（王牌格以外）＝收起，那一下照常（點別張＝打開那張）
        if (t.closest('.apx-box')) { const g = t.closest('.go'); if (g && !(ev.isTrusted && performance.now() - S.apxAt < 300)) fireApex(); return; }
        if (!t.closest('.tile[data-i="ace"]') && !(A10() ? userCloseApex() : closeApex())) return;
      }
      if (!els.pop.hidden && !t.closest('.rl')) { els.pop.hidden = true; if (els.pop.classList.contains('k17p')) { els.pop.className = 'dl-pop'; if (!t.closest('.tile, .v9o, .v9pl, button')) return; } }
      if (!els.cheat.hidden) { setCheat(false); if (t.closest('.cheat, .tri')) return; }
      else if (t.closest('.tri') && !S.busy) { setCheat(true); return; }
      if (S.pk) {                                    // D-14 背包小卡開著：點小卡裡的封面＝唱片資訊、點小卡別處沒事；點外面＝收起來，那一下照常有作用
        const K = S.pk._pick;
        if (K && t.closest('.v9bag')) {                // v188 挑一張換上台（剛打開那一下的連點不算）
          const b = t.closest('.pk'); if (performance.now() - S.pk._t < 300) return;
          if (t.closest('.pkx')) { packClose(); return; }
          if (b && b.classList.contains('pg')) { const n = (K.page + 1) % S.pk._pages; packClose(); if (K.ch) chooseOpen(n); else packOpen({ out: K.out, page: n }); return; }
          const y = b && S.pk._list[+b.dataset.k]; if (y && y.off) bumpEl(b); else if (y) { packClose(); fireApex(y.pick || y.c.id); }
          return;
        }
        const pc = t.closest('.v9bag .pk[data-card]'); if (pc) { const x = S.pk._list[+pc.dataset.k]; if (x) openInfo(x.c, 'bag', x.a); return; }
        if (t.closest('.v9bag')) return;
        packClose(); if (t.closest('.v9pl')) return;
      }
      let x;
      // 新牌桌揭曉演出中：點盤面任何地方（牌桌兩張封面也算）＝跳到停住那一格（丟出後 350 ms 內的不算：連點出牌那一下）
      if (V9B && S.rv && S.rv.live) { if (performance.now() - S.playAt > RUSH_MS) rvSkip(); return; }
      if (V7 && !S.busy && t.closest('.v7nb')) { namePop(); return; }   // v7：點他的名字＝開／收稱號與品味底氣的小框（手牌開著也不收回）
      // 上一手小列（12-10 店主試玩回饋三「上面有上一手的資訊 點一下就可以看專輯資訊」）：點一下＝那一邊那張的唱片資訊（左＝他那張 last-e、右＝你那張 last-p）；
      //   選牌時、揭曉中（小列淡掉）、停住等點、打完都一樣——停住時點它不算「繼續」、結算中點它不算 4 倍速（開著時盤面停住，關掉接著走）。手牌開著也不收回。
      //   上一手詳情（11-17 那個面板）留在頂欄「紀錄」（列表裡點那一手）。教學那一場照舊：選牌時點一下＝唱片資訊、揭曉中點它＝跟點牌桌一樣（不打斷教學的步驟）
      if ((x = t.closest('.lastplay .lp')) && (!S.busy || !tutOn())) { infoOfLast(x); return; }
      // 牌桌兩張（揭曉後）點一下＝唱片資訊；停住等點時例外（審查 11-17：「點一下繼續」最自然點的就是畫面正中那兩張封面）＝跟點牌桌一樣放行，
      //   唱片資訊改按住（onDown），或放行後點上一手小列在詳情裡點封面
      if ((x = t.closest('.slot[data-card]')) && !(S.hold && S.hold.tap)) { infoOfSlot(x); return; }
      if ((x = t.closest('.k17'))) { k7Tap(x); return; }
      if ((x = t.closest('.rl'))) { relicTap(x); return; }
      if (V9B && (x = t.closest('.nmrow .st [data-st]')) && !(S.hold && S.hold.end) && statTap(x)) return;   // v12 D-7：品、底小籤（你的、他的）；打完的大章在等點的時候，點哪裡都是「繼續」
      if (V9B && (x = t.closest('.v9s .bk')) && backTap(x)) return;               // v12：他那三張封套
      if (S.busy) {   // 結算中點畫面＝這手 4 倍速；結果框停著（停住等點、唬你／剋不動）時＝看完了、繼續
        if (S.hold) { if (holdOk()) { S.goPt = ev.detail ? { x: ev.clientX, y: ev.clientY } : null; S.hold.done(); } return; }
        if (S.leave && ev.detail) pendHand(ev);        // D-10：結果框已經點掉、還沒換手
        if (!S.rush && performance.now() - S.playAt > RUSH_MS) { S.rush = true; setSpeed(Math.max(S.speed, 4)); }
        return;
      }
      if (V9B && (x = t.closest('.v9o'))) { if (apxOpen9()) apxTap9(t, ev); else v9OpenTap(t, ev); return; }   // 新牌桌打開一張牌：大鈕、或改出、i、頁籤、大封面
      if ((x = t.closest('.ab'))) { if (!inChipGap(ev)) abTap(x); return; }
      if (t.closest('.pop')) return;                 // 屬性鈕之間的縫：什麼都不做（RV11-2）
      if (V9B && t.closest('.v9pl.can')) { poolTap(ev); return; }   // 背包那一疊（還能換的時候才收點擊）
      if (V9B && t.closest('.v9pl.tip')) { if (!packOpen() && canAct() && S.sel) closeHand(true); return; }   // D-14：沒得換的時候＝看背包裡還有哪些
      if (ev.detail && handMoving()) { const r = tileAt(handPt(ev.clientX, ev.clientY)); if (r) { handTap(r.querySelector('.cvw'), ev); return; } }   // D-10：位置還在動（整排也還沒放大回來）＝照停好之後的位置認
      if (t.closest('.hand')) { handTap(t, ev); return; }
      // 「你丟的」預覽（打開那張的半透明）、你的名字與聲望那列：還是手牌這一塊，不收回（RV11-3）
      if (t.closest('.slot.p.pre, .dl-p')) return;
      if (apxOpen9()) { userCloseApex(); return; }   // v10：王牌那一頁開著，點盤面空白＝收起來
      if (S.sel) closeHand(true);                    // 點手牌外面（牌桌、他那一塊）：收回疊好
    }
    // 盤面外面（舞台、頂欄）也算「手牌外面」；唱片資訊、教學遮罩、面板上的點擊不算
    function onDocClick(ev) {
      // 停住等點（11-17）：盤面外的舞台也算「點一下繼續」（頂欄、彈窗、唱片資訊、教學遮罩不算；盤面裡的由 onClick 管）
      const t0 = ev.target;
      if (S.np && !(t0 && t0.closest && t0.closest('.v7nb, .dl-e .st [data-st]'))) closeNamePop();   // v7：名字的小框點任何地方關掉（點名字自己、品／底小籤＝onClick 那邊開／收）
      if (S.hold && !S.destroyed && !paused() && t0 && t0.closest && !root.contains(t0) && !t0.closest('#top, .lb-modal, #cardInfoMask, #tut, #tutTip, .dl-rc')) {
        if (holdOk()) S.hold.done();
        return;
      }
      // 新牌桌揭曉演出中：點舞台也算「跳到停住那一格」（頂欄、彈窗、唱片資訊、教學遮罩不算）
      if (V9B && S.rv && S.rv.live && !S.destroyed && !paused() && t0 && t0.closest && !root.contains(t0) && !t0.closest('#top, .lb-modal, #cardInfoMask, #tut, #tutTip, .dl-rc')) {
        if (performance.now() - S.playAt > RUSH_MS) rvSkip();
        return;
      }
      if (!els.cheat.hidden && ev.target && !(ev.target.closest && root.contains(ev.target))) setCheat(false);
      if (S.pk && !S.infoOpen && t0 && t0.closest && !root.contains(t0) && t0.isConnected && !t0.closest('#cardInfoMask, #tut, #tutTip, .lb-modal')) packClose();
      // 新牌桌：點在打開那一層裡的鈕（或改出、頁籤、王牌頁籤）會重畫或收掉那一層，到這裡時 t 已經不在畫面上了，所以照點的那一刻的路徑認（不然會被當成點了盤面外面，剛開的能力框、剛換的那張又被收起來）
      const v9In = V9B && typeof ev.composedPath === 'function' && ev.composedPath().includes(root);
      if (S.apxOpen && !S.infoOpen && !v9In && ev.target && ev.target.closest && !root.contains(ev.target) && !ev.target.closest('#cardInfoMask, #tut, #tutTip, .lb-modal')) { if (A10()) userCloseApex(); else closeApex(); }
      if (!S.sel || S.destroyed || S.infoOpen) return;
      const t = ev.target;
      if (v9In) return;
      if (!t || !t.closest || root.contains(t) || t.closest('#cardInfoMask, #tut, #tutTip, .lb-modal')) return;
      closeHand(true);
    }
    const LP_SEL = '.cvw[data-act="pick"], .slot[data-card], .ab, .lastplay .lp, .v9cv, .v9tab';   // 新牌桌：長按大封面、頁籤＝唱片資訊
    function onDown(ev) {
      S.down = { x: ev.clientX, y: ev.clientY, t: performance.now() };   // 手指真正按下的位置（觸控校正只改 click 的座標；inChipGap 用）
      S.swallow = null;   // 新的一次按下：上一次長按放開的 click 沒來（觸控取消、Android 長按不補 click）就不再等它，這一下照常（V5 F6）
      const mv = !S.busy && !S.sel && handMoving() ? tileAt(handPt(ev.clientX, ev.clientY)) : null;   // D-10：按住也照停好之後的位置認
      const t = mv ? mv.querySelector('.cvw') : ev.target.closest(LP_SEL);
      if (!t || S.held || (ev.button != null && ev.button > 0)) { S.lp = null; return; }
      const lp = S.lp = { el: t, x: ev.clientX, y: ev.clientY, h: 0 };
      lp.h = later(() => {
        if (S.lp !== lp) return;
        S.lp = null;
        const ok = t.matches('.ab') ? chipTip(t) : t.matches('.slot') ? infoOfSlot(t) : t.matches('.lp') ? infoOfLast(t) : t.matches('.v9cv, .v9tab') ? infoOfOpen(t) : infoOfTile(t);
        // 放開手指的那一下 click 不再打開／收回／再開一次／丟出（按住屬性鈕＝看說明，不出牌；RV11-6）。
        //   小列的按鈕若在按住時被換手重建掉（t 已不在畫面上）：吞的是整列裡的那一下
        if (ok) S.swallow = { el: !t.isConnected && t.matches('.lp') ? els.lp : t };
      }, LONG_MS);
    }
    function onMove(ev) { const lp = S.lp; if (lp && (Math.abs(ev.clientX - lp.x) > 10 || Math.abs(ev.clientY - lp.y) > 10)) { clearTimeout(lp.h); S.lp = null; } }
    function onUp() { const lp = S.lp; if (lp) { clearTimeout(lp.h); S.lp = null; } }
    // 滑鼠移到屬性鈕上＝「你丟的」那格預覽那個屬性（觸控沒有 hover：預覽一直是最高那顆）
    function onOver(ev) {
      if (ev.pointerType !== 'mouse' || !S.sel || S.sel.i === 'ace' || !canAct()) return;
      const b = ev.target.closest && ev.target.closest('.ab'); if (!b) return;
      const a = b.dataset.a; if (!ATTRS.includes(a) || S.sel.attr === a) return;
      S.sel = { i: S.sel.i, attr: a };
      renderPop({ hover: true }); renderTri(); renderSlot('p');
      if (V7) renderBackWords();
      emit('selected', { i: S.sel.i, attr: a });
    }
    root.addEventListener('click', onClick);
    document.addEventListener('click', onDocClick);
    // 鍵盤（焦點不在盤面裡也收）：停住時 Enter／空白鍵＝繼續；面板開著時 Esc＝關面板。焦點在按鈕、輸入框上＝交給它自己（按鈕的 Enter 本來就會點下去）
    function onDocKey(ev) {
      if (S.destroyed || ev.defaultPrevented) return;
      const t = ev.target, inCtl = !!(t && t.closest && t.closest('button, a[href], input, textarea, select, [contenteditable], [role=button]'));
      if (ev.key === 'Escape' && S.rc && !S.rcInfo && !S.held) { ev.preventDefault(); closeRecap(); return; }
      if (ev.key === 'Escape' && S.pk && !paused()) { ev.preventDefault(); packClose(); return; }
      if (ev.key === 'Escape' && !S.rc && !paused() && (S.apxOpen || S.sel)) { ev.preventDefault(); if (!S.apxOpen) closeHand(true); else if (A10()) userCloseApex(); else closeApex(); return; }   // 點封面打開的，焦點留在外面：Esc 一樣收得掉
      if ((ev.key === 'Enter' || ev.key === ' ') && S.hold && !paused() && !inCtl && !(t && t.closest && t.closest('.lb-modal, #cardInfoMask'))) {
        ev.preventDefault();
        if (holdOk()) S.hold.done();
      } else if ((ev.key === 'Enter' || ev.key === ' ') && V9B && S.rv && S.rv.live && !paused() && !inCtl && !(t && t.closest && t.closest('.lb-modal, #cardInfoMask'))) {
        ev.preventDefault(); rvSkip();   // 新牌桌揭曉演出中：Enter／空白鍵＝跳到停住那一格
      }
    }
    document.addEventListener('keydown', onDocKey);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', () => { onUp(); S.swallow = null; });   // 取消＝不會有 click 來（V5 F6）
    root.addEventListener('pointerover', onOver);
    root.addEventListener('contextmenu', ev => { if (ev.target.closest('.tile,.slot,.ab,.sleeve,.lp,.v9o')) ev.preventDefault(); });
    root.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && S.rc) { if (!S.rcInfo) { ev.preventDefault(); closeRecap(); } return; }   // 面板開著：Esc 只關面板（手牌照樣開著）
      if (S.rc) return;
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && (ev.target.classList.contains('slot') || ev.target.classList.contains('v9pl'))) { ev.preventDefault(); ev.target.click(); }
      if (ev.key === 'Escape' && S.apxOpen) { ev.preventDefault(); if (A10()) userCloseApex(); else closeApex(); return; }
      if (ev.key === 'Escape' && S.sel) { ev.preventDefault(); closeHand(true); }
    });
    function renderAll(opt) {
      const v = S.v;
      renderE(v, opt); renderTable(v); renderP(v, opt); renderHand(v);
      scheduleFit();
    }

    // ---------------- 一手（約 2 s；SPEC-v4 §2.5.1） ----------------
    function rectOf(el) { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? r : null; }
    function fly(el, from, ms) {
      if (!el) return null;
      if (!from || rm()) return A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
      const to = el.getBoundingClientRect(); if (!to.width) return null;
      const dx = from.left - to.left, dy = from.top - to.top, s = from.width / to.width;
      el.style.transformOrigin = '0 0';
      const a = A(el, [{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: 'translate(0,0) scale(1)' }], { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)' });
      if (a) a.finished.then(() => { el.style.transformOrigin = '50% 50%'; }, () => {});
      return a;
    }
    // 浮框的句子只在標點後面換行（「冷門」「自主發行」不會被拆成兩行）：每段（到，。！？為止）包成不拆的一塊（不用 lookbehind：iOS 16.3 以前不認）
    const segHTML = t => String(t || '').replace(/([，。！？；：])/g, '$1\n').split('\n').filter(Boolean).map(x => `<span class="sg">${esc(x)}</span>`).join('');
    function fadeIn(el, ms) { if (el) A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms || 200, easing: 'ease-out' }); }
    function showCallout(ct) {
      if (V9B) return showCall9(ct);
      const c = els.call;
      c.querySelector('.l1').className = 'l1' + (ct.bluff ? ' bl' : '');
      c.querySelector('.l1').innerHTML = segHTML(ct.l1);
      const l2 = c.querySelector('.l2');
      l2.className = 'l2 ' + ct.cls;
      const f1 = (ct.first ? `<span class="ns f1">${esc(ct.first)}</span>` : '') + (ct.fx15 ? `<span class="ns f1 fx">${esc(ct.fx15)}</span>` : ct.wr15 ? `<span class="ns f1">${esc(ct.wr15)}</span>` : '');   // 第 D 波棒二：第一次觸發那句（另起一行；沒有＝一字不變）
      // 第 I 波翻面：成立那手的「翻面！…」（notes 最後一句）另起一行、金字
      const nt = ct.encLine ? ct.notes.filter(x => x !== ct.encLine) : ct.notes, f2 = ct.encLine ? `<span class="ns f1 enc" data-tut="enc-lit">${esc(ct.encLine)}</span>` : '';
      const cst = ct.cost || [];
      // v8 唱片籤：數字後面一顆小籤（.v8c）；簽名剋中另起一行（.v8s，在翻面那行前面）
      const g8 = ct.v8 && ct.v8.chip ? `<span class="v8c ${esc(ct.v8.k)}" data-tut="v8-chip">${esc(ct.v8.chip)}</span>` : '', s8 = ct.v8 && ct.v8.line ? `<span class="ns f1 v8s" data-tut="v8-sign">${esc(ct.v8.line)}</span>` : '';
      l2.innerHTML = `<span class="v key">${esc(ct.l2)}</span>${g8}${nt.length || f1 || f2 || s8 ? `<span class="nt">${nt.map((x, k) => `<span class="ns${cst.indexOf(x) >= 0 ? ' cost' : ''}">${esc(x)}${k < nt.length - 1 ? '・' : ''}</span>`).join('')}${f1}${s8}${f2}</span>` : ''}`;
      c.querySelector('.l3').innerHTML = segHTML(ct.l3);
      c.querySelector('.l3').hidden = !ct.l3;
      c.classList.add('on');
      els.table.classList.add('res');
      // 補充句（配件、品味、底氣）跟數字同一行放不下：自己另起一行、可以折行（一句不拆開；審查 #9）
      //   v7：上一手留下來的 .v7x（補充句整行收掉）／.v7x1 要先拿掉再量——不拿掉的話這一手的補充句是 display:none、量不到「放不下」，
      //   等 placeCallout 把 .v7x 拿掉，補充句就整串擠在數字後面、被框切掉（獨立驗證：375×548 藏家場上一手三行字、這一手四句補充句）
      if (SNAP) c.classList.remove('v7x1', 'v7x');
      if (f1 || f2 || s8 || l2.scrollWidth > l2.clientWidth + 1) l2.classList.add('wrap');
      if (SNAP) bigMake(ct.big || '');   // v7 大場面的章（先建好，placeCallout 一起擺）
      // 教學裡帶牌撞牌的那一手（hooks.tut.calloutLow；v9 A1b 7）：這一手的結果框不往上挪去蓋封面下那行字（一手問一次，之後重擺都照這個答案）
      S.callLow = false;
      if (tut && typeof tut.calloutLow === 'function') try { S.callLow = !!tut.calloutLow(); } catch (e) { console.error(e); }
      placeCallout();
      if (rm()) A(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'both' });
      else A(c, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.18,.9,.32,1.25)', fill: 'both' });
      if (SNAP && S.big) bigIn();
    }
    // ---- 新牌桌的結果框（.dl.v9rv；J-ux 5-5；v12 D-3 帳要加得起來）----
    //   第 1 行＝規則句（15 級，最多兩行；照實剋中前面接「讀對了。」）；第 2 行＝大數字「他 −7」（他綠、你橘）＋這個數字怎麼來的每一項（ledgerOf）：第一顆＝底數（灰底），
    //   後面每一項加減（綠＝對你好、橘＝對你不好），全部都畫、放不下就往下折，加起來一定等於大數字；同一手兩邊都扣＝兩排，各算各的。
    //   另外一行（.v9sd，有才有）＝跟這一手扣分無關的：王牌做了什麼、王牌翻到 B 面、簽名、第一次觸發那句、回聲望、開打前就生效的配件。
    //   最後一行＝左邊他唬你／你看穿了／他讀到你了那一句（照實那手空著；理由句只進紀錄），右邊停住時的「點一下繼續 ▼」。
    //   ct 本身不改（上一手那行、這場紀錄照舊用它）
    //   v15 降級那一行：前面放同一顆貼紙（VG、FAIR），後面是字；壞了＝《專輯名》放不下時切專輯名，「壞了」一定看得到
    function wrHTML(ct) {
      const i = ct.wr15k === 'broke' ? ct.wr15.lastIndexOf('》') : -1;
      return i > 0 ? `<i class="al">${esc(ct.wr15.slice(0, i))}</i><i>${esc(ct.wr15.slice(i))}</i>` : (ct.wr15k === 'broke' ? '' : CD.stk(ct.wr15g, { cls: 'in' })) + `<i>${esc(ct.wr15)}</i>`;
    }
    function call9Of(ct) {
      const lie = !ct.opened && !!(ct.saw || ct.bluff || ct.gotRead), W = U9.sum || {}, L = ct.led || { e: [], p: [], nE: 0, nP: 0, side: [] };
      const l3 = lie ? ct.l1 : ct.opened ? ct.l3 : '', l1 = lie ? ct.rule : ct.l1;   // v10：王牌掀開、他說的不是那一種＝左下角寫「他說冷門，其實出經典。」（不是你看穿的，字用一般的顏色）
      const k3 = ct.miss || ct.opened ? '' : ct.gotRead || (ct.bluff && !ct.saw) ? 'bl' : ct.saw ? 'sw' : '';   // miss＝猜對了可是剋不動：不是好事也不是被騙，用一般的顏色
      const long = x => x.length > 1, two = (L.nE > 0 || long(L.e)) && (L.nP > 0 || long(L.p));   // 兩邊都有帳（被防塵套擋到 0 的那邊也要列）
      const rows = !two ? [{ v: ct.l2, c: ct.cls, list: L.nE > 0 || long(L.e) ? L.e : L.p }]
        : [{ v: L.nP > 0 ? T('hitP', { n: L.nP }) : String(W.noneP || ''), c: L.nP > 0 ? 'r' : 'z', list: L.p }, { v: L.nE > 0 ? T('hitE', { n: L.nE }) : String(W.noneE || ''), c: L.nE > 0 ? 'g' : 'z', list: L.e }];
      const side = [];
      if (ct.cat17) side.push({ t: ct.cat17, k: 'heal', tut: 'cat-hit' });
      if (ct.lay17) side.push({ t: ct.lay17, k: 'fx', tut: 'lay-hit' });      // v17：多的那幾星已經算在「你 7 星」裡，另外寫是誰加的
      if (ct.l18) side.push({ t: ct.l18, k: 'fx', tut: 'l18-hit' });         // v18：標籤、配件加（減）的星，已經算在大字裡
      if (ct.e18) side.push({ t: ct.e18, k: 'fx', tut: 'e18-hit' });
      if (ct.slv17) side.push({ t: ct.slv17, k: 'fx', tut: 'slv-hit' });
      if (ct.fx15) side.push({ t: ct.fx15, k: 'fx' + (ct.fx15Key ? ' key' : ''), tut: 'fresh-hit' });   // v15 剛洗好：多的那 1 星已經算在「你 6 星」裡，另外寫一行講它是哪來的
      if (ct.wr15) side.push({ t: ct.wr15, k: 'wr ' + ct.wr15k, tut: 'wear-hit', h: wrHTML(ct) });   // v15 這張剛掉到有雜音、快壞，或壞了
      if (ct.aceNote && !L.aceIn) side.push({ t: ct.aceNote, k: 'ace' });
      L.side.forEach(x => { if (x.t !== ct.aceNote) side.push(x); });
      if (ct.v8 && ct.v8.line) side.push({ t: ct.v8.line, k: 'v8s', tut: 'v8-sign' });
      if (ct.encLine) side.push({ t: ct.encLine, k: 'enc', tut: 'enc-lit' });   // v10：同一手兩顆都有＝先寫王牌做了什麼，再寫翻面
      if (ct.first) side.push({ t: ct.first, k: 'f1' });
      (ct.pre || []).forEach(t => side.push({ t: fillU(W.start || '{t}', { t }), k: 'pre' }));
      return { l1, l3, k3, rows, side };
    }
    function showCall9(ct) {
      const c = els.call, o = call9Of(ct);
      c.classList.remove('tight', 'v9tight');
      c.querySelector('.l1').className = 'l1';
      c.querySelector('.l1').innerHTML = segHTML(o.l1);
      const l2 = c.querySelector('.l2');
      l2.className = 'l2 ' + ct.cls + (o.rows.length > 1 ? ' two' : '');
      const chip = x => `<span class="ns ${x.k === 'base' ? 'base' : x.d}${x.k && x.k !== 'base' ? ' ' + esc(x.k) : ''}" data-n="${x.n}"${/^v8c/.test(x.k) ? ' data-tut="v8-chip"' : ''}>${esc(x.t)}</span>`;
      const chips = L => (L.length ? `<span class="nt">${L.map(chip).join('')}</span>` : '');
      l2.innerHTML = o.rows.map(r => `<span class="lr ${r.c}"><span class="v key">${esc(r.v)}</span>${chips(r.list)}</span>`).join('') + '<span class="v9t" hidden></span>';
      const sd = c.querySelector('.v9sd');
      if (sd) { sd.innerHTML = o.side.map(x => `<span class="ns ${x.k}"${x.tut ? ` data-tut="${x.tut}"` : ''}>${x.h || esc(x.t)}</span>`).join(''); sd.hidden = !o.side.length; }
      const l3 = c.querySelector('.l3');
      l3.className = 'l3' + (o.k3 ? ' ' + o.k3 : '');
      l3.innerHTML = segHTML(o.l3);
      l3.hidden = !o.l3;
      c.classList.add('on');
      els.table.classList.add('res');
      if (SNAP) bigMake(ct.big || '');
      placeCall9();
      if (rm()) A(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'both' });
      else A(c, [{ transform: 'scale(.92)', opacity: 0 }, { transform: 'scale(1.02)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.18,.9,.32,1.25)', fill: 'both' });
      if (SNAP && S.big) bigIn();
    }
    // 結果框從封面下那行字下面一個縫開始，至少 --v9rvch 高；長到碰到縮小的手牌（S.lay.rv.lim）＝先收緊行距（.v9tight），還不夠＝那排淡掉的手牌先藏起來（.v9rvx），框可以蓋到那裡（帳一項都不收）。
    //   回還超出幾 px（0＝放得下）
    function placeCall9() {
      const c = els.call, L = S.lay && S.lay.rv;
      c.classList.remove('v9tight'); root.classList.remove('v9rvx');
      if (!L) return 0;
      let lim = L.lim, over = c.offsetTop + c.offsetHeight - lim;
      if (over > 0) { c.classList.add('v9tight'); over = c.offsetTop + c.offsetHeight - lim; }
      if (over > 0) { root.classList.add('v9rvx'); lim += L.HS; over = c.offsetTop + c.offsetHeight - lim; }
      S.call9 = { top: c.offsetTop, h: c.offsetHeight, lim, over: Math.max(0, over) };
      return Math.max(0, over);
    }
    // ---------------- v7 大場面的章（PLAN §1-e、裁定 25；只在有快照的場） ----------------
    //   一手最多一個，順序：翻盤＞看穿＞打穿王牌。「品味勝出」是收尾那張大章（現成的 koWin）：這一場結束的那一手不另外蓋小章（收尾的大章就是那一手的章）。
    //   翻盤＝這一手之前你的聲望比例落後、之後領先；看穿＝他唬人被你剋中（看得出來的唬 ct.saw，或他想抓你上一手那種 ct.caught）；打穿王牌＝他丟王牌而你剋中
    function bigOf(cl, ct, v0, v1, over) {
      if (!SNAP || over || !cl) return '';
      const lead = v => (v.pHp | 0) * (v.eMax | 0) - (v.eHp | 0) * (v.pMax | 0);
      // v12（主線試玩）：新牌桌要真的落後（聲望條差兩成以上）才叫翻盤。原本差一點點也算：13/14 對 20/20，開場第一手剋中就蓋，一半以上的場都看得到，這個字就不值錢了
      if (lead(v0) < 0 && lead(v1) > 0 && (!V9B || -lead(v0) >= .2 * (v0.pMax | 0) * (v0.eMax | 0))) return UR.bigTurn || '';
      if (cl.kind === 'counter' && (ct.saw || ct.caught)) return V9B ? '' : UR.bigSaw || '';   // v8.2 S6：簽名剋中不再蓋「看穿」的章（翻面本身的演出照走）；新牌桌：結果框第 3 行已經寫「你看穿了！」，不再蓋章
      if (cl.kind === 'counter' && cl.eAce) return UR.bigAce || '';
      return '';
    }
    // 章掛在牌桌那一層（不掛在結果框裡：框的層級比封面下那行字低）；讀屏的字接在結果框（aria-live）最後面
    function bigMake(text) {
      if (S.big) { try { S.big.remove(); } catch (_) {} S.big = null; }
      const c = els.call; let sr = c.querySelector('.v7sr');
      if (!text) { if (sr) sr.remove(); return; }
      if (!sr) { sr = document.createElement('span'); sr.className = 'v7sr'; c.appendChild(sr); }
      sr.textContent = text;
      const b = document.createElement('span'); b.className = 'v7big'; b.setAttribute('aria-hidden', 'true'); b.textContent = text;
      const pcv = V9B && els.sp.querySelector('.cvw');   // 新牌桌：蓋在你那張封面上（結果框只有三行，不往框裡塞）
      if (pcv) { b.classList.add('v9on'); pcv.appendChild(b); } else els.table.appendChild(b);
      S.big = b;
      log('big:' + text);
    }
    // 出現：fx.js 蓋章開頭那一下（2.4 倍縮到 1 倍、300 ms）＋閃一下，演完停住、不自己消失；減少動態＝直接出現
    function bigIn() {
      const b = S.big, f = Fx();
      if (b && V9B) later(() => say9('ding'), rm() ? 0 : 190 / S.speed);   // v12 D-9：「翻盤」落下那一刻叮一聲
      if (!b || rm()) return;
      const base = b.classList.contains('s') ? '' : b.classList.contains('v9on') ? 'rotate(-6deg)' : 'rotate(-2deg)';
      try { if (f && f.stampIn) f.stampIn(b, base); else A(b, [{ transform: `${base} scale(2.4)`, opacity: 0 }, { transform: `${base} scale(.92)`, opacity: 1, offset: .7 }, { transform: `${base} scale(1)`, opacity: 1 }], { duration: 300, easing: 'ease-out' }); } catch (_) {}
      try { if (f && f.flash) f.flash('#fff', 120); } catch (_) {}
    }
    // 位置三段（裁定 25）：(1) 結果框裡左下角（左 +5、下緣離框底 2），跟「點一下繼續」同一行；(2) 會壓到框裡的字＝往下滑到章的上緣貼著那行字的下緣（壓在框的下框線上、往外掛幾 px）；
    //   (3) 滑下去會碰到「你」那一列＝章改成不轉、行高 14（.s），再照 (1)(2) 擺一次。
    //   量法不受結果框進場動畫（縮放）影響：框用 offset 那一組；字的範圍用 Range 量完除回縮放比例。轉 −2°（中心點）的章，上下各多算半個寬 × sin 2°
    function placeBig() {
      const b = S.big, c = els.call; if (!b || !c.classList.contains('on') || b.classList.contains('v9on')) return;
      const cr = c.getBoundingClientRect(), sc = c.offsetWidth && cr.width ? cr.width / c.offsetWidth : 1;
      const tr = els.table.getBoundingClientRect(), ty = tr.top + els.table.clientTop;
      const lines = [...c.querySelectorAll('.l1, .l2 .v, .l2 .nt .ns, .l3, .l4')].map(e => {
        if (!(e.textContent || '').trim() || e.hidden || !e.offsetParent) return null;
        const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (!r.width || !r.height) return null;
        return { l: c.offsetLeft + (r.left - cr.left) / sc, r: c.offsetLeft + (r.right - cr.left) / sc, t: c.offsetTop + (r.top - cr.top) / sc, b: c.offsetTop + (r.bottom - cr.top) / sc };
      }).filter(Boolean);
      const row = [...els.p.querySelectorAll('.nmrow > b, .nmrow .relics > *, .nmrow .st > *, .nmrow .hpn')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
      const rowTop = row.length ? Math.min(...row.map(r => r.top)) - ty : Infinity;
      const left = c.offsetLeft + 5;
      b.style.left = left + 'px';
      const put = () => {
        const bw = b.offsetWidth, bh = b.offsetHeight, tilt = b.classList.contains('s') ? 0 : Math.ceil(bw / 2 * Math.sin(2 * Math.PI / 180) * 10) / 10;
        let top = c.offsetTop + c.offsetHeight - bh - 2 - tilt;
        for (let k = 0; k < 4; k++) {   // 壓到哪一行就滑到那一行下面（滑下去又壓到別行＝再滑；最多四次）
          const hit = lines.filter(x => x.r > left - .5 && x.l < left + bw + .5 && x.b > top - tilt + .25 && x.t < top + bh + tilt - .25);
          if (!hit.length) break;
          top = Math.max(...hit.map(x => x.b)) + tilt;
        }
        b.style.top = (Math.round(top * 10) / 10) + 'px';
        return top + bh + tilt > rowTop;
      };
      b.classList.remove('s');
      if (put()) { b.classList.add('s'); if (put()) b.style.top = (Math.round((rowTop - b.offsetHeight - 1) * 10) / 10) + 'px'; }   // 還是太低（沒量到過）：貼著「你」那一列上面
    }
    // 結果框長在字帶裡（上緣＝字帶上緣）；四行（唬你＋剋不動）在矮螢幕放不下時整個往上挪，不蓋到牌桌下的黑線與「你／聲望」那列（RH-3）；
    //   最多挪到封面下緣（蓋到封面下那行字，不蓋封面）
    //   挪到底還放不下（唬你＋剋不動兩句都換行）：行距收緊一點（.tight）
    //   v7（有快照的場；裁定 24）：挪到底、收了行距還超出牌桌 4 px 以上＝先把補充句壓成一行、尾端省略（.v7x1），還超過才整行收（.v7x）；翻面的金字與第三行都留著，紀錄裡照寫全文
    function placeCallout() {
      const c = els.call;
      if (V9B) { placeCall9(); return; }
      if (!SNAP) { placeCall0(); return; }
      c.classList.remove('v7x1', 'v7x');
      //   獨立驗證補：整行收掉了還是放不下、也沒有比不收（或壓成一行）更放得下＝不收。補充句跟數字同一行時收掉並不會變矮
      //   （375×548「剋不動」三行字＋一句補充句：框一樣高 101、一樣超出 7.9 px，補充句卻不見了；同一手舊規則的畫面是看得到的）
      const o0 = placeCall0();
      if (o0 > 4) {
        c.classList.add('v7x1'); const o1 = placeCall0();
        if (o1 > 4) {
          c.classList.remove('v7x1'); c.classList.add('v7x'); const o2 = placeCall0();
          if (o2 > 4 && o2 > Math.min(o0, o1) - 0.5) { c.classList.remove('v7x'); if (o1 < o0 - 0.5) c.classList.add('v7x1'); placeCall0(); }
        }
      }
      placeBig();
    }
    // 回還超出牌桌幾 px（往上挪到底之後；0＝放得下）
    //   S.callLow（教學裡帶牌撞牌的那一手；v9 A1b 7）：封面下寫屬性與星數的那行字（「他・經典 5」「你・冷門」幾星）要看得到＝不往上挪，放不下的那一段往下長（蓋到牌桌下緣那條線與「你／聲望」那列的上緣；
    //   教學這時整個盤面壓暗、老闆的泡泡接在結果框下面）
    function placeCall0() {
      const c = els.call;
      c.style.marginTop = ''; c.classList.remove('tight');
      const avail = els.table.clientHeight - 2 - c.offsetTop, up = (parseFloat(getComputedStyle(els.table).getPropertyValue('--lab')) || 19) + 4;
      let h = c.offsetHeight;
      if (h - avail > up) { c.classList.add('tight'); h = c.offsetHeight; }
      if (h > avail && !S.callLow) c.style.marginTop = -Math.min(h - avail, up) + 'px';   // callLow：框本身（幾行、行距）照舊算，只是不往上挪
      return Math.max(0, h - avail - up);
    }
    function hideCallout() {
      const c = els.call; if (!c.classList.contains('on')) return;
      if (S.big) { const b = S.big; S.big = null; const a0 = A(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }), rmv = () => { try { b.remove(); } catch (_) {} }; if (a0) a0.finished.then(rmv, rmv); else rmv(); }   // v7 大場面的章跟結果框一起收
      const a = A(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      const done = () => { c.classList.remove('on'); root.classList.remove('v9rvx'); els.table.classList.remove('res'); S.anims.forEach(x => { try { if (x.effect && x.effect.target === c) x.cancel(); } catch (_) {} }); };
      if (a) a.finished.then(done, done); else done();
    }
    // 唬你／剋不動的結果框：停到點一下為止（看夠久＝readMs 自己走；真實時間，不吃加速；唱片資訊開著、按住時不算時間）
    function readHold(ct) {
      return new Promise(res => {
        if (S.destroyed) return res();
        const c = els.call, l4 = c.querySelector('.l4');
        if (l4) l4.textContent = T('tapOn') + ' ▼';
        c.classList.add('wait'); placeCallout();
        let left = readMs((ct.l1 || '') + (ct.l3 || '')), last = performance.now(), h = 0;
        const done = () => { if (!S.hold) return; clearTimeout(h); S.timers.delete(h); S.hold = null; c.classList.remove('wait'); res(); };
        S.hold = { at: performance.now(), done };
        const tick = () => { S.timers.delete(h); if (S.destroyed) { S.hold = null; return res(); } const now = performance.now(); if (!paused()) left -= now - last; last = now; if (left <= 0) done(); else { h = setTimeout(tick, 50); S.timers.add(h); } };
        h = setTimeout(tick, 50); S.timers.add(h);
      });
    }
    // 這一下算不算（連點不會一閃就過）：新牌桌＝▼ 亮了就算（lightHold）；舊牌桌＝停住後 HOLD_GUARD
    const holdOk = () => !!S.hold && (S.hold.v9 ? !!S.hold.ok : performance.now() - S.hold.at > HOLD_GUARD);
    function lightHold(h, box, ms) {   // 新牌桌：box（結果框／大章）先掛 .grd＝那行字看不到，ms 後亮起來，同一刻開始收點
      if (!V9B) return;
      h.v9 = true; h.ok = false; box.classList.add('grd');
      later(() => { box.classList.remove('grd'); h.ok = true; h.okAt = performance.now(); if (S.hold === h) log('hold:ok'); }, ms);
    }
    // 揭曉後停住等點（11-17）：不倒數，點一下（或 Enter）才走。l4「點一下繼續 ▼」整行不閃、▼ 輕跳（.hold）。HOLD_GUARD 內的點擊不算
    function tapHold() {
      return new Promise(res => {
        if (S.destroyed) return res();
        const c = els.call, l4 = c.querySelector('.l4');
        if (l4) l4.innerHTML = `${esc(T('tapOn'))} <i aria-hidden="true">▼</i>`;
        c.classList.add('wait', 'hold'); placeCallout();
        const h = { at: performance.now(), tap: true, done: null };
        h.done = () => { if (S.hold !== h) return; S.hold = null; c.classList.remove('wait', 'hold', 'grd'); log('hold:go'); emit('waitTap', false); res(); };
        S.hold = h;
        lightHold(h, c, HOLD9);
        log('hold:on');
        emit('waitTap', true);
      });
    }
    // 打完的大章停住等點（12-10 店主試玩回饋六）：他打完說的那一句、大章上的字不用讀秒收掉——跟揭曉後停住同一種等法（S.hold.tap：點盤面、點舞台、Enter 都算；HOLD_GUARD 內的點不算）。
    //   大章底下多一行「點一下繼續 ▼」（.kost.wait .tap）。只有 holdOn()（真玩家、自動換手關著）才停
    function stampHold() {
      return new Promise(res => {
        if (S.destroyed) return res();
        const k = els.kost;
        if (!k.querySelector('.tap')) { const tp = document.createElement('p'); tp.className = 'tap'; tp.innerHTML = `${esc(T('tapOn'))} <i aria-hidden="true">▼</i>`; k.appendChild(tp); }
        k.classList.add('wait'); kostPlace();
        const h = { at: performance.now(), tap: true, end: true, done: null };
        h.done = () => { if (S.hold !== h) return; S.hold = null; k.classList.remove('wait'); log('hold:endgo'); res(); };
        S.hold = h;
        lightHold(h, k, STAMP9);
        log('hold:end');
      });
    }
    // v12：新牌桌的大章蓋在結果框原本那一格（結果框這時已經淡掉），不蓋兩張封面跟底下「他・冷門 5、藝人、《專輯》」：輸給哪一張、贏的是哪一張還看得到
    function kostPlace() {
      const k = els.kost; k.style.top = '';
      if (!V9B || !root.classList.contains('v9rv')) return;
      const rr = root.getBoundingClientRect(), kz = rr.height && root.offsetHeight ? rr.height / root.offsetHeight : 1, nb = [...root.querySelectorAll('.dl-t .slot .who')].reduce((m, e) => { const b = e.getBoundingClientRect(); return b.height ? Math.max(m, b.bottom) : m; }, 0);
      const rv = (S.lay || {}).rv; if (!nb || !rv) return;
      const half = k.offsetHeight / 2 + k.offsetWidth * .035 + (holdOn() && !k.classList.contains('wait') ? 11 : 0), y0 = (nb - rr.top) / kz;   // .035＝歪 4 度多出來的；11＝等一下會多「點一下繼續」那行的一半（先留，章不跳）
      k.style.top = Math.round(Math.max(y0 + 6 + half, y0 + rv.CH / 2 + 4)) + 'px';
    }
    function bigStamp(text, cls, sub, chip, big) {
      const k = els.kost;
      k.className = 'kost on ' + (cls || '') + (big ? ' xl' : '');
      if (big) k.style.setProperty('--ks', Math.min(64, Math.floor(((root.clientWidth || 390) * .8 - 44) / (Math.max(1, [...String(text)].length) * 1.2))) + 'px'); else k.style.removeProperty('--ks');   // v12 D-9：打贏的章放大到畫面八成寬
      // chip（第 A 波 4）：連勝 +1 那顆小章（大章下面晚一點跳出來）
      k.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${chip ? `<i class="chip" data-tut="streak">${esc(chip)}</i>` : ''}`;
      kostPlace();
      const ch = chip && k.querySelector('.chip');
      if (ch && !rm()) A(ch, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.2)', opacity: 0, offset: .45 }, { transform: 'scale(1.25)', opacity: 1, offset: .8 }, { transform: 'scale(1)', opacity: 1 }], { duration: 760, easing: 'ease-out', fill: 'both' });
      if (rm()) A(k, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
      else A(k, [{ transform: 'translate(-50%,-50%) rotate(-4deg) scale(1.8)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-4deg) scale(.96)', opacity: 1, offset: .5 }, { transform: 'translate(-50%,-50%) rotate(-4deg) scale(1)', opacity: 1 }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
    }
    // 越讀越響（第 A 波 4，規劃書三＋四 ①）：同一場連續讀對（剋中），命中音一次比一次高（每次升兩個半音、第 5 次起不再升）；
    //   第三次起加停格（hitStop）＋牌桌震一下＋手機震動（減少動態時略過）。沒剋中就從頭數
    function readSound(cl) {
      if (cl.kind !== 'counter') { S.readRun = 0; S.sounds.push(hitSfx(cl)); sfx(hitSfx(cl)); return; }
      S.readRun++;
      const k = Math.min(S.readRun, 5) - 1, oct = Math.pow(2, (2 * k) / 12);
      const crit = !!(cl.fac && (cl.fac.crit || cl.fac.crit2));   // 第 D 波棒二（SPEC-D §3.10）：異端拆穿那手直接接停格＋震動（不用連讀到第 3 次）
      S.sounds.push('readHit@' + oct.toFixed(3) + (S.readRun >= 3 || crit ? '+stop' : ''));
      if (S.sounds.length > 40) S.sounds.shift();
      sfx('readHit', { oct });
      if ((S.readRun >= 3 || crit) && !rm()) {
        const f = Fx();
        try { if (f && f.hitStop) f.hitStop(70); if (f && f.shake) f.shake(els.table, 3, 160); if (f && f.vibrate) f.vibrate(18); } catch (_) {}
      }
    }
    // v12 D-9 打擊感（新牌桌）：照扣幾點分三級——扣 1–2 輕、3–4 中、5 以上重；把他打到 0 的那一下最重（4）；沒扣到（平手、剋不動又一樣大）＝0。
    //   一格＝[slam 音量, 停格 ms, 晃幾 px, 晃多久 ms, 星星幾倍, 火花幾顆, 手機震 ms]。停格只凍畫面，不多等（bumpPair 照自己的時間收）；減少動態＝只有聲音
    const HIT9 = [[.3, 0, 0, 0, 1, 8, 0], [.36, 0, 0, 0, 1, 8, 0], [.58, 45, 2, 130, 1.4, 12, 12], [.86, 90, 5, 220, 2, 18, 22], [1, 130, 8, 340, 2.6, 26, 40]];
    function hitLv(cl, over) {
      const e = cl.toE | 0, p = cl.toP | 0, n = Math.max(e, p);
      return over && over.win && e > 0 ? 4 : n >= 5 || (over && !over.win && p > 0) ? 3 : n >= 3 ? 2 : n > 0 ? 1 : 0;
    }
    const say9 = (n, o) => { S.sounds.push(n + (o && o.q ? '@' + (+o.q).toFixed(2) : o && o.oct ? '@' + (+o.oct).toFixed(3) : '')); if (S.sounds.length > 60) S.sounds.shift(); sfx(n, o); };   // 記一筆（測試看順序與大小聲）再出聲
    // 兩張碰到的那一下：悶的一聲（剋不動先彈回來那一下、沒撞的那一手＝不加料）
    const thud9 = lv => say9('slam', { q: HIT9[lv][0] });
    // 撞上那一刻：slam 墊底 → 剋中＝readHit（連續剋中一次比一次高）、比星贏＝低一點的 readHit、你被扣＝hurt（照扣幾點大小聲）、平手＝mirror；再照級數停格、晃、震
    //   own＝教學那幾手（老闆講到才撞，slam 在那裡出）：這裡只出判定那一聲，不停格不晃
    // 你的表情（v160）：被剋中、比星輸了被扣＝皺眉；剋中、比星贏＝笑
    function moodHit(cl) { stg('mood', (cl.toP | 0) > 0 ? 'bad' : cl.kind === 'counter' || cl.kind === 'mirrorWin' ? 'good' : null, 2200 / S.speed); }
    function hitFeel(cl, lv, own) {
      moodHit(cl);
      const f = Fx(), crit = !!(cl.fac && (cl.fac.crit || cl.fac.crit2)), H = HIT9[lv];
      let stop = H[1], px = H[2], ms = H[3], vib = H[6];
      if (!own) thud9(lv);
      if (cl.kind === 'counter') {
        S.readRun++;
        say9('readHit', { oct: Math.pow(2, (2 * (Math.min(S.readRun, 5) - 1)) / 12) });
        if (S.readRun >= 3 || crit) { stop = Math.max(stop, 70); px = Math.max(px, 3); ms = Math.max(ms, 160); vib = Math.max(vib, 18); }   // 連續第三次剋中起（第 A 波 4）：扣得少也停一下
      } else {
        S.readRun = 0;
        if (cl.kind === 'mirrorWin') say9('readHit', { oct: .75 });
        else if ((cl.toP | 0) > 0) say9('hurt', { q: lv >= 3 ? 1 : lv === 2 ? .85 : .65 });
        else say9('mirror');
      }
      S.debug.hit9 = { n: cl.n | 0, lv, stop: own ? 0 : stop, px: own ? 0 : px, star: H[4], own: !!own };
      if (own || rm() || !f) return;
      try {
        if (lv === 4 && f.flash) f.flash('rgba(255,255,255,.75)', 90);   // 淡一點、短一點：停格那一下還看得到星星
        if (stop && f.hitStop) f.hitStop(stop, true);
        if (px && f.shake) { f.shake(lv >= 3 ? root : els.table, px, ms); if (lv >= 3) { const st = document.getElementById('stage'); if (st) f.shake(st, px * .6, ms); } }   // 重的整張桌子連上面小舞台一起晃（頂欄不晃）
        if (vib && f.vibrate) f.vibrate(vib);
      } catch (_) {}
    }
    // 打倒他：他那條聲望整條黑白閃兩下再空掉
    function koBar() { if (!rm()) A(els.ehp, [0, 1, 0, 1, 0].map(k => ({ filter: `invert(${k})` })), { duration: 340, easing: 'steps(1,end)' }); }
    // 音效：counter→readHit、countered／mirrorLose→hurt、其他→mirror（§2.5.1）
    const hitSfx = c => c.kind === 'counter' ? 'readHit' : (c.kind === 'countered' || (c.kind === 'mirrorLose' && (c.toP | 0) > 0)) ? 'hurt' : 'mirror';   // 比星輸了但王牌免扣（toP 0）＝不是被打（旗標關時 mirrorLose 一定 toP>0）
    // v188 兩張一起出：結算事件裡的第二張 {card, star, one}（重新整理＝從 view().last）
    function mateOf(cl) { const m = cl && cl.mate, c = m && (content.cards || {})[m.id]; return c ? { card: c, add: Math.max(0, (cl.pStar | 0) - (m.one | 0)), wear: m.wear || null } : null; }
    const mateHTML = d => (d && d.mate ? `<span class="v9mt" aria-hidden="true">${img(d.mate.card)}<b>${esc(fillU((U10.duo || {}).plus || '', { n: d.mate.add }))}</b></span>` : '');
    function flashOf(c) {
      if (c.tieHit || c.rest) return { ring: c.pAttr };    // v188 平手也算剋中：同一種屬性，沒有那條箭頭可以亮（他停一手也是）
      const ek = (x, y) => (c.rev ? y + x : x + y);        // x 剋 y 的那一條（磁極對調＝同一條線、箭頭反過來）
      if (c.kind === 'counter') return { edge: ek(c.pAttr, c.eAttr), tone: 'g' };
      if (c.kind === 'countered') return { edge: ek(c.eAttr, c.pAttr), tone: 'r' };
      if (c.blocked && c.by) return c.by === 'p' ? { edge: ek(c.pAttr, c.eAttr), tone: 'f' } : { edge: ek(c.eAttr, c.pAttr), tone: 'f' };
      return { ring: c.pAttr };
    }
    function stageClash(cl) {
      if (MU) muWarm(cl);
      if (!hasStage('clash')) return null;
      if (hasStage('clearClash')) stg('clearClash');
      return stg('clash', {
        kind: cl.kind, blocked: cl.blocked || null, by: cl.by === undefined ? null : cl.by, toE: cl.toE | 0, toP: cl.toP | 0,
        p: { attr: cl.pAttr, star: cl.pStar, card: cl.pCard && cl.pCard.id, ace: !!cl.ace },
        e: { attr: cl.eAttr, star: cl.eStar, card: cl.eCard && cl.eCard.id, ace: !!cl.eAce && !A10(), rest: !!cl.rest },   // v10：舞台上的金框（封套、唱盤前那張）只給你的王牌
        onLand: MU ? w => muWin(w === 'p' ? cl.pCard : cl.eCard) : null,
        nameE: enemy.name || '', speed: S.speed, reduced: rm(), sync: V9B, feel: V9B,   // 新牌桌：小舞台等下面翻開、撞上才接下去（clashGo；stage.js roundItem）
      });
    }
    function stageFallbackHit(cl) {   // 沒有舞台時：受擊＋頭上飄字
      moodHit(cl);
      if (cl.toE > 0) { stg('pose', 'f', 'hurt', 200); stg('float', 'f', '−' + cl.toE); }
      if (cl.toP > 0) { stg('pose', 'p', 'hurt', 200); stg('float', 'p', '−' + cl.toP, 'r'); }
    }
    function oneTimeTips(cl, ct) {
      if (ct ? ct.bluff && !ct.gotRead : cl.bluff) hint('tip_bluff', ['result']);   // 11-17：看得出來的唬才算（半指出另一色、不露都不算）
      if (ct && ct.gotRead) hint('tip_read', ['result']);                           // 11-17：第一次被他讀到
      if (!A4 && (cl.notes || []).some(n => n && n.stat === 'feint')) hint('tip_hit', ['result']);   // v7 翻面（a4）的場沒有「被唬多扣」：不送
      if (cl.blocked === 'gap') hint('tip_block', ['result']);
      if (cl.ace) hint('tip_ace', ['result']);          // 第一次丟王牌（FIXLIST 2；hint 一場只送一次）
      if (cl.pAttr === cl.eAttr) hint('tip_mirror', ['result']);
      if ((cl.notes || []).some(n => n && n.apex && n.hit === false && !n.full && !n.stay)) hint('tip_apexMiss', ['result']);   // 頂點卡試做：第一次出現「沒作用」那句（看穿、回聲望沒有這句）
      if (cl.fac && Object.keys(cl.fac).length) hint('tip_fac', ['fac']);   // 第 D 波棒二：第一次觸發被動或代價（老闆小提示指頂欄一字圖示「點這個字看本派被動和代價」；提示在選牌時才出，那時結果框已收：審查 棒二）
    }
    // ---------------- 新牌桌・揭曉（.dl.v9rv；SPEC D7、D8、D11；J-ux 5-5、5-6；施工筆記 dev/v9/build/NOTES-UI.md「Reveal」） ----------------
    //   丟出那一刻到下一手開始：牌桌兩格放大（--v9rvc）、結果框整寬（--v9rvb、--v9rvch）、手牌縮小變淡（--v9rhs）；上一手小列、相剋圖、泡泡、封套一排收起，
    //   演出用的是丟出前量好的封套複本（.v9f 那一層，aria-hidden）。誰滑過去照 clash.v9.slot（他真的出的那一格），不照預告：
    //     0 你那張大封面縮到牌桌右格（180）
    //     照實（slot＝舉的那格）：那格滑到牌桌左格、翻面（200＋50＋70）
    //     偷換（slot≠舉的那格）：舉的那格掉回去（200）、也可能那格彈出來（200）、滑過去翻面；他說的跟他出的不同色＝左上角「他說 冷門」（屬性劃掉），沒被你看穿＝蓋橘章「他唬你！」（260）
    //     → 停 120（蓋了章就不再停）→ 撞牌（tutorial.js bumpPair，720；剋不動＝先彈回來再比星，各 400）；撞到那一刻＝結果框、聲望條掉一段、聲音 → 停住等點
    //   演出中點一下（盤面、舞台、Enter／空白鍵；丟出後 350 ms 內不算）＝直接到停住那一格；停住之後新牌桌過 250 ms（▼ 亮了）才收點、舊牌桌 500（lightHold／HOLD_GUARD，從停住那一刻起算）。
    //   ?fast=1、autoplay、減少動態：不滑、不撞，直接到同一個停住那一格。demo（clash.v9.demo，新帳號第一趟示範偷換那一手；D11）：掉、彈、滑、蓋章各慢一倍，掉與彈之後各多停 350
    const RV_FLY = 180, RV_DROP = 200, RV_POP = 200, RV_SLIDE = 200, RV_FLIPO = 50, RV_FLIPI = 70, RV_PAUSE = 120, RV_STAMP = 260, RV_BLOCK = 400, RV_LIFT = 14, RV_DEMO_K = 2, RV_DEMO_GAP = 350;
    function rvSnap() {
      if (!els.v9s || els.v9s.hidden) return null;
      const rr = root.getBoundingClientRect(), out = {};
      let n = 0;
      els.v9s.querySelectorAll('.bk[data-k]').forEach(b => {
        const sq = b.querySelector('.sq'), r = sq && sq.getBoundingClientRect();
        if (!r || !r.width) return;
        const c = b.cloneNode(true); c.querySelectorAll('.bw').forEach(x => x.remove());
        const tl = b.querySelector('.fg i'); if (tl && getComputedStyle(tl).display === 'none') c.querySelectorAll('.fg i').forEach(x => x.remove());   // 打開一張時小旗只寫前半句（「他說要出」）：複本照丟出那一刻的樣子，不然收起來那一下字會變長、疊到隔壁
        out[b.dataset.k] = { el: c, x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height }; n++;
      });
      return n ? out : null;
    }
    function rvLayOff(R) { if (R && R.lay) { try { R.lay.remove(); } catch (_) {} R.lay = null; } }
    // 他那張封面上的記號：said＝他說的那一色（「他說 冷門」）、stamp＝他唬你的章；anim＝演出（淡入／蓋章），否則直接放上去。renderSlot 之後照 S.table.e 重畫
    function rvMark(kind, val, anim, K) {
      const d = S.table && S.table.e, cv = els.se.querySelector('.cvw');
      if (!d || d[kind]) return;
      d[kind] = val;
      if (kind === 'stamp') later(() => say9('scratch'), anim && !rm() ? RV_STAMP * (K || 1) * .45 / S.speed : 0);   // v12 D-9：「他唬你！」＝刮唱片那一聲，跟著章蓋下來（跳過、減少動態＝跟撞上同一刻）
      if (!cv) return;
      cv.insertAdjacentHTML('beforeend', kind === 'said' ? rvSaidHTML(val) : rvStampHTML());
      const el = cv.lastElementChild;
      if (kind === 'said' && d.card && U9.raiseAria) els.se.setAttribute('aria-label', '他丟的：' + title(d.card) + '。' + fillU(U9.raiseAria, { a: ZH[val] || '' }));
      if (!anim || rm() || !el) return;
      const a = kind === 'said' ? A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 * (K || 1), easing: 'ease-out' })
        : A(el, [{ transform: 'translate(-50%,-50%) rotate(-9deg) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-9deg) scale(.94)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-50%) rotate(-9deg) scale(1)', opacity: 1 }], { duration: RV_STAMP * (K || 1), easing: 'ease-out' });
      if (a && S.rv) S.rv.anims.push(a);
      if (kind === 'stamp') { const f = Fx(); try { if (f && f.flash) f.flash('#fff', 90, cv); } catch (_) {} }   // v159：只閃他那張封面，不閃整個畫面
    }
    // 他那格：複本淡掉／掉回去／彈出來／滑過去／翻面，最後真的那格翻開
    async function rvHis(cl, snap, R, K) {
      const v9 = cl.v9 || {}, si = v9.slot, ri = v9.raise, sw = ri != null && si != null && si !== ri, brk = () => R.skip;
      const lay = document.createElement('div'); lay.className = 'v9s v9f'; lay.setAttribute('aria-hidden', 'true');
      const cs = {};
      Object.keys(snap).forEach(k => { const q = snap[k], c = q.el; c.style.cssText = `position:absolute;left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;margin:0;transform:none;transition:none;transform-origin:50% 50%;--v9sl:${q.w}px`; lay.appendChild(c); cs[k] = c; });
      root.appendChild(lay); R.lay = lay;
      const ani = (el, kf, ms) => { if (!el) return null; const a = A(el, kf, { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }); if (a) R.anims.push(a); return a; };
      Object.keys(cs).forEach(k => { if (+k !== si && !(sw && +k === ri)) ani(cs[k], [{ opacity: getComputedStyle(cs[k]).opacity }, { opacity: 0 }], RV_FLY); });   // 跟這一手無關的淡掉
      await wait(RV_FLY, brk); if (R.skip || S.destroyed) return;
      if (cl.rest) { rvLayOff(R); S.table.e.hidden = false; renderSlot('e'); stg('clashGo', 'flip'); return; }   // 他停一手：三張都收掉，沒有哪一張滑過來
      let y0 = 0;
      if (sw) {
        ani(cs[ri], [{ transform: 'translateY(0px)', opacity: 1 }, { transform: `translateY(${RV_LIFT}px)`, opacity: .35 }], RV_DROP * K); log('rv:drop:' + ri);
        await wait(RV_DROP * K + (K > 1 ? RV_DEMO_GAP : 0), brk); if (R.skip || S.destroyed) return;
        ani(cs[si], [{ transform: 'translateY(0px)' }, { transform: `translateY(${-RV_LIFT}px)` }], RV_POP * K); y0 = -RV_LIFT; log('rv:pop:' + si);
        await wait(RV_POP * K + (K > 1 ? RV_DEMO_GAP : 0), brk); if (R.skip || S.destroyed) return;
        ani(cs[ri], [{ transform: `translateY(${RV_LIFT}px)`, opacity: .35 }, { transform: `translateY(${RV_LIFT}px)`, opacity: 0 }], RV_SLIDE * K);
      }
      const c = cs[si], q = snap[si], tg = rectOf(els.se.querySelector('.cvw')), rr = root.getBoundingClientRect();
      if (c && q && tg) {
        const dx = (tg.left - rr.left + tg.width / 2) - (q.x + q.w / 2), dy = (tg.top - rr.top + tg.height / 2) - (q.y + q.h / 2), sc = tg.width / q.w;
        const end = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(3)})`;
        const fg = c.querySelector('.fg'); if (fg) ani(fg, [{ opacity: 1 }, { opacity: 0 }], RV_SLIDE * K * 0.5);   // 小旗跟著淡掉（不跟著放大）
        ani(c, [{ transform: `translate(0px,${y0}px) scale(1)` }, { transform: end }], RV_SLIDE * K); log('rv:slide:' + si);
        await wait(RV_SLIDE * K, brk); if (R.skip || S.destroyed) return;
        ani(c, [{ transform: end }, { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(0,${sc.toFixed(3)})` }], RV_FLIPO * K);
        await wait(RV_FLIPO * K, brk); if (R.skip || S.destroyed) return;
      }
      const im = S.rvImg;   // 圖還沒到：最多再等 150 ms（翻開來是空白框比晚一點翻更難看）
      if (im && !im.complete && typeof im.decode === 'function') { const t1 = performance.now(); await Promise.race([im.decode().catch(() => {}), wait(150, brk)]); R.imgMs = Math.round(performance.now() - t1); if (R.skip || S.destroyed) return; }
      rvLayOff(R);
      S.table.e.hidden = false; renderSlot('e'); stg('clashGo', 'flip');
      const ecv = els.se.querySelector('.cvw');
      if (ecv) { const a = A(ecv, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: RV_FLIPI * K, easing: 'ease-out' }); if (a) R.anims.push(a); }
      fadeIn(els.se.querySelector('.who'), 160);
      await wait(RV_FLIPI * K, brk);
    }
    // 撞牌（D1 4-2 六種）：剋中＝你那張衝過去、他那張歪下去變暗（留著）；被剋＝反過來；比星＝大的推小的（不衝、歪 3 度），兩塊星數小牌放大一下；
    //   一樣大＝兩張靠近、各自彈回來；剋不動＝衝的那張先彈回來，再照比星推。撞到的那一刻（決定勝負那一下的 36%）叫 hit（結果框、聲望條、聲音）
    function rvBump(cl, hit, lv) {
      const T9 = window.DipLabTut, B = T9 && T9.bump;
      const pc = els.sp.querySelector('.cvw'), ec = els.se.querySelector('.cvw');
      if (typeof B !== 'function' || !pc || !ec) return null;
      const tE = cl.toE | 0, tP = cl.toP | 0, win = tE > tP ? 'p' : tP > tE ? 'e' : null;
      const cvOf = s => (s === 'p' ? pc : ec), slOf = s => (s === 'p' ? els.sp : els.se), oth = s => (s === 'p' ? 'e' : 'p');
      const H9 = HIT9[lv | 0], base = { speed: S.speed, reduced: rm(), z: 6, star: H9[4], sparks: H9[5] }, lead = ms => stg('clashGo', 'judge', ms);   // 上面小舞台：火花從現在飛到撞上那一刻（bumpPair 一次 720 ms，撞在 36%）
      const one = (att, o) => () => B(cvOf(att), cvOf(oth(att)), Object.assign({}, base, { raise: slOf(att) }, o));
      const both = (a, b) => ({ done: Promise.all([a.done, b.done]), finish: () => { a.finish(); b.finish(); }, running: () => a.running() || b.running(), release: () => { a.release(); b.release(); } });
      const tie = o => () => both(B(pc, ec, Object.assign({}, base, { kind: 'bounce', raise: els.sp, sound: false }, o)), B(ec, pc, Object.assign({}, base, { kind: 'bounce', raise: els.se, sound: false, ms: o && o.ms })));
      const stars = () => [pc, ec].forEach(x => { const b = x.querySelector('.v9st'); if (b && !rm()) A(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: .4 }, { transform: 'scale(1)' }], { duration: 420 / S.speed, easing: 'ease-out' }); });
      const mirror = o => (win ? one(win, Object.assign({ rot: 3, stay: true, sound: false }, o)) : tie(o));
      const onStar = () => { stars(); hit(); };
      if (cl.blocked === 'gap' && (cl.by === 'p' || cl.by === 'e')) {
        S.rv.bump = 'block-' + cl.by + '-' + (win || 'tie');
        lead(RV_BLOCK * 1.36 + 30);   // 先彈回來一整段，再比星（撞在 36%）
        const seq = [one(cl.by, { kind: 'bounce', ms: RV_BLOCK, rot: 6, star: 1, onHit: () => thud9(0) }), mirror({ ms: RV_BLOCK, onHit: onStar })];
        return typeof T9.bumpSeq === 'function' ? T9.bumpSeq(seq) : seq[1]();
      }
      lead(720 * .36);
      if (cl.kind === 'counter') { S.rv.bump = 'counter'; return one('p', { rot: 8, stay: tE > 0, sound: false, onHit: hit })(); }
      if (cl.kind === 'countered') { S.rv.bump = 'countered'; return one('e', { rot: 8, stay: tP > 0, sound: false, onHit: hit })(); }
      S.rv.bump = win ? 'mirror-' + win : 'tie';
      return mirror({ onHit: onStar })();
    }
    // 點一下＝跳到停住那一格（演出中才有用；回 true＝吃掉這一下）
    function rvSkip() {
      const R = S.rv; if (!R || !R.live || R.skip) return false;
      R.skip = true; log('rv:skip');
      if (R.ctl) try { R.ctl.finish(); } catch (_) {}
      if (R.wake) R.wake();
      return true;
    }
    // v185 揭曉看門狗：演到一半超過 6 秒還沒到停住那一格（正常最久約 3 秒、示範那一手約 5 秒），畫面上又沒有開著的視窗＝有東西沒回來。先把卡著的暫停歸零，再直接跳到停住那一格。
    //   只算畫面真的在跑的時間（一次最多算 600 ms：切走、整個凍住不算）
    const WD_MS = 6000, WD_UP = '#cardInfoMask, .lb-modal, .lb-page, .lb-sheet, .dl-rc, #tut, #tutTip';
    function rvWatch(R) {
      let used = 0, last = performance.now();
      const tick = () => {
        if (S.destroyed || S.rv !== R || !R.live) return;
        const n = performance.now(), up = document.hidden || [...document.querySelectorAll(WD_UP)].some(x => x.offsetWidth > 0);
        if (!up) used += Math.min(600, n - last); last = n;
        if (used > WD_MS) {
          log('rv:watchdog:' + S.held + ':' + S.infoOpen); try { window.dispatchEvent(new CustomEvent('dipduelstall', { detail: S.debug.log.slice(-6).join(' ') })); } catch (_) {}
          if (S.held || S.infoOpen) { S.infoOpen = 0; if (S.held) { S.held = 1; hold(false); } else resumeAnims(); }
          used = 0; if (!R.skip) rvSkip(); else if (R.wake) R.wake();
        }
        setTimeout(tick, 400);
      };
      setTimeout(tick, 400);
    }
    async function reveal9(cl, ct, snap, v0, atHit, lv) {
      const R = S.rv = { live: true, skip: false, anims: [], ctl: null, lay: null, hit: false, wake: null, bump: null };
      rvWatch(R);
      const brk = () => R.skip, hit = by => { if (R.hit) return; R.hit = true; R.hitBy = by || 'stop'; R.hitMs = Math.round(performance.now() - S.playAt); log('rv:hit:' + R.hitBy); atHit(); };
      const v9 = cl.v9 || {}, si = v9.slot, ri = v9.raise, said = v0 && v0.hint && ZH[v0.hint.attr] ? v0.hint.attr : null;
      const swap = ri != null && si != null && si !== ri;
      const tag = ri != null && !cl.rest && !!said && cl.eAttr !== said, stamp = tag && !ct.saw && !ct.opened;   // 「他說 冷門」：他說的跟他出的不同色；章：而且沒被你看穿
      const instant = FAST || S.auto || rm() || !snap;
      const K = v9.demo && !instant ? RV_DEMO_K : 1;
      // 教學那一場（Tutorial 段）：這一手結算時老闆講相剋的那幾步自己撞（tutorial.js stepBump：k3／c3／h3 撞、b3 彈，A1b 照舊），揭曉這裡就不撞、不留歪掉的樣子（不撞兩次）
      let own = false; if (tut && typeof tut.lessonBump === 'function') { try { own = !!tut.lessonBump(); } catch (e) { console.error(e); } }
      if (own) R.bump = 'lesson';
      log('rv:' + (swap ? 'swap' : 'honest') + (v9.demo ? ':demo' : '') + (instant ? ':instant' : '') + (own ? ':lesson' : ''));
      if (!instant) {
        await rvHis(cl, snap, R, K);
        if (S.destroyed) return;
        if (!R.skip && tag) { rvMark('said', said, true, K); if (stamp) { rvMark('stamp', true, true, K); await wait(RV_STAMP * K, brk); } }
        if (!R.skip && !stamp) await wait(RV_PAUSE, brk);
        if (S.destroyed) return;
        if (!R.skip && !own) {
          R.ctl = rvBump(cl, () => { if (!paused()) hit('bump'); }, lv);   // 暫停中撞到（照理 rvSettle 已經收掉）：不出結果，等關掉視窗
          if (R.ctl) log('rv:bump:' + R.bump);
          if (R.ctl) await Promise.race([R.ctl.done, new Promise(r => { R.wake = r; })]);
        }
      } else await wait(T_FLIP);   // 不滑、不撞：停一下就是停住那一格
      if (S.destroyed) return;
      if (paused() && !R.hit) { log('rv:wait:paused'); await wait(1); if (S.destroyed) return; }   // 暫停中：結果框、聲望條、音效等關掉視窗才出（修正 M1）
      // ---- 停住那一格（演完，或演出中點一下跳過來）
      if (R.skip) S.anims.forEach(a => { try { const t = a.effect && a.effect.getComputedTiming(); if (t && isFinite(t.endTime) && a.playState !== 'finished') a.finish(); } catch (_) {} });
      R.anims.forEach(a => { try { if (a.playState !== 'finished') a.finish(); } catch (_) {} });
      rvLayOff(R);
      if (R.ctl && R.ctl.running()) try { R.ctl.finish(); } catch (_) {}
      if (S.table && S.table.e && S.table.e.hidden) { S.table.e.hidden = false; renderSlot('e'); }
      if (tag) rvMark('said', said, false);
      if (stamp) rvMark('stamp', true, false);
      hit();
      const tE = cl.toE | 0, tP = cl.toP | 0, lose = tE > tP ? 'e' : tP > tE ? 'p' : null;   // 扣得多的那邊留著歪下去、變暗的樣子
      if (lose && !own && S.table && S.table[lose]) { S.table[lose].hurt = true; (lose === 'e' ? els.se : els.sp).classList.add('v9hurt'); }
      R.live = false;
      const ms = Math.round(performance.now() - S.playAt);
      S.debug.rv = { n: cl.n | 0, ms, imgMs: R.imgMs | 0, hitBy: R.hitBy, hitMs: R.hitMs, swap, tag, stamp, demo: !!v9.demo, K, skip: R.skip, instant, bump: R.bump, slot: si, raise: ri, may: v9.may == null ? null : v9.may };
      (S.debug.rvs = S.debug.rvs || []).push(S.debug.rv); if (S.debug.rvs.length > 40) S.debug.rvs.shift();
      log('rv:stop:' + ms);
    }
    // v159：一手演到一半程式出錯（或哪一支動畫叫不動）＝不能停在半路。引擎那邊這一手早就算完、存好了：照引擎現在的樣子重畫，接著出下一手；這一手已經分出勝負＝照樣收場
    async function play(act, sel) {
      try { return await play0(act, sel); } catch (e) { console.error(e); if (S.destroyed || S.ending) return true; }
      log('rescue');
      try { rvLayOff(S.rv); } catch (_) {}
      S.rv = null; S.hold = null; S.flash = null; S.sel = null; S.openTap = null; S.table = null; S.lpFade = false; S.rush = false; S.leave = false;
      root.classList.remove('busy', 'revealed', 'v9rv', 'v9rvx');
      const v = S.v = view(), over = duel.over || null;
      for (const f of [hideCallout, () => stg('clashGo', 'end'), () => { S.speed = baseSpeed(); setSpeed(S.speed); }]) try { f(); } catch (_) {}
      if (over) { await finish(typeof over === 'object' ? over : { win: over === 'win' }, v, {}); return true; }
      S.busy = false;
      for (const f of [() => renderAll(), () => handStart(v)]) try { f(); } catch (e) { console.error(e); }
      setPhase('choose');
      return true;
    }
    async function play0(act, sel) {
      if (!canAct() || !legal(sel)) return false;
      closeApex(); if (els.apxf) hideApxf();
      if (S.np) closeNamePop();
      S.busy = true; S.rush = false; S.playAt = performance.now(); quipOff();
      if (V9B && !tut) { stg('say', 'o', null); if (S.fSayEl && S.fSayEl.isConnected) stg('say', 'f', null); }   // 還沒點掉的那句（「先用我送你的五張。」、客人開場那句）：牌都出了＝聽完了，不收的話「經 5」「冷 5」小牌會蓋住頭尾（v143 試玩 375×548）
      const v0 = S.v;
      const tileEl = els.tiles.querySelector(`.tile[data-i="${sel.i}"]`);
      const srcP = rectOf((V9B && root.classList.contains('v9open') && els.v9o.querySelector('.v9cv .cv')) || (tileEl && tileEl.querySelector('.cv')));   // 新牌桌：從打開的大封面飛出去
      const mj = mate9(sel), mTile = mj && els.tiles.querySelector(`.tile[data-i="${mj.i}"]`), srcM = rectOf((V9B && root.classList.contains('v9open') && els.v9o.querySelector('.v9duo .cv')) || (mTile && mTile.querySelector('.cv')));   // v188 一起出的第二張
      const srcE = rectOf(els.se.querySelector('.sleeve-bk'));
      const bk9 = V9B ? rvSnap() : null;                  // 新牌桌揭曉：他手上那一排現在的位置（打開那層收起來之前量）
      let evs;
      const ro = {};
      try { if (typeof hooks.resolveOpts === 'function') Object.assign(ro, hooks.resolveOpts(act) || {}); } catch (e) { console.error(e); }
      try { if (tut && typeof tut.resolveOpts === 'function') Object.assign(ro, tut.resolveOpts(act) || {}); } catch (e) { console.error(e); }
      try { evs = E.resolveTurn(duel, act, ro) || []; } catch (e) { console.error(e); S.busy = false; renderAll(); return false; }
      if (opts.onSave) try { opts.onSave(duel); } catch (e) { console.error(e); }
      let v1 = view();
      const cl = evs.find(e => e.t === 'clash');
      const over = evs.find(e => e.t === 'over'), hs = evs.find(e => e.t === 'hand'), dr = evs.find(e => e.t === 'draw' && !e.side && !e.lend), lb = evs.find(e => e.t === 'draw' && e.lend), sd = evs.filter(e => e.side && (e.t === 'draw' || e.t === 'wear'));   // lb＝借來的換回原本那張；sd＝名盤讓台上別張也掉一級（壞了＝補一張）
      if (!cl) { console.error('DipLabDuel: no clash event', evs); S.busy = false; S.v = v1; renderAll(); return false; }
      if (V9B && !S.swGone) { S.swGone = true; poolSwap(); }   // 出了第一張：開打換一張的側標與鈕一起收掉
      const t0 = performance.now();
      if (V9B && cl.eCard) { try { const u = coverSrc(cl.eCard); let im = EIMG.get(u); log('rv:img:' + (im ? 'pre' : 'late')); if (!im) { im = new Image(); im.decoding = 'async'; im.src = u; } S.rvImg = im; } catch (_) { S.rvImg = null; } } else S.rvImg = null;   // 新牌桌：他那張的封面先抓（滑過去翻面時要有圖）
      // 第 I 波翻面：這手成立（或上一場留下來的這手生效）＝{t:'encore'}；結果句吃 enc（clashText 多一行）
      const ee = evs.find(e => e.t === 'encore') || null;
      const ct = clashText(ee ? Object.assign({}, cl, { enc: { give: ee.give, mode: ee.mode, src: ee.src, heal: ee.heal, carry: !!ee.carry, any: !!ee.any } }) : cl, T, hints, apexMode() ? apxUI() : undefined, CT_O);
      v8Ct(ct, cl);                                          // v8 唱片籤：結果框的小籤／簽名那一行（v8.2 S6：簽名那行只在 tag.flip）
      if (V9B && ee && ct.encLine && typeof hooks.encHush === 'function' && hooks.encHush(ee)) { ct.notes = ct.notes.filter(x => x !== ct.encLine); ct.encLine = ''; ct.encHush = true; }   // v12 T-8（I37）：第一次看穿，老闆還沒講過「翻到 B 面」＝結果框這一次不先寫（紀錄照寫）
      if (SNAP) { const big = bigOf(cl, ct, v0, v1, over); if (big) ct.big = big; }   // v7 大場面的章（一手最多一個；跟結果框同時出現，不多等）
      // v6 第 4 段 gear2：開場 debuff 寫在第 1 手的結果行最前面（「碳纖維刷：他 −1 張」「真空管：他 −1」），之後不再寫
      if (A10()) { const an = (cl.notes || []).find(n => n && n.apex && n.text); if (an) ct.aceNote = an.text; }   // v10：這一手王牌做了什麼，結果框一定寫得到
      if (V9B) ct.led = ledgerOf(cl, duel, U9.sum, tagName);   // v12 D-3：這一手的帳（結果框的每一顆小籤）
      if ((cl.n | 0) === 1 && S.g2Notes && S.g2Notes.length) { ct.notes = S.g2Notes.concat(ct.notes); if (V9B) ct.pre = S.g2Notes; S.g2Notes = null; }
      // 第 D 波棒二（?fac=1）：這一派第一次觸發被動或代價那手，結果框補一句（ui.js 決定、記 save.seen.facFirst；只顯示，不改結算）
      if (cl.fac && Object.keys(cl.fac).length && typeof hooks.facFirst === 'function') { try { const f1 = hooks.facFirst(cl); if (f1) ct.first = String(f1); } catch (e) { console.error(e); } }
      const rec = { n: v0.n, act, sel, evs, ct };
      S.debug.hands.push(rec); if (S.debug.hands.length > 300) S.debug.hands.shift();
      S.sel = null; S.openTap = null;                    // 丟出去：手牌收回疊好（下一手從疊著開始）
      poolStop();
      setPhase('resolve');
      root.classList.add('busy');
      emit('selected', null);
      // ---- t=0：你的牌飛上牌桌、手牌收回疊好；他那格「蓋著」；舞台一台唱盤開演
      S.lastCt = null; S.flash = null;
      S.table = { e: { card: cl.eCard, attr: cl.eAttr, star: cl.eStar, ace: !!cl.eAce, hidden: true, rest: !!cl.rest }, p: { card: cl.pCard, attr: cl.pAttr, star: cl.pStar, ace: !!cl.ace, mate: mateOf(cl) }, dim: false };
      S.lpFade = true;                                   // 上一手小列變淡、籤藏起：牌桌兩格才是這一手
      if (V9B) root.classList.add('v9rv');               // 新牌桌揭曉：牌桌兩格放大、手牌縮小（版面的高不動）
      renderTable(v0);
      // v7 休息的場（REST）：丟出去的那張留在原格（.v7out：看不到、照樣算一張），其餘的牌揭曉停住時一張都不動（裁定 12）；
      //   休息表在「點一下繼續」之後才套（這一手結束 renderHand(v1) 時它在原地變成休息）。王牌不休息，照舊 .gone
      if (tileEl) tileEl.classList.add(REST && sel.i !== 'ace' ? 'v7out' : 'gone');
      if (mTile && cl.mate) mTile.classList.add('gone');
      renderPop(); layoutHand(true);
      renderRec(v0, 1);
      if (V9B) { fly(els.sp.querySelector('.cv'), srcP, RV_FLY); fly(els.sp.querySelector('.v9mt'), srcM, RV_FLY); fadeIn(els.sp.querySelector('.who'), 260); }   // 新牌桌：打開的大封面縮到牌桌右格（他那格由揭曉那一段演）
      else {
        fly(els.sp.querySelector('.cv'), srcP, 260); fadeIn(els.sp.querySelector('.who'), 260);
        fly(els.se.querySelector('.cv'), srcE, 260);
      }
      let stagePr = stageClash(cl);
      if (!stagePr && !hasStage('clash')) { stg('pose', 'p', 'atk', 200); later(() => stg('pose', 'f', 'atk', 200), 260 / S.speed); }
      onEvent(cl);
      // ---- t=560（新牌桌：撞到的那一刻）：浮框三行、聲望條、音效、一次性小提示
      const lv9 = V9B ? Math.max(hitLv(cl, over), cl.tr && cl.tr.boom ? 3 : 0) : 0;   // 爆音＝不管扣幾點都是重的一下
      const hitNow = () => {
      S.flash = flashOf(cl); renderTri();
      root.classList.add('revealed');          // 中間字帶：提示句收起、換成結果句（之後是「上一手」那行），下一手才換回提示（FIXLIST 9）
      showCallout(ct);
      if (V9B) {
        stg('clashGo', 'hit'); hitFeel(cl, lv9, !!S.rv && S.rv.bump === 'lesson');
        if (!tut && ((cl.pAttr === 'h' && (cl.pStar | 0) >= 5) || (cl.eAttr === 'h' && (cl.eStar | 0) >= 5))) stg('catHide');   // D-15：翻開硬蕊 5 星以上，櫃檯那隻貓躲一下（鏡頭帶得到櫃檯的尺寸才看得到）
      } else readSound(cl);
      if (!hasStage('clash')) stageFallbackHit(cl);
      setHp(els.ehp, els.ehpn, v1.eHp, v1.eMax, true);
      setHp(els.php, els.phpn, v1.pHp, v1.pMax, true);
      const big9 = V9B ? (lv9 >= 3 ? ' xl' : lv9 === 2 ? ' lg' : '') : '';   // 扣多的字大（新牌桌）
      if (cl.toE > 0) floatAt(els.ehpn, '−' + cl.toE, 'g' + big9);
      if (cl.toP > 0) floatAt(els.phpn, '−' + cl.toP, 'r' + big9);
      if (cl.cat > 0) { stg('pet', 2); say9('pop', { k: 3 }); }
      if (V9B && lv9 === 4) koBar();
      if ((cl.notes || []).some(n => n && n.relic === 'monitor')) g2Stamp();   // v6 第 4 段 gear2 監聽喇叭：他第一次唬人那手，他那張封面蓋紅章「唬」
      trPulse(cl, v1); if (cl.tr) trStamp(cl);
      if (ee && (ct.encLine || ct.encHush)) encLit(ee, cl);
      // 結果句裡有配件或品味／底氣那句：那顆閃一下（品味／底氣：你的在你那一列、他的（eAtk／eDef）在他那一列）
      const noteEl = n => !n ? null : n.apex ? (apexTileEl() || {}).firstElementChild || null : n.relic ? els.relics.querySelector(`[data-relic="${cssEsc(n.relic)}"]`)
        : n.stat && n.stat !== 'feint' ? (/^e/.test(n.stat) ? els.est : els.pst).querySelector(`[data-st="${/atk$|Atk$/.test(n.stat) ? 'a' : 'd'}"]`)
        : n.drink ? els.pst.querySelector('[data-st="drink"]') : null;   // feint（被唬到多扣）沒有小籤；I-3b 高粱後勁＝杯子閃一下
      if (ct.notes.length) (cl.notes || []).forEach(n => { const b = noteEl(n); if (b && !rm()) A(b, [{ transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(184,134,11,0)' }, { transform: 'scale(1.25)', boxShadow: '0 0 0 3px rgba(184,134,11,.6)', offset: .4 }, { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(184,134,11,0)' }], { duration: 700 }); });
      oneTimeTips(cl, ct);
      S.shown = Math.max(S.shown | 0, cl.n | 0);          // 11-17：這手揭曉了，紀錄可以列到這手
      rec.ui = snapUI();
      if (tut && typeof tut.onResolved === 'function') try { tut.onResolved(evs); } catch (e) { console.error(e); }
      emit('resolved', evs);
      };
      if (V9B) {
        await reveal9(cl, ct, bk9, v0, hitNow, lv9);
        if (S.destroyed) return true;
        wearFlip(cl); sideWear(sd);                   // v15 每出一次降一級：停住了貼紙才翻，不跟撞牌、扣聲望搶
        if (!over) quipAfter(cl, stagePr, ee);        // D-13、D-15：舞台上冒一句
      } else {
        await wait(T_FLIP);
        if (S.destroyed) return true;
        // ---- t=280：他那格翻面（屬性＋星）
        S.table.e.hidden = false; renderSlot('e');
        const ecv = els.se.querySelector('.cvw');
        if (ecv && !rm()) A(ecv, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 120, easing: 'ease-out' });
        fadeIn(els.se.querySelector('.who'), 160);
        await wait(T_HIT - T_FLIP);
        if (S.destroyed) return true;
        hitNow(); wearFlip(cl);
      }
      const tapWait = holdOn(), told = tut && typeof tut.told === 'function' ? tut.told() : null;   // v12 教學：這一手有話要講＝等老闆講完（條掉完才開口、講完直接換手，不再停結果框那 0.9＋0.6 秒）
      if (told) await told;
      else if (tapWait) await tapHold();                          // 11-17：停住等你點一下（最後一手也停：點了才出大章）
      else if (!tutOn() && !S.auto && !FAST && (ct.bluff || cl.blocked)) await readHold(ct);   // 唬你／剋不動：停到點一下（或看夠久自己走）
      else await wait(T_LINE - T_HIT);
      if (S.destroyed) return true;
      // ---- t=1460：浮框收成「上一手」（停住過的：已經看完了，結果框淡掉就換手，不再停這一行）
      hideCallout();
      S.lastCt = ct; S.flash = null;
      renderLast(); renderTri();
      if (!rm()) A(els.last, [{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], { duration: 420 });   // 結果框淡完才出「上一手」，不疊字（R-05a）
      rec.ui.lastline = els.last.textContent.replace(/\s+/g, ' ').trim();
      if (tapWait) rec.held = true;
      emit('settled', evs);
      if (ee) encAfter(ee, !!over);
      if (S.rwGo) { S.rwGo = false; if (k7Back()) return true; }       // v17 倒轉：結果停著的時候按了「用掉」
      if (over && !over.win && T17 && await k7Ask()) return true;      // v17 倒轉：輸掉的那一手重來
      if (S.destroyed) return true;
      if (over) { await finish(over, v1, cl); return true; }
      S.leave = V9B && tapWait; S.pendHand = null;
      await wait(tapWait || told ? T_GO : T_NEXT - T_LINE);
      if (S.destroyed) return true;
      if (V9B) stg('clashGo', 'end');                      // 小舞台還沒演完（點得快）：收掉、不等（這一手的結果早就看過了）
      else if (stagePr && typeof stagePr.then === 'function' && !S.rush && !told) { /* 舞台演完才換手（最多再等 400 ms） */ await Promise.race([stagePr.catch(() => {}), wait(400)]); }
      // ---- t=2060：下一手（提示句換字、手數加一）
      S.debug.lastMs = performance.now() - t0;
      if (S.relHp) v1 = view();                          // v12：揭曉演到一半按了跳過教學＝他的聲望上限已經縮了（relHp 接著演條）
      S.v = v1;
      // 牌桌兩張搬進上一手小列（第一次＝長出來，版面縮一號；之後＝換掉）：先量大封面，換完版面再飛
      const bigE = rectOf(els.se.querySelector('.cv')), bigP = rectOf(els.sp.querySelector('.cv')); S.lpMt = rectOf(els.sp.querySelector('.v9mt'));
      if (S.table && S.table.e && S.table.p) { S.lpd = { e: lpSnap(S.table.e), p: lpSnap(S.table.p), n: cl.n }; S.lpOn = !!(S.lpd.e && S.lpd.p); }
      S.lpFade = false;
      if (S.table) S.table.dim = true;
      S.speed = baseSpeed(); setSpeed(S.speed); S.rush = false;
      root.classList.remove('busy', 'revealed');
      if (V9B) { root.classList.remove('v9rv', 'v9rvx'); S.rv = null; }
      S.busy = false;
      renderE(v1, S.relHp ? { keepHp: true } : undefined); renderTable(v1); renderP(v1); renderHand(v1, { slideNew: dr && dr.card && !v1.lineup && poolN(v1) == null ? dr.i : null });   // 第 I 波 I-2 上場制：出一張那張洗回來＝每手都是那五張，不播滑入（draw 的 reshuffled 也不念）
      const fitPend = !!S.fitRaf; scheduleFit(); if (fitPend) fit();   // 小列第一次長出來：這一刻就要量好新版面（飛的終點）
      const tw = !!(dr && dr.twin), dk = !!(dr && dr.card && poolN(v1) != null) && !tw;   // v18 雙片裝：還有一片，留在同一格，不飛回背包
      if (tw) later(() => { const t = els.tiles.querySelector(`.tile[data-i="${dr.i}"]`); if (t) { floatAt(t, U18.twin || '', 'g'); say9('pop'); } }, 200 / S.speed);
      const gone = WR15 && !!(cl.wear && cl.wear.broke);   // v15 播壞了：不回背包（背包那一疊不 +1，直接抽一張上來；抽完了＝台上少一張）
      if (gone) wearGone(bigP, cl.pCard, !!(S.table && S.table.p && S.table.p.hurt));
      lpFly(bigE, dk || gone ? null : bigP);                     // 整包輪流：你那張不飛進上一手小列（小封面淡入），它飛回卡池
      if (dk) poolTurn(gone ? null : bigP, cl.pCard, dr.i);
      const dr2 = cl.mate ? evs.find(e => e.t === 'draw' && e.i === cl.mate.i) : null;   // v188 第二張也放回背包、也補一張：跟第一張一起從底下上來
      if (dr2 && dr2.card && !dr2.twin) riseIn(dr2.i);
      if (lb) riseIn(lb.i); sd.forEach(e => { if (e.t === 'draw' && e.card) riseIn(e.i); });   // 借來的還回去、原本那張回來；名盤那一下播壞的，補一張
      if (WR15 && cl.mate && cl.mate.wear && cl.mate.wear.broke && S.lpMt) wearGone(S.lpMt, (content.cards || {})[cl.mate.id], false);
      // 提示從半透明開始：中間字帶不會只剩「提示」兩個字（R-05b）
      if (!rm()) { A(els.htx, [{ opacity: .45, transform: 'translateY(-3px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }); A(els.rounds, [{ opacity: .2 }, { opacity: 1 }], { duration: 320 }); }
      if (hs) onEvent(hs);
      if (V9B) S.movedAt = performance.now();
      handStart(v1);
      if (S.quip) later(() => { if (S.quip && eggBusy()) quipOff(); }, 120);   // 這一手老闆有提示要講＝讓他講（一手最多一則）
      setPhase('choose');
      if (S.relHp) relHp();
      if (V9B) pendGo();
      return true;
    }
    // v12 跳過教學：引擎已經把這一場變成「選單直接跳過」的那一場（engine tutRelease：他的聲望、上限縮到 10）。條直接換成新的上限、不飄「−n」：那個樣子是打中他才有的，跳過的那一下沒有人出牌（v143 試玩：「剛剛誰扣了他？」）
    function relHp() {
      S.relHp = false;
      const m = /^(\d+)\/(\d+)$/.exec(els.ehpn.textContent.trim()), was = m ? +m[1] : 0, wasMax = m ? +m[2] : 0;
      S.v = view(); renderAll({ keepHp: true });
      const v = S.v, end = () => { if (!S.destroyed && S.v && !S.busy) setHp(els.ehp, els.ehpn, S.v.eHp, S.v.eMax, true); };
      if (was > v.eHp && !A10()) { setHp(els.ehp, els.ehpn, v.eHp, wasMax, true); floatAt(els.ehpn, '−' + (was - v.eHp), 'g'); later(end, 900 / S.speed); }
      else end();
    }
    // 第 I 波翻面・成立那一刻（t=560，結果框跳出來）：你頭上飄「翻面！」（他扣血的飄字先飄，晚一點）、王牌格那條籤先亮金；回聲望的飄字
    function encLit(ee, cl) {
      const U = encUI();
      if (U.stamp) later(() => stg('float', 'p', U.stamp, 'gold sm'), (cl.toE > 0 || cl.toP > 0 ? 260 : 0) / S.speed);
      if (V9B) later(() => { say9('flip'); later(() => say9('ding'), 120 / S.speed); }, (cl.toE > 0 || cl.toP > 0 ? 260 : 0) / S.speed);   // v12 D-9：王牌翻 B 面＝翻一下、叮一聲
      if ((ee.heal | 0) > 0) later(() => floatAt(els.phpn, fillT(U.healToast, { n: ee.heal }), 'g'), 420 / S.speed);
      log('enc:lit:' + ee.give + ':' + ee.src);
      emit('encore', ee);
    }
    // 換手前（揭曉收起、「上一手」那行出來）：王牌／能力回來了＝吐司「翻面！《專輯》可以再丟一次」（ui.js 停 3 秒、點了收）＋第一次老闆那句；
    //   這場已經打完（留到下一位）＝不出吐司（領獎畫面寫「翻面留到下一位」）
    function encAfter(ee, over) {
      if (typeof hooks.encore !== 'function') return;
      const ac = duel && duel.p && duel.p.ace, U = encUI();
      try { hooks.encore(ee, { over, album: (ac && ac.album) || '', verb: ee.mode === 'apex' ? U.verbApex : U.verbAce }); } catch (e) { console.error(e); }
    }
    // v15 剛洗好：上台的時候那顆黑底貼紙掃過一道白光，一張一次（S.fxSeen；重畫、換手都不再掃）。減少動態、快轉＝不掃
    function freshShine(ms) {
      if (!CD || !els.tiles.querySelector('.cnd.fr')) return;
      const go = () => els.tiles.querySelectorAll('.tile .cnd.fr:not(.cndx)').forEach(e => {
        const t = e.closest('.tile'), id = t && t.dataset.card, sh = e.querySelector('.sh'), F = S.fxSeen || (S.fxSeen = new Set()); if (!id || !sh || F.has(id)) return;
        F.add(id); if (rm() || S.speed >= 4) return;
        A(sh, [{ transform: 'translateX(-18px) skewX(-18deg)' }, { transform: `translateX(${e.offsetWidth + 6}px) skewX(-18deg)` }], { duration: 520, easing: 'cubic-bezier(.4,0,.4,1)' });
        log('fresh:' + id);
      });
      if (ms > 0 && !rm()) later(go, ms / S.speed); else go();
    }
    function handStart(v) {
      if (els.pop && els.pop.classList.contains('k17p')) { els.pop.hidden = true; els.pop.className = 'dl-pop'; }
      holdBack(); freshShine(420);
      holdSleeve('p', null);
      if (V9B && !v.over) prefetchBig([...(v.hand || []), v.aceCard || v.ace].filter(Boolean));   // D19：這一手開始時預抓手上幾張的大圖
      if (swapOn(v) && duel.p.draw[0]) { prefetchBig([duel.p.draw[0]]); try { const im = new Image(); im.decoding = 'async'; im.src = coverSrc(duel.p.draw[0]); } catch (_) {} }   // 開打換一張：抽上來那張的封面先抓好，翻過來就有圖（不進畫面，看不出是哪張）
      if (V9B && !v.over) prefetchE(v, id => (content.cards && content.cards[id]) || null);   // 他那副牌單還沒出過的封面（揭曉翻面時要有圖）
      if (V9B && !v.over && poolN(v) != null) (duel.p.draw || []).forEach(keepSmall);   // 背包裡那幾張的小封面先留著：抽上來、點開那一疊（D-14）就有圖
      if ((v.n | 0) >= (v.maxRounds || 6)) {
        // 新牌桌：「第 R 輪」那一格（.rounds）不畫，「第 n 手」在頂欄小字（hooks.rounds）——圈頂欄那一行（修正 M4；找不到就不圈）。不限手數的場 maxRounds＝Infinity＝這句不出
        const tt = V9B ? document.querySelector('#top .tt small, .lb-top .tt small') : null;
        hint('tip_rounds', V9B ? (tt ? [tt] : []) : ['rounds']);
      }
      if (lpHas() && !els.lp.hidden) hint('tip_lastplay', ['lastplay']);   // 一次性：上一手兩張留在上面、點得開（教學中不出，由 tutorial.js queueTip 擋）
      // v7 第一次遇到色背（店主 12-10「看不懂這個機制到底是怎樣？」）：老闆分三句帶過（他手上就這三張 → 封套顏色／「？」蓋著 → 提示在暗示出哪張），各自等點；
      //   第四、五句等第一次打開一張牌（renderBackWords）。字與「只在真的一趟」由 ui.js v7TipWalk 管
      if (V7 && !v.over && Array.isArray(v.eBacks) && v.eBacks.length) {
        hint('tip_v7hand', ['e-sleeve']);
        hint(v.eBacks.some(b => b && b.hid) ? 'tip_v7hid' : 'tip_v7color', ['e-sleeve']);
        hint('tip_v7hint', ['e-hint']);
      }
      // v7 第一次有牌休息＝老闆一次性小提示（裁定 31；字由 ui.js 把 C.v7.ui.tipRest 代入這一場休息幾手、併進 C.coachTips.tip_rest），圈住剛休息的那張露出來的那一條（還要休息最久的那格）
      if (REST && !v.over && Array.isArray(v.rest)) { let bi = -1; v.rest.forEach((x, i) => { if ((x | 0) > 0 && (bi < 0 || (x | 0) > (v.rest[bi] | 0))) bi = i; }); if (bi >= 0) hint('tip_rest', ['rest-' + bi]); }
      // v8 第一次看到唱片籤（SPEC §6-5）：手牌第一次有帶籤的牌＝老闆一次性小提示（等點），圈住那張的籤（字與「只在真的一趟」由 ui.js v8TipWalk 管；戰利品列那則出過＝seen，這裡不再出）
      if (V8T && !v.over && Array.isArray(v.tags)) { const ti = v.tags.findIndex(Boolean); if (ti >= 0) hint('tip_v8tag', ['v8t-' + ti]); }
      const hk = v.hint && !v.over ? v.hint.kind : null;                       // 11-17 提示分級：第一次半指／不露
      if (hk === 'half') hint('tip_half', ['e-hint']); else if (hk === 'none') hint('tip_none', ['e-hint']);
      // v6 第 3 段輔助牌：第一次帶拿牌型／封色型王牌開打＝老闆一次性小提示（越早發動越划算／下一手他就出不了）
      const X = v.apex && !v.over && !v.apex.used && !v.apex.v10 ? v.apex : null;
      if (X && asxUI().cut) { if (X.op === 'deckCut') hint('tip_assistCut', ['hand-ace']); else if (X.op === 'seal') hint('tip_assistSeal', ['hand-ace']); }
      if (Array.isArray(v.g2Start) && v.g2Start.length && !S.g2Done) g2StartFx(v); if (TR) trStart(v);   // v6 第 4 段 gear2：開場 debuff 演出（只第 1 手）
      if (V9B && !v.over && typeof hooks.firsts === 'function') { let id = null; try { const F = firsts(v); id = F.length ? hooks.firsts(F, v) : null; } catch (e) { console.error(e); } if (id) { S.tipN = (S.tipN | 0) + 1; log('hint:' + id); } }   // v12 T-8：第一次遇到的事
      emit('handStart', v);
    }
    // 六手打完／他牌出完的副標（FIXLIST 3：比聲望條剩幾成）。% 用引擎 over 事件的 pct（＝E.pctPair：整數一樣但勝負不同時改一位小數），
    //   不自己四捨五入；兩邊比例真的一樣（一樣算你贏）用 roundsEven
    function roundsVars(over, v, win) {
      let pct = over && over.pct;
      if (!pct && typeof E.pctPair === 'function') pct = E.pctPair(v.pHp, v.pMax, v.eHp, v.eMax);
      pct = pct || { p: String(Math.max(0, v.pHp)), e: String(Math.max(0, v.eHp)) };
      const even = win && typeof E.playerAhead === 'function' && v.pMax > 0 && v.eMax > 0 && v.pHp * v.eMax === v.eHp * v.pMax;
      return { p: pct.p, e: pct.e, who: win ? '你' : '他', even };
    }
    // ---------------- 對決音樂（2026-12-24 店主「對戰時的音樂怎辦？要輪播手上的音樂 然後誰勝利就播誰的這樣（我怕太硬蕊的音樂嚇跑人）」；2026-12-26「對決放音樂可以」＝預設開） ----------------
    //   ui 給 opts.music＝{ on()：⏸「背景音樂」開著, cell()：只放抓過的（行動網路、這次造訪抓太多了）, got(網址)：要去抓這一首（ui 記幾首） }；沒給（序章、教學、?mu=0）＝MU 是 null，底下每一支都不做事，對決安靜。
    //   想牌＝輪播台上那幾張，隔著一道門（悶、小聲：fx ROOM far）；贏的那張落到唱盤（舞台 onLand）＝門打開、換那張放 4.5 秒（硬蕊只開一半、2.5 秒：soft），
    //   之後門關上，那張在隔壁繼續放，放完接著輪播台上的；平手不換；王牌＝門開著放王牌那首 8 秒，之後在隔壁放；打完＝門開著放贏家最後那張（照舊那一首）。
    //   ⏸ 背景音樂關、沒開聲音＝不放輪播與輸贏那首（王牌、打完那首照舊）；行動網路＝只放抓過的。每一首自動調成差不多大聲（fx roomChain）。
    function muF() { const f = Fx(); return MU && f && f.music && f.music.room && !S.destroyed ? f.music : null; }
    function muLive() { return !!(muF() && opts.music.on()); }   // 現在真的開著（⏸ 關了＝安靜的對決）
    function muGot(m, c) { if (opts.music.got && !(m.inCache ? m.inCache(c.previewUrl) : m.cached(c.previewUrl))) opts.music.got(c.previewUrl); }
    function muTone(c) { const h = starOf(c, 'h'); return h >= 3 && h >= starOf(c, 'c') && h >= starOf(c, 'o') ? 'soft' : 'near'; }   // 硬蕊（並列）最高＝門只開一半
    const muWho = cl => (cl.kind === 'counter' || cl.kind === 'mirrorWin' ? cl.pCard : cl.kind === 'countered' || cl.kind === 'mirrorLose' ? cl.eCard : null);   // 這一手誰的唱片上唱盤（跟 stage.js clash 同一個判法）；平手＝沒有
    function muClear() { if (MU && MU.t) { clearTimeout(MU.t); S.timers.delete(MU.t); MU.t = 0; } }
    function muHold(ms) { muClear(); MU.t = later(() => { MU.t = 0; const m = muF(); if (m && !S.ending) m.tone('far', 1200); }, ms); }
    function muCan(c) { const m = muF(); return !!(m && c && c.previewUrl && opts.music.on() && (!opts.music.cell() || m.cached(c.previewUrl))); }
    function muFar() {                                       // 開始選牌：門關上；沒有歌在放＝輪播台上的
      const m = muF(); if (!m || S.ending) return;
      const due = MU.due; MU.due = null;
      if (due && muCan(due)) { muPlay(due, 'far', 400); return; }   // 演到一半被跳過、唱片沒落到唱盤：在隔壁放
      if (!MU.t) m.tone('far', 900);                          // 門還開著（剛贏的那幾秒、王牌那 8 秒）＝讓它開完，不跟著點得快不快變成碎音
      if (!m.session() && !m.loading()) muNext();
    }
    function muNext() {                                      // 輪播台上那幾張：從左到右，放過的跳過，都放過了重來
      const m = muF(); if (!m || S.ending || !S.v || S.v.over) return;
      const L = (S.v.hand || []).filter(muCan); if (!L.length) return;
      if (L.every(c => MU.said[c.id])) MU.said = {};
      const cur = m.current(), Q = L.filter(x => !MU.said[x.id] && !(cur && cur.id === x.id && L.length > 1)), c = Q.find(x => m.cached(x.previewUrl)) || Q[0] || L[0];   // 店裡放過的先放（不用再下載）
      MU.said[c.id] = 1; muPlay(c, 'far', 1200);
    }
    // 門跟著那一首「真的開始放」才動：還在抓檔的時候，正在放的那首不會先被打開。tone＝字串或函式（開始放的那一刻才問）；go(聽感)＝開始放了
    function muPlay(c, tone, fadeMs, go) {
      const m = muF(); if (!m) return;
      try {
        muGot(m, c); const p = m.play(c, { fadeMs, tone, session: 'ambient', giveUpMs: 8000 });
        if (p && p.then) p.then(ok => {
          const q = ok ? muF() : null, cur = q && q.current(); if (!cur || cur.id !== c.id || S.ending) return;
          const t = typeof tone === 'function' ? tone() : tone; q.tone(t, fadeMs); if (go) go(t);   // 本來就在放這一張：play 不重來，只換聽感
        }, () => {});
      } catch (e) { console.error(e); }
    }
    function muWin(c) {                                      // 贏的那張落到唱盤
      if (MU) MU.due = null;
      if (!MU || S.ending || !muCan(c)) return;
      const t = muTone(c), t0 = performance.now(); MU.said[c.id] = 1;
      muPlay(c, () => (performance.now() - t0 < 2000 ? t : 'far'), 250, k => { if (k !== 'far') muHold(k === 'soft' ? 2500 : 4500); });   // 網路慢、晚了 2 秒以上才到：在隔壁放就好，不在他想下一手的時候突然變大聲
    }
    function muWarm(cl) {                                    // 丟出去的那一刻就知道誰贏：先抓檔，落到唱盤時才不用等
      const m = muF(), c = muWho(cl); MU.due = c; if (m && muCan(c)) try { muGot(m, c); m.preload([c]); } catch (_) {}
    }
    function muStart() {
      const f = Fx(); if (!MU || !f || !f.music || !f.music.room) return;
      f.music.room(true); f.music.tone('far', 0); if (f.music.cacheFor) f.music.cacheFor(99);   // 對決裡多留幾首（fx 自己有上限），你那幾張轉回來時不用再抓
      MU.off = f.music.onEnded(() => { later(() => { const m = muF(); if (m && !S.ending && !m.session() && !m.loading()) { muClear(); m.tone('far', 0); muNext(); } }, 400); });
    }
    function muStop() {                                      // 離開對決：打到一半走掉的＝淡出；打完的那首照舊放到領獎頁
      const f = Fx(); if (!MU || !f || !f.music || !f.music.room) return;
      if (MU.off) { MU.off(); MU.off = null; }
      if (!S.ending) try { f.music.stop({ fadeMs: 800 }); } catch (_) {}
      f.music.room(false);
    }
    // 勝利曲（D §4）：一律播整場贏家最後丟出的那張（＝最後一手贏家那邊的唱片；§2.5.1）
    function winnerSong(win, cl) {
      const card = cl ? (win ? cl.pCard : cl.eCard) : null;
      const f = Fx(); if (!card || !f || !f.music || typeof f.music.play !== 'function') return;
      try { const p = f.music.play(card, muLive() ? { fadeMs: 600, tone: muTone(card) } : { fadeMs: 600 }); if (p && p.then) p.then(ok => { if (ok && muLive()) f.music.tone(muTone(card), 300); }, () => {}); if (muLive()) muClear(); } catch (e) { console.error(e); }
    }
    async function finish(over, v1, cl) {
      S.ending = true;
      closeApex();
      const win = !!over.win;
      const result = { over: win ? 'win' : 'lose', win, by: over.by || 'hp', pHp: v1.pHp, eHp: v1.eHp, duel };
      let q15 = false; if (typeof hooks.quickEnd === 'function') try { q15 = !!hooks.quickEnd(result); } catch (e) { console.error(e); }   // v15（dev/v15/SPEC.md §3）：打贏＝不蓋大章、不停住等點，馬上收盤面；章蓋在小結算那一頁的封面上（settle.js）。沒有 run.v15 的一趟 ui.js 一律回 false＝照舊
      setPhase('over');
      root.classList.add('over');
      renderPop(); renderHint(v1); renderRec(v1);
      stg('mood', win ? 'good' : 'sad', 0);
      if (result.by === 'hp') stg('pose', win ? 'f' : 'p', 'ko', V9B && (q15 || holdOn()) ? 0 : 700);   // 新牌桌：躺到玩家點掉大章才爬起來（v12 D-9）
      sfx('ko');
      // 打完他說一句（只說一次，COPY-02）：序章男子的 E2／E3、藏家輸了的 C1 由接下來的對白講，盤面不冒泡泡；其他人在這裡說，挑唱片／說情畫面不再重複
      const endLine = (!enemy.prologue && !(win && enemy.boss)) ? pickLine(win ? ['lose'] : ['win']) : null;
      if (endLine) { if (V9B) stg('say', 'o', null); say('f', endLine, 1800, true); if (q15) result.line = endLine; }   // 剛好點過老闆、他那句還停著（等點）：收掉，不然客人這句會蓋住他的字（v143 試玩 430×932）
      later(() => sfx(win ? 'win' : 'lose'), 300);
      winnerSong(win, cl);
      if (q15) {   // v15：他倒下、說一句、勝利聲 → 半秒 → 盤面淡出
        if (els.call.classList.contains('on')) await wait(220);
        if (S.destroyed) return;
        onEvent(over); S.v = v1; emit('over', result);
        await wait(520);
        if (S.destroyed) return;
        if (typeof hooks.beforeEnd === 'function') { try { await hooks.beforeEnd(result); } catch (e) { console.error(e); } }
        if (S.destroyed) return;
        return leaveTable(result);
      }
      let tx = null;
      {
        const nm = enemy.name || '';
        if (result.by === 'rounds' || result.by === 'pile') { const rv = roundsVars(over, v1, win); tx = { title: T('roundsOut'), sub: T(rv.even ? 'roundsEven' : 'roundsScore', rv), cls: win ? 'ink' : 'red' }; }
        else if (win) tx = { title: T('koWin'), sub: nm ? T('koWinSub', { name: nm }) : '', cls: 'ink' };
        else tx = { title: T('koLose'), sub: '', cls: 'red' };      // 老闆說情由接下來的對白講（COPY-07：大章不再寫「老闆：……再一場。」）
      }
      // hooks.endText(result, 預設) → 換掉的大章（{title, sub, cls, chip}）；回 null＝照預設（第 A 波 4：險勝章、連勝 +1 由 ui.js 給）
      if (typeof hooks.endText === 'function') try { const t2 = hooks.endText(result, Object.assign({}, tx)); if (t2) tx = t2; } catch (e) { console.error(e); }
      if (els.call.classList.contains('on')) await wait(220);      // 結果框淡完再蓋大章（R-05c：大章被結果框蓋住半秒）
      if (S.destroyed) return;
      bigStamp(tx.title, tx.cls || (win ? 'ink' : 'red'), tx.sub, tx.chip, V9B && win);
      if (V9B) {   // v12 D-9：章落定那一刻 slam、桌子晃一下；「連勝 +1」那顆小章 pop，連越多場音越高
        const land = rm() ? 0 : 195 / S.speed, nn = String(tx.chip || '').match(/\d+/g);
        later(() => { say9('slam', { q: win ? 1 : .6 }); const f = Fx(); if (win && f && !rm()) try { f.shake(root, 5, 200); f.vibrate(25); } catch (_) {} }, land);
        if (tx.chip) later(() => say9('pop', { k: Math.min(6, Math.max(0, (nn ? +nn[nn.length - 1] : 2) - 2)) }), rm() ? 60 : 590 / S.speed);
      }
      S.endTx = tx;
      onEvent(over);
      S.v = v1;
      emit('over', result);
      // 比聲望條的大章有兩行要看：至少 3 秒（R-05c）；他打完說的那句也要看得完（真實時間）
      const endMs = result.by === 'rounds' || result.by === 'pile' ? 3000 : 1500;
      // tx.holdMs（第 A 波 4：險勝章後老闆補一句）：大章至少停這麼久（照速度縮）
      // tx.after（險勝章後老闆補一句；ui.js endStamp）：讀秒時在 tx.afterAt 毫秒說；停住等點時＝點了第一下才換老闆說、再點一下才走（他那一句不會被計時器換掉）
      const after = () => { if (S.destroyed || !tx || typeof tx.after !== 'function') return; try { tx.after(); } catch (e) { console.error(e); } };
      if (holdOn()) {
        await stampHold();
        if (!S.destroyed && tx && typeof tx.after === 'function') { after(); await stampHold(); }
        if (V9B && !S.destroyed && result.by === 'hp') stg('pose', win ? 'f' : 'p', null);
      } else {
        if (tx && typeof tx.after === 'function') later(after, (tx.afterAt | 0) / (S.speed || 1));
        await wait(Math.max(endMs, (endLine && !FAST && !S.auto) ? (readMs(endLine) - 300) * S.speed : 0, (tx && tx.holdMs) | 0));
      }
      if (S.destroyed) return;
      if (typeof hooks.beforeEnd === 'function') { try { await hooks.beforeEnd(result); } catch (e) { console.error(e); } }
      if (S.destroyed) return;
      return leaveTable(result);
    }
    async function leaveTable(result) {   // 盤面淡出 → 交回 ui.js
      if (!rm()) { const a = A(root, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); if (a) await Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, 1200))]); }
      tags(false);
      stg('hold', 'e', null); holdSleeve('p', null);
      S.busy = false;
      if (opts.onEnd) try { opts.onEnd(result); } catch (e) { console.error(e); }
    }

    // ---------------- 起手 ----------------
    function initialTable() {   // 續玩：從 view().last 還原「上一手」兩張（放進上一手小列）
      const l = S.v.last;
      if (!l || S.v.over) return;
      S.lastCt = v8Ct(clashText(l, T, hints, l && 'apex' in l ? apxUI() : undefined, CT_O), l);
      S.table = { e: { card: l.eCard, attr: l.eAttr, star: l.eStar, ace: !!l.eAce, rest: !!l.rest }, p: { card: l.pCard, attr: l.pAttr, star: l.pStar, ace: !!l.ace, mate: mateOf(l) }, dim: true };
      if (WR15 && l.wear && l.wear.broke) S.table.p.bk = true;
      S.lpd = { e: lpSnap(S.table.e), p: lpSnap(S.table.p), n: l.n }; S.lpOn = !!(S.lpd.e && S.lpd.p);   // 上一手小列一開始就在
    }
    initialTable();
    renderAll();
    if (opts.enter && !rm()) {
      const a = A(root, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.7,.3,1)' });
      const done = () => { if (S.destroyed) return; S.enterDone = true; afterEnter(); };
      if (a) a.finished.then(done, done); else done();
    } else { S.enterDone = true; later(afterEnter, 0); }
    function afterEnter() {
      if (S.destroyed) return;
      tags(true);
      muStart(); if (T17 && (S.v.x17 || {}).cat > (S.v.x17.catN | 0)) stg('pet', 1);     // v17 店貓跟來了
      const fresh = (S.v.n | 0) <= 1 && !S.v.last;
      const open1 = lines.line || lines.intro;   // 口頭禪，沒有就用推門那句
      if (fresh && open1 && !tut && !enemy.prologue && !opts.quiet1) say('f', Array.isArray(open1) ? open1[0] : open1, 1800);   // 序章男子沒有口頭禪（D §2、COPY-01）
      renderPop();
      handStart(S.v);
      setPhase('choose');
      const pend = S.pendTap; S.pendTap = null;          // 進場時點的那張：現在打開（雙擊的第二下照 RV11-5 不算「再點＝收回」）
      const r0 = pend && V9B ? rectOf(els.tiles.querySelector(`.tile[data-i="${pend.i}"] .cvw`)) : null;
      if (pend && !S.sel && (V9B ? v9Lift(pend.i) : liftCard(pend.i)) && pend.x != null) S.openTap = { i: pend.i, x: pend.x, y: pend.y, t: performance.now(), r: r0 };
    }

    // ---------------- autoplay（e2e 用；走正常的點擊流程與 gate：點那張（打開）→ 點那個屬性） ----------------
    async function autoplay(policy) {
      const P = E.policies || {};
      const pol = P[policy] || P.novice || P.random;
      if (typeof pol !== 'function') return false;
      S.auto = true;
      const r = E.makeRng ? E.makeRng(1234) : Math.random, mem = {};
      const noApex = a => { const b = Object.assign({}, a); delete b.apex; return b; };
      let held = null;                                    // 頂點卡試做：發動之後要出的那張（策略一步到位挑的；看穿＝照真假挑的那張，不再問一次策略）
      while (S.auto && !S.destroyed && !isOver()) {
        if (!canAct() || paused()) { await wait(40); continue; }
        let act = null;
        if (held && held.n === (S.v && S.v.n) && E.isLegal(duel, held.act)) act = held.act;
        else held = null;
        if (!act) { try { act = pol(duel, r, mem, content); } catch (e) { console.error(e); break; } }
        if (!act) break;
        if (act.apex && apexMode() && E.canApex(duel)) {   // 頂點卡試做：策略要發動＝照畫面點王牌格、按「發動」，接著出策略同一步挑的那張（跟 sim 的 resolveTurn({…, apex:true}) 同一個出法）
          const n0 = S.v && S.v.n;
          if (!S.apxOpen) openApex();
          await wait(120);
          if (!fireApex()) closeApex();
          else held = { n: n0, act: noApex(act) };
          await wait(160);
          continue;
        }
        if (act.apex) act = noApex(act);
        const sel = act.ace ? { i: 'ace', attr: aceAx(S.v) } : { i: act.i, attr: act.attr };
        if (!(S.sel && S.sel.i === sel.i) && !liftCard(sel.i)) { await wait(80); continue; }
        await wait(100);
        if (!canAct() || !S.sel || S.sel.i !== sel.i) continue;
        throwAttr(sel.i, sel.attr, els.abpop.querySelector(`.ab[data-a="${sel.attr}"]`) || els.abpop.querySelector('.ab'));
        held = null;
        await wait(60);
      }
      return true;
    }

    function destroy() {
      muStop(); if (T17) stg('pet', 0);
      S.destroyed = true;
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onDocKey);
      if (S.rc) { const r = S.rc; S.rc = null; try { r.el.remove(); } catch (_) {} }
      if (S.np) { try { S.np.remove(); } catch (_) {} S.np = null; }   // v7：名字的小框掛在 body，離開對決要收
      if (S.hold) try { S.hold.done(); } catch (_) {}   // 停住中被拆掉：放掉 play() 那個 await（它看到 destroyed 就收工）
      tags(false); quipOff();
      S.timers.forEach(h => clearTimeout(h)); S.timers.clear();
      S.anims.forEach(a => { try { a.cancel(); } catch (_) {} }); S.anims.clear();
      if (S.fitRaf) cancelAnimationFrame(S.fitRaf);
      if (S.ro) try { S.ro.disconnect(); } catch (_) {}
      if (S.roCall) try { S.roCall.disconnect(); } catch (_) {}
      if (S.roHint) try { S.roHint.disconnect(); } catch (_) {}
      root.remove();
    }
    // ---------------- 名字 → 元素（教學手指、e2e） ----------------
    const byTut = n => root.querySelector(`[data-tut="${cssEsc(n)}"]`);
    const chipEl = (b, a) => b ? byTut(b.ace || b.i === 'ace' ? 'chip-ace' : `chip-${b.i}-${a}`) : null;
    const coverEl = b => b ? byTut(b.ace || b.i === 'ace' ? 'card-ace' : `card-${b.i}`) : null;
    function bestOf(spec) {
      const [a, withAce] = spec.split(':');
      if (!ATTRS.includes(a)) return null;
      try { return E.bestChip(duel, a, { ace: withAce === 'ace' }); } catch (_) { return null; }
    }
    // 新牌桌打開一張牌（.v9open）：疊著的那張收起來（visibility）、舊的三顆屬性鈕不畫。教學（tutorial.js 的 card:pick／pick）與 e2e 照舊叫 'card:…'／'chip:…'：
    //   那張正打開著＝'card:…' 是大封面（v9-cover）、'chip:…' 是「出這張」（v9-go；屬性要是目前選的那一色，王牌不看屬性）；
    //   沒打開＝'card:…' 照舊是疊著那張、'chip:…' 找不到（null）。舊畫面不走這裡
    function v9Sub(i, a, chip) {
      if (i == null) return null;
      const open = root.classList.contains('v9open') && !!S.sel && S.sel.i === i;
      if (chip) return open && (i === 'ace' || !a || S.sel.attr === a) ? byTut('v9-go') : null;
      return open ? byTut('v9-cover') : coverEl({ i });
    }
    const bIdx = b => (b ? (b.ace || b.i === 'ace' ? 'ace' : b.i) : null);
    // 上一手出的那張現在在台上第幾格（教學第六手「剛剛那張，再出一次」）
    const lastPlayed = () => { const L = duel && Array.isArray(duel.log) && duel.log[duel.log.length - 1], id = L && L.pId, h = S.v && S.v.hand; if (!id || !h) return null; const i = h.findIndex(c => c && c.id === id); return i < 0 ? null : i; };
    function elByName9(name) {
      let m;
      if (name === 'apex-go') return apxOpen9() ? byTut('apex-go') : null;
      if (name === 'card-ace' && apxOpen9()) return byTut('v9-cover');
      if (name === 'card:last') return v9Sub(lastPlayed(), null, false);
      if (name.startsWith('chip:last:')) return v9Sub(lastPlayed(), name.slice(10), true);
      if (name.startsWith('chip:best:')) { const s = name.slice(10); return v9Sub(bIdx(bestOf(s)), s.split(':')[0], true); }
      if (name.startsWith('card:best:')) return v9Sub(bIdx(bestOf(name.slice(10))), null, false);
      if (name.startsWith('card:blocked:') || name.startsWith('chip:blocked:')) {
        const a = name.slice(13); let b = null;
        try { b = E.blockedChoice(duel, a); } catch (_) { b = null; }
        return v9Sub(bIdx(b), a, name[1] === 'h');
      }
      if (name.startsWith('chip:id:')) {
        const s = name.slice(8), k = s.lastIndexOf(':'); if (k < 0) return null;
        const a = s.slice(k + 1), i = idxOfCard(S.v, s.slice(0, k));
        if (i === 'ace' && a !== aceAx(S.v)) return null;
        return v9Sub(i, a, true);
      }
      if (name.startsWith('card:id:')) return v9Sub(idxOfCard(S.v, name.slice(8)), null, false);
      if ((m = /^chip-(ace|\d+)(?:-([coh]))?$/.exec(name))) return v9Sub(m[1] === 'ace' ? 'ace' : +m[1], m[2] || null, true);
      if ((m = /^card-(ace|\d+)$/.exec(name))) return v9Sub(m[1] === 'ace' ? 'ace' : +m[1], null, false);
      return undefined;
    }
    function elByName(name) {
      if (!name) return null;
      if (name[0] === '@') { const s = hooks.stage; return s && typeof s.anchor === 'function' ? (() => { try { return s.anchor(name.slice(1)); } catch (_) { return null; } })() : null; }
      if (V9B) { const e9 = elByName9(name); if (e9 !== undefined) return e9; }
      if (name === 'card:last') { const i = lastPlayed(); return i == null ? null : coverEl({ i }); }
      if (name.startsWith('chip:last:')) { const i = lastPlayed(); return i == null ? null : byTut(`chip-${i}-${name.slice(10)}`); }
      if (name.startsWith('chip:best:')) { const s = name.slice(10), b = bestOf(s); return chipEl(b, s.split(':')[0]); }
      if (name.startsWith('card:best:')) return coverEl(bestOf(name.slice(10)));
      if (name.startsWith('card:blocked:')) {
        let b = null;
        try { b = E.blockedChoice(duel, name.slice(13)); } catch (_) { b = null; }
        return coverEl(b);
      }
      if (name.startsWith('chip:blocked:')) {
        const a = name.slice(13); let b = null;
        try { b = E.blockedChoice(duel, a); } catch (_) { b = null; }
        return chipEl(b, a);
      }
      if (name.startsWith('chip:id:')) {
        const s = name.slice(8), k = s.lastIndexOf(':'); if (k < 0) return null;
        const id = s.slice(0, k), a = s.slice(k + 1), i = idxOfCard(S.v, id);
        if (i == null) return null;
        if (i === 'ace') return a === aceAx(S.v) ? byTut('chip-ace') : null;
        return byTut(`chip-${i}-${a}`);
      }
      if (name.startsWith('card:id:')) { const i = idxOfCard(S.v, name.slice(8)); return i == null ? null : coverEl({ i }); }
      if (name.startsWith('card:')) return els.tiles.querySelector(`.tile[data-card="${cssEsc(name.slice(5))}"]`);
      return byTut(name);
    }
    const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    function snapUI() {
      const slot = el => ({ who: txt(el.querySelector('.who')), card: el.dataset.card || null, dim: el.classList.contains('dim'), back: el.classList.contains('back') });
      return {
        call: { l1: txt(els.call.querySelector('.l1')), l2: V9B ? [...els.call.querySelectorAll('.l2 .v')].map(txt).join('，') : txt(els.call.querySelector('.l2 .v')), l3: txt(els.call.querySelector('.l3')), notes: V9B ? [...els.call.querySelectorAll('.l2 .ns, .v9sd .ns')].map(txt).join(' ') : txt(els.call.querySelector('.l2 .nt')), on: els.call.classList.contains('on') },
        slotE: slot(els.se), slotP: slot(els.sp), lastline: txt(els.last), hint: txt(els.htx), rounds: txt(els.rounds), leg: els.leg.hidden ? '' : txt(els.leg),
        eHp: txt(els.ehpn), pHp: txt(els.phpn), pile: txt(els.pileTx), open: S.sel ? S.sel.i : null, pop: txt(els.abpop),
        lastplay: { e: (els.lp.querySelector('.lp.e') || { dataset: {} }).dataset.card || null, p: (els.lp.querySelector('.lp.p') || { dataset: {} }).dataset.card || null,
          fade: els.lp.classList.contains('fade'), hidden: els.lp.hidden, text: txt(els.lp) },
        ...(S.v && S.v.apex ? { apx: els.apx && !els.apx.hidden ? txt(els.apx) : '', apxf: els.apxf && !els.apxf.hidden ? txt(els.apxf) : '', stamp: txt(els.hint.querySelector('.apxst:not([hidden])')),
          aceTile: (apexTileEl() || { dataset: {} }).dataset.apex || null } : {}),
      };
    }
    const api = {
      el: root,
      v9b: V9B,   // 新牌桌（外殼：老闆講封套那句、色背那串小提示不出；頂欄寫「第 n 手」）
      bigSrc: c => bigSrc(c),   // D19：大圖到了回大圖、還沒到回小圖（測試與 Open 那一段用）
      elByName,
      view: () => S.v,
      duel: () => duel,
      busy: () => S.busy || !!S.swRun,
      phase: () => S.phase,
      // select(i)＝打開那張（預覽屬性＝topAttr；經 gate 'card'）；select(i, attr)＝打開並預覽那個屬性（不出手）；select(null)＝收回疊好（不經 gate）
      select: (i, attr) => {
        if (i == null) return clearSel();
        if (attr == null) return V9B ? v9Lift(i) : liftCard(i);   // 新牌桌：先選的屬性跟真的點那張一樣（並列最高＝對你最好的那一面）
        return previewAttr(i, attr);
      },
      // preview(attr)＝打開那張的預覽換成這個屬性（不經 gate、不出手；教學點屬性那步用：「你丟的」跟手指指的那顆一致）
      preview: attr => {
        if (!S.sel || S.sel.i === 'ace' || !ATTRS.includes(attr) || !canAct() || S.sel.attr === attr) return !!(S.sel && S.sel.attr === attr);
        S.sel = { i: S.sel.i, attr }; renderPop(); renderTri(); renderSlot('p'); if (V7) renderBackWords(); emit('selected', { i: S.sel.i, attr });
        return true;
      },
      // play(act)＝直接照這個屬性丟出（gate 只看 'throw'）
      play: act => {
        if (!act || !canAct()) return Promise.resolve(false);
        const sel = act.ace ? { i: 'ace', attr: aceAx(S.v) } : { i: act.i, attr: act.attr };
        const c = cardOf(S.v, sel.i);
        if (!c || !legal(sel) || !gate({ kind: 'throw', i: sel.i, attr: sel.attr, id: c.id })) return Promise.resolve(false);
        S.sel = sel;
        return play(actOf(sel), sel);
      },
      hold: onOff => hold(onOff !== false),
      held: () => S.held,
      // 11-17 上一手詳情／這場紀錄：recap('hand', n)｜recap('list')｜recap(false)＝關；recapReady()＝有東西可列（第 1 手揭曉後、不是教學）；
      //   recapRows()＝面板用的每一列（n、clashText 的字、提示原句、雙方卡 id／屬性／星、打完的聲望）；waiting()＝停住等點中
      recap: (v, k) => (v === false ? closeRecap() : openRecap(v || 'list', k)),
      recapOpen: () => (S.rc ? { view: S.rc.view(), k: S.rc.view() === 'hand' ? S.rc.k() : null } : null),
      recapReady: () => recapOn() && (S.shown | 0) > 0,
      recapRows: () => recapRows().map(r => ({ n: r.n, ct: r.ct, hint: r.hint, hp: r.hp,
        e: { id: r.e.card ? r.e.card.id : null, attr: r.e.attr, star: r.e.star, ace: r.e.ace }, p: { id: r.p.card ? r.p.card.id : null, attr: r.p.attr, star: r.p.star, ace: r.p.ace } })),
      waiting: () => !!(S.hold && S.hold.tap),
      // pointBacks(on)：他那格色背外面加一圈金框（.v7bk.pt；只有 a1 的場有色背）。ui.js 在老闆第一次講色背那句時開、丟第一手時關
      pointBacks: on => {
        S.ptBacks = on && V7 ? performance.now() : 0;
        const b = els.se && els.se.querySelector('.v7bk');
        if (b) { b.classList.toggle('pt', !!S.ptBacks); if (S.ptBacks) b.style.setProperty('--ptd', '0ms'); else b.style.removeProperty('--ptd'); }
        return !!S.ptBacks;
      },
      swap: () => { const b = els.v9o && !els.v9o.hidden && els.v9o.querySelector('.v9sw'); return b ? swapTap(b) : false; },   // 開打換一張：換掉打開著的那張（跟按那顆鈕一樣）
      swapOn: () => swapOn(S.v),
      pocket: () => { const K = pkOf(); return K ? Object.assign({ ask: !!S.q17 }, K) : null; }, pocketUse: () => k7Use(),   // v17
      apex: open => (open === false ? closeApex() : open === true ? (S.apxOpen || openApex()) : apexTap()),   // 頂點卡試做：開／收能力框
      fireApex: pick => fireApex(pick),
      tri: (lit, peek) => { S.triForce = lit == null ? null : [].concat(lit); if (V9B) root.classList.toggle('v9tri', !!peek); renderTri(); },   // peek：新牌桌揭曉時把相剋圖擺回結果框左邊（教學 h4）
      autoplay: p => autoplay(p),
      stopAuto: () => { S.auto = false; },
      released: () => { if (S.destroyed) return; if (S.busy) { S.relHp = true; return; } relHp(); },   // v12 跳過教學之後（tutorial.js skip）：他的聲望縮到上限演給人看、標籤全開；揭曉中＝等換手那一刻
      rerender: () => { if (S.destroyed || S.busy || S.swRun) return; S.v = view(); S.speed = baseSpeed(); setSpeed(S.speed); renderAll(); },
      debug: () => ({
        phase: S.phase, n: S.v.n, view: S.v, sel: S.sel, open: S.sel ? S.sel.i : null, lay: S.lay, hand: S.handGeom || null, busy: S.busy, held: S.held, speed: S.speed, enterDone: S.enterDone, rush: S.rush,
        ui: snapUI(), hands: S.debug.hands.map(h => ({ n: h.n, sel: h.sel, evs: h.evs, ct: h.ct, ui: h.ui })), last: S.debug.hands[S.debug.hands.length - 1] || null,
        log: S.debug.log.slice(), ms: S.debug.lastMs || null, cls: root.className,
        ...(V9B ? { swap: { on: swapOn(S.v), run: !!S.swRun }, rv: S.debug.rv || null, rvs: (S.debug.rvs || []).slice(), rvLive: !!(S.rv && S.rv.live), call9: S.call9 || null, quip: S.quip ? { id: S.quip.id, k: S.quip.k, t: S.quip.t } : null, hit9: S.debug.hit9 || null, lit: S.hold ? !!S.hold.ok : null } : {}),
        readRun: S.readRun, sounds: S.sounds.slice(), endTx: S.endTx || null,
        hold: S.hold ? (S.hold.tap ? 'tap' : 'read') : null, holdOn: holdOn(), shown: S.shown | 0, recap: S.rc ? { view: S.rc.view(), k: S.rc.k() } : null, stamp: { text: txt(els.kost.querySelector('b')), sub: txt(els.kost.querySelector('small')), chip: txt(els.kost.querySelector('.chip')), cls: els.kost.className },
      }),
    };
    // ?debug=1（e2e-v7 V8、V9）：直接餵一筆 clash 給真的結果框（真的 clashText、showCallout、placeCallout；不結算、不動對決狀態）。
    //   _callout(clash, { big?: 章的字, wait?: true＝連「點一下繼續」那一行一起出 }) → 回 ct；_callout(null)＝收掉
    if (qs.get('debug') === '1') {
      window.__dl = api;
      api._callout = (clash, o) => {
        const c = els.call;
        if (!clash) { c.classList.remove('wait', 'hold'); hideCallout(); if (V9B && !S.busy) root.classList.remove('v9rv'); return null; }
        if (V9B) root.classList.add('v9rv');   // 新牌桌：結果框只在揭曉那一層有（三行版）
        const ct = v8Ct(clashText(clash, T, hints, apexMode() ? apxUI() : undefined, CT_O), clash);
        if (o && o.big) ct.big = String(o.big);
        if (V9B) { ct.led = ledgerOf(clash, (o && o.duel) || duel, U9.sum, tagName); const an = A10() ? (clash.notes || []).find(n => n && n.apex && n.text) : null; if (an) ct.aceNote = an.text; if (o && o.pre) ct.pre = o.pre; if (o && o.first) ct.first = String(o.first); }
        showCallout(ct);
        if (o && o.wait) { const l4 = c.querySelector('.l4'); if (l4) l4.innerHTML = `${esc(T('tapOn'))} <i aria-hidden="true">▼</i>`; c.classList.add('wait', 'hold'); placeCallout(); }
        return ct;
      };
    }
    return { api, destroy };
  }

  const DipLabDuel = {
    mount, unmount, on,
    el: name => (CUR ? CUR.api.elByName(name) : null),
    debug: () => (CUR ? CUR.api.debug() : null),
    api: () => (CUR ? CUR.api : null),
    select: (i, attr) => (CUR ? CUR.api.select(i, attr) : false),
    preview: attr => (CUR ? CUR.api.preview(attr) : false),
    hold: onOff => (CUR ? CUR.api.hold(onOff) : 0),
    play: act => (CUR ? CUR.api.play(act) : Promise.resolve(false)),
    tri: (lit, peek) => { if (CUR) CUR.api.tri(lit, peek); },
    recap: (v, k) => (CUR ? CUR.api.recap(v, k) : false),
    autoplay: policy => (CUR ? CUR.api.autoplay(policy) : false),
    stopAuto: () => { if (CUR) CUR.api.stopAuto(); },
    rerender: () => { if (CUR) CUR.api.rerender(); },
    warm: cards => { (cards || []).forEach(keepSmall); },   // 還沒開打先抓小封面（ui.js warmBag）：第 1 手台上就有圖
    triSVG: (lit, idp) => triLit(lit, idp),
    _fmt: { clashText, ruleText, hintOf, text: dtOf, ledgerOf },
  };
  window.DipLabDuel = DipLabDuel;
})();

// v7 畫面設計稿：注入到真的頁面裡的假畫面（page.evaluate(install) → window.V7M）。不改任何遊戲檔。
//   r2（照 CRITIQUE.md 修訂）：色背改成三欄固定的直立封套（B3）、詞的顏色只代表結果（B1；backLook＝把 E.preview 套在公開牌單上）、封色（M1）、
//   休息改壓暗＋橫籤（M8）、揭曉時手牌位置不動（M7）、聽膩／快膩／壓過併進小標（M9）、大場面的章 14px（M4）、結果句（M3）、「已定」（M10）…見 PLAN.md「評審意見處理」。
//   class 名＝PLAN.md 建議實作時用的名字；數字（保底、休息手數、色背）盡量從真的引擎讀（E.hitFloor、view().eBacks、view().rest），
//   引擎還沒有的（開局帶配件、他開場少一張的那張、翻面示範…）才寫死在 shots.mjs 的參數裡。
export const CSS = `
/* ---- 色背 r2（他那格，取代「？」封套）：三欄固定，每欄一張直立的封套，填滿整格（CRITIQUE B3） ---- */
.dl .slot.e.v7b{background:#1c1a18;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dl .slot.e.v7b .v7bk{position:relative;display:flex;justify-content:center;gap:var(--bkg,3px)}
.dl .v7bk .bk{position:relative;flex:none;box-sizing:border-box;width:var(--bks);height:var(--bkh);background:#2a2724;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);text-align:center;overflow:hidden}
.dl .v7bk .bk::after{content:'';position:absolute;left:50%;top:calc(var(--bks) + (var(--bkh) - var(--bks) - 20px) / 2);width:calc(var(--bkh) - var(--bks) - 26px);height:calc(var(--bkh) - var(--bks) - 26px);transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 1px rgba(255,255,255,.07);pointer-events:none}   /* 封套上壓出來的唱片圓痕（純裝飾，很淡） */
.dl .v7bk .bk .sq{position:relative;display:block;width:var(--bks);height:var(--bks);background:var(--bc);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34);overflow:hidden}
.dl .v7bk .bk .sq::before{content:'';position:absolute;right:calc(var(--bks) * -.3);top:calc(var(--bks) * -.3);width:calc(var(--bks) * .7);height:calc(var(--bks) * .7);border-radius:50%;background:rgba(0,0,0,.2)}
.dl .v7bk .bk .nm{position:absolute;left:0;right:0;bottom:calc(var(--bks) * .14);font:700 var(--bkf,12px)/1.15 var(--dl-zh);color:#fff;letter-spacing:.04em;white-space:nowrap}
.dl .v7bk .bk.ace{box-shadow:inset 0 0 0 1px rgba(240,199,94,.55)}
.dl .v7bk .bk.ace .sq{box-shadow:inset 0 0 0 2px #f0c75e}
.dl .v7bk .bk .at{position:absolute;left:0;top:0;background:#f0c75e;color:#111;font:700 11px/14px var(--dl-zh);padding:0 3px;letter-spacing:.04em}
.dl .v7bk .bk .wd{position:absolute;left:0;right:0;bottom:2px;height:17px;font:700 var(--bwf,12px)/17px var(--dl-zh);white-space:nowrap;color:#c9c9c9;z-index:1}
.dl .v7bk .bk .wd.g{color:#74e08d}.dl .v7bk .bk .wd.r{color:#ff9087}
.dl .v7bk.tight .bk .wd{letter-spacing:0}
.dl .v7bk.wt .bk .wd{bottom:auto;top:calc(var(--bks) + 3px)}   /* 對照用：詞放方塊正下方 */
/* 空位（他手上不到三張）：從最右邊開始變成虛線空框，三欄位置每一手都不動（照 .aceslot 的畫法） */
.dl .v7bk .bk.none{background:none;box-shadow:none;border:1px dashed #6a655d}
.dl .v7bk .bk.none::after{display:none}
/* 封色那一手（調暗燈光生效；view().eSeal）：被封的那一色變淡＋一條斜線，底下固定寫「封住」（CRITIQUE M1） */
.dl .v7bk .bk.seal .sq{opacity:.35}
.dl .v7bk .bk.seal .sl{position:absolute;left:0;top:0;width:var(--bks);height:var(--bks);background:linear-gradient(to top right,transparent calc(50% - 1px),#e8e8e8 calc(50% - 1px),#e8e8e8 calc(50% + 1px),transparent calc(50% + 1px));pointer-events:none}
/* 開場被拿掉的那張（碳纖維刷）：26px 寬，屬性色虛線框＋亮一階的屬性色全名，不用刪除線（CRITIQUE N5） */
.dl .v7bk .bk.cut{width:26px;background:none;box-shadow:none;border:1.5px dashed var(--bc2)}
.dl .v7bk .bk.cut::after{display:none}
.dl .v7bk .bk.cut .nm{position:absolute;left:0;right:0;top:calc(var(--bks) * .5 - 7px);bottom:auto;font:700 11px/14px var(--dl-zh);letter-spacing:0;color:var(--bc2)}
.dl .v7bk .bk.cut .wd{font-size:11px;letter-spacing:0;color:#c9c9c9}
/* 老闆那句還在的時候：三張色背外面一圈亮金框（實作時閃三下，減少動態時不閃、框留著；CRITIQUE M11） */
.dl .v7bk.pt::before{content:'';position:absolute;left:-3px;right:-3px;top:-3px;bottom:-3px;border:2px solid #f0c75e;pointer-events:none;z-index:2}
.dl .slot.e.v7b .who .z{color:#444}
/* 收：他那一列的稱號籤、品底小籤；提示框的頻率圓點；相剋說明那行 */
.dl.v7 .dl-e .ttl,.dl.v7 .dl-e .st,.dl.v7 .dl-t .hint .tn,.dl.v7 .dl-t .trileg{display:none !important}
.dl.v7 .dl-e .pile small{font-size:11px}   /* 現行 10px；v7 收掉稱號與品底之後這幾個字會一直在，放大到 11 */
.dl.v7 .dl-e .nm::after{content:'▾';font:400 12px/1 var(--dl-zh);color:inherit;margin-left:4px;vertical-align:1px}   /* r2（N4）：12px、跟名字同色、左邊留 4px */
/* ---- 手牌小標：主打色全名＋星數（跟著露出的那一側）；聽膩 −n、快聽膩的黃點併在同一顆 ---- */
.dl .tile .v7c{position:absolute;left:0;top:0;z-index:2;width:24px;pointer-events:none;text-align:center;box-shadow:0 0 0 1px #fff}
.dl .tile .v7c.r{left:auto;right:0}
.dl .tile .v7c .a{display:block;font:700 11px/14px var(--dl-zh);color:#fff;background:var(--bc)}
.dl .tile .v7c .n{display:flex;align-items:center;justify-content:center;height:15px;background:#fff;color:#111;font:900 14px/15px var(--dl-mono)}
.dl .tile .v7c .n .w{font:700 11px/15px var(--dl-mono);color:#c11628;margin-left:1px;letter-spacing:-.04em}
.dl .tile .v7c .n .al{width:6px;height:6px;border-radius:50%;background:#f2c200;box-shadow:0 0 0 1px #6b5600;margin-left:3px}
.dl .tile .v7c .n.s6{background:var(--bc);color:#fff}   /* 6 星：整顆實心（5 星以下白底黑字）；不用金色（金＝王牌、翻面） */
/* 星數那一排（包包、戰利品、上場面板共用的 .stars）：6 星那一軸實心 */
.stars b.s6{color:#fff !important;padding:0 3px;margin:0 -1px}
.stars b.s6.c{background:#1f5fae}.stars b.s6.o{background:#6a3fa0}.stars b.s6.h{background:#c11628}
.stars b.s6 i{color:#fff !important}
.dl .tile .v7c .pz{display:block;font:700 11px/13px var(--dl-zh);background:#f0c75e;color:#111}
.dl .tile .v7c.one{width:auto;padding:0 3px;background:var(--bc);color:#fff;font:700 12px/16px var(--dl-zh)}
.dl .tile .v7c.one b{font:900 13px/16px var(--dl-mono);margin-left:2px}
/* 聽膩的左上紅字、黃點、舊的「壓」：小標佔了那個角，收進小標（r2／M9：斜紋 .sk 照留，那是店主看過的記號；只有休息中的牌不畫） */
.dl.v7 .tile .wn,.dl.v7 .tile > .cvw > .al,.dl.v7 .tile .cvw > .pz{display:none !important}
.dl.v7c-nosk .tile .sk{display:none !important}   /* 對照用：斜紋也收掉的版本 */
/* ---- 休息中的牌 r2（M8）：原位、封面壓暗（不墊白、不調透明度：淺色封面也會明顯變暗）、小標不變淡、橫籤「休息 n」貼封面下緣 ---- */
.dl .tile.v7rest .cv{-webkit-filter:grayscale(1) brightness(.5);filter:grayscale(1) brightness(.5)}
.dl .tile.v7rest .sk{display:none !important}
.dl .tile .v7r{position:absolute;left:0;bottom:0;z-index:2;width:24px;pointer-events:none;text-align:center;box-shadow:0 0 0 1px #fff}
.dl .tile .v7r.r{left:auto;right:0}
.dl .tile .v7r .a{display:block;font:700 11px/14px var(--dl-zh);color:#fff;background:#5c5c5c}
.dl .tile .v7r .n{display:block;height:15px;background:#fff;color:#444;font:900 14px/15px var(--dl-mono)}
.dl .tile .v7r.h{box-shadow:none;background:#3d3d3d;color:#fff;font:700 11px/16px var(--dl-zh);height:16px;white-space:nowrap;letter-spacing:.02em}
.dl .tile .v7r.h b{font:900 12px/16px var(--dl-mono);margin-left:3px}
/* 揭曉停住時丟出去的那張：原地留位（visibility:hidden、照算張數），手牌不重排（M7） */
.dl .tile.v7out{visibility:hidden}
/* ---- 他名字的小框（稱號、品味、底氣收進來） ---- */
.v7np{position:fixed;z-index:2147480000;left:10px;max-width:calc(100% - 20px);background:#111;color:#fff;font:700 12px/17px "Noto Sans TC",sans-serif;padding:4px 9px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.3)}
.v7np b{color:#f0c75e;font-weight:700}
.v7np::before{content:'';position:absolute;left:18px;bottom:-5px;border:5px solid transparent;border-bottom:0;border-top-color:#111}
/* ---- 大場面的章（一手最多一個）：疊在停住的結果框右上角，不擋「點一下繼續」 ---- */
.dl .dl-t .v7big{position:absolute;z-index:8;font:900 14px/17px var(--dl-zh);letter-spacing:.1em;color:#c11628;background:#fff;border:1.5px solid #c11628;padding:0 3px 0 5px;white-space:nowrap;pointer-events:none;transform:rotate(-2deg);transform-origin:100% 100%}
.dl .dl-t .v7big.s{line-height:14px;transform:none}   /* r2（M4）：14px 粗體／20px 高；出現時演 Fx.stamp 那一下（2.4 倍縮到 1 倍）＋Fx.flash 一次，演完停住 */
/* ---- 開場少一張的章（碳纖維刷 v7；沿用監聽喇叭「唬」那顆章的樣子） ---- */
.dl .slot.e.v7b .v7st{position:absolute;right:-6px;top:-8px;z-index:6;font:900 13px/19px var(--dl-zh);padding:0 5px;color:#c11628;border:2px solid currentColor;background:#fff;transform:rotate(-6deg);white-space:nowrap}

/* ---- 來客畫面：頭像下的主打色（全名、色底白字）；上場列；櫃檯換貨小籤 ---- */
.lb-night .nc .v7m,.lb-sheet.lineup .v7m{display:inline-block;font:700 11px/15px var(--zh);color:#fff;background:var(--bc);padding:0 5px;letter-spacing:.02em;white-space:nowrap;margin:0}
.lb-night .nc .v7m.solo{margin-top:2px}
.lb-night .nc.done .v7m{opacity:.45}
.lb-lurow.v7 .lk{white-space:nowrap}
.lb-lurow.v7 .v7sw{flex:none;margin-left:auto;min-width:44px;height:34px;display:grid;place-items:center;border:1.5px solid #111;background:#fff;font:700 13px/1 var(--zh);letter-spacing:.1em;color:#111}
.lb-bagline .v7ct{flex:none;align-self:center;height:44px;margin-left:auto;padding:0 2px;border:0;background:none;display:flex;align-items:center}
.lb-bagline.v7new .rl .rn{display:none}
.ds-say.owner.v7s{z-index:7 !important}   /* r2（N6）：只有這一句蓋過名牌，其他老闆句與 v7 全關的舞台不動 */
.dl .callout.v7x .l2 .nt .ns:not(.enc){display:none}
/* r2（N10）：放不下時先把補充句壓成一行、尾端省略；還是放不下才整行收（.v7x） */
.dl .callout.v7x1 .l2.wrap .nt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-wrap:nowrap}
.dl .callout.v7x1 .l2.wrap .nt .ns:not(.enc){display:inline}
.lb-lurow.v7 .v7sw.lk0{border:1.5px dashed #9a9a9a;color:#6b6b6b;font-weight:700;letter-spacing:.06em}   /* r2（M10）：一輪中途同一個框寫「已定」 */
.dl .apx-box.v7n{padding:6px 10px 8px}
.dl .apx-box.v7n .tx,.dl .apx-box.v7n .enc{line-height:1.38}
.dl .apx-box.v7n .ft{flex-direction:column;align-items:stretch;gap:3px;margin-top:4px}
.dl .apx-box.v7n .ft small{font-size:11px;line-height:1.25}
.dl .apx-box.v7n .go{width:100%}
.lb-bagline .v7ct span{font:700 11px/18px var(--zh);color:#111;background:#f0c75e;padding:0 6px;letter-spacing:.04em;white-space:nowrap}
/* ---- 開局帶一件配件（接在挑王牌面板後；同一種面板） ---- */
.lb-sheet.v7carry .lb-opts{margin-top:10px}
.lb-sheet.v7carry .lb-relic{min-height:56px;width:100%;background:#fff;cursor:pointer}
.lb-sheet.v7carry .lb-relic.sel{border:2px solid #b8860b;padding:7px 11px;background:#fffbe9}
.lb-sheet.v7carry .lb-relic .ck{margin-left:auto;flex:none;font:700 13px/1 var(--zh);color:#b8860b}
.lb-sheet.v7carry .note{margin-top:10px}
/* ---- 規則卡補充 ---- */
.lb-rules .rrel.rv7{margin:5px 0 3px;text-align:left;color:#111;font-weight:700}

`;

export function install(css) {
  if (window.V7M) return;
  const st = document.createElement('style'); st.id = 'v7m-css'; st.textContent = css; document.head.appendChild(st);
  const E = window.DipLabEngine, C = window.DipLabContent;
  const ZH = { c: '經典', o: '冷門', h: '硬蕊' }, ZH1 = { c: '經', o: '冷', h: '硬' };
  const COL = { c: '#1f5fae', o: '#6a3fa0', h: '#c11628' };
  const BEATS = { c: 'h', h: 'o', o: 'c' };   // 經典剋硬蕊、硬蕊剋冷門、冷門剋經典
  const ATTRS = ['c', 'o', 'h'];
  const api = () => window.DipLabDuel.api(), view = () => api().view(), raw = () => window.__lab.rawDuel();
  const root = () => document.querySelector('.dl');
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const topAttr = c => ATTRS.reduce((b, a) => (c[a] > c[b] ? a : b), 'c');
  const UI7 = {   // 新字（PLAN.md §0-2 的 C.v7.ui.* 鍵；實作時搬進 content.js）
    backs: { 3: '手上三張', 2: '手上兩張', 1: '最後一張', 4: '手上四張' },
    hit: '剋 −{n}', miss: '剋不動', maybe: '不一定', lose: '被剋', hold: '擋得住', same: '同色', sameWin: '同色贏', sameLose: '同色輸', seal: '封住',
    restTag: '休息', cut: '拿掉', aceTag: '王牌'
  };
  const COL2 = { c: '#7fb0ee', o: '#b99be0', h: '#ff8a94' };   // 亮一階的屬性色（深色底上的字；N5）
  const TIER_AXIS = E.TIER_AXIS || { hall: 'c', pearl: 'o', heresy: 'h' }, ACE_STAR = (E.CFG && E.CFG.aceStar) || 7;
  // 打開那張（屬性鈕最大那顆＝主打色）
  function openSel() { const b = document.querySelector('.dl-p .pop .ab.top'); if (!b) return null; return { i: b.dataset.i === 'ace' ? 'ace' : +b.dataset.i, attr: b.dataset.a }; }
  // 公開牌單裡還沒丟、沒被拿掉的牌（跟 E.hitFloor 同一圈；只看公開資訊：view().eDeck／eThrownIds／eCutIds 也算得出同一份）
  function leftOf() {
    const X = raw().e, gone = X.thrown.map(c => c.id).concat(X.cut || []), left = [];
    for (const x of X.deckPub || []) { const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; } left.push(x); }
    return left;
  }
  // backLook（請引擎補成 E.backLook(duel, act, back)；CRITIQUE B1）：他某張色背「那一色還沒丟的每一張」各套一次 E.preview，
  //   回 { of 算了幾張, good 你佔便宜幾張（toE > toP）, bad 你吃虧幾張, even, minE 佔便宜時最少扣他多少, maxP 最多扣你多少 }。不取亂數、不看暗手。
  //   王牌分開算（b.ace 有給＝只算王牌／只算非王牌；CRITIQUE M2：不帶 ace 的話王牌會把同色的一般色背拖成「不一定」）。
  function backLook(act, b) {
    const st = raw(), a = b.a, out = { of: 0, good: 0, bad: 0, even: 0, minE: null, maxP: 0 };
    for (const x of leftOf()) {
      const ace = !!x.tier && (TIER_AXIS[x.tier] || topAttr(x)) === a;
      if ((x.back || topAttr(x)) !== a || !!b.ace !== ace) continue;
      const r = E.preview(st, act, { attr: a, star: ace ? ACE_STAR : x[a] | 0, ace }); if (!r) continue;
      const e = r.toE | 0, q = r.toP | 0; out.of++;
      if (e > q) { out.good++; if (out.minE == null || e < out.minE) out.minE = e; } else if (q > e) { out.bad++; if (q > out.maxP) out.maxP = q; } else out.even++;
    }
    return out;
  }
  // 每張色背底下的詞。顏色只代表對你的結果：g 綠＝他被扣、r 紅＝你被扣、z 灰＝還不一定或平手；字講原因。
  //   你剋他：都剋得動「剋 −n」綠／有的剋不動「不一定」灰／都剋不動「剋不動」紅（你會被扣）
  //   他剋你：至少一張剋得動「被剋」紅／都剋不動你「擋得住」綠
  //   同色：都比你小「同色贏」綠／都比你大「同色輸」紅／有大有小或一樣大「同色」灰
  //   封色那一手被封的那一色：不管開哪張都寫「封住」灰（M1）
  function wordOf(sel, b, seal) {
    if (seal && b.a === seal) return { t: UI7.seal, k: 'z' };
    if (!sel) return null;
    if (sel.i === 'ace' && view().apex) return null;   // 王牌是輔助牌（不比星）：打開它不寫詞
    const x = sel.attr, act = sel.i === 'ace' ? { ace: true } : { i: sel.i, attr: x };
    const L = backLook(act, b); if (!L.of) return null;
    const allG = L.good === L.of, allB = L.bad === L.of;
    if (BEATS[x] === b.a) return allG ? { t: UI7.hit.replace('{n}', L.minE), k: 'g', L } : allB ? { t: UI7.miss, k: 'r', L } : { t: UI7.maybe, k: 'z', L };
    if (BEATS[b.a] === x) return L.bad > 0 ? { t: UI7.lose, k: 'r', L } : { t: UI7.hold, k: allG ? 'g' : 'z', L };
    return allG ? { t: UI7.sameWin, k: 'g', L } : allB ? { t: UI7.sameLose, k: 'r', L } : { t: UI7.same, k: 'z', L };
  }
  // 色背：o.list 沒給＝真的 view().eBacks；o.words＝[字…] 蓋掉算出來的；o.cut＝{a}（開場被拿掉的那張，最右邊 26px 虛線框）；
  //   o.seal 沒給＝真的 view().eSeal；o.point＝老闆那句還在（三張外面一圈亮金框）；o.wordTop＝詞放方塊正下方（對照用，主案放封套最下面）
  //   三欄固定（B3）：欄寬＝floor((格寬 − 6 − 2×3 − 拿掉那一條) / 3)、欄高＝格高 − 12；手上不到三張＝從最右邊開始虛線空框，位置每一手不動。
  function backs(o) {
    o = o || {};
    const el = document.querySelector('.dl-t .slot.e'); if (!el) return null;
    const v = view(), list = (o.list || v.eBacks || []).slice(0, 3), sel = o.sel === undefined ? openSel() : o.sel, seal = o.seal === undefined ? (v.eSeal || null) : o.seal;
    const bx = el.getBoundingClientRect(), scv = bx.width, gap = 3, pad = 3, cutW = o.cut ? 26 : 0;
    const s = Math.floor((scv - pad * 2 - gap * 2 - (cutW ? cutW + gap : 0)) / 3), colH = Math.round(bx.height) - 12;
    el.className = 'slot e pre v7b';
    const words = [];
    const one = (b, k) => {
      const w = o.words ? (o.words[k] ? { t: o.words[k][0], k: o.words[k][1] || 'z' } : null) : wordOf(sel, b, seal);
      words.push(w ? { t: w.t, k: w.k, L: w.L || null } : null);
      const sealed = !!seal && b.a === seal;
      return `<span class="bk${b.ace ? ' ace' : ''}${sealed ? ' seal' : ''}" data-a="${b.a}" style="--bc:${COL[b.a]}"><span class="sq">${b.ace ? `<span class="at">${UI7.aceTag}</span>` : ''}<span class="nm">${ZH[b.a]}</span></span>${sealed ? '<span class="sl"></span>' : ''}<span class="wd ${w ? w.k : ''}">${w ? esc(w.t) : ''}</span></span>`;
    };
    const none = '<span class="bk none" aria-hidden="true"></span>';
    const cut = o.cut ? `<span class="bk cut" data-a="${o.cut.a}" style="--bc2:${COL2[o.cut.a]}"><span class="nm">${ZH[o.cut.a]}</span><span class="wd">${UI7.cut}</span></span>` : '';
    const lab = UI7.backs[list.length] || '';
    const aria = '他手上：' + list.map(b => (b.ace ? UI7.aceTag : '') + ZH[b.a] + (seal && b.a === seal ? '（' + UI7.seal + '）' : '')).join('、');
    const fz = [s >= 50 ? 14 : s >= 44 ? 13 : s >= 34 ? 12 : 11, s >= 44 ? 13 : s >= 38 ? 12 : 11];
    el.innerHTML = `<span class="v7bk${s < 38 ? ' tight' : ''}${o.point ? ' pt' : ''}${o.wordTop ? ' wt' : ''}" role="group" aria-label="${aria}" style="--bks:${s}px;--bkh:${colH}px;--bkg:${gap}px;--bkf:${fz[0]}px;--bwf:${fz[1]}px">${list.map(one).join('')}${none.repeat(Math.max(0, 3 - list.length))}${cut}</span>`
      + (o.stamp ? `<span class="v7st">${esc(o.stamp)}</span>` : '')
      + `<div class="who">他・<span class="z">${lab}</span></div>`;
    return { s, colH, n: list.length, seal, aria, words };
  }
  // 對決畫面收掉的東西（稱號、品底、頻率圓點、相剋說明那行）
  function strip() { const r = root(); if (r) r.classList.add('v7'); const nm = r && r.querySelector('.dl-e .nmrow'); if (nm) nm.classList.remove('tight', 'tight2'); }
  // 手牌小標。o.style 'full'（預設：兩行，全名＋星）｜'one'（單行「經 5」對照用）；o.worn＝{i:n}、o.almost＝[i]、o.pressed＝[i]、o.star＝{i:n}（改寫星數，畫 6 星用）
  function visSide(t) {   // 這張露出來的是左上角還是右上角（被別張蓋住就換邊）
    const b = t.getBoundingClientRect(), hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && t.contains(e)); };
    if (hit(b.left + 6, b.top + 8)) return 'l';
    if (hit(b.right - 6, b.top + 8)) return 'r';
    return 'l';
  }
  // 手牌小標＋休息籤。聽膩（c.worn）、快膩（c.ear === 1）、壓過（c.pressed）預設讀真的 view().hand[i]；o.worn／o.almost／o.pressed 可以蓋。
  //   休息籤（M8）：露出的寬 ≥36px＝貼封面下緣的橫籤「休息 n」（露出的寬×16px）；不到 36px（六張手牌）退回兩行小籤。o.restTag 'two'＝強制兩行（對照用）。
  function chips(o) {
    o = o || {};
    const v = view(), rest = o.rest || v.rest || [];
    document.querySelectorAll('.dl-p .tile .v7c, .dl-p .tile .v7r').forEach(e => e.remove());
    const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace' && !t.classList.contains('gone'));
    const sides = tiles.map(visSide);   // 先量完再加（加了之後 elementFromPoint 會點到小標）
    const xs = tiles.map(t => t.getBoundingClientRect().left), gaps = xs.slice(1).map((x, k) => x - xs[k]).filter(d => d > 1);
    const dx = gaps.length ? Math.round(Math.min.apply(null, gaps) * 10) / 10 : 0;   // 每張露出的寬
    tiles.forEach((t, k) => {
      const i = +t.dataset.i, c = v.hand[i]; if (!c) return;
      const a = (o.attr && o.attr[i]) || topAttr(c), n = (o.star && o.star[i]) || c[a], side = sides[k] === 'r' ? ' r' : '';
      const wn = (o.worn && o.worn[i]) || (c.worn | 0), al = (o.almost && o.almost.includes(i)) || (!wn && c.ear === 1), pz = (o.pressed && o.pressed.includes(i)) || !!c.pressed;
      const el = document.createElement('span');
      if (o.style === 'one') { el.className = 'v7c one' + side; el.style.setProperty('--bc', COL[a]); el.innerHTML = `${ZH1[a]}<b>${n}</b>`; }
      else {
        el.className = 'v7c' + side; el.style.setProperty('--bc', COL[a]);
        el.innerHTML = `<span class="a">${ZH[a]}</span><span class="n${n >= 6 ? ' s6' : ''}">${n}${wn ? `<i class="w">−${wn}</i>` : ''}${al ? '<i class="al"></i>' : ''}</span>${pz ? '<span class="pz in">壓</span>' : ''}`;
      }
      el.setAttribute('aria-hidden', 'true');
      t.appendChild(el);
      const r = rest[i] | 0;
      t.classList.toggle('v7rest', r > 0);
      if (r > 0) {
        const g = document.createElement('span'), wide = o.restTag !== 'two' && dx >= 36;
        if (wide) { g.className = 'v7r h' + side; g.style.width = Math.floor(dx) + 'px'; g.innerHTML = `${UI7.restTag}<b>${r}</b>`; }
        else { g.className = 'v7r' + side; g.innerHTML = `<span class="a">${UI7.restTag}</span><span class="n">${r}</span>`; }
        g.setAttribute('aria-hidden', 'true');
        t.appendChild(g);
        t.setAttribute('aria-label', (c.album || c.id) + '，' + '休息 {n} 手'.replace('{n}', r));
      }
    });
    return { n: tiles.length, dx };
  }
  // 揭曉停住時手牌位置不動（M7）：handSnap＝這一手還沒打開牌時把每張的位置記下來；handHold＝丟出去之後照記下來的位置擺回去，
  //   丟出去的那張原地留位（.v7out：visibility:hidden、照算張數）。實作＝layoutHand 不濾掉 .v7out。
  function handSnap() {
    window.__v7hand = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => !t.classList.contains('gone')).map(t => ({ i: t.dataset.i, tf: t.style.transform, w: t.style.width, h: t.style.height, z: t.style.zIndex }));
    return window.__v7hand.length;
  }
  function handHold() {
    const snap = window.__v7hand || [], hand = document.querySelector('.dl-p .hand'); if (hand) hand.classList.add('noanim');
    let out = null;
    document.querySelectorAll('.dl-p .tiles .tile').forEach(t => {
      const p = snap.find(x => x.i === t.dataset.i); if (!p) return;
      t.style.transform = p.tf; t.style.width = p.w; t.style.height = p.h; t.style.zIndex = p.z; t.classList.remove('up');
      if (t.classList.contains('gone')) { t.classList.add('v7out'); out = t.dataset.i; }
    });
    return out;
  }
  // 點他名字跳的小框。r2：往上開（蓋在舞台橫條下半，不蓋色背）：色背改成填滿整格的封套之後，往下開會蓋掉屬性色方塊上的全名。
  //   掛在 body（position:fixed）：舞台橫條不在 .dl 裡面。實作時掛在舞台與對決共同的上層。
  function namePop(lines) {
    const r = root(), nm = r.querySelector('.dl-e .nm'), b = nm.getBoundingClientRect();
    document.querySelectorAll('.v7np').forEach(e => e.remove());
    const p = document.createElement('div'); p.className = 'v7np up'; p.setAttribute('role', 'status');
    p.innerHTML = lines.join('<br>');
    p.style.bottom = (innerHeight - b.top + 7) + 'px';
    document.body.appendChild(p);
    const pr = p.getBoundingClientRect(); return { x: pr.left, y: pr.top, w: pr.width, h: pr.height };
  }
  // 王牌能力框（輔助牌）：左緣對齊你那格、不蓋他那格的色背（現行 230 寬會蓋掉右邊兩張）
  function aceBox() {
    const b = document.querySelector('.dl .apx-box'), sp = document.querySelector('.dl-t .slot.p'), r = root(); if (!b || !sp || !r) return null;
    const rr = r.getBoundingClientRect(), ps = sp.getBoundingClientRect(), bot = b.getBoundingClientRect().bottom;
    b.classList.add('v7n');
    b.style.left = (ps.left - rr.left) + 'px'; b.style.right = 'auto'; b.style.width = (rr.right - 12 - ps.left) + 'px'; b.style.maxWidth = 'none';
    const h = b.getBoundingClientRect().height; b.style.top = (bot - rr.top - h) + 'px';   // 下緣不動（貼著王牌格上方）、往上長
    const nb = b.getBoundingClientRect(); return { x: nb.left, y: nb.top, w: nb.width, h: nb.height };
  }
  // 他還有 n 張（條與字）：total 格、亮 n 格
  function pile(a) {
    const n = a[0], total = a[1];
    const b = document.querySelector('.dl-e .pile .bars'), t = document.querySelector('.dl-e .pile small'); if (!b) return;
    b.innerHTML = Array.from({ length: total }, (_, k) => `<i${k < n ? '' : ' class="x"'}></i>`).join('');
    if (t) t.textContent = `他還有 ${n} 張`;
  }
  // 星數那一排改成「這一趟你手上那個版本」（真的 E.v7Card：包包裡的＝run.plus 的 keep 項；獎勵候選＝run.pending.kept）；6 星那軸實心
  function starsFix(sel) {
    const r = window.__lab.run, out = [];
    document.querySelectorAll((sel || '') + ' [data-cid]').forEach(el => {
      const box = el.classList.contains('lb-ct') || el.classList.contains('lt-c') ? el : el.closest('.lb-ct, .lt-c'); if (!box) return;
      const st = box.querySelector('.stars'); if (!st || st.dataset.v7) return;
      const id = box.dataset.cid || el.dataset.cid, c = E.v7Card(C, r, id); if (!c || c.tier) return;
      st.dataset.v7 = '1';
      st.querySelectorAll('b').forEach(b => { const a = ATTRS.find(x => b.classList.contains(x)); if (!a) return; const i = b.querySelector('i'); b.textContent = ''; if (i) b.appendChild(i); b.appendChild(document.createTextNode(c[a])); b.classList.toggle('s6', c[a] >= 6); });
      if (ATTRS.some(a => c[a] >= 6)) out.push(id);
    });
    return out;
  }
  // 結果框改字（真的結果框、真的數字；只換句子）。o.l1＝第一行的句段陣列、o.l3、o.enc＝翻面那行金字
  function callout(o) {
    const c = document.querySelector('.dl-t .callout'); if (!c) return false;
    const seg = a => a.map(x => `<span class="sg">${esc(x)}</span>`).join('');
    if (o.l1) c.querySelector('.l1').innerHTML = seg(o.l1);
    if (o.l3 !== undefined) { const l3 = c.querySelector('.l3'); l3.innerHTML = o.l3 ? seg([].concat(o.l3)) : ''; l3.hidden = !o.l3; }
    if (o.enc) { const l2 = c.querySelector('.l2'); let nt = l2.querySelector('.nt'); if (!nt) { nt = document.createElement('span'); nt.className = 'nt'; l2.appendChild(nt); } nt.insertAdjacentHTML('beforeend', `<span class="ns f1 enc">${esc(o.enc)}</span>`); l2.classList.add('wrap'); }
    c.classList.remove('v7x', 'v7x1');
    let r = place(); if (!r) return r;
    r.over0 = r.over;
    if (r.over > 4) { c.classList.add('v7x1'); r = Object.assign(place(), { over0: r.over0, one: true }); }   // 先把補充句（配件、品味、底氣）壓成一行、尾端省略（N10）
    if (r.over > 4) { c.classList.remove('v7x1'); c.classList.add('v7x'); r = Object.assign(place(), { over0: r.over0, cut: true }); }   // 還是放不下才整行收；翻面的金字與第三行留著，紀錄裡照寫
    if (o.forceCut) { c.classList.remove('v7x1'); c.classList.add('v7x'); r = Object.assign(place(), { over0: r.over0, cut: true }); }
    const nt = c.querySelector('.l2 .nt');
    if (nt) { const full = [...nt.querySelectorAll('.ns:not(.enc)')].map(x => x.textContent).join(''); r.notes = full; r.ntClip = nt.scrollWidth > nt.clientWidth + 1; }
    return r;
  }
  // 結果框換了字以後照 duel.js placeCallout 的算法重新擺一次（放不下：先往上挪到封面下緣，再不夠收行距 .tight）
  function place() {
    const c = document.querySelector('.dl-t .callout'), tb = document.querySelector('.dl-t'); if (!c || !tb) return null;
    c.style.marginTop = ''; c.classList.remove('tight');
    const avail = tb.clientHeight - 2 - c.offsetTop, up = (parseFloat(getComputedStyle(tb).getPropertyValue('--lab')) || 19) + 4;
    let h = c.offsetHeight;
    if (h - avail > up) { c.classList.add('tight'); h = c.offsetHeight; }
    if (h > avail) c.style.marginTop = -Math.min(h - avail, up) + 'px';
    return { h, avail, up, over: Math.max(0, Math.round(h - avail - up)), tight: c.classList.contains('tight') };
  }
  // 大場面的章（r2，M4）：掛在牌桌那一層（不是結果框裡面：框的層級比封面下那行字低），位置＝結果框左下角、跟「點一下繼續」同一行。
  //   14px 粗體、20px 高、轉 −2°。量到的問題：第三行是 14 個字那一句時，章會壓到它（375：57×11px；390：37×11px）——
  //   所以：(1) 沒碰到第三行＝留在框裡（下緣離框底 2px）；(2) 碰到＝往下滑到章的上緣貼著第三行的下緣（章壓在框的下框線上、往外掛幾 px）；
  //   (3) 滑下去以後會碰到「你」那一列（375×548 最擠那一種：第三行下緣到「你」那一列上緣只有 18px）＝章改成不轉、行高 14（17px 高）。
  function bigTag(t) {
    const c = document.querySelector('.dl-t .callout'), tb = document.querySelector('.dl-t'); if (!c || !tb) return;
    tb.querySelectorAll('.v7big').forEach(e => e.remove());
    const b = document.createElement('span'); b.className = 'v7big'; b.textContent = t; tb.appendChild(b);
    const cr = c.getBoundingClientRect(), tr = tb.getBoundingClientRect();
    const tw = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    const l3 = c.querySelector('.l3'), l3r = l3 && (l3.textContent || '').trim() ? tw(l3) : null;
    const row = [...document.querySelectorAll('.dl-p .nmrow > b, .dl-p .nmrow .relics > *, .dl-p .nmrow .st > *')].map(e => e.getBoundingClientRect()).filter(r => r.width);
    const rowTop = row.length ? Math.min(...row.map(r => r.top)) : Infinity;
    b.style.left = (cr.left - tr.left + 5) + 'px';
    const put = () => {
      b.style.top = (cr.bottom - tr.top - b.offsetHeight - 2) + 'px';
      let br = b.getBoundingClientRect(), mode = 'in';
      if (l3r && br.right > l3r.left + 0.5 && br.left < l3r.right - 0.5 && br.top < l3r.bottom) { b.style.top = (parseFloat(b.style.top) + (l3r.bottom - br.top)) + 'px'; br = b.getBoundingClientRect(); mode = 'down'; }
      return { mode, low: br.bottom > rowTop };
    };
    let r = put();
    if (r.low) { b.classList.add('s'); r = Object.assign(put(), { small: true }); }
    return r;
  }
  // 章有沒有蓋到結果框裡的字、有沒有跑出牌桌（M4 的量法：章的框跟每一行字實際的範圍相交幾 px）
  function tagCheck() {
    const b = document.querySelector('.dl-t .v7big'), c = document.querySelector('.dl-t .callout'), tb = document.querySelector('.dl-t'); if (!b || !c) return null;
    const br = b.getBoundingClientRect(), cr = c.getBoundingClientRect(), tr = tb.getBoundingClientRect(), hit = [];
    const tw = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    c.querySelectorAll('.l1, .l2 .v, .l2 .nt .ns, .l3, .l4').forEach(e => { if (!(e.textContent || '').trim() || getComputedStyle(e).display === 'none') return; const r = tw(e), ox = Math.min(br.right, r.right) - Math.max(br.left, r.left), oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top); if (ox > 0.5 && oy > 0.5) hit.push((e.className || '').split(' ')[0] + ' ' + Math.round(ox) + '×' + Math.round(oy)); });
    const l3 = c.querySelector('.l3'), l3r = l3 && (l3.textContent || '').trim() ? tw(l3) : null;
    const row = [...document.querySelectorAll('.dl-p .nmrow > b, .dl-p .nmrow .relics > *, .dl-p .nmrow .st > *')].map(e => e.getBoundingClientRect()).filter(r => r.width);
    const rowTop = row.length ? Math.min(...row.map(r => r.top)) : null;
    return { tag: [Math.round(br.left * 10) / 10, Math.round(br.top * 10) / 10, Math.round(br.width * 10) / 10, Math.round(br.height * 10) / 10], fs: getComputedStyle(b).fontSize, hit, l3gap: l3r ? Math.round((br.top - l3r.bottom) * 10) / 10 : null, rowGap: rowTop == null ? null : Math.round((rowTop - br.bottom) * 10) / 10, outBox: [Math.round((cr.left - br.left) * 10) / 10, Math.round((br.bottom - cr.bottom) * 10) / 10], outTable: Math.round((br.bottom - tr.bottom) * 10) / 10 };
  }
  // 老闆那句（舞台橫條的泡泡；真的 .ds-say）
  function say(text) {   // 老闆那句：真的舞台泡泡（stage.say('o')＝.ds-say.owner，奶油底金框；位置、寬度照現成的算）。客人自己的開場白先收掉（實作時排在它後面）
    const st = window.__lab.stage; if (!st || !st.say) return false;
    try { st.say('f', null); } catch (_) {}   // 客人的開場白先收（現成的做法：ui.js 收尾那句也是先 stg('say','f',null) 再讓老闆講）
    st.say('o', text, { tone: 'owner', ms: 60000 });
    document.querySelectorAll('.ds-say.owner').forEach(e => e.classList.add('v7s'));   // 只有這一句蓋過名牌（N6）
    return true;
  }
  // ---------- 來客畫面 ----------
  // 頭像下寫主打色（真的 E.roundGuests(run, C)[k].main）；上場列改成「這一輪上場」＋五張＋右端一個 44×34 的框：
  //   o.swap 'swap'（預設；換輪那一刻）＝「換」；'locked'（一輪中途，M10）＝灰字虛線框「已定」，點整列照舊開包包。
  //   底欄「櫃檯到貨」小籤（N2；o.counter false＝不亮。一趟裡第一次亮在第 7 位，N9）
  function night(o) {
    o = o || {};
    const r = window.__lab.run, gs = E.roundGuests(r, C), out = { main: [] };
    document.querySelectorAll('.lb-night .nc').forEach((nc, k) => {
      const g = gs[k]; if (!g || !g.main || nc.querySelector('.v7m')) return;
      const m = document.createElement('span'); m.className = 'v7m'; m.style.setProperty('--bc', COL[g.main]); m.textContent = '主打' + ZH[g.main];
      if (!nc.querySelector('.tl')) m.classList.add('solo'); (nc.querySelector('.tl') || nc.querySelector('.hd')).insertAdjacentElement('afterend', m); out.main.push(g.main);   // 稱號籤照留（疊在頭像下緣）、主打色接在它下面
    });
    const row = document.querySelector('.lb-lurow');
    if (row && !row.classList.contains('v7')) {
      const locked = o.swap === 'locked';
      row.classList.add('v7'); row.querySelector('.lk').textContent = '這一輪上場';
      row.insertAdjacentHTML('beforeend', locked ? '<span class="v7sw lk0" aria-hidden="true">已定</span>' : '<span class="v7sw" aria-hidden="true">換</span>');
      row.setAttribute('aria-label', '這一輪上場' + (locked ? '，這一輪已經定了' : '，點了可以換'));
      out.row = locked ? 'locked' : 'swap';
    }
    if (o.counter !== false) { const bl = document.querySelector('.lb-bagline'); if (bl && !bl.querySelector('.v7ct')) bl.insertAdjacentHTML('beforeend', '<button type="button" class="v7ct" aria-label="櫃檯到新貨了，去看看"><span>櫃檯到貨</span></button>'); if (bl) bl.classList.add('v7new'); }
    return out;
  }
  // 來客資料卡（點客人頭像開的那張）：a3 的一趟「常出：○○」那一行改讀 v7 的字「主打：○○」（N3；跟頭像下同一個詞）
  function guestCard() {
    let n = 0;
    document.querySelectorAll('.bl.ma').forEach(e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (/常出：/.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace('常出：', '主打：'); n++; } });
    return n;
  }
  // 來客畫面多了一行：照 ui.js SCREENS.night 的算法重新量面板要多高、叫鏡頭讓位（真的實作不用做這一步：畫面本來就是量完才叫鏡頭）
  function refit() {
    const box = document.querySelector('.lb-panel.night > .lb-screen') || document.querySelector('.lb-panel > .lb-screen'); if (!box) return null;
    const st = box.style, keep = [st.bottom, st.flex, st.height, st.maxHeight];
    st.bottom = 'auto'; st.flex = 'none'; st.height = 'auto'; st.maxHeight = 'none';
    const need = Math.max(170, Math.ceil(box.offsetHeight + 6));
    st.bottom = keep[0]; st.flex = keep[1]; st.height = keep[2]; st.maxHeight = keep[3];
    const stg = window.__lab.stage; if (!stg || !stg.camera) return need;
    return Promise.resolve(stg.camera('night', { ms: 0, screen: 'map', panelMin: need })).then(() => need, () => need);
  }
  // 上場面板頂排：客人頭像下的 8px 色點換成主打色全名
  function luHeads() {
    const r = window.__lab.run, gs = E.roundGuests(r, C).filter(g => !g.done);
    const dots = [...document.querySelectorAll('.lb-sheet.lineup .dt')]; let n = 0;
    dots.forEach((d, k) => { const g = gs[k]; if (!g || !g.main) return; const m = document.createElement('span'); m.className = 'v7m'; m.style.setProperty('--bc', COL[g.main]); m.textContent = ZH[g.main]; d.replaceWith(m); n++; });
    return n;
  }
  // 開局帶一件配件：把挑王牌那張面板換成這一張（ids＝上一趟的配件；圖示從底欄現成的拿）
  function carry(a) {
    const ids = a.ids; window.__v7icons = a.icons || [];
    const sh = document.querySelector('#panel > .lb-sheet'); if (!sh) return false;
    const icons = window.__v7icons || [];
    const V = (window.__lab.run || {}).v7, R = {}; ids.forEach(id => { R[id] = (E.relicInfo ? E.relicInfo(C, id, V) : null) || (C.relics || {})[id] || {}; });   // 名字、說明拿 v7 版（E.relicInfo；c4 沒開＝原本的字）
    sh.className = 'lb-sheet apxpick ship v7carry';
    sh.innerHTML = `<div class="hd"><h3>「上一趟的配件，挑一件帶著。」</h3></div><div class="lb-opts" role="listbox">`
      + ids.map((id, k) => `<button type="button" class="lb-relic static${k === 0 ? ' sel' : ''}" role="option" aria-selected="${k === 0}"><span class="pix">${icons[k] || ''}</span><span class="tx"><span class="nm">${esc((R[id] || {}).name || id)}</span><span class="ds">${esc((R[id] || {}).desc || '')}</span></span>${k === 0 ? '<span class="ck">✓</span>' : ''}</button>`).join('')
      + `</div><p class="note">沒挑的不會留著。</p><div class="foot"><button type="button" class="lb-btn pri big wide key">就帶這件</button></div>`;
    const rl = document.querySelector('.lb-bagline .rl'); if (rl) rl.style.visibility = 'hidden';   // 還沒挑：底欄先不畫配件
    return true;
  }
  // 配件圖示：從現成的配件面板抄（開著的時候叫）
  function grabIcons() { window.__v7icons = [...document.querySelectorAll('.lb-sheet.relics .lb-relic .pix')].map(e => e.innerHTML); return window.__v7icons.length; }
  // 挑王牌面板（現成的那一張）：v7 的一趟（a4）養成那行與翻面那行改照 E.aceGrowView(C,id,xp,run.v7)／E.v7AbilityOf(C,id,lv,run.v7)（M5）。
  //   現成的畫面叫的是不帶 run.v7 的那兩支，Lv1 會寫「下一級：學會翻面」；這裡把字換成帶 run.v7 算出來的（字的鍵都是現成的）。
  function acePick() {
    const r = window.__lab.run, sh = document.querySelector('#panel > .lb-sheet.apxpick'); if (!sh || !r) return null;
    const selEl = sh.querySelector('.apx-c.sel') || sh.querySelector('.apx-c'), id = selEl && selEl.dataset.cid; if (!id) return null;
    const XU = (C.assist && C.assist.ui) || {}, G = E.aceGrowView(C, id, 0, r.v7), A = E.v7AbilityOf(C, id, 1, r.v7);
    const lv = sh.querySelector('.apx-lv'), enc = sh.querySelector('.apx-enc'), before = { lv: lv && lv.textContent, enc: enc && enc.textContent };
    const t = G.max ? XU.lvMax : String(XU.lvLine || '').replace('{xp}', G.xp).replace('{next}', G.next).replace('{text}', G.nextKind === 'encN' ? String(XU.lvEncN || '').replace('{n}', G.nextN) : G.nextKind === 'encore' ? XU.lvEnc : (G.nextText || ''));
    if (lv) { const tn = [...lv.childNodes].reverse().find(n => n.nodeType === 3 && /立功|滿級/.test(n.nodeValue)); if (tn) tn.nodeValue = tn.nodeValue.replace(/(\s*)(立功|已滿級)[\s\S]*$/, '$1' + t); else { const pre = (lv.textContent || '').split('立功')[0]; lv.textContent = pre + t; } }   // 只換後半句，前面「王牌 Lv1」的粗體與間距照現成的
    if (enc && A && A.encore) { enc.textContent = E.encoreLine(C, A.encore); enc.hidden = false; }
    return { before, after: { lv: lv && lv.textContent, enc: enc && enc.textContent }, nextKind: G.nextKind };
  }
  // 規則卡補充（六行一字不動）：六行下面多一句色背的規則；上場那段換成 v7 的字＋休息那句；
  //   翻面那段（M5）：a4 的一趟 Lv1 就有翻面，照 ui.js encRuleHTML 的寫法但改叫 E.v7AbilityOf(…, run.v7)（現成的畫面叫舊的 E.abilityOf，Lv1 沒有這一段）。
  //   o.back＝色背那句用哪一版（預設主案；'alt'＝不撞「封套」的備案，M11）；o.rest＝'丟過'｜'放過'（N1；預設丟過）
  function rules(o) {
    o = typeof o === 'number' ? { n: o } : (o || {});
    const R = document.querySelector('.lb-rules'); if (!R) return false;
    const ol = R.querySelector('.rl'), n = o.n || 3;
    const back = o.back === 'alt' ? '他只出得了手上那三張寫的顏色，唬人也一樣。' : '他只出得了手上封套寫的那幾種，唬人也一樣。';
    ol.insertAdjacentHTML('afterend', `<p class="rrel rv7">${back}</p>`);
    const U = (C.v7 && C.v7.ui) || {}, lu = R.querySelector('.rrel.rlu');   // 上場那段：現成的 v7 版三句（C.v7.ui.wearRule＋luRule＋restRule；數字跟著 rest.n）
    const restRule = (o.rest === '放過' ? '上場五張：放過的那張休息 {n} 手。' : '上場五張：丟過的那張休息 {n} 手。').replace('{n}', n);
    if (lu) lu.textContent = (U.wearRule || '') + (U.luRule || '') + restRule;
    const r = window.__lab.run, EU = (C.encore && C.encore.ui) || {}, rel = [...R.querySelectorAll('p.rrel')].find(p => !p.classList.contains('rlu') && !p.classList.contains('rv7'));
    let enc = '';
    try { const id = E.apexAceId(r, C), A = id ? E.v7AbilityOf(C, id, ((r.aceLvs || {})[id] | 0) || 1, r.v7) : null; let t = A && A.encore ? E.encoreLine(C, A.encore) : ''; const nm = EU.name + '：'; if (t && EU.ruleHead && t.indexOf(nm) === 0) t = EU.ruleHead + '：' + t.slice(nm.length); enc = t ? t + (EU.ruleCarry || '') : ''; } catch (_) {}
    if (rel && enc && !rel.querySelector('.renc')) { const i = enc.indexOf('：'); rel.classList.add('wenc'); rel.insertAdjacentHTML('beforeend', `<span class="sp" aria-hidden="true">　</span><span class="renc"><b>${esc(enc.slice(0, i))}</b>${esc(enc.slice(i))}</span>`); }
    return { enc, lu: lu && lu.textContent, back };
  }
  // 試玩面板最上面多一段「v7」
  function tryV7(restN) {
    const p = document.querySelector('.lb-try'); if (!p) return false;
    const B = [['色背：直接開打', '他那格三張封套，寫他手上有哪幾種'], ['第 6 位：挑五張上場', '上場五張提前到第 2 輪，丟過的休息'], ['帶配件開打', '先挑一件上一趟的配件，再打第 1 位'], ['翻面：直接看一次', '這一手他想抓你，剋中就翻面'], ['v7 全關對照', '同一位客人，照舊規則打一場'], [`休息 ${restN} 手：按一下換 ${restN === 3 ? 2 : 3} 手`, '丟過的唱片休息幾手，換了再開打']];
    const h = '<p class="sec v7s">v7：讓對決更好玩</p>' + B.map((b, k) => `<button type="button" class="lb-btn two wide" data-t="v7_${k}">${esc(b[0])}<span class="sub">${esc(b[1])}</span></button>`).join('');
    (p.querySelector('.bg') || p.querySelector('.hd')).insertAdjacentHTML('afterend', h);
    p.scrollTop = 0;
    return true;
  }

  // 自我檢查：注入的每個東西——字級小於 11px、字被切、跑出畫面、被別的東西蓋住、文字比自己那一欄寬；可以點的東西小於 40px
  function audit() {
    const out = [], vw = innerWidth, vh = innerHeight;
    const SEL = '.v7bk .nm, .v7bk .wd, .v7bk .at, .v7c .a, .v7c .n, .v7c .pz, .v7c.one, .v7r .a, .v7r .n, .v7r.h, .v7m, .v7sw, .v7ct span, .v7np, .v7big, .v7st, .lb-sheet.v7carry h3, .lb-sheet.v7carry .nm, .lb-sheet.v7carry .ds, .lb-sheet.v7carry .note, .lb-sheet.v7carry .lb-btn, .rv7, .lb-try [data-t^=v7_], .lb-try [data-t^=v7_] .sub, .lb-try .v7s, .dl-e .pile small, .dl-t .slot.e .who';
    const tw = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    document.querySelectorAll(SEL).forEach(e => {
      const cs = getComputedStyle(e), b = e.getBoundingClientRect(), t = (e.textContent || '').trim(); if (!b.width || !b.height || cs.display === 'none') return;
      const id = (e.className && String(e.className).split(' ')[0] || e.tagName) + '「' + t.slice(0, 10) + '」', fs = parseFloat(cs.fontSize);
      if (t && fs < 11) out.push(id + ' 字級 ' + fs);
      if (b.left < -0.5 || b.right > vw + 0.5 || b.top < -0.5 || b.bottom > vh + 0.5) out.push(id + ' 跑出畫面 ' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(','));
      if (t) { const r = tw(e); if (r.width > b.width + 1.5) out.push(id + ' 字比框寬 ' + Math.round(r.width) + '>' + Math.round(b.width)); if (r.height > b.height + 3 && cs.overflow !== 'visible') out.push(id + ' 字比框高'); }
      if (t && b.top >= 0 && b.bottom <= vh) {   // 被蓋住：那個位置最上面的東西要是它自己（手牌上的記號不收點擊，改看最上面那張牌是不是它那張）
        const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, b.left + b.width / 2)), Math.min(vh - 1, Math.max(0, b.top + b.height / 2)));
        const tile = e.closest('.tile');
        const sh = top && top.closest('.lb-sheet');   // 開著的面板蓋住後面那一頁的東西＝正常（面板自己的東西照查）
        const ok = !top || e === top || e.contains(top) || top.contains(e) || (tile ? top.closest('.tile') === tile : false) || !!top.closest('.v7big, .v7np, .v7st') || (sh && !sh.contains(e));
        if (!ok) out.push(id + ' 被蓋住（' + (String(top.className || top.tagName)).slice(0, 20) + '）');
      }
    });
    // 色背底下的詞彼此不能碰到
    const ws = [...document.querySelectorAll('.slot.e.v7b .v7bk .wd')].filter(e => e.textContent.trim()).map(e => tw(e));
    for (let k = 1; k < ws.length; k++) if (ws[k].left < ws[k - 1].right + 2) out.push('色背的詞相鄰不到 2px：' + Math.round(ws[k].left - ws[k - 1].right));
    // 點擊區
    // 色背每一欄都要在他那格裡面（B3：三欄固定、填滿整格）
    const se = document.querySelector('.slot.e.v7b');
    if (se) { const sb = se.getBoundingClientRect(); se.querySelectorAll('.v7bk .bk').forEach((e, k) => { const b = e.getBoundingClientRect(); if (b.left < sb.left - 0.5 || b.right > sb.right + 0.5 || b.top < sb.top - 0.5 || b.bottom > sb.bottom + 0.5) out.push('色背第 ' + (k + 1) + ' 欄跑出他那格'); }); }
    const taps = { '「換」那一列': '.lb-lurow.v7', '櫃檯到貨': '.lb-bagline .v7ct', '帶配件的一列': '.lb-sheet.v7carry .lb-relic', '就帶這件': '.lb-sheet.v7carry .lb-btn', '試玩鈕': '.lb-try [data-t^=v7_]' }, tp = {};
    for (const k in taps) document.querySelectorAll(taps[k]).forEach(e => { const b = e.getBoundingClientRect(); if (!b.width) return; tp[k] = [Math.round(b.width), Math.round(b.height)]; if (Math.min(b.width, b.height) < 40) out.push(k + ' 點擊區 ' + Math.round(b.width) + '×' + Math.round(b.height)); });
    return { issues: out, taps: tp };
  }
  // 色背面積佔他那格的比例（B3 的量法：封套欄的面積 ÷ 他那格的面積；另外回屬性色方塊自己的比例）
  function backArea() {
    const se = document.querySelector('.slot.e.v7b'); if (!se) return null;
    const sb = se.getBoundingClientRect(), A = sb.width * sb.height; let col = 0, sq = 0, none = 0;
    se.querySelectorAll('.v7bk .bk').forEach(e => { const b = e.getBoundingClientRect(); if (e.classList.contains('none')) none += b.width * b.height; else col += b.width * b.height; });
    se.querySelectorAll('.v7bk .bk .sq').forEach(e => { const b = e.getBoundingClientRect(); sq += b.width * b.height; });
    const pc = x => Math.round(x / A * 1000) / 10;
    return { slot: [Math.round(sb.width), Math.round(sb.height)], sleeves: pc(col), empties: pc(none), squares: pc(sq), xs: [...se.querySelectorAll('.v7bk .bk')].map(e => Math.round(e.getBoundingClientRect().left * 10) / 10) };
  }
  window.V7M = { audit, night, guestCard, refit, luHeads, carry, grabIcons, acePick, rules, tryV7, bigTag, backs, backLook, backArea, strip, chips, handSnap, handHold, namePop, callout, tagCheck, say, aceBox, pile, starsFix, openSel, wordOf, UI7, ZH, COL };
}

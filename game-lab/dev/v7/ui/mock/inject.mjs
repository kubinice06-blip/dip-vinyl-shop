// v7 畫面設計稿：注入到真的頁面裡的假畫面（page.evaluate(install) → window.V7M）。不改任何遊戲檔。
//   class 名＝PLAN.md 建議實作時用的名字；數字（保底、休息手數、色背）盡量從真的引擎讀（E.hitFloor、view().eBacks、view().rest），
//   引擎還沒有的（開局帶配件、他開場少一張的那張、翻面示範…）才寫死在 shots.mjs 的參數裡。
export const CSS = `
/* ---- 色背（他那格，取代「？」封套） ---- */
.dl .slot.e.v7b{background:#1c1a18;display:flex;flex-direction:column;align-items:center;justify-content:center}
.dl .slot.e.v7b .v7bk{display:flex;justify-content:center;gap:var(--bkg,3px)}
.dl .v7bk .bk{position:relative;flex:none;width:var(--bks);text-align:center}
.dl .v7bk .bk .sq{position:relative;display:block;width:var(--bks);height:var(--bks);background:var(--bc);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34);overflow:hidden}
.dl .v7bk .bk .sq::before{content:'';position:absolute;right:calc(var(--bks) * -.3);top:calc(var(--bks) * -.3);width:calc(var(--bks) * .7);height:calc(var(--bks) * .7);border-radius:50%;background:rgba(0,0,0,.2)}
.dl .v7bk .bk .nm{position:absolute;left:0;right:0;bottom:calc(var(--bks) * .14);font:700 var(--bkf,12px)/1.15 var(--dl-zh);color:#fff;letter-spacing:.04em;white-space:nowrap}
.dl .v7bk .bk.ace .sq{box-shadow:inset 0 0 0 2px #f0c75e}
.dl .v7bk .bk .at{position:absolute;left:0;top:0;background:#f0c75e;color:#111;font:700 11px/14px var(--dl-zh);padding:0 3px;letter-spacing:.04em}
.dl .v7bk .bk .wd{display:block;height:17px;margin-top:3px;font:700 var(--bwf,12px)/17px var(--dl-zh);white-space:nowrap;color:#c9c9c9}
.dl .v7bk .bk .wd.g{color:#74e08d}.dl .v7bk .bk .wd.r{color:#ff9087}
.dl .v7bk.tight .bk .wd{letter-spacing:0}
.dl .v7bk .bk.cut{width:26px}
.dl .v7bk .bk.cut .sq{width:26px;background:none;box-shadow:none;border:1px dashed #9a9a9a}
.dl .v7bk .bk.cut .nm,.dl .v7bk .bk.cut .wd{font-size:11px;letter-spacing:0}
.dl .v7bk .bk.cut .sq::before{display:none}
.dl .v7bk .bk.cut .nm{color:#b5b5b5;text-decoration:line-through}
.dl .slot.e.v7b .who .z{color:#444}
/* 收：他那一列的稱號籤、品底小籤；提示框的頻率圓點；相剋說明那行 */
.dl.v7 .dl-e .ttl,.dl.v7 .dl-e .st,.dl.v7 .dl-t .hint .tn,.dl.v7 .dl-t .trileg{display:none !important}
.dl.v7 .dl-e .pile small{font-size:11px}   /* 現行 10px；v7 收掉稱號與品底之後這幾個字會一直在，放大到 11 */
.dl.v7 .dl-e .nm::after{content:'▾';font:400 11px/1 var(--dl-zh);color:#8a8a8a;margin-left:2px;vertical-align:2px}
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
/* 聽膩的斜紋、左上紅字、黃點：v7 開著時收進小標 */
.dl.v7 .tile .sk,.dl.v7 .tile .wn,.dl.v7 .tile > .cvw > .al,.dl.v7 .tile .pz:not(.in){display:none !important}
/* ---- 休息中的牌：原位、變淡、灰籤 ---- */
.dl .tile.v7rest{background:#fff}
.dl .tile.v7rest .cv{opacity:.4;-webkit-filter:grayscale(.75);filter:grayscale(.75)}
.dl .tile.v7rest .v7c{opacity:.6}
.dl .tile .v7r{position:absolute;left:0;bottom:0;z-index:2;width:24px;pointer-events:none;text-align:center;box-shadow:0 0 0 1px #fff}
.dl .tile .v7r.r{left:auto;right:0}
.dl .tile .v7r .a{display:block;font:700 11px/14px var(--dl-zh);color:#fff;background:#5c5c5c}
.dl .tile .v7r .n{display:block;height:15px;background:#fff;color:#444;font:900 14px/15px var(--dl-mono)}
/* ---- 他名字的小框（稱號、品味、底氣收進來） ---- */
.dl .v7np{position:absolute;z-index:9;left:10px;max-width:calc(100% - 20px);background:#111;color:#fff;font:700 12px/17px var(--dl-zh);padding:4px 9px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.3)}
.dl .v7np b{color:#f0c75e;font-weight:700}
.dl .v7np::before{content:'';position:absolute;left:18px;top:-5px;border:5px solid transparent;border-top:0;border-bottom-color:#111}
/* ---- 大場面的章（一手最多一個）：疊在停住的結果框右上角，不擋「點一下繼續」 ---- */
.dl .dl-t .v7big{position:absolute;z-index:8;font:900 12px/15px var(--dl-zh);letter-spacing:.1em;color:#c11628;background:#fff;border:1.5px solid #c11628;padding:0 3px 0 5px;white-space:nowrap;pointer-events:none}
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
.ds-say.owner{z-index:7 !important}
.dl .callout.v7x .l2 .nt .ns:not(.enc){display:none}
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

/* ---- 色背的另一種排法（對照用，不是主案）：三條橫的，字在右邊 ---- */
.dl .slot.e.v7b.rows{display:block;background:#1c1a18}
.dl .slot.e.v7b.rows .v7bk{flex-direction:column;gap:3px;height:100%;padding:3px;box-sizing:border-box}
.dl .slot.e.v7b.rows .bk{width:auto;flex:1 1 0;display:flex;align-items:center;background:var(--bc);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34);padding:0 6px 0 8px;min-height:0}
.dl .slot.e.v7b.rows .bk.ace{box-shadow:inset 0 0 0 2px #f0c75e}
.dl .slot.e.v7b.rows .bk .sq{all:unset;display:flex;align-items:center;gap:5px}
.dl .slot.e.v7b.rows .bk .sq::before{display:none}
.dl .slot.e.v7b.rows .bk .nm{position:static;font:700 var(--bkf,14px)/1 var(--dl-zh);color:#fff}
.dl .slot.e.v7b.rows .bk .at{position:static;order:2;font:700 11px/15px var(--dl-zh)}
.dl .slot.e.v7b.rows .bk .wd{margin:0 0 0 auto;height:auto;padding:0 5px;font:700 var(--bwf,13px)/20px var(--dl-zh);background:#fff;color:#444}
.dl .slot.e.v7b.rows .bk .wd:empty{display:none}
.dl .slot.e.v7b.rows .bk .wd.g{color:#1b7a3a}.dl .slot.e.v7b.rows .bk .wd.r{color:#c11628}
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
  const UI7 = {   // 新字（PLAN.md 的 C.v7.ui.* 鍵；實作時搬進 content.js）
    backs: { 3: '手上三張', 2: '手上兩張', 1: '最後一張', 4: '手上四張' },
    hit: '剋 {n}', miss: '剋不動', maybe: '不一定', lose: '被剋', same: '同色',
    restTag: '休息', cut: '拿掉', aceTag: '王牌'
  };
  // 打開那張（屬性鈕最大那顆＝主打色）
  function openSel() { const b = document.querySelector('.dl-p .pop .ab.top'); if (!b) return null; return { i: b.dataset.i === 'ace' ? 'ace' : +b.dataset.i, attr: b.dataset.a }; }
  // 每張色背底下的詞（真的 E.hitFloor；「被剋」那一側引擎還沒有保底接口，先照顏色寫）
  function wordOf(sel, b) {
    if (!sel) return null;
    if (sel.i === 'ace' && view().apex) return null;   // 王牌是輔助牌（不比星）：打開它不寫詞
    const x = sel.attr;
    if (x === b.a) return { t: UI7.same, k: 'z' };
    if (BEATS[b.a] === x) return { t: UI7.lose, k: 'r' };
    const act = sel.i === 'ace' ? { ace: true } : { i: sel.i, attr: x };
    const d = E.hitFloor(raw(), act, { a: b.a, ace: !!b.ace }, { detail: true });
    if (d && d.sure) return { t: UI7.hit.replace('{n}', d.n), k: 'g' };
    if (d && d.hit > 0) return { t: UI7.maybe, k: 'z' };
    return { t: UI7.miss, k: 'z' };
  }
  // 色背：o.list 沒給＝真的 view().eBacks；o.words＝[字…] 蓋掉算出來的；o.cut＝{a}（開場被拿掉的那張，畫成虛線框）；o.stamp＝右上的章
  function backs(o) {
    o = o || {};
    const el = document.querySelector('.dl-t .slot.e'); if (!el) return null;
    const v = view(), list = o.list || v.eBacks || [], sel = o.sel === undefined ? openSel() : o.sel;
    // 被拿掉的那張（碳纖維刷）不佔一整欄：固定 26px 寬的虛線框，三張真的色背照舊平分剩下的寬（375×548：35px；不然四欄各 32px，底下三個字的詞會黏在一起）
    const scv = el.getBoundingClientRect().width, cols = Math.max(3, list.length), gap = 3, pad = 3, cutW = o.cut ? 26 : 0;
    const s = Math.floor((scv - pad * 2 - gap * (cols - 1) - (cutW ? cutW + gap : 0)) / cols);
    el.className = 'slot e pre v7b' + (o.layout === 'rows' ? ' rows' : '');
    const one = (b, k) => {
      const w = o.words ? (o.words[k] ? { t: o.words[k][0], k: o.words[k][1] || 'z' } : null) : wordOf(sel, b);
      return `<span class="bk${b.ace ? ' ace' : ''}" data-a="${b.a}" style="--bc:${COL[b.a]}"><span class="sq">${b.ace ? `<span class="at">${UI7.aceTag}</span>` : ''}<span class="nm">${ZH[b.a]}</span></span><span class="wd ${w ? w.k : ''}">${w ? esc(w.t) : ''}</span></span>`;
    };
    const cut = o.cut ? `<span class="bk cut" data-a="${o.cut.a}"><span class="sq"><span class="nm">${ZH[o.cut.a]}</span></span><span class="wd">${UI7.cut}</span></span>` : '';
    const lab = UI7.backs[list.length] || '';
    const fz = o.layout === 'rows' ? [scv >= 150 ? 16 : 14, scv >= 150 ? 14 : 13] : [s >= 50 ? 14 : s >= 44 ? 13 : s >= 34 ? 12 : 11, s >= 44 ? 13 : s >= 38 ? 12 : 11];
    el.innerHTML = `<span class="v7bk${s < 38 ? ' tight' : ''}" role="group" aria-label="他${lab}" style="--bks:${s}px;--bkg:${gap}px;--bkf:${fz[0]}px;--bwf:${fz[1]}px">${list.map(one).join('')}${cut}</span>`
      + (o.stamp ? `<span class="v7st">${esc(o.stamp)}</span>` : '')
      + `<div class="who">他・<span class="z">${lab}</span></div>`;
    return { s, n: list.length };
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
  function chips(o) {
    o = o || {};
    const v = view(), rest = o.rest || v.rest || [];
    document.querySelectorAll('.dl-p .tile .v7c, .dl-p .tile .v7r').forEach(e => e.remove());
    const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace' && !t.classList.contains('gone'));
    const sides = tiles.map(visSide);   // 先量完再加（加了之後 elementFromPoint 會點到小標）
    tiles.forEach((t, k) => {
      const i = +t.dataset.i, c = v.hand[i]; if (!c) return;
      const a = (o.attr && o.attr[i]) || topAttr(c), n = (o.star && o.star[i]) || c[a], side = sides[k] === 'r' ? ' r' : '';
      const wn = o.worn && o.worn[i], al = o.almost && o.almost.includes(i), pz = o.pressed && o.pressed.includes(i);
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
      if (r > 0) { const g = document.createElement('span'); g.className = 'v7r' + side; g.innerHTML = `<span class="a">${UI7.restTag}</span><span class="n">${r}</span>`; t.appendChild(g); }
    });
    return tiles.length;
  }
  // 點他名字跳的小框
  function namePop(lines) {
    const r = root(), nm = r.querySelector('.dl-e .nm'), b = nm.getBoundingClientRect(), rr = r.getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'v7np'; p.setAttribute('role', 'status');
    p.innerHTML = lines.join('<br>');
    p.style.top = (b.bottom - rr.top + 9) + 'px';
    r.appendChild(p);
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
    c.classList.remove('v7x');
    let r = place();
    if (r && r.over > 4) { c.classList.add('v7x'); r = place(); r.cut = true; }   // 還是放不下：補充句（配件、品味、底氣）先收掉，翻面的金字與新句留著；紀錄裡照寫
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
  // 大場面的章：放在牌桌那一層（不是結果框裡面：框的層級比封面下那行字低，會被「你・經典 5」蓋住），貼著結果框左下角
  function bigTag(t) {
    const c = document.querySelector('.dl-t .callout'), tb = document.querySelector('.dl-t'); if (!c || !tb) return;
    tb.querySelectorAll('.v7big').forEach(e => e.remove());
    const b = document.createElement('span'); b.className = 'v7big'; b.textContent = t; tb.appendChild(b);
    const cr = c.getBoundingClientRect(), tr = tb.getBoundingClientRect();
    const l4 = c.querySelector('.l4').getBoundingClientRect();
    b.style.left = (cr.left - tr.left + 6) + 'px'; b.style.top = Math.min(l4.top - tr.top - 2, cr.bottom - tr.top - b.offsetHeight - 2) + 'px';   // 框裡左下角：「點一下繼續」那一行左半是空的，不蓋封面、不蓋字、不出框
  }
  // 老闆那句（舞台橫條的泡泡；真的 .ds-say）
  function say(text) {   // 老闆那句：真的舞台泡泡（stage.say('o')＝.ds-say.owner，奶油底金框；位置、寬度照現成的算）。客人自己的開場白先收掉（實作時排在它後面）
    const st = window.__lab.stage; if (!st || !st.say) return false;
    try { st.say('f', null); } catch (_) {}   // 客人的開場白先收（現成的做法：ui.js 收尾那句也是先 stg('say','f',null) 再讓老闆講）
    st.say('o', text, { tone: 'owner', ms: 60000 });
    return true;
  }
  // ---------- 來客畫面 ----------
  // 頭像下寫主打色（真的 E.roundGuests(run, C)[k].main）；上場列改成「這一輪上場」＋五張＋「換」；底欄「櫃檯換貨」小籤
  function night(o) {
    o = o || {};
    const r = window.__lab.run, gs = E.roundGuests(r, C), out = { main: [] };
    document.querySelectorAll('.lb-night .nc').forEach((nc, k) => {
      const g = gs[k]; if (!g || !g.main || nc.querySelector('.v7m')) return;
      const m = document.createElement('span'); m.className = 'v7m'; m.style.setProperty('--bc', COL[g.main]); m.textContent = '主打' + ZH[g.main];
      if (!nc.querySelector('.tl')) m.classList.add('solo'); (nc.querySelector('.tl') || nc.querySelector('.hd')).insertAdjacentElement('afterend', m); out.main.push(g.main);   // 稱號籤照留（疊在頭像下緣）、主打色接在它下面
    });
    const row = document.querySelector('.lb-lurow');
    if (row && !row.classList.contains('v7')) { row.classList.add('v7'); row.querySelector('.lk').textContent = '這一輪上場'; row.insertAdjacentHTML('beforeend', '<span class="v7sw">換</span>'); }
    if (o.counter !== false) { const bl = document.querySelector('.lb-bagline'); if (bl && !bl.querySelector('.v7ct')) bl.insertAdjacentHTML('beforeend', '<button type="button" class="v7ct" aria-label="櫃檯換貨了，去看看"><span>櫃檯換貨</span></button>'); if (bl) bl.classList.add('v7new'); }
    return out;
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
      + `</div><p class="note">沒挑的先留在店裡。</p><div class="foot"><button type="button" class="lb-btn pri big wide key">就帶這件</button></div>`;
    const rl = document.querySelector('.lb-bagline .rl'); if (rl) rl.style.visibility = 'hidden';   // 還沒挑：底欄先不畫配件
    return true;
  }
  // 配件圖示：從現成的配件面板抄（開著的時候叫）
  function grabIcons() { window.__v7icons = [...document.querySelectorAll('.lb-sheet.relics .lb-relic .pix')].map(e => e.innerHTML); return window.__v7icons.length; }
  // 規則卡補充（六行一字不動）：六行下面多一句色背的規則；上場那段換成 v7 的字＋休息那句
  function rules(n) {
    const R = document.querySelector('.lb-rules'); if (!R) return false;
    const ol = R.querySelector('.rl');
    ol.insertAdjacentHTML('afterend', '<p class="rrel rv7">他只出得了手上封套寫的那幾種，唬人也一樣。</p>');
    const U = (C.v7 && C.v7.ui) || {}, lu = R.querySelector('.rrel.rlu');   // 上場那段：現成的 v7 版三句（C.v7.ui.wearRule＋luRule＋restRule；數字跟著 rest.n）
    if (lu) lu.textContent = (U.wearRule || '') + (U.luRule || '') + String(U.restRule || '').replace(/休息 \d+ 手/, '休息 ' + n + ' 手');
    return true;
  }
  // 試玩面板最上面多一段「v7」
  function tryV7(restN) {
    const p = document.querySelector('.lb-try'); if (!p) return false;
    const B = [['色背：直接開打', '他那格三張封套，寫他手上有哪幾種'], ['第 6 位：挑五張上場', '上場五張提前到第 2 輪，放過的休息'], ['帶配件開打', '先挑一件上一趟的配件，再打第 1 位'], ['翻面：直接看一次', '這一手他想抓你，剋中就翻面'], ['v7 全關對照', '同一位客人，照舊規則打一場'], [`休息 ${restN} 手：按一下換 ${restN === 3 ? 2 : 3} 手`, '放過的唱片休息幾手，換了再開打']];
    const h = '<p class="sec v7s">v7：讓對決更好玩</p>' + B.map((b, k) => `<button type="button" class="lb-btn two wide" data-t="v7_${k}">${esc(b[0])}<span class="sub">${esc(b[1])}</span></button>`).join('');
    (p.querySelector('.bg') || p.querySelector('.hd')).insertAdjacentHTML('afterend', h);
    p.scrollTop = 0;
    return true;
  }

  // 自我檢查：注入的每個東西——字級小於 11px、字被切、跑出畫面、被別的東西蓋住、文字比自己那一欄寬；可以點的東西小於 40px
  function audit() {
    const out = [], vw = innerWidth, vh = innerHeight;
    const SEL = '.v7bk .nm, .v7bk .wd, .v7bk .at, .v7c .a, .v7c .n, .v7c .pz, .v7c.one, .v7r .a, .v7r .n, .v7m, .v7sw, .v7ct span, .v7np, .v7big, .v7st, .lb-sheet.v7carry h3, .lb-sheet.v7carry .nm, .lb-sheet.v7carry .ds, .lb-sheet.v7carry .note, .lb-sheet.v7carry .lb-btn, .rv7, .lb-try [data-t^=v7_], .lb-try [data-t^=v7_] .sub, .lb-try .v7s, .dl-e .pile small, .dl-t .slot.e .who';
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
        const ok = !top || e === top || e.contains(top) || top.contains(e) || (tile ? top.closest('.tile') === tile : false) || !!top.closest('.v7big, .v7np, .v7st');
        if (!ok) out.push(id + ' 被蓋住（' + (String(top.className || top.tagName)).slice(0, 20) + '）');
      }
    });
    // 色背底下的詞彼此不能碰到
    const ws = [...document.querySelectorAll('.slot.e.v7b:not(.rows) .v7bk .wd')].filter(e => e.textContent.trim()).map(e => tw(e));
    for (let k = 1; k < ws.length; k++) if (ws[k].left < ws[k - 1].right + 2) out.push('色背的詞相鄰不到 2px：' + Math.round(ws[k].left - ws[k - 1].right));
    // 點擊區
    const taps = { '「換」那一列': '.lb-lurow.v7', '櫃檯換貨': '.lb-bagline .v7ct', '帶配件的一列': '.lb-sheet.v7carry .lb-relic', '就帶這件': '.lb-sheet.v7carry .lb-btn', '試玩鈕': '.lb-try [data-t^=v7_]' }, tp = {};
    for (const k in taps) document.querySelectorAll(taps[k]).forEach(e => { const b = e.getBoundingClientRect(); if (!b.width) return; tp[k] = [Math.round(b.width), Math.round(b.height)]; if (Math.min(b.width, b.height) < 40) out.push(k + ' 點擊區 ' + Math.round(b.width) + '×' + Math.round(b.height)); });
    return { issues: out, taps: tp };
  }
  window.V7M = { audit, night, refit, luHeads, carry, grabIcons, rules, tryV7, bigTag, backs, strip, chips, namePop, callout, say, aceBox, pile, starsFix, openSel, wordOf, UI7, ZH, COL };
}

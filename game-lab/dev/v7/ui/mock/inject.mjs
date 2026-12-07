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
.dl .v7bk .bk.cut .sq{background:none;box-shadow:none;border:1px dashed #9a9a9a}
.dl .v7bk .bk.cut .sq::before{display:none}
.dl .v7bk .bk.cut .nm{color:#b5b5b5;text-decoration:line-through}
.dl .slot.e.v7b .who .z{color:#444}
/* 收：他那一列的稱號籤、品底小籤；提示框的頻率圓點；相剋說明那行 */
.dl.v7 .dl-e .ttl,.dl.v7 .dl-e .st,.dl.v7 .dl-t .hint .tn,.dl.v7 .dl-t .trileg{display:none !important}
.dl.v7 .dl-e .nm::after{content:'▾';font:400 11px/1 var(--dl-zh);color:#8a8a8a;margin-left:2px;vertical-align:2px}
/* ---- 手牌小標：主打色全名＋星數（跟著露出的那一側）；聽膩 −n、快聽膩的黃點併在同一顆 ---- */
.dl .tile .v7c{position:absolute;left:0;top:0;z-index:2;width:24px;pointer-events:none;text-align:center;box-shadow:0 0 0 1px #fff}
.dl .tile .v7c.r{left:auto;right:0}
.dl .tile .v7c .a{display:block;font:700 11px/14px var(--dl-zh);color:#fff;background:var(--bc)}
.dl .tile .v7c .n{display:flex;align-items:center;justify-content:center;height:15px;background:#fff;color:#111;font:900 14px/15px var(--dl-mono)}
.dl .tile .v7c .n .w{font:700 11px/15px var(--dl-mono);color:#c11628;margin-left:1px;letter-spacing:-.04em}
.dl .tile .v7c .n .al{width:6px;height:6px;border-radius:50%;background:#f2c200;box-shadow:0 0 0 1px #6b5600;margin-left:3px}
.dl .tile .v7c .n.s6{background:#111;color:#f0c75e}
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
.dl .v7np{position:absolute;z-index:9;left:10px;max-width:calc(100% - 20px);background:#111;color:#fff;font:700 12px/18px var(--dl-zh);padding:6px 9px;box-shadow:0 3px 10px rgba(0,0,0,.3)}
.dl .v7np b{color:#f0c75e;font-weight:700}
.dl .v7np::before{content:'';position:absolute;left:18px;top:-5px;border:5px solid transparent;border-top:0;border-bottom-color:#111}
/* ---- 開場少一張的章（碳纖維刷 v7；沿用監聽喇叭「唬」那顆章的樣子） ---- */
.dl .slot.e.v7b .v7st{position:absolute;right:-6px;top:-8px;z-index:6;font:900 13px/19px var(--dl-zh);padding:0 5px;color:#c11628;border:2px solid currentColor;background:#fff;transform:rotate(-6deg);white-space:nowrap}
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
    restTag: '休息', cut: '少一張', aceTag: '王牌'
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
    const scv = el.getBoundingClientRect().width, cols = Math.max(3, list.length + (o.cut ? 1 : 0)), gap = 3, pad = 3;
    const s = Math.floor((scv - pad * 2 - gap * (cols - 1)) / cols);
    el.className = 'slot e pre v7b';
    const one = (b, k) => {
      const w = o.words ? (o.words[k] ? { t: o.words[k][0], k: o.words[k][1] || 'z' } : null) : wordOf(sel, b);
      return `<span class="bk${b.ace ? ' ace' : ''}" data-a="${b.a}" style="--bc:${COL[b.a]}"><span class="sq">${b.ace ? `<span class="at">${UI7.aceTag}</span>` : ''}<span class="nm">${ZH[b.a]}</span></span><span class="wd ${w ? w.k : ''}">${w ? esc(w.t) : ''}</span></span>`;
    };
    const cut = o.cut ? `<span class="bk cut" data-a="${o.cut.a}"><span class="sq"><span class="nm">${ZH[o.cut.a]}</span></span><span class="wd">${UI7.cut}</span></span>` : '';
    const lab = UI7.backs[list.length] || '';
    el.innerHTML = `<span class="v7bk" role="group" aria-label="他${lab}" style="--bks:${s}px;--bkg:${gap}px;--bkf:${s >= 44 ? 13 : s >= 34 ? 12 : 11}px;--bwf:${s >= 44 ? 13 : s >= 34 ? 12 : 11}px">${list.map(one).join('')}${cut}</span>`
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
  // 結果框改字（真的結果框、真的數字；只換句子）。o.l1＝第一行的句段陣列、o.l3、o.enc＝翻面那行金字
  function callout(o) {
    const c = document.querySelector('.dl-t .callout'); if (!c) return false;
    const seg = a => a.map(x => `<span class="sg">${esc(x)}</span>`).join('');
    if (o.l1) c.querySelector('.l1').innerHTML = seg(o.l1);
    if (o.l3 !== undefined) { const l3 = c.querySelector('.l3'); l3.innerHTML = o.l3 ? seg([].concat(o.l3)) : ''; l3.hidden = !o.l3; }
    if (o.enc) { const l2 = c.querySelector('.l2'); let nt = l2.querySelector('.nt'); if (!nt) { nt = document.createElement('span'); nt.className = 'nt'; l2.appendChild(nt); } nt.insertAdjacentHTML('beforeend', `<span class="ns f1 enc">${esc(o.enc)}</span>`); l2.classList.add('wrap'); }
    return true;
  }
  // 老闆那句（舞台橫條的泡泡；真的 .ds-say）
  function say(text) { const s = document.querySelector('.ds-say'); if (!s) return false; const tx = s.querySelector('.tx') || s; tx.textContent = text; s.hidden = false; s.style.display = ''; return true; }
  window.V7M = { backs, strip, chips, namePop, callout, say, openSel, wordOf, UI7, ZH, COL };
}

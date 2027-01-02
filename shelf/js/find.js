/* 找與選平台：搜尋、找不到、篩選、第一次按「去聽」、換平台。
   唱片牆是 shelf.js 畫的；這裡只在它畫完之後（painted）把「找到幾張、標字、選了什麼」補上去。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, state: S, wide, GENRE, TIER, CELL, NAMES, SRC, DEC, APPS } = H;
  const roomy = matchMedia('(min-width: 1180px)');

  // ── 篩選有哪幾類。心情兩欄：左邊暖、右邊冷，由上往下越來越躁。最後那個空的鍵放沒有這一項資料的唱片，每一類加起來才會是全部 ──
  const FACE = {
    dec: { name: '年代', by: x => String(H.decOf(x)), keys: [...Object.keys(DEC), ''], say: k => DEC[k] || '沒寫年份', any: '不限年代' },
    cell: { name: '心情', by: x => x.cell, keys: ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge', ''], say: k => NAMES[k] || '還沒歸類', any: '不限心情' },
    src: { name: '怎麼來的', by: x => (SRC[x.source] ? x.source : ''), keys: [...Object.keys(SRC), ''], say: k => (SRC[k] || ['沒記到的'])[0], any: '不管怎麼來的' },
    tier: { name: '等級', by: x => x.tier, keys: [...Object.keys(TIER), ''], say: k => TIER[k] || '還沒有等級', any: '不限等級' },
  };
  const lamp = (k, on) => `<i class="f-lp${on ? ' on' : ''}" style="--c:${CELL[k] || '#5f5439'}"></i>`;
  // 現在選了什麼：[類, 鍵, 名字]
  const chosen = () => [...Object.entries(FACE).flatMap(([g, f]) => f.keys.filter(k => S[g].has(k)).map(k => [g, k, f.say(k)])), ...(S.shop ? [['shop', '1', '店裡有的']] : [])];
  const flip = (g, k) => { if (g === 'shop') S.shop = !S.shop; else S[g].has(k) ? S[g].delete(k) : S[g].add(k); };
  const wipe = () => { Object.keys(FACE).forEach(g => S[g].clear()); S.shop = false; };
  const shelfEl = () => $('.v-shelf'), here = e => (e && e.getClientRects().length ? e : null);      // here：桌機貼著工具表那一格開；櫃子還空著、工具表沒出來，就開在中間

  // ── 標出符合的字：比對前會拿掉空白、標點、附加符號，所以先記每個字原本在哪裡 ──
  function spots(x, qs) {
    const a = [...x.artist], t = [...x.artist, ...x.album], m = new Set(), out = { artist: [], album: [] };
    [].concat(qs).forEach(q => {
      const k = H.norm(q), key = k || q; let s = ''; const at = []; t.forEach((c, i) => { for (const d of k ? H.norm(c) : c) { s += d; for (let j = 0; j < d.length; j++) at.push(i); } });
      for (let i = s.indexOf(key); key && i >= 0; i = s.indexOf(key, i + key.length)) for (let j = at[i]; j <= at[i + key.length - 1]; j++) m.add(j);
    });
    [...m].sort((i, j) => i - j).forEach(i => { const g = i < a.length ? out.artist : out.album, v = i < a.length ? i : i - a.length, l = g[g.length - 1]; if (l && l[1] === v - 1) l[1] = v; else g.push([v, v]); });
    return out;
  }
  const lit = (str, r) => { const t = [...str]; let o = '', p = 0; r.forEach(([b, e]) => { o += esc(t.slice(p, b).join('')) + `<mark class="f-m">${esc(t.slice(b, e + 1).join(''))}</mark>`; p = e + 1; }); return o + esc(t.slice(p).join('')); };
  const paint = (el, str, r) => { if (!el || !r.length) return; const n = [...el.childNodes].find(c => c.nodeType === 3 && c.data === str); if (!n) return; const t = document.createElement('template'); t.innerHTML = lit(str, r); n.replaceWith(t.content); };
  function markUp(box, q) {
    $$('[data-id]', box).forEach(el => {
      const x = H.get(el.dataset.id); if (!x) return; const r = spots(x, q);
      paint($('.lp-by > span', el), x.artist, r.artist); paint($('.lr-ar', el), x.artist, r.artist); paint($('.lr-c1', el), x.artist, r.artist); paint($('.lp-al', el) || $('.lr-al', el), x.album, r.album);
    });
  }

  // ── 工具表「篩選」那格：寫選了什麼，寫不下就寫幾項 ──
  function cellText(el) {
    const b = $('.tb-f [data-act="filter"] b', el), a = chosen(); if (!b || !a.length) return; const n = b.firstChild, f = $('.tb-f', el), full = a.map(c => c[2]).join('、');
    const wd = s => [...s].reduce((m, c) => m + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0), fits = () => f.scrollWidth <= f.clientWidth && b.scrollWidth <= b.clientWidth && (!roomy.matches || $('.tb-q', el).clientWidth > 220);
    for (const t of [wd(full) <= 15 && full, `${a.length} 項`]) { if (!t) continue; n.data = t; if (fits()) return; }
  }

  // ── 唱片牆畫完之後 ──
  const chip = ([g, k, t]) => `<button type="button" class="f-ch" data-off="${g}" data-k="${esc(k)}" aria-label="拿掉：${esc(t)}"><span>${g === 'cell' ? lamp(k, 1) : g === 'tier' ? H.sq(k, 1) : ''}${esc(t)}${px('x', 1)}</span></button>`;
  function dress() {
    const el = shelfEl(), box = el && $('.recs', el); if (!box) return;
    cellText(el); const picks = chosen(), list = H.list();
    if (!list.length) return nothing(box);
    if (!S.q && !picks.length) return;
    const old = $('.now', box); if (!old) return;
    const html = `<div class="now f-now">${picks.length ? `<div class="f-on" role="group" aria-label="現在只看">${picks.map(chip).join('')}</div>` : ''}<p class="f-n" role="status"><b>找到 ${list.length} 張</b><span class="sp-w">${H.spines(list, { max: 60 })}</span><button type="button" class="lnk" data-clear>看全部 ${H.items.length} 張</button></p></div>`; if (old._f === html) return ends(box, list);
    const t = document.createElement('template'); t.innerHTML = html; const e = t.content.firstElementChild; e._k = 'now'; e._h = old._h; e._f = html; old.replaceWith(e);      // 跟原本那塊記一樣的記號，唱片櫃下次畫才認得它、不用再換一塊
    ends(box, list); H.emit('painted', $('.f-n', box));
  }
  function ends(box, list) {      // 搜尋：標出哪幾個字對到、全部畫完了就在最後接一格
    if (S.q) {
      markUp(box, H.words(S.q)); const g = $$('section', box).pop(), was = $('.f-end', box);
      const end = `<button type="button" class="lp-next f-end" data-act="find-out">${px('search')}<span>櫃子裡${S.view === 'list' ? '' : '<br>'}就這 ${list.length} 張。</span><span class="go"><span>去搜尋專輯找</span></span></button>`;
      if (was && was._f === end && H.drawn() && !was.nextSibling) return; if (was) was.remove();
      if (g && H.drawn()) { ($('.grid', g) || g).insertAdjacentHTML('beforeend', end); $('.f-end', box)._f = end; }
    }
  }

  // ── 一張都沒有：先講是被什麼擋住，每一行就是一個放寬的辦法，旁邊寫放寬以後有幾張 ──
  function nothing(box) {
    const no = $('.none', box); if (!no || no.classList.contains('f-no')) return;
    const q = S.q ? `「${esc(H.cut(S.q, 30))}」` : '', has = S.q ? H.hits() : H.items.length, sets = ['genre', 'dec', 'cell', 'src', 'tier', 'shop'].filter(g => (g === 'genre' ? S[g] : g === 'shop' ? S.shop : S[g].size));
    const name = g => (g === 'genre' ? '不限曲風' : g === 'shop' ? '店裡沒有的也算' : FACE[g].any);
    const ways = sets.map(g => [g, name(g), H.items.filter(x => H.pass(x, g))]).filter(w => w[2].length), out = H.btn(`去搜尋專輯找${q}`, 'data-act="find-out"', 'btn-w' + (has ? '' : ' btn-k'));
    const line = (g, t, a) => `<button type="button" data-free="${g}"><b>${t}</b><span class="sp-w">${H.spines(a, { max: 20 })}</span><small>${a.length} 張</small>${px('right')}</button>`;
    no.className = 'none f-no';
    if (!has) {      // 櫃子裡真的沒有
      no.innerHTML = `<div class="f-dim" aria-hidden="true">${rows(H.items, box.clientWidth)}</div><p class="f-big">櫃子裡沒有${q}。</p><p>${H.items.length} 張都翻過了。<br>少打幾個字，或換原文試試。</p>
<div class="f-btn">${out}${H.btn('看整個唱片櫃', 'data-clear', 'btn-w')}</div>`;
    } else {
      const one = sets.length < 2, odd = S.shop || S.src.size || ['dec', 'cell', 'tier'].some(g => S[g].has('')) || H.nFilter() > 3, where = odd ? '篩選以後' : esc(H.facet('q')) + '裡';      // 只有一樣東西擋住，就不必列給人選。「店裡有的裡」「沒寫年份裡」不像話，選太多樣也唸不完，換個說法
      no.innerHTML = `<p class="f-big">${where}${S.q ? `沒有${q}` : '一張都沒有'}。</p>${one || !ways.length ? '' : `<p>放寬一樣就有：</p><div class="f-ways fr">${ways.map(w => line(...w)).join('')}</div>`}
<div class="f-btn">${H.btn(`${one ? name(sets[0]) : '全部放寬'}，看 ${has} 張`, 'data-loosen', 'btn-k btn-w')}${S.q ? out : ''}</div>`;
    }
  }
  // 整櫃的書背，一張一條，照寬度排滿再換行；亮著的是找到的。太多張就不畫了
  const rows = (a, w) => { const L = a.length, p = L * 6 > w && (L * 4 <= w + 2 || L * 6 > w * 2) ? 4 : 6, n = Math.floor((w + 2) / p), o = []; if (L > n * 2) return ''; for (let i = 0; i < L; i += n) o.push(H.spines(a.slice(i, i + n), { max: n, pitch: p })); return o.join(''); };

  H.on('painted', b => { const el = shelfEl(); if (b && el && el.contains(b) && !b.classList.contains('f-n')) dress(); });
  addEventListener('resize', () => { const el = shelfEl(); if (el && !el.hidden) cellText(el); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-off],[data-free]'); if (!b) return; const d = b.dataset;
    if (d.off) { const next = b.nextElementSibling || b.previousElementSibling, k = next && `.f-ch[data-off="${next.dataset.off}"][data-k="${CSS.escape(next.dataset.k)}"]`; flip(d.off, d.k); H.emit('change'); H.toTop(); const t = (k && $(k)) || $('.v-shelf [data-act="filter"]'); if (t && !e.detail) t.focus({ preventScroll: true }); }
    else { if (d.free === 'genre') S.genre = ''; else if (d.free === 'shop') S.shop = false; else S[d.free].clear(); H.emit('change'); H.toTop(); }
  });
  // 去站上的搜尋專輯。按鈕可以自己帶要找的字；沒帶的話，在唱片櫃按的就帶櫃子裡正在找的那幾個字
  H.action('find-out', a => { const b = H.here().base, q = typeof a === 'string' ? a : b && b.id === 'shelf' ? S.q : ''; location.href = (q ? '/?q=' + encodeURIComponent(q) : '/') + '#album-search'; });

  // ── 篩選 ──
  // 0 張的不出現。開著的時候才變成 0 張的，字拿掉、格子空著，不然底下整排往上跑，手指會按錯；下次打開連格子都不留
  let kept = new Set();
  const opt = (g, k, t, n, pre = '', post = '') => { const on = g === 'shop' ? S.shop : S[g].has(k); kept.add(g + k); return `<button type="button" class="f-o" aria-pressed="${on}" data-g="${g}" data-k="${k}"${n || on ? '' : ' disabled aria-hidden="true"'}>${pre}<b>${t}</b>${post}<small>${n || on ? n : ''}</small></button>`; };
  const box0 = `<i class="ck">${px('ok')}</i>`;
  function group(g) {      // 每一張都沒有這一項資料（卡池檔還沒到、年份都沒寫）就整組不放，只剩一個「沒寫」沒什麼好選
    const f = FACE[g], m = H.count(g, f.by), ks = f.keys.filter(k => m[k] || S[g].has(k) || kept.has(g + k)); if (!ks.some(Boolean) && !S[g].has('')) return '';
    const of = g === 'dec' ? k => `<span class="sp-w">${H.spines(H.items.filter(x => f.by(x) === k && H.pass(x, g)), { max: 30, pitch: innerWidth < 374 || wide.matches ? 4 : 6 })}</span>` : () => '';
    return `<section class="f-g is-${g}">${H.secLabel(f.name)}<div class="f-t" role="group" aria-label="${f.name}">${ks.map(k => opt(g, k, (g === 'tier' && k ? H.sq(k, 1) : '') + f.say(k), m[k] || 0, g === 'cell' ? lamp(k, S.cell.has(k)) : box0, of(k))).join('')}</div></section>`;
  }
  function shopRow() { const n = H.items.filter(x => x.price && H.pass(x, 'shop')).length; return n || S.shop || kept.has('shop1') ? `<section class="f-g is-shop${n || S.shop ? '' : ' f-none'}"><div class="f-t">${opt('shop', '1', '店裡有的', n, box0, '<span class="price-tag">NT$</span>')}</div></section>` : ''; }
  const within = () => [S.q && `找「${esc(H.cut(S.q, 12))}」`, S.genre && GENRE[S.genre]].filter(Boolean).join('、');
  function openFilter() {
    const el = shelfEl(), live = wide.matches, at = live ? here(roomy.matches ? $('.tb-a', el) : $('.tb-f', el)) : null; let dirty = false, busy = false; kept = new Set();
    const html = () => (H.items.length ? `<div class="f-cols"><div>${group('dec')}${shopRow()}</div><div>${group('cell')}${group('tier')}</div><div>${group('src')}</div></div>` : `<p class="f-zero">${H.live.waiting ? '正在打開唱片櫃⋯' : '還沒有唱片可以篩。'}</p>`), strip = () => rows(H.items, live ? 402 : innerWidth - 32);
    const w = within(), foot = `<div class="f-strip" aria-hidden="true">${strip()}</div>${H.btn('清掉', 'data-wipe')}${H.btn('', 'data-close data-go', 'btn-k')}`; let last = html();
    const say = () => { busy = true; H.emit('change'); busy = false; };
    // 開著的時候資料才到（店裡有的、心情、雲端多的幾張）：補上去，捲到的地方與焦點不動
    const late = () => { if (busy || !h.open) return; const now = html(); if (now !== last) { const y = h.body.scrollTop; last = now; H.keep(() => { h.body.innerHTML = now; }); h.body.scrollTop = y; } const e = $('.f-strip', h.box), s = strip(); if (e._v !== s) { e._v = s; e.innerHTML = s; } tell(); }, offs = ['change', 'pool', 'shop'].map(k => H.on(k, late));
    const h = H.sheet({ title: `篩選${w ? `<small>只算${w}</small>` : ''}`, label: '篩選', cls: 'f-sheet', at, fit: true, html: last, foot, onClose: () => { offs.forEach(f => f()); if (dirty && !live) H.emit('change'); if (dirty) H.toTop(); } });
    const tell = () => {
      const a = H.items.filter(x => H.pass(x)), ids = new Set(a.map(x => String(x.id))), go = $('[data-go]', h.box), n = H.nFilter();
      go.textContent = a.length ? `看 ${a.length} 張` : H.items.length ? '一張都沒有' : '關掉'; go.disabled = !a.length && !!H.items.length; const c = $('[data-wipe]', h.box); c.disabled = !n;
      $$('.f-strip [data-s]', h.box).forEach(e => e.classList.toggle('off', !ids.has(e.dataset.s)));
      const b = $('.tb-f [data-act="filter"]', el); if (b && live) b.setAttribute('aria-expanded', 'true');      // 後面那排跟著重畫過，補回來
    };
    const redo = key => {      // 重畫選項，手指按的那一格留在原地
      const was = key && $(key, h.body), y = was ? was.getBoundingClientRect().top : 0; h.body.innerHTML = last = html(); const now = key && $(key, h.body);
      if (now) { h.body.scrollTop += now.getBoundingClientRect().top - y; now.focus({ preventScroll: true }); } dirty = true; if (live) say(); tell();
    };
    h.box.addEventListener('click', e => {
      const o = e.target.closest('.f-o'); if (o) { flip(o.dataset.g, o.dataset.k); return redo(`.f-o[data-g="${o.dataset.g}"][data-k="${o.dataset.k}"]`); }
      if (e.target.closest('[data-wipe]')) { wipe(); redo(); const f = $('.f-o', h.body); if (f) f.focus({ preventScroll: true }); h.body.scrollTop = 0; }
    });
    h.box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], a = $$('.f-o:enabled', h.box), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } });
    void H.live.loadShop().catch(() => {}); tell(); return h;
  }
  H.action('filter', () => H.go('filter'));

  // ── 去聽：這台裝置還沒選過平台，第一次按的時候問，記住就不再問 ──
  let asked = false;      // 有的瀏覽器不讓存：這一次打開只問一遍
  const KEYS = Object.keys(APPS), direct = k => H.items.filter(x => H.link(x, k).direct).length;
  const meter = (n, N) => { const c = Math.round(n / N * 25); return `<i class="f-bar" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<u${i < c ? ' class="on"' : ''}></u>`).join('')}</i>`; };
  function setApp(k) { asked = true; H.setApp(k); }
  // 記住以後說一聲。很快收掉，換了頁也收掉，不跟著人走
  let bye = null;
  function told(k) {
    const msg = `以後都開 ${APPS[k]}。`, shut = H.toast(msg, { act: '換一個', ms: 4000, fn: () => H.run('app') }), mine = () => { const e = $('.tst > span'); if (e && e.textContent === msg) shut(); };
    bye = null; setTimeout(() => { bye = mine; }, 400); setTimeout(() => { if (bye === mine) bye = null; }, 4200);      // 前 400ms 是面板自己關掉那一下，不算換頁
  }
  H.on('route', () => { if (bye) bye(); bye = null; });
  // 選項本身就是連結：按下去那一下就開，手機不會擋。網址晚到的，到了再換上去
  function openAsk(x) {
    const line = k => { const l = H.link(x, k), t = `<b>${APPS[k]}</b><small>${l.direct ? '直接開這張' : l.other ? '這張沒有' : '用搜尋找這張'}</small>`; return l.other ? `<button type="button" class="f-a" data-pick="${k}">${t}${px('right')}</button>` : `<a class="f-a" href="${esc(l.href)}" target="_blank" rel="noopener" data-pick="${k}">${t}${px('out')}</a>`; };
    const h = H.sheet({
      title: '你平常用哪一個聽？', cls: 'f-ask', html: `<div class="f-what">${H.cover(x, 60)}<div><b>${esc(x.album)}</b><span>${esc(x.artist)}</span></div></div><div class="f-as">${KEYS.map(line).join('')}</div>`,
      foot: '<p class="read">選一次就記住，以後按「去聽」直接開。要換的話，櫃子最上面那格隨時能改。</p>',
    });
    h.box.addEventListener('click', e => {
      const a = e.target.closest('[data-pick]'); if (!a) return; const k = a.dataset.pick, other = H.link(x, k).other; H.stop();
      if (other) addEventListener('popstate', () => setTimeout(() => H.run('elsewhere', x)), { once: true });      // 選 Bandcamp 又沒有這張：記住，等這一層真的收掉了，再列出別的平台
      h.close(); setApp(k); if (!other) told(k);
    });
    ['spotify', 'bandcamp', 'apple'].forEach(k => H.live.linkUp([x], k).then(n => { const a = n && h.open && $(`a[data-pick="${k}"]`, h.box); if (!a) return; a.href = H.link(x, k).href; }).catch(() => {}));
    return h;
  }
  H.action('listen', x => { if (asked || H.mem('app') || !x) return false; openAsk(x); return true; });
  function openApp() {
    const at = wide.matches ? here($('.tb-f [data-act="app"]', shelfEl())) : null, N = H.items.length;
    const some = (k, n) => (!N ? '' : `${meter(n, N)}<small>${n ? `${N} 張裡 ${n} 張能直接開${k === 'bandcamp' ? '，<br>其他的看別的平台' : ''}` : k === 'bandcamp' ? '這幾張都沒有，看別的平台' : '每張都用搜尋開'}</small>`);
    const h = H.sheet({
      title: '平常用哪一個聽', cls: 'f-app', at, focus: S.picked ? '[aria-checked="true"]' : '[data-pick]',
      html: `<div class="opts" role="radiogroup" aria-label="平常用哪一個聽">${KEYS.map(k => `<button type="button" role="radio" aria-checked="${S.picked && k === S.app}" data-pick="${k}"><i class="rd"></i><span><b>${APPS[k]}</b>${some(k, direct(k))}</span></button>`).join('')}</div>
<p class="lay-note">不能直接開的，就幫你在那裡搜尋，Bandcamp 除外。</p>`,
    });
    h.box.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; h.close(); setApp(b.dataset.pick); });
    h.box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], a = $$('[data-pick]', h.box), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } });
    return h;
  }
  H.action('app', () => { const b = H.here().base; b && b.id === 'shelf' ? H.go('app') : openApp(); });      // 在星圖、打開一張的時候改平台，就地開，不把人帶回櫃子

  // ── 登記畫面 ──
  H.screen({ id: 'app', over: 'shelf', title: '平常用哪一個聽', enter: () => openApp() });
  H.screen({ id: 'filter', over: 'shelf', title: '篩選', enter: () => openFilter() });
})(window.SHELF);

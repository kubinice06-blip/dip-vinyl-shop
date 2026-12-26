/* 每場之間的簡單補給：15 種，點了直接改上面那排背包（給店主挑；店主 2026-12-26「類似monster train那種 每一場中間會有的簡單補給 … 還有什麼更多的 提案」）
 * 只是示意：規則、數字都還沒進遊戲。人物用 chars.js、音效用 fx.js、唱片用 ideas-data.js。不碰遊戲存檔。 */
(() => {
  'use strict';
  const D = document, CH = window.DipLabChars, FX = window.DipLabFx, RAW = window.IDEA_CARDS || [], $ = id => D.getElementById(id);
  const K = { c: ['經典', 'var(--c)'], o: ['冷門', 'var(--o)'], h: ['硬蕊', 'var(--h)'] }, GR = ['FAIR', 'VG', 'VG+', 'NM', 'NM+', 'NEW'];
  const el = (t, c, h) => { const e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const btn = (txt, c) => { const b = el('button', 'btn' + (c ? ' ' + c : ''), txt); b.type = 'button'; return b; };
  const rnd = n => Math.floor(Math.random() * n), money = n => '$' + n.toLocaleString('en-US');
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SND = { on: true }, sfx = n => { if (SND.on && FX) FX.sfx(n); }, wake = () => { if (FX) FX.unlockFromGesture(SND.on); };

  // ---------------------------------------------------------------- 小圖：24×24 格，用方塊拼
  const P = { k: '#15110d', w: '#fffdf6', p: '#efe3c2', g: '#b8860b', y: '#ffd54a', n: '#d9822b', t: '#3f8f8a', e: '#5c9a4a', b: '#8a5a34', d: '#5b3a21', s: '#8d8d8d', l: '#cfcfcf', c: '#1f5fae', o: '#6a3fa0', h: '#c11628', v: '#2a2622', u: '#4a4038', q: '#c79a5b', j: '#a87c42' };
  const disc = (r, x, y, d, col) => { const R = d / 2; for (let j = 0; j < d; j++) { const h = Math.sqrt(Math.max(0, R * R - (j + .5 - R) ** 2)), a = Math.round(R - h), b = Math.round(R + h); if (b > a) r(col, x + a, y + j, b - a, 1); } };
  const lp = (r, x, y, lab, d = 18) => { disc(r, x, y, d, 'k'); disc(r, x + 1, y + 1, d - 2, 'v'); disc(r, x + 3, y + 3, d - 6, 'u'); disc(r, x + 4, y + 4, d - 8, 'v'); const m = d / 2; disc(r, x + m - 3, y + m - 3, 6, lab); r('k', x + m - 1, y + m - 1, 2, 2); };
  const cov = (r, x, y, d, bg, fg) => { r('k', x, y, d, d); r(bg, x + 1, y + 1, d - 2, d - 2); disc(r, x + d / 2 - 3, y + d / 2 - 3, 6, fg); };
  const IC = {
    tea: r => { r('l', 9, 1, 1, 2); r('l', 10, 3, 1, 2); r('l', 9, 5, 1, 2); r('l', 13, 0, 1, 2); r('l', 14, 2, 1, 2); r('l', 13, 4, 1, 3); r('k', 17, 10, 5, 2); r('k', 20, 11, 2, 6); r('k', 17, 16, 4, 2); r('k', 4, 8, 14, 12); r('w', 5, 9, 12, 10); r('b', 5, 9, 12, 2); r('t', 5, 13, 12, 3); r('p', 5, 18, 12, 1); r('k', 2, 20, 18, 3); r('p', 3, 21, 16, 1); },
    pocket: r => { r('k', 5, 1, 4, 12); r('q', 6, 2, 2, 10); r('k', 4, 0, 6, 4); r('v', 5, 1, 4, 2); disc(r, 11, 2, 9, 'k'); disc(r, 12, 3, 7, 'y'); r('k', 15, 6, 1, 1); r('k', 13, 5, 1, 1); r('k', 17, 5, 1, 1); r('k', 15, 9, 1, 1); r('k', 2, 10, 20, 13); r('c', 3, 11, 18, 11); r('l', 3, 13, 18, 1); for (let i = 4; i < 20; i += 3) r('w', i, 13, 1, 1); r('k', 11, 11, 2, 2); r('y', 11, 11, 1, 1); },
    sleeve: r => { lp(r, 7, 4, 'n', 16); r('k', 1, 3, 15, 18); r('w', 2, 4, 13, 16); r('p', 2, 18, 13, 2); disc(r, 5, 8, 8, 'k'); disc(r, 6, 9, 6, 'n'); r('k', 8, 11, 2, 2); r('l', 3, 5, 1, 12); },
    copy: r => { cov(r, 2, 2, 15, 't', 'y'); cov(r, 7, 7, 15, 't', 'y'); r('w', 8, 8, 13, 1); r('w', 8, 8, 1, 13); },
    review: r => { r('k', 3, 1, 15, 22); r('w', 4, 2, 13, 20); r('y', 9, 4, 3, 2); r('y', 6, 6, 9, 2); r('y', 7, 8, 7, 2); r('y', 7, 10, 2, 1); r('y', 12, 10, 2, 1); r('g', 6, 8, 1, 1); r('l', 6, 13, 9, 1); r('l', 6, 15, 9, 1); r('l', 6, 17, 6, 1); r('k', 18, 9, 4, 3); r('n', 19, 10, 2, 9); r('k', 18, 12, 1, 7); r('k', 21, 12, 1, 7); r('p', 19, 19, 2, 1); r('k', 19, 20, 2, 2); },
    reissue: r => { r('k', 5, 5, 14, 14); r('o', 6, 6, 6, 12); r('c', 12, 6, 6, 12); disc(r, 8, 8, 8, 'w'); r('p', 12, 9, 3, 6); r('k', 11, 11, 2, 2); r('k', 6, 1, 13, 2); r('k', 19, 2, 2, 5); r('k', 17, 6, 6, 1); r('k', 18, 7, 4, 1); r('k', 19, 8, 2, 1); r('k', 5, 21, 13, 2); r('k', 3, 17, 2, 5); r('k', 1, 17, 6, 1); r('k', 2, 16, 4, 1); r('k', 3, 15, 2, 1); },
    give: r => { r('k', 2, 7, 18, 16); r('t', 3, 8, 16, 14); disc(r, 7, 11, 8, 'p'); r('y', 10, 8, 2, 14); r('y', 3, 14, 16, 2); r('k', 5, 2, 6, 6); r('y', 6, 3, 4, 4); r('k', 11, 2, 6, 6); r('y', 12, 3, 4, 4); r('g', 8, 5, 2, 2); r('g', 12, 5, 2, 2); r('k', 10, 4, 2, 4); r('w', 19, 1, 1, 5); r('w', 17, 3, 5, 1); },
    polish: r => { lp(r, 1, 4, 'n', 18); r('w', 5, 7, 4, 1); r('w', 4, 8, 1, 3); r('y', 19, 1, 2, 4); r('y', 18, 2, 4, 2); r('n', 21, 7, 2, 1); r('y', 16, 1, 1, 2); r('y', 21, 10, 1, 2); r('n', 18, 6, 1, 1); r('k', 14, 17, 9, 6); r('l', 15, 18, 7, 4); r('s', 15, 20, 7, 2); },
    poster: r => { r('b', 0, 0, 24, 24); for (let i = 5; i < 24; i += 6) r('d', i, 0, 1, 24); r('k', 4, 2, 16, 20); r('w', 5, 3, 14, 18); r('o', 6, 4, 12, 10); disc(r, 8, 5, 8, 'v'); disc(r, 11, 8, 2, 'y'); r('k', 7, 16, 10, 1); r('k', 7, 18, 7, 1); r('y', 4, 2, 2, 2); r('y', 18, 2, 2, 2); },
    ace: r => { lp(r, 1, 5, 'y', 17); r('y', 7, 0, 1, 3); r('y', 9, 1, 1, 2); r('y', 11, 0, 1, 3); r('y', 7, 3, 5, 2); r('g', 7, 4, 5, 1); r('k', 14, 13, 9, 9); r('y', 15, 14, 7, 7); r('k', 16, 15, 1, 1); r('k', 17, 16, 1, 1); r('k', 18, 15, 1, 1); r('k', 16, 17, 1, 1); r('k', 18, 17, 1, 1); r('k', 20, 15, 1, 1); r('k', 20, 17, 1, 1); r('k', 20, 19, 1, 1); r('k', 16, 19, 3, 1); },
    borrow: r => { r('k', 1, 1, 18, 18); r('y', 2, 2, 16, 16); r('g', 2, 16, 16, 2); r('k', 4, 4, 12, 12); r('v', 5, 5, 10, 10); r('w', 9, 7, 2, 1); r('w', 8, 8, 4, 1); r('w', 7, 9, 6, 1); r('n', 13, 9, 2, 1); r('t', 13, 10, 2, 1); disc(r, 12, 12, 11, 'k'); disc(r, 13, 13, 9, 'w'); r('k', 17, 15, 1, 3); r('k', 17, 17, 3, 1); },
    door: r => { r('d', 0, 0, 24, 24); r('k', 2, 1, 20, 23); r('y', 3, 2, 18, 22); r('p', 3, 2, 18, 8); r('k', 4, 9, 7, 6); r('e', 4, 8, 7, 3); r('q', 5, 11, 5, 3); r('k', 3, 15, 9, 9); r('w', 4, 15, 7, 9); r('k', 13, 7, 7, 6); r('n', 12, 7, 9, 2); r('n', 14, 5, 5, 2); r('q', 14, 9, 5, 4); r('k', 12, 13, 9, 11); r('o', 13, 14, 7, 10); r('k', 6, 12, 1, 1); r('k', 8, 12, 1, 1); r('k', 15, 10, 1, 1); r('k', 17, 10, 1, 1); },
    decor: r => { r('k', 18, 2, 5, 6); r('y', 19, 3, 3, 4); r('k', 20, 8, 1, 12); r('k', 18, 20, 5, 2); r('k', 1, 8, 16, 7); r('n', 2, 9, 14, 6); r('k', 0, 12, 4, 9); r('n', 1, 13, 2, 7); r('k', 14, 12, 4, 9); r('n', 15, 13, 2, 7); r('k', 4, 14, 10, 6); r('p', 4, 14, 10, 3); r('n', 4, 17, 10, 2); r('k', 2, 21, 2, 2); r('k', 14, 21, 2, 2); r('b', 8, 9, 1, 5); },
    bag: r => { r('k', 4, 4, 16, 19); r('q', 5, 6, 14, 16); r('j', 17, 6, 2, 16); for (let i = 4; i < 20; i += 2) r('k', i, 3, 1, 2); for (let i = 5; i < 19; i += 2) r('q', i, 4, 1, 2); r('k', 10, 9, 4, 1); r('k', 9, 10, 2, 2); r('k', 13, 10, 2, 3); r('k', 11, 13, 3, 1); r('k', 11, 14, 2, 2); r('k', 11, 17, 2, 2); },
    rescue: r => { lp(r, 2, 3, 'c', 19); r('w', 12, 3, 1, 3); r('w', 13, 5, 1, 3); r('w', 12, 8, 1, 2); r('w', 11, 14, 1, 3); r('w', 12, 17, 1, 2); r('w', 11, 19, 1, 2); r('k', 1, 9, 22, 6); r('p', 2, 10, 20, 4); r('q', 8, 10, 1, 4); r('q', 15, 10, 1, 4); r('b', 4, 11, 1, 1); r('b', 6, 12, 1, 1); r('b', 17, 12, 1, 1); r('b', 19, 11, 1, 1); },
    brush: r => { r('k', 2, 8, 20, 7); r('q', 3, 9, 18, 5); r('j', 3, 12, 18, 2); r('k', 3, 15, 18, 5); for (let i = 4; i < 20; i += 2) r('l', i, 15, 1, 4); },
    adapter: r => { disc(r, 3, 3, 18, 'k'); disc(r, 4, 4, 16, 'y'); disc(r, 9, 9, 6, 'k'); disc(r, 10, 10, 4, 'w'); r('k', 11, 5, 2, 3); r('k', 6, 15, 3, 2); r('k', 15, 15, 3, 2); },
    rewind: r => { lp(r, 3, 3, 't', 18); r('w', 3, 10, 2, 4); r('w', 5, 8, 2, 8); r('w', 7, 11, 5, 2); r('w', 12, 8, 2, 8); r('w', 10, 10, 2, 4); r('w', 14, 11, 5, 2); },
    sofa: r => { r('k', 3, 5, 18, 9); r('n', 4, 6, 16, 8); r('k', 1, 10, 5, 11); r('n', 2, 11, 3, 9); r('k', 18, 10, 5, 11); r('n', 19, 11, 3, 9); r('k', 6, 13, 12, 7); r('p', 6, 13, 12, 4); r('k', 11, 13, 1, 4); r('n', 6, 17, 12, 2); r('k', 3, 21, 2, 2); r('k', 19, 21, 2, 2); },
    lamp: r => { r('y', 3, 8, 18, 14); r('p', 5, 8, 14, 14); r('k', 6, 1, 12, 8); r('y', 7, 2, 10, 6); r('w', 9, 3, 3, 4); r('k', 11, 9, 2, 12); r('k', 7, 21, 10, 2); },
    neon: r => { r('k', 1, 5, 22, 14); r('v', 2, 6, 20, 12); r('t', 3, 7, 18, 1); r('t', 3, 16, 18, 1); r('t', 3, 7, 1, 10); r('t', 20, 7, 1, 10); disc(r, 6, 8, 8, 'y'); disc(r, 7, 9, 6, 'v'); disc(r, 9, 11, 2, 'y'); r('y', 16, 9, 1, 6); r('y', 17, 9, 2, 1); r('y', 14, 13, 3, 2); r('k', 5, 2, 1, 3); r('k', 18, 2, 1, 3); },
    gear: r => { r('k', 6, 3, 12, 4); r('l', 7, 4, 10, 2); r('k', 3, 7, 18, 13); r('s', 4, 8, 16, 11); r('l', 4, 8, 16, 3); r('w', 5, 9, 4, 1); r('k', 4, 13, 16, 1); r('k', 5, 20, 14, 2); }
  };
  const icon = (k, cls) => { const c = el('canvas', 'ic' + (cls ? ' ' + cls : '')); c.width = c.height = 24; const g = c.getContext('2d'); IC[k]((col, x, y, w, h) => { g.fillStyle = P[col]; g.fillRect(x, y, w, h); }); return c; };

  // ---------------------------------------------------------------- 上面那排：你現在的樣子
  let uid = 0, S = null, picking = null, tmr = 0;
  const main = r => ['c', 'o', 'h'].reduce((a, k) => r[k] > r[a] ? k : a, 'c');
  const rec = (i, g, o) => { const r = RAW[i], c = { c: r[5], o: r[6], h: r[7] }, k = main(c); return Object.assign({ u: ++uid, i, artist: r[0], album: r[1], cover: r[10], k, s: c[k], g, safe: 0 }, o || {}); };
  const fresh = () => ({ hp: 14, max: 24, cash: 1200, bag: [[41, 2], [95, 3], [77, 1], [23, 4], [153, 2], [40, 1]].map(([i, g]) => rec(i, g)), pocket: [], next: {}, shop: [], who: null });
  const cover = r => { const d = el('div', 'cv'), im = new Image(); im.alt = r.artist + '《' + r.album + '》'; im.draggable = false; im.onerror = () => { im.remove(); d.append(el('span', 'cvt', r.album)); }; im.src = r.cover; d.append(im); return d; };
  function rv(r) {
    const b = el('button', 'rv'); b.type = 'button'; b.append(cover(r), el('i', 'bd'), el('em')); b.addEventListener('click', () => { if (!picking || !picking.can(r)) return; const p = picking; stopPick(); p.fn(r); }); r.el = b; paint(r); return b;
  }
  function paint(r) {
    const b = r.el; b.style.setProperty('--kc', K[r.k][1]); b.setAttribute('aria-label', `${r.album}，${K[r.k][0]} ${r.s} 星，片況 ${GR[r.g]}`); b.querySelector('.bd').textContent = r.s; const e = b.querySelector('em'); e.textContent = r.lend ? '要還' : GR[r.g]; e.classList.toggle('lo', !r.lend && r.g < 2);
    b.querySelectorAll('.sf,.up1').forEach(x => x.remove()); if (r.safe) b.append(el('u', 'sf', '護' + r.safe)); if (S.next.poster === r.k) b.append(el('i', 'up1', '+1'));
  }
  const fxc = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function draw(first) {
    $('hpi').style.width = S.hp / S.max * 100 + '%'; $('hpt').textContent = `聲望 ${S.hp}/${S.max}`; $('mo').textContent = money(S.cash);
    const bag = $('bag'); S.bag.forEach(r => { if (!r.el) { bag.append(rv(r)); if (!first) fxc(r.el, 'in'); } else paint(r); });
    const L = []; if (S.who) L.push(['下一位：' + S.who]); if (S.next.poster) L.push([`下一場：${K[S.next.poster][0]} +1 星`, K[S.next.poster][1]]); if (S.next.ace) L.push(['下一場：王牌播兩次']); S.pocket.forEach(p => L.push(['口袋：' + p])); S.shop.forEach(p => L.push(['店裡：' + p]));
    $('chips').innerHTML = L.map(([t, c]) => `<span class="${c ? 'fx' : ''}"${c ? ` style="--kc:${c}"` : ''}>${t}</span>`).join('');
  }
  const msg = (t, c) => { const m = $('msg'); m.className = 'msg' + (c ? ' ' + c : ''); m.textContent = t; };
  function hp(n) { const a = S.hp; S.hp = Math.max(1, Math.min(S.max, S.hp + n)); fxc(D.querySelector('.hp'), n > 0 ? 'up' : 'dn'); return S.hp - a; }
  function cash(n) { S.cash += n; fxc($('mo'), 'up'); }
  function room() { if (S.bag.length < 8) return true; msg('這一排示意只擺得下 8 張，先按「打完一場」或重來。', 'bad'); return false; }
  function pick(t, can, fn) { if (!S.bag.some(can)) { msg('背包裡沒有合用的，換一種試試。', 'bad'); return; } picking = { can, fn }; $('me').classList.add('picking'); S.bag.forEach(r => r.el.classList.toggle('can', !!can(r))); msg(t, 'ask'); }
  function stopPick() { picking = null; $('me').classList.remove('picking'); if (S) S.bag.forEach(r => r.el && r.el.classList.remove('can')); }
  function drop(r) { S.bag = S.bag.filter(x => x !== r); r.el.classList.add('out'); setTimeout(() => r.el.remove(), 320); }
  function reset() { stopPick(); $('bag').innerHTML = ''; uid = 0; S = fresh(); draw(true); }
  function fight() {
    stopPick(); shutAll(); const down = hp(-5), pay = 1500 + (S.shop.includes('霓虹燈') ? 300 : 0); cash(pay); let t = `打贏了：聲望 ${down}、錢 +${money(pay)}`;
    const L = shuf(S.bag.filter(r => !r.lend && r.g > 0)).slice(0, 3), saved = []; L.forEach(r => { if (r.safe) { r.safe--; saved.push(r); } else { r.g--; fxc(r.el, 'bad'); } }); t += `，放過的舊一級`; if (saved.length) t += '（套內袋的沒舊）';
    const back = S.bag.filter(r => r.lend); back.forEach(drop); if (back.length) t += '，借的還給老闆了'; S.next = {}; S.who = null; if (S.shop.includes('沙發')) { hp(1); t += '，坐沙發歇一下 +1'; }
    draw(); msg(t + '。', 'res'); sfx('win');
  }

  // ---------------------------------------------------------------- 15 種
  const done = (t, snd) => { draw(); msg(t, 'res'); sfx(snd || 'ding'); };
  const J = r => '《' + r.album + '》';
  const SUP = [
    { g: 0, n: 13, rk: 1, ic: 'tea', t: '老闆泡的茶', d: '聲望 +4。', run() { if (S.hp >= S.max) return msg('聲望已經滿了，先按「打完一場」。', 'bad'); const a = hp(4); done(`聲望 +${a}。`, 'water'); } },
    { g: 0, n: 14, ic: 'pocket', t: '口袋小物', d: '三樣挑一樣放口袋。對決時按一下，用掉就沒了。', run(d) {
      draw3(d, [['brush', '刷子', '這一手 +2 星'], ['adapter', '45 轉接頭', '這張改出別派'], ['rewind', '倒轉', '這一手重來']].map(([k, t, s]) => ({ ic: k, t, s, fn() { if (S.pocket.length > 1) S.pocket.shift(); S.pocket.push(t); done(`${t}放進口袋：對決時按它，${s}。`, 'pocket'); } }))); } },
    { g: 1, n: 15, ic: 'sleeve', t: '換新內袋', d: '挑一張，接下來 3 次出牌都不會變舊。', run() { pick('點一張，幫它換內袋', r => !r.lend, r => { r.safe = 3; fxc(r.el, 'pop'); done(`${J(r)}接下來 3 次出牌不會變舊。`, 'pocket'); }); } },
    { g: 1, n: 16, rk: 1, ic: 'copy', t: '同一張再來一張', d: '挑一張，老闆從倉庫再找一張一模一樣的給你。', run() { if (!room()) return; pick('點一張，再來一張一樣的', r => !r.lend, r => { const q = rec(r.i, 5, { k: r.k, s: r.s }); S.bag.push(q); draw(); if (r.el.nextSibling !== q.el) r.el.after(q.el); fxc(q.el, 'in'); done(`${J(r)}現在有兩張，後來的是全新的。`, 'crate'); }); } },
    { g: 1, n: 17, ic: 'review', t: '樂評幫你寫一篇', d: '挑一張，最高的那一派 +1 星。', run() { pick('點一張，讓樂評寫', r => !r.lend && r.s < 7, r => { r.s++; fxc(r.el, 'pop'); done(`${J(r)}變成${K[r.k][0]} ${r.s} 星。`); }); } },
    { g: 1, n: 18, ic: 'reissue', t: '重新發行', d: '挑一張冷門的，重發之後大家都在聽，變成經典。', run() { pick('點一張冷門的', r => !r.lend && r.k === 'o', r => { r.k = 'c'; fxc(r.el, 'pop'); done(`${J(r)}重發了：冷門 ${r.s} 變成經典 ${r.s}。`); }); } },
    { g: 1, n: 19, ic: 'give', t: '送給學生', d: '挑一張送人。背包少一張，聲望上限 +1。', run() { if (S.bag.length < 4) return msg('只剩三張了，別送了。', 'bad'); pick('點一張送人', r => !r.lend, r => { drop(r); S.max++; hp(1); done(`${J(r)}送出去了，聲望上限 +1。`, 'pop'); }); } },
    { g: 1, n: 20, ic: 'polish', t: '再拋一次', d: '拋光一次 +1 星，可以一直拋。拋過頭，加的星全沒，還掉兩級片況。', run(d) { pick('點一張拿去拋光', r => !r.lend && r.s < 7 && r.g > 1, r => polish(d, r)); } },
    { g: 1, n: 21, ic: 'rescue', t: '救回一張', d: '壞掉的唱片，老闆修好一張還你，片況 VG。', run(d) { if (!room()) return; const x = rec(3, 1); draw3(d, [{ cv: x, t: J(x), s: '上一場放壞的，修好它', fn() { S.bag.push(x); done(`${J(x)}修好了，回到背包。`, 'needle'); } }], 'one'); } },
    { g: 2, n: 22, rk: 1, ic: 'poster', t: '門口貼海報', d: '三派挑一派。下一場，那一派的唱片都 +1 星。', run(d) { draw3(d, ['c', 'o', 'h'].map(k => ({ ic: 'poster', col: k, t: K[k][0], s: `背包有 ${S.bag.filter(r => r.k === k).length} 張`, fn() { S.next.poster = k; done(`海報貼好了：下一場${K[k][0]}的唱片都 +1 星。`, 'slam'); } }))); } },
    { g: 2, n: 23, ic: 'ace', t: '王牌多播一次', d: '下一場，王牌可以播兩次。', run() { S.next.ace = 1; done('下一場，王牌可以播兩次。', 'needle'); } },
    { g: 2, n: 24, rk: 1, ic: 'borrow', t: '跟老闆借一張', d: '從他的收藏借一張 7 星的，打完下一場要還。', run(d) { if (!room()) return; draw3(d, [61, 22, 83].map(i => { const x = rec(i, 5, { lend: 1 }); return { cv: x, t: `<span class="kk" style="--kc:${K[x.k][1]}">${K[x.k][0]} 7</span>`, s: J(x), fn() { S.bag.push(x); done(`借到${J(x)}，打完下一場要還。`, 'crate'); } }; })); } },
    { g: 2, n: 25, ic: 'door', t: '門口有兩位', d: '下一位讓誰先進來，你挑。看得到他常出什麼、打贏給什麼。', run(d) { draw3(d, [['e1', '文青同好', '常出冷門', '打贏：洗一張'], ['e6', '音響發燒友', '常出硬蕊', '打贏：一件配件']].map(([id, t, a, b]) => ({ pp: id, t, s: a + '<br>' + b, fn() { S.who = t; done(`${t}先進來，${a}。`, 'bell'); } })), 'two'); } },
    { g: 3, n: 26, rk: 1, ic: 'decor', t: '店裡多擺一樣', d: '三樣挑一樣擺進店裡，看得到，整趟都有效。', run(d) {
      const L = [['sofa', '沙發', '每打完一位<br>聲望 +1'], ['lamp', '檯燈', '每場第一手<br>+1 星'], ['neon', '霓虹燈', '每打贏一位<br>多 $300']].filter(x => !S.shop.includes(x[1])); if (!L.length) return msg('三樣都擺了。', 'bad');
      draw3(d, L.map(([k, t, s]) => ({ ic: k, t, s, keep: 1, fn() { S.shop.push(t); const m = el('div', 'mini'); S.shop.forEach((n, i) => { const c = icon({ 沙發: 'sofa', 檯燈: 'lamp', 霓虹燈: 'neon' }[n]); c.style.left = 14 + i * 32 + '%'; m.append(c); }); const w = d.el.querySelector('.dw'); w.className = 'dw one'; w.innerHTML = ''; w.append(m); done(`${t}擺好了：${s.replace('<br>', '')}，整趟都有效。`, 'slam'); } }))); } },
    { g: 3, n: 27, ic: 'bag', t: '牛皮紙袋', d: '三個一樣的袋子挑一個，裡面是錢、唱片或配件，都是好東西。', run(d) { if (!room()) return; const in3 = shuf(['m', 'r', 'g']); draw3(d, in3.map(x => ({ ic: 'bag', t: '挑這個', s: '', fn() { if (x === 'm') { cash(1000); done('裡面是 $1,000。', 'coin'); } else if (x === 'r') { const q = rec(139, 5); S.bag.push(q); done(`裡面是${J(q)}，進背包了。`, 'crate'); } else { S.shop.push('防塵套'); draw(); S.shop.pop(); msg('裡面是一件配件：防塵套。', 'res'); sfx('pocket'); } } }))); } }
  ];
  const GROUPS = [['補你自己', ''], ['補唱片', ''], ['補下一場', '打完就沒了'], ['補整趟', '一直有效']];
  function shut(d) { const w = d.el.querySelector('.dw'); if (w) w.remove(); }
  function shutAll(x) { SUP.forEach(d => { if (d !== x) shut(d); }); }
  function draw3(d, ops, cls) {
    const w = el('div', 'dw' + (cls ? ' ' + cls : '')); msg(ops.length > 1 ? '下面挑一個' : '按一下就修好', 'ask');
    ops.forEach(o => { const b = el('button', 'op'); b.type = 'button'; if (o.cv) b.append(cover(o.cv)); else if (o.pp) { const im = new Image(); im.className = 'pp'; im.alt = ''; im.src = CH.toDataURL(CH.npc(o.pp), 'idle', 0, { scale: 6 }); b.append(im); } else { const c = icon(o.ic); if (o.col) { const g = c.getContext('2d'); g.fillStyle = P[o.col]; [[6, 4, 12, 1], [6, 13, 12, 1], [6, 5, 2, 8], [16, 5, 2, 8]].forEach(q => g.fillRect(...q)); } b.append(c); } b.append(el('span', '', `${o.t}${o.s ? `<small>${o.s}</small>` : ''}`)); b.addEventListener('click', () => { wake(); if (!o.keep) shut(d); o.fn(); }); w.append(b); });
    d.el.querySelector('.f').before(w);
  }
  function polish(d, r) {
    const s0 = r.s; let k = 0; const w = el('div', 'dw one'), p = el('div', 'pol', '<div class="big"></div><div class="rt"><div class="heat"><i></i><i></i><i></i><i></i></div><b></b><div class="bs"></div></div>'), big = p.querySelector('.big'), tx = p.querySelector('b'), bs = p.querySelector('.bs'), go = btn('再拋一次'), no = btn('收手', 'go'); big.append(cover(r)); bs.append(go, no); w.append(p); d.el.querySelector('.f').before(w);
    const show = () => { p.querySelectorAll('.heat i').forEach((e, i) => { e.className = i < k ? ['a', 'a', 'b', 'd'][i] : ''; }); tx.textContent = k ? `+${k} 星，${['', '還溫溫的', '有點燙了', '冒煙了！'][k]}` : '還沒開始'; no.disabled = !k; go.textContent = k ? '再拋一次' : '拋'; };
    go.addEventListener('click', () => { fxc(big, 'spin'); sfx('scratch'); if (Math.random() < [0, .3, .5, .75][k]) { r.s = s0; r.g = Math.max(0, r.g - 2); fxc(r.el, 'bad'); shut(d); draw(); msg(`拋過頭了，${J(r)}刮花，加的星沒了。`, 'bad'); sfx('hurt'); return; } k++; r.s++; draw(); fxc(r.el, 'pop'); show(); if (k > 2 || r.s >= 7) { shut(d); done(`${J(r)}拋到 ${r.s} 星，不能再拋了。`, 'win'); } });
    no.addEventListener('click', () => { shut(d); done(`收手：${J(r)} +${k} 星。`); }); show(); msg('拋一次 +1 星，見好就收', 'ask');
  }

  // ---------------------------------------------------------------- 頁面
  const list = $('list'), KEY = 'dipSupply_v17'; let picks = new Set(), habit = '';
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); picks = new Set(o.p || []); habit = o.h || ''; } catch (_) {}
  SUP.forEach((d, i) => {
    if (!i || SUP[i - 1].g !== d.g) list.append(el('div', 'grp', `<h2>${GROUPS[d.g][0]}</h2><span>${GROUPS[d.g][1]}</span>`));
    const a = el('article', 'sp', `<div class="m"><div class="ib"></div><div><div class="t"><span class="idn">${d.n}</span><h3>${d.t}</h3>${d.rk ? '<span class="rk">我推薦</span>' : ''}</div><p class="d">${d.d}</p></div></div><div class="f"></div>`); a.querySelector('.ib').append(icon(d.ic));
    const u = btn('用用看'), w = btn('要這個', 'want'); a.querySelector('.f').append(u, w); d.el = a; d.want = w; d.use = u;
    u.addEventListener('click', () => { wake(); stopPick(); shutAll(); d.run(d); }); w.addEventListener('click', () => { wake(); picks.has(d.n) ? picks.delete(d.n) : picks.add(d.n); sfx('select'); sync(); }); list.append(a);
  });
  const text = () => { const L = [...picks].sort((a, b) => a - b), t = []; if (L.length) t.push('補給我要 ' + L.join('、')); if (habit) t.push('客人的習慣：' + habit); return t.join('；'); };
  function sync() {
    const L = [...picks].sort((a, b) => a - b); SUP.forEach(d => { const on = picks.has(d.n); d.el.classList.toggle('on', on); d.want.textContent = on ? '✓ 要' : '要這個'; d.want.setAttribute('aria-pressed', on); });
    D.querySelectorAll('[data-h]').forEach(b => { const on = b.dataset.h === habit; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    $('barTx').textContent = L.length ? `選了 ${L.length} 種：${L.join('、')}` : '還沒選'; $('copy').disabled = !text(); try { localStorage.setItem(KEY, JSON.stringify({ p: L, h: habit })); } catch (_) {}
  }
  D.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => { wake(); habit = habit === b.dataset.h ? '' : b.dataset.h; sfx('select'); sync(); }));
  $('copy').addEventListener('click', async () => { const t = text(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { const x = D.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-999px'; D.body.append(x); x.select(); try { ok = D.execCommand('copy'); } catch (_) {} x.remove(); } sfx(ok ? 'win' : 'lose'); $('copy').textContent = ok ? '複製好了' : '沒複製到'; clearTimeout(tmr); tmr = setTimeout(() => { $('copy').textContent = '複製'; }, 1600); });
  $('snd').addEventListener('click', () => { SND.on = !SND.on; if (FX) FX.setSound(SND.on); $('snd').textContent = SND.on ? '聲音 開' : '聲音 關'; $('snd').setAttribute('aria-pressed', SND.on); });
  $('recgo').addEventListener('click', () => { wake(); picks = new Set(SUP.filter(d => d.rk).map(d => d.n)); sfx('win'); sync(); });
  $('fight').addEventListener('click', () => { wake(); if (S.hp <= 6 || S.bag.length > 7) { reset(); msg('重來一次：背包回到一開始的樣子。', 'res'); return; } fight(); });
  reset(); msg('你的背包（示意）：左上是最高那一派幾星，下面是片況。'); sync(); if (FX) FX.init();
  // 最上面那條店景：兩個人＋兩樣補給浮在東西上面
  (() => { const s = $('sky'); [['girl', 96, 72], ['e1', 214, 78]].forEach(([id, x, y]) => { const a = el('div', 'ac'), im = new Image(); im.alt = ''; im.src = CH.toDataURL(CH.npc(id), 'idle', 0, { scale: 6 }); a.append(im); a.style.left = x + 'px'; a.style.top = y + 'px'; s.append(a); }); [['tea', '74%', 14], ['poster', '6%', 20]].forEach(([k, x, y], i) => { const b = el('div', 'bub'); b.append(icon(k)); b.style.left = x; b.style.top = y + 'px'; b.style.animationDelay = i * .4 + 's'; s.append(b); }); })();
  window.__sup = { SUP, get S() { return S; }, get picking() { return !!picking; } };
})();

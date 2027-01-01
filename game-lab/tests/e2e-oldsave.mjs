// tests/e2e-oldsave.mjs — 上一版打到一半的存檔，接到這一版繼續玩（店主手機上的進度每次改版都是這樣過來的；2026-12-22 v10 起）
//
//   LAB_BASE=http://localhost:8790 OLD_V=139 node tests/e2e-oldsave.mjs
//
// 第一段：上一版從新帳號真的玩（序章 → 教學六手 → 第 1 位 → 第 2 位），到了 PICK 那幾個時間點各抄一份 localStorage；第 2 位那場另外抄三份：打完一手、剛播王牌還沒出、播完又出一手。
//   上一版從哪來：OLD_BASE＝已經開好的伺服器；沒給＝找 index.html 寫 ?v=<OLD_V> 的最後一筆提交（OLD_V 也沒給＝比現在小的那一號），git archive 到暫存資料夾、自己開一個伺服器（只關自己開的）。
// 第二段：每一份放進這一版 → 標題按「繼續」→ 再過兩位客人。每一份都要：接得起來、主控台沒有錯誤、每一場的王牌格子點得開、整頁不捲、底下寫的張數＝背包＋王牌；
//   正在打的那一場照開打時的規則（duel.p.ability.v10 跟存檔裡一樣），下一場起是這一版的；教學打到一半的：劇本後來改過＝從這一版的教學第 1 手重新開打、沒改過＝接著打，兩種都剛好第 7 手打完（ui.js tutStale）。
//   教學打到一半已經按過「跳過教學」的（第 3 手那份另外改成按過）：不重教，照舊接在原來那一手、他的聲望不變（ui.js tutStale）。
//   樂歷（店主 2026-12-23「樂歷 Lv 3 就改成開打換一張台上的唱片」）：LV3 那幾份另外把樂歷改成 Lv 3 再接一次＝正在打的那一場沒有、下一場起有；原本那幾份（樂歷沒到）一路都沒有。
//   LAB_V16=1 LAB_HINTS=0 LAB_BASE=… node tests/e2e-oldsave.mjs＝出貨的樣子：舊存檔讀進來就換成開打前畫面那一套（engine move16），每一場都從那一頁按「開打」。
// 環境變數：LAB_SIZES（預設 393x671）、OLD_TIERS（預設 hall,pearl,heresy）、OLD_P（第二段同時幾頁，預設 2）、OLD_ONLY（名字含這幾個字的才接，逗號分開）、OLD_SHOT＝資料夾（接起來那一刻、每一場、最後各存一張）
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync, spawn } from 'child_process';
import { launch, newPage, sleep, jsClick, openTitle, answerBargain, tapAt, tutTap, record, results, Q, SIZES } from './e2e-lib.mjs';

const TIERS = (process.env.OLD_TIERS || 'hall,pearl,heresy').split(',').filter(Boolean), P = Math.max(1, +(process.env.OLD_P || 2)), ONLY = (process.env.OLD_ONLY || '').split(',').filter(Boolean), SHOT = process.env.OLD_SHOT || '';
const [W, H] = process.env.LAB_SIZES ? SIZES[0] : [393, 671], size = `${W}x${H}`, KEY = 'dipGameLab_v1';
const SEEDS = { hall: '20261106', pearl: '20261210', heresy: '20261327' };
let SRV = null;

async function oldBase() {
  if (process.env.OLD_BASE) return process.env.OLD_BASE.replace(/\/+$/, '');
  const root = new URL('../../', import.meta.url).pathname.replace(/\/+$/, ''), git = a => execFileSync('git', ['-C', root].concat(a), { maxBuffer: 1 << 28 }).toString();
  const verOf = tx => +((/\?v=(\d{2,})/.exec(tx) || [])[1] || 0), now = verOf(fs.readFileSync(root + '/game-lab/index.html', 'utf8')), want = +(process.env.OLD_V || 0);
  let sha = null, ver = 0;
  for (const c of git(['rev-list', '--max-count=200', 'HEAD', '--', 'game-lab/index.html']).trim().split('\n')) { const v = verOf(git(['show', c + ':game-lab/index.html'])); if (want ? v === want : v && v < now) { sha = c.slice(0, 12); ver = v; break; } }
  if (!sha) throw new Error('找不到上一版的提交（OLD_V＝' + (want || '沒給') + '、現在 ?v=' + now + '；CI 的淺複製要先抓歷史）');
  const dir = path.join(os.tmpdir(), 'dip-oldsave-' + sha);
  if (!fs.existsSync(dir + '/game-lab/index.html')) {
    fs.mkdirSync(dir, { recursive: true }); execFileSync('bash', ['-c', `git -C "${root}" archive ${sha} game-lab | tar -x -C "${dir}"`]);
    for (const f of fs.readdirSync(root)) if (f !== 'game-lab' && f !== '.git' && !fs.existsSync(dir + '/' + f)) fs.symlinkSync(root + '/' + f, dir + '/' + f);
  }
  const srv = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((res, rej) => { let b = ''; const on = d => { b += d; const m = /port (\d+)/.exec(b); if (m) res(+m[1]); }; srv.stdout.on('data', on); srv.stderr.on('data', on); setTimeout(() => rej(new Error('上一版的伺服器沒起來 ' + b)), 10000); });
  SRV = srv; console.log(`上一版＝?v=${ver}（${sha}），這一版＝?v=${now}`);
  return `http://127.0.0.1:${port}`;
}

// 現在是哪個畫面（新舊版共用的讀法）
const look = page => page.evaluate(k => {
  const q = s => document.querySelector(s), T = window.DipLabTut && window.DipLabTut.debug ? window.DipLabTut.debug() : null, L = window.__lab, r = L && L.run, A = window.DipLabDuel && window.DipLabDuel.api ? window.DipLabDuel.api() : null, v = A ? A.view() : null;
  return { s: L && L.screen(), sheet: (q('#panel > .lb-sheet') || {}).className || '', arming: !!q('#panel > .lb-sheet.arming, .lb-dq .menu.arming'), menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, choice: !!q('.lb-dq .nx.on.choice'), ec: !!q('.ec-drawer [data-a=tog]'),
    ti: !!q('.lb-sheet.tutintro .say .nx.on'), tut: T && T.shown ? { id: T.shown, mode: T.mode, bump: !!T.bump, point: T.point } : null, duel: !!A, n: v ? v.n : null, over: !!(v && v.over), used: !!(v && v.apex && v.apex.used), v10: v && v.apex ? !!v.apex.v10 : null,
    pos: r ? r.pos : 0, pro: r ? r.prologue || null : null, ls: localStorage.getItem(k) };
}, KEY);
// 走一步：看是哪個畫面就做哪件事。duel(x)＝對決怎麼打（沒給＝自動打到領獎）
const AU = new WeakMap();
async function auto(page, x) {                            // 一場叫一次（一直叫會一直重新計時、永遠不出），十秒沒動靜再叫
  const a = AU.get(page) || {}, k = x.pos + '|' + x.n + '|' + x.used, now = Date.now();
  if (a.pos !== x.pos || now - a.at > 10000) { await page.evaluate(() => window.__lab.autoplay('thoughtful', { until: 'reward' })).catch(() => {}); AU.set(page, { pos: x.pos, k, at: now }); }
  else if (a.k !== k) AU.set(page, Object.assign(a, { k, at: now }));
  await sleep(250);
}
async function step(page, x, tier, duel, skip) {       // skip＝這一份按過「跳過教學」：序章那一場也自動打
  if (x.arming) return sleep(80);
  if (x.ec || /bargain/.test(x.sheet)) { await sleep(300); await answerBargain(page); return sleep(900); }
  if (/tutintro/.test(x.sheet)) { if (!x.ti) return sleep(80); await sleep(300); await jsClick(page, '.lb-sheet.tutintro .say'); return sleep(120); }
  if (/guess/.test(x.sheet)) { await sleep(300); await jsClick(page, '.lb-sheet.guess [data-pick]'); return sleep(250); }
  if (/acepick/.test(x.sheet)) { await sleep(300); await page.evaluate(t => { const e = document.querySelector(`.lb-sheet.acepick .lb-ct[data-tier="${t}"] .acex`); if (e && !e.closest('.sel')) e.click(); }, tier); await sleep(200); await jsClick(page, '.lb-sheet.acepick [data-a=ok]'); return sleep(500); }
  if (/recs/.test(x.sheet)) { await sleep(300); await jsClick(page, '.lb-sheet.recs [data-a=ok]'); return sleep(600); }
  if (x.menu) { await sleep(350); await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]'); return sleep(250); }
  if (x.duel) {
    if (x.tut && (x.tut.mode === 'say' || x.tut.mode === 'do')) { if (x.tut.bump) return sleep(80); await sleep(420); if (x.tut.mode === 'say') await page.touchscreen.tap(W / 2, H - 30); else await tutTap(page, W, H, x.tut); return sleep(250); }   // v12：自己挑的那一步沒有手指，照共用的走法點一張寫「剋他」的
    if (x.pro === 'pending' && !skip) return sleep(100);
    return duel ? duel(x) : auto(page, x);
  }
  if (x.sheet) {
    await sleep(400);
    await page.evaluate(() => { const p = document.querySelector('#panel > .lb-sheet'); if (!p) return; const gear = p.classList.contains('p12r') && !p.querySelector('.sel') && p.querySelector('[data-r]'); if (gear) return gear.click();   // v12 P-5：序章選配件先點一件框起來，下一步才按「就帶這件」
      const pick = p.querySelector('[data-pick]:not(.sel)'), ok = [...p.querySelectorAll('[data-a=ok],[data-a=take],[data-a=go],[data-a=next],[data-a=close],[data-a=skip]')].find(e => !e.disabled);
      if (pick && !p.querySelector('.sel')) return pick.click(); if (ok) return ok.click(); const any = p.querySelector('.lb-btn:not([disabled])'); (any || p).click(); });
    return sleep(350);
  }
  if (x.s === 'night') { await sleep(500); await jsClick(page, '[data-a=go]'); return sleep(500); }
  if (x.s === 'pre') { await sleep(500); await jsClick(page, '[data-a=fight]'); return sleep(500); }   // v16：點唱盤台先到開打前畫面（LAB_V16=1 才會走到）
  if (x.s === 'scene') { await jsClick(page, '.lb-dq'); return sleep(200); }
  return sleep(150);
}
const J = s => { try { return JSON.parse(s); } catch (_) { return null; } };
const PICK = [
  ['序章：拿到名盤', (x, r) => r.prologue === 'pending' && !r.duel && x.s === 'scene' && r.bag.length < 8],
  ['序章：九張到齊', (x, r) => r.prologue === 'pending' && !r.duel && x.s === 'scene' && r.bag.length >= 8 && !x.sheet],
  ['唱盤前', (x, r) => r.prologue === 'pending' && /tutintro/.test(x.sheet)],
  ['教學第 3 手', (x, r) => r.prologue === 'pending' && r.duel && r.duel.n === 3],
  ['教學最後一手', (x, r) => r.prologue === 'pending' && r.duel && (r.duel.n === 6 || r.duel.p.aceUsed)],
  ['教學打完', (x, r) => r.prologue === 'done' && x.s === 'scene'],
  ['第 1 位之前', (x, r) => x.s === 'night' && r.pos === 1],
  ['第 1 位開打', (x, r) => x.duel && r.pos === 1 && r.prologue === 'done' && r.duel],
  ['第 1 位領獎', (x, r) => x.s === 'reward' && r.pos === 1],
  ['第 2 位之前', (x, r) => x.s === 'night' && r.pos === 2],
];

async function capture(b, base, tier) {                   // 第一段
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), out = [], t0 = Date.now(), done = () => out.length >= PICK.length + 3;
  await openTitle(page, `${base}/game-lab/index.html?debug=1&seed=${SEEDS[tier] || SEEDS.hall}&fast=1`); await jsClick(page, '[data-a=push]');
  const add = async (name, ls) => { ls = ls || await page.evaluate(k => localStorage.getItem(k), KEY); if (!out.some(o => o.name === name)) out.push({ name, ls }); };
  const hand = async n => {                               // 出一手、點掉結果框，等到下一手
    await page.evaluate(() => window.DipLabDuel.api().play(window.DipLabEngine.legalActions(window.__lab.rawDuel()).filter(q => !q.ace)[0])).catch(() => {});
    for (let k = 0; k < 30; k++) { await sleep(350); const x = await look(page); if (!x.duel || x.over || (x.n > n && !(await page.evaluate(() => window.DipLabDuel.api().busy())))) break; await page.mouse.click(W / 2, H * .57); } await sleep(500);
  };
  while (!done() && Date.now() - t0 < 300000) {
    let x; try { x = await look(page); } catch (_) { await sleep(300); continue; }
    const s = J(x.ls), r = s && s.run; if (r) for (const [name, f] of PICK) if (!out.some(o => o.name === name) && f(x, r)) out.push({ name, ls: x.ls });
    await step(page, x, tier, async x => {
      if (x.pos !== 2) return auto(page, x);
      await sleep(2200); await hand(x.n); await add('第 2 位：打完一手');
      for (let k = 0; k < 5; k++) {                       // 播王牌：這一手播不了（聲望是滿的）就再出一手
        const ok = await page.evaluate(async () => { const A = window.DipLabDuel.api(), v = A && A.view(); if (!v || !v.apex || v.apex.used || v.apex.can === false) return false; A.apex(true); await new Promise(r => setTimeout(r, 500)); await A.fireApex(); return !!A.view().apex.used; }).catch(() => false);
        if (ok) break; const y = await look(page); if (!y.duel || y.over) break; await hand(y.n);
      }
      await sleep(1500); await add('第 2 位：剛播名盤、還沒出'); await hand((await look(page)).n); await add('第 2 位：播完又出一手');
    });
  }
  const e = (page._errors || []).slice(0, 3); await ctx.close();
  record(`${tier} 上一版抄存檔`, size, done(), `${out.length}/${PICK.length + 3} 份（${out.map(o => o.name).join('、')}）${Math.round((Date.now() - t0) / 1000)} 秒${e.length ? '；上一版自己的錯誤 ' + JSON.stringify(e) : ''}`);
  return out;
}

const SKIP = ['教學第 3 手'];
const LV3 = ['第 1 位之前', '第 1 位開打', '第 2 位：打完一手'];
async function resume(b, tier, S) {                       // 第二段
  const s0 = J(S.ls); if (S.lv3) { s0.career = Object.assign({ spent: {}, off: false }, s0.career, { xp: 400, drawn: [2, 3] }); s0.run.prologue = null; }   // 樂歷已經 Lv 3 的人，正在玩的是第二趟以後（序章那一趟本來就不吃樂歷的獎勵）
  if (S.skip) { s0.run.tut = false; s0.tutorialDone = true; }   // 上一版的「跳過教學」就是記這兩格（劇本留在 duel 裡沒拿掉）
  const ls0 = S.lv3 || S.skip ? JSON.stringify(s0) : S.ls, r0 = s0.run, was10 = !!(r0.duel && r0.duel.p && r0.duel.p.ability && r0.duel.p.ability.v10), mid = !!r0.duel && r0.prologue !== 'pending', { ctx, page } = await newPage(b, W, H, { v9: '1' }), bad = [], seen = {}, t0 = Date.now(); let sw = 0;
  const shot = k => (SHOT ? page.screenshot({ path: path.join(SHOT, `${tier}-${S.name}-${k}.png`.replace(/[：、\s]/g, '')) }).catch(() => {}) : null);
  try {
    await ctx.addInitScript(([k, ls]) => { try { if (!sessionStorage.getItem('put')) { localStorage.setItem(k, ls); sessionStorage.setItem('put', '1'); } } catch (_) {} }, [KEY, ls0]);
    await openTitle(page, Q('&fast=1')); if (!(await page.$('[data-a=cont]'))) bad.push('標題沒有「繼續」');
    await jsClick(page, '[data-a=cont]'); await sleep(2600); const x0 = await look(page); await shot('1接起來');
    if (mid && !(x0.duel && x0.pos === r0.pos && x0.n === r0.duel.n && x0.used === !!r0.duel.p.aceUsed)) bad.push(`正在打的那一場沒接上（第 ${x0.pos} 位第 ${x0.n} 手、用過名盤 ${x0.used}；存檔是第 ${r0.pos} 位第 ${r0.duel.n} 手、${!!r0.duel.p.aceUsed}）`);
    if (S.skip && !(x0.duel && x0.n === r0.duel.n && !x0.tut && await page.evaluate(() => window.__lab.rawDuel().e.hp) === r0.duel.e.hp)) bad.push(`按過跳過教學的存檔沒有照舊接上（接起來是第 ${x0.n} 手；存檔是第 ${r0.duel.n} 手、他 ${r0.duel.e.hp}）`);
    const tut0 = !S.skip && r0.prologue === 'pending' && r0.duel && r0.duel.script ? await page.evaluate(([t, sc, max]) => { const T = window.DipLabEngine.tutOf(window.DipLabContent, t), k = x => JSON.stringify([x.plays.map(p => p.id + p.attr), x.hints, x.hand]); return { same: max === T.hp && k(sc) === k(T.script[t]) }; }, [tier, r0.duel.script, r0.duel.e.max]) : null; let tutN = 0;
    if (tut0 && !(x0.duel && x0.n === (tut0.same ? r0.duel.n : 1))) bad.push(`教學打到第 ${r0.duel.n} 手的存檔，劇本或他的聲望${tut0.same ? '一樣' : '改過'}，接起來是第 ${x0.n} 手`);
    let end = null;
    while (Date.now() - t0 < 200000) {
      let x; try { x = await look(page); } catch (_) { await sleep(300); continue; }
      if (tut0 && x.duel && x.pro === 'pending') tutN = Math.max(tutN, x.n | 0);
      if (x.s === 'night' && x.pro !== 'pending' && x.pos >= r0.pos + 2) { end = x; break; }
      if (x.s === 'end') { end = x; break; }                      // 打輸了＝這一趟到這裡（自動打的手氣），不算接不起來
      await step(page, x, tier, async x => {
        if (!seen[x.pos]) {
          seen[x.pos] = 1; await sleep(700);
          if (x.v10 !== (mid && x.pos === r0.pos ? was10 : true)) bad.push(`第 ${x.pos} 位的名盤規則不對（v10 ${x.v10}）`);
          if (x.n === 1 && r0.prologue !== 'pending') {     // 開打換一張：樂歷 Lv 3 起、背包有剩、不是改版前開打的那一場
            const w = await page.evaluate(() => { const g = window.DipLabDuel.debug() || {}, v = window.DipLabDuel.api().view(); return { on: !!(g.swap && g.swap.on), el: !!document.querySelector('.dl .v9pl .swt'), pool: v.pool }; }), want = !!S.lv3 && !(mid && x.pos === r0.pos) && w.pool > 0;
            if (w.on !== want || w.el !== want) bad.push(`第 ${x.pos} 位開打換一張不對（要 ${want}、${JSON.stringify(w)}）`); else if (want) sw++;
          }
          await tapAt(page, '.dl .hand .tile.ace .cvw').catch(() => {}); await sleep(650);
          const o = await page.evaluate(() => ({ page: !!document.querySelector('.dl .a10go'), old: !!document.querySelector('.dl .apx-box:not([hidden])'), sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] }));
          if (x.v10 ? !o.page : !o.old) bad.push(`第 ${x.pos} 位點名盤沒有打開`); if (o.sc[0] > 0 || o.sc[1] > 0) bad.push(`第 ${x.pos} 位整頁會捲 ${o.sc}`);
          await shot('2第' + x.pos + '位'); await page.keyboard.press('Escape'); await sleep(300);
        }
        await auto(page, x);
      }, S.skip);
    }
    if (tut0 && tutN !== 7) bad.push(`教學不是第 7 手打完（到第 ${tutN} 手）`);
    await sleep(600); await shot('3最後'); if (!end) { const x = await look(page); bad.push(`卡住了（${x.s} ${x.sheet} 第 ${x.pos} 位）`); }
    const f = await page.evaluate(() => { const r = window.__lab.run, e = document.querySelector('.lb-bagline .bag'); const K = window.DipLabCond, last = K && r && K.on(r) ? r.bag.filter(id => (K.of(id, r) || {}).last).length : 0; const E = window.DipLabEngine, dirty = K && r && K.on(r) && E.condWashList ? r.bag.filter(id => { const c = E.effCard(window.DipLabContent, r, id).cnd; return !!(c && c.noisy); }).length : 0; return r && e ? { bag: r.bag.length, last, dirty, line: e.innerText.replace(/\s+/g, ' ').trim() } : null; });   // last＝背包裡快壞（FAIR）的張數；dirty＝沒有快壞的時候寫「雜音 n 張」（v15）
    if (end && end.s === 'night' && !(f && +(/(\d+)/.exec(f.line) || [])[1] === (f.last || (/雜音/.test(f.line) ? f.dirty : f.bag + 1)) && (!f.last || /快壞/.test(f.line)))) bad.push('底下的張數不對 ' + JSON.stringify(f));
    const e = (page._errors || []).filter(t => !/net::|Failed to load resource/.test(t)); if (e.length) bad.push('錯誤 ' + JSON.stringify(e.slice(0, 3)));
    if (S.lv3 && !sw && end && end.s === 'night') bad.push('樂歷 Lv 3 接起來之後一場都沒有開打換一張');
    record(`${tier} ${S.name}${S.lv3 ? '（樂歷 Lv 3）' : S.skip ? '（按過跳過教學）' : ''}`, size, !bad.length, bad.length ? bad.join('；') : `接起來＝${x0.duel ? '對決第 ' + x0.n + ' 手' : x0.s}${tut0 ? `（劇本${tut0.same ? '一樣' : '改過'}、教學第 ${tutN} 手打完）` : ''}，一路到第 ${end.pos} 位（${end.s}）、看過 ${Object.keys(seen).length} 場的名盤、「${f && f.line}」、${Math.round((Date.now() - t0) / 1000)} 秒`);
  } catch (e) { record(`${tier} ${S.name}`, size, false, 'exception ' + String((e && e.message) || e).slice(0, 300)); }
  await ctx.close();
}

const b = await launch();
try {
  if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const base = await oldBase(), all = [];
  for (let i = 0; i < TIERS.length; i += P) (await Promise.all(TIERS.slice(i, i + P).map(async t => (await capture(b, base, t)).map(S => [t, S])))).forEach(x => all.push(...x));
  all.push(...all.filter(x => LV3.includes(x[1].name)).map(([t, S]) => [t, Object.assign({}, S, { lv3: true })]));
  all.push(...all.filter(x => SKIP.includes(x[1].name) && !x[1].lv3).map(([t, S]) => [t, Object.assign({}, S, { skip: true })]));
  const q = all.filter(([t, S]) => !ONLY.length || ONLY.some(o => (t + ' ' + S.name + (S.lv3 ? '（樂歷 Lv 3）' : S.skip ? '（按過跳過教學）' : '')).includes(o)));
  await Promise.all(Array.from({ length: P }, async () => { for (let x; (x = q.shift());) await resume(b, x[0], x[1]); }));
} catch (e) { record('上一版', size, false, 'exception ' + String((e && e.message) || e)); }
finally { await b.close(); if (SRV) SRV.kill(); }
const ok = results.filter(r => r.ok).length;
console.log(`\n${ok}/${results.length} PASS`);
process.exit(ok === results.length ? 0 : 1);

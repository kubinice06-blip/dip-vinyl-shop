// tests/e2e-v16.mjs — v16：開打前畫面＋挑戰、店裡的「！」、牆上的頂點名盤、鑑定攤（規格 dev/v16/SPEC.md；店主 2026-12-26）
// 跑法：LAB_BASE=http://127.0.0.1:8790 node tests/e2e-v16.mjs（預設五種手機；LAB_SIZES 換尺寸、V16_ONLY=1,2 挑項目）
//   1  開打前畫面九種情況（一般、挑戰三種各開著、達人配件、藏家、藏家配件全有了、只有一樣、講好的還在）：不捲、兩顆鈕都在畫面裡、字不切、≥12 px、嗆聲泡泡不壓到面板
//   2  進出：點「去唱盤台」→ 開打前畫面（還沒開打）→ 挑右邊、開挑戰 → 先不打回店裡（他回一句）→ 再點還記得 → 重新整理還記得 → 開打，他真的變強、對決頂欄寫「兩樣都拿」
//   3  傳說藏家：進場兩句 → 開打前畫面 → 先不打 → 他站在唱盤台等 → 再點不再進場一次；重新整理也一樣
//   4  三種走法（最下面那顆、點唱盤台、點客人）與鍵盤 Enter 都先到這一頁；同一個地方連點 26 下不會點穿到開打
//   5  挑戰打贏（一般）：小結算寫「挑戰贏了」、兩樣都到手；沒開挑戰＝只有挑的那一樣
//   6  挑戰打贏傳說藏家：木箱的唱片、配件都拿；配件全有了＝多給錢
//   7  輸了說情（v171 只有先回店裡）：挑戰不動＝還開著、他一樣強；也可以關掉再打
//   8  第一趟第 1、2 位沒有挑戰、第 3 位有；改版前開的那一趟（店裡、打到一半、領獎、輸了四種存檔）讀檔就換成現在的：一顆「去唱盤台」、開打前畫面、「！」、名盤牆；?v16=0＝來客畫面兩顆鈕、點了就開打、店裡沒有「！」、牆是原本的店長推薦
//   9  十種「！」都點得到、做得完（做對）：錢／聲望／背包真的變、面板不捲、收掉以後那顆「！」不見
//   10 十種都做錯（不買、不換、猜錯、沒按到、嚇到牠）：什麼都沒少、一樣收得掉
//   11 點那個東西本身（貓、收音機、試聽機、老闆、那一箱）也打得開，做完恢復原本的用處；做到一半關掉、重新整理都還在；點外面收；下一位換一批
//   12 第一趟的順序（貓、只露一角、有人來賣、放錯箱）；沒有人叫玩家去點「！」（店主 2026-12-26）
//   13 頂點名盤：牆上十張都是頂點、買得起才買得到、三種籤都貼上、下一張貴 $7,500、那一格寫售出；標題畫面也掛著十張
//   14 買到的頂點名盤：對決當一般唱片出、有兩種籤的加成；賣給老闆是花的一半；不給寄賣
//   15 鑑定攤：第一張免費、兩樣挑一樣貼上、第二張 $1,000；挑到一半重新整理還在挑
//   16 減少動態、心情題庫沒載到（老闆那一題不出）、關掉聲音（收音機那一題不出）
//   17 自動玩：從來客打到領獎，不會卡在開打前畫面
//   18 什麼都沒看過的新玩家，照出貨的設定（提示大量刪減，C.quiet）：第 1、2、3、11 位的來客畫面 → 開打前 → 開打，自動跳出來的提示一句都沒有（第 1 位只有老闆那一句）
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as ot, tapReady, retryDuel, tapHot, passLoot } from './e2e-lib.mjs';
const ONLY = (process.env.V16_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => ot(p, q).catch(() => ot(p, q)), J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a), SHOT = process.env.V16_SHOT || '';
const b = await launch(); let SZ = ''; const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));
const SEEN = { night: true, apexPick: true, v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true, encore: true, v7backs: true, hpLow: true, mkMoons: true, lineup: true, ev16: true };
async function open(W, H, o = {}, extra = '') {
  const { ctx, page } = await newPage(b, W, H, { v9: '1', v16: o.v16 == null ? '1' : o.v16, hints: o.hints || '0', dpr: 1 }); page.setDefaultTimeout(20000); if (o.init) await page.addInitScript(o.init);   // hints '0'＝照出貨的設定（提示刪減）
  if (o.reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 7, money: 9600 }, o, { v16: null, init: null, seen: Object.assign({}, o.fresh ? {} : SEEN, o.seen || {}) }));
  await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; if (src) (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.patch || '');
  await openTitle(page, Q(extra)); if (!o.noCont) { await jsClick(page, '[data-a=cont]'); await night(page); } return { ctx, page };
}
const until = (p, f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const errs = p => (p._errors || []).slice(0, 3), scr = p => C(p, () => window.__lab.screen());
const night = async page => { await waitScreen(page, 'night'); await until(page, () => document.querySelector('.lb-night') && !document.querySelector('.lb-night .arming'), null, 5000); await sleep(900); };
const again = async (page, extra = '') => { await openTitle(page, Q(extra)); await jsClick(page, '[data-a=cont]'); await night(page); };
// 走到開打前畫面（藏家先演完進場）；回一路經過哪幾個畫面
const toPre = async (page, ms = 15000) => { const seen = []; for (const t = Date.now(); Date.now() - t < ms; await sleep(120)) { const s = await scr(page); if (seen[seen.length - 1] !== s) seen.push(s); if (s === 'pre' || s === 'duel') break; await C(page, () => { const d = document.querySelector('.lb-dq'); if (d) d.click(); }); } await sleep(900); return seen; };
const go = async page => { await tapReady(page, '[data-a=go]'); return toPre(page); };
const toDuel = async page => { await until(page, () => window.__lab.screen() === 'duel', null, 15000); return duelReady(page, 30000); };
const st = page => C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, u = E.upOf(r, Cn), w = r.want15 || {}; return { pos: r.pos, up: u && [u.k, u.n, u.on], pick: w.pick == null ? null : w.pick, money: r.money, hp: r.hp, duel: !!r.duel }; });
const pressed = page => C(page, () => [...document.querySelectorAll('.p16-c')].map(e => e.getAttribute('aria-pressed') === 'true' ? 1 : 0).join(''));
const say = page => C(page, () => [...document.querySelectorAll('.ds-say')].filter(e => e.offsetWidth && +getComputedStyle(e).opacity > .3).map(e => e.innerText.replace(/\s+/g, '')).join('|'));
const WANT = (l, r, x = {}) => `r.want15 = Object.assign({ pos: r.pos, l: ${J(l)}, r: ${J(r)}, pick: null, u: [], q: [null, null] }, ${J(x)});`;
const UP = (k, n, on = 0) => `r.up16 = { pos: r.pos, k: '${k}', n: ${n}, on: ${on} };`, NOASK = 'delete r.ask;';
// 一塊畫面量一次：不捲、不超出、字不切、字夠大、兩塊不互蓋、嗆聲泡泡不壓到
const geo = (page, sel, parts) => C(page, ([sel, parts]) => {
  const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, box = document.querySelector(sel); if (!box) return null;
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > .05; }, B = R(box);
  const leaf = [...box.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('[aria-hidden=true]'));
  const P = parts.map(s => [s, [...box.querySelectorAll(s)].filter(vis)[0]]).filter(x => x[1]), hit = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = R(P[i][1]), c = R(P[j][1]); if (a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1) hit.push(P[i][0] + '×' + P[j][0]); }
  const tr = leaf.filter(e => !e.closest('.e16-row, .ec-wall')).map(e => { const g = document.createRange(), n = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()); g.setStart(n[0], 0); g.setEnd(n[n.length - 1], n[n.length - 1].length); return [e, g.getBoundingClientRect()]; }), over = [];
  for (let i = 0; i < tr.length; i++) { const a = tr[i][1]; if (a.right > innerWidth + 1 || a.left < -1) over.push('出界:' + tr[i][0].textContent.slice(0, 10)); for (let j = i + 1; j < tr.length; j++) { const c = tr[j][1]; if (tr[i][0].contains(tr[j][0]) || tr[j][0].contains(tr[i][0])) continue; const ia = a.height * .24, ic = c.height * .24; if (a.left < c.right - 2 && a.right > c.left + 2 && a.top + ia < c.bottom - ic && a.bottom - ia > c.top + ic) over.push('疊到:' + tr[i][0].textContent.slice(0, 8) + '×' + tr[j][0].textContent.slice(0, 8)); } }
  const bub = [...document.querySelectorAll('.ds-say')].filter(vis).map(R);
  return { scroll: box.scrollHeight - box.clientHeight, docY: document.documentElement.scrollHeight - innerHeight, docX: document.documentElement.scrollWidth - innerWidth, h: Math.round(B.h / innerHeight * 100), out: [...box.querySelectorAll('button')].filter(vis).filter(e => { const r = R(e); return !e.closest('.sc') && (r.b > innerHeight + 1 || r.l < -1 || r.r > innerWidth + 1 || r.t < 0); }).map(e => e.textContent.slice(0, 12)),
    cut: leaf.filter(e => { const s = getComputedStyle(e); return s.display !== 'inline' && s.textOverflow !== 'ellipsis' && s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1; }).map(e => e.textContent.slice(0, 14)).concat(over), small: leaf.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.slice(0, 10) + getComputedStyle(e).fontSize), hit, bub: bub.filter(q => q.b > B.t + 2 && q.t < B.b).length };
}, [sel, parts]);
const geoOk = g => !!g && g.scroll <= 1 && g.docY <= 1 && g.docX <= 1 && !g.out.length && !g.cut.length && !g.small.length && !g.hit.length && !g.bub;
const PRE = ['.p16-who', '.p16-vs', '.p16-m', '.p16-pz', '.p16-up', '.p16-f'], preGeo = page => geo(page, '.pre16', PRE);
const CASES = {
  一般: { patch: NOASK + WANT({ k: 'same', a: 'o' }, { k: 'cash' }) + UP('hp', 5) },
  他聲望多: { patch: WANT({ k: 'more' }, { k: 'crate' }) + UP('hp', 14, 1) }, 他品味多: { patch: WANT({ k: 'fresh' }, { k: 'wash', all: 1 }) + UP('atk', 2, 1) }, 他底氣多: { patch: WANT({ k: 'tag' }, { k: 'cash' }) + UP('def', 2, 1) },
  達人的配件: { pos: 9, patch: WANT({ k: 'tag' }, { k: 'gear', c: 'chain' }) + UP('atk', 1) },
  傳說藏家: { pos: 10, patch: 'r.bossIn16 = 10;' + UP('def', 1, 1) }, 藏家配件全有: { pos: 15, patch: 'r.bossIn16 = 15; r.relics = Object.keys(C.relics);' + UP('hp', 9, 1) },
  只有一樣: { pos: 2, patch: WANT(null, { k: 'wash' }, { one: 1 }) + 'delete r.up16;' },
  講好的還在: { patch: WANT({ k: 'more' }, { k: 'cash' }, { pick: 1, f: 1 }) + UP('atk', 1) + 'r.retryPos = r.pos;' }
};
// 店裡的「！」：放一件（或幾件）、回來客畫面
const put = (page, k, t = 0) => C(page, ([k, t]) => {
  const r = window.__lab.run, Cn = window.DipLabContent, E = window.DipLabEngine, ids = Object.keys(Cn.cards).filter(id => (Cn.cards[id].localCover || Cn.cards[id].coverUrl) && !Cn.cards[id].tier && !r.bag.includes(id)).slice(20, 26);
  if (/call|swap/.test(k) && r.bag.length < 14) ids.forEach(id => { r.bag.push(id); r.stats.bought.push(id); });
  r.hp = Math.max(1, r.maxHp - 7); r.money = 9600; const n = E.evPut(r, Cn, k, t); window.__lab.go('night'); return n;
}, [k, t]);
const evMe = page => C(page, () => { const r = window.__lab.run, e = (r.ev16 || { L: [] }).L[0] || {}; return { m: r.money, hp: r.hp, bag: r.bag.length, tk: r.cond.tk || 0, st: e.st, sheet: !!document.querySelector('.lb-sheet.ev16') }; });
const bang = page => C(page, () => ((window.__lab.stage.bangState() || {}).list || []).map(x => x.id + (x.off ? '×' : '')).join());
const evShut = page => C(page, () => { const s = window.DipLabEv.state(); return !s || s.st === 2; });
const tapSel = async (page, sel) => { const q = await C(page, s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!q) return false; await page.touchscreen.tap(q[0], q[1]); return true; };
const near = async (page, f, ms) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await C(page, f)) return true; await sleep(14); } return false; };
const hush = async page => { const q = await C(page, () => { const e = [...document.querySelectorAll('.ds-say.wait')].find(x => x.offsetWidth); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (q) { await page.touchscreen.tap(q[0], q[1]); await sleep(500); } return !!q; };   // 老闆／客人剛好在講話、泡泡蓋在上面＝先點掉他的泡泡（真人也是這樣）
const tapTry = async (page, f, n = 9) => { for (let i = 0; i < n; i++) { const r = await tapHot(page, f); if (r) return r; if (!(await hush(page))) await sleep(500); } return null; };
const openEv = async page => { await tapTry(page, h => h.id === 'ev:0'); return until(page, () => !!document.querySelector('.lb-sheet.ev16'), null, 5000); };
const EV_ALL = ['sell', 'call', 'swap', 'skip', 'corner', 'odd', 'slip', 'cat', 'song', 'quiz'];
async function playEv(page, k, bad) {
  if (k === 'sell') { if (bad) { for (let i = 0; i < 5 && !(await evShut(page)); i++) { await tapSel(page, '.ev16 [data-ev=cut]'); await sleep(380); } } else await tapSel(page, '.ev16 [data-ev=buy]'); }
  if (k === 'call' || k === 'swap') { if (bad) await tapSel(page, '.ev16 [data-ev=no]'); else { await tapSel(page, '.ev16 [data-pick]'); await sleep(300); await tapSel(page, '.ev16 [data-ev=pick]'); } }
  if (k === 'skip') for (let i = 0; i < 4 && !(await evShut(page)); i++) {
    await near(page, bad ? '(()=>{const s=DipLabEv.state();return !!s&&!s.busy&&!!s.z&&(s.nx<s.z[0]-6||s.nx>s.z[0]+s.z[1]+6)})()' : '(()=>{const s=DipLabEv.state();return !!s&&!s.busy&&!!s.z&&s.nx>s.z[0]+2&&s.nx<s.z[0]+s.z[1]*0.55})()', 5000);
    await tapSel(page, '.ev16 [data-ev=hit]'); await sleep(850);
  }
  if (k === 'corner' || k === 'odd' || k === 'song') { const id = await C(page, l => { const e = window.__lab.run.ev16.L[0]; return l ? e.o.find(x => x !== e.id) : e.id; }, bad); await tapSel(page, `.ev16 [data-pick="${id.replace(/"/g, '\\"')}"]`); }
  if (k === 'slip') await tapSel(page, bad ? '.ev16 [data-ev=give]' : '.ev16 [data-ev=keep]');
  if (k === 'cat') for (let i = 0; i < 4 && !(await evShut(page)); i++) { await near(page, bad ? '(()=>{const s=DipLabEv.state();return !!s&&!s.busy&&!s.still})()' : '(()=>{const s=DipLabEv.state();return !!s&&!s.busy&&s.still})()', 7000); await tapSel(page, '.ev16 .e16-cat'); await sleep(900); }
  if (k === 'quiz') { await until(page, () => !!document.querySelector('.ev16 [data-op]'), null, 8000); await sleep(400); await tapSel(page, '.ev16 [data-op="1"]'); await sleep(800); await tapSel(page, bad ? '.ev16 [data-ev=no]' : '.ev16 [data-ev=buy]'); }
  return until(page, () => { const s = window.DipLabEv.state(); return !!s && s.st === 2; }, null, 5000);
}
const item = async (n, W, H, o, extra, f) => { if (!want(n)) return; let ctx, page; try { ({ ctx, page } = await open(W, H, o, extra)); await f(page); } catch (x) { rec(n, false, String(x && x.message).slice(0, 300)); if (SHOT && page) await page.screenshot({ path: `${SHOT}/v16-${n}-${SZ}-x.png` }).catch(() => {}); } finally { if (ctx) await ctx.close(); } };

for (const [W, H] of SIZES) {
  SZ = `${W}x${H}`;
  // ---------------------------------------------------------------- 1 開打前畫面九種情況
  if (want(1)) for (const k of Object.keys(CASES)) await item(1, W, H, CASES[k], '', async page => {
    const seen = await go(page), g = await preGeo(page), t = await C(page, () => document.querySelector('.pre16').innerText.replace(/\s+/g, ' ')), s = await st(page), q = await say(page); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-1-${SZ}-${k}.png` });
    const two = !['傳說藏家', '藏家配件全有', '只有一樣'].includes(k), up = k !== '只有一樣' && k !== '達人的配件' || k === '達人的配件';
    const has = [/聲望/, /品味/, /底氣/, /先不打/, /開打/].every(x => x.test(t)) && (k === '傳說藏家' ? /唱片、配件都拿/.test(t) : k === '藏家配件全有' ? /再多給 \$4,500/.test(t) : two ? (await C(page, () => document.querySelectorAll('.p16-c').length)) === 2 : /免費洗一張/.test(t)) && (k === '只有一樣' ? !/挑戰/.test(t) : up && /挑戰/.test(t)) && !/\{\w+\}|undefined|NaN/.test(t);
    rec(1, seen[seen.length - 1] === 'pre' && !s.duel && geoOk(g) && has && q.length > 4 && !errs(page).length, { k, g, t: t.slice(0, 220), 嗆聲: q, e: errs(page) });
  });
  // ---------------------------------------------------------------- 2 進出都記得、開打他真的變強
  // 375×548：挑戰的開關剛好疊在「去唱盤台」的位置，剛進來 2.5 秒內點同一個地方的第一下不算（spotGuard，擋連點）→ 等 3 秒多再點（原本等 2.4 秒，剛好踩在邊上）
  await item(2, W, H, { patch: NOASK + WANT({ k: 'more' }, { k: 'cash' }) + UP('atk', 1) }, '', async page => {
    const s1 = await go(page), a = await st(page), p0 = await pressed(page), base = await C(page, () => { const P = window.DipLabEngine.preOf(window.__lab.run, window.DipLabContent); return [P.hp, P.atk, P.def]; });
    await tapReady(page, '[data-a=pick][data-want="1"]'); await sleep(250); const p1 = await pressed(page); await tapReady(page, '[data-a=up]'); await sleep(300); const p2 = await pressed(page), u1 = await st(page), q1 = await say(page);
    await tapReady(page, '[data-a=stay]'); await night(page); const q2 = await say(page), back = await scr(page); await go(page); const u2 = await st(page), p3 = await pressed(page);
    await again(page); await go(page); const u3 = await st(page), p4 = await pressed(page); await sleep(2200); await tapReady(page, '[data-a=up]'); await sleep(250); const p5 = await pressed(page); await tapReady(page, '[data-a=up]'); await sleep(250);
    await tapReady(page, '[data-a=fight]'); const d = await toDuel(page), f = await C(page, () => { const D = window.__lab.rawDuel(), c = document.querySelector('.wt-chip'), r = c && c.getBoundingClientRect(); return { atk: D.e.atk, hp: D.e.max, def: D.e.def, chip: c && c.textContent, in: !!r && r.right <= innerWidth + 1 }; });
    rec(2, s1.join() === 'night,pre' && !a.duel && p0 === '10' && p1 === '01' && p2 === '11' && u1.up[2] === true && back === 'night' && q2 && u2.up[2] && p3 === '11' && u3.up[2] && u3.pick === 1 && p4 === '11' && p5 === '01' && d && f.atk === base[1] + 1 && f.hp === base[0] && /都拿/.test(f.chip || '') && f.in && !errs(page).length,
      { s1, p: [p0, p1, p2, p3, p4, p5], u: [u1.up, u2.up, u3.up], 開了他說: q1, 先不打他說: q2, base, f, e: errs(page) });
  });
  // ---------------------------------------------------------------- 3 傳說藏家
  await item(3, W, H, { pos: 5 }, '', async page => {
    const s1 = await go(page); await tapReady(page, '[data-a=stay]'); await night(page); const d1 = await C(page, () => document.querySelector('.go20').textContent), at = await C(page, () => window.__lab.run.bossIn16); const s2 = await go(page);
    await again(page); const d2 = await C(page, () => document.querySelector('.go20').textContent), s3 = await go(page), g = await preGeo(page); await tapReady(page, '[data-a=fight]'); const d = await toDuel(page), n = await C(page, () => window.__lab.run.duelEnemy || (window.__lab.rawDuel() || {}).eid || 'ok');
    rec(3, s1.includes('scene') && s1[s1.length - 1] === 'pre' && at === 5 && /在等你/.test(d1) && !s2.includes('scene') && s2[s2.length - 1] === 'pre' && /在等你/.test(d2) && !s3.includes('scene') && geoOk(g) && d && !errs(page).length, { s1, d1, s2, d2, s3, g, n, e: errs(page) });
  });
  // ---------------------------------------------------------------- 4 三種走法、不會點穿
  if (want(4)) for (const how of ['唱盤台', '客人', 'Enter', '連點']) await item(4, W, H, { patch: NOASK }, '', async page => {
    let r = null; await sleep(600);
    if (how === '唱盤台') r = await tapTry(page, h => h.action === 'duel');
    else if (how === '客人') { for (let i = 0, z = '', n = 0; i < 40 && n < 4; i++) { const q = await C(page, () => { const q = window.__lab.stage.pos('f'); return q ? Math.round(q.x) + ',' + Math.round(q.y) : ''; }); n = q === z ? n + 1 : 0; z = q; await sleep(150); }   /* 他還在走過來：站定了才量（唱盤台搬到前面以後要多走幾步） */ const p = await C(page, () => { const st = window.__lab.stage, q = st.pos('f'), hb = st.host.getBoundingClientRect(), c = q && st.cssOf(q.x, q.y - 14); if (!c) return null; const x = hb.left + (c.x != null ? c.x : c[0]), y = hb.top + (c.y != null ? c.y : c[1]); return { x, y, on: document.elementFromPoint(x, y) === st.shop.canvas }; }); await sleep(1800); if (p && p.on) { await page.touchscreen.tap(p.x, p.y); r = 1; } else r = null; }
    else if (how === 'Enter') { await C(page, () => document.querySelector('.go20').focus()); await page.keyboard.press('Enter'); r = 1; }
    else { const c = await C(page, () => { const S = window.__lab.stage.shop, h = S.hotspots().find(q => q.id === 'x20-bub'), v = S.view(), e = S.canvas.getBoundingClientRect(); return [e.x + (h.rect[0] + h.rect[2] / 2 - v.x) * v.scale, e.y + (h.rect[1] + h.rect[3] / 2 - v.y) * v.scale]; }), seen = []; for (let i = 0; i < 26; i++) { await page.touchscreen.tap(c[0], c[1]); const s = await scr(page); if (seen[seen.length - 1] !== s) seen.push(s); await sleep(130); } const s = await st(page); return rec(4, seen[seen.length - 1] === 'pre' && !s.duel && !errs(page).length, { how, seen, s, e: errs(page) }); }
    if (!r && how !== 'Enter') { const L = await C(page, () => (window.__lab.stage.hotspots() || []).map(h => h.id + '→' + h.action).join(' ')); return rec(4, false, { how, 找不到: L.slice(0, 400) }); }
    const seen = await toPre(page), s = await st(page); rec(4, seen[seen.length - 1] === 'pre' && !s.duel && !errs(page).length, { how, r, seen, e: errs(page) });
  });
  // ---------------------------------------------------------------- 5 挑戰打贏：兩樣都拿
  if (want(5)) for (const on of [1, 0]) await item(5, W, H, { patch: NOASK + WANT({ k: 'more' }, { k: 'cash' }) + UP('atk', 1, on) }, '', async page => {
    await go(page); await tapReady(page, '[data-a=fight]'); await toDuel(page); const m0 = (await st(page)).money;
    await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); d.log.push({ n: 1, pId: r.bag[0], eId: d.e.hand[0].id, pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 7, toP: 0, bluff: 1, pStar: 5, eStar: 4, pHp: d.p.hp, eHp: 0 }); window.__lab.forceWin(); });
    await until(page, () => document.querySelector('.lb-sheet.tally'), null, 20000); await sleep(2200); const t = await C(page, () => document.querySelector('.lb-sheet.tally').innerText.replace(/\s+/g, ' ')), g = await geo(page, '.lb-sheet.tally', []); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-5-${SZ}-${on}.png` });
    const q = await C(page, () => { const r = window.__lab.run, p = r.pending || {}; return { n: ((p.offer || p).cards || (p.loot || {}).cards || []).length, m: r.money, s: r.stats.up16 || null, w: p.want || null, u: p.up16 || null, k: Object.keys(p) }; });
    await jsClick(page, '.lb-sheet.tally [data-a=next]'); await until(page, () => document.querySelectorAll('.lt-c.up').length >= 3, null, 12000); await sleep(1500); const cards = await C(page, () => document.querySelectorAll('.lt-c.up').length);
    const base = 1500; rec(5, (on ? /挑戰贏了/.test(t) && q.s && q.s.win === 1 : !/挑戰贏了/.test(t)) && cards === 4 && (on ? q.m - m0 > base + 400 : true) && g && g.docX <= 1 && !g.small.length && !errs(page).length, { on, t: t.slice(0, 200), 錢多: q.m - m0, q, cards, g, e: errs(page) });
  });
  // ---------------------------------------------------------------- 6 挑戰打贏藏家
  if (want(6)) for (const all of [0, 1]) await item(6, W, H, { pos: 5, patch: 'r.bossIn16 = 5;' + (all ? 'r.relics = Object.keys(C.relics);' : '') + UP('hp', 3, 1) }, '', async page => {
    await go(page); const t0 = await C(page, () => document.querySelector('.pre16').innerText.replace(/\s+/g, ' ')); await tapReady(page, '[data-a=fight]'); await toDuel(page); const a = await st(page), rel0 = await C(page, () => window.__lab.run.relics.length);
    await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); d.log.push({ n: 1, pId: r.bag[0], eId: d.e.hand[0].id, pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 7, toP: 0, bluff: 1, pStar: 5, eStar: 4, pHp: d.p.hp, eHp: 0 }); window.__lab.forceWin(); });
    const seen = []; let tx = '', got = 0; for (const t = Date.now(); Date.now() - t < 60000; await sleep(260)) {
      const q = await C(page, () => { const b = [...document.querySelectorAll('.lb-sheet, .lb-dq, .ep-page, .rw, body')].map(e => e.className).join(' '); const r = window.__lab.run; return { scr: window.__lab.screen(), pend: r && r.pending && r.pending.type, rel: r ? r.relics.length : -1, tx: document.body.innerText.replace(/\s+/g, ' '), pos: r && r.pos, b: b.slice(0, 80) }; });
      const k = q.scr + ':' + (q.pend || '-'); if (seen[seen.length - 1] !== k) seen.push(k); if (/挑戰贏了/.test(q.tx) && !tx) tx = (q.tx.match(/挑戰贏了[^ ]*( [^ ]+)?/) || [''])[0]; if (q.rel > rel0) got = q.rel - rel0;
      if (q.scr === 'night' && q.pos > 5) break; await C(page, () => { try { window.__lab.autoplay('thoughtful', { until: 'night' }); } catch (_) {} });
    }
    const z = await C(page, () => { const r = window.__lab.run; return { rel: r.relics.length, pos: r.pos, m: r.money, s: r.stats.up16 }; });
    rec(6, (all ? /再多給 \$1,500/.test(t0) : /唱片、配件都拿/.test(t0)) && z.s && z.s.win === 1 && (all ? z.m - a.money >= 1500 : z.rel === rel0 + 1) && !errs(page).length, { all, t0: t0.slice(-70), seen, tx, got, z, rel0, m0: a.money, e: errs(page) });
  });
  // ---------------------------------------------------------------- 7 輸了說情
  if (want(7)) for (const way of ['挑戰不動', '先回店裡']) await item(7, W, H, { patch: NOASK + WANT({ k: 'more' }, { k: 'cash' }) + UP('atk', 1, 1) }, '', async page => {
    await go(page); await tapReady(page, '[data-a=fight]'); await toDuel(page); const a1 = await C(page, () => window.__lab.rawDuel().e.atk); await C(page, () => window.__lab.forceLose());
    const got = await until(page, () => { const e = [...document.querySelectorAll('button')].filter(x => x.offsetWidth && !x.closest('.arming')); return e.some(x => /先回店裡/.test(x.textContent)) && !e.some(x => /再一場/.test(x.textContent)); }, null, 25000); await sleep(1400);
    const t = await C(page, () => [...document.querySelectorAll('#panel button, .lb-sheet button')].filter(e => e.offsetWidth).map(e => e.innerText.replace(/\s+/g, ' ')).join(' / ')); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-7-${SZ}.png` });
    const keep = await C(page, () => (document.body.innerText.match(/挑戰還開著[^\n]*/) || [''])[0]);
    if (way === '挑戰不動') { await C(page, () => { const e = [...document.querySelectorAll('button')].filter(x => x.offsetWidth && /先回店裡/.test(x.textContent))[0]; e.click(); }); const d = await retryDuel(page), a2 = await C(page, () => (window.__lab.rawDuel() || { e: {} }).e.atk), s = await st(page); return rec(7, got && d && a2 === a1 && s.duel && keep && !errs(page).length, { way, t, keep, a1, a2, e: errs(page) }); }
    await C(page, () => { const e = [...document.querySelectorAll('button')].filter(x => x.offsetWidth && /店裡/.test(x.textContent))[0]; if (e) e.click(); }); await night(page); const door = await C(page, () => document.querySelector('.go20').textContent); await go(page); const u1 = await st(page), h1 = await C(page, () => document.querySelector('.p16-pz h4').textContent); await sleep(2200); await tapReady(page, '[data-a=up]'); await sleep(300); const u2 = await st(page), h2 = await C(page, () => document.querySelector('.p16-pz h4').textContent);
    await tapReady(page, '[data-a=fight]'); const d = await toDuel(page), a2 = await C(page, () => (window.__lab.rawDuel() || { e: {} }).e.atk); rec(7, got && /再打一次/.test(door) && u1.up[2] === true && u2.up[2] === false && /兩樣/.test(h1) && /還在/.test(h2) && d && a2 === a1 - 1 && !errs(page).length, { way, t, door, h1, h2, a1, a2, e: errs(page) });
  });
  // ---------------------------------------------------------------- 8 第一趟、舊的一趟、?v16=0
  if (want(8)) {
    for (const pos of [1, 2, 3]) await item(8, W, H, { pos, runNo: 1, money: 1000, patch: 's.runs = []; r.v16.first = 1; E.jumpTo(r, C, r.pos);' }, '', async page => { await go(page); const s = await st(page), g = await preGeo(page), up = await C(page, () => !!document.querySelector('.p16-up')); rec(8, up === (pos === 3) && geoOk(g) && !errs(page).length, { 第一趟第幾位: pos, up, g, s, e: errs(page) }); });
    // 改版前開的那一趟（有 v15、沒有 v16）：讀檔就換成現在的（店主 2026-12-26 看到那兩顆鈕：「我說不要這個 為何還在這？」）；四種存檔的地方：店裡、打到一半、領獎、輸了
    for (const where of ['店裡', '打到一半', '領獎', '輸了']) await item(8, W, H, { noCont: true, patch: 'delete r.v16; delete r.up16; delete r.ev16; delete r.wall16;' + ({ 打到一半: 'E.startFight(r, C, {});', 領獎: 'E.startFight(r, C, {}); r.duel.e.hp = 0; r.duel.over = { win: true, by: "hp" }; E.finishFight(r, C);', 輸了: 'E.startFight(r, C, {}); r.duel.p.hp = 0; r.duel.over = { win: false, by: "hp" }; E.finishFight(r, C);' }[where] || '') }, '', async page => {
      await jsClick(page, '[data-a=cont]'); await until(page, () => /^(night|duel|reward|retry|over)$/.test(window.__lab.screen()), null, 15000); await sleep(900); const z0 = await scr(page), v = await C(page, () => Object.keys(window.__lab.run.v16 || {}).join());
      if (where === '打到一半') { await toDuel(page); await C(page, () => window.__lab.forceWin()); } if (where === '打到一半' || where === '領獎') await passLoot(page, { take: true });
      if (where === '輸了') for (let k = 0; k < 60 && await scr(page) !== 'night'; k++) { await C(page, () => { const e = [...document.querySelectorAll('button')].filter(x => x.offsetWidth && /先回店裡/.test(x.textContent))[0], d = document.querySelector('.lb-dq'); if (e) e.click(); else if (d) d.click(); }); await sleep(300); }   // 他那句講完才有選項
      await night(page); await sleep(2700); const z = await C(page, () => ({ 兩顆獎勵鈕: document.querySelectorAll('.wt-b, .wt-one').length, 去唱盤台: !!document.querySelector('.go20'), 牆: (window.DipLabEngine.wallOf(window.__lab.run, window.DipLabContent) || { list: [] }).list.length, 小事: window.DipLabEngine.evOf(window.__lab.run, window.DipLabContent).length }));
      if (SHOT) await page.screenshot({ path: `${SHOT}/v16-8-${SZ}-${where}.png` }); await go(page); const s1 = await scr(page), g = await preGeo(page); await tapReady(page, '[data-a=fight]'); const d = await toDuel(page), s2 = await scr(page);
      rec(8, v === 'up,ev,wall,ap' && z.兩顆獎勵鈕 === 0 && z.去唱盤台 && z.牆 === 10 && z.小事 >= 1 && s1 === 'pre' && geoOk(g) && d && s2 === 'duel' && !errs(page).length, { 舊的一趟: where, z0, v, z, s1, s2, g: geoOk(g) ? undefined : g, e: errs(page) });
    });
    for (const [nm, o, q] of [['?v16=0', { v16: '0' }, '']]) await item(8, W, H, o, q, async page => {
      const z = await C(page, () => ({ wt: document.querySelectorAll('.wt-b, .wt-one').length, go16: !!document.querySelector('.go20'), bang: ((window.__lab.stage.bangState && window.__lab.stage.bangState()) || {}).list || [], wall: window.DipLabEngine.wallOf(window.__lab.run, window.DipLabContent) }));
      await tapReady(page, '.wt-b[data-a=go], [data-a=go]'); const d = await toDuel(page), seen = await scr(page); rec(8, z.wt >= 1 && !z.go16 && !z.bang.length && !z.wall && d && seen === 'duel' && !errs(page).length, { nm, z, seen, e: errs(page) });
    });
  }
  // ---------------------------------------------------------------- 9、10 十種「！」做對、做錯
  for (const bad of [false, true]) { const n = bad ? 10 : 9; await item(n, W, H, {}, '', async page => {
    for (const k of EV_ALL) {
      const got = await put(page, k, bad ? 1 : 0); await sleep(1500); if (!got) { rec(n, false, { k, 出不來: got }); continue; }
      const a = await evMe(page), l0 = await bang(page), op = await openEv(page); await sleep(700); if (!op) { rec(n, false, { k, 點不開: l0 }); continue; }
      const g1 = await geo(page, '.lb-sheet.ev16', []); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-${n}-${SZ}-${k}.png` });
      const kk = await C(page, () => window.__lab.run.ev16.L[0].k), done = await playEv(page, kk, bad); await sleep(900); const c = await evMe(page), g2 = await geo(page, '.lb-sheet.ev16', []), t = await C(page, () => { const s = document.querySelector('.lb-sheet.ev16'); return s ? s.innerText.replace(/\s+/g, ' ') : ''; });
      await tapSel(page, '.ev16 [data-ev=back]'); await until(page, () => !document.querySelector('.lb-sheet.ev16'), null, 4000); await sleep(900); const l1 = await bang(page);
      const d = { m: c.m - a.m, hp: c.hp - a.hp, bag: c.bag - a.bag, tk: c.tk - a.tk }, ok = bad ? (kk === 'slip' ? d.hp > 0 : kk === 'cat' ? d.m === 0 && d.bag === 0 : d.m === 0 && d.hp === 0 && d.bag === 0 && d.tk === 0)
        : { sell: d.bag === 1 && d.m < 0, call: d.bag === -1 && d.m > 0, swap: d.bag === 0 && d.m === 0, skip: d.tk > 0 || d.m > 0, corner: d.m > 0, song: d.m > 0, odd: d.hp > 0, cat: d.hp > 0, slip: d.m > 0 || d.tk > 0 || d.hp >= 0, quiz: d.bag === 1 && d.m < 0 }[kk];
      const fit = g => !!g && g.scroll <= 1 && g.docX <= 1 && !g.out.length && !g.small.length; rec(n, done && ok && fit(g1) && fit(g2) && !/ev:0(?!×)/.test(l1) && !/\{\w+\}|undefined|NaN/.test(t) && !errs(page).length, { k, kk, d, t: t.slice(0, 90), l0, l1, h: [g1 && g1.h, g2 && g2.h], ...(fit(g1) && fit(g2) ? {} : { g1, g2 }), e: errs(page) });
    }
  }); }
  // ---------------------------------------------------------------- 11 點東西本身、關掉、重新整理、點外面、換一批
  await item(11, W, H, {}, '', async page => {
    for (const [k, src] of [['cat', "h.id==='cat'||h.action==='cat'"], ['song', "h.action==='radio'"], ['skip', "h.action==='listen'||h.action==='booth'"], ['quiz', "h.action==='talk:owner'||h.action==='owner'"], ['odd', '']]) {
      if (!(await put(page, k, 2))) { rec(11, false, { k, 出不來: 1 }); continue; } await sleep(1400);
      const bin = await C(page, () => window.__lab.run.ev16.L[0].b), f = new Function('h', 'return ' + (src || `h.action==='bin:${bin}'||h.action==='crate:${bin}'`)), a = await tapTry(page, f), op = await until(page, () => !!document.querySelector('.lb-sheet.ev16'), null, 4000); await sleep(400);
      await C(page, () => { const e = document.querySelector('.ev16 [data-a=close]'); if (e) e.click(); }); await until(page, () => !document.querySelector('.lb-sheet.ev16'), null, 4000); await sleep(800); const l = await bang(page), c = await tapHot(page, f); await sleep(1100); const other = await C(page, k => { const S7 = window.DipLabEv17 && window.DipLabEv17.state(); return !document.querySelector('.lb-sheet.ev16') || (k === 'cat' && !!window.__lab.run.v17 && !!S7 && S7.w === 'cat'); }, k);   // v17：店貓本人＝把牠養熟那一頁
      rec(11, !!a && op && /ev:0/.test(l) && (!c || other) && !errs(page).length, { k, 點: a && a.action, op, 關掉後: l, 再點是原本的用處: other, e: errs(page) }); await again(page);
    }
  });
  await item(11, W, H, {}, '', async page => {
    await put(page, 'cat', 3); await sleep(1400); await openEv(page); await sleep(400); await near(page, '(()=>{const s=DipLabEv.state();return !!s&&!s.busy&&s.still})()', 7000); await tapSel(page, '.ev16 .e16-cat'); await sleep(900); const n1 = await C(page, () => window.__lab.run.ev16.L[0].n);
    await page.touchscreen.tap(Math.round(W / 2), Math.round(H * .16)); const shut = await until(page, () => !document.querySelector('.lb-sheet.ev16'), null, 4000); await again(page); const n2 = await C(page, () => window.__lab.run.ev16.L[0].n), l = await bang(page); await openEv(page); const dots = await C(page, () => document.querySelectorAll('.ev16 .dots i.on').length);
    await C(page, () => { const e = document.querySelector('.ev16 [data-a=close]'); if (e) e.click(); }); await sleep(600); const a = await C(page, () => { const r = window.__lab.run, k0 = r.ev16.L.map(e => e.k).join(); window.DipLabEngine.jumpTo(r, window.DipLabContent, r.pos + 1); window.__lab.go('night'); return [k0, r.ev16.pos === r.pos, r.ev16.L.map(e => e.k).join()]; });
    rec(11, n1 === 1 && shut && n2 === 1 && /ev:0/.test(l) && dots === 1 && a[1] && !errs(page).length, { 摸了: n1, 點外面收: shut, 重新整理後: n2, l, dots, 下一位: a, e: errs(page) });
  });
  // ---------------------------------------------------------------- 12 第一趟的順序與老闆那一句
  await item(12, W, H, { runNo: 1, pos: 2, seen: { ev16: false }, patch: 's.runs = []; r.v16.first = 1; E.jumpTo(r, C, 2);' }, '', async page => {
    await sleep(6000); const told = await C(page, () => [...document.querySelectorAll('.ds-say, .lb-toast, #tutTip .tut-tip:not([hidden])')].map(e => e.innerText).filter(t => /驚嘆號/.test(t))), l = await bang(page); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-12-${SZ}.png` });
    const L = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = JSON.parse(JSON.stringify(window.__lab.run)), o = []; for (let i = 1; i <= 6; i++) { E.jumpTo(r, Cn, i); o.push(((r.ev16 && r.ev16.L) || []).map(e => e.k).join('+')); } return o; });
    const F = await C(page, () => (window.__lab.run.v17 && window.__lab.run.v17.sup ? window.DipLabContent.v17.sup.lead : ['cat', 'corner', 'sell', 'odd']));   // v17：貓、怪聲音讓給新的那幾樣（C.v17.sup.lead）
    rec(12, !told.length && /ev:0/.test(l) && L[0] === '' && F.length === 4 && F.every((k, i) => L[i + 1] === k) && !errs(page).length, { 叫人去點: told, 泡泡: l, L, e: errs(page) });
  });
  // ---------------------------------------------------------------- 13 頂點名盤
  await item(13, W, H, { money: 31000 }, '', async page => {
    const w = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, W = E.wallOf(window.__lab.run, Cn); return { n: W.list.length, apex: W.list.filter(x => !x.reg).length >= 5 && W.list.every(x => x.reg ? E.tagGood(x.tag) : E.rarity(Cn.cards[x.id]) === 'apex'), p: W.price }; });
    await C(page, () => { window.DipLabEcon.openBin('picks'); }); await until(page, () => !!document.querySelector('.ec-wall .ec-th'), null, 8000); await sleep(2200); const g = await C(page, () => { const x = document.querySelector('.ec-drawer'), R = x.getBoundingClientRect(), b = document.querySelector('.ec-buy').getBoundingClientRect(); return { scroll: x.scrollHeight - x.clientHeight, docX: document.documentElement.scrollWidth - innerWidth, th: document.querySelectorAll('.ec-wall .ec-th').length, buy: document.querySelector('.ec-buy').textContent, in: b.bottom <= innerHeight && R.bottom <= innerHeight + 1, t: x.innerText.replace(/\s+/g, ' ').slice(0, 160) }; }); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-13-${SZ}.png` });
    await jsClick(page, '.ec-buy'); await sleep(2400); const a = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run, id = Object.keys(r.wall16.got)[0]; return { id, m: r.money, bag: r.bag.includes(id), tag: E.tagOf(r, id), ace: r.aceId === id, p: E.wallOf(r, Cn).price, sold: E.wallOf(r, Cn).list.filter(x => x.sold).length, cond: E.condOf(r, id).g }; });
    await C(page, () => { const t = [...document.querySelectorAll('.ec-wall .ec-th')]; (t.find(x => !x.classList.contains('sold') && x.classList.contains('r-apex')) || t[1]).click(); }); await sleep(700); const b2 = await C(page, () => { const e = document.querySelector('.ec-buy'); return { t: e.textContent, sold: /售出/.test(document.querySelector('.ec-wall').innerText) }; }); await jsClick(page, '.ec-buy'); await sleep(1600); const m2 = await C(page, () => window.__lab.run.money); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-13b-${SZ}.png` });
    rec(13, w.n === 10 && w.apex && w.p === 15000 && g.scroll <= 1 && g.docX <= 1 && g.in && g.th === 10 && /15,000/.test(g.buy) && a.id && a.m === 16000 && a.bag && a.tag === 'full' && !a.ace && a.p === 22500 && a.sold === 1 && a.cond === 'NEW' && /22,500/.test(b2.t) && b2.sold && m2 === 16000 && !errs(page).length, { w, g, a, b2, m2, e: errs(page) });
    await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run; r.money = 500; }); const poor = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run, x = E.wallOf(r, Cn).list.find(q => !q.sold); return E.choose(r, Cn, { type: 'buy', key: 'picks', cardId: x.id }); }); rec(13, poor && !poor.ok, { 錢不夠: poor && poor.error });
  });
  await item(13, W, H, { noCont: true }, '', async page => { await C(page, () => { localStorage.clear(); }); await openTitle(page, Q('')); await sleep(2500); const w = await C(page, () => { const E = window.DipLabEngine, L = E.wallSample(window.DipLabContent, 'x'); return { n: L.list.length, scr: window.__lab.screen() }; }); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-13t-${SZ}.png` }); rec(13, w.n === 10 && w.scr === 'title' && !errs(page).length, { 標題: w, e: errs(page) }); });
  // ---------------------------------------------------------------- 14 買到的頂點名盤怎麼用
  await item(14, W, H, { money: 60000, patch: NOASK }, '', async page => {
    const ids = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run, o = []; for (const x of E.wallOf(r, Cn).list.slice(0, 2)) { E.choose(r, Cn, { type: 'buy', key: 'picks', cardId: x.id }); o.push(x.id); } return o; });
    const sell = await C(page, ids => { const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run, x = JSON.parse(JSON.stringify(r)), m = x.money, q = E.choose(x, Cn, { type: 'sell', cardId: ids[0] }); return { ok: q.ok, get: x.money - m, paid: r.wall16.got[ids[0]], e: q.error }; }, ids); await C(page, ids => { const r = window.__lab.run; r.bag = ids.concat(r.bag.filter(x => !ids.includes(x)).slice(0, 3)); }, ids);
    await go(page); await tapReady(page, '[data-a=fight]'); const d = await toDuel(page); const h = await C(page, ids => { const D = window.__lab.rawDuel(), i = D.p.hand.findIndex(c => c && ids.includes(c.id)); return { i, star: i >= 0 ? Math.max(D.p.hand[i].c, D.p.hand[i].o, D.p.hand[i].h) : 0, ace: i >= 0 && !!D.p.hand[i].tier }; }, ids);
    await C(page, i => { const t = document.querySelector(`.dl .hand .tile[data-i="${i}"] .cvw`); if (t) t.click(); }, h.i); const op = await until(page, () => !!document.querySelector('.dl.v9open .v9go'), null, 5000); await sleep(500); const t = await C(page, () => (document.querySelector('.dl') || document.body).innerText.replace(/\s+/g, ' ')); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-14-${SZ}.png` });
    await C(page, () => { const e = document.querySelector('.dl.v9open .v9go'); if (e) e.click(); }); await until(page, () => (window.__lab.rawDuel().log || []).length > 0, null, 15000); const l = await C(page, () => { const x = window.__lab.rawDuel().log[0]; return { pId: x.pId, pStar: x.pStar, ace: !!x.ace }; });
    rec(14, sell.ok && sell.get === Math.round(sell.paid / 2) && d && h.i >= 0 && h.star === 7 && !h.ace && op && ids.includes(l.pId) && !l.ace && !errs(page).length, { sell, h, op, l, t: t.slice(0, 120), e: errs(page) });
  });
  // ---------------------------------------------------------------- 15 鑑定攤
  await item(15, W, H, { pos: 11, money: 5000, patch: "E.stallSession(r, C); r.pending.free = []; r.pending.tiles = ['dig', 'fortune', 'doctor', 'snack']; r.pending.left = 3;" }, '', async page => {
    const S = '.lb-sheet.stall', pick = i => C(page, i => { document.querySelectorAll('.lb-sheet.stall [data-pk]')[i].click(); }, i), money = () => C(page, () => window.__lab.run.money);
    await until(page, () => !!document.querySelector('.st-mt[data-k=fortune]'), null, 12000); await sleep(900); await jsClick(page, '.st-mt[data-k=fortune]'); await until(page, () => !!document.querySelector('.lb-sheet.stall [data-pk]'), null, 8000); await sleep(900); const t0 = await C(page, s => document.querySelector(s).innerText.replace(/\s+/g, ' '), S), g0 = await geo(page, S, []); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-15a-${SZ}.png` });
    await pick(2); await sleep(300); await jsClick(page, '[data-a=pay9]'); await until(page, () => !!(window.__lab.run.pending.cur || {}).ap && !!window.__lab.run.pending.cur.ap.id, null, 6000); await sleep(1700); const m1 = await money(), o1 = await C(page, () => ({ n: document.querySelectorAll('.st-apk').length, id: window.__lab.run.pending.cur.ap.id, opts: window.__lab.run.pending.cur.ap.opts })), g1 = await geo(page, S, []); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-15b-${SZ}.png` });
    await again(page); await sleep(700); await C(page, () => { const e = document.querySelector('.st-mt[data-k=fortune]'); if (e && !document.querySelector('.st-apk')) e.click(); }); const still = await until(page, () => document.querySelectorAll('.st-apk').length === 2, null, 8000); await sleep(700);
    await pick(0); await sleep(300); await jsClick(page, '[data-a=pay9]'); await sleep(1300); const got = await C(page, id => window.DipLabEngine.tagOf(window.__lab.run, id), o1.id), g2 = await geo(page, S, []); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-15c-${SZ}.png` });
    await jsClick(page, '[data-a=apMore]'); await sleep(700); await pick(1); await sleep(300); await jsClick(page, '[data-a=pay9]'); await sleep(1900); const m2 = await money(); await pick(1); await sleep(300); await jsClick(page, '[data-a=pay9]'); await sleep(1200); const t3 = await C(page, s => (document.querySelector(s) || document.body).innerText.replace(/\s+/g, ' '), S), fit = g => !!g && g.docX <= 1 && !g.out.length && !g.small.length;
    rec(15, /鑑定攤/.test(t0) && fit(g0) && m1 === 5000 && o1.n === 2 && still && o1.opts.includes(got) && fit(g1) && fit(g2) && m2 === 4000 && !/\{\w+\}|undefined/.test(t0 + t3) && !errs(page).length, { t0: t0.slice(0, 90), m1, o1, still, got, m2, t3: t3.slice(0, 120), g: [g0, g1, g2].map(g => g && [g.scroll, g.h, g.out, g.small]), e: errs(page) });
  });
  // ---------------------------------------------------------------- 16 減少動態、題庫沒載到、聲音關掉
  await item(16, W, H, { reduce: true }, '', async page => { await put(page, 'cat', 4); await sleep(1300); const op = await openEv(page); await sleep(400); const done = await playEv(page, 'cat', false); await sleep(600); await tapSel(page, '.ev16 [data-ev=back]'); await sleep(900); await go(page); const g = await preGeo(page); rec(16, op && done && geoOk(g) && !errs(page).length, { 減少動態: [op, done], g, e: errs(page) }); });
  await item(16, W, H, {}, '&mood=0', async page => { const n = await put(page, 'quiz', 0); await sleep(3000); const l = await bang(page); rec(16, !/ev:0(?!×)/.test(l) && !errs(page).length, { 題庫沒載到: n, l, e: errs(page) }); });
  // ---------------------------------------------------------------- 17 自動玩
  await item(17, W, H, {}, '&fast=1', async page => { const p0 = (await st(page)).pos; await C(page, () => { window.__lab.autoplay('thoughtful', { until: 'reward' }); }); const ok = await until(page, p => { const r = window.__lab.run; return !r || r.over || (r.pending && /reward|level|retry/.test(r.pending.type)) || r.pos > p; }, p0, 60000); rec(17, ok && !errs(page).length, { 從: p0, 到: await C(page, () => [window.__lab.run && window.__lab.run.pos, window.__lab.screen()]), e: errs(page) }); });
  // ---------------------------------------------------------------- 18 什麼都沒看過的新玩家：不提示
  const REC = () => { window.__pop = []; const seen = new WeakMap(); setInterval(() => { document.querySelectorAll('.ds-say.owner, #tutTip .tut-tip:not([hidden]), #tut.on .tut-bub, .lb-toast').forEach(e => { const r = e.getBoundingClientRect(), t = (e.innerText || '').replace(/\s+/g, ' ').trim(); if (!(r.width > 0) || !t || seen.get(e) === t) return; seen.set(e, t); window.__pop.push((e.classList.contains('lb-toast') ? '吐司' : e.closest('#tutTip') ? '小提示' : e.closest('#tut') ? '教學' : '老闆') + '｜' + t); }); }, 60); };
  // 會記「看過」的提示：一則都不該被記到（記到＝它出來過）
  const HINT = /^(tip_|ev16$|v8blind|v8ask|unlockHint|counterSell|aceSwap|lotHint|lotAll|bossSay|mkHint|mkMoons|firstLoot|hpLow|hpCarry|lineup|facFirst|encore$|solo|lv1$|upNote|wear$|v7backs|dailyNew|fastTip|crowdIntro|expertIntro|giftFirst|teaAsk)/;
  for (const pos of [1, 2, 3, 11]) await item(18, W, H, { pos, runNo: 1, fresh: true, noCont: true, seen: { night: pos > 1, apexPick: true, tip_v8tag: false, tip_low: false, tip_may: false, tip_swap: false, tip_alt: false, tip_pool: false, tip_worn: false, tip_atk: false, tip_tell: false, tip_six: false, tip_hid: false, tip_mute: false, hpCarry: false }, init: REC, patch: `s.runs = []; if (r.v16) r.v16.first = 1; E.jumpTo(r, C, ${pos}); r.hp = Math.max(4, Math.round(r.maxHp * 0.6)); r.pending = null; s.seen = { night: ${pos > 1}, apexPick: true };` }, '', async page => {
    await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(6500); if (SHOT) await page.screenshot({ path: `${SHOT}/v16-18-${pos}-${SZ}.png` });
    const at = await C(page, () => window.__pop.splice(0)), said = await say(page), dark = await C(page, () => !!document.querySelector('#tut.on')), first = await C(page, () => window.DipLabContent.v9.duel.ui.shop.night[window.DipLabContent.quiet.night]);
    let after = []; if (await C(page, () => !!document.querySelector('[data-a=go]'))) { await go(page); await tapReady(page, '[data-a=fight]'); await toDuel(page); await sleep(2600); after = await C(page, () => window.__pop.splice(0)); }
    const mark = await C(page, src => Object.keys(window.__lab.save.seen).filter(k => new RegExp(src).test(k) && window.__lab.save.seen[k]), HINT.source), talk = await C(page, () => { const o = [], C0 = window.DipLabContent, w = x => typeof x === 'string' ? o.push(x) : x && typeof x === 'object' && Object.keys(x).forEach(k => w(x[k])); w(C0.chatter || C0.crowd || {}); return o; });
    const hint = at.concat(after).filter(t => !/^老闆｜/.test(t) || (pos === 1 ? t !== '老闆｜' + first : false)).filter(t => !/^老闆｜/.test(t)), owner = at.filter(t => /^老闆｜/.test(t));
    rec(18, !hint.length && !mark.length && !dark && (pos !== 1 || owner.includes('老闆｜' + first)) && !errs(page).length, { 位: pos, 提示: hint, 老闆說: owner, 記了看過: mark, 開打後: after, e: errs(page) });
  });
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} 通過`); if (bad.length) { console.log('沒過：' + bad.map(r => `#${r.n}[${r.size}]`).join(' ')); process.exit(1); }

// tests/e2e-cond.mjs — v144「片況」驗收（店主 2026-12-23／24：NEW → NM+ → NM → VG+ → VG → FAIR → 壞了；規格 dev/v13/SPEC-cond.md）
// 跑法：LAB_BASE=http://localhost:8790 node tests/e2e-cond.mjs（預設五種手機；LAB_SIZES 換尺寸、COND_ONLY=1,2 挑項目）。一次一頁，單支一個尺寸約 2 分鐘。
//   1  台上五張左下都有貼紙、字＝引擎給的那一級、六級都出現過；不蓋到籤、籤不蓋貼紙；沒有聽膩的斜紋、黃點；對手三張、王牌沒有貼紙；不用捲
//   2  打開一張：小標＝那一級＋中文；VG 屬性旁「5→4 雜音」；FAIR＝「再出就壞」，這場出過之後＝「打贏就壞」
//   3  背包頁：每張左下貼紙＝引擎；有雜音的才有「洗片」那顆；底下那列有 FAIR＝「快壞 n 張」
//   4  洗片頁：只列有雜音的、一開先勾到錢用完；洗＝扣 每張的價錢×張數、變 NM、寫「洗好了」；同一張第二次＝VG+、第三次＝「洗不動了」；連點只洗一次；錢不夠＝寫還差多少、不扣
//   5  點老闆有「洗片」（有雜音才有）；從那裡打得開洗片頁、關掉回到店裡
//   6  播壞了：打贏先出小卡（等點、不自己收）→ 重新整理再演一次 → 點「繼續」→ 領獎；背包少那張、不滿五張補到五張；再重新整理不重演
//   7  找回來：下一輪老闆說找到了＋小封面；特價區第一格就是它（有「找到的」條、NEW）；買回來＝全新
//   8  唱片資訊：背包裡那張有「片況」一行、星數少一顆；對手的、王牌沒有那一行
//   9  規則頁：有「片況」那行＋六級；沒有「聽膩」
//   10 唱片醫生：沒有「洗」；整新先寫會變哪一級；做完＝引擎給的等級。飲料攤不提唱片
//   11 賣給老闆：有雜音、洗過的最多 $200；同一張賣價＝引擎 sellQuote
//   12 整個流程畫面上沒有舊規則的字（聽膩、耐聽、近全新）、沒有剩幾次、沒有沒代入的 {n}
//   13 舊的一趟（聽膩）與 ?v9=0：畫面上沒有任何片況的東西（.cnd、洗片、片況兩個字）
//   14 試玩面板四顆都打得開、回得到自己的進度
//   15 ?cond=0：新開的一趟是舊規則（聽膩），規則頁也寫聽膩；沒帶＝有片況
//   16 有雜音的都洗滿了：「洗片」那顆還在、寫「都洗不動了」，點進去每張寫「洗不動了」、底下是「關閉」
//   17 結束那一頁：「今晚放最多次」不寫放了幾次，改寫它現在怎樣（VG 有雜音／陪你打到第 n 位）
//   20 沒有雜音時點老闆：選單照樣有「洗片　還不用洗」→ 空白頁寫一張多少錢、能洗幾次、六級階梯 → 關閉
//   21 唱片醫生重壓一張有雜音的：三顆鈕寫「幾→幾」，壓完就是那個數字、其他兩軸不動、雜音留在原本那一軸；付錢前寫「片況不變」
//   22 老闆「有雜音了」那句：1.2 秒就點掉也算聽過，下一位不再講；洗到一半按 ✕，老闆那句等店裡畫好才出來、看得到
//   23 賣給老闆 12 張、有雜音的：前兩排的價錢都看得到（不在捲動線下面）；抽屜不超過畫面八成
//   24 領獎標題列右邊那句：各種長度的專輯名都不被切（量真正的寬）；算命那種「他的那張」（data-st）點開的唱片資訊不寫我那張的片況
//   25 市集從自己背包挑一張的三頁（同業調貨／黑膠特賣「賣給他」、寄賣）：每張封面左下角都有片況貼紙，不疊到唱片籤與「i」
//   26 重看教學：台上那幾張按住看唱片資訊，不寫片況、星數是原本的（教學台上不算片況）；回到店裡同一張照樣寫
//   27 抽屜開著、老闆在店裡說話（交還唱片「送你的，我先收回來。」、「洗好了。」）：點泡泡只收泡泡、抽屜還在；再點店裡空地＝關抽屜
//   28 上一位客人那場播壞了一張：這一晚找老闆聊聊，第一句先講它、第二次就講別的；「洗片」那顆小字有雜音、快壞分開數；領獎那行自成一行時前面寫「背包裡」
//   29 老闆找回來的那張：特價區一打開，底下那行先寫它、寫「只留這一輪」；點別張換別張的字、點回來又是它；單買它＝吐司「回來了」、進背包、片況 NEW；對決裡小提示還在時打開唱片櫃，提示不蓋在櫃子上、關掉又回來
//   30 老闆說「點我，我幫你洗。」：點那顆泡泡＝直接開洗片頁；點旁邊＝只收掉、不開（兩種都算聽過）；同時有找回來的那張＝先講找到了
//   31 箱子「去櫃檯賣唱片」：那頁上面寫還差多少、勾了就少、夠了寫「這樣就夠了」；自己點老闆去賣的照舊沒有這句；「買」連點五下只買一張；特價區買光，老闆那句留著看得到
//   32 新開一趟：開局特價區六張都貼 VG+、老闆送的五張有新有舊（照引擎、至少三級）、挑的三張 VG+；第一場台上五張＝引擎；店裡唱盤那頁每張有貼紙、寫「不會變舊」；試玩鈕按過關掉分頁，再打開「回到原本那一趟」還在、回得去
//   33 「聲望會帶到下一位…」那句 1.2 秒就點掉也算聽過（片況的一趟），下一位輪到「有雜音了」；沒有片況的一趟照舊（掛不滿不算）
//   34 箱子「去櫃檯賣唱片」：賣到夠了，左邊那顆變「回去買」；點它＝直接開回原本那一箱、同一張、「買」亮著；特價區＝原本勾的還勾著；「賣」「回去買」連點兩下都不會開打、不會多賣
//   35 賣給老闆 14 張（兩排都有「有雜音」）：前兩排整個看得到；底下那行「下面還有 n 張」＝價錢沒整個露出來的張數；捲到底收掉。主站「帶去店裡對決」帶來的剛好是老闆會送的那張＝挑種子那頁有它、先勾好，進背包是 NEW、不算老闆送的；另外再勾一張，兩張都在（原本帶來的那張會不見）
//   36 打贏那一頁那行小字：沒有新的雜音＝寫哪幾張變舊了（一張寫「NM → VG+」、好幾張寫幾張）；有雜音的先寫、洗得動才接「找老闆洗」；沒有一張掉級＝沒有那行。每種長度的專輯名都不被切、鈕不被蓋、不捲
//   37 一次洗兩張：只有一張下次洗不動＝講出是哪一張；兩張都是＝「有 2 張」；只洗一張＝「這張」
//   38 背包頁「下面還有 n 張」：在標題那一列、那一列還是一行高（33 張、六位數的錢也是），一格唱片都不蓋；數字＝真的藏在下面的；捲到底收掉。矮手機打贏那行只剩張數時寫「背包 n 張…」（右邊就是「NM 很乾淨」）
//   39 特價區買光之後再點一次＝老闆那句留到點掉；試玩「播壞一張」的提示等客人開場那句點掉才出、不疊；領獎第一次看到唱片籤那句只有一行；台上六張時，背包那一疊的張數不被標籤壓到
//   40 試玩面板真手指照順序按（播壞一張→洗片→洗片→找回來→六種→洗片）：老闆講「再出就壞了」的那張＝洗片頁第一張（快壞那張）；洗片頁開著再按一次會再打開；每一顆都到得了該到的畫面
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as ot, tapReady, lootReady, passStamp } from './e2e-lib.mjs';
const ONLY = (process.env.COND_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => ot(p, q).catch(() => ot(p, q)), J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a);
const b = await launch(); let SZ = ''; const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));
const SEEN = { v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, night: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true, ace10: true, wear: true, lineup: true,
  tip_cond: true, tip_fair: true, condNoise: true, condLast: true, condBroke: true };
async function open(W, H, o = {}, extra = '', v9 = '1') {
  const { ctx, page } = await newPage(b, W, H, { v9 }); page.setDefaultTimeout(20000);
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9, ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 8, hp: 14, maxHp: 20, level: 3, money: 6000 }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; r.tag = r.tag || {}; if (src) (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.patch || '');
  await openTitle(page, Q(extra)); if (!o.noCont) await jsClick(page, '[data-a=cont]'); return { ctx, page };
}
const errs = p => (p._errors || p.__errs || []).slice(0, 3);
const SIX = 'r.bag.forEach((id, k) => { r.cond.c[id].h = [9, 8, 6, 4, 2, 1][k % 6]; });';                      // 背包依序六級
const toDuel = async page => { await waitScreen(page, 'night'); await sleep(500); await tapReady(page, '[data-a=go]', 15000);
  for (let k = 0; k < 80; k++) { const s = await C(page, () => [window.__lab.screen(), !!document.querySelector('.lb-dqopt')]); if (s[0] === 'duel') break; if (s[1]) await tapReady(page, '.lb-dqopt', 3000); else if (s[0] === 'scene' && await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
  return duelReady(page, 30000); };
const scr = page => C(page, () => Math.max(document.scrollingElement.scrollHeight - innerHeight, (document.querySelector('.dl') || { scrollHeight: 0, clientHeight: 0 }).scrollHeight - (document.querySelector('.dl') || { clientHeight: 0 }).clientHeight));
// 真手指：點元素看得到的那一點；找不到＝false
const tap = async (page, sel, i = 0) => { const p = await C(page, ([s, i]) => { const e = [...document.querySelectorAll(s)].filter(x => x.getBoundingClientRect().width > 2)[i]; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); for (const [x, y] of [[.5, .5], [.2, .5], [.8, .5], [.5, .2], [.5, .8]]) { const X = q.left + q.width * x, Y = q.top + q.height * y, t = document.elementFromPoint(X, Y); if (t && (e.contains(t) || t.contains(e))) return [X, Y]; } return [q.left + q.width / 2, q.top + q.height / 2]; }, [sel, i]); if (!p) return false; await page.touchscreen.tap(p[0], p[1]); return true; };
const until = async (page, f, a, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await C(page, f, a).catch(() => null); if (v) return v; await sleep(120); } return null; };
const BADWORD = /聽膩|耐聽|近全新|還能放|再放\s*\d|\{\w+\}/;
const words = page => C(page, () => document.body.innerText);
const L39 = async page => { for (let i = 0; i < 60; i++) { const q = await C(page, () => [window.__lab.screen(), !!document.querySelector('.lt-c'), !!document.querySelector('.cx-card.brk')]); if (q[1]) break; if (q[2]) await tap(page, '.cx-card.brk button[data-a=next]').catch(() => {}); await sleep(400); } await sleep(1600); };
const seenWords = []; const look = async (page, at) => { const t = await words(page), m = t.match(BADWORD); if (m) seenWords.push(at + '：' + t.slice(Math.max(0, m.index - 8), m.index + 14).replace(/\s+/g, ' ')); };

for (const [W, H] of SIZES) {
  SZ = `${W}x${H}`;
  for (const it of [1, 2].filter(want)) { const { ctx, page } = await open(W, H, { patch: (it === 1 ? SIX : 'r.bag.forEach((id, k) => { r.cond.c[id].h = [9, 2, 1][k % 3]; });') + "r.tag[r.bag[4]] = 'first'; r.tag[r.bag[1]] = 'mint';" }); try {   // 2＝全新、有雜音、快壞各幾張，台上一定都有
    await toDuel(page); await sleep(1300);
    const q = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, H = [...document.querySelectorAll('.dl .tile')].map(t => { const i = t.dataset.i, c = window.DipLabDuel.api().view().hand[+i], id = c && c.id, s = t.querySelector('.cnd'), cv = t.querySelector('.lb-cv') || t, v = t.querySelector('.v8t'); const R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
        const out = { i, id, g: s && s.dataset.g, tx: s && s.textContent.trim(), want: id && r.bag.includes(id) ? E.condOf(r, id).g : null, worn: !!t.querySelector('.wn,.ear,.lb-ear') };
        if (s) { const a = R(s), k = R(cv), f = parseFloat(getComputedStyle(s).fontSize), e = document.elementFromPoint(a[0] + 5, (a[1] + a[3]) / 2); Object.assign(out, { dl: a[0] - k[0], db: k[3] - a[3], f, hit: !!e && t.contains(e), on: s.contains(e) || e === s }); if (v) { const z = R(v); out.ov = !(z[3] <= a[1] + .5 || z[1] >= a[3] || z[0] >= a[2]); } }
        return out; });
      return { H, foe: document.querySelectorAll('.dl .v9s .cnd, .dl .dl-e .cnd').length, ace: document.querySelectorAll('.dl .tile[data-i=ace] .cnd').length }; });
    const five = q.H.filter(x => x.want);
    if (it === 1) rec(1, five.length >= 5 && five.every(x => x.g === x.want && x.tx === x.want && x.f >= 12 && x.dl > -3 && x.dl < 8 && x.db > -3 && x.db < 8 && x.hit && !x.ov && !x.worn) && !q.foe && !q.ace && await scr(page) <= 1 && !errs(page).length, { 貼紙: five.map(x => x.g + '/' + x.want + (x.ov ? ' 疊到籤' : '') + (x.worn ? ' 有聽膩' : '')).join(' '), 對手: q.foe, 王牌: q.ace, 捲: await scr(page), 錯: errs(page) });
    await look(page, '台上');
    if (it === 2) { const out = [];
      for (const g of ['NEW', 'VG', 'FAIR']) { let i = await C(page, g => window.DipLabDuel.api().view().hand.findIndex(c => c && c.cnd && c.cnd.g === g), g); if (i < 0) { out.push([g, '台上沒有']); continue; }
        const bx = await (await page.$(`.dl .tile[data-i="${i}"]`)).boundingBox(); await page.touchscreen.tap(bx.x + 17, bx.y + bx.height * .55); await until(page, () => document.querySelector('.dl.v9open')); await sleep(700);
        const t = await C(page, () => { const e = document.querySelector('.dl .v9big, .dl .v9cv, .dl .v9c') || document.querySelector('.dl'); return document.querySelector('.dl').innerText.replace(/\s+/g, ' '); });
        const w = await C(page, ([g, i]) => { const c = window.DipLabDuel.api().view().hand[i], D = window.DipLabCond, d = window.__lab.rawDuel ? window.__lab.rawDuel() : null; return [D.openTx(c, { played: false }), D.lowTx(c, c.cnd.ax), D.openTx(c, { played: true })]; }, [g, i]);
        out.push([g, t.includes(w[0]), !w[1] || t.includes(w[1]), w[0], w[1]]); await look(page, '打開一張'); await page.touchscreen.tap(W / 2, H * .12); await sleep(600); if (await page.$('.dl.v9open')) { await page.keyboard.press('Escape'); await sleep(400); } }
      rec(2, out.every(x => x[1] === true && x[2] === true) && !errs(page).length, { 打開: out, 錯: errs(page) }); }
  } finally { await ctx.close(); } }

  if (want(3) || want(5)) { const { ctx, page } = await open(W, H, { patch: SIX }); try {
    await waitScreen(page, 'night'); await sleep(900);
    const line = await C(page, () => (document.querySelector('button.bag[data-a=bag]') || {}).innerText || '');
    if (want(5)) { await C(page, () => { const h = window.__lab.stage.hotRect('owner'); window.__h = h; }); const h = await C(page, () => { const r = window.__h; return r && [r.left != null ? r.left + r.width / 2 : r.x + r.w / 2, r.top != null ? r.top + r.height / 2 : r.y + r.h / 2]; });
      let btn = null; for (let k = 0; k < 4 && !btn; k++) { if (h) await page.touchscreen.tap(h[0], h[1]); await sleep(1500); btn = await C(page, () => { const e = [...document.querySelectorAll('.lb-sheet button, .lb-pop button, .ds-menu button, button')].find(x => /^洗片/.test(x.innerText.trim()) && x.getBoundingClientRect().width > 2); if (!e) return null; e.setAttribute('data-kk', '1'); return e.innerText.replace(/\s+/g, ' ').trim(); }); }
      let opened = null, closed = null; if (btn) { await sleep(700); await tap(page, '[data-kk="1"]'); opened = await until(page, () => !!document.querySelector('.ec-wash')); await sleep(900); if (opened) { await tap(page, '.ec-drawer .ec-x, .ec-drawer [data-a=close], .ec-drawer .x'); closed = await until(page, () => !document.querySelector('.ec-wash')); } }
      rec(5, btn && /有雜音/.test(btn) && opened && closed && !errs(page).length, { 選單: btn, 打開: !!opened, 關掉: !!closed, 錯: errs(page) }); await sleep(500); }
    if (want(3)) { await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag')); await sleep(700);
      const q = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, S = document.querySelector('.lb-sheet.bag'); const L = [...S.querySelectorAll('.cnd')].map(s => { const t = s.closest('[data-cid],[data-id],.lb-cv'); const id = (s.closest('[data-cid]') || { dataset: {} }).dataset.cid || (s.closest('[data-id]') || { dataset: {} }).dataset.id; return [s.dataset.g, id && r.bag.includes(id) ? E.condOf(r, id).g : '?']; });
        const w = [...S.querySelectorAll('button')].find(x => /洗片/.test(x.innerText)); return { n: r.bag.length, L, wash: w && w.innerText.replace(/\s+/g, ' ').trim(), note: S.innerText.includes(window.DipLabCond.ui('bag')), side: S.scrollWidth - S.clientWidth }; });
      rec(3, q.L.length === q.n && q.L.every(x => x[1] === '?' || x[0] === x[1]) && q.wash && /有雜音/.test(q.wash) && q.note && q.side <= 1 && /快壞/.test(line) && !errs(page).length, { 底列: line.replace(/\s+/g, ' '), 貼紙: q.L.length + '/' + q.n, 洗片鈕: q.wash, 說明: q.note, 橫捲: q.side, 錯: errs(page) }); await look(page, '背包頁'); }
  } finally { await ctx.close(); } }

  // 18 背包最少留 8 張：剩 8 張＝全停用、上面那行寫為什麼；9 張＝賣得掉一張、第二張選不下去
  if (want(18)) { const { ctx, page } = await open(W, H, { patch: "r.bag = r.bag.slice(0, 8);" }); try {
    await waitScreen(page, 'night'); await sleep(900); const st = () => C(page, () => { const n = document.querySelector('.ec-cnote'); return { n: window.__lab.run.bag.length, note: n ? n.innerText.trim() : '', sel: document.querySelectorAll('.ec-spick.sel').length, all: document.querySelectorAll('.ec-spick').length }; });
    await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelector('.ec-spick')); await sleep(900); await tap(page, '.ec-spick').catch(() => {}); await sleep(400); const a = await st(), why = await C(page, () => window.DipLabCond.ui('sellMin', { n: window.__lab.run.cond.k.floor }));
    await C(page, () => { window.DipLabEcon.close(); }); await sleep(600);
    await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, K = window.DipLabContent, x = Object.keys(K.cards).find(id => !r.bag.includes(id) && !K.cards[id].tier && id !== r.aceId); r.bag.push(x); r.stats.bought.push(x); E.fixLineup(r, K); }); await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelector('.ec-spick')); await sleep(900);
    const pick = async k => { await C(page, k => { document.querySelectorAll('[data-kk]').forEach(x => x.removeAttribute('data-kk')); const L = [...document.querySelectorAll('.ec-spick')].filter(x => /\$/.test(x.innerText)); L[k].setAttribute('data-kk', '1'); L[k].scrollIntoView({ block: 'center' }); }, k); await sleep(250); await tap(page, '[data-kk="1"]'); await sleep(450); };
    await pick(0); const b = await st(); await pick(1); const c = await st();
    rec(18, a.n === 8 && a.sel === 0 && a.note === why && b.n === 9 && b.sel === 1 && c.sel === 1 && c.note === why && !errs(page).length, { 八張: a, 九張選一張: b.sel, 再選一張: [c.sel, c.note], 錯: errs(page) }); await look(page, '最少留 8 張');
  } finally { await ctx.close(); } }

  // 19 洗碟機（relic）：每一輪免費洗兩張：說明那句換掉、鈕寫免費、不扣錢；重新打開＝照價
  if (want(19)) { const { ctx, page } = await open(W, H, { patch: "r.relics = ['washer']; r.money = 0; r.bag.forEach((id, k) => { r.cond.c[id].h = k < 3 ? [2, 1, 3][k] : 9; });" }); try {
    await waitScreen(page, 'night'); await sleep(900); const st = () => C(page, () => { const n = document.querySelector('.ec-cnote'), b = document.querySelector('.ec-foot button'); return { m: window.__lab.run.money, note: n ? n.innerText.replace(/\s+/g, ' ') : '', b: b ? b.innerText.replace(/\s+/g, ' ').trim() : '', sel: document.querySelectorAll('.ec-wt.sel').length, w: window.__lab.run.cond.n.wash }; });
    const go = async () => { await C(page, () => { window.DipLabEcon.openWash(); }); await until(page, () => document.querySelector('.ec-wt')); await sleep(900); return st(); };
    const a = await go(); await tap(page, '.ec-foot button'); await sleep(2600); const b = await st(); await C(page, () => { window.DipLabEcon.close(); }); await sleep(600); const c = await go();
    rec(19, a.sel === 2 && a.b === '洗 2 張・免費' && /洗碟機免費 2 張/.test(a.note) && b.w === 2 && b.m === 0 && !/免費/.test(c.note) && /還差/.test(c.b) && !errs(page).length, { 打開: a, 洗好: b, 再打開: c, 錯: errs(page) }); await look(page, '洗碟機');
  } finally { await ctx.close(); } }

  if (want(4)) { const { ctx, page } = await open(W, H, { patch: 'r.money = Math.round(2.5 * C.cond.num.price); r.bag.forEach((id, k) => { r.cond.c[id].h = k < 3 ? [2, 1, 3][k] : 9; });' }); try {
    await waitScreen(page, 'night'); await sleep(900); await C(page, () => { window.DipLabEcon.openWash(); }); await until(page, () => document.querySelector('.ec-wash')); await sleep(250);
    const PRICE = await C(page, () => window.__lab.run.cond.k.price), st = () => C(page, () => { const r = window.__lab.run, S = document.querySelector('.ec-wash') || document.querySelector('.ec-drawer'), E = window.DipLabEngine; return { m: r.money, tx: S ? S.innerText.replace(/\s+/g, ' ') : '', g: r.bag.slice(0, 3).map(id => E.condOf(r, id).g + '/' + r.cond.c[id].w), n: S ? S.querySelectorAll('.cnd').length : 0, sc: S ? S.scrollHeight - S.clientHeight : 0 }; });
    const a = await st(), key = async () => C(page, () => { const e = [...document.querySelectorAll('.ec-wash button')].filter(x => /^(洗 |洗\d|先點|還差)/.test(x.innerText.trim())).pop(); if (!e) return null; document.querySelectorAll('[data-kk]').forEach(x => x.removeAttribute('data-kk')); e.setAttribute('data-kk', '1'); return e.innerText.replace(/\s+/g, ' ').trim() + (e.disabled ? '（灰）' : ''); });
    const k0 = await key(); await sleep(900); await tap(page, '[data-kk="1"]'); await sleep(80); await tap(page, '[data-kk="1"]').catch(() => {}); await sleep(2600); const c = await st(); await look(page, '洗片頁');
    await C(page, () => { window.__lab.money(20000); }); await C(page, () => { const r = window.__lab.run; for (const id of r.bag.slice(0, 3)) r.cond.c[id].h = 2; }); 
    const E2 = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, id = r.bag.slice(0, 3).find(x => r.cond.c[x].w === 1); const q = E.condWashQuote(r, C, [id]); return q.list && q.list[0]; });
    rec(4, /^洗 ?2 ?張/.test(k0 || '') && a.n >= 3 && a.m === Math.round(2.5 * PRICE) && c.m === a.m - 2 * PRICE && c.g.filter(x => x === 'NM/1').length === 2 && /洗好了/.test(c.tx) && a.sc <= 1 && E2 && E2.to === 'VG+' && !errs(page).length, { 鈕: k0, 洗前: a.g, 洗後: c.g, 錢: [a.m, c.m], 第二次會到: E2 && E2.to, 捲: a.sc, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(6) || want(7)) { const { ctx, page } = await open(W, H, { pos: 9, patch: 'r.bag = r.bag.slice(0, 5); r.bag.forEach((id, k) => { r.cond.c[id].h = k ? 9 : 1; }); for (const k of Object.keys(r.cond.c)) if (!r.bag.includes(k)) delete r.cond.c[k];' }); try {
    const id0 = await C(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1); return s.run.bag[0]; }); await toDuel(page); await sleep(1200);
    await C(page, id => { const d = window.__lab.rawDuel ? window.__lab.rawDuel() : window.__lab.run.duel; d.p.plays = Object.assign({}, d.p.plays, { [id]: 1 }); window.__lab.forceWin(); }, id0);
    const card = async (ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.$('.kost.on.wait')) await passStamp(page, 1500).catch(() => {}); const v = await C(page, () => { const e = document.querySelector('.cx-card.brk'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }); if (v) return v; await sleep(150); } return null; };
    const t1 = await card(); await sleep(3500); const still = !!(await page.$('.cx-card.brk')); await look(page, '壞了小卡');
    const inf = await C(page, id => { const r = window.__lab.run, s = document.querySelector('.cx-card.brk'), q = s && s.getBoundingClientRect(); return { bag: r.bag.length, has: r.bag.includes(id), lost: r.cond.lost.map(x => x.id).includes(id), fit: q && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, loot: !!document.querySelector('.lb-sheet.loot') }; }, id0);
    await page.reload(); await sleep(600); await openTitle(page, Q('')).catch(() => {}); await jsClick(page, '[data-a=cont]'); const t2 = await card(12000); await sleep(900);
    await tap(page, '.cx-card.brk button[data-a=next]'); await sleep(1500); const gone = !(await page.$('.cx-card.brk')); const after = await C(page, () => window.__lab.screen()); await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await sleep(2500); const again = !!(await page.$('.cx-card.brk'));
    if (want(6)) rec(6, t1 && /壞了/.test(t1) && still && t2 && gone && !again && !inf.has && inf.lost && inf.bag === 5 && inf.fit && !errs(page).length, { 小卡: (t1 || '').slice(0, 90), 不自己收: still, 重新整理再演: !!t2, 收掉: gone, 收了不重演: !again, ...inf, 之後: after, 錯: errs(page) });
    if (want(7)) { await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); }); const f = await C(page, () => [window.DipLabEngine.condFind(window.__lab.run), window.__lab.run.canShopNow]); await C(page, () => { window.__lab.go('night'); }); await waitScreen(page, 'night');
      const say = await until(page, () => { const e = [...document.querySelectorAll('.ds-say.owner, .ds-say')].find(x => /找到/.test(x.innerText)); return e ? e.innerText.replace(/\s+/g, ' ') : null; }, null, 15000);
      const g = await C(page, () => { const r = window.__lab.run; r.shop = r.shop || {}; return { b: (r.shop.bargain || []).slice(0, 3), f: window.DipLabEngine.condFind(r) }; });
      rec(7, f[0] === id0 && say && !errs(page).length, { 找回來的是同一張: f[0] === id0, 老闆: say, 特價區: g, 錯: errs(page) }); await look(page, '找回來'); }
  } finally { await ctx.close(); } }

  if (want(9)) { const { ctx, page } = await open(W, H, { patch: SIX }); try {
    await waitScreen(page, 'night'); await sleep(700); await C(page, () => { window.DipLabUI.openRules(); }); await sleep(900);
    let q = await C(page, () => ({ t: document.body.innerText.replace(/\s+/g, ' '), n: [...document.querySelectorAll('.cndlad .cnd')].map(x => x.dataset.g).join(' '), sc: document.scrollingElement.scrollHeight - innerHeight }));
    if (!q.n) { await C(page, () => { const e = [...document.querySelectorAll('button')].find(x => /規則|怎麼玩|\?/.test(x.innerText) && x.getBoundingClientRect().width > 2); if (e) e.click(); }); await sleep(900); q = await C(page, () => ({ t: document.body.innerText.replace(/\s+/g, ' '), n: [...document.querySelectorAll('.cndlad .cnd')].map(x => x.dataset.g).join(' '), sc: document.scrollingElement.scrollHeight - innerHeight })); }
    rec(9, /VG 起最高的少 1 星，FAIR 再出就壞/.test(q.t) && /片況/.test(q.t) && q.n === 'NEW NM+ NM VG+ VG FAIR' && !/聽膩/.test(q.t) && q.sc <= 1 && !errs(page).length, { 階梯: q.n, 有片況: /片況/.test(q.t), 有聽膩: /聽膩/.test(q.t), 捲: q.sc, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(13)) { for (const [nm, v9, patch] of [['聽膩的一趟', '1', 'if (r.cond) throw new Error("這一趟不該有片況"); r.wear = r.wear || {}; r.bag.forEach((id, k) => { r.wear[id] = { n: k % 3 ? 0 : 1, g: k % 2 ? 4 : 0 }; });'], ['?v9=0', '0', '']]) { const { ctx, page } = await open(W, H, { patch, cond: false }, v9 === '0' ? '&v9=0' : '', v9); try {
      await waitScreen(page, 'night'); await sleep(900); const n = [], chk = async at => { const q = await C(page, () => [document.querySelectorAll('.cnd,.cndline,.cndlad,.ec-wash').length, /片況|洗片|平整|FAIR|NM\+/.test(document.body.innerText)]); if (q[0] || q[1]) n.push(at + ' ' + J(q)); };
      await chk('店裡'); await tap(page, 'button.bag[data-a=bag]'); await sleep(900); await chk('背包'); await page.keyboard.press('Escape'); await jsClick(page, '.lb-sheet.bag .lb-x, .lb-sheet.bag [data-a=close]'); await sleep(500); await toDuel(page); await sleep(1000); await chk('台上');
      rec(13, !n.length && !errs(page).length, { 哪一趟: nm, 看到片況的地方: n, 錯: errs(page) });
    } finally { await ctx.close(); } } }
  if (want(8)) { const { ctx, page } = await open(W, H, { patch: SIX + "r.cond.c[r.bag[4]].w = 1; r.cond.c[r.bag[0]].w = 2;" }); try {
    await waitScreen(page, 'night'); await sleep(900);
    // 一張一張從背包頁點開：有雜音的星少一顆（橘框空心那格）、寫等級；洗滿的（還乾淨）也先講；王牌與不在背包裡的沒有那一行
    const card = async id => { await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag')); await sleep(600); const ok = await tap(page, `.lb-sheet.bag [data-cid="${id}"]`); await until(page, () => document.querySelector('.drawcard')); await sleep(500);
      const q = await C(page, id => { const d = document.querySelector('.drawcard'), l = d && d.querySelector('.cndline'), E = window.DipLabEngine, r = window.__lab.run, k = r.bag.includes(id) ? E.effCard(window.DipLabContent, r, id) : null; const on = a => d ? d.querySelectorAll(`.st[data-axis=${a}] .pip.on`).length : -1;
        return { line: l && l.innerText.replace(/\s+/g, ' ').trim(), lost: d ? d.querySelectorAll('.pip.lost').length : -1, star: k && [on('c') === k.c, on('o') === k.o, on('h') === k.h].join(), sc: d && d.closest('.drawmask') ? d.closest('.drawmask').scrollHeight - d.closest('.drawmask').clientHeight : null }; }, id);
      await look(page, '唱片資訊'); await jsClick(page, '.drawmask .x, .drawmask [data-a=close], .drawcard button.close, .drawcard .btn-close').catch(() => {}); await C(page, () => { try { window.DipLabCardInfo.close(); } catch (_) {} }); await sleep(300); await C(page, () => { document.querySelectorAll('.lb-sheet.bag [data-a=close]').forEach(x => x.click()); }); await sleep(500); return Object.assign(q, { ok }); };
    const ids = await C(page, () => [window.__lab.run.bag.slice(0, 6), window.__lab.run.aceId]), a = [], pk = [];
    for (const i of [0, 4, 5]) { a.push(await card(ids[0][i])); pk.push(await C(page, id => window.DipLabEngine.peak ? 9 : Math.max(...['c', 'o', 'h'].map(k => window.DipLabContent.cards[id][k])), ids[0][i])); } const ace = await card(ids[1]);
    const other = await C(page, () => { const C = window.DipLabContent, r = window.__lab.run, id = Object.keys(C.cards).find(x => !C.cards[x].tier && !r.bag.includes(x)); window.DipLabCardInfo.open(C.cards[id], {}); const l = document.querySelector('.drawcard .cndline'); window.DipLabCardInfo.close(); return !!l; });
    rec(8, /片況 ?NEW ?全新・洗過 2 次，洗不動了/.test(a[0].line || '') && !a[0].lost && /片況 ?VG ?有雜音，(經典|冷門|硬蕊)少 1 星・洗過 1 次/.test(a[1].line || '') && a[1].lost === 1 && /片況 ?FAIR ?快壞了/.test(a[2].line || '') && a.every(x => x.star === 'true,true,true') && !ace.line && !other && !errs(page).length, { 全新但洗滿: a[0], 有雜音: a[1], 快壞: a[2], 王牌: ace.line, 沒收的: other, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(10)) { const { ctx, page } = await open(W, H, { pos: 9, patch: 'r.shop.bargainPicked = true;' }); try {
    await waitScreen(page, 'night'); await sleep(600);
    await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; r.lineupFresh = []; r.tag = r.tag || {};
      r.bag.forEach((id, k) => { r.cond.c[id] = { h: [2, 1, 6, 9, 9, 9, 9, 9][k % 8], w: k === 0 ? 1 : 0 }; delete r.tag[id]; }); E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['doctor', 'snack', 'trade']; p.left = 3; p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); });
    const go = async k => { for (let i = 0; i < 5; i++) { await until(page, k => document.querySelector(`.st-mt[data-k=${k}]`), k); await sleep(500); await tap(page, `.st-mt[data-k=${k}]`); if (await until(page, k => document.querySelector(`.lb-sheet.stall.st-k-${k}`), k, 2500)) { await sleep(600); return true; } } return false; };
    const tx = () => C(page, () => String((document.querySelector('.lb-sheet.stall') || {}).innerText || '').replace(/\s+/g, ' '));
    const grid = await C(page, () => String((document.querySelector('.st-mt[data-k=doctor]') || {}).innerText || '').replace(/\s+/g, ' ')), in1 = await go('doctor'), t0 = await tx(), acts = await C(page, () => [...document.querySelectorAll('.lb-sheet.stall [data-do]')].map(x => x.dataset.do).join());
    const id = await C(page, () => window.__lab.run.pending.cur.mint[0]), g0 = await C(page, id => window.DipLabEngine.condOf(window.__lab.run, id).g, id);
    await tap(page, '[data-do=mint]'); await sleep(500); const fx = await C(page, () => String((document.querySelector('.lb-sheet.stall .st-fx') || {}).innerText || '').replace(/\s+/g, ' ')), m0 = await C(page, () => window.__lab.run.money);
    await tap(page, '.lb-sheet.stall .st-pay'); await sleep(1200); const t1 = await tx(), aft = await C(page, id => { const r = window.__lab.run, E = window.DipLabEngine; return { g: E.condOf(r, id).g, tag: E.tagOf(r, id), zh: E.tagZh(r, window.DipLabContent, 'mint'), m: r.money }; }, id); await look(page, '醫生');
    for (let i = 0; i < 4 && (await page.$('.lb-sheet.stall.st-k-doctor')); i++) { await tap(page, '.lb-sheet.stall [data-a=noted], .lb-sheet.stall [data-a=back]'); await sleep(900); } const in2 = await go('snack'), t2 = await tx(); await look(page, '飲料攤');
    rec(10, in1 && acts === 'press,mint' && !/洗片|洗一次/.test(t0) && g0 === 'FAIR' && fx.includes('FAIR') && fx.includes('NEW') && /平整/.test(fx) && aft.g === 'NEW' && aft.tag === 'mint' && aft.zh === '平整' && aft.m < m0 && /平整/.test(t1) && in2 && !/唱片|耐/.test(t2) && await scr(page) <= 1 && !errs(page).length, { 格子: grid, 鈕: acts, 第一張: g0, 付錢前: fx, 做完: aft, 花了: m0 - aft.m, 做完那句: (t1.match(/整新好了[^。]{0,30}/) || [''])[0], 飲料攤: t2.slice(0, 60), 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(11)) { const { ctx, page } = await open(W, H, { money: 3000, patch: "r.shop.bargainPicked = true; const add = Object.keys(C.cards).filter(x => !C.cards[x].tier && !r.bag.includes(x)).sort((a, b) => E.priceOf(C, b) - E.priceOf(C, a)).slice(0, 3); add.forEach((id, k) => { r.bag.push(id); r.stats.bought.push(id); r.cond.c[id] = { h: [2, 7, 9][k], w: [0, 1, 0][k] }; }); s.addK = add;" }); try {
    await waitScreen(page, 'night'); await sleep(800); await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelector('.ec-spick')); await sleep(900);
    const q = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, ids = r.bag.slice(-3); return { L: ids.map(id => { const t = document.querySelector(`.ec-spick[data-cid="${id}"]`), z = E.sellQuote(r, C, id); return { on: t && +(t.querySelector('.ec-sv').innerText.match(/\$([\d,]+)/) || [0, '0'])[1].replace(/,/g, ''), q: z.earn, low: !!z.low, tx: t && t.querySelector('.ec-sv').innerText.replace(/\s+/g, ' '), stk: (t && t.querySelector('.cnd') || { dataset: {} }).dataset.g, g: E.condOf(r, id).g }; }), note: (document.querySelector('.ec-drawer .ec-cnote') || {}).innerText.replace(/\s+/g, ' ') }; });
    await look(page, '賣給老闆');
    rec(11, q.L.every(x => x.on === x.q && x.stk === x.g) && q.L[0].q <= 200 && q.L[0].low && /有雜音/.test(q.L[0].tx) && q.L[1].q <= 200 && /洗過/.test(q.L[1].tx) && q.L[2].q > 200 && !q.L[2].low && /最多 ?\$200/.test(q.note) && await scr(page) <= 1 && !errs(page).length, { 有雜音: q.L[0], 洗過: q.L[1], 全新: q.L[2], 說明: q.note, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(14)) { const out = {}; let bad = [];
    for (const k of ['grade', 'wash', 'broke', 'found']) { const { ctx, page } = await open(W, H, { money: 700, patch: 'r.shop.bargainPicked = true;' }, '&try=1'); try {
      await waitScreen(page, 'night'); await sleep(700); const me = await C(page, () => { const r = window.__lab.run; return J0(r); function J0(r) { return JSON.stringify([r.seedKey, r.pos, r.bag, r.money, r.cond.c]); } });
      const panel = async () => { await tap(page, '.lb-try-chip'); await until(page, () => document.querySelector('.lb-try')); await sleep(400); }, press = async t => { await tap(page, `.lb-try [data-t="cond:${t}"]`); };
      await panel(); const first = await C(page, () => [...document.querySelectorAll('.lb-try [data-t]')].map(x => x.dataset.t).filter(x => x !== 'x')[0]); await press(k); let ok = null;
      if (k === 'grade' || k === 'broke') { for (let i = 0; i < 100 && !(await C(page, () => window.__lab.screen() === 'duel' && !!document.querySelector('.dl .hand .tile')).catch(() => false)); i++) { if (await page.$('.lb-dqopt')) await tapReady(page, '.lb-dqopt', 2000).catch(() => {}); await sleep(250); } await sleep(1500); const g = await C(page, () => [...document.querySelectorAll('.dl .tile .cnd')].map(x => x.dataset.g).join(' ')); ok = k === 'grade' ? ['NEW', 'NM+', 'NM', 'VG+', 'VG', 'FAIR'].every(x => g.split(' ').includes(x)) : /FAIR/.test(g); out[k] = g; }
      else if (k === 'wash') { ok = await until(page, () => { const e = document.querySelector('.ec-wash'); return e && e.querySelectorAll('.ec-wt').length; }, null, 12000); out[k] = ok; ok = ok === 3; }
      else { const f = await until(page, () => window.DipLabEngine.condFind(window.__lab.run), null, 15000); ok = !!f && await C(page, f => window.__lab.run.shop.bargain[0] === f, f); out[k] = f; }
      await look(page, '試玩 ' + k); await sleep(500); await panel(); const has = await page.$('.lb-try [data-t="cond:mine"]'); await press('mine'); await sleep(4000); await waitScreen(page, 'night', 15000).catch(() => {}); const back = await C(page, () => { const r = window.__lab.run; return JSON.stringify([r.seedKey, r.pos, r.bag, r.money, r.cond.c]); });
      if (!(ok && /^cond:/.test(first) && has && back === me && !errs(page).length)) bad.push([k, { 做到: !!ok, 第一顆: first, 有回去那顆: !!has, 回得去: back === me, 錯: errs(page) }]);
    } finally { await ctx.close(); } }
    rec(14, !bad.length, { ...out, 不對的: bad }); }

  if (want(15)) { const r = [];
    for (const [q, v] of [['', true], ['&cond=0', false]]) { const { ctx, page } = await open(W, H, { patch: 'if (r.cond) delete r.cond; s.run = null; s.runs = [{ seedKey: "20261105", runNo: 1, ace: "hall", result: "lose", reached: 9, bestStreak: 5, taken: 4, wins: 8, level: 3, checkpoints: [] }];', noCont: true }, '&try=1' + q); try {
      await sleep(500); const t0 = await C(page, () => { window.DipLabUI.openRules(); return new Promise(ok => setTimeout(() => ok(document.body.innerText), 700)); });
      await C(page, () => { const m = document.querySelector('.lb-modal [data-a=close], .lb-modal .x'); if (m) m.click(); }); await sleep(400);
      await tap(page, '.lb-try-chip'); await until(page, () => document.querySelector('.lb-try')); await sleep(400); const n = await C(page, () => document.querySelectorAll('.lb-try [data-t^="cond:"]').length); await tap(page, '.lb-try [data-t="hands"], .lb-try [data-t="drink"]');
      const run = await until(page, () => { const r = window.__lab && window.__lab.run; return r && r.bag && r.bag.length ? { cond: !!r.cond, wear: !!r.wear } : null; }, null, 20000); r.push([q || '沒帶', { 規則頁寫片況: /片況/.test(t0), 規則頁寫聽膩: /聽膩/.test(t0), 試玩那段: n, 那一趟: run }, run && run.cond === v && run.wear === !v && /片況/.test(t0) === v && (n > 0) === v && !errs(page).length, errs(page)]);
    } finally { await ctx.close(); } }
    rec(15, r.every(x => x[2]), r); }

  if (want(16)) { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; r.bag.forEach((id, k) => { r.cond.c[id] = { h: k < 2 ? 2 : 5, w: 2 }; });' }); try {
    await waitScreen(page, 'night'); await sleep(900); await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag')); await sleep(600);
    const b0 = await C(page, () => { const w = document.querySelector('.lb-sheet.bag [data-a=wash]'); return w && w.innerText.replace(/\s+/g, ' ').trim(); }); await tap(page, '.lb-sheet.bag [data-a=wash]'); await until(page, () => document.querySelector('.ec-wash .ec-wt')); await sleep(1100);
    const q = await C(page, () => { const D = document.querySelector('.ec-drawer'); return { n: D.querySelectorAll('.ec-wt').length, sp: D.querySelectorAll('.ec-wt.spent').length, tx: D.innerText.replace(/\s+/g, ' '), ft: (D.querySelector('.ec-foot button') || {}).innerText, dis: !!(D.querySelector('.ec-foot button') || {}).disabled }; }), m0 = await C(page, () => window.__lab.run.money);
    await tap(page, '.ec-wt'); await sleep(400); await tap(page, '.ec-foot button'); const cl = await until(page, () => !document.querySelector('.ec-wash')); const m1 = await C(page, () => window.__lab.run.money); await look(page, '都洗不動了');
    rec(16, /洗片 ?都洗不動了/.test(b0 || '') && q.n === 2 && q.sp === 2 && /洗不動了/.test(q.tx) && q.ft === '關閉' && !q.dis && cl && m0 === m1 && !errs(page).length, { 背包那顆: b0, 列出: q.n, 洗不動: q.sp, 底下: q.ft, 關得掉: !!cl, 沒扣錢: m0 === m1, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(17)) { const out = [];
    for (const [nm, patch, re] of [['有雜音', 'r.cond.c[id].h = 2;', /VG 有雜音/], ['壞了', 'r.bag.splice(0, 1); delete r.cond.c[id]; r.cond.lost.push({ id, pos: 7, pk: 5, pw: 8 });', /陪你打到第 7 位/]]) { const { ctx, page } = await open(W, H, { patch: 'const id = r.bag[0]; r.stats.v8 = Object.assign({}, r.stats.v8, { plays: { [id]: 12, [r.bag[1]]: 3 } });' + patch }); try {
      await waitScreen(page, 'night'); await sleep(600); await C(page, () => { const r = window.__lab.run; r.over = { win: false, at: r.pos, why: 'quit' }; window.__lab.go('end'); }); const t = await until(page, () => { const e = document.querySelector('.ed-tn .t-most'); return e && e.innerText.replace(/\s+/g, ' '); }, null, 15000); await sleep(300); await look(page, '結束頁 ' + nm); out.push([nm, t, !!t && re.test(t) && !/12|\d ?次/.test(t.replace(/最多次/, '')), errs(page)]);
    } finally { await ctx.close(); } }
    rec(17, out.every(x => x[2] && !x[3].length), out); }
  if (want(20)) { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; r.bag.forEach((id, k) => { r.cond.c[id] = { h: 9 - k % 6, w: 0 }; });' }); try {
    await waitScreen(page, 'night'); await sleep(1200); const at = await C(page, () => { const q = window.__lab.stage.hotRect('owner'); return q && [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2]; });
    let btn = null; for (let k = 0; k < 4 && !btn; k++) { if (at) await page.touchscreen.tap(at[0], at[1]); await sleep(1400); btn = await C(page, () => { const e = document.querySelector('[data-a=owash]'); return e && e.innerText.replace(/\s+/g, ' ').trim(); }); }
    await sleep(500); await tap(page, '[data-a=owash]'); await until(page, () => document.querySelector('.ec-wnone')); await sleep(900);
    const q = await C(page, () => { const D = document.querySelector('.ec-drawer'); return D && { tx: D.innerText.replace(/\s+/g, ' '), six: [...D.querySelectorAll('.cndlad .cnd')].map(x => x.textContent.trim()).join(' '), over: D.scrollHeight - D.clientHeight }; }); await tap(page, '.ec-foot button'); const cl = await until(page, () => !document.querySelector('.ec-drawer')); await look(page, '還不用洗');
    rec(20, btn === '洗片 還不用洗' && q && /一張 \$400/.test(q.tx) && /再來洗不動/.test(q.tx) && /出到 VG 就有雜音/.test(q.tx) && q.six === 'NEW NM+ NM VG+ VG FAIR' && q.over <= 1 && cl && !errs(page).length, { 選單: btn, 頁: q, 關得掉: !!cl, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(21)) { const { ctx, page } = await open(W, H, { pos: 9, patch: 'r.shop.bargainPicked = true;' }), out = []; try {
    await waitScreen(page, 'night'); await sleep(600);
    for (const a of ['c', 'o', 'h']) { const id = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; r.plus = {}; r.stats.pressed = 0; r.tag = {};
        const id = r.bag.find(x => { const c = C.cards[x]; return !c.tier && c.c < 5 && c.o < 5 && c.h < 5; }); r.fresh0 = [id]; r.fresh = [id]; r.bag.forEach(x => { r.cond.c[x] = { h: 9, w: 0 }; }); r.cond.c[id] = { h: 2, w: 1 };
        E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['doctor', 'trade']; p.left = 3; p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); return id; });
      for (let i = 0; i < 5; i++) { await until(page, () => document.querySelector('.st-mt[data-k=doctor]')); await sleep(500); await tap(page, '.st-mt[data-k=doctor]'); if (await until(page, () => document.querySelector('.lb-sheet.stall.st-k-doctor'), null, 2500)) break; } await sleep(600);
      const ef = () => C(page, id => { const c = window.DipLabEngine.effCard(window.DipLabContent, window.__lab.run, id); return { c: c.c, o: c.o, h: c.h, ax: c.wornAxis }; }, id), b0 = await ef();
      await tap(page, `[data-doc="${id}"]`); await sleep(200); await tap(page, '[data-do=press]'); await sleep(300); await tap(page, `[data-axp="${a}"]`); await sleep(300);
      const L = await C(page, () => ({ b: Object.fromEntries([...document.querySelectorAll('[data-axp]')].map(x => [x.dataset.axp, (x.innerText.match(/(\d)→(\d)/) || []).slice(1).map(Number)])), fx: (document.querySelector('.lb-sheet.stall .st-fx') || {}).innerText || '' }));
      await tap(page, '.lb-sheet.stall .st-pay'); await sleep(900); const b1 = await ef(); await look(page, '重壓');
      out.push([a, L.b, b0, b1, ['c', 'o', 'h'].every(x => L.b[x][0] === b0[x] && L.b[x][1] === b0[x] + 1 && b1[x] === b0[x] + (x === a ? 1 : 0)) && b1.ax === b0.ax && /片況不變/.test(L.fx)]); }
    rec(21, out.length === 3 && out.every(x => x[4]) && !errs(page).length, { 三軸: out, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(22)) { const { ctx, page } = await open(W, H, { seen: { condNoise: false }, patch: 'r.shop.bargainPicked = true; r.shop.v8 = null; r.bag.forEach((id, k) => { r.cond.c[id] = { h: k < 2 ? 2 : 9, w: k < 2 ? 1 : 0 }; });' }); try {
    const bub = () => C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.getBoundingClientRect().width > 2); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height - 12, e.innerText.replace(/\s+/g, '')]; });
    await waitScreen(page, 'night'); let s0 = null; for (let i = 0; i < 100 && !(s0 = await bub()); i++) await sleep(150); await sleep(1200); if (s0) await page.touchscreen.tap(s0[0], s0[1]); await sleep(500);
    const heard = await C(page, () => !!window.__lab.save.seen.condNoise), gone = !(await bub());
    await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag [data-a=wash]')); await sleep(600); await tap(page, '.lb-sheet.bag [data-a=wash]'); await until(page, () => document.querySelector('.ec-wash .ec-wt')); await sleep(1100);
    await tap(page, '.ec-foot [data-a=wgo]'); await sleep(260); await tap(page, '.ec-drawer .ec-x, .ec-drawer [data-a=close]'); let s1 = null; const t0 = Date.now(); while (Date.now() - t0 < 4000 && !(s1 = await bub())) await sleep(100); await sleep(700); const s2 = await bub();
    rec(22, s0 && /有雜音了/.test(s0[2]) && heard && gone && s1 && /好了/.test(s1[2]) && s2 && s2[2] === s1[2] && !errs(page).length, { 第一句: s0 && s0[2], 點掉就算聽過: heard, 洗到一半關掉: s1 && s1[2], 停得住: !!s2, 錯: errs(page) });
  } finally { await ctx.close(); } }

  if (want(23)) { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; const X = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); for (let k = 40; r.bag.length < 12; k += 7) { r.bag.push(X[k]); r.stats.bought.push(X[k]); } r.bag.forEach((id, k) => { r.cond.c[id] = { h: k % 3 ? 9 : 2, w: 0 }; });' }); try {
    await waitScreen(page, 'night'); await sleep(900); await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelector('.ec-spick')); await sleep(900);
    const q = await C(page, () => { const D = document.querySelector('.ec-drawer'), g = D.querySelector('.ec-grid'), R = g.getBoundingClientRect(), T = [...g.querySelectorAll('.ec-spick')].slice(0, 8).map(t => { const v = t.querySelector('.ec-sv'); return v ? Math.round(v.getBoundingClientRect().bottom - R.bottom) : null; }); return { 高: +(D.offsetHeight / document.getElementById('app').clientHeight).toFixed(3), 前兩排價錢離底: T, 那句: /最多 \$200/.test(D.innerText) }; });
    rec(23, q.那句 && q.前兩排價錢離底.length === 8 && q.前兩排價錢離底.every(x => x != null && x <= 1) && q.高 <= .75 && !errs(page).length, { ...q, 錯: errs(page) }); await look(page, '賣十二張');
  } finally { await ctx.close(); } }

  if (want(24)) { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; r.bag.forEach((id, k) => { r.cond.c[id] = { h: 9, w: 0 }; }); r.cond.c[r.bag[0]].h = 4;' }); try {
    await toDuel(page); await C(page, () => { const r = window.__lab.run; r.duel.p.plays = { [r.bag[0]]: 1 }; window.__lab.forceWin(); }); await until(page, () => document.querySelector('.lt-sheet'), null, 20000); await sleep(1800);
    const q = await C(page, () => { const e = document.querySelector('.lb-worn.s, .lb-worn'), K = window.DipLabCond, C = window.DipLabContent; if (!e) return { none: 1 }; const w = () => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width; }, box = () => e.getBoundingClientRect().width, now = e.textContent, one = e.classList.contains('s'); let n = 0, cut = 0;
      if (one) { const ids = Object.keys(C.cards).filter((x, i) => !C.cards[x].tier && i % 5 === 0); for (const id of ids) { const al = { album: C.cards[id].album, from: 'NM+', g: 'NM' }; for (const [L, x] of [[K.gotForms(K.ui('gotVG', al) + '，' + K.ui('gotWash'), K.ui('washSub', { k: 1 })), 'gotVGC'], [K.gotForms(K.ui('gotDown', al), K.ui('gotDownS', { k: 1 })), 'gotDownC'], [K.gotForms(K.ui('gotFAIR', al) + '，' + K.ui('gotWash'), K.ui('fairN', { n: 1 })), 'gotFAIRC']]) { L.splice(L.length - 1, 0, K.ui(x, { k: 1 })); e.textContent = L[0]; for (let i = 0; i < L.length && w() > box() + .01; i++) e.textContent = L[i]; n++; if (w() > box() + .02) cut++; } } e.textContent = now; }
      return { 現在: now, 量了: n, 被切: cut, 現在切: one && w() > box() + .02 }; });
    const inf = await C(page, async () => { const r = window.__lab.run, id = r.bag[0], c = window.DipLabContent.cards[id], P = document.querySelector('#panel') || document.body, d = document.createElement('div'); d.setAttribute('data-st', [c.c, c.o, c.h].join()); d.innerHTML = `<span data-info data-cid="${id.replace(/"/g, '&quot;')}">x</span>`; P.appendChild(d); d.firstChild.click(); await new Promise(o => setTimeout(o, 700)); const m = document.querySelector('#cardInfoMask'), t = m ? m.innerText.replace(/\s+/g, ' ') : ''; d.remove(); return t; });
    rec(24, !q.none && !q.被切 && !q.現在切 && inf.length > 20 && !/片況|雜音/.test(inf) && !errs(page).length, { ...q, 他的那張: inf.slice(0, 60), 錯: errs(page) }); await look(page, '領獎標題列');
  } finally { await ctx.close(); } }
  if (want(25)) { const out = [];
    for (const k of ['trade', 'market', 'consign']) { const { ctx, page } = await open(W, H, { pos: 9, patch: 'r.shop.bargainPicked = true;' }); try {
      await waitScreen(page, 'night'); await sleep(600); await C(page, k => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; r.tag = {}; const X = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); for (let q = 40; r.bag.length < 13; q += 7) { r.bag.push(X[q]); r.stats.bought.push(X[q]); }
        r.bag.forEach((id, i) => { r.cond.c[id] = { h: [9, 8, 6, 4, 2, 1][i % 6], w: 0 }; if (i % 2) r.tag[id] = ['mint', 'sign', 'first'][i % 3]; }); E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = [k, 'doctor']; p.left = 3; p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); }, k);
      for (let i = 0; i < 5; i++) { await until(page, k => document.querySelector(`.st-mt[data-k=${k}]`), k); await sleep(500); await tap(page, `.st-mt[data-k=${k}]`); if (await until(page, k => document.querySelector(`.lb-sheet.stall.st-k-${k}`), k, 2500)) break; } await sleep(700);
      if (k !== 'consign') { await C(page, () => { const e = [...document.querySelectorAll('.lb-sheet.stall button')].find(x => /賣唱片給他|賣給他/.test(x.innerText)); if (e) e.setAttribute('data-kk', '1'); }); await tap(page, '[data-kk="1"]'); await sleep(900); }
      const q = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, X = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.min(p.right, q.right) - Math.max(p.left, q.left) > .5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > .5; }, T = [...document.querySelectorAll('.lb-sheet.stall .st-pk')]; return { n: T.length, ok: T.filter(t => { const s = t.querySelector('.cnd'); return s && s.textContent.trim() === E.condOf(r, t.dataset.pk).g; }).length, over: T.filter(t => { const s = t.querySelector('.cnd'); return s && [...t.querySelectorAll('.v8t, .st-inf i')].some(v => X(s, v)); }).length }; });
      out.push([k, q, q.n >= 6 && q.ok === q.n && !q.over && !errs(page).length, errs(page)]); await look(page, '市集 ' + k);
    } finally { await ctx.close(); } }
    rec(25, out.every(x => x[2]), out); }

  if (want(26)) { const { ctx, page } = await open(W, H, { pos: 6, patch: 'r.shop.bargainPicked = true; r.tag = {}; r.bag.forEach((id, k) => { r.cond.c[id].h = [2, 1][k % 2]; });' }); try {
    const inf = async id => { const t = await C(page, async id => { window.DipLabCardInfo.open(window.DipLabContent.cards[id], { from: 'bag' }); await new Promise(o => setTimeout(o, 500)); const m = document.querySelector('#cardInfoMask'); return m ? m.innerText.replace(/\s+/g, ' ') : ''; }, id); await C(page, () => { const x = document.querySelector('#cardInfoMask .x, #cardInfoMask [data-a=close], #cardInfoMask button'); if (x) x.click(); }); await sleep(500); return t; };
    await waitScreen(page, 'night'); await sleep(900); const id0 = await C(page, () => window.__lab.run.bag[0]), t0 = await inf(id0); await jsClick(page, '#top [data-a=pause]'); await sleep(600); await jsClick(page, '.lb-modal [data-a=replay]');
    for (let g = 0; g < 400; g++) { const q = await C(page, () => [window.__lab.screen(), !!document.querySelector('.lb-sheet.tutintro .say .nx.on')]); if (q[0] === 'duel') break; if (q[1]) { await sleep(330); await tap(page, '.lb-sheet.tutintro .say'); } await sleep(150); }
    await duelReady(page, 20000).catch(() => {}); await sleep(900); const own = await C(page, () => window.DipLabDuel.api().duel().p.hand.filter(c => c && window.__lab.run.bag.includes(c.id)).map(c => c.id)), st = await C(page, () => document.querySelectorAll('.dl .cnd').length), t1 = own.length ? await inf(own[0]) : '';
    rec(26, /片況/.test(t0) && own.length > 0 && t1.length > 20 && !/片況|雜音/.test(t1) && !st && !errs(page).length, { 店裡: t0.slice(0, 60), 教學台上自己的: own.length, 貼紙: st, 教學裡: t1.slice(0, 80), 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(27)) { const out = [];
    for (const k of ['交還', '洗片']) { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; r.shop.v8 = null; const X = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); for (let q = 40; r.bag.length < 12; q += 7) { r.bag.push(X[q]); r.stats.bought.push(X[q]); } r.bag.forEach((id, i) => { r.cond.c[id] = { h: i < 3 ? 2 : 9, w: 0 }; });' }); try {
      const bub = () => C(page, () => { const e = [...document.querySelectorAll('.ds-say.wait')].find(x => x.getBoundingClientRect().width > 2); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height - 12, e.innerText.replace(/\s+/g, '')]; }), dr = () => C(page, () => !!document.querySelector('.ec-drawer'));
      await waitScreen(page, 'night'); await sleep(1000);
      if (k === '洗片') { await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag [data-a=wash]')); await sleep(600); await tap(page, '.lb-sheet.bag [data-a=wash]'); await until(page, () => document.querySelector('.ec-wash .ec-wt')); await sleep(1100); await tap(page, '.ec-foot [data-a=wgo]'); }
      else { await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelector('.ec-spick')); await sleep(1100); await C(page, () => { const t = [...document.querySelectorAll('.ec-spick')].find(x => /交還老闆/.test(x.innerText)); if (t) t.setAttribute('data-kk', '1'); }); await tap(page, '[data-kk="1"]'); await sleep(500); await tap(page, '.ec-foot [data-a=cgo]'); }
      let b0 = null; for (let i = 0; i < 60 && !(b0 = await bub()); i++) await sleep(100); await sleep(2800); b0 = await bub(); const d0 = await dr(); if (b0) await page.touchscreen.tap(b0[0], b0[1]); await sleep(900); const b1 = await bub(), d1 = await dr();
      const sp = await C(page, () => { const v = document.querySelector('.ec-veil').getBoundingClientRect(), d = document.querySelector('.ec-drawer').getBoundingClientRect(); for (let y = d.y - 14; y > v.y + 6; y -= 8) for (let x = v.x + 8; x < v.right - 8; x += 12) if (!window.__lab.stage.hitAt(x, y)) return [x, y]; return null; }).catch(() => null); if (sp) await page.touchscreen.tap(sp[0], sp[1]); await sleep(900); const d2 = await dr();
      out.push([k, b0 && b0[2], { 點之前: d0, 泡泡收了: !b1, 抽屜還在: d1, 點空地就關: !d2 }, !!b0 && d0 && !b1 && d1 && !d2 && !errs(page).length, errs(page)]);
    } finally { await ctx.close(); } }
    rec(27, out.every(x => x[3]), out); }
  if (want(28)) { const { ctx, page } = await open(W, H, { patch: "r.shop.bargainPicked = true; r.shop.v8 = null; r.bag.forEach((id, k) => { r.cond.c[id] = { h: [2, 2, 1][k] || 9, w: 0 }; }); const x = Object.keys(C.cards).find(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); r.cond.lost.push({ id: x, pos: r.pos - 1, pk: 5, pw: 9 });" }); try {
    const bub = () => C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.getBoundingClientRect().width > 2); return e && e.innerText.replace(/\s+/g, ''); });
    await waitScreen(page, 'night'); await sleep(1200); const at = await C(page, () => { const q = window.__lab.stage.hotRect('owner'); return q && [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2]; }), said = []; let sub = null;
    for (let t = 0; t < 2; t++) { for (let k = 0; k < 5 && !(await page.$('.lb-sheet.owner [data-a=talk]')); k++) { await page.touchscreen.tap(at[0], at[1]); await sleep(1300); } await sleep(400); if (!t) sub = await C(page, () => (document.querySelector('[data-a=owash] .sub') || {}).textContent); await tap(page, '.lb-sheet.owner [data-a=talk]'); let b0 = null; for (let i = 0; i < 40 && !(b0 = await bub()); i++) await sleep(100); said.push(b0); await sleep(900); const q = await C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.getBoundingClientRect().width > 2); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height - 12]; }); if (q) await page.touchscreen.tap(q[0], q[1]); await sleep(900); }
    const w0 = await C(page, () => window.DipLabContent.cond.say.brokeTalk.replace(/\s+/g, ''));
    await C(page, () => { const r = window.__lab.run; r.cond.c[r.bag[4]].h = 4; }); await toDuel(page); await C(page, () => { const r = window.__lab.run; r.duel.p.plays = { [r.bag[4]]: 1 }; window.__lab.forceWin(); }); await until(page, () => document.querySelector('.lt-sheet'), null, 20000); await sleep(1500);
    const n = await C(page, () => { const e = document.querySelector('.lb-worn'); return e && [e.classList.contains('s'), e.textContent]; }); await look(page, '壞了之後聊聊');
    rec(28, said[0] === w0 && said[1] !== w0 && sub === '2 張有雜音，快壞 1 張' && n && (n[0] ? /有雜音|^背包 1 張雜音$/.test(n[1]) : /^背包裡《/.test(n[1])) && !errs(page).length, { 聊聊: said, 洗片小字: sub, 領獎那行: n, 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(29)) { const { ctx, page } = await open(W, H, { money: 9000, pos: 11, patch: "r.shop.bargainPicked = true; r.shop.v8 = null; const x = Object.keys(C.cards).find(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id) && !(r.shop.bargain || []).includes(id)); r.cond.lost = [{ id: x, pos: 8, pk: 5, pw: 9, o: 1 }]; r.cond.find = x; r.cond.got = 1; r.bag.slice(0, 6).forEach(id => { r.cond.c[id].h = 2; });", seen: { tip_cond: false } }); try {
    await waitScreen(page, 'night'); await sleep(1000); const id0 = await C(page, () => window.__lab.run.cond.find);
    await C(page, () => { window.DipLabEcon.openBargain(); }); await until(page, () => document.querySelector('.ec-drawer .ec-tile')); await sleep(900);
    const line = () => C(page, () => { const e = document.querySelector('.ec-drawer .ec-line'), q = e && e.querySelector('.pt'); return e && [(e.querySelector('.n') || {}).textContent, q && q.textContent, q ? q.scrollWidth - q.clientWidth : 0]; }), alb = await C(page, id => window.DipLabContent.cards[id].album, id0);
    const first = await C(page, id => { const t = document.querySelector('.ec-drawer .ec-tile'); return [t.dataset.cid === id, /找到的/.test(t.innerText)]; }, id0), a = await line();
    await tap(page, '.ec-drawer .ec-tile', 1); await sleep(400); const b1 = await line(); await tap(page, '.ec-drawer .ec-tile', 1); await sleep(300); await tap(page, '.ec-drawer .ec-tile', 0); await sleep(400); const c1 = await line();
    await tap(page, '.ec-drawer [data-a=bbuy]'); const toast = await until(page, () => { const e = [...document.querySelectorAll('.lb-toast')].find(x => /回來了|進背包/.test(x.textContent)); return e && e.textContent; }, null, 4000); await sleep(700);
    const got = await C(page, id => { const r = window.__lab.run, q = window.DipLabEngine.condOf(r, id); return [r.bag.includes(id), q && q.g, r.cond.find]; }, id0);
    await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await toDuel(page); await sleep(1300); await page.touchscreen.tap(W / 2, 90); const tip = await until(page, () => { const e = document.querySelector('#tutTip .tut-tip'); return e && (e.innerText || '').trim().length > 4 && getComputedStyle(e).visibility; }, null, 12000);
    await jsClick(page, '#top [data-a=pause]'); await sleep(500); await jsClick(page, '.lb-modal [data-a=shelf]'); await until(page, () => document.querySelector('.lb-page.shelf')); await sleep(400); const vis = () => C(page, () => { const e = document.querySelector('#tutTip .tut-tip'); return e ? getComputedStyle(e).visibility : null; }), v1 = await vis(); await jsClick(page, '.lb-page.shelf [data-a=close]'); await sleep(500); const v2 = await vis();
    rec(29, first[0] && first[1] && a[1] === '老闆幫你找回來的，只留這一輪。' && a[2] <= 0 && a[0].includes(alb) && !b1[0].includes(alb) && c1[1] === a[1] && toast && toast.startsWith('《' + alb + '》回來了') && got[0] && got[1] === 'NEW' && got[2] === null && tip === 'visible' && v1 === 'hidden' && v2 === 'visible' && !errs(page).length, { 第一格: first, 一打開: a, 點別張: b1, 點回來: c1, 吐司: toast, 買到: got, 提示: [tip, v1, v2], 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(30)) for (const how of ['bubble', 'side', 'found']) { const { ctx, page } = await open(W, H, { money: 3000, pos: 11, patch: "r.shop.bargainPicked = true; r.shop.v8 = null; r.cond.c[r.bag[2]].h = 2;" + (how === 'found' ? " r.cond.c[r.bag[0]].h = 1; const x = Object.keys(C.cards).find(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id) && !(r.shop.bargain || []).includes(id)); r.cond.lost = [{ id: x, pos: 8, pk: 5, pw: 9, o: 1 }]; r.cond.find = x; r.cond.got = 1; r.cond.news = [{ t: 'found', id: x, round: r.round }];" : ''), seen: { condNoise: false, condLast: false } }); try {
    await waitScreen(page, 'night'); const q = await until(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => /幫你洗|再出就壞|找到了/.test(x.innerText)); if (!e) return null; const b = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ''), x: b.x, y: b.y, w: b.width, h: b.height }; }, null, 15000); await sleep(900);
    if (how === 'found') { rec(30, q && /找到了/.test(q.t) && !errs(page).length, { 都有得講時先講: q && q.t }); continue; }
    if (how === 'bubble') await page.touchscreen.tap(q.x + q.w / 2, q.y + q.h * .4); else { await sleep(1200); const p = await C(page, () => { const s = window.__lab.stage; for (let y = 90; y < 300; y += 7) for (let x = 12; x < innerWidth - 12; x += 9) { const e = document.elementFromPoint(x, y); if (e && e.tagName === 'CANVAS' && !s.hitAt(x, y)) return [x, y]; } return null; }); await page.touchscreen.tap(p[0], p[1]); }
    const w = await until(page, () => !!document.querySelector('.ec-drawer.ec-wash'), null, how === 'bubble' ? 6000 : 2200), st = await C(page, () => [!!window.__lab.save.seen.condNoise, document.querySelectorAll('.ds-say.owner').length]); await look(page, '點泡泡');
    rec(30, q && /點我，我幫你洗/.test(q.t) && (how === 'bubble' ? !!w : !w) && st[0] && !errs(page).length, { 怎麼點: how, 那句: q && q.t, 開了洗片頁: !!w, 記成聽過: st[0], 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(31)) { const { ctx, page } = await open(W, H, { money: 600, pos: 8, patch: "r.shop.bargainPicked = true; r.shop.v8 = null; const L = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id) && E.sellValue(C, C.cards[id]) >= 300); while (r.bag.length < 11) { const id = L.pop(); r.bag.push(id); r.cond.c[id] = { h: 9, w: 0 }; }" }); try {
    await waitScreen(page, 'night'); await sleep(900); const key = await C(page, () => { const r = window.__lab.run, C = window.DipLabContent, E = window.DipLabEngine; for (const k of Object.keys(r.shop.bins)) { const L = r.shop.bins[k], id = L && L[0]; const p = id && !String(id).startsWith('blind') && C.cards[id] ? E.priceOf(C, id) : 0; if (p >= 800 && p <= 1200) return [k, p, id]; } return null; });
    const hr = await C(page, k => { const q = window.__lab.stage.hotRect('bin:' + k); return [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2]; }, key[0]);
    await page.touchscreen.tap(hr[0], hr[1]); await until(page, () => document.querySelector('.ec-drawer .ec-one')); await sleep(900); const go = await C(page, () => { const b = document.querySelector('.ec-drawer [data-a=sellgo]'); return b && b.innerText.replace(/\s+/g, ' '); }); await tap(page, '.ec-drawer [data-a=sellgo]');
    await until(page, () => document.querySelectorAll('.ec-drawer .ec-spick').length > 5); await sleep(1100); const note = () => C(page, () => (document.querySelector('.ec-drawer .ec-cnote') || {}).innerText), n0 = await note(); const order = await C(page, () => [...document.querySelectorAll('.ec-drawer .ec-spick[data-a=cpick]')].map(e => [e.dataset.cid, window.DipLabEngine.sellQuote(window.__lab.run, window.DipLabContent, e.dataset.cid)]).map(([id, q], i) => [i, q && q.ok && !q.reclaim ? q.earn : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]));
    await tap(page, '.ec-drawer .ec-spick[data-a=cpick]', order[0][0]); await sleep(300); const n1 = await note(); await tap(page, '.ec-drawer .ec-spick[data-a=cpick]', order[1][0]); await sleep(300); const n2 = await note(), lack = key[1] - 600, want1 = lack - order[0][1], want2 = want1 - order[1][1], f = v => (v > 0 ? `還差 $${v.toLocaleString('en-US')}` : '這樣就夠了');
    // 買連點五下
    await C(page, () => { window.DipLabEcon.close(); window.__lab.money(9000); window.__lab.go('night'); }); await sleep(1200); const c0 = await C(page, () => window.__lab.run.bag.length); await page.touchscreen.tap(hr[0], hr[1]); await until(page, () => document.querySelector('.ec-drawer .ec-one [data-a=buy]')); await sleep(900);
    const bq = await C(page, () => { const b = document.querySelector('.ec-drawer .ec-one [data-a=buy]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); for (let i = 0; i < 5; i++) { await page.touchscreen.tap(bq[0], bq[1]); await sleep(130); } await sleep(900); const c1 = await C(page, () => window.__lab.run.bag.length);
    // 自己去賣：沒有「還差」
    await C(page, () => { window.DipLabEcon.close(); window.__lab.go('night'); }); await sleep(900); await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelectorAll('.ec-drawer .ec-spick').length > 5); await sleep(700); const n3 = await note();
    // 特價區買光
    await C(page, () => { window.DipLabEcon.close(); const r = window.__lab.run; r.shop.bargain = r.shop.bargain.slice(0, 1); if (r.shop.radio) delete r.shop.radio; r.radio = null; window.__lab.go('night'); }); await sleep(900); const sr = await C(page, () => { const h = window.__lab.stage.hotspots().find(x => x.action === 'crate:sale'), q = window.__lab.stage.hotRect(h.id); return [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2]; });
    await page.touchscreen.tap(sr[0], sr[1]); await until(page, () => document.querySelector('.ec-drawer .ec-tile')); await sleep(900); await tap(page, '.ec-drawer .ec-tile', 0); await sleep(300); await tap(page, '.ec-drawer [data-a=bbuy]'); const say = await until(page, () => { const e = [...document.querySelectorAll('.ds-say')].find(x => /特價區賣完了/.test(x.innerText)); return e && e.innerText.replace(/\s+/g, ''); }, null, 6000); await sleep(1200); const still = await C(page, () => [...document.querySelectorAll('.ds-say')].some(x => /特價區賣完了/.test(x.innerText)));
    rec(31, go && go.includes('還差') && n0.includes(f(lack)) && n1.includes(f(want1)) && n2.includes(f(want2)) && !/還差|這樣就夠/.test(n3) && c1 === c0 + 1 && say && still && !errs(page).length, { 箱子: key.slice(0, 2), 鈕: go, 一進去: n0, 勾一張: n1, 勾兩張: n2, 自己去賣: n3, 連點五下買了: c1 - c0, 賣完那句: [say, still], 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(32)) { const bad = [], { ctx, page } = await open(W, H, { pos: 1, hp: 30, maxHp: 30, level: 1, money: 1000, patch: 'r.shop.bargainPicked = false; r.stats.v8 = null; r.bag = r.bag.slice(0, 5); Object.keys(r.cond.c).forEach(id => { if (!r.bag.includes(id)) delete r.cond.c[id]; });' }); let d = {}; try {
    // (a) 開局挑三張
    await waitScreen(page, 'night'); await until(page, () => document.querySelectorAll('.ec-drawer .ec-tile').length === 6, null, 15000); await sleep(1200);
    const g0 = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return { 送的: r.bag.map(id => E.condOf(r, id).g), 特價: [...document.querySelectorAll('.ec-drawer .ec-tile')].map(t => (t.querySelector('.cnd') || {}).textContent) }; });
    d = g0; if (new Set(g0.送的).size < 3 || g0.送的.length !== 5 || g0.送的.some(g => /^(VG|FAIR)$/.test(g))) bad.push('送的五張 ' + g0.送的); if (g0.特價.some(g => g !== 'VG+')) bad.push('特價六張 ' + g0.特價);
    for (let i = 0; i < 3; i++) { await tap(page, '.ec-drawer .ec-tile', i); await sleep(420); }
    await tap(page, '.ec-drawer [data-a=take]'); await until(page, () => !document.querySelector('.ec-drawer .ec-tile') && window.__lab.run.bag.length === 8, null, 12000); await sleep(900);
    const g1 = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return r.bag.slice(5).map(id => E.condOf(r, id).g); }); if (g1.join() !== 'VG+,VG+,VG+') bad.push('挑的三張 ' + g1);
    await toDuel(page); await sleep(900);
    const g2 = await C(page, () => { const E = window.DipLabEngine, r = window.__lab.run, d = window.DipLabDuel.api().duel(); return [...document.querySelectorAll('.dl .hand .tile[data-i]')].filter(t => /^\d$/.test(t.dataset.i)).map(t => { const c = d.p.hand[+t.dataset.i], s = t.querySelector('.cnd'); return [s && s.textContent.trim(), c && E.condOf(r, c.id).g]; }); });
    d.台上 = g2.map(x => x[0]).join(' '); if (g2.length !== 5 || g2.some(x => x[0] !== x[1])) bad.push('台上 ' + J(g2)); await look(page, '新開一趟'); if (errs(page).length) bad.push(errs(page));
  } finally { await ctx.close(); }
    // (b) 店裡唱盤
    { const { ctx, page } = await open(W, H, { pos: 9, patch: 'r.shop.bargainPicked = true;' }); try {
      await waitScreen(page, 'night'); await sleep(600); await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; r.bag.forEach((id, i) => { r.cond.c[id] = { h: [9, 8, 6, 4, 2, 1][i % 6], w: 0 }; }); E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['home', 'doctor']; p.left = 3; p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); });
      for (let i = 0; i < 5; i++) { await until(page, () => document.querySelector('.st-mt[data-k=home]')); await sleep(500); await tap(page, '.st-mt[data-k=home]'); if (await until(page, () => document.querySelector('.lb-sheet.stall.st-k-home'), null, 2500)) break; } await sleep(700);
      const q = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, T = [...document.querySelectorAll('.lb-sheet.stall .st-pk')]; return { 那句: (document.querySelector('.lb-sheet.stall .st-q9') || {}).innerText || '', n: T.length, 對: T.filter(t => { const s = t.querySelector('.cnd'); return s && s.textContent.trim() === E.condOf(r, t.dataset.pk).g; }).length, 背包: r.bag.length, c: JSON.stringify(r.cond.c) }; });
      await tap(page, '.lb-sheet.stall .st-pk', 0); await sleep(400); await C(page, () => { const e = [...document.querySelectorAll('.lb-sheet.stall .ft button, .lb-sheet.stall button.pri, .lb-sheet.stall .lb-btn')].find(x => /放|唱盤/.test(x.innerText) && !x.classList.contains('st-pk') && !x.disabled); if (e) e.setAttribute('data-kk', '1'); }); const put = await tap(page, '[data-kk="1"]'); await sleep(1200); const c1 = await C(page, () => JSON.stringify(window.__lab.run.cond.c));
      d.店裡唱盤 = q.那句; if (!/不會變舊/.test(q.那句) || q.對 !== q.n || q.n !== q.背包) bad.push('店裡唱盤 ' + J([q.那句, q.n, q.對, q.背包])); if (!put || c1 !== q.c) bad.push('放上去之後片況變了 ' + J([put, c1 === q.c])); await look(page, '店裡唱盤'); if (errs(page).length) bad.push(errs(page));
    } finally { await ctx.close(); } }
    // (c) 試玩鈕按過、關掉分頁
    { const { ctx, page } = await open(W, H, { money: 700, patch: 'r.shop.bargainPicked = true;' }, '&try=1'); try {
      const J0 = p => C(p, () => { const r = window.__lab.run; return JSON.stringify([r.seedKey, r.pos, r.bag, r.money, r.cond.c]); }); await waitScreen(page, 'night'); await sleep(700); const me = await J0(page);
      await tap(page, '.lb-try-chip'); await until(page, () => document.querySelector('.lb-try')); await sleep(400); await tap(page, '.lb-try [data-t="cond:found"]'); await until(page, () => window.DipLabEngine.condFind(window.__lab.run), null, 15000); await sleep(1500);
      const p2 = await ctx.newPage(); const E2 = []; p2.on('pageerror', e => E2.push(String(e))); p2.setDefaultTimeout(20000); await page.close(); await openTitle(p2, Q('&try=1')); await jsClick(p2, '[data-a=cont]'); await waitScreen(p2, 'night'); await sleep(900); const mid = await J0(p2);
      await tap(p2, '.lb-try-chip'); await until(p2, () => document.querySelector('.lb-try')); await sleep(400); const has = !!(await p2.$('.lb-try [data-t="cond:mine"]')); if (has) { await tap(p2, '.lb-try [data-t="cond:mine"]'); await sleep(4000); await waitScreen(p2, 'night', 15000).catch(() => {}); } const back = await J0(p2);
      d.關分頁 = { 那顆還在: has, 回得去: back === me }; if (mid === me || !has || back !== me || E2.length) bad.push('關掉分頁 ' + J([mid === me, has, back === me, E2]));
    } finally { await ctx.close(); } }
    rec(32, !bad.length, { ...d, 不對的: bad }); }
  if (want(33)) { const out = {}; let ok = true;
    for (const [nm, cond] of [['片況', true], ['聽膩', false]]) { const { ctx, page } = await open(W, H, { pos: 2, hp: 14, maxHp: 20, cond, seen: { hpCarry: false, condNoise: false }, patch: 'r.shop.bargainPicked = true; if (r.cond) r.bag.forEach((id, k) => { r.cond.c[id] = { h: k ? 7 : 2, w: 0 }; });' }); try {
      await waitScreen(page, 'night'); const say = () => C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.getBoundingClientRect().width > 2); return e && e.innerText.replace(/\s+/g, ''); }).catch(() => null);
      const t1 = await until(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => /聲望會帶到下一位/.test(x.innerText)); return e && e.innerText.replace(/\s+/g, ''); }, null, 12000); await sleep(1050); await tap(page, '.ds-say.owner'); await sleep(500); const got = await C(page, () => !!window.__lab.save.seen.hpCarry), gone = !(await say());
      let t2 = null; if (cond) { await toDuel(page); await C(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await jsClick(page, '[data-a=skip], .lt-sheet [data-a=none], [data-a=noloot]').catch(() => {}); await C(page, () => { if (window.__lab.screen() !== 'night') window.__lab.go('reward'); }).catch(() => {});
        for (let i = 0; i < 60 && (await C(page, () => window.__lab.screen())) !== 'night'; i++) { await C(page, () => { const b = [...document.querySelectorAll('#panel button')].find(x => /不收|跳過/.test(x.innerText)); if (b) b.click(); }); await sleep(300); }
        t2 = await until(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => /有雜音了/.test(x.innerText)); return e && e.innerText.replace(/\s+/g, ''); }, null, 12000); }
      out[nm] = [t1, '記成聽過 ' + got, t2, errs(page)]; if (!t1 || !gone || got !== cond || (cond && !t2) || errs(page).length) ok = false;
    } finally { await ctx.close(); } }
    rec(33, ok, out); }
  if (want(34)) for (const from of ['bin', 'sale']) { const { ctx, page } = await open(W, H, { money: from === 'bin' ? 700 : 60, pos: 8, patch: "r.shop.bargainPicked = true; r.shop.v8 = null; const L = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id) && E.sellValue(C, C.cards[id]) >= 300); while (r.bag.length < 12) { const id = L.pop(); r.bag.push(id); r.cond.c[id] = { h: 9, w: 0 }; }" }); try {
    await waitScreen(page, 'night'); await sleep(900); const mid = q => [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2];
    const key = await C(page, from => { const r = window.__lab.run, C = window.DipLabContent, E = window.DipLabEngine; if (from === 'sale') return ['sale']; for (const k of Object.keys(r.shop.bins)) { const L = r.shop.bins[k], id = L && L[1]; const p = id && !String(id).startsWith('blind') && C.cards[id] ? E.priceOf(C, id) : 0; if (p >= 800 && p <= 1200) return [k, p, id]; } return null; }, from);
    const hr = mid(await C(page, k => { const st = window.__lab.stage, h = k === 'sale' ? st.hotspots().find(x => x.action === 'crate:sale').id : 'bin:' + k, q = st.hotRect(h); return { x: q.left != null ? q.left : q.x, y: q.top != null ? q.top : q.y, w: q.width || q.w, h: q.height || q.h }; }, key[0]));
    await page.touchscreen.tap(hr[0], hr[1]); await until(page, () => document.querySelector('.ec-drawer .ec-one, .ec-drawer .ec-tile')); await sleep(900);
    let sel0 = null; if (from === 'bin') { await tap(page, '.ec-drawer [data-a=next]'); await sleep(500); } else { await tap(page, '.ec-drawer .ec-tile', 0); await sleep(350); await tap(page, '.ec-drawer .ec-tile', 1); await sleep(350); sel0 = await C(page, () => [...document.querySelectorAll('.ec-drawer .ec-tile.sel')].map(e => e.dataset.cid).sort().join()); }
    const alb = () => C(page, () => { const e = document.querySelector('.ec-drawer .ec-one [data-a=buy], .ec-drawer .ec-one [data-cid]'); return e && e.dataset.cid; });
    const had = await C(page, () => !!document.querySelector('.ec-drawer [data-a=sellgo]')); await tap(page, '.ec-drawer [data-a=sellgo]'); await until(page, () => document.querySelectorAll('.ec-drawer .ec-spick').length > 5); await sleep(1100);
    const b0 = await C(page, () => !!document.querySelector('.ec-drawer [data-a=cback]')), n0 = await C(page, () => window.__lab.run.bag.length);
    const ord = await C(page, () => [...document.querySelectorAll('.ec-drawer .ec-spick[data-a=cpick]')].map((e, i) => [i, window.DipLabEngine.sellQuote(window.__lab.run, window.DipLabContent, e.dataset.cid)]).map(([i, q]) => [i, q && q.ok && !q.reclaim ? q.earn : 0]).sort((a, b) => b[1] - a[1]));
    await tap(page, '.ec-drawer .ec-spick[data-a=cpick]', ord[0][0]); await sleep(300); const g = await C(page, () => { const e = document.querySelector('.ec-drawer [data-a=cgo]').getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2]; });
    await page.touchscreen.tap(g[0], g[1]); await sleep(170); await page.touchscreen.tap(g[0], g[1]); await sleep(900); const n1 = await C(page, () => window.__lab.run.bag.length), scr1 = await C(page, () => window.__lab.screen());
    const bk = await C(page, () => { const e = document.querySelector('.ec-drawer [data-a=cback]'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, e.innerText, e.scrollWidth > e.clientWidth + 1, q.height]; });
    if (bk) { await page.touchscreen.tap(bk[0], bk[1]); await sleep(170); await page.touchscreen.tap(bk[0], bk[1]); }
    const ok = await until(page, from => (from === 'bin' ? document.querySelector('.ec-drawer .ec-one [data-a=buy]') : document.querySelector('.ec-drawer .ec-tile')) && !document.querySelector('.ec-spick'), from, 9000); await sleep(900);
    const end = await C(page, () => { const d = document.querySelector('.ec-drawer'), b = d && d.querySelector('[data-a=buy],[data-a=bbuy]'); return { 買: b && [b.innerText.replace(/\s+/g, ' '), !b.disabled], sel: [...document.querySelectorAll('.ec-drawer .ec-tile.sel')].map(e => e.dataset.cid).sort().join(), scr: window.__lab.screen() }; }), id = from === 'bin' ? await alb() : null;
    rec(34, had && !b0 && n1 === n0 - 1 && scr1 === 'night' && bk && bk[2] === '回去買' && !bk[3] && bk[4] >= 40 && ok && end.scr === 'night' && end.買 && end.買[1] && (from === 'bin' ? id === key[2] : sel0 && end.sel === sel0) && !errs(page).length, { 從: from, 原本: key.slice(0, 3), 一開始就有回去買: b0, 賣了: n0 - n1, 鈕: bk && bk.slice(2), 回到: from === 'bin' ? id : end.sel, 買: end.買, 畫面: end.scr, 錯: errs(page) });
  } finally { await ctx.close(); } }
  if (want(35)) { let d = {}, ok = true; { const { ctx, page } = await open(W, H, { pos: 8, patch: "r.shop.bargainPicked = true; const L = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id) && E.sellValue(C, C.cards[id]) >= 300); while (r.bag.length < 14) { const id = L.pop(); r.bag.push(id); r.cond.c[id] = { h: r.bag.length % 2 ? 2 : 9, w: 0 }; }" }); try {
      await waitScreen(page, 'night'); await sleep(700); await C(page, () => { window.DipLabEcon.openCounterSell(); }); await until(page, () => document.querySelectorAll('.ec-drawer .ec-spick').length > 5); await sleep(900);
      const see = () => C(page, () => { const g = document.querySelector('.ec-drawer .ec-grid'), bt = g.getBoundingClientRect().bottom; return { 藏: g.closest('.ec-drawer').classList.contains('ec-scroll') ? [...g.children].filter(t => t.getBoundingClientRect().bottom > bt + 3).length : 0, 寫: (document.querySelector('.ec-drawer .ec-line.ec-cl') || {}).textContent.trim(), 兩排差: Math.round(Math.max(...[...g.children].slice(0, 8).map(t => t.getBoundingClientRect().bottom)) - bt), 有雜音: [...g.children].slice(0, 8).map(t => (/有雜音/.test(t.innerText) ? 1 : 0)).join('') }; });
      const a = await see(); await C(page, () => { document.querySelector('.ec-drawer .ec-grid').scrollTop = 9999; }); await sleep(250); const z = await see(); d.十四張 = a; d.捲到底 = z; if (a.兩排差 > 1 || !/1/.test(a.有雜音.slice(0, 4)) || !/1/.test(a.有雜音.slice(4)) || a.寫 !== (a.藏 ? `下面還有 ${a.藏} 張 ▼` : '') || z.寫 || errs(page).length) ok = false;
    } finally { await ctx.close(); } }
    for (const two of [0, 1]) { const { ctx, page } = await open(W, H, { pos: 3, noCont: true, patch: "s.run = null; s.prologueDone = true; s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 7, bestStreak: 3, taken: 5, wins: 6 }]; s.met = s.met || {};" }); try {
      const low = await C(page, two => { const G = window.DipLabEngine.giftsOf(window.DipLabContent, 'hall'); return G[two ? G.length - 1 : 0]; }, two); if (two) await C(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1), E = window.DipLabEngine, C = window.DipLabContent, X = Object.keys(C.cards).find(id => E.canSeed(C, id) && !['hall', 'pearl', 'heresy'].some(t => E.giftsOf(C, t).includes(id)) && E.peak(C.cards[id]) === 5); s.shelf[X] = { at: '20261105#1', seen: true, own: true, src: 'run' }; localStorage.dipGameLab_v1 = JSON.stringify(s); }); await openTitle(page, Q('&card=' + encodeURIComponent(low))); await sleep(700); const bring = await C(page, () => (window.__lab.save.bring || {}).id); await tapReady(page, '[data-a=quiet]', 9000);
      for (let k = 0; k < 90 && !(await C(page, () => !!window.__lab.run)); k++) { await C(page, ([id, two]) => { const sd = document.querySelector('.lb-sheet.seeds'), t = sd && [...sd.querySelectorAll('.lb-ct')].find(x => x.dataset.cid === id); if (sd && !window.__sd35) window.__sd35 = [!!t, !!t && t.classList.contains('sel')]; if (two && sd && !window.__sd35x) { const o = [...sd.querySelectorAll('.lb-ct')].find(x => x.dataset.cid !== id && !x.classList.contains('sel')), pb = o && o.querySelector('[data-pick]'); window.__sd35x = o ? o.dataset.cid : 'none'; if (pb) return pb.click(); } const n = sd && sd.querySelector('[data-a=ok]:not([disabled])'); if (n) return n.click(); const f = document.querySelector('.lb-sheet .foot .pri:not([disabled])'); if (f) return f.click(); const q = document.querySelector('.lb-dq'); if (q) q.click(); }, [low, two]); await sleep(300); }
      const r = await C(page, id => { const r = window.__lab.run, E = window.DipLabEngine; return r && { 挑的那頁: window.__sd35, ace: r.ace, 五張都在: E.giftsOf(window.DipLabContent, r.ace).every(x => r.bag.includes(x)), 有: r.bag.includes(id), 送的: (r.gifts || []).includes(id), 片況: r.bag.includes(id) && E.condOf(r, id).g, 另外勾的: window.__sd35x ? [window.__sd35x, r.bag.includes(window.__sd35x) && E.condOf(r, window.__sd35x).g] : null, 幾張: r.bag.length, 其他: r.bag.filter(x => x !== id).map(x => E.condOf(r, x).g) }; }, low); d[two ? '帶一張又勾一張' : '帶來'] = [low, bring, r]; if (bring !== low || !r || !r.有 || r.送的 || (two ? !r.另外勾的 || r.另外勾的[1] !== 'NEW' || r.幾張 !== 5 : !r.五張都在) || String(r.挑的那頁) !== 'true,true' || r.片況 !== 'NEW' || r.其他.every(g => g === 'NEW') || errs(page).length) ok = false;
    } finally { await ctx.close(); } }
    rec(35, ok, d); }
  if (want(36)) { const out = []; let ok = true;
    const LONG = "const al = x => (C.cards[x].album || '').replace(/[^\\x00-\\xff]/g, 'xx').length, X = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)).sort((a, b) => al(b) - al(a))[0]; r.bag.push(X); r.stats.bought.push(X);";
    const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true; ' + LONG + ' r.bag.forEach((id, i) => { r.cond.c[id] = { h: [6, 8, 9][i] || 9, w: 0 }; });' }); try {
      const see = () => C(page, () => { const s = document.querySelector('.lt-sheet') || document.querySelector('.lb-sheet.reward'), e = s && s.querySelector('.lb-worn'), g = document.createRange(), B = x => x.getBoundingClientRect(); if (e) g.selectNodeContents(e); const f = s && s.querySelector('.foot'), one = !!(e && e.classList.contains('s')), hid = s && f ? [...s.querySelectorAll('button')].filter(b => !f.contains(b) && B(b).height > 2 && B(b).bottom > B(f).top + 1).map(b => b.innerText.slice(0, 8)) : ['沒有面板'];
        return { 字: e ? e.textContent : null, 讀屏: e ? (e.getAttribute('aria-label') || e.textContent) : null, 標題列: one, 切: !!e && (one ? B(g).width > B(e).width + .02 : e.scrollWidth > e.clientWidth + 1), 高: e ? e.offsetHeight : 0, 被蓋: hid, 捲: document.scrollingElement.scrollHeight - innerHeight }; });
      await toDuel(page); await C(page, () => { const r = window.__lab.run; r.duel.p.plays = { [r.bag[0]]: 1, [r.bag[1]]: 1, [r.bag[2]]: 1 }; window.__lab.forceWin(); }); await lootReady(page, 20000).catch(() => {}); await sleep(1500);
      const K = await C(page, () => { const r = window.__lab.run, C = window.DipLabContent, c = r.pending && r.pending.cond; return { down: c && c.down.map(x => x.from + '→' + x.g).join(), al: r.bag.map(id => C.cards[id].album) }; });
      const chk = async (nm, want, forms) => { const q = await see(), t = (q.字 || '').replace(/^背包裡/, ''), full = (q.讀屏 || '').replace(/^背包裡/, ''), good = want == null ? q.字 == null : (forms ? forms.test(t) : want.startsWith(t.replace(/…$/, '')) || t === want || (q.標題列 ? /^背包 \d+ 張(變舊|雜音|快壞)$/ : /^\d+ 張/).test(t)) && full === want && !q.切 && q.高 <= 36; if (!good || q.被蓋.length || q.捲 > 1) ok = false; out.push([nm, good, q]); await look(page, '領獎 ' + nm); };
      if (K.down !== 'NM→VG+,NM+→NM,NEW→NM+') ok = false; await chk('真的打一場，三張', `《${K.al[0]}》等 3 張變舊了`);
      // 其他情形：同一頁換一份引擎給的清單重畫（真的打的那場走過上面那條路了）
      const set = async (rows) => { await C(page, rows => { const r = window.__lab.run, G = window.DipLabContent.cond.num; for (const [i, from, g, h, w] of rows) r.cond.c[r.bag[i]] = { h, w: w || 0 }; if (rows.length) r.pending.cond = { down: rows.map(([i, from, g]) => ({ id: r.bag[i], from, g })), broke: [], fill: [] }; else delete r.pending.cond; window.__lab.go('reward'); }, rows); await sleep(500); await lootReady(page, 20000).catch(() => {}); await sleep(1300); };
      const last = K.al.length - 1;
      await set([[1, 'NM+', 'NM', 6]]); await chk('一張', `《${K.al[1]}》變舊了：NM+ → NM`);
      await set([[last, 'NM', 'VG+', 4]]); await chk('名字最長的那張變舊', `《${K.al[last]}》變舊了：NM → VG+`);
      await set([[0, 'VG+', 'VG', 2], [1, 'NM+', 'NM', 6]]); await chk('一張有雜音、一張變舊', `《${K.al[0]}》有雜音了，少 1 星，找老闆洗`);
      await set([[0, 'VG+', 'VG', 2, 2]]); await chk('有雜音、洗不動了', `《${K.al[0]}》有雜音了，少 1 星`);
      await set([[0, 'VG', 'FAIR', 1], [1, 'VG', 'FAIR', 1], [2, 'VG+', 'VG', 2]]); await chk('兩張快壞、一張有雜音', `《${K.al[0]}》等 2 張快壞了，找老闆洗`);
      await set([[last, 'VG+', 'VG', 2]]); await chk('名字最長的那張有雜音', `《${K.al[last]}》有雜音了，少 1 星，找老闆洗`);
      await set([]); await chk('沒有一張掉級', null);
      rec(36, ok && !errs(page).length, { 引擎: K.down, out: out.map(([n, g, q]) => [n, g ? '對' : '不對', q.字, q.高, q.被蓋.length ? q.被蓋 : '', q.捲]), 錯: errs(page) });
    } finally { await ctx.close(); } }
  if (want(37)) { const out = []; let ok = true;
    for (const [nm, ws, pick] of [['兩張，一張最後一次', [1, 0], null], ['兩張都最後一次', [1, 1], null], ['一張，最後一次', [1], null]]) { const { ctx, page } = await open(W, H, { patch: `r.shop.bargainPicked = true; r.shop.v8 = null; const ws = ${J(ws)}; r.bag.forEach((id, k) => { r.cond.c[id] = { h: k < ws.length ? 2 : 9, w: ws[k] || 0 }; });` }); try {
      const bub = () => C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.getBoundingClientRect().width > 2); if (!e) return null; const v = e.getBoundingClientRect(); return [e.innerText.replace(/\s+/g, ''), v.left >= -1 && v.right <= innerWidth + 1]; });
      await waitScreen(page, 'night'); await sleep(900); await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag [data-a=wash]')); await sleep(600); await tap(page, '.lb-sheet.bag [data-a=wash]'); await until(page, () => document.querySelector('.ec-wash .ec-wt')); await sleep(1100);
      await tap(page, '.ec-foot [data-a=wgo]'); let t = null; const t0 = Date.now(); while (Date.now() - t0 < 6000) { t = await bub(); if (t && /好了/.test(t[0]) && t[0].endsWith('。')) break; await sleep(150); }
      await sleep(600); t = await bub(); const al = await C(page, () => window.DipLabContent.cards[window.__lab.run.bag[0]].album.replace(/\s+/g, '')), want = ws.length === 1 ? '這張下次洗不動了。' : ws.every(Boolean) ? '有2張下次洗不動了。' : `《${al}》下次洗不動了。`;
      const g = !!t && t[0].replace(/^老闆/, '').startsWith('好了。' + want) && t[1] && !errs(page).length; if (!g) ok = false; out.push([nm, t, g, errs(page)]);
    } finally { await ctx.close(); } }
    rec(37, ok, out); }
  if (want(38)) { const out = []; let ok = true; const { ctx, page } = await open(W, H, { money: 128500, patch: 'r.shop.bargainPicked = true;' }); try {
      await waitScreen(page, 'night'); await sleep(900);
      for (const [n, dirty] of [[8, 0], [15, 0], [22, 0], [33, 0], [33, 1], [33, 2]]) {   // 有雜音＝最上面多一顆「洗片」、第一排多一行字：各排往下移，才量得到「剛好整排藏在下面」
        await C(page, ([n, dirty]) => { const r = window.__lab.run, C = window.DipLabContent, X = Object.keys(C.cards).filter(x => !C.cards[x].tier && !C.cards[x].pool && !r.bag.includes(x)); while (r.bag.length < n) { const x = X.pop(); r.bag.push(x); r.cond.c[x] = { h: 6, w: 0 }; } r.bag.forEach((id, i) => { r.cond.c[id].h = dirty === 1 && i === r.bag.length - 1 || dirty === 2 && i < 4 ? 2 : 6; }); }, [n, dirty]);
        await tap(page, 'button.bag[data-a=bag]'); await until(page, () => document.querySelector('.lb-sheet.bag .lb-ct')); await sleep(800);
        const see = () => C(page, () => { const s = document.querySelector('.lb-sheet.bag'), B = x => x.getBoundingClientRect(), b = B(s).bottom, m = s.querySelector('.lb-more12.on > span'), h = s.querySelector('.hd'), T = [...s.querySelectorAll('.lb-ct')], X = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > .5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > .5; return { 藏: T.filter(t => B(t).top > b - 16).length, 露半排: T.some(t => B(t).top <= b - 16 && B(t).top + B(t).width > b + 4), 字: m ? m.innerText : '', 蓋: m ? T.filter(t => X(B(m), B(t))).length : 0, 在標題列: !m || (h.contains(m) && B(m).top >= B(h).top - 1 && B(m).bottom <= B(h).bottom + 1), 切: !!m && (m.scrollWidth > m.clientWidth + 1 || [...h.children].some(e => e !== m.parentNode && B(e).width > 1 && X(B(e), B(m)))), 標題高: Math.round(B(h).height), 出界: Math.round(Math.max(...[...h.children].map(e => B(e).right)) - B(s).right) }; });
        const a = await see(); await C(page, () => { document.querySelector('.lb-sheet.bag').scrollTop = 9999; }); await sleep(250); const z = await see(); await tap(page, '.lb-sheet.bag [data-a=close]'); await sleep(500);
        const g = a.字 === (a.藏 && !a.露半排 ? `下面還有 ${a.藏} 張 ▼` : '') && !a.蓋 && a.在標題列 && !a.切 && a.標題高 <= 56 && a.出界 <= 1 && !z.字; if (!g) ok = false; out.push([n + (dirty ? '（有雜音）' : ''), g ? '對' : '不對', a.字, a.藏, a.露半排, a.標題高, z.字]);
      }
      rec(38, ok && out.some(x => x[2]) && !errs(page).length, { out, 錯: errs(page) });
    } finally { await ctx.close(); } }
  if (want(39)) { const o = {}; let ok = true; const hitBox = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
    { const { ctx, page } = await open(W, H, { money: 3000, patch: 'r.shop.bargainPicked = true;' }); try {   // 買光之後再點一次
        await waitScreen(page, 'night'); await sleep(900); await C(page, () => { const r = window.__lab.run; r.shop.bargain = []; if (r.shop.radio) delete r.shop.radio; r.radio = null; window.__lab.go('night'); }); await sleep(1300);
        const sr = await C(page, () => { const h = window.__lab.stage.hotspots().find(x => x.action === 'crate:sale'), q = window.__lab.stage.hotRect(h.id); return [(q.left != null ? q.left : q.x) + (q.width || q.w) / 2, (q.top != null ? q.top : q.y) + (q.height || q.h) / 2]; });
        for (let i = 0; i < 4 && await C(page, () => !!document.querySelector('.ds-say.wait')); i++) { await page.touchscreen.tap(W / 2, 150); await sleep(700); }
        await sleep(900); await page.touchscreen.tap(sr[0], sr[1]); const say = await until(page, () => { const e = [...document.querySelectorAll('.ds-say')].find(x => /特價區賣完了/.test(x.innerText)); return e && e.innerText.replace(/\s+/g, ''); }, null, 6000).catch(() => null); await sleep(1500);
        const still = await C(page, () => [...document.querySelectorAll('.ds-say')].some(x => /特價區賣完了/.test(x.innerText))); o.賣完再點 = [say, still]; if (!say || !still || errs(page).length) ok = false;
      } finally { await ctx.close(); } }
    { const { ctx, page } = await open(W, H, { patch: 'r.shop.bargainPicked = true;' }, '&try=1'); try {   // 試玩：播壞一張
        await waitScreen(page, 'night'); await sleep(900); await tap(page, '.lb-try-chip'); await until(page, () => document.querySelector('.lb-try')); await sleep(400); await tap(page, '.lb-try [data-t="cond:broke"]');
        const see = () => C(page, () => { const B = e => { const q = e && e.getBoundingClientRect(); return q && q.width ? [q.left, q.top, q.right, q.bottom] : null; }, t = [...document.querySelectorAll('.lb-toast:not(.out)')].find(x => /再打贏/.test(x.innerText)); return { 提示: B(t), 客人: B(document.querySelector('.ds-say.wait')), 小提示: B(document.querySelector('#tutTip .tut-tip')) }; });
        let both = 0, early = 0, seen = 0, late = null; await waitScreen(page, 'duel', 20000); await until(page, () => document.querySelector('.ds-say.wait'), null, 8000); for (let i = 0; i < 16; i++) { const q = await see(); if (q.客人) seen++; if (q.客人 && q.提示) early++; await sleep(150); }
        for (let i = 0; i < 40 && !late; i++) { const q = await see(); if (q.提示) { late = q; if (q.客人 && hitBox(q.提示, q.客人) || q.小提示 && hitBox(q.提示, q.小提示)) both++; break; } if (i % 5 === 0 && (q.客人 || q.小提示)) await page.touchscreen.tap(W / 2, 150); await sleep(200); }
        o.播壞一張 = { 看到客人那句: seen > 0, 搶在前面: early, 點掉之後出: !!late, 疊: both }; if (!seen || early || !late || both || errs(page).length) ok = false;
      } finally { await ctx.close(); } }
    if (W === 390 || W === 375) { const { ctx, page } = await open(W, H, { seen: { tip_fair: false }, patch: 'r.shop.bargainPicked = true;' }, '&try=1'); try {   // 老闆的小提示（FAIR 再出就壞了）還沒看過＝只出那一則，不再多一條
        await waitScreen(page, 'night'); await sleep(900); await tap(page, '.lb-try-chip'); await until(page, () => document.querySelector('.lb-try')); await sleep(400); await tap(page, '.lb-try [data-t="cond:broke"]'); await waitScreen(page, 'duel', 20000); await until(page, () => document.querySelector('.ds-say.wait'), null, 8000); await sleep(900);
        for (let i = 0; i < 6 && await C(page, () => !!document.querySelector('.ds-say.wait')); i++) { await page.touchscreen.tap(W / 2, 110); await sleep(700); }
        const tip = await until(page, () => { const e = document.querySelector('#tutTip .tut-tip'); return e && /FAIR/.test(e.innerText) && e.innerText.replace(/\s+/g, ''); }, null, 5000); let t = 0; for (let i = 0; i < 20; i++) { if (await C(page, () => [...document.querySelectorAll('.lb-toast')].some(x => /再打贏/.test(x.innerText)))) t++; await sleep(150); }
        o.有小提示 = [tip, t]; if (!tip || t || errs(page).length) ok = false;
      } finally { await ctx.close(); } }
    { const { ctx, page } = await open(W, H, { pos: 3, level: 3, seen: { tip_v8tag: false }, patch: 'r.shop.bargainPicked = true;' }); try {   // 領獎第一次看到唱片籤
        await toDuel(page); await sleep(900); await C(page, () => { window.__lab.run.duel.p.plays = {}; window.__lab.forceWin(); }); await L39(page); let q = null;
        for (let i = 0; i < 3 && !q; i++) { await tap(page, '.lt-c', i).catch(() => {}); await sleep(1000); q = await C(page, () => { const t = [...document.querySelectorAll('.tut-bub')].find(e => e.offsetWidth && /打起來/.test(e.innerText)); if (!t) return null; const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), Y = []; let tx = ''; while (w.nextNode()) { const n = w.currentNode; for (let i = 0; i < n.data.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); if (!b.width || !/這種小籤|打起來不一樣/.test(n.data)) continue; tx += n.data[i]; if (!Y.some(y => Math.abs(y - b.top) < 6)) Y.push(b.top); } } return [tx, Y.length]; }); }
        o.唱片籤那句 = q; if (!q || q[1] !== 1 || errs(page).length) ok = false;
      } finally { await ctx.close(); } }
    if (W <= 375) { const { ctx, page } = await open(W, H, { relics: ['sleeve'], patch: 'r.shop.bargainPicked = true;' }); try {   // 台上六張
        await toDuel(page); await sleep(1500); const q = await C(page, () => { const all = [...document.querySelectorAll('.dl .hand .tile')].map(t => t.dataset.i), p = document.querySelector('.dl .hand .v9pl'), B = e => e.getBoundingClientRect(), n = p.querySelector('.n'), l = p.querySelector('.lb'), g = document.createRange(); g.selectNodeContents(n); const c = document.createElement('canvas').getContext('2d'), st = getComputedStyle(n); c.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily; const m = c.measureText(n.textContent), mid = (B(n).top + B(n).bottom) / 2; return { 格: all.join(), 幾張: all.filter(x => x !== 'ace').length, 位: [B(p).left, B(p).top, B(p).right, B(p).bottom].map(Math.round), 寬: Math.round(B(p).width), 窄: p.classList.contains('na'), 一行: p.classList.contains('sm'), 空: +(mid - m.actualBoundingBoxAscent / 2 - B(l).bottom).toFixed(1), 出框: +(B(n).bottom - B(p).bottom).toFixed(1) }; });
        o.背包那一疊 = q; if (q.幾張 !== 6 || !q.一行 && (!(q.空 >= 0) || q.出框 > 0) || errs(page).length) ok = false;
      } finally { await ctx.close(); } }
    rec(39, ok, o); }
  if (want(40)) { let ok = true; const o = {}, { ctx, page } = await open(W, H, { pos: 7, seen: { condLast: false, condNoise: false }, patch: 'r.shop.bargainPicked = true;' }, '&try=1'); try {
      await waitScreen(page, 'night'); await sleep(900);
      const press = async k => { for (let i = 0; i < 6 && !await C(page, () => { const p = document.querySelector('.lb-try'); return !!p && p.offsetWidth > 0; }); i++) { await tap(page, '.lb-try-chip'); await sleep(500); } await C(page, k => document.querySelector(`.lb-try [data-t="cond:${k}"]`).scrollIntoView({ block: 'center' }), k); await sleep(150); await tap(page, `.lb-try [data-t="cond:${k}"]`); };
      const washed = async tag => { const n = await until(page, () => document.querySelectorAll('.ec-wt').length === 3 && 3, null, 14000).catch(() => 0); await sleep(1500);
        const q = await C(page, () => { const r = window.__lab.run, K = window.DipLabCards, al = id => { const c = K && (K.get ? K.get(id) : K.byId && K.byId(id)); return c ? c.album : id; }, t = [...document.querySelectorAll('.ec-wt')], say = [...document.querySelectorAll('.ds-say.owner')].map(e => e.innerText.replace(/\s+/g, ' ')).join('｜'); return { 幾張: t.length, 第一張: t[0] && t[0].innerText.replace(/\s+/g, ' '), 級: t.map(e => (r.cond.c[e.dataset.cid] || {}).h).join(), 老闆: say }; });
        const m = /《(.+?)》/.exec(q.老闆), al = m && m[1].replace(/…$/, ''), hit = !m || !!q.第一張 && q.第一張.replace(/\s+/g, '').startsWith(al.replace(/\s+/g, '').slice(0, 8)); o[tag] = [n, q.級, q.老闆.slice(0, 40), hit]; if (n !== 3 || q.級 !== '1,2,2' || !hit) { ok = false; o[tag].push(q.第一張); } };
      await press('broke'); await waitScreen(page, 'duel', 20000); await sleep(1200); await press('wash'); await waitScreen(page, 'night', 20000); await washed('播壞→洗片');
      await press('wash'); await sleep(700); await washed('洗片→洗片');
      await press('found'); const f = await until(page, () => /找到了，照原價賣你/.test([...document.querySelectorAll('.ds-say.owner')].map(e => e.innerText).join('')) && (window.__lab.run.pos % 5 === 1), null, 14000).catch(() => false); o.找回來 = !!f; if (!f) ok = false; await sleep(800);
      await press('grade'); await waitScreen(page, 'duel', 20000); await sleep(1500); const g = await C(page, () => [...document.querySelectorAll('.dl .hand .tile .cnd')].map(e => e.dataset.g).filter(Boolean)); o.六種 = [...new Set(g)].length; if (o.六種 !== 6) ok = false;
      await press('wash'); await waitScreen(page, 'night', 20000); await washed('六種→洗片'); if (errs(page).length) { ok = false; o.錯 = errs(page); }
    } catch (e) { ok = false; o.例外 = String(e && e.message || e).slice(0, 200); await look(page, '試玩四顆').catch(() => {}); } finally { await ctx.close(); } rec(40, ok, o); }
}
if (want(12)) { SZ = '全部'; rec(12, !seenWords.length, { 舊規則的字或沒代入的代號: seenWords }); }
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length} 過 / ${bad.length} 沒過`); process.exit(bad.length ? 1 : 0);

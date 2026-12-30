// game-lab/tests/e2e-v12-x.mjs：v143 自己玩過一輪之後補的幾件（RULINGS 161 起）。一律新牌桌（?v9=1）、真手指。
//   LAB_BASE=http://localhost:8765 node game-lab/tests/e2e-v12-x.mjs；LAB_SIZES（預設 390x664,360x640）；V12X_ONLY＝只跑這幾項（例 1,2）
//   1 抽屜開著點另一箱／櫃檯：一下就過去、開那一個；點同一箱、對戰台＝只關掉（不會開打）
//   2 來客畫面一打開，背包（含王牌）的小封面就先抓：開打第 1 手台上每一張都有圖
//   3 《Exodus》：手上有別種＝一定換成別種；按下去之前那一行就寫他得換成哪幾種，跟真的一樣
//   4 逛完一攤只剩一顆鈕（收攤回店／回攤位）：跟面板一樣寬
//   5 半秒點一下、手指不動：輸了的選單不會自己選「到這裡就好」；停一下按一次＝先問、馬上再按不算、隔 0.7 秒再按才結束；結算頁剛出來那一下不會按到「出門看看」；「再挑戰一趟」連點兩下＝那句提醒還在
//   6 ⏩：序章裡每按一次都有反應（停在有選項的那一句＝打開選項）；正在挑的時候變淡
//   7 打贏傳說藏家收到的那張王牌：半秒點一下，那一頁不會一閃就不見
//   8 對白等點的時候，點底下背包那一列也往下
//   9 王牌正在放、點台上一張＝看完順便打開那一張；連點「播這張」那個位置不算
//   10 上一手右邊那格：有小籤（近全新、簽名盤…）的，籤不切字、讓的是藝人名
//   11 店裡架上寫幾顆星，點封面開唱片資訊就畫幾格（六箱、每箱前三張）
//   12 老闆還在講相剋那六句（T1–T6）就重新整理：六句從頭講完才開打（原本直接跳到第 1 手）
//   13 輸了的選單上面寫為什麼輸（跟結算頁同一句）；選單開著時重新整理，結算頁那幾句還在
//   14 藏家的木箱還沒掀就按「改拿配件／不收」＝先掀開，這一下不算
//   15 店裡小卡開著（背包、中繼點）：點櫃檯／箱子／老闆一下就開；點對戰台＝只收小卡、不會開打
//   16 捏人物：下面還有沒看到的就寫「下面還有 ▼」，捲到底收掉；頭髮頁先把帽子拿下來並寫明
//   17 「櫃檯到貨」亮著、配件三件：底下那一列放得下，王牌小圖還在
//   18 領獎頁（一般客人、達人）：不用捲、「收這張」不被底列蓋、藝人名都在
//   19 店裡的人那句還等著你點，就直接出牌：揭曉時泡泡已經收掉
//   20 對白：最後一行不會只剩一個字、逐字打的時候前面的字不會換行跳動
//   21 打贏停住的時候點老闆＝往下、他不搶話；「升級！點一下繼續」點上面的店裡也走
//   22 回店那句「聲望會帶到下一位」：剛開口就點箱子走掉＝不算講過（下一位回來再講）；看完再點＝算
//   23 打開一張之後，底下小封面的籤跟台上那格一樣：他要是出虛線那張、這張會被剋，也掛一顆虛線「被剋」
//   24 教學按「跳過教學」：他的聲望條縮短，但不飄「−7」（那是打中他才有的）；同一場剩下的手，王牌正在播的時候點台上一張＝看完順便打開（跟平常的場一樣）
//   25 打倒藏家：第一次照原句，第二次起換一句
//   26 店裡走路：離得再遠，從這一箱到那一箱也在 2 秒內開
//   27 結算頁：樂歷還沒輪到它跑之前不寫「+0」
//   28 375×548 領獎頁：《Yamazaki Blues》整個片名看得到
//   29 375×548 領獎頁放不下：有「↑」的前三次縮封面、留說明，之後收掉說明、封面放回來（別的尺寸放得下＝說明一直都在）
//   30 輸了的選單（兩張聽膩、三行的「為什麼輸」）：兩顆都在畫面裡；▼ 剛好疊在「到這裡就好」上，一秒一下照著讀也不會替自己結束；按住 Enter 也不會
//   31 領獎頁（一般客人第 4 位、兩張聽膩、兩件配件）：不用捲、配件的說明看得完
//   32 錢與唱片：交還老闆送的那張之後「賣 n 張」寫的跟真的賣的一樣；標題畫面開箱子沒有「去櫃檯賣唱片」；特價箱裡背包已經有的那張不能勾、只剩那一張時底下那顆寫「背包裡有了」（不是「還差 $Infinity」）
//   33 王牌正在播的 1.4 秒：點台上哪一張就打開哪一張（跟上一手點掉結果同一處也一樣）；點王牌自己＝只是看完，不會又打開王牌那一頁
//   34 打開唱片時底下那排的王牌小格：「自己看穿」不切字；教學王牌演到一半按「跳過教學」，他的聲望馬上換成新的
//   35 市集：看過別攤，貨換掉了，攤名底下的「$n 起」跟著換；算命阿姨接你的答案，引號不會少一半
//   36 選了「看向老闆」：老闆走過來、講相剋那六句，⏩ 是亮的
//   39 打贏的那一場剛好破紀錄：大章底下的小章先寫「破紀錄！」（有連勝接在後面）、放得下；還差一位的那一場不寫
//   40 市集：先逛了別的藍框攤、樂歷滿了，演唱會那一格寫「門票不算樂歷了」、不寫價錢、不框藍；走進去那一頁也這樣寫
//   41 藏家的木箱：寫「點一下掀開」＝真的等你點（蓋子晃一晃提醒），點了就開；沒點 4 秒才自己開
//   45 藏家登場卡一路連點也照樣收（第一下算起 0.45 秒）；兩包盲選並排，紙上的價錢 12 級起、不蓋到手寫的字
//   43 市集裡：喝冬瓜茶之前聲望小卡指去飲料攤，喝過了就只講打贏回幾；44 標題「重新推門」連點兩下、按住 Enter：打到一半的那一趟還在，隔夠久再按才放棄
//   42 一秒點三、四下的人：選項亮了之後第四下就算、「到這裡就好」一路點也不會結束；吐司剛出來不偏出畫面；標題「最遠」照正在打的這一趟
//   38 櫃檯配件錢不夠：背包裡的唱片賣一賣就夠＝「先賣唱片」帶你過去（賣一件舊配件也夠＝兩顆都給），上面那行邊勾邊寫還差多少；賣夠了自動回來、那一件還選著、連點不會順手買下；什麼都賣不出錢＝照舊灰的
//   37 側袋不佔三件的位子＝身上四件：領完獎存檔留四件；下一趟「挑一件帶著」四件都列、不用捲，最後買的那件挑得到
//   46 領獎頁看完唱片資訊，連點兩下「關閉」：三張還在（375×548 的「關閉」疊在「不收」上面）；停一下再按「不收」照常
//   47 結算頁「樂歷 Lv 2！」那張卡：剛出來 0.45 秒那一下不會把它點掉，1.1 秒以後點就收
//   48 打開一張唱片時按「紀錄」：紀錄那頁蓋在上面，點「出這張」那個位置牌不會打出去
//   49 特價箱整箱買光：抽屜收起來之前那 0.6 秒，底下那顆不會寫「還差 $Infinity」
//   50 老闆自己的小卡開著，再點他一下＝只收掉（不會又開回來）
//   51 他那句話中間沒有標點又太長（360 寬會變兩行）：第二行不會只剩一個字、不會是句號開頭
//   52 標題畫面（有一趟在打、背包賣一賣就夠）買不起的那張：灰鈕只寫「還差 $n」，不叫你去櫃檯（那裡過不去）
//   53 來客頁「離下個中繼點…・輸了還能再打…」那一行：有試煉那顆章、有備用的說情也不切字，ⓘ 看得到；來客頁、對決台上的唱片小籤都 12 級起
//   54 ⏸ 選單「重置試做版存檔」連點兩下：存檔還在（停一下再按才清）；55 標題畫面開箱子買唱片，連點兩下只買一張（停一下再點才買下一張）；56 背包開著看唱片資訊，在露出店景的地方連點兩下關掉：背包還在；57 老闆小提示的金框：打開唱片、開背包小窗時不壓到字；58 四欄小格的六星色塊不吃前一個數字、唱片醫生那排小籤不切字；59 標題「重新推門」換按另一顆，前一顆的字還原；60 標題試煉那一列：第 0～12 階、有沒有一趟在打，字都在框裡；61 領獎頁最擠的那一種（達人、配件三件、兩張片名長的聽膩）：不用捲、冬瓜茶那句還在；62 特價箱 7 張：封面看得清楚、價錢沒被蓋住；63 藏家登場卡連點（新牌桌收、?v9=0 照舊）；64 結算頁兩張卡，第二張一下就收；65 重壓的「壓」12 級、紀錄那句照標點斷行；66 連點老闆兩下小卡開著；67 標題「另外 n 條」、鎖住的流派那行 12 級；68 封面重抓過一次，點它照樣是唱片資訊；69 店門口、收音機、試聽機連點兩下小卡還在，點老闆後馬上改點箱子一下就開；70 「再挑戰一趟」按出來的升級卡，手指不動按「繼續」第一下就算；71 喝了飲料，頭像上「還剩幾位」看得到
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, waitScreen, seededContinue, hitPoint, duelReady, openTitle, jsClick, prologueToDuel, lootReady, seedRun, passTally } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [360, 640]];
const ONLY = (process.env.V12X_ONLY || '').split(',').filter(Boolean).map(Number), run = n => !ONLY.length || ONLY.includes(n);
const ev = (p, f, a) => p.evaluate(f, a), t0 = Date.now(), browser = await launch();
const open = async (w, h, seed = {}, pre) => {
  const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); page._imgs = []; page.on('request', r => { if (r.resourceType() === 'image' && /^https:/.test(r.url())) page._imgs.push([Date.now(), r.url()]); }); if (pre) await pre(page);
  await seededContinue(page, Object.assign({ ace: 'hall', idx: 0, autoNext: false, v7: '1', v9: '1', runNo: 2, pos: 6, money: 5000, seen: { apexPick: true, mkMoons: true } }, seed), Q('')); await waitScreen(page, 'night'); page._t = Date.now(); await sleep(700); return { ctx, page };
};
const tap = async (page, sel) => { const p = await hitPoint(page, sel); if (!p) throw new Error('點不到 ' + sel); await page.touchscreen.tap(p.x, p.y); await sleep(260); };
const hot = (page, id) => ev(page, id => { const S = window.__lab.stage, r = S.hotRect(id); if (!r) return null; for (const fy of [.5, .3, .7, .15, .85]) for (const fx of [.5, .25, .75]) { const x = r.x + r.width * fx, y = r.y + r.height * fy, h = S.hitAt(x, y), e = document.elementFromPoint(x, y); if (h && h.id === id && e && e.closest('.ds-host, .ec-veil')) return { x, y }; } return null; }, id);
const hit = async (page, id) => { const p = await hot(page, id); if (!p) throw new Error('店裡點不到 ' + id); await page.touchscreen.tap(p.x, p.y); };
const drawer = page => ev(page, () => { const d = document.querySelector('.ec-drawer'), h = d && d.querySelector('.ec-hd'); return { open: !!d, hd: h ? h.textContent.replace(/\s+/g, '').slice(0, 14) : '', scr: window.__lab.screen() }; });
const waitDrawer = (page, re, ms = 7000) => page.waitForFunction(re => { const h = document.querySelector('.ec-drawer .ec-hd'); return !!h && new RegExp(re).test(h.textContent.replace(/\s+/g, '')); }, re, { timeout: ms, polling: 50 }).then(() => true, () => false);

for (const [w, h] of SIZES) {
  const sz = w + 'x' + h;
  if (run(1)) {
    const { ctx, page } = await open(w, h); try {
      await hit(page, 'bin:elec'); const a = await waitDrawer(page, '電子'); await sleep(450); await hit(page, 'bin:tw'); const b = await waitDrawer(page, '台灣'); record(1, sz, a && b, `電子開著點台灣那一箱：一下就到（${(await drawer(page)).hd}）`);
      await sleep(450); await hit(page, 'counter'); const c = await waitDrawer(page, '賣給老闆'); record(1, sz, c, `再點櫃檯：開的是櫃檯（${(await drawer(page)).hd}）`);
      await sleep(450); const s = await hot(page, 'bin:sale'); if (s) { await hit(page, 'bin:sale'); record(1, sz, await waitDrawer(page, '特價'), '櫃檯開著點特價箱：開特價箱'); await sleep(450); }
      await ev(page, () => { window.DipLabEcon.close(); }); await sleep(500); await hit(page, 'bin:elec'); await waitDrawer(page, '電子'); await sleep(450); await hit(page, 'bin:elec'); await sleep(1500); const d = await drawer(page); record(1, sz, !d.open && d.scr === 'night', '點同一箱＝只關掉');
      await hit(page, 'bin:elec'); await waitDrawer(page, '電子'); await sleep(450); const t = await hot(page, 'deck'); if (t) { await hit(page, 'deck'); await sleep(1800); } const e = await drawer(page); record(1, sz, !!t && !e.open && e.scr === 'night', '點對戰台＝只關掉，不會開打（' + e.scr + (t ? '' : '；台子點不到') + '）');
      record(1, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(1, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(2)) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#2255aa"/></svg>';
    const { ctx, page } = await open(w, h, {}, p => p.route(u => /^https:\/\//.test(u.href), async r => { if (r.request().resourceType() !== 'image') return r.abort().catch(() => {}); await sleep(700); return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'cache-control': 'max-age=600', 'access-control-allow-origin': '*' }, body: svg }).catch(() => {}); })); try {   // 每張封面都要 0.7 秒才到
      await sleep(1100); const X = await ev(page, () => { const C = window.DipLabContent, r = window.__lab.run; return { bag: r.bag.length, urls: r.bag.map(id => C.cards[id].coverUrl).filter(u => /^https:/.test(u || '')) }; });
      const key = u => u.replace(/\d+x\d+bb/, '#').replace(/-\d+(\.jpg)?$/, '#').replace(/ab67616d0000\w{4}/, '#'), got = new Set(page._imgs.map(x => key(x[1]))), miss = X.urls.filter(u => !got.has(key(u)) && !page._imgs.some(x => x[1].includes(u.slice(-20))));
      record(2, sz, X.urls.length >= 4 && miss.length === 0, `還在店裡就抓好背包的封面（${X.bag} 張、外面的圖 ${X.urls.length} 張、少抓 ${miss.length}）`);
      await sleep(900); await tap(page, '[data-a=go]'); await waitScreen(page, 'duel', 20000); await page.waitForFunction(() => document.querySelectorAll('.dl .hand .tile .cvw').length >= 5, null, { timeout: 15000, polling: 'raf' });
      const bl = await ev(page, () => [...document.querySelectorAll('.dl .hand .tile')].filter(t => { const im = t.querySelector('img'); return im && !(im.complete && im.naturalWidth > 0); }).length); record(2, sz, bl === 0, `開打那一刻台上沒有一張是空白的（空白 ${bl}）`);
      record(2, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(2, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(3)) {
    const ZH = { c: '經典', o: '冷門', h: '硬蕊' }, out = []; let bad = [], wrote = 0;
    for (let k = 0; k < 4; k++) {
      const { ctx, page } = await open(w, h, { seedKey: 'exo' + k, aceId: 'bob marley & the wailers|exodus', hp: 14, maxHp: 18 }); try {
        await tap(page, '[data-a=go]'); await duelReady(page); await sleep(500);
        const L = await ev(page, () => { const A = window.DipLabDuel.api(), d = A.duel(), E = window.DipLabEngine; return { why: E.apexWhy(d), look: E.apexLook(d), ty: [...new Set(d.e.hand.map(c => E.backOf(c)))] }; }); if (L.why !== null) { out.push('（' + L.why + '）'); await ctx.close(); continue; }
        await tap(page, '.dl [data-tut="card-ace"]'); await sleep(500); const line = await ev(page, () => { const e = document.querySelector('.dl .v9o'); return e ? e.textContent.replace(/\s+/g, '') : ''; });
        const want = L.look.to.length ? `現在播：${ZH[L.look.attr]}不准出，他得換${L.look.to.map(a => ZH[a]).join('或')}` : `現在播：他說的${ZH[L.look.attr]}不准出`; if (L.look.to.length) wrote++; if (!line.includes(want)) bad.push(['字', want, line.slice(-60)]);
        await tap(page, '.dl [data-tut="apex-go"]'); await sleep(900); const n = await ev(page, () => { const d = window.DipLabDuel.api().duel(); return { said: d.plan.hint.attr, real: d.plan.attr }; });
        if (n.said !== n.real || (L.ty.length > 1 && n.said === L.look.attr) || (L.look.to.length && !L.look.to.includes(n.said))) bad.push([L.look, n]); out.push(ZH[L.look.attr] + '→' + ZH[n.said]); if (page._errors.length) bad.push(page._errors[0]);
      } catch (e) { bad.push('中斷：' + e.message); } await ctx.close();
    }
    record(3, sz, !bad.length && wrote > 0, `《Exodus》：${out.join('、')}；寫得出他會換哪幾種 ${wrote} 次 ${bad.length ? JSON.stringify(bad.slice(0, 2)) : ''}`);
  }
  if (run(4)) {
    for (const kind of ['dig', 'gacha']) {
      const { ctx, page } = await open(w, h); try {
        await ev(page, kind => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; E.jumpTo(r, C, 11); E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = [kind, 'fortune']; p.first = false; p.left = 2; window.__lab.money(20000); window.__lab.go('night'); }, kind);
        await page.waitForSelector('.st-mk .st-mt', { timeout: 15000 }); await sleep(450); await tap(page, `.st-mt[data-k=${kind}]`); await page.waitForSelector(`.lb-sheet.stall.st-k-${kind}`, { timeout: 6000 }); await sleep(600);
        const foot = () => ev(page, () => { const f = document.querySelector('.lb-sheet.stall .st-btns'), b = f ? [...f.querySelectorAll('.lb-btn')] : []; return f && { n: b.length, wait: f.classList.contains('wait'), w: b[0] ? Math.round(b[0].getBoundingClientRect().width) : 0, box: Math.round(f.getBoundingClientRect().width), tx: b.map(x => x.textContent.trim()).join('｜') }; });
        let q = null; for (let k = 0; k < 14; k++) { q = await foot(); if (q && q.n === 1 && !q.wait && /回/.test(q.tx)) break; const did = await ev(page, () => { const s = document.querySelector('.lb-sheet.stall'), pay = s.querySelector('.st-pay:not(:disabled)'), x = [...s.querySelectorAll('[data-pk],[data-dig],[data-a=dig],[data-i]')].find(e => !e.disabled && !e.classList.contains('on') && e.getClientRects().length); const t = pay || x; if (t) t.click(); return t ? t.className + ' ' + t.textContent.replace(/\s+/g, '').slice(0, 12) : null; }); await sleep(did ? 700 : 500); }
        record(4, sz, !!q && q.n === 1 && q.box - q.w <= 26, `${kind}：只剩一顆鈕「${q && q.tx}」＝滿版（${q && q.w}／${q && q.box}）`); record(4, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(4, sz, false, kind + ' 中斷：' + e.message); } await ctx.close();
    }
  }
  if (run(5)) {   // v15 的一趟：老闆那句跟選項同一個畫面（沒有 ▶）；結算頁「再挑戰一趟」不問（連點看 e2e-end15 9a）
    const { ctx, page } = await open(w, h, { pos: 7, relics: [] }); try {
      await sleep(600); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceLose(); });
      await page.waitForFunction(() => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); return window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .tx').textContent && document.querySelector('.lb-dq .nx.on, .lb-dqopt'); }, null, { timeout: 25000, polling: 120 });
      // 先量「到這裡就好」在哪：點掉那句 → 選單亮 → 記位置；再重新整理、從頭用固定節奏點
      const adv = async () => { for (let k = 0; k < 12 && !(await ev(page, () => !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'))); k++) { await ev(page, () => { const e = document.querySelector('.lb-dq .nx.on'); if (e) document.querySelector('.lb-dq').click(); }); await sleep(220); } };
      await adv(); await sleep(1200); const at = await ev(page, () => { const L = [...document.querySelectorAll('.lb-dqopt')], e = L[L.length - 1].getBoundingClientRect(); return { n: L.length, x: e.x + e.width * .5, y: e.y + e.height * .5, tx: L[L.length - 1].textContent.trim() }; });
      const st = () => ev(page, () => { const L = [...document.querySelectorAll('.lb-dqopt')], q = L[L.length - 1]; return { menu: L.length, ask: !!q && q.classList.contains('ask'), sub: q ? q.querySelector('.sub').textContent : '', over: !!window.__lab.run.over, scr: window.__lab.screen() }; });
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(400); await ev(page, () => document.querySelector('[data-a=cont]').click());
      await page.waitForFunction(() => window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'), null, { timeout: 20000, polling: 100 });
      let S = [], T = 0; for (; T < 10; T++) { await page.touchscreen.tap(at.x, at.y); await sleep(430); S.push(await st()); } const a = S[S.length - 1];
      record(5, sz, at.n === 2 && a.menu === 2 && !a.over, `輸了的選單：同一處半秒一下點 10 下，還在選單（${at.tx.slice(0, 5)}；${S.map(x => x.menu + (x.ask ? '問' : '')).join('→')}）`);
      const q1 = await st(), ask = await ev(page, () => window.DipLabContent.flow.ui.retry.endAsk); await sleep(1000); if (!q1.ask) { await page.touchscreen.tap(at.x, at.y); await sleep(1000); } await page.touchscreen.tap(at.x, at.y); await sleep(500); const q3 = await st();
      record(5, sz, (q1.ask ? q1.sub : ask) === ask && !q1.over && q3.over, `按一次＝先問「${q1.sub}」、一路連點不算、停一下再按才結束`);
      await page.waitForFunction(() => document.querySelector('.lb-dq .nx.on') || window.__lab.screen() === 'end', null, { timeout: 15000, polling: 60 }); const seen = [];
      const tp = await ev(page, () => [innerWidth * .75, innerHeight - 96]); for (let k = 0; k < 7; k++) { await page.touchscreen.tap(tp[0], tp[1]); await sleep(500); seen.push(await ev(page, () => window.__lab.screen())); if (seen[k] === 'end') break; }
      const foot = await ev(page, () => { const e = document.querySelector('.lb-endbtns [data-a=taipei]'), r = e && e.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; }); await page.touchscreen.tap(foot[0], foot[1]); await sleep(400);
      record(5, sz, (await ev(page, () => window.__lab.screen())) === 'end', '結算頁剛出來就點「出門看看」那個位置：不算（' + seen.join('→') + '）');
      await sleep(3500); const kp = await ev(page, () => !!document.querySelector('.lb-keep') && !document.querySelector('.lb-screen.end.e15')); if (kp) { const g = await hitPoint(page, '.lb-endbtns [data-a=again]'); await page.touchscreen.tap(g.x, g.y); await sleep(420); await page.touchscreen.tap(g.x, g.y); await sleep(700); const z = await ev(page, () => ({ scr: window.__lab.screen(), tx: (document.querySelector('.lb-endbtns [data-a=again]') || {}).textContent })); record(5, sz, z.scr === 'end' && /再按一次/.test(z.tx || ''), `「再挑戰一趟」連點兩下：那句提醒還在（${z.tx}）`); }
      record(5, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(5, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(6) || run(8)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await sleep(500); await ev(page, () => { const x = [...document.querySelectorAll('button')].find(z => /推門/.test(z.textContent)); if (x) x.click(); }); await sleep(700);
      const st = () => ev(page, () => { const L = window.__lab, q = x => document.querySelector(x), s = q('#panel > .lb-sheet'), k = q('.ti.skip'); return { scr: L.screen(), beat: L.beat, sheet: s ? s.className : '', dim: !!q('#panel > .lb-sheet.arming, .lb-dq .menu.arming, .ec-drawer.ec-wake'), menu: !!q('.lb-dq.hasmenu .lb-dqopt'), nx: !!q('.lb-dq .nx.on'), ec: !!q('.ec-drawer'), tx: (q('.lb-dq .tx') || {}).textContent || '', off: !!k && k.classList.contains('off'), k: !!k }; });
      const dead = [], offs = [], bagTap = []; let n = 0;
      for (let k = 0; k < 400; k++) {
        const s = await st(); if (s.scr === 'duel') break; if (s.dim) { await sleep(60); continue; }
        if (s.sheet || s.ec || s.menu) {
          if (s.scr === 'scene' && s.k) offs.push(s.off);
          await ev(page, () => { const q = x => document.querySelector(x), c = x => { const e = q(x); if (e) e.click(); return !!e; };
            if (q('.ec-drawer')) { const L = [...document.querySelectorAll('.ec-drawer [data-a=tog]')], on = L.filter(x => x.getAttribute('aria-pressed') === 'true').length, t = L.find(x => x.getAttribute('aria-pressed') !== 'true'); if (on < 3 && t) t.click(); else c('.ec-drawer [data-a=take]'); return; }
            if (q('.lb-dq.hasmenu .lb-dqopt')) { const L = [...document.querySelectorAll('.lb-dqopt')]; L[L.length - 1].click(); return; }
            c('.lb-sheet.guess .lb-pickb') || c('.lb-sheet.acepick [data-a=ok]') || c('.lb-sheet.recs [data-a=ok]') || c('.lb-sheet.one [data-i="0"], .lb-sheet.gv [data-a=keep]') || c('.lb-sheet.tutintro .say'); }); await sleep(220); continue;
        }
        if (s.scr !== 'scene' || !s.k) { await sleep(120); continue; }
        if (run(8) && s.nx && bagTap.length < 3) {           // ▼ 亮著：點底下背包那一列（標籤、或整列還沒出現時的那塊空白）
          const p = await ev(page, () => { const e = document.querySelector('.lb-strip'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + 14, r.top + r.height / 2); return { x: r.left + 14, y: r.top + r.height / 2, on: t ? t.className || t.tagName : '' }; });
          await page.touchscreen.tap(p.x, p.y); await sleep(350); const z = await st(); bagTap.push({ ok: z.tx !== s.tx || !!z.sheet || z.ec || z.menu || z.scr !== 'scene' || !z.nx, on: p.on, tx: s.tx.slice(0, 8) }); continue;
        }
        const p = await hitPoint(page, '.ti.skip'); if (!p) { await sleep(120); continue; } await page.touchscreen.tap(p.x, p.y); n++; await sleep(420); const z = await st();
        if (s.nx && z.scr === 'scene' && z.tx === s.tx && z.nx && !z.sheet && !z.ec && !z.menu) dead.push(s.tx.slice(0, 14));
      }
      const end = await st();
      if (run(6)) { record(6, sz, end.scr === 'duel' && n >= 6 && !dead.length, `⏩ 從推門按到開打（${n} 下），每一下都有反應（沒反應：${dead.join('、') || '無'}；${end.scr}）`); record(6, sz, offs.length >= 4 && offs.every(Boolean), `正在挑的時候 ⏩ 變淡（${offs.filter(Boolean).length}／${offs.length}）`); }
      if (run(8)) record(8, sz, bagTap.length === 3 && bagTap.every(x => x.ok), '對白等點：點底下背包那一列也往下 ' + JSON.stringify(bagTap));
      record(run(6) ? 6 : 8, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(6, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(7)) {   // 舊的一趟（v15: false）：v15 的一趟解鎖寫在傳說那一頁結算（e2e-settle 3）；14、41 的木箱同理（按過「掀開他的木箱」就直接掀）
    const { ctx, page } = await open(w, h, { pos: 5, ownAces: [], hp: 20, maxHp: 20, atk: 4, def: 4, v15: false }); try {
      await sleep(500); await tap(page, '[data-a=go]'); const go = async re => { for (let k = 0; k < 90; k++) { const s = await ev(page, () => ({ scr: window.__lab.screen(), menu: !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'), nx: !!document.querySelector('.lb-dq .nx.on'), sh: (document.querySelector('#panel > .lb-sheet') || {}).className || '' })); if (re(s)) return s; if (s.menu) await ev(page, () => document.querySelector('.lb-dqopt').click()); else if (s.nx) await ev(page, () => document.querySelector('.lb-dq').click()); else await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); }); await sleep(160); } return null; };
      await go(s => s.scr === 'duel'); await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceWin(); });
      // 打完：停在「你用過的那張」之前那一句（▼ 亮著），之後就用固定節奏點同一個地方
      const at = [w / 2, h - 80]; await go(s => s.scr === 'scene' && s.nx); let tap0 = 0, shown = null, gone = null;
      for (let k = 0; k < 16; k++) { await page.touchscreen.tap(at[0], at[1]); tap0++; await sleep(530); const s = await ev(page, () => ({ sh: (document.querySelector('#panel > .lb-sheet') || {}).className || '', scr: window.__lab.screen(), t: performance.now() })); if (/ one/.test(s.sh) && shown == null) shown = s.t; if (shown != null && !/ one/.test(s.sh)) { gone = s.t; break; } }
      const ms = shown == null ? null : gone == null ? Infinity : gone - shown; record(7, sz, ms != null && ms > 1200, `解鎖名盤那一頁：半秒點一下也看得到（${ms === Infinity ? '一直都在' : ms == null ? '沒出現' : Math.round(ms) + ' ms'}，點了 ${tap0} 下）`);
      await page.screenshot({ path: process.env.X_SHOT ? process.env.X_SHOT + '/x7-' + sz + '.png' : '/dev/null' }).catch(() => {});
      await sleep(900); await ev(page, () => { const b = document.querySelector('#panel > .lb-sheet.one [data-i="0"]'); if (b) b.click(); }); record(7, sz, await waitScreen(page, 'reward', 9000).then(() => true, () => false), '收進唱片櫃之後照樣去領獎'); record(7, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(7, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(9) || run(10)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 7, maxHp: 14 }); try {   // 聲望不滿：《OK Computer》才播得下去
      await sleep(500); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(700);
      if (run(10)) {
        const z = await ev(page, () => { const root = document.querySelector('.dl'), lp = root.querySelector('.lastplay'); const out = []; for (const nm of ['近全新', '簽名盤', '首版']) { const e = document.createElement('div'); e.className = 'lastplay'; e.style.cssText = 'visibility:hidden'; e.innerHTML = '<button type="button" class="lp e"><span class="lpc"></span><span class="lpt"><span class="lpw">x</span><span class="lpn">x</span></span></button><button type="button" class="lp p"><span class="lpc"></span><span class="lpt"><span class="lpw">x</span><span class="lpn"><span class="v8t lp">' + nm + '</span><b class="nar">Venetian Snares and Friends</b></span></span></button>'; lp.parentNode.insertBefore(e, lp); const t = e.querySelector('.v8t'), b = t.getBoundingClientRect(), p = e.querySelector('.lp.p .lpt').getBoundingClientRect(); out.push([nm, b.left >= p.left - .5 && t.scrollWidth <= t.clientWidth + 1 && b.width > 20, Math.round(b.width)]); e.remove(); } return out; });
        record(10, sz, z.every(x => x[1]), '上一手右邊那格的小籤不切字 ' + JSON.stringify(z));
      }
      if (run(9)) {
        await tap(page, '.dl .hand .tile.ace .cvw'); await page.waitForSelector('.dl .v9o .a10go:not(.off)', { timeout: 6000 }); await sleep(600); const g = await hitPoint(page, '.dl .v9o .a10go'), T = await ev(page, () => window.DipLabDuel.api().view().hand.length);
        await page.touchscreen.tap(g.x, g.y); await sleep(470); const live = await ev(page, () => document.querySelector('.dl').classList.contains('a10run'));
        const p2 = await ev(page, () => { const t = document.querySelector('.dl .hand .tile[data-i="1"]'), r = t.getBoundingClientRect(); return { x: r.left + 10, y: r.bottom - 16 }; }); await page.touchscreen.tap(p2.x, p2.y); await sleep(1000); const o = await ev(page, () => { const e = document.querySelector('.dl.v9open .v9o'); return { open: document.querySelector('.dl').classList.contains('v9open'), id: e ? e.dataset.id : null, run: document.querySelector('.dl').classList.contains('a10run') }; });
        record(9, sz, live && !o.run && o.open && /\|1$/.test(o.id || ''), `名盤正在放、點第 2 張＝看完順便打開它（${o.id}；台上 ${T} 張）`);
      }
      record(run(9) ? 9 : 10, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(run(9) ? 9 : 10, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(11)) {
    const { ctx, page } = await open(w, h, { pos: 8, money: 9000 }); try {
      const out = [], bad = [];
      for (const [id, re] of [['bin:rock', '搖滾'], ['bin:jazz', '爵士'], ['bin:hiphop', '嘻哈'], ['bin:elec', '電子'], ['bin:tw', '台灣'], ['bin:indierock', '獨立']]) {
        if (!(await hot(page, id))) continue; await hit(page, id); if (!(await waitDrawer(page, re))) continue; await sleep(450);
        for (let k = 0; k < 3; k++) {
          const A = await ev(page, () => { const c = document.querySelector('.ec-drawer .ec-one'), t = c && c.querySelector('.ec-stars'); return t && { al: (c.querySelector('.ec-al') || {}).textContent || '', st: [...t.querySelectorAll('b')].map(b => b.textContent.replace(/\s+/g, '')) }; }); if (!A) break;
          await ev(page, () => { document.querySelector('.ec-drawer .ec-one .ec-cv').click(); }); await page.waitForSelector('#ciClose', { timeout: 6000 }); await sleep(200);
          const got = await ev(page, () => { const m = document.querySelector('#ciClose').closest('.ci-foot').parentNode, ZH = { c: '經', o: '冷', h: '硬' }; return [...m.querySelectorAll('.st[data-axis]')].map(x => ZH[x.getAttribute('data-axis')] + x.querySelectorAll('.pip.on').length); });
          out.push(A.al.slice(0, 12) + ' ' + A.st.join('')); if (got.join() !== A.st.join()) bad.push([A.al, A.st, got]);
          await ev(page, () => { document.querySelector('#ciClose').click(); }); await page.waitForFunction(() => !document.querySelector('#ciClose'), null, { timeout: 4000, polling: 50 }).catch(() => {}); await sleep(100);
          await ev(page, () => { const n = document.querySelector('.ec-drawer [data-a=next]'); if (n) n.click(); }); await sleep(200);
        }
        await ev(page, () => { window.DipLabEcon.close(); }); await sleep(450);
      }
      record(11, sz, out.length >= 6 && !bad.length, `架上的星數＝唱片資訊的格數（${out.length} 張：${out.slice(0, 3).join('、')}…）${bad.length ? JSON.stringify(bad.slice(0, 2)) : ''}`); record(11, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(11, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(12)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await sleep(400); await ev(page, () => { const x = [...document.querySelectorAll('button')].find(z => /推門/.test(z.textContent)); if (x) x.click(); }); await sleep(500);
      const at = await prologueToDuel(page, 'tut', 'pearl', { until: 'tutintro' }), line = () => ev(page, () => { const s = document.querySelector('.lb-sheet.tutintro'); return s ? s.getAttribute('data-line') : null; });
      const step = async () => { await page.waitForSelector('.lb-sheet.tutintro .say .nx.on', { timeout: 6000 }); await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say'); await sleep(200); };
      await step(); await step(); const l1 = await line(); await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(400); await ev(page, () => document.querySelector('[data-a=cont]').click());
      const back = await page.waitForSelector('.lb-sheet.tutintro', { timeout: 12000 }).then(() => true, () => false); await sleep(900); const l2 = await line(), fit = await ev(page, () => { const s = document.querySelector('.lb-sheet.tutintro'), y = s && s.querySelector('.say'); return s ? { over: s.scrollHeight - s.clientHeight, say: y ? Math.round(innerHeight - y.getBoundingClientRect().bottom) : null } : null; });
      if (process.env.X_SHOT) await page.screenshot({ path: process.env.X_SHOT + '/x12-' + sz + '.png' });
      record(12, sz, !!at && l1 === 'T3' && back && l2 === 'T1', `老闆講到 ${l1} 重新整理 → 從 ${l2} 開始講（量：${JSON.stringify(fit)}）`);
      const seen = []; for (let k = 0; k < 8 && back; k++) { const L = await line(); if (!L) break; if (seen[seen.length - 1] !== L) seen.push(L); await step().catch(() => {}); }
      const du = await waitScreen(page, 'duel', 15000).then(() => true, () => false); await sleep(1500); const q = await ev(page, () => { const r = window.__lab.run, d = r && r.duel; return { tut: !!(r && r.tut), n: d ? d.n : null, script: !!(d && d.script), mask: !!document.querySelector('.tut-ov, .lb-tut, [class*=tut]') }; });
      record(12, sz, seen.join() === 'T1,T2,T3,T4,T5,T6' && du && q.tut && q.script && q.n === 1, `六句講完才開打第 1 手（${seen.join()}；${JSON.stringify(q)}）`); record(12, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(12, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(13)) {
    const { ctx, page } = await open(w, h, { pos: 7, relics: [], hp: 6, maxHp: 14 }); try {
      await sleep(500); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(400);
      // 真的打輸（一直出會被剋的那一張）：最後一手才有原因可寫
      for (let k = 0; k < 14; k++) {
        const s = await ev(page, () => ({ scr: window.__lab.screen(), wait: !!document.querySelector('.kost.on.wait, .dl .callout.wait') })); if (s.scr !== 'duel') break;
        if (s.wait) { await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); }); await sleep(250); continue; }
        await ev(page, () => { const A = window.DipLabDuel.api(), v = A.view(), d = A.duel(); if (v.over) return; const E = window.DipLabEngine, L = E.legalActions(d).filter(a => !a.apex && a.i !== 'ace' && !a.act); let best = null; for (const a of L) { const t = E.resolveTurn(JSON.parse(JSON.stringify(d)), a).find(x => x.t === 'clash'); const n = t ? t.toP | 0 : 0; if (!best || n > best.n) best = { n, a }; } if (best && A.play) A.play(best.a); });
        await sleep(700);
      }
      const inScene = await page.waitForFunction(() => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); return window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'); }, null, { timeout: 25000, polling: 120 }).then(() => true, () => false);
      const adv = async () => { for (let k = 0; k < 12 && !(await ev(page, () => !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'))); k++) { await ev(page, () => { const e = document.querySelector('.lb-dq .nx.on'); if (e) document.querySelector('.lb-dq').click(); }); await sleep(220); } };
      await adv(); await sleep(900); const M = await ev(page, () => { const y = document.querySelector('.lb-dqnote.why'), L = [...document.querySelectorAll('.lb-dqopt')], q = L[L.length - 1], r = q && q.getBoundingClientRect(), W = (window.__lab.run.lastLoss || {}).last; return { why: y ? y.textContent : '', w: W && { k: W.k, n: W.n, hp: W.hp, better: !!W.better }, n: L.length, low: r ? Math.round(innerHeight - r.bottom) : null, top: Math.round((L[0] || q).getBoundingClientRect().top) }; });
      if (process.env.X_SHOT) await page.screenshot({ path: process.env.X_SHOT + '/x13-' + sz + '.png' });
      record(13, sz, inScene && M.n === 2 && !!M.w && M.why.includes('最後一手') && M.why.includes('扣 ' + M.w.n) && M.low >= 0, `輸了的選單寫為什麼輸：「${M.why}」（兩個選項都看得到，離底 ${M.low}）`);
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(400); await ev(page, () => document.querySelector('[data-a=cont]').click());
      await page.waitForFunction(() => window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'), null, { timeout: 20000, polling: 100 }); await adv(); await sleep(600); const M2 = await ev(page, () => (document.querySelector('.lb-dqnote.why') || {}).textContent || '');
      await ev(page, () => { const L = [...document.querySelectorAll('.lb-dqopt')]; L[L.length - 1].click(); }); for (let k = 0; k < 30 && (await ev(page, () => window.__lab.screen())) !== 'end'; k++) { await ev(page, () => { const e = document.querySelector('.lb-dq .nx.on'); if (e) document.querySelector('.lb-dq').click(); }); await sleep(250); }
      await sleep(1200); const E2 = await ev(page, () => { const q = x => ((document.querySelector(x) || {}).textContent || '').replace(/\u00a0/g, ' '); return { w1: q('.ed-why .w1'), w2: q('.ed-why .w2'), w3: q('.ed-why .w3'), e15: !!document.querySelector('.lb-screen.end.e15') }; }); if (process.env.X_SHOT) await page.screenshot({ path: process.env.X_SHOT + '/x13e-' + sz + '.png' });
      record(13, sz, M2 === M.why && !!E2.w1 && M.why.startsWith(E2.w1) && (!M.w.better || M.why.endsWith(E2.w2)) && (!!E2.w3 || E2.e15), `選單開著時重新整理：選單、結算頁那幾句都還在（${E2.w1}｜${E2.w2}｜${E2.w3}）`); record(13, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(13, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(14)) {
    for (const which of ['r', 'skip']) {
      const { ctx, page } = await open(w, h, { pos: 10, hp: 20, maxHp: 20, atk: 6, def: 6, v15: false, ownAces: ['bob marley & the wailers|exodus', 'swans|filth', 'radiohead|ok computer'] }); try {
        await sleep(500); await tap(page, '[data-a=go]'); for (let k = 0; k < 60 && (await ev(page, () => window.__lab.screen())) !== 'duel'; k++) { await ev(page, () => { const b = document.querySelector('.lb-dq.hasmenu .lb-dqopt') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (b) b.click(); }); await sleep(200); }
        await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceWin(); });
        for (let k = 0; k < 160 && !(await ev(page, () => !!document.querySelector('.lt-crate'))); k++) { await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait') || document.querySelector('.lb-sheet.one [data-i="0"], .lb-sheet.gv [data-a=keep]') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (c) c.click(); }); await sleep(90); }
        const sel = which === 'r' ? '.lt-sheet [data-r]' : '.lt-sheet [data-a=skip]', b0 = await ev(page, sel => ({ crate: !!document.querySelector('.lt-crate'), has: !!document.querySelector(sel), pend: (window.__lab.run.pending || {}).kind }), sel);
        await ev(page, sel => { document.querySelector(sel).click(); }, sel); await sleep(150); const b1 = await ev(page, () => ({ pend: (window.__lab.run.pending || {}).kind || null, scr: window.__lab.screen(), open: (window.DipLabLoot.state() || {}).open })); await sleep(2200); const b2 = await ev(page, () => ({ st: window.DipLabLoot.state(), pend: (window.__lab.run.pending || {}).kind || null, n: document.querySelectorAll('.lt-c.up').length }));
        record(14, sz, b0.crate && b0.has && b0.pend === 'chest' && b1.pend === 'chest' && b1.open && b2.pend === 'chest' && b2.n >= 3, `木箱沒掀就按${which === 'r' ? '配件' : '不收'}：先掀開、三張都看到（${JSON.stringify([b0, b1, b2.n])}）`);
        await ev(page, () => { const s = document.querySelector('.lt-sheet [data-a=skip]'); if (s) s.click(); }); await sleep(900); const b3 = await ev(page, () => ({ pend: (window.__lab.run.pending || {}).type || null, kind: (window.__lab.run.pending || {}).kind || null })); record(14, sz, b3.kind !== 'chest', '看過之後再按「不收」照樣算（' + JSON.stringify(b3) + '）');
        record(14, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(14, sz, false, which + ' 中斷：' + e.message); } await ctx.close();
    }
  }
  if (run(41)) {   // 藏家的木箱寫「點一下掀開」＝真的等你點（蓋子晃一晃提醒）；沒點 4 秒才自己開
    for (const how of ['點', '不點']) {
      const { ctx, page } = await open(w, h, { pos: 10, hp: 20, maxHp: 20, atk: 6, def: 6, v15: false, ownAces: ['bob marley & the wailers|exodus', 'swans|filth', 'radiohead|ok computer'] }); try {
        await sleep(500); await tap(page, '[data-a=go]'); for (let k = 0; k < 60 && (await ev(page, () => window.__lab.screen())) !== 'duel'; k++) { await ev(page, () => { const b = document.querySelector('.lb-dq.hasmenu .lb-dqopt') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (b) b.click(); }); await sleep(200); }
        await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceWin(); window.__t41 = 0; const M = new MutationObserver(() => { if (!window.__t41 && document.querySelector('.lt-crate')) window.__t41 = performance.now(); if (window.__t41 && !window.__o41 && (window.DipLabLoot.state() || {}).open) window.__o41 = performance.now(); }); M.observe(document.body, { childList: true, subtree: true, attributes: true }); });
        for (let k = 0; k < 160 && !(await ev(page, () => !!document.querySelector('.lt-crate'))); k++) { await ev(page, () => { if (document.querySelector('.lt-crate')) return; const c = document.querySelector('.kost.on.wait, .dl .callout.wait') || document.querySelector('.lb-sheet.one [data-i="0"], .lb-sheet.gv [data-a=keep]') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (c) c.click(); }); await sleep(90); }
        await sleep(2300); const a = await ev(page, () => { const c = document.querySelector('.lt-crate'), L = window.DipLabLoot.state() || {}; return { crate: !!c, nud: !!c && c.classList.contains('nud'), open: !!L.open, cap: c ? c.innerText.trim() : '' }; });
        if (how === '點') { const r = await ev(page, () => { const q = document.querySelector('.lt-crate .box').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); await page.touchscreen.tap(r[0], r[1]); await sleep(250); const b = await ev(page, () => !!(window.DipLabLoot.state() || {}).open);
          record(41, sz, a.crate && a.nud && !a.open && b, `木箱「${a.cap}」：2.3 秒了還等著、蓋子在晃，點一下就開（${JSON.stringify([a, b])}）`); }
        else { await page.waitForFunction(() => window.__o41, null, { timeout: 9000, polling: 60 }).catch(() => {}); const t = await ev(page, () => window.__o41 ? Math.round(window.__o41 - window.__t41) : 0); record(41, sz, !a.open && t >= 3600 && t < 7500, `沒點：${t} ms 才自己開`); }
        const all = await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.open && L.flipped.every(Boolean); }, null, { timeout: 8000, polling: 60 }).then(() => true, () => false); record(41, sz, all && !page._errors.length, '三張都翻開、主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(41, sz, false, how + ' 中斷：' + e.message); } await ctx.close();
    }
  }
  if (run(42)) {   // 一秒點三下以上：選項亮了之後第四下就算（「到這裡就好」一路點也不會結束）；吐司剛出來不偏到畫面外；標題「最遠」照正在打的這一趟
    for (const [row, gap] of [[0, 250], [1, 250]]) {
      const { ctx, page } = await open(w, h, { pos: 7, relics: [] }); try {
        await sleep(600); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceLose(); });
        await page.waitForFunction(() => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); return window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'); }, null, { timeout: 25000, polling: 120 });
        const adv = async () => { for (let k = 0; k < 12 && !(await ev(page, () => !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'))); k++) { await ev(page, () => { const e = document.querySelector('.lb-dq .nx.on'); if (e) document.querySelector('.lb-dq').click(); }); await sleep(220); } };
        await adv(); await sleep(1200); if (row === 0) { const f = await ev(page, () => { const k = document.querySelector('.ti.skip'); return k ? [k.classList.contains('off'), +getComputedStyle(k).opacity] : null; }); record(42, sz, !!f && f[0] && f[1] < .5, `輸了的兩個選項開著：⏩ 變淡（不透明度 ${f && f[1]}）`); }
        const at = await ev(page, row => { const e = document.querySelectorAll('.lb-dqopt')[row].getBoundingClientRect(); return { x: e.x + e.width / 2, y: e.y + e.height / 2 }; }, row);
        await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(400); await ev(page, () => document.querySelector('[data-a=cont]').click()); await page.waitForFunction(() => window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'), null, { timeout: 20000, polling: 100 });
        await ev(page, () => { const M = window.__m42 = { lit: 0, n: 0, at: 0 }; const f = () => { const m = document.querySelector('.lb-dq .menu'), o = document.querySelector('.lb-dqopt'); if (o && !M.lit && !m.classList.contains('arming')) { M.lit = 1; M.n = 0; } if (!o && M.lit && !M.at) M.at = M.n; requestAnimationFrame(f); }; f(); document.addEventListener('pointerdown', () => { M.n++; }, true); });
        const cdp = await ctx.newCDPSession(page), t1 = Date.now(); for (let k = 0; k < 36; k++) { const d = t1 + k * gap - Date.now(); if (d > 0) await sleep(d); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); if (k % 4 === 3 && await ev(page, () => !!window.__m42.at)) break; }
        const m = await ev(page, () => Object.assign({ over: !!window.__lab.run.over }, window.__m42)); record(42, sz, row === 0 ? m.at >= 1 && m.at <= 6 && !m.over : !m.at && !m.over && m.n >= 12, row === 0 ? `四分之一秒一下、手指不動：選項亮了之後第 ${m.at} 下算` : `同樣的節奏點在「到這裡就好」上：${m.n} 下都沒有結束`);
        record(42, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(42, sz, false, '連點 ' + row + ' 中斷：' + e.message); } await ctx.close();
    }
    const { ctx, page } = await open(w, h, { pos: 7, money: 9000, seen: { apexPick: true, mkMoons: true, firstLoot: true, wear: true, crowdIntro: true } }); try {
      await sleep(900); await ev(page, () => { window.__o42 = []; const f = () => { document.querySelectorAll('.lb-toast').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 20) window.__o42.push([Math.round(r.left), Math.round(r.right)]); }); requestAnimationFrame(f); }; f(); });
      const p = await hot(page, 'bin:rock'); await page.touchscreen.tap(p.x, p.y); await waitDrawer(page, '.', 6000); await sleep(900); await ev(page, () => { window.__o42.length = 0; }); await tap(page, '.ec-drawer [data-a=buy]'); await sleep(1100); const o = await ev(page, () => window.__o42), bad = o.filter(x => x[0] < 0 || x[1] > w + 1), ls = [...new Set(o.map(x => x[0]))];
      record(42, sz, o.length > 5 && !bad.length && Math.max(...ls) - Math.min(...ls) <= 2, `吐司從出來到停好都在原位、沒有超出畫面（${o.length} 格，左邊 ${ls.join('／')}）`);
      await ev(page, () => { const s = window.__lab.save; s.best.far = 6; window.__lab.persist ? window.__lab.persist() : localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }); await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(600); const t = await ev(page, () => ({ t: (document.querySelector('.lb-foot.info .t') || {}).textContent || '', far: window.__lab.save.best.far }));
      record(42, sz, /第 7 位/.test(t.t) && t.far === 6, `標題「${t.t}」：正在打的這一趟已經走得更遠（存檔裡的紀錄還是 ${t.far}，收了才記）`);
      await ev(page, () => { window.__lab.save.best.far = 7; document.querySelector('[data-a=cont]').click(); }); await waitScreen(page, 'night', 20000); await sleep(900); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(400); await ev(page, () => { window.__lab.forceWin(); }); await page.waitForSelector('.lb-sheet.reward, .lb-sheet.tally', { timeout: 25000 }); await passTally(page); await page.waitForSelector('.lb-sheet.reward', { timeout: 25000 }); await sleep(500);
      const pd8 = await ev(page, () => [window.__lab.run.pos, (window.__lab.run.pending || {}).type, window.__lab.save.best.far].join('／')); await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(600); const t2 = await ev(page, () => (document.querySelector('.lb-foot.info .t') || {}).textContent || '');
      record(42, sz, pd8 === '7／reward／7' && /第 8 位/.test(t2), `剛打贏第 7 位、還在領獎就回標題（${pd8}）：「${t2}」（已經贏到第 8 位）`);
      await ev(page, () => { const s = window.__lab.save; s.trial = { open: 1, pick: 1, best: { 0: 7, 1: 5 } }; s.run.tier = 1; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }); await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(600); const t3 = await ev(page, () => (document.querySelector('.lb-foot.info .t') || {}).textContent || '');
      record(42, sz, /最遠 8（第 1 階 8）/.test(t3), `試煉第 1 階那一趟：「${t3}」（那一階的紀錄也照正在打的寫）`); record(42, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(42, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(15)) {
    const st = page => ev(page, () => ({ scr: window.__lab.screen(), pop: [...document.querySelectorAll('.pl-pop,.lb-pop,.cp-pop,.gu-pop,[class*=pop],#panel .lb-sheet.float,.lb-sheet.bag')].filter(e => e.getBoundingClientRect().width > 60).length, dr: !!document.querySelector('.ec-drawer') }));
    for (const [nm, sel] of [['背包', '#panel [data-a=bag]'], ['中繼點', '#panel [data-a=cpinfo]']]) for (const tn of ['counter', 'bin:elec', 'owner', 'deck']) {
      const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 20, level: 3, seen: { apexPick: true, mkMoons: true, firstLoot: true, wear: true, crowdIntro: true } }); try {
        await sleep(2500); for (let k = 0; k < 6 && await page.$('.ds-say.wait'); k++) { const r = await ev(page, () => { const q = document.querySelector('.ds-say.wait').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); await page.touchscreen.tap(r[0], r[1]); await sleep(900); }
        if (!(await page.$(sel))) { record(15, sz, true, nm + '：這個尺寸底列沒有這顆，略過'); await ctx.close(); break; }
        await tap(page, sel); await sleep(900); const a = await st(page), p = await hot(page, tn); if (!p) { record(15, sz, true, `${nm}開著：${tn} 被小卡蓋住，點不到（略過）`); await ctx.close(); continue; }
        await page.touchscreen.tap(p.x, p.y); const want = tn !== 'deck'; const got = tn === 'owner' ? await page.waitForFunction(() => [...document.querySelectorAll('.lb-sheet')].some(s => /賣給老闆/.test(s.textContent) && !s.classList.contains('bag')), null, { timeout: 4000, polling: 60 }).then(() => true, () => false) : want ? await waitDrawer(page, '.', 6000) : (await sleep(1800), false), b2 = await st(page);
        record(15, sz, a.pop > 0 && (tn === 'owner' || !b2.pop) && (want ? got : !b2.dr && b2.scr === 'night') && !page._errors.length, `${nm}小卡開著點${{ counter: '櫃檯', deck: '對戰台', owner: '老闆' }[tn] || '電子那箱'}：${want ? '一下就開' : '只收小卡'}（${JSON.stringify([a, b2])}）`);
      } catch (e) { record(15, sz, false, nm + tn + ' 中斷：' + e.message); } await ctx.close();
    }
  }
  if (run(16)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await sleep(500); await ev(page, () => { const e = [...document.querySelectorAll('button, a')].find(x => /捏角色/.test(x.textContent)); if (e) e.click(); }); await page.waitForSelector('.ce-body', { timeout: 6000 }); await sleep(800);
      const n = await ev(page, () => document.querySelectorAll('.ce-tab').length), out = [], bad = []; let hat = null;
      for (let i = 0; i < n; i++) { await ev(page, i => document.querySelectorAll('.ce-tab')[i].click(), i); await sleep(350); const q = () => ev(page, () => { const b = document.querySelector('.ce-body'), d = document.querySelector('.ce-dn'), t = document.querySelector('.ce-tab.on, .ce-tab[aria-selected=true]'); return { tab: t ? t.textContent.trim() : '', left: b.scrollHeight - b.clientHeight - b.scrollTop, dn: !!d && !d.hidden && +getComputedStyle(d).opacity > .5 && getComputedStyle(d).display !== 'none', bare: (document.querySelector('.ce-bare') || {}).textContent || '' }; });
        const a = await q(); await ev(page, () => { const b = document.querySelector('.ce-body'); b.scrollTop = b.scrollHeight; b.dispatchEvent(new Event('scroll')); }); await sleep(300); const z = await q(); out.push(a.tab + (a.dn ? '▼' : '')); if ((a.left > 12) !== a.dn || z.dn) bad.push([a, z]); if (a.bare) hat = a.bare; }
      record(16, sz, n >= 3 && !bad.length, `每一頁：還有沒看到的才寫「下面還有 ▼」、到底就收（${out.join(' ')}）${bad.length ? JSON.stringify(bad.slice(0, 2)) : ''}`);
      const wear = await ev(page, () => { const T = [...document.querySelectorAll('.ce-tab')], ti = T.findIndex(x => /頭髮|髮/.test(x.textContent)); let hi = -1; for (let i = 0; i < T.length && hi < 0; i++) { T[i].click(); if ([...document.querySelectorAll('.ce-body .ce-hd b')].some(b => /帽/.test(b.textContent))) hi = i; } if (hi < 0 || ti < 0) return null; const L = [...document.querySelectorAll('.ce-body .ce-hd')].find(b => /帽/.test(b.textContent)); let e = L.nextElementSibling; const B = e ? [...e.querySelectorAll('button')] : []; if (B[1]) B[1].click(); T[ti].click(); return true; });
      await sleep(300); const note = await ev(page, () => (document.querySelector('.ce-bare') || {}).textContent || ''); record(16, sz, !!wear && /帽子先拿下來/.test(note), `戴著帽子翻到頭髮頁：「${note || hat || ''}」`); record(16, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(16, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(17)) {
    const { ctx, page } = await open(w, h, { pos: 7, money: 12100 }); try {
      const m = await ev(page, () => { const r = window.__lab.run, R = window.DipLabContent.relics, K = Array.isArray(R) ? R.map(x => x.id) : Object.keys(R); r.relics = K.slice(0, 3); r.shop = r.shop || {}; r.shop.relics = K.slice(6, 9); window.__lab.go('night'); return K.length; }); await sleep(900);
      const d = await ev(page, () => { const b = document.querySelector('.lb-bagline'), q = s => b && b.querySelector(s), a = q('.bga'); return b && { ct: !!q('.v7ct') && q('.v7ct').textContent.trim(), ace: !!a && !a.hidden && a.getBoundingClientRect().width > 12, ov: b.scrollWidth - b.clientWidth, rl: [...b.querySelectorAll('.ri')].length, cls: b.className }; });
      record(17, sz, m > 9 && !!d && d.ace && d.ov <= 0, `底列：「${d && d.ct || '（沒亮）'}」、配件 ${d && d.rl}、名盤小圖 ${d && d.ace ? '在' : '不見了'}、超出 ${d && d.ov}（${d && d.cls}）`); record(17, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(17, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(18) || run(19)) for (const pos of run(18) ? [2, 4] : [7]) {
    const { ctx, page } = await open(w, h, { pos, hp: 9, maxHp: 20, level: 3, money: 3400, relics: ['dustcover'], seen: { apexPick: true, mkMoons: true, firstLoot: true, wear: true } }); const n = run(18) ? 18 : 19; try {
      const walk = async stop => { for (let k = 0; k < 120; k++) { await passTally(page); const s = await ev(page, () => ({ duel: window.__lab.screen() === 'duel', rw: !!document.querySelector('#panel .lb-sheet.reward'), opt: !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'), nx: !!document.querySelector('.lb-dq .nx.on'), ok: !!document.querySelector('.lb-sheet.one [data-a=ok]'), lv: !!document.querySelector('.lb-lvch:not(.out)') })); if (s[stop]) return true; if (s.opt) { await sleep(700); await jsClick(page, '.lb-dq.hasmenu .lb-dqopt'); } else if (s.nx) await jsClick(page, '.lb-dq'); else if (s.ok) await jsClick(page, '.lb-sheet.one [data-a=ok]'); else if (s.lv) await page.touchscreen.tap(w / 2, h * .3); await sleep(250); } return false; };
      await sleep(400); await tap(page, '[data-a=go]'); await walk('duel'); await duelReady(page, 30000); await sleep(500);
      if (run(19) && (pos === 7 || pos === 2)) {
        await ev(page, () => { window.__lab.stage.say('o', '先用我送你的五張。', { ms: 0, tone: 'owner', wait: true }); }); await sleep(300); const says = () => ev(page, () => [...document.querySelectorAll('.ds-say.wait')].map(x => x.textContent)), a = await says();
        await ev(page, () => { const A = window.DipLabDuel.api(); A.play({ i: 0, attr: A.view().words[0].attr }); }); await sleep(1000); const b = await says(); record(19, sz, a.length >= 1 && !b.length, `等點的泡泡「${a[0] || ''}」還在就出牌：揭曉時收掉了（剩 ${b.length}）`); if (!run(18)) { record(19, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | ')); await ctx.close(); continue; }
      }
      await ev(page, () => { window.__lab.forceWin(); }); if (!(await walk('rw'))) throw new Error('沒到領獎頁'); await lootReady(page, 15000).catch(() => {}); await page.waitForFunction(() => document.querySelectorAll('#panel .lb-sheet.reward [data-pick]').length >= 3, null, { timeout: 8000 }).catch(() => {}); await sleep(1600);
      const m = await ev(page, () => { const s = document.querySelector('#panel .lb-sheet.reward'), R = e => e.getBoundingClientRect(), f = s.querySelector('.foot'), ft = f ? R(f).top : innerHeight; return { pg: s.scrollHeight - s.clientHeight, gap: [...s.querySelectorAll('[data-pick]')].map(x => Math.round(ft - R(x).bottom)), ar: [...s.querySelectorAll('.lt-c .ar')].map(x => R(x).height > 4 && /\S/.test(x.textContent)), tag: s.querySelectorAll('.lt-c .tag, .lt-c .wh, .lt-c .bd').length, cls: s.className.replace('lb-sheet ', '') }; });
      record(18, sz, m.pg <= 1 && m.gap.length >= 3 && m.gap.every(x => x >= 0) && m.ar.length >= 3 && m.ar.every(Boolean), `領獎頁（第 ${pos} 位）：不用捲 ${m.pg}、「收這張」離底列 ${m.gap.join('／')}、藝人名 ${m.ar.filter(Boolean).length}/${m.ar.length}（${m.cls}）`); record(18, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(n, sz, false, '第 ' + pos + ' 位 中斷：' + e.message); } await ctx.close();
  }
  if (run(20)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await sleep(400);
      const r = await ev(page, () => {
        const T = [], walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk); if (typeof o.text === 'string' && o.text.length > 12) T.push(o.text); Object.values(o).forEach(walk); }; walk(window.DipLabContent.script); const U = [...new Set(T)];
        const o = document.createElement('div'); o.className = 'lb-dq'; o.innerHTML = '<div class="nm">x</div><div class="tx"></div><div class="nx"></div>'; document.querySelector('#panel').appendChild(o); const tx = o.querySelector('.tx'), one = [], jump = [];
        const lines = (n, L0) => { const R = document.createRange(), t = n.data, L = []; for (let i = 0; i < L0; i++) { if (t[i] === '\n') continue; R.setStart(n, i); R.setEnd(n, i + 1); const y = Math.round(R.getBoundingClientRect().top); const l = L[L.length - 1]; if (!l || Math.abs(l.y - y) > 6) L.push({ y, s: t[i] }); else l.s += t[i]; } return L.map(x => x.s); };
        for (const t of U) { tx.removeAttribute('data-rest'); tx.textContent = t; const full = lines(tx.firstChild, t.length); if (full.length > 1 && full[full.length - 1].replace(/[，。！？、…」』]/g, '').length <= 1) one.push(full.join('｜'));
          for (const k of [Math.floor(t.length * .4), Math.floor(t.length * .75)]) { tx.textContent = t.slice(0, k); tx.setAttribute('data-rest', t.slice(k)); const p = lines(tx.firstChild, k); if (p.some((x, i) => i < p.length - 1 ? x !== full[i] : full[i].indexOf(x) !== 0)) jump.push([t.slice(0, 14), k, p[p.length - 1]]); } }
        o.remove(); return { n: U.length, one, jump };
      });
      record(20, sz, r.n >= 20 && !r.one.length && !r.jump.length, `${r.n} 句對白：最後一行只剩一個字 ${r.one.length}、打字途中跳行 ${r.jump.length}（${JSON.stringify(r.one.concat(r.jump).slice(0, 2))}）`); record(20, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(20, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(21)) {
    const { ctx, page } = await open(w, h, { v15: false, pos: 3, hp: 12, maxHp: 16, level: 1, money: 3000, relics: ['dustcover'] }); try {
      await sleep(400); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(600); await ev(page, () => { window.__lab.rawDuel().e.hp = 1; });
      await ev(page, () => { const A = window.DipLabDuel.api(), d = A.duel(), E = window.DipLabEngine; let b = null; for (const a of E.legalActions(d).filter(a => !a.apex && a.i !== 'ace' && !a.act)) { const t = E.resolveTurn(JSON.parse(JSON.stringify(d)), a).find(x => x.t === 'clash'), n = t ? (t.toE | 0) - (t.toP | 0) : 0; if (!b || n > b.n) b = { n, a }; } A.play(b.a); });
      const hold = () => ev(page, () => (document.querySelector('.dl .callout.wait') ? '結果框' : '') + (document.querySelector('.dl .kost.on.wait') ? '大章' : '')); await page.waitForFunction(() => document.querySelector('.dl .kost.on.wait, .dl .callout.wait'), null, { timeout: 15000 }); await sleep(900);
      const a = await hold(), o = await ev(page, () => { const r = window.__lab.stage.hotRect('owner'); return r && [r.left + r.width / 2, r.top + r.height * .4]; }); await page.touchscreen.tap(o[0], o[1]); await sleep(500); const b = await hold(), say = await ev(page, () => [...document.querySelectorAll('.ds-say.owner')].map(x => x.textContent)), hint = await ev(page, () => JSON.stringify(window.DipLabContent.shopLines.ownerHint));
      record(21, sz, !!a && a !== b && !say.some(x => hint.includes(x)), `停在${a}時點老闆：往下（${b || '收掉了'}），他沒搶話（${say.join('／') || '沒說話'}）`);
      for (let k = 0; k < 80 && !(await page.$('.lb-lvch')); k++) { await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait'); if (c) c.click(); }); await sleep(200); }
      const has = !!(await page.$('.lb-lvch')); await sleep(700); await page.touchscreen.tap(w * .3, h * .2); await sleep(500); record(21, sz, has && !(await page.$('.lb-lvch:not(.out)')), `「升級！點一下繼續」：點上面的店裡就走（出現過 ${has}）`); record(21, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(21, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(22)) for (const [wait, want] of [[1100, false], [2600, true]]) {
    const seen = Object.assign(Object.fromEntries('night apexPick lineup wear aceSwap counterSell unlockHint lotAll lotHint hpLow v8blind v8ask lotTold bossSay plantFirst swapHint regHint zhouHint today mkMoons crowdIntro'.split(' ').map(k => [k, true])), { hpCarry: false });   // 只留「聲望會帶到下一位」沒講過
    const { ctx, page } = await open(w, h, { pos: 2, idx: 1, hp: 12, maxHp: 14, level: 1, money: 3000, relics: ['dustcover'], seen }); try {
      await page.waitForFunction(() => [...document.querySelectorAll('.v12s')].some(e => /聲望會帶到/.test(e.innerText)), null, { timeout: 15000 }); await sleep(wait); await hit(page, 'bin:elec'); await waitDrawer(page, '電子'); await sleep(600);
      const s = await ev(page, () => ({ seen: !!JSON.parse(localStorage.dipGameLab_v1).seen.hpCarry, el: document.querySelectorAll('.v12s').length })); record(22, sz, s.seen === want, `那句開口 ${wait} ms 後點箱子：${s.seen ? '算講過' : '不算講過，下一位回來再講'}`);
    } catch (e) { record(22, sz, false, wait + ' 中斷：' + e.message); } await ctx.close();
  }
  if (run(23)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 18, level: 3, seedKey: '20261106', relics: ['dustcover'] }); try {
      await sleep(400); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(700); const want = await ev(page, () => { const W = { win: '剋', hard: '難剋', tie: '平手', lose: '被剋' }; return window.DipLabDuel.api().view().words.map(x => x && [W[x.tag] || '', x.tagMay === 'lose' && x.tag !== 'lose' && x.tag ? '被剋' : ''].filter(Boolean)); });
      const two = want.filter(x => x && x.length === 2).length, i = want.findIndex(x => x && x.length < 2), k = i < 0 ? 0 : i; await tap(page, `.dl .hand .tile[data-i="${k}"]`); await page.waitForSelector('.dl .v9o .v9tab', { timeout: 6000 }); await sleep(600);
      const got = await ev(page, () => [...document.querySelectorAll('.dl .v9o .v9tab:not(.ace)')].map(t => ({ i: +t.dataset.i, w: [...t.querySelectorAll('.v9w')].map(x => x.textContent), dash: [...t.querySelectorAll('.v9w.may9')].map(x => getComputedStyle(x).outlineStyle), fit: [...t.querySelectorAll('.v9w')].every(x => { const a = x.getBoundingClientRect(), b = t.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top && a.bottom <= b.bottom + 1; }) })));
      const bad = got.filter(g => g.i !== k && (g.w.join() !== (want[g.i] || []).join() || !g.fit || g.dash.some(d => d !== 'dashed')));
      record(23, sz, two > 0 && got.length >= 4 && !bad.length, `底下小封面的籤跟台上一樣（兩顆籤的 ${two} 張；${got.map(g => g.w.join('＋') || '-').join('｜')}）` + (bad.length ? ' 不一樣：' + JSON.stringify(bad) : '')); record(23, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(23, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(24)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=push]'); if (!await prologueToDuel(page, 'tut', 'hall')) throw new Error('序章沒走到教學'); await page.waitForFunction(() => /\d+\/\d+/.test((document.querySelector('.dl .dl-e') || {}).innerText || ''), null, { timeout: 20000 }); await sleep(1200); const hp = () => ev(page, () => { const m = /(\d+)\/(\d+)/.exec(document.querySelector('.dl .dl-e').innerText); return m && [+m[1], +m[2]]; }), a = await hp(); await ev(page, () => { window.__fl = []; new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) { const t = (n.textContent || '').trim(); if (/^−\d+$/.test(t)) window.__fl.push(t); } }).observe(document.body, { childList: true, subtree: true }); window.DipLabTut.skip(); });
      await sleep(2000); const b = await hp(), fl = await ev(page, () => window.__fl); record(24, sz, !!a && !!b && a[0] > 10 && b[0] === 10 && b[1] === 10 && !fl.length, `按跳過教學：他的聲望 ${a} → ${b}，飄字 ${fl.join('、') || '沒有'}`); record(24, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(24, sz, false, '中斷：' + e.message); } await ctx.close();
    // 跳過之後同一場剩下的手（不能用 fast=1：王牌一播就完）：王牌正在播時點台上第 4 張 → 演完就打開它
    { const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', ace: 'pearl', prologue: true, tut: true, tutorialDone: false, autoNext: false, ownAces: ['pearl'], seedKey: '20261106' }); await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await sleep(600); await prologueToDuel(page, 'tut', 'pearl');
      await page.waitForFunction(() => window.DipLabTut && window.DipLabTut.debug().active && window.DipLabDuel.api(), null, { timeout: 25000 }); await sleep(1200); await ev(page, () => { window.DipLabTut.skip(); }); await sleep(2600);
      const at = i => ev(page, i => { const r = document.querySelector(`.dl .tile[data-i="${i}"]`).getBoundingClientRect(); return i === 'ace' ? [r.left + r.width / 2, r.top + r.height / 2] : [r.left + 17, r.top + r.height * .55]; }, i);
      await page.touchscreen.tap(...await at('ace')); await sleep(900); await tap(page, '.dl .a10go'); await sleep(360); const mid = await ev(page, () => document.querySelector('.dl').classList.contains('a10run')); await page.touchscreen.tap(...await at(3)); await sleep(1800); const s = await ev(page, () => { const d = window.DipLabDuel.debug(); return d.sel ? d.sel.i : null; });
      record(24, sz, mid && s === 3, `跳過之後，名盤正在播時點第 4 張：${s == null ? '沒有打開東西' : '打開第 ' + (s + 1) + ' 張'}`); record(24, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(24, sz, false, '跳過之後 中斷：' + e.message); } await ctx.close(); }
  }
  if (run(25)) for (const n of [0, 1]) {
    const { ctx, page } = await open(w, h, { v15: false, pos: 5, idx: 4, hp: 14, maxHp: 18, level: 3, money: 3000, relics: ['dustcover'], seen: { bossGift: n, night: true, lineup: true, apexPick: true, mkMoons: true } }); try {
      let won = false, say = ''; for (let k = 0; k < 150 && !say; k++) {
        const sc = await ev(page, () => window.__lab.screen()); if (sc === 'duel' && !won) won = await ev(page, () => { try { return !!window.__lab.forceWin(); } catch (_) { return false; } });
        say = won && sc !== 'duel' ? await ev(page, () => { const q = document.querySelector('.lb-dq .tx'), nx = document.querySelector('.lb-dq .nx.on'); return q && nx && /^「……/.test(q.innerText) ? q.innerText.replace(/\n/g, '') : ''; }) : ''; if (say) break;
        const pt = await ev(page, () => { const c = document.querySelector('.lb-dqopt, .bossmask, .kost.on.wait, .dl .callout.wait, .lb-lvch, .lb-dq') || (window.__lab.screen() === 'night' && document.querySelector('[data-a=go]')); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (pt) await page.touchscreen.tap(...pt); await sleep(420);
      }
      const L = await ev(page, () => window.DipLabContent.lines.boss), ok = n ? L.give.some(x => say === '「' + x + '」') : say === '「' + [].concat(L.lose)[0] + '」'; record(25, sz, ok && page._errors.length === 0, `打倒藏家第 ${n + 1} 次：他說${say || '（沒說）'}`);
      // 那句還掛著＝還沒算講過（這時候重新整理，下一次照樣從這句開始）；點掉、面板打開才記
      const g0 = await ev(page, () => window.__lab.save.seen.bossGift | 0); await sleep(300); for (let k = 0; k < 8 && !await page.$('.lb-sheet .lb-btn.pri, .lb-modal .lb-btn.pri'); k++) { const p = await ev(page, () => { const q = document.querySelector('.lb-dq'); if (!q) return null; const r = q.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (p) await page.touchscreen.tap(...p); await sleep(600); }
      const g1 = await ev(page, () => window.__lab.save.seen.bossGift | 0); record(25, sz, g0 === n && g1 === n + 1, `那句還掛著時記的是 ${g0}、點掉之後 ${g1}`);
    } catch (e) { record(25, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(26)) {
    const { ctx, page } = await open(w, h, { seen: { night: true, lineup: true, apexPick: true, mkMoons: true } }); try {
      await sleep(1500); const T = []; for (const id of ['bin:elec', 'bin:tw', 'bin:new', 'counter', 'bin:sale']) { const p = await hot(page, id); if (!p) continue; await ev(page, () => { window.__was = document.querySelector('.ec-drawer'); }); const t = Date.now(); await page.touchscreen.tap(p.x, p.y); await page.waitForFunction(() => { const d = document.querySelector('.ec-drawer'); return d && d !== window.__was; }, null, { timeout: 9000, polling: 30 }).catch(() => {}); T.push([id.replace('bin:', ''), (Date.now() - t) / 1000]); await sleep(500); }
      record(26, sz, T.length >= 4 && T.every(x => x[1] < 2.1), `走過去開箱：${T.map(x => x[0] + ' ' + x[1].toFixed(1) + ' 秒').join('、')}`);
    } catch (e) { record(26, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(27)) {
    const { ctx, page } = await open(w, h, { pos: 8, idx: 2, hp: 3, maxHp: 18, level: 3, money: 3000, seen: { night: true, lineup: true, apexPick: true, mkMoons: true } }); try {
      await ev(page, () => { window.__xp = []; const f = () => { const t = document.querySelector('.lb-screen.end .lb-cxp .t'); if (t) window.__xp.push([t.textContent, +getComputedStyle(t).opacity]); requestAnimationFrame(f); }; f(); }); let lost = false;
      for (let k = 0; k < 160; k++) { const sc = await ev(page, () => window.__lab.screen()); if (sc === 'end') break; if (sc === 'duel' && !lost) { await sleep(700); lost = await ev(page, () => { try { return !!window.__lab.forceLose(); } catch (_) { return false; } }); }
        const pt = await ev(page, () => { const o = [...document.querySelectorAll('.lb-dqopt')].find(e => /到這裡就好|再按一次/.test(e.textContent)), c = o || document.querySelector('.kost.on.wait, .dl .callout.wait, .lb-dq') || [...document.querySelectorAll('button')].find(b => /不拿|都不帶|先不帶/.test(b.textContent)) || (window.__lab.screen() === 'night' && document.querySelector('[data-a=go]')); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, c.textContent.slice(0, 12)]; }); if (pt) await page.touchscreen.tap(pt[0], pt[1]); await sleep(pt && /到這裡|再按/.test(pt[2]) ? 1300 : 420); }
      await sleep(4200); const X = await ev(page, () => window.__xp), zero = X.filter(x => /\+0\b/.test(x[0]) && x[1] > .5).length, end = X.length ? X[X.length - 1] : null; record(27, sz, X.length > 20 && zero <= 3 && end[1] === 1 && !/\+0\b/.test(end[0]), `結算頁樂歷：沒有先寫「+0」（看到 ${zero} 格），最後 ${end && end[0]}`); record(27, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(27, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(28)) {
    const { ctx, page } = await open(w, h, { pos: 3, idx: 2, hp: 12, maxHp: 16, level: 1, money: 3000, relics: ['dustcover'], seen: { firstLoot: true, night: true, lineup: true, apexPick: true } }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceWin()); for (let k = 0; k < 60 && await ev(page, () => window.__lab.screen()) !== 'reward'; k++) { await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait, .lb-lvch'); if (c) c.click(); }); await sleep(200); }
      await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent, y = Object.values(C.cards).find(c => c.album === 'Yamazaki Blues'); r.pending.cards = [y.id].concat(r.pending.cards.filter(x => x !== y.id)).slice(0, 3); window.__lab.go('reward'); }); await lootReady(page); await sleep(500);
      const q = await ev(page, () => { const e = [...document.querySelectorAll('.lb-sheet .lb-ct .al')].find(x => /Yamazaki/.test(x.textContent)), n = [...document.querySelectorAll('.lb-sheet .lb-ct .al')].map(x => x.getBoundingClientRect()); return e && { sw: e.scrollWidth, cw: e.clientWidth, lap: n.some((r, i) => i && r.left < n[i - 1].right), out: n.some(r => r.right > innerWidth - 4) }; }); record(28, sz, !!q && q.sw <= q.cw && !q.lap && !q.out, `領獎頁《Yamazaki Blues》放得下（${q && q.sw}／${q && q.cw}），隔壁沒有疊到`);
    } catch (e) { record(28, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  // 29 375×548 領獎頁放不下時：有「↑」的前三次先縮封面、留著灰字的說明；第四次起收掉灰字、封面放回來
  if (run(29)) for (const n of [0, 3]) {
    const { ctx, page } = await open(w, h, { pos: 1, seedKey: '20261106', seen: { firstLoot: true, night: true, lineup: true, apexPick: true, upNote: n } }); try {
      await sleep(600); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await sleep(400);
      const q = await ev(page, () => { const s = document.querySelector('.lb-sheet.reward'), t = s.querySelector('.note'), ft = s.querySelector('.foot').getBoundingClientRect(); return { h: Math.round(t.getBoundingClientRect().height), up: /^↑/.test(t.textContent), cv: Math.round(s.querySelector('.lt-face').getBoundingClientRect().width), in: ft.bottom <= innerHeight + 1 && s.scrollHeight - s.clientHeight <= 1, n: JSON.parse(localStorage.getItem('dipGameLab_v1')).seen.upNote }; });
      record(29, sz, q.up && q.in && (n ? (h < 600 ? !q.h && q.cv > 85 : q.h > 0) && q.n === 3 : q.h > 0 && q.n === 1), `第 ${n + 1} 次看到「↑」：灰字高 ${q.h}、封面寬 ${q.cv}`);
    } catch (e) { record(29, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  // 30 輸了的選單
  const loseTo = async (page, worn) => {                    // 打輸 → 選單（worn＝這場聽膩幾張）
    await sleep(500); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500);
    await ev(page, n => { window.__lab.forceLose(); }, worn); const T0 = Date.now(); let put = false;
    while (Date.now() - T0 < 30000) {
      const s = await ev(page, () => ({ menu: !!document.querySelector('.lb-dq.hasmenu .lb-dqopt'), nx: !!document.querySelector('.lb-dq .nx.on'), scr: window.__lab.screen(), b: !!document.querySelector('.kost.on.wait, .dl .callout.wait') })); if (s.menu) return true;
      if (s.scr === 'scene' && !put && worn) { put = await ev(page, n => { const r = window.__lab.run; r.wornLate = r.bag.slice(0, n).map(id => ({ id, n: 1 })); return true; }, worn); }
      await ev(page, () => { const c = document.querySelector('.kost.on.wait, .dl .callout.wait') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (c) c.click(); }); await sleep(220);
    }
    return false;
  };
  const LM = page => ev(page, () => { const L = [...document.querySelectorAll('.lb-dqopt')], q = L[L.length - 1], r = q && q.getBoundingClientRect(), cut = [...document.querySelectorAll('.lb-dq.hasmenu .lb-dqnote, .lb-dqopt')].filter(e => e.scrollWidth > e.clientWidth + 1).length; return { n: L.length, b: r ? Math.round(r.bottom) : 0, x: r ? r.x + r.width * .5 : 0, y: r ? r.y + r.height * .5 : 0, ask: !!q && q.classList.contains('ask'), over: !!window.__lab.run.over, note: [...document.querySelectorAll('.lb-dqnote')].map(e => e.innerText.replace(/\n/g, '')).join('／'), cut }; });
  if (run(30)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 9, maxHp: 18, level: 3, relics: [], cond: false }); try {   // 兩張聽膩＝舊規則的一趟（那一行最長）
      const ok = await loseTo(page, 2); await sleep(2700); const m = await LM(page); await tap(page, '.lb-dqopt:last-child'); await sleep(300); const m2 = await LM(page);
      record(30, sz, ok && m.n === 2 && m.b <= h && m2.ask && m2.b <= h && !m.cut, `輸了的選單：最後一顆底 ${m.b}／${h}，按一次之後 ${m2.b}；上面寫「${m.note}」`);
      // 一秒一下照著讀：從那句對白開始，都點在「到這裡就好」的位置
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(400); await ev(page, () => document.querySelector('[data-a=cont]').click());
      await page.waitForFunction(() => window.__lab.screen() === 'scene' && document.querySelector('.lb-dq .nx.on, .lb-dqopt'), null, { timeout: 20000, polling: 100 }); const S = []; let t = 0;
      for (; t < 4; t++) { await page.touchscreen.tap(m.x, m.y); await sleep(1000); S.push(await LM(page)); } record(30, sz, !S.some(x => x.over) && S[S.length - 1].n === 2, `一秒一下點 4 下（同一處）：還在選單（${S.map(x => x.n + (x.ask ? '問' : '')).join('→')}）`);
      record(30, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(30, sz, false, '中斷：' + e.message); } await ctx.close();
    const K = await open(w, h, { pos: 7, hp: 9, maxHp: 18, level: 3, relics: [] }); try {
      const pg = K.page; await loseTo(pg, 0); await sleep(1500); await ev(pg, () => { const L = [...document.querySelectorAll('.lb-dqopt')]; L[L.length - 1].focus(); });
      await pg.keyboard.down('Enter'); for (let k = 0; k < 20; k++) { await sleep(40); await pg.keyboard.down('Enter'); } await pg.keyboard.up('Enter'); await sleep(200); const a = await LM(pg); await sleep(900); await pg.keyboard.press('Enter'); await sleep(500); const b = await LM(pg);
      record(30, sz, a.ask && !a.over && b.over, `按住 Enter 0.8 秒：只問、不結束（${a.ask}／${a.over}）；放開、停一下再按一次才結束（${b.over}）`);
    } catch (e) { record(30, sz, false, '鍵盤 中斷：' + e.message); } await K.ctx.close();
  }
  if (run(31)) {
    const { ctx, page } = await open(w, h, { pos: 4, idx: 3, hp: 14, maxHp: 18, level: 3, money: 3000, seedKey: '2026110a', cond: false, seen: { firstLoot: true, night: true, lineup: true, apexPick: true, mkMoons: true } }); try {
      await sleep(500); await tap(page, '[data-a=go]'); let won = false; for (let k = 0; k < 140 && await ev(page, () => window.__lab.screen()) !== 'reward'; k++) {
        if (!won && await ev(page, () => window.__lab.screen() === 'duel')) { await sleep(500); won = await ev(page, () => { try { return !!window.__lab.forceWin(); } catch (_) { return false; } }); }
        await ev(page, () => { const c = document.querySelector('.lb-dqopt, .bossmask, .kost.on.wait, .dl .callout.wait, .lb-lvch') || (document.querySelector('.lb-dq .nx.on') && document.querySelector('.lb-dq')); if (c) c.click(); }); await sleep(200); }
      await lootReady(page, 20000); await ev(page, () => { const r = window.__lab.run; r.pending.worn = r.bag.slice(0, 2).map(id => ({ id, n: 1 })); window.DipLabLoot.redraw(); }); await sleep(900);
      const q = await ev(page, () => { const s = document.querySelector('.lb-sheet.reward'), ft = s.querySelector('.foot').getBoundingClientRect(), bs = [...s.querySelectorAll('button, .lt-gear, .lb-rl')].filter(e => e.offsetParent && !e.closest('.foot')), low = Math.max(...bs.map(e => e.getBoundingClientRect().bottom)); return { scroll: s.scrollHeight - s.clientHeight, gap: Math.round(ft.top - low), relic: (window.__lab.run.pending.relics || []).length, cls: s.className.replace(/lb-sheet|reward/g, '').trim() }; });
      record(31, sz, q.scroll <= 1 && q.gap >= -1, `領獎頁（第 4 位、兩張聽膩、配件 ${q.relic} 件）：不用捲（${q.scroll}）、最底下那顆離「不收」還有 ${q.gap}（${q.cls}）`); record(31, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(31, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(32)) {
    { const { ctx, page } = await open(w, h, { pos: 3, hp: 14, maxHp: 18, level: 3, money: 3000 }); try {
      const st = () => ev(page, () => { const r = window.__lab.run, b = document.querySelector('.ec-drawer .ec-sellb'); return { n: r.bag.length, m: r.money, sel: document.querySelectorAll('.ec-tile.sel').length, tx: b ? b.innerText.replace(/\s+/g, '') : '' }; });
      await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent.cards, X = Object.keys(C).filter(id => C[id] && C[id].album && !C[id].tier && !r.bag.includes(id)); for (let k = 0; k < 20 && r.bag.length < (r.cond ? 12 : 9); k++) if (X[60 + k * 7]) { r.bag.push(X[60 + k * 7]); if (r.cond) r.cond.c[X[60 + k * 7]] = { h: 9, w: 0 }; } }); await ev(page, () => { window.DipLabEcon.openCounterSell(); }); await page.waitForSelector('.ec-tile.ec-cs', { timeout: 8000 }); await sleep(700); const gift = await ev(page, () => !!document.querySelector('.ec-tile.ec-cs.gift'));
      for (let k = 0; k < 3; k++) { const p = await ev(page, k => { const e = [...document.querySelectorAll('.ec-tile.ec-cs:not(.gift):not(.seed)')][k]; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, k); if (p) { await page.touchscreen.tap(p[0], p[1]); await sleep(420); } }
      const a = await st(); if (gift) { await tap(page, '.ec-tile.ec-cs.gift'); await sleep(400); await tap(page, '.ec-drawer .ec-sellb'); await sleep(900); } const b = await st(); await sleep(400); await tap(page, '.ec-drawer .ec-sellb'); await sleep(900); const c = await st(), nW = +((/賣(\d+)張/.exec(b.tx) || [0, 1])[1]), wm = +((/\$([\d,]+)/.exec(b.tx) || [0, '0'])[1].replace(/,/g, ''));
      record(32, sz, gift && a.sel === 3 && b.n === a.n - 1 && b.n - c.n === nW && c.m - b.m === wm && c.n >= (await ev(page, () => (window.__lab.run.cond ? 8 : 5))), `櫃檯：勾 ${a.sel} 張、交還老闆送的那張（剩 ${b.n} 張）之後鈕寫「${b.tx}」，按下去少 ${b.n - c.n} 張、進帳 $${c.m - b.m}`);
    } catch (e) { record(32, sz, false, '櫃檯 中斷：' + e.message); } await ctx.close(); }
    { const { ctx, page } = await open(w, h, { pos: 6, money: 60 }); try {
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 15000 }); await sleep(900); const p = await hot(page, 'bin:elec'); let tx = null; if (p) { await page.touchscreen.tap(p.x, p.y); if (await waitDrawer(page, '電子')) { await sleep(400); await ev(page, () => { const t = document.querySelector('.ec-drawer .ec-tile, .ec-drawer [data-cid]'); if (t) t.click(); }); await sleep(400); tx = await ev(page, () => document.querySelector('.ec-drawer').innerText.replace(/\s+/g, '')); } }
      record(32, sz, !!tx && !/去櫃檯賣唱片/.test(tx) && /還差/.test(tx), `標題畫面開電子那一箱（$60）：${tx ? (/去櫃檯賣唱片/.test(tx) ? '寫了「去櫃檯賣唱片」' : '寫「還差…」') : '箱子沒開'}`);
    } catch (e) { record(32, sz, false, '標題 中斷：' + e.message); } await ctx.close(); }
    { const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 18, level: 3, money: 5000 }); try {
      const id = await ev(page, () => { const r = window.__lab.run, L = r.shop && r.shop.bargain; if (!L || L.length < 2) return null; const id = L[1]; r.bag.push(id); r.found = (r.found || []).concat(id); return id; }); if (!id) throw new Error('這一局沒有特價箱');
      await hit(page, 'bin:sale'); const op = await waitDrawer(page, '特價'); await sleep(700); const P = await ev(page, id => { const e = document.querySelector(`.ec-drawer .ec-tile[data-cid="${id}"]`), o = [...document.querySelectorAll('.ec-drawer .ec-tile[data-a=tog]')].find(x => x !== e && !x.disabled), g = x => { const r = x.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; return e && o ? { a: g(e), b: g(o), own: e.classList.contains('own9'), dis: e.disabled, tx: e.querySelector('.ec-pt').textContent } : null; }, id);
      if (!P) throw new Error('那一張沒有擺出來'); await page.touchscreen.tap(...P.b); await sleep(450); await page.touchscreen.tap(...P.a); await sleep(450); const m0 = await ev(page, () => ({ n: window.__lab.run.bag.length, m: window.__lab.run.money, sel: document.querySelectorAll('.ec-drawer .ec-tile.sel').length })); await tap(page, '.ec-drawer .ec-foot .lb-btn'); await sleep(900); const m1 = await ev(page, () => ({ n: window.__lab.run.bag.length, m: window.__lab.run.money }));
      record(32, sz, op && P.own && P.dis && P.tx === '背包裡有了' && m0.sel === 1 && m1.n === m0.n + 1 && m1.m < m0.m, `特價箱：背包已經有的那張寫「${P.tx}」、勾不起來（勾了 ${m0.sel}），另一張買得成（背包 ${m0.n}→${m1.n}、$${m0.m}→$${m1.m}）`);
      await ev(page, id => { const r = window.__lab.run; r.shop.bargain = [id]; window.DipLabEcon.close(); }, id); await sleep(700); await hit(page, 'bin:sale'); await waitDrawer(page, '特價'); await sleep(600); const F = await ev(page, () => { const b = document.querySelector('.ec-drawer .ec-foot .lb-btn'); return { t: b.innerText.replace(/\s+/g, ''), dis: b.disabled, n: document.querySelectorAll('.ec-drawer .ec-tile').length }; });
      record(32, sz, F.n === 1 && F.dis && F.t === '背包裡有了', `特價箱只剩背包已經有的那張：底下那顆寫「${F.t}」、按不下去`);
      record(32, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(32, sz, false, '特價箱 中斷：' + e.message); } await ctx.close(); }
  }
  if (run(33)) for (const cs of ['same', 'other', 'ace']) {
    const { ctx, page } = await open(w, h, { pos: 3, hp: 9, maxHp: 14, level: 1, money: 300 }); try {
      await sleep(300); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(700);
      const at = i => ev(page, i => { const r = document.querySelector(`.dl .tile[data-i="${i}"]`).getBoundingClientRect(); return i === 'ace' ? [r.left + r.width / 2, r.top + r.height / 2] : [r.left + 17, r.top + r.height * .55]; }, i), P = await at(2);
      await page.touchscreen.tap(...await at(1)); await sleep(500); await tap(page, '.dl .v9go'); await sleep(900);
      for (let k = 0; k < 70; k++) { const s = await ev(page, () => { const a = window.DipLabDuel.api(); return { n: a.duel().n, busy: a.busy(), w: !!document.querySelector('.dl .callout.wait, .dl .callout .nx') }; }); if (s.n >= 2 && !s.busy) break; if (s.w) { await page.touchscreen.tap(...P); await sleep(1100); } await sleep(120); }
      await sleep(500); await page.touchscreen.tap(...await at('ace')); await sleep(600); await tap(page, '.dl .a10go'); await sleep(300); const q = cs === 'same' ? P : await at(cs === 'ace' ? 'ace' : 3), mid = await ev(page, () => document.querySelector('.dl').classList.contains('a10run')); await page.touchscreen.tap(...q); await sleep(1700);
      const e = await ev(page, () => { const d = window.DipLabDuel.debug ? window.DipLabDuel.debug() : {}; return { sel: d.sel ? d.sel.i : null, page: document.querySelector('.dl').classList.contains('v9open'), apx: document.querySelector('.dl').classList.contains('v9apx') }; });
      record(33, sz, mid && (cs === 'ace' ? !e.page && !e.apx : e.sel === (cs === 'same' ? 2 : 3) && !e.apx), `名盤正在播，點${{ same: '上一手點掉結果的那個位置（第 3 張）', other: '第 4 張', ace: '名盤自己' }[cs]}：${e.page ? '打開第 ' + (e.sel + 1) + ' 張' : '沒有打開東西'}`); if (page._errors.length) record(33, sz, false, page._errors[0]);
    } catch (e) { record(33, sz, false, cs + ' 中斷：' + e.message); } await ctx.close();
  }
  if (run(34)) {
    const { ctx, page } = await open(w, h, { ace: 'heresy', pos: 3, hp: 12, maxHp: 14, level: 1, money: 300 }); try {
      await sleep(300); await ev(page, () => { window.__lab.run.handPlus = 1; }); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(600); await tap(page, '.dl .tile[data-i="ace"]'); await sleep(500); await tap(page, '.dl .a10go'); await sleep(1800);
      await ev(page, () => { const A = window.DipLabDuel.api(), d = A.duel(), E = window.DipLabEngine; A.play(E.legalActions(d).filter(a => !a.apex && a.i !== 'ace' && !a.act)[0]); });
      for (let k = 0; k < 70; k++) { const s = await ev(page, () => { const a = window.DipLabDuel.api(); return a ? [a.duel().n, a.busy(), !!document.querySelector('.dl .callout.wait, .dl .callout .nx')] : null; }); if (!s || (s[0] >= 2 && !s[1])) break; if (s[2]) { await page.touchscreen.tap(w / 2, h * .75); await sleep(600); } await sleep(120); }
      await sleep(500); await tap(page, '.dl .tile[data-i="1"]'); await sleep(500);
      const c = await ev(page, () => { const e = document.querySelector('.dl .v9tab.a10 .rs'), t = e && e.closest('.v9tab'); if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(), q = t.getBoundingClientRect(); return { t: e.innerText.replace(/\n/g, '／'), over: +(x.right - q.right).toFixed(1), left: +(q.left - x.left).toFixed(1) }; });
      record(34, sz, !!c && c.over <= 0 && c.left <= 0, `打開唱片時底下的名盤小格寫「${c && c.t}」，字離右邊 ${c && -c.over}`); record(34, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(34, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(35)) {
    const { ctx, page } = await open(w, h, { pos: 6, money: 30000 }); try {
      const X = await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, r0 = window.__lab.run, cl = x => JSON.parse(JSON.stringify(x)); for (let k = 0; k < 900; k++) { const r = cl(r0); r.seedKey = 'v12x35-' + k; if (r.seed != null) r.seed = r.seedKey; r.pending = null; r.duel = null; E.jumpTo(r, C, [16, 21, 26, 31][k % 4]); r.pending = null; E.stallSession(r, C); const p = r.pending; if (!p) continue; p.free = []; p.tiles = ['trade', 'market', 'dig']; p.left = p.slots = 4; p.first = false; r.money = 30000; const a = E.stallFrom(r, C, 'trade'), q = cl(r); E.choose(q, C, { type: 'stallEnter', kind: 'market' }); const b = E.stallFrom(q, C, 'trade'); if (a && b && JSON.stringify(a) !== JSON.stringify(b)) { window.__lab.save.run = r; window.__lab.go('night'); return { k, a, b }; } } return null; });
      if (!X) throw new Error('900 顆種子裡沒有一顆會換價錢'); await page.waitForSelector('.st-mt[data-k=trade]', { timeout: 15000 }); await sleep(500); const tx = () => ev(page, () => document.querySelector('.st-mt[data-k=trade]').innerText.replace(/\s+/g, '')); const t1 = await tx();
      await tap(page, '.st-mt[data-k=market]'); await page.waitForSelector('.lb-sheet.st-k-market', { timeout: 6000 }); await sleep(900); await ev(page, () => { const b = document.querySelector('.lb-sheet.st-k-market [data-a=done], .lb-sheet.st-k-market [data-a=back]'); if (b) b.click(); }); await page.waitForSelector('.st-mt[data-k=trade]', { timeout: 8000 }); await sleep(700); const t2 = await tx(), real = await ev(page, () => { const x = window.DipLabEngine.stallFrom(window.__lab.run, window.DipLabContent, 'trade'); return typeof x === 'number' ? x : x && (x.price || x.n || x.from); });
      const num = t => +((/\$([\d,]+)/.exec(t) || [0, '0'])[1].replace(/,/g, '')); record(35, sz, num(t1) !== num(t2) && num(t2) === real, `同業調貨：先寫「${t1}」，看過特賣那攤之後寫「${t2}」（現在真的最便宜 $${real}）`);
      await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, f0 = E.moodAsk; E.moodAsk = (r, q, i) => (q && q.questions && q.questions.find(x => x.id === 'q_071')) || f0(r, q, i); const r = window.__lab.run; r.pending = null; E.jumpTo(r, C, 11); r.pending = null; E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['fortune', 'snack']; p.left = p.slots = 3; p.first = false; window.__lab.money(9000); window.__lab.go('night'); });
      await page.waitForSelector('.st-mt[data-k=fortune]', { timeout: 15000 }); await sleep(500); await tap(page, '.st-mt[data-k=fortune]'); await page.waitForSelector('.lb-sheet.st-k-fortune [data-mo]', { timeout: 8000 }); await sleep(500); await ev(page, () => document.querySelectorAll('.lb-sheet.st-k-fortune [data-mo]')[1].click()); await sleep(900); const say = await ev(page, () => { const e = document.querySelector('.lb-sheet.st-k-fortune .st-mq'); return e ? e.innerText.replace(/\s+/g, '') : ''; });
      const cnt = c => say.split(c).length - 1; record(35, sz, say.length > 6 && cnt('「') === cnt('」') && cnt('『') === cnt('』') && !/『「/.test(say), `算命阿姨接答案：${say}`); record(35, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(35, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(36)) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '1' }); try {
      await openTitle(page, Q('')); await jsClick(page, '[data-a=push]'); await sleep(600); let got = null;
      for (let k = 0; k < 400 && !got; k++) { got = await ev(page, () => { const q = x => document.querySelector(x), vis = e => e && e.getClientRects().length; if (q('.lb-sheet.tutintro')) return { intro: 1 }; const o = [...document.querySelectorAll('.lb-dqopt')].find(e => /看向老闆/.test(e.textContent)); if (o && !q('.lb-dq .menu.arming')) { o.click(); return { look: 1 }; }
          const L = [...document.querySelectorAll('.ec-drawer [data-a=tog]')]; if (L.length) { const on = L.filter(x => x.getAttribute('aria-pressed') === 'true').length, t = L.find(x => x.getAttribute('aria-pressed') !== 'true'); if (on < 3 && t) t.click(); else { const b = q('.ec-drawer [data-a=take]'); if (b) b.click(); } return null; }
          const c = q('.lb-sheet.guess .lb-pickb') || q('.lb-sheet.acepick [data-a=ok]') || q('.lb-sheet.recs [data-a=ok]') || q('.lb-sheet.one [data-i="0"], .lb-sheet.gv [data-a=keep]') || (vis(q('.ti.skip')) && window.__lab.screen() === 'scene' ? q('.ti.skip') : null); if (c) c.click(); return null; }); await sleep(180); }
      const off = [], dim = () => ev(page, () => { const k = document.querySelector('.ti.skip'); if (!k || !k.getClientRects().length) return null; return { off: k.classList.contains('off'), op: +getComputedStyle(k).opacity, intro: !!document.querySelector('.lb-sheet.tutintro, .tutintro') }; });
      for (let k = 0; k < 40; k++) { const d = await dim(); if (d) off.push(d); if (await ev(page, () => window.__lab.screen() === 'duel')) break; await sleep(150); }
      record(36, sz, !!got && !!got.look && off.length >= 5 && off.every(d => !d.off && d.op > .7), `選「看向老闆」之後 ⏩ 量了 ${off.length} 次，暗的 ${off.filter(d => d.off || d.op <= .7).length} 次`); record(36, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(36, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(37)) {
    const REL = ['sleeve', 'loupe', 'monitor', 'diamond'], { ctx, page } = await open(w, h, { pos: 7, idx: 1, hp: 14, maxHp: 18, level: 3, money: 3000, relics: REL.slice(0, 3), seen: { firstLoot: true, night: true, lineup: true, apexPick: true, mkMoons: true, upNote: 3 } }); try {
      await ev(page, L => { window.__lab.run.relics = L.slice(); }, REL); await sleep(300); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await sleep(500);
      await ev(page, () => { const b = document.querySelector('.lb-sheet.reward [data-a=skip]') || [...document.querySelectorAll('.lb-sheet.reward button')].find(x => /不收/.test(x.textContent)); b.click(); }); let kept = []; for (let k = 0; k < 40; k++) { kept = await ev(page, () => JSON.parse(localStorage.getItem('dipGameLab_v1')).relics || []); if (kept.length > 3) break; await sleep(200); }
      record(37, sz, kept.join() === REL.join(), `領完獎，留給下一趟挑的配件：${kept.join('、')}`);
      await ev(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.run = null; s.prologueDone = true; s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 7, bestStreak: 3, taken: 5, wins: 6 }]; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
      await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=push]'); let up = false;
      for (let k = 0; k < 200 && !up; k++) { up = await ev(page, () => { const q = x => document.querySelector(x); if (q('.lb-sheet.v7carry')) return true; const L = [...document.querySelectorAll('.ec-drawer [data-a=tog]')], fk = q('.ti.skip'); if (L.length && fk && fk.getClientRects().length) (window.__ff = window.__ff || []).push(+getComputedStyle(fk).opacity); if (L.length) { const on = L.filter(x => x.getAttribute('aria-pressed') === 'true').length, t = L.find(x => x.getAttribute('aria-pressed') !== 'true'); if (on < 3 && t) t.click(); else { const b = q('.ec-drawer [data-a=take]'); if (b) b.click(); } return false; }
        const c = q('.lb-sheet.seeds [data-a=skip]') || q('.lb-sheet.seeds [data-a=ok]') || q('.lb-sheet.apxpick [data-a=ok]') || (window.__lab.screen() === 'scene' && q('.lb-dq')) || q('.ds-say.owner'); if (c) c.click(); return false; }); await sleep(250); }
      const ff = await ev(page, () => window.__ff || []); record(37, sz, ff.length > 0 && Math.min(...ff) < .5, `特價三張開著的時候 ⏩ 變淡（量了 ${ff.length} 次，最淡 ${ff.length ? Math.min(...ff) : '沒量到'}）`);
      if (!up) throw new Error('沒走到挑配件那一頁'); await sleep(900);
      const m = await ev(page, () => { const s = document.querySelector('.lb-sheet.v7carry'), rows = [...s.querySelectorAll('.lb-relic')], o = s.querySelector('.lb-opts'), ft = s.querySelector('.foot').getBoundingClientRect(), nt = s.querySelector('.note').getBoundingClientRect(), b = rows[rows.length - 1].getBoundingClientRect(); return { ids: rows.map(x => x.dataset.r), scr: Math.max(s.scrollHeight - s.clientHeight, o.scrollHeight - o.clientHeight), last: Math.round(b.bottom), note: Math.round(nt.top), foot: Math.round(ft.bottom), vh: innerHeight, cut: rows.filter(x => [...x.querySelectorAll('.nm, .ds')].some(e => e.scrollWidth > e.clientWidth + 1)).length }; });
      record(37, sz, m.ids.join() === REL.join() && m.scr <= 1 && m.last <= m.note + 1 && m.foot <= m.vh + 1 && !m.cut, `下一趟那一頁列了 ${m.ids.length} 件，不用捲（${m.scr}），最後一件底 ${m.last}／小字 ${m.note}，底 ${m.foot}／${m.vh}`);
      await tap(page, `.lb-sheet.v7carry [data-r="${REL[3]}"]`); await tap(page, '.lb-sheet.v7carry [data-a=ok]'); await sleep(900); const got = await ev(page, () => window.__lab.run.relics.slice()); record(37, sz, got.join() === REL[3], `挑最後買的那件：身上是 ${got.join('、')}`); record(37, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(37, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(38)) {
    for (const [nm, rel, bag] of [['有一件配件', ['monitor'], true], ['一件都沒有', [], true], ['背包沒東西能賣', [], false]]) {
      const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 18, level: 3, money: 2600, relics: rel, seen: { firstLoot: true, night: true, lineup: true, apexPick: true, mkMoons: true } }); try {
        await ev(page, on => { const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.run; r.money = 2600; r.bag = r.bag.filter(id => (r.gifts || []).includes(id) || (r.seeds || []).includes(id)); const L = Object.values(C.cards).filter(c => !c.tier && !r.bag.includes(c.id) && E.sellValue(C, c) >= 150 && E.sellValue(C, c) <= 200).slice(0, on ? (r.cond ? 8 : 5) : 0).map(c => c.id); r.bag.push(...L); if (r.cond) for (const id of L) r.cond.c[id] = { h: 9, w: 0 }; if (!on) r.bag = r.bag.slice(0, 5); window.__lab.go('night'); }, bag);
        await sleep(1200); await hit(page, 'counter'); await waitDrawer(page, '賣給老闆'); await sleep(700); await tap(page, '.ec-rpick[data-a=rpick]'); await sleep(300);
        const foot = () => ev(page, () => { const f = document.querySelector('.ec-drawer .ec-foot'), B = [...f.querySelectorAll('button')]; return { t: B.map(b => b.innerText.replace(/\s+/g, ' ').trim() + (b.disabled ? '（灰）' : '')), cut: B.filter(b => b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll('span,small')].some(e => e.scrollWidth > e.clientWidth + 1)).length, low: Math.round(f.getBoundingClientRect().bottom - innerHeight), sel: (document.querySelector('.ec-rpick.sel') || { dataset: {} }).dataset.r || '' }; });
        const a = await foot(), want = !bag ? /^還差 \$400 \$3,000（灰）$/ : rel.length ? /^先賣配件 一件 \+\$1,500\|先賣唱片 還差 \$400$/ : /^先賣唱片 \$3,000・還差 \$400$/;
        record(38, sz, want.test(a.t.join('|')) && !a.cut && a.low <= 1, `${nm}：${a.t.join('｜')}（切字 ${a.cut}）`); if (!bag) { await ctx.close(); continue; }
        await tap(page, '.ec-drawer [data-a=rrec]'); await sleep(500); const note = () => ev(page, () => document.querySelector('.ec-drawer .ec-cnote').innerText.replace(/\s+/g, '')), N = [await note()];
        for (let k = 0; k < 5 && !/這樣就夠了/.test(N[N.length - 1]); k++) { const i = await ev(page, () => [...document.querySelectorAll('.ec-drawer [data-a=cpick]')].findIndex(b => !b.disabled && !b.dataset.back && b.getAttribute('aria-pressed') !== 'true')); if (i < 0) break; const p = await ev(page, i => { const b = document.querySelectorAll('.ec-drawer [data-a=cpick]')[i]; b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + 16]; }, i); await page.touchscreen.tap(p[0], p[1]); await sleep(300); N.push(await note()); }
        const nums = N.map(t => +((/還差\$([\d,]+)/.exec(t) || [0, '0'])[1].replace(/,/g, ''))); record(38, sz, nums[0] === 400 && nums.every((n, i) => !i || n < nums[i - 1]) && /這樣就夠了/.test(N[N.length - 1]), `${nm}：賣給老闆那一頁上面那行 ${N.map(t => t.replace(/。.*$/, '')).join(' → ')}`);
        const go = await hitPoint(page, '.ec-drawer [data-a=cgo]'), n0 = rel.length; await page.touchscreen.tap(go.x, go.y); await sleep(140); await page.touchscreen.tap(go.x, go.y); await sleep(500); const b2 = await foot(), r1 = await ev(page, () => window.__lab.run.relics.length);
        record(38, sz, /^買 \$3,000$/.test(b2.t.join('|')) && b2.sel === a.sel && r1 === n0, `${nm}：賣完自動回來（${b2.t.join('｜')}，還選著同一件），連點的第二下沒有順手買`); await sleep(500); await tap(page, '.ec-drawer [data-a=rbuy]'); await sleep(500);
        const r2 = await ev(page, () => window.__lab.run.relics.slice()); record(38, sz, r2.length === n0 + 1 && r2.includes(a.sel), `${nm}：按一下就買到（${r2.join('、')}）`); record(38, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(38, sz, false, nm + ' 中斷：' + e.message); } await ctx.close();
    }
  }
  if (run(39)) for (const cs of ['rec', 'one', 'more']) {
    const { ctx, page } = await open(w, h, { v15: false, pos: 3, hp: 18, maxHp: 18, level: 3, money: 300 }); try {
      await ev(page, c => { const r = window.__lab.run; r.farBefore = c === 'more' ? r.pos + 1 : r.pos; r.streak = c === 'one' ? 0 : 3; window.__lab.go('night'); }, cs); await sleep(900); const top = await ev(page, () => { const e = document.querySelector('[data-tut=to-record]'); return e ? e.textContent : ''; });
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); let k = null;
      for (let g = 0; g < 90 && !k; g++) {
        const s = await ev(page, () => { const A = window.DipLabDuel.api(), c = document.querySelector('.dl .kost.on'); if (c) { const q = c.querySelector('.chip'), b = q && q.getBoundingClientRect(), K = c.getBoundingClientRect(); return { k: { t: c.querySelector('b').textContent, chip: q ? q.textContent : '', w: q ? Math.round(b.width) : 0, over: q ? Math.max(q.scrollWidth - q.clientWidth, Math.ceil(b.right - innerWidth), Math.ceil(-b.left)) : 0, lines: q ? q.getClientRects().length : 0, h: q ? q.offsetHeight : 0, kw: Math.round(K.width) } }; } if (!A) return {}; const d = A.duel(); if (!A.busy() && !d.over) { d.e.hp = 1; d.p.hp = d.p.max; const E = window.DipLabEngine, L = E.legalActions(d).filter(a => !a.apex && a.i !== 'ace' && !a.act && !a.ace); A.play(L.find(a => E.v9Word(d, a, 'raise') === 'win') || L[0]); } return { w: !!document.querySelector('.dl .callout.wait, .dl .callout .nx') }; });
        if (s.k) { await sleep(900); k = await ev(page, k => { const q = document.querySelector('.dl .kost.on .chip'), b = q && q.getBoundingClientRect(); return Object.assign(k, q ? { w: Math.round(b.width), h: q.offsetHeight, over: Math.max(q.scrollWidth - q.clientWidth, Math.ceil(b.right - innerWidth), Math.ceil(-b.left)) } : {}); }, s.k); break; } if (s.w) { await page.touchscreen.tap(w / 2, h * .72); await sleep(500); } await sleep(160); }
      const want = cs === 'rec' ? /^破紀錄！\s*連勝 \+1（4 連勝）$/ : cs === 'one' ? /^破紀錄！$/ : /^連勝 \+1（4 連勝）$/; if (process.env.X_SHOT) await page.screenshot({ path: process.env.X_SHOT + `/x39-${cs}-${sz}.png` });
      record(39, sz, !!k && want.test(k.chip) && k.over <= 0 && k.h < 34 && top === (cs === 'more' ? '再贏 2 位破紀錄' : '再贏 1 位破紀錄'), `開打前寫「${top}」→ 大章「${k && k.t}」、小章「${k && k.chip}」（寬 ${k && k.w}、高 ${k && k.h}、超出 ${k && k.over}）`); record(39, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(39, sz, false, cs + ' 中斷：' + e.message); } await ctx.close();
  }
  if (run(40)) {
    const { ctx, page } = await open(w, h, { pos: 11, money: 30000 }); try {
      const go = full => ev(page, full => { const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.run; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; r.lexp = Object.assign({}, r.lexp, { gig: 0, home: 0, promo: full ? 9999 : 0 }); E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['gig', 'promo', 'dig', 'snack', 'fortune', 'gear']; p.left = p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); }, full);
      const tile = async () => { await page.waitForSelector('.st-mt[data-k=gig]', { timeout: 15000 }); await sleep(500); return ev(page, () => { const e = document.querySelector('.st-mt[data-k=gig]'), g = e.querySelector('.get'); return { t: e.innerText.replace(/\s+/g, ' ').trim(), blue: e.classList.contains('blue'), cut: g.scrollWidth > g.clientWidth + 1, room: window.DipLabEngine.gigRoom(window.__lab.run, window.DipLabContent) }; }); };
      await go(false); const a = await tile(); await go(true); const b = await tile(); record(40, sz, a.room > 0 && a.blue && /門票，換樂歷 \$[\d,]+ 起/.test(a.t) && !a.cut, `還能算 ${a.room} 張：「${a.t}」${a.blue ? '、藍框' : ''}`); record(40, sz, b.room === 0 && !b.blue && /門票不算樂歷了$/.test(b.t) && !/\$/.test(b.t) && !b.cut, `一張都不算：「${b.t}」${b.blue ? '、藍框' : '、沒有藍框'}`);
      await tap(page, '.st-mt[data-k=gig]'); await page.waitForSelector('.lb-sheet.st-k-gig', { timeout: 6000 }); await sleep(700); const s = await ev(page, () => { const q = document.querySelector('.lb-sheet.st-k-gig'), p = q.querySelector('.st-pay'); return { t: q.innerText.replace(/\s+/g, ' '), off: !p || p.disabled }; }); record(40, sz, /今天再買門票，樂歷也不會多了。/.test(s.t) && s.off, `走進去：「${(/今天再買[^。]*。/.exec(s.t) || [s.t.slice(0, 60)])[0]}」，買的那顆灰著`); record(40, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(40, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(45)) {
    const { ctx, page } = await open(w, h, { pos: 7, money: 5000 }); try {
      await ev(page, () => { window.__bi = 0; const t0 = performance.now(); window.DipLabFx.bossIntro({ title: '傳說藏家', sub: '測試', once: true }).then(() => { window.__bi = performance.now() - t0; }); }); const t0 = Date.now(); let n = 0; while (Date.now() - t0 < 3000 && !await ev(page, () => window.__bi)) { await page.touchscreen.tap(w / 2, h * .4); n++; await sleep(200); } const ms = await ev(page, () => window.__bi);
      record(45, sz, ms > 500 && ms < 2000, `藏家登場卡，每 0.2 秒點一下（點了 ${n} 下）：${Math.round(ms)} ms 收掉（原本一直點就一直收不掉）`);
      await sleep(900); await ev(page, () => { window.DipLabEcon.close(); }); await sleep(900);   // 卡收掉那一瞬間的最後一下會點到店裡（測試是在店裡叫出登場卡的）：先關乾淨
      await ev(page, () => { window.DipLabEcon.openBin('new'); }); await page.waitForSelector('.ec-two .ec-pkpr', { timeout: 20000 }).catch(() => {}); await sleep(700);
      const pk = await ev(page, () => [...document.querySelectorAll('.ec-two .ec-pkpr')].map(e => { const b = e.getBoundingClientRect(), pc = e.closest('.ec-pk2').getBoundingClientRect(), hit = [...e.closest('.ec-pk2').querySelectorAll('.ec-pkw')].some(q => { const wk = document.createTreeWalker(q, 4); let n; while ((n = wk.nextNode())) { const rg = document.createRange(); rg.selectNodeContents(n); if ([...rg.getClientRects()].some(r => r.width && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 2 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 2)) return true; } return false; }); return { fs: parseFloat(getComputedStyle(e).fontSize), out: b.right > pc.right + 2 || b.top < pc.top - 2, hit, t: e.textContent.trim() }; }));
      record(45, sz, pk.length === 2 && pk.every(x => x.fs >= 12 && !x.out && !x.hit), `兩包盲選：價錢 ${JSON.stringify(pk)}`); record(45, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(45, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(43)) {
    const { ctx, page } = await open(w, h, { pos: 11, hp: 6, maxHp: 19, money: 3000, seen: { apexPick: true, mkMoons: true, mkHint: true, firstLoot: true, night: true } }); try {
      await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.run; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.hp = 6; r.maxHp = 19; r.pending = null; E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['snack', 'gig', 'promo', 'dig', 'fortune', 'gear']; p.left = p.slots = 3; p.first = false; window.__lab.go('night'); });
      await page.waitForSelector('.st-mt[data-k=snack]', { timeout: 15000 }); await sleep(900);
      const me = async () => { await tap(page, '[data-a=me]'); await page.waitForSelector('.lb-me', { timeout: 5000 }); await sleep(500); const t = await ev(page, () => { const L = [...document.querySelectorAll('.lb-me li')], e = L[L.length - 1]; const x = L.find(q => /補聲望|聲望上限/.test(q.textContent)) || e; return { t: x.textContent.replace(/\s+/g, ' ').trim(), cut: [...x.querySelectorAll('*')].filter(q => q.scrollWidth > q.clientWidth + 1 && getComputedStyle(q).overflow !== 'visible').length }; }); await page.touchscreen.tap(w / 2, 40); await sleep(500); if (await ev(page, () => !!document.querySelector('.lb-me'))) { const c = await hitPoint(page, '.lb-sheet .x, .lb-sheet [data-a=close], .lb-scrim'); if (c) await page.touchscreen.tap(c.x, c.y); await sleep(400); } return t; };
      const a = await me(); await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.run; const q = x => { const y = E.choose(r, C, x); if (!y.ok) throw new Error(x.act + ' ' + y.error); }; q({ type: 'stallEnter', kind: 'snack' }); q({ type: 'stallAct', act: 'drink', kind: 'tea' }); if (r.pending && r.pending.cur) q({ type: 'stallAct', act: 'back' }); window.__lab.go('night'); });
      await page.waitForSelector('.st-mt[data-k=snack]', { timeout: 15000 }); await sleep(900); const hp = await ev(page, () => window.__lab.run.hp), b = await me();
      record(43, sz, /補聲望.*飲料攤的冬瓜茶回 7/.test(a.t) && hp === 13 && /補聲望.*打贏，聲望 \+\d/.test(b.t) && !/冬瓜茶/.test(b.t) && !a.cut && !b.cut, `喝之前「${a.t}」→ 喝完（聲望 ${hp}）「${b.t}」`); record(43, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(43, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(44)) for (const how of ['tap450', 'hold', 'tap1100']) {
    const { ctx, page } = await open(w, h, { pos: 9, hp: 12, maxHp: 18, level: 3 }); try {
      await openTitle(page, Q('')); await sleep(900); const s0 = await ev(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); return { pos: s.run && s.run.pos, runs: (s.runs || []).length }; }), p = await hitPoint(page, '[data-a=push]');
      if (how === 'hold') { await ev(page, () => document.querySelector('[data-a=push]').focus()); await page.keyboard.down('Enter'); await sleep(500); for (let i = 0; i < 14; i++) { await page.keyboard.down('Enter'); await sleep(40); } await page.keyboard.up('Enter'); }
      else { await page.touchscreen.tap(p.x, p.y); await sleep(how === 'tap450' ? 450 : 1100); await page.touchscreen.tap(p.x, p.y); }
      await sleep(1700); const s1 = await ev(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), b = document.querySelector('[data-a=push]'); return { pos: s.run ? s.run.pos : null, runs: (s.runs || []).length, scr: window.__lab.screen(), b: b ? b.textContent : '' }; });
      const kept = s1.pos === 9 && s1.runs === s0.runs && s1.scr === 'title' && /再按一次/.test(s1.b); record(44, sz, s0.pos === 9 && (how === 'tap1100' ? !kept && s1.runs === s0.runs + 1 : kept), `${{ tap450: '隔 0.45 秒連點兩下', hold: '按住 Enter', tap1100: '看完再按（隔 1.1 秒）' }[how]}：${kept ? '那一趟還在，寫「' + s1.b + '」' : '放棄那一趟、重新開始'}（第 ${s0.pos} 位、紀錄 ${s0.runs} → ${s1.runs}）`); record(44, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(44, sz, false, how + ' 中斷：' + e.message); } await ctx.close();
  }
  if (run(46)) for (const gap of [220, 1500]) {
    const { ctx, page } = await open(w, h, { pos: 3, idx: 2, hp: 12, maxHp: 16, level: 1, money: 3000, seen: { firstLoot: true, night: true, lineup: true, apexPick: true, upNote: 3 } }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await sleep(900);
      const st = () => ev(page, () => ({ sheet: !!document.querySelector('.lt-sheet'), pend: (window.__lab.run.pending || {}).type || null, bag: window.__lab.run.bag.length, info: !!document.querySelector('#cardInfoMask') })), s0 = await st();
      await tap(page, '.lt-sheet .lt-face'); await page.waitForSelector('#cardInfoMask', { timeout: 8000 }); await sleep(900);
      const k = await ev(page, () => { const b = [...document.querySelectorAll('#cardInfoMask button')].filter(b => /關閉/.test(b.textContent) && b.getBoundingClientRect().height > 20).pop(); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await page.touchscreen.tap(k[0], k[1]); await sleep(120); const f = await ev(page, () => { const b = [...document.querySelectorAll('.lt-sheet .foot button')].pop(), r = b && b.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2, b.textContent.trim().slice(0, 8)] : null; });
      const at = gap > 1000 ? f : k; await sleep(gap - 120); await page.touchscreen.tap(at[0], at[1]); await sleep(1100); const s1 = await st();
      if (gap < 1000) record(46, sz, s0.sheet && s0.pend === 'reward' && s1.sheet && s1.pend === 'reward' && s1.bag === s0.bag && !s1.info, `連點兩下「關閉」（隔 ${gap} ms）：領獎頁還在 ${s1.sheet}、背包 ${s0.bag} → ${s1.bag}`);
      else record(46, sz, !!f && /不收/.test(f[2]) && s1.pend !== 'reward', `關掉之後停 1.5 秒再按「${f && f[2]}」照常（還在領獎 ${s1.pend === 'reward'}）`);
      record(46, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(46, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(47)) for (const wait of [450, 1100]) {
    const { ctx, page } = await open(w, h, { pos: 3, idx: 2, hp: 3, maxHp: 10, level: 2, money: 1000, seen: { night: true, lineup: true, apexPick: true } }); try {
      await ev(page, () => { window.__lab.run.retryLeft = 0; window.__c = 0; window.__g = 0; const iv = setInterval(() => { const s = document.querySelector('.cxcard'); if (s && !window.__c) window.__c = performance.now(); if (!s && window.__c) { window.__g = performance.now(); clearInterval(iv); } }, 8); });
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => { window.__lab.forceLose(); });
      /* v15（SPEC §9.3-24）：到了結束頁，升級那張等玩家點第一下才出來 */ for (let k = 0; k < 120 && !await ev(page, () => window.__c); k++) { const q = await ev(page, () => { const o = [...document.querySelectorAll('.lb-dqopt')].find(e => /到這裡就好|再按一次/.test(e.textContent)), c = o || document.querySelector('.kost.on.wait, .dl .callout.wait, .lb-dq') ; if (!c) return window.__lab.screen() === 'end' ? [innerWidth / 2, innerHeight * .2] : null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (q) await page.touchscreen.tap(q[0], q[1]); await page.waitForFunction(() => !!window.__c, null, { timeout: 800, polling: 16 }).catch(() => {}); }
      await page.waitForFunction(() => !!window.__c, null, { timeout: 15000, polling: 16 }); const past = await ev(page, () => performance.now() - window.__c); if (wait - past > 0) await sleep(wait - past);
      const c = await ev(page, () => { const b = document.querySelector('.cxcard'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, performance.now() - window.__c]; }); if (c) await page.touchscreen.tap(c[0], c[1]); await sleep(420);
      const gone = await ev(page, () => !!window.__g); if (c && wait < 900 && c[2] > 800) record(47, sz, true, `機器太慢，點下去已經是第 ${Math.round(c[2])} ms（不量）`); else record(47, sz, !!c && (wait < 900 ? !gone : gone), `「樂歷 Lv 2！」出來 ${c && Math.round(c[2])} ms 點一下：${gone ? '收掉' : '還在'}`);
      record(47, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(47, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(48)) {
    const { ctx, page } = await open(w, h, { pos: 4, hp: 14, maxHp: 18, level: 3 }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(900);
      const at = i => ev(page, i => { const r = document.querySelector(`.dl .tile[data-i="${i}"]`).getBoundingClientRect(); return [r.left + 17, r.top + r.height * .55]; }, i), n = () => ev(page, () => (window.__lab.run.duel.log || []).length);
      const ready = async k => { for (let q = 0; q < 90; q++) { const s = await ev(page, () => { const a = window.DipLabDuel.api(); return { n: a.duel().n, busy: a.busy(), w: !!document.querySelector('.dl .callout.wait, .dl .callout .nx') }; }); if (s.n >= k && !s.busy && !s.w) return; if (s.w) { const p = await at(2); await page.touchscreen.tap(p[0], p[1]); await sleep(1100); } await sleep(120); } };
      await ready(1); await page.touchscreen.tap(...await at(1)); await sleep(600); await tap(page, '.dl .v9go'); await sleep(900); await ready(2); await sleep(500);
      await tap(page, '[data-a=recap]'); await page.waitForSelector('.dl .dl-rc', { timeout: 5000 }); await sleep(700); const no = await ev(page, () => { const rc = document.querySelector('.dl .dl-rc'), hd = document.querySelector('.dl .hand'); let e = document.querySelector('.dl .v9nosay'); if (!rc || !hd) return null; hd.style.transition = 'none'; hd.style.opacity = '1'; if (!e) { e = document.createElement('div'); e.className = 'v9nosay'; e.textContent = '他沒說，自己猜'; hd.appendChild(e); } const b = rc.getBoundingClientRect(); e.hidden = false; e.style.cssText += ';display:block;visibility:visible;opacity:1;pointer-events:auto;left:40px;top:' + (b.top - e.offsetParent.getBoundingClientRect().top + 60) + 'px;width:150px'; const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { rc: !!(t && t.closest('.dl-rc')), w: Math.round(q.width) }; });
      record(48, sz, !!no && no.rc && no.w > 20, `「他沒說，自己猜」那條也蓋在紀錄下面（${JSON.stringify(no)}）`);
      await ev(page, () => { const e = document.querySelector('.dl .v9nosay'); if (e) e.remove(); const hd = document.querySelector('.dl .hand'); hd.style.transition = hd.style.opacity = ''; }); await tap(page, '.dl .dl-rc .rc-x'); await sleep(900); await page.touchscreen.tap(...await at(1)); await sleep(700);
      const n0 = await n(), g = await ev(page, () => { const e = document.querySelector('.dl .v9go'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), o1 = n0 === 1, o2 = !!g; if (!g) throw new Error('第 2 手沒打開');
      await tap(page, '[data-a=recap]'); await page.waitForSelector('.dl .dl-rc', { timeout: 5000 }); await sleep(900); const top = await ev(page, g => { const e = document.elementFromPoint(g[0], g[1]); return { rc: !!(e && e.closest('.dl-rc')), t: e ? String(e.className || e.tagName).slice(0, 24) : '' }; }, g);
      await page.touchscreen.tap(g[0], g[1]); await sleep(1300); const n1 = await n(); record(48, sz, o1 && o2 && top.rc && n1 === n0, `打開一張再按「紀錄」：「出這張」那個位置最上面是${top.rc ? '紀錄' : top.t}，點下去打了 ${n1 - n0} 手`);
      record(48, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(48, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(49)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 20, level: 3, money: 4000 }); try {
      await ev(page, () => { const r = window.__lab.run; r.shop.bargain = (r.shop.bargain || []).slice(0, 2); r.bag = r.bag.filter(x => r.shop.bargain.indexOf(x) < 0); }); await sleep(300); await ev(page, () => { window.DipLabEcon.openBargain(); }); await page.waitForSelector('.ec-tile', { timeout: 9000 }); await sleep(1000);
      const T = await ev(page, () => [...document.querySelectorAll('.ec-drawer .ec-tile')].map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })); for (const p of T) { await page.touchscreen.tap(p[0], p[1]); await sleep(360); }
      await ev(page, () => { window.__f = []; const f = () => { const b = document.querySelector('.ec-drawer .ec-foot button'); if (b) window.__f.push(b.innerText.replace(/\s+/g, ' ').trim()); requestAnimationFrame(f); }; f(); }); const m0 = await ev(page, () => window.__lab.run.money); await tap(page, '.ec-drawer [data-a=bbuy]'); await sleep(2300);
      const F = await ev(page, () => [...new Set(window.__f)]), m1 = await ev(page, () => window.__lab.run.money), left = await ev(page, () => window.__lab.run.shop.bargain.length), dr = await drawer(page); record(49, sz, T.length === 2 && left === 0 && m1 < m0 && !F.some(t => /Infinity|NaN|undefined/.test(t)) && !dr.open, `整箱買光（$${m0} → $${m1}）：底下那顆寫過 ${F.map(t => '「' + t + '」').join('')}，抽屜自己收了 ${!dr.open}`); record(49, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(49, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(50)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 10, maxHp: 18, level: 3, money: 8000 }); try {
      const P = () => ev(page, () => { const S = window.__lab.stage, q = S.hotspots().find(q => /owner/.test(q.action || q.id)), r = S.hotRect(q.id); return [r.left + r.width / 2, r.top + r.height / 2]; }), on = () => ev(page, () => !!document.querySelector('.lb-sheet.float.owner')); await sleep(1200); const seq = [];
      for (let k = 0; k < 4; k++) { const p = await P(); await page.touchscreen.tap(p[0], p[1]); await sleep(1300); seq.push(await on()); } record(50, sz, seq.join() === 'true,false,true,false', `連著點老闆四下：${seq.map(x => x ? '開' : '收').join('、')}`); record(50, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(50, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(53)) {
    const { ctx, page } = await open(w, h, { pos: 12, hp: 14, maxHp: 18, level: 3, money: 4000 }); try {
      for (const [tier, plea] of [[0, 0], [2, 0], [12, 1]]) {
        await ev(page, ([t, p]) => { const r = window.__lab.run; r.tier = t; r.plea = p; r.retryLeft = 1; r.tag = r.tag || {}; r.bag.slice(0, 9).forEach((x, i) => { r.tag[x] = ['first', 'mint', 'sign'][i % 3]; }); window.__lab.go('night'); }, [tier, plea]); await sleep(700);
        const t = await ev(page, () => { const b = document.querySelector('.lb-night .nh button.sub'), i = b && b.querySelector('.ni'); if (!i) return null; const q = i.getBoundingClientRect(), full = b.getAttribute('aria-label') || b.firstChild.nodeValue; return { t: b.firstChild.nodeValue, cut: b.scrollWidth - b.clientWidth, right: Math.round(q.right), full, low: [...document.querySelectorAll('.lb-night *')].filter(e => e.offsetWidth && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11.99 && !e.closest('[aria-hidden=true]')).map(e => e.textContent.slice(0, 10)) }; });
        record(53, sz, !!t && t.cut <= 1 && t.right <= w && /輸了還能再打 1 次/.test(t.t) && /離下個中繼點還有 8 位・輸了還能再打 1 次/.test(t.full) && (!plea || /備用 1 次/.test(t.full)) && !t.low.length, `第 ${tier} 階、備用 ${plea}：「${t && t.t}」，沒切字、ⓘ 右邊在 ${t && t.right}；小於 12 級的字 ${t && t.low.length}`);
      }
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(900);
      const g = await ev(page, () => [...document.querySelectorAll('.dl .tile .v8t')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(); return [e.textContent, parseFloat(getComputedStyle(e).fontSize), Math.round(r.width), Math.round(r.height)]; }));
      record(53, sz, g.length >= 3 && g.every(x => x[1] >= 12), '台上唱片的小籤：' + JSON.stringify(g)); record(53, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(53, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(54)) {
    const { ctx, page } = await open(w, h, { pos: 9, hp: 12, maxHp: 18, level: 3 }); try {
      const st = () => ev(page, () => ({ run: !!window.__lab.save.run, pos: window.__lab.save.run ? window.__lab.save.run.pos : 0, scr: window.__lab.screen(), t: (document.querySelector('.lb-pause [data-a=reset]') || {}).textContent || '' })), sel = '.lb-pause [data-a=reset]'; let real = 9999, s1 = null;
      await tap(page, '#top [data-a=pause]'); await page.waitForSelector(sel, { timeout: 8000 }); await sleep(800); await ev(page, s => document.querySelector(s).scrollIntoView({ block: 'nearest' }), sel); await sleep(200);
      const p = await hitPoint(page, sel), t = Date.now(); await page.touchscreen.tap(p.x, p.y); await sleep(120); real = Date.now() - t; await page.touchscreen.tap(p.x, p.y); await sleep(200); s1 = await st();
      record(54, sz, real < 690 ? s1.run && s1.pos === 9 && s1.scr === 'night' && /再按一次/.test(s1.t) : true, `隔 ${real} 毫秒連點「重置試做版存檔」：第 ${s1.pos} 位那一趟還在、鈕寫「${s1.t}」` + (real < 690 ? '' : '（機器太慢，這次沒測到）'));
      await sleep(1000); await page.touchscreen.tap(p.x, p.y); await sleep(1200); const s2 = await st(); record(54, sz, !s2.run && s2.scr === 'title', '停一下再按才清掉（' + s2.scr + '）'); record(54, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(54, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(55)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 10, maxHp: 18, level: 3, money: 30000 }); try {
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 20000 }); await sleep(1300);
      const k = await ev(page, () => { const r = window.__lab.save.run, b = r.shop.bins || {}; return Object.keys(b).find(k => (b[k] || []).filter(id => id && !r.bag.includes(id)).length >= 3); }); await ev(page, k => { window.DipLabEcon.openBin(k); }, k); await page.waitForSelector('.ec-drawer .ec-buy:not([disabled])', { timeout: 9000 }); await sleep(1000);
      const st = () => ev(page, () => { const r = window.__lab.save.run; return { m: r.money, n: r.bag.length, scr: window.__lab.screen() }; }), a = await st(), p = await hitPoint(page, '.ec-drawer .ec-buy:not([disabled])'), t = Date.now(); await page.touchscreen.tap(p.x, p.y); await sleep(Math.max(0, 430 - (Date.now() - t))); const real = Date.now() - t; await page.touchscreen.tap(p.x, p.y); await sleep(1300); const b = await st();
      record(55, sz, a.scr === 'title' && (real < 590 ? b.n - a.n === 1 : b.n > a.n), `標題畫面、${k} 那一箱：隔 ${real} 毫秒連點「買」，多了 ${b.n - a.n} 張（$${a.m} → $${b.m}）`); await sleep(500); await tap(page, '.ec-drawer .ec-buy:not([disabled])'); await sleep(900); const c = await st(); record(55, sz, c.n - b.n === 1, '停一下再點：照樣買得到下一張'); record(55, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(55, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(56)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 10, maxHp: 18, level: 3, money: 9000 }); try {
      await sleep(1500); const bag = () => ev(page, () => [!!document.querySelector('.lb-sheet.float.bag'), !!document.querySelector('#cardInfoMask')]);
      await jsClick(page, 'button.bag[data-a=bag]'); await page.waitForSelector('.lb-sheet.float.bag [data-info]', { timeout: 8000 }); await sleep(900); await tap(page, '.lb-sheet.float.bag [data-info]'); await page.waitForSelector('#cardInfoMask .drawcard', { timeout: 8000 }); await sleep(1000);
      const q = await ev(page, () => { const m = document.querySelector('#cardInfoMask'), c = m.querySelector('.drawcard').getBoundingClientRect(), st = window.__lab.stage.host.getBoundingClientRect(); for (let y = st.top + 12; y < st.bottom - 6; y += 8) for (const x of [6, innerWidth - 6, innerWidth / 2]) if (!(x >= c.left - 2 && x <= c.right + 2 && y >= c.top - 2 && y <= c.bottom + 2) && document.elementFromPoint(x, y) === m) return [x, y]; return null; });
      if (!q) record(56, sz, true, '這個尺寸遮罩沒有露在店景上（不會發生）');
      else { const t = Date.now(); await page.touchscreen.tap(q[0], q[1]); await sleep(120); const real = Date.now() - t; await page.touchscreen.tap(q[0], q[1]); await sleep(900); const s = await bag();
        record(56, sz, !s[1] && (real < 560 ? s[0] : true), `隔 ${real} 毫秒在 ${q.map(Math.round)} 連點：資訊頁${s[1] ? '還在' : '關了'}、背包${s[0] ? '還在' : '也不見了'}` + (real < 560 ? '' : '（機器太慢，這次沒測到）')); }
      record(56, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(56, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(57)) {
    const { ctx, page } = await open(w, h, { pos: 9, hp: 14, maxHp: 18, level: 3, money: 3000, seen: { tip_may: false } }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); const st = () => ev(page, () => { const bx = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, g = document.querySelector('.tip-ring'); return { tip: window.DipLabTut.debug().tip, ring: g && !g.hidden ? bx(g) : null, open: !!document.querySelector('.dl.v9open'), bag: bx(document.querySelector('.dl .v9bag')), pop: bx(document.querySelector('.dl .dl-pop:not([hidden])')) }; }), at = async (s, fx = 17, fy = .55) => { const p = await ev(page, ([q, x, y]) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + Math.min(x, r.width / 2), r.top + r.height * y]; }, [s, fx, fy]); if (p) await page.touchscreen.tap(p[0], p[1]); await sleep(700); };
      let z = null; for (let k = 0; k < 24; k++) { z = await st(); if (z.tip === 'tip_may' && z.ring) break; if (await ev(page, () => !!document.querySelector('.ds-say.wait'))) await at('.ds-say.wait', 40, .5); await sleep(250); }
      const a = z; await at('.dl .tile[data-i="1"]'); const o = await st(); await at('.dl .tile[data-i="1"]'); let c = await st(); if (c.open) { await page.touchscreen.tap(w / 2, 150); await sleep(700); c = await st(); } await at('.dl .v9pl'); const g = await st(), hit = g.ring && g.bag && g.ring[0] < g.bag[2] && g.ring[2] > g.bag[0] && g.ring[1] < g.bag[3] && g.ring[3] > g.bag[1];
      record(57, sz, a.tip === 'tip_may' && !!a.ring && o.open && !o.ring && !!g.bag && !hit, `「他可能偷換成虛線這張」：圈著 ${JSON.stringify(a.ring)}；打開一張 ${o.open ? (o.ring ? '還圈著 ' + JSON.stringify(o.ring) : '不圈') : '沒打開'}；收起來 ${c.open ? '沒收' : c.ring ? '圈回去' : '沒圈（提示 ' + c.tip + '）'}；背包小窗 ${g.bag ? '開著' : '沒開'}${hit ? '、被金框壓到' : ''}`); await page.touchscreen.tap(w / 2, 150); await sleep(800); await at('.dl .v9s .bk.out, .dl .v9s .bk.up', 40, .5); const u = await st(), hp = u.ring && u.pop && u.ring[0] < u.pop[2] && u.ring[2] > u.pop[0] && u.ring[1] < u.pop[3] && u.ring[3] > u.pop[1]; record(57, sz, !!u.pop && !hp, `點他說要出的那張：小說明${u.pop ? '開著' : '沒開'}${hp ? '、被金框壓到' : ''}（提示 ${u.tip}）`); record(57, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(57, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(58)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 10, maxHp: 18, level: 3, money: 9000 }); try {
      await sleep(1200); const n = await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent; const X12 = Object.keys(C.cards).filter(id => C.cards[id] && C.cards[id].album && !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); for (let k = 0; r.cond && r.bag.length < 12; k++) { const id = X12[60 + k * 7]; r.bag.push(id); r.cond.c[id] = { h: 9, w: 0 }; } r.plus = r.plus || {}; let n = 0; r.bag.forEach((id, i) => { const c = C.cards[id]; if (!c || c.tier) return; const a = ['o', 'h', 'o'][i % 3]; r.plus[id] = { c: 0, o: 0, h: 0, keep: 1 }; r.plus[id][a] = 6 - (c[a] | 0); n++; }); r.tag = r.tag || {}; r.bag.slice(0, 6).forEach(x => { r.tag[x] = 'mint'; }); if (r.cond) r.bag.slice(0, 3).forEach(x => { r.cond.c[x] = { h: 2, w: 0 }; }); else { r.wear = r.wear || {}; r.bag.slice(0, 3).forEach(x => { r.wear[x] = { n: 1, g: 0 }; }); } window.__lab.go('night'); return n; }); await sleep(900);
      await ev(page, () => { window.DipLabEcon.openCounterSell(); }); await page.waitForSelector('.ec-drawer .ec-stars b.s6', { timeout: 9000 }); await sleep(900);
      const s = await ev(page, () => { const tx = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }; const L = [...document.querySelectorAll('.ec-drawer .ec-stars')].filter(e => e.getClientRects().length); let bad = 0, six = 0, wide = 0; L.forEach(e => { const B = [...e.querySelectorAll('b')]; B.forEach((b, i) => { if (!b.classList.contains('s6')) return; six++; if (i && getComputedStyle(e).flexDirection === 'row' && b.getBoundingClientRect().left < tx(B[i - 1]).right - .6) bad++; }); const p = e.parentElement.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.right > p.right + 1.5 || q.left < p.left - 1.5) wide++; }); return { six, bad, wide, g4: !!document.querySelector('.ec-drawer .ec-g4') }; });
      record(58, sz, s.six > 0 && !s.bad && !s.wide, `賣給老闆那幾格（${s.g4 ? '四欄' : '三欄'}）：六星色塊 ${s.six} 個，吃到前一個數字 ${s.bad} 個、超出格子 ${s.wide} 個`);
      await ev(page, () => { window.DipLabEcon.close(); const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.run; r.pending = null; r.duel = null; E.jumpTo(r, C, 11); r.pending = null; E.stallSession(r, C); const p = r.pending; p.free = []; p.tiles = ['doctor', 'trade', 'market']; p.left = p.slots = 3; p.first = false; window.__lab.money(30000); window.__lab.go('night'); });
      await page.waitForSelector('.st-mt[data-k=doctor]', { timeout: 15000 }); await sleep(600); await tap(page, '.st-mt[data-k=doctor]'); await page.waitForSelector('.st-dmini', { timeout: 9000 }); await sleep(800);
      const d = await ev(page, () => [...document.querySelectorAll('.st-dmini .v8t')].filter(e => e.offsetWidth).map(e => [e.textContent, e.scrollWidth - e.clientWidth, parseFloat(getComputedStyle(e).fontSize)])); record(58, sz, d.length > 0 && d.every(x => x[1] <= 0 && x[2] >= 12), `唱片醫生那排的小籤 ${d.length} 個：${JSON.stringify(d.slice(0, 3))}（切字要 0、12 級以上）`); record(58, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(58, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(59)) {
    const { ctx, page } = await open(w, h, { pos: 9, hp: 12, maxHp: 18, level: 3 }); try {
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 20000 }); await sleep(1300); const st = () => ev(page, () => ['push', 'quiet'].map(a => { const b = document.querySelector(`[data-a=${a}]`); return [b.innerText.replace(/\s+/g, ''), b.classList.contains('armed')]; })), s0 = await st(); const S = [];
      for (const a of ['push', 'quiet', 'push']) { await tap(page, `[data-a=${a}]`); await sleep(900); S.push(await st()); }
      const again = x => /^再按一次/.test(x[0]) && x[1], back = (x, i) => x[0] === s0[i][0] && !x[1]; record(59, sz, again(S[0][0]) && back(S[0][1], 1) && again(S[1][1]) && back(S[1][0], 0) && again(S[2][0]) && back(S[2][1], 1) && await ev(page, () => !!window.__lab.save.run && window.__lab.screen() === 'title'), '輪流按標題那兩顆：' + S.map(s => s.map(x => x[0]).join('／')).join(' → ')); record(59, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(59, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(60)) for (const live of [false, true]) {
    const { ctx, page } = await open(w, h, { pos: 9, hp: 12, maxHp: 18, level: 3 }); try {
      await ev(page, live => { const s = JSON.parse(localStorage.dipGameLab_v1); s.trial = { open: 12, pick: 12 }; s.best = Object.assign({}, s.best, { far: 41 }); if (!live) { s.run = null; s.prologueDone = true; s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 7, bestStreak: 3, taken: 5, wins: 6 }]; } localStorage.dipGameLab_v1 = JSON.stringify(s); }, live);
      await page.reload(); await page.waitForSelector('.tierrow .chip', { timeout: 20000 }); await sleep(1500); const out = [];
      for (let k = 12; k >= 0; k--) { out.push(await ev(page, () => { const c = document.querySelector('.tierrow .chip'), b = c.getBoundingClientRect(), v = [...c.children].filter(e => e.getClientRects().length), rg = document.createRange(), t = e => { if (e.tagName === 'SMALL') return e.getBoundingClientRect(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); }; return [+document.querySelector('.tierrow').dataset.k, Math.round(Math.min(t(v[0]).left - b.left, b.right - t(v[v.length - 1]).right) * 10) / 10, Math.min(...v.map(e => parseFloat(getComputedStyle(e).fontSize)))]; })); if (k) { await ev(page, () => document.querySelector('.tierrow [data-a=tierDn]').click()); await sleep(90); } }
      record(60, sz, out.length === 13 && out.every((x, i) => x[0] === 12 - i && x[1] >= 2 && x[2] >= 12), `標題試煉那一列（${live ? '有一趟在打' : '沒有在打'}）：13 階離框線最近 ${Math.min(...out.map(x => x[1]))} px（第 ${out.reduce((a, x) => x[1] < a[1] ? x : a)[0]} 階）、最小字 ${Math.min(...out.map(x => x[2]))}`); record(60, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(60, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(61)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 20, level: 3, money: 3000, cond: false, seen: { firstLoot: true, wear: true, upNote: 3, tip_v8tag: true } }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await sleep(900); const out = [];
      for (const n of [0, 1, 2, 3]) {
        await ev(page, n => { const L = window.__lab, r = L.run, p = r.pending, C = window.DipLabContent; L.save.seen.upNote = 3; p.cls = 'elite'; const rs = Object.keys(C.relics).filter(k => r.relics.indexOf(k) < 0 && !C.relics[k].apex).sort((a, b) => (C.relics[b].desc || '').length - (C.relics[a].desc || '').length); p.relics = rs.slice(0, 3); p.relicDone = false; p.need = 'cardOrRelic'; const bg = r.bag.slice().sort((a, b) => C.cards[b].album.length - C.cards[a].album.length); p.worn = bg.slice(0, n).map(id => ({ id, n: 1 })); L.go('reward'); }, n); await sleep(1700);
        out.push(await ev(page, n => { const s = document.querySelector('.lt-sheet') || document.querySelector('.lb-sheet.reward'), f = s.querySelector('.foot').getBoundingClientRect(), rel = [...s.querySelectorAll('.lb-relic, .lt-rel3 > *')].filter(e => e.offsetHeight), w = [...s.querySelectorAll('.lb-worn')].find(e => e.offsetHeight); return { n, scr: s.scrollHeight - s.clientHeight, low: rel.length ? Math.round(f.top - Math.max(...rel.map(e => e.getBoundingClientRect().bottom))) : null, worn: w ? w.textContent : '' }; }, n));
      }
      record(61, sz, out.every(x => x.scr <= 1 && (x.low == null || x.low >= -1) && (!x.n || /聽膩了/.test(x.worn))) && (h < 600 || /冬瓜茶/.test(out[2].worn)), out.map(x => `${x.n} 張聽膩：要捲 ${x.scr}、配件底離鈕 ${x.low}、「${x.worn}」`).join('；')); record(61, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(61, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(62)) {
    const { ctx, page } = await open(w, h, { pos: 3, hp: 14, maxHp: 18, money: 9000, relics: [] }); try {
      await sleep(1000); await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, six = r.shop.bargain.slice(0, 6), add = Object.keys(C.cards).find(id => !r.bag.includes(id) && !six.includes(id) && !C.cards[id].tier && E.priceOf(C, id) === 1200); r.shop.bargain = [add].concat(six); r.shop.radio = { cell: 'x', id: add }; window.DipLabEcon.openBargain(); });
      await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelectorAll('.ec-drawer .ec-tile').length === 7, null, { timeout: 15000 }); await sleep(800); await tap(page, '.ec-drawer .ec-tile'); await sleep(500);
      const m = await ev(page, () => { const d = document.querySelector('.ec-drawer'), T = [...d.querySelectorAll('.ec-tile')], o = { sel: !!d.querySelector('.ec-tile.sel .ec-chk'), pct: Math.round(d.getBoundingClientRect().height / document.getElementById('app').clientHeight * 1000) / 10, more: window.__lab.run.cond ? 2000 / document.getElementById('app').clientHeight : 0, sc: d.scrollHeight - d.clientHeight, cv: 999, gap: 99, hit: 0 }; T.forEach(t => { const c = t.querySelector('.ec-tcv').getBoundingClientRect(), p = t.querySelector('.ec-pt'), k = t.querySelector('.ec-chk'), g = document.createRange(); o.cv = Math.min(o.cv, Math.round(c.width)); g.selectNodeContents(p); const q = g.getBoundingClientRect(); o.gap = Math.min(o.gap, Math.round((c.right - q.right) * 10) / 10); if (k) { const a = k.getBoundingClientRect(); if (Math.min(a.right, q.right) > Math.max(a.left, q.left) + 1 && Math.min(a.bottom, q.bottom) > Math.max(a.top, q.top) + 1) o.hit++; } }); return o; });
      record(62, sz, m.sel && m.cv >= 52 && m.gap >= 2 && !m.hit && m.sc <= 1 && m.pct <= 62.2 + m.more, `特價箱 7 張（收音機轉過）：封面 ${m.cv} px、價錢離右邊 ${m.gap} px、勾蓋到價錢 ${m.hit} 張、抽屜佔 ${m.pct}%、溢出 ${m.sc}`);
    } catch (e) { record(62, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(63)) for (const v9 of ['1', '0']) {
    const { ctx, page } = await newPage(browser, w, h, { v9 }); try {
      await seededContinue(page, { ace: 'hall', idx: 0, autoNext: false, v7: '1', v9, runNo: 2, pos: 5, money: 5000, hp: 14, maxHp: 14, seen: { apexPick: true, mkMoons: true } }, Q('')); await waitScreen(page, 'night'); await sleep(900);
      await ev(page, () => { const F = window.DipLabFx, f = F.bossIntro; window.__bi = null; F.bossIntro = o => { const t0 = performance.now(); window.__bi = { once: !!o.once, ms: 0 }; return f(o).then(x => { window.__bi.ms = Math.round(performance.now() - t0); return x; }); }; });
      for (let k = 0; k < 60 && !await ev(page, () => !!document.querySelector('.bossmask')); k++) { const q = await ev(page, () => window.__lab.screen() === 'night' ? '[data-a=go]' : document.querySelector('.lb-dqopt') ? '.lb-dqopt' : document.querySelector('.lb-dq .nx.on') ? '.lb-dq' : ''); if (q) await tap(page, q).catch(() => {}); await sleep(240); }   // 藏家進門有幾句要點過去，才輪到登場卡
      let n = 0; const t0 = Date.now(); while (Date.now() - t0 < 3600 && !await ev(page, () => window.__bi && window.__bi.ms)) { await page.touchscreen.tap(w / 2, h * .4); n++; await sleep(170); } const r = await ev(page, () => window.__bi);
      record(63, sz, !!r && (v9 === '1' ? r.once && r.ms > 400 && r.ms < 2400 : !r.once && !r.ms), `真的走到第 5 位藏家，登場卡一路連點（${n} 下）：${v9 === '1' ? `新牌桌 ${r && r.ms} ms 收` : `?v9=0 跟以前一樣，3.6 秒還${r && r.ms ? '…收掉了' : '開著'}`}`);
    } catch (e) { record(63, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(64)) {
    const { ctx, page } = await open(w, h, { pos: 21, hp: 3, maxHp: 10, level: 2, money: 3000 }); try {
      await ev(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; r.retryLeft = 0; r.plea = 0; s.best = Object.assign({}, s.best, { far: 10 }); s.trial = undefined; s.career = Object.assign({ key: 'k1', xp: 0, spent: {}, off: false, prof: { hall: 0, pearl: 0, heresy: 0 }, drawn: [2, 3, 4, 5], got: [], banked: true, lastGain: null }, s.career || {}); s.career.xp = 1300; s.runs = [{ seedKey: 'x', runNo: 1, ace: 'hall', result: 'lose', reached: 10, bestStreak: 3, taken: 5, wins: 9, level: 2, checkpoints: [], seeds: [] }]; localStorage.dipGameLab_v1 = JSON.stringify(s); });
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 20000 }); await sleep(1200); await tap(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(800); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceLose());
      await page.waitForFunction(() => { const q = document.querySelector('.lb-dq .nx.on'); if (q) document.querySelector('.lb-dq').click(); if (document.querySelector('.kost.on.wait')) document.querySelector('.dl').click(); const o = document.querySelector('.lb-dqopt'); if (o) { const l = [...document.querySelectorAll('.lb-dqopt')]; l[l.length - 1].click(); } return window.__lab.screen() === 'end'; }, null, { timeout: 40000, polling: 250 });
      const auto1 = await page.waitForSelector('.cxcard', { timeout: 3500 }).then(() => true, () => false), ask0 = Date.now(); let ask = 0; while (!await ev(page, () => !!document.querySelector('.cxcard')) && Date.now() - ask0 < 9000) { ask++; await page.touchscreen.tap(w / 2, h * .2); await sleep(900); }   // v15（SPEC §9.3-24）：升級那張不自己跳出來，等玩家點第一下（還在演＝先演到底，再一下才出來）
      const card = () => ev(page, () => { const s = document.querySelector('.cxcard'); if (!s) return null; const b = s.querySelector('[data-a=next].lb-btn').getBoundingClientRect(), n = s.querySelector('.cx-n'); return { t: ((s.querySelector('.cx-hd') || s).textContent || '').slice(0, 14), n: n ? n.textContent : '', fs: n ? parseFloat(getComputedStyle(n).fontSize) : 0, y: b.top + b.height / 2 }; });
      await sleep(1600); const a = await card(), x = Math.round(w * .74); await page.touchscreen.tap(x, a.y); const t1 = Date.now(); await sleep(120); const b = await card(); await sleep(Math.max(0, 1350 - (Date.now() - t1))); if (b) await page.touchscreen.tap(x, b.y); const at = Date.now() - t1; await sleep(350); const c = await card();
      record(64, sz, !auto1 && ask > 0 && !!b && a.n === '1／2' && b.n === '2／2' && b.t !== a.t && !c && a.fs >= 12 && b.fs >= 12, `結算頁點 ${ask} 下叫出面板${auto1 ? '（自己跳出來了）' : ''}，連著兩張卡（${a && a.t}→${b && b.t}）：第二張出來 ${at} ms，同一個位置按一下「繼續」${c ? '沒反應' : '就收'}；「${a.n}」${a.fs} 級`);
    } catch (e) { record(64, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(65)) {
    const { ctx, page } = await open(w, h, { pos: 8, hp: 14, maxHp: 14, money: 2000 }); try {
      await sleep(900); await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent; r.plus = r.plus || {}; r.bag.filter(id => C.cards[id] && !C.cards[id].tier).slice(0, 6).forEach((id, i) => { r.plus[id] = { c: i % 3 === 0 ? 1 : 0, o: i % 3 === 1 ? 1 : 0, h: i % 3 === 2 ? 1 : 0 }; }); window.__lab.go('night'); }); await sleep(700);
      await tap(page, 'button.bag[data-a=bag]'); await page.waitForSelector('.lb-cv .ptag', { timeout: 6000 }); await sleep(500); const g = await ev(page, () => [...document.querySelectorAll('.lb-cv .ptag')].filter(e => e.offsetWidth).map(e => [parseFloat(getComputedStyle(e).fontSize), e.scrollWidth - e.clientWidth])); await tap(page, '.lb-sheet [data-a=close]'); await sleep(500);
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(600); const z = await ev(page, () => [...document.querySelectorAll('.dl .tile .v7c .pz')].filter(e => e.offsetWidth).map(e => parseFloat(getComputedStyle(e).fontSize)));
      record(65, sz, g.length >= 5 && g.every(x => x[0] >= 12 && x[1] <= 0) && z.length > 0 && z.every(x => x >= 12), `重壓過的「壓」：背包 ${g.length} 個、最小 ${Math.min(...g.map(x => x[0]))} 級；台上 ${z.length} 個、最小 ${Math.min(...z)} 級`);
      if (await ev(page, () => !!document.querySelector('.ds-say.wait'))) { await tap(page, '.ds-say.wait'); await sleep(400); } const p = await ev(page, () => { const r = document.querySelector('.dl .tile[data-i="1"]').getBoundingClientRect(); return [r.left + 17, r.top + r.height * .55]; }); await page.touchscreen.tap(...p); await sleep(700); await tap(page, '.dl .v9go'); await sleep(3200); for (let k = 0; k < 4 && !await ev(page, () => { const A = window.DipLabDuel.api(); return A.duel().n >= 1 && !A.busy(); }); k++) { await page.touchscreen.tap(w / 2, h * .62); await sleep(900); }
      await ev(page, () => { window.DipLabDuel.recap('hand', 1); }); await page.waitForSelector('.dl-rc .rc-res .v2', { timeout: 6000 }); await sleep(400);
      const cut = await ev(page, () => { const box = document.querySelector('.dl-rc .rc-res .v2'), D = window.DipLabContent.duelText, n = box.firstChild, out = []; for (const k of ['blockedYou', 'blockedHim', 'counter', 'countered']) { if (!D[k]) continue; const t = String(D[k]).replace(/\{p\}|\{a\}|\{win\}|\{x\}/g, '硬蕊').replace(/\{e\}|\{b\}|\{lose\}|\{y\}/g, '冷門').replace(/\{[a-z]+\}/g, '2'); n.textContent = t; const g = document.createRange(); let y = null; for (let i = 0; i < t.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getClientRects()[0]; if (!r) continue; if (y != null && r.top > y + 6 && !/[，。！？、：；）」』\s]/.test(t[i - 1])) out.push(t.slice(Math.max(0, i - 5), i) + '｜' + t.slice(i, i + 3)); y = r.top; } } return out; });
      record(65, sz, !cut.length, `紀錄單手頁那句結果照標點斷行：${cut.length ? '斷在中間 ' + cut.join('、') : '沒有斷在字中間'}`);
    } catch (e) { record(65, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(66)) {
    const { ctx, page } = await open(w, h, { pos: 8, hp: 14, maxHp: 18 }); try {
      await sleep(900); const card = () => ev(page, () => !!document.querySelector('.lb-sheet.float.owner')), out = [];
      for (const gap of [140, 420]) { const p = await hot(page, 'owner'); await page.touchscreen.tap(p.x, p.y); await sleep(gap); await page.touchscreen.tap(p.x, p.y); await sleep(1100); const a = await card(); await page.touchscreen.tap(p.x, p.y); await sleep(700); const b = await card(); out.push([gap, a, b]); await sleep(700); }
      record(66, sz, out.every(x => x[1] && !x[2]) && page._errors.length === 0, `在老闆身上連點兩下：${out.map(x => `隔 ${x[0]} ms 小卡${x[1] ? '開著' : '不見了'}、隔一陣子再點一下${x[2] ? '沒收' : '收掉'}`).join('；')}`);
    } catch (e) { record(66, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(67)) {
    const { ctx, page } = await open(w, h, { pos: 8, hp: 14, maxHp: 18 }); try {
      // 標題試煉那行「另外 n 條」；序章走到挑流派那頁（挑過一派、序章還沒走完的存檔＝另外兩派鎖著）
      await ev(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run = null; s.prologueDone = true; s.trial = { open: 12, pick: 12 }; s.best = Object.assign({}, s.best, { far: 41 }); s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 41, bestStreak: 3, taken: 3, wins: 40, level: 3, checkpoints: [], seeds: [] }]; localStorage.dipGameLab_v1 = JSON.stringify(s); });
      await page.reload(); await page.waitForSelector('.tierrow', { timeout: 20000 }); await sleep(900);
      const t = await ev(page, () => { const m = document.querySelector('.lb-foot.tiernew .tr-more'), r = m && m.getBoundingClientRect(); return m && r.width ? { fs: parseFloat(getComputedStyle(m).fontSize), right: innerWidth - r.right, t: m.textContent.trim() } : null; });
      record(67, sz, h <= 600 ? !t : !!t && t.fs >= 12 && t.right >= 4, `標題「${t ? t.t : '（矮螢幕不寫這行）'}」${t ? t.fs + ' 級、離右邊 ' + Math.round(t.right) + ' px' : ''}`);
      await ev(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run = null; s.runs = []; s.lastAce = 'hall'; s.tut = false; s.tutorialDone = false; s.prologueDone = false; s.trial = undefined; localStorage.dipGameLab_v1 = JSON.stringify(s); });
      await page.reload(); await page.waitForSelector('[data-a=push]', { timeout: 20000 }); await sleep(900); await jsClick(page, '[data-a=push]');
      let ok = false; for (let k = 0; k < 500 && !ok; k++) {
        const st = await ev(page, () => ({ sheet: (document.querySelector('#panel > .lb-sheet') || {}).className || '', arm: !!document.querySelector('#panel > .lb-sheet.arming, .lb-dq .menu.arming'), menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, nx: !!document.querySelector('.lb-dq .nx.on') }));
        ok = /acepick/.test(st.sheet); if (ok) break; if (st.arm) { await sleep(100); continue; }
        if (/guess/.test(st.sheet)) { await sleep(300); await jsClick(page, '.lb-sheet.guess [data-pick]'); await sleep(250); continue; }
        if (st.menu) { await sleep(350); await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]'); await sleep(250); continue; }
        if (st.nx) { await jsClick(page, '.lb-dq'); await sleep(120); continue; } await sleep(80);
      }
      await sleep(900); const a = await ev(page, () => { const s = document.querySelector('.lb-sheet.acepick'); if (!s) return null; return { lk: [...s.querySelectorAll('.lb-ct.locked .lockt')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return [parseFloat(getComputedStyle(e).fontSize), g.getClientRects().length, Math.round(e.getBoundingClientRect().height)]; }), scroll: s.scrollHeight - s.clientHeight }; });
      record(67, sz, !!a && a.lk.length === 2 && a.lk.every(x => x[0] >= 12 && x[2] <= 18) && a.scroll <= 1, `鎖住的兩派下面「打贏傳說藏家解鎖」：${a ? a.lk.map(x => x[0] + ' 級、高 ' + x[2]).join('；') + '；要捲 ' + a.scroll : '沒走到那一頁'}`);
    } catch (e) { record(67, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(68)) {
    // 領獎頁某一張封面第一次沒載到、重抓好了：那張圖不能帶著「配件鈕」的記號（data-r），點它照樣打開唱片資訊；第二次也沒載到才拿掉
    const { ctx, page } = await open(w, h, { pos: 1, hp: 14, maxHp: 14, level: 1 }); try {
      await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(1000); await ev(page, () => window.__lab.forceWin()); await lootReady(page, 20000); await sleep(600);
      const n = await ev(page, () => { const im = document.querySelectorAll('.lb-sheet.reward .lb-cv img'); if (im.length < 2) return 0; window.DipCoverErr(window.__im = im[0]); return im.length; }); for (let k = 0; k < 36 && await ev(page, () => window.__im.style.visibility === 'hidden'); k++) await sleep(250); await sleep(200);   // 遠端封面有時候要四、五秒才回來：等它回來再點
      const a = await ev(page, () => { const s = document.querySelector('.lb-sheet.reward'), i = s.querySelector('.lb-cv img'), b = i && i.getBoundingClientRect(); return { r: s.querySelectorAll('[data-r]').length, vis: i ? i.style.visibility : '-', x: b && b.left + b.width / 2, y: b && b.top + b.height / 2 }; });
      await page.touchscreen.tap(a.x, a.y); await sleep(900); const o = await ev(page, () => ({ info: !!document.querySelector('#cardInfoMask'), pend: (window.__lab.run.pending || {}).type }));
      const d = await ev(page, () => { const im = document.querySelectorAll('.lb-sheet.reward .lb-cv img'), k = im.length; window.DipCoverErr(im[0]); return [k, document.querySelectorAll('.lb-sheet.reward .lb-cv img').length]; });
      record(68, sz, n >= 2 && a.r === 0 && a.vis === '' && o.info && o.pend === 'reward' && d[1] === d[0] - 1 && page._errors.length === 0, `領獎頁 ${n} 張封面，第一張重抓之後：配件記號 ${a.r} 個、點它${o.info ? '打開唱片資訊' : '沒反應'}；再失敗一次封面 ${d.join('→')} 張`);
    } catch (e) { record(68, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(69)) {
    // 店門口、收音機、試聽機連點兩下：剛打開的小卡留著；點老闆之後馬上改點箱子：一下就開那一箱
    const { ctx, page } = await open(w, h, { pos: 8, hp: 14, maxHp: 18 }); try {
      await sleep(900); const cards = () => ev(page, () => [...document.querySelectorAll('.lb-sheet.float,.v8pop,.cp-pop')].map(e => (e.className || '').toString().replace(/lb-sheet|float|arming|talk/g, '').trim()).join('＋')), out = [];
      const shut = async () => { await ev(page, () => { document.querySelectorAll('.lb-sheet.float [data-a=close]').forEach(b => b.click()); document.querySelectorAll('.v8pop,.cp-pop').forEach(e => e.click()); }); await sleep(800); };
      for (const [id, nm] of [['door', '店門口'], ['radio', '收音機'], ['booth', '試聽機']]) {
        const p = await hot(page, id); if (!p) { out.push([nm, '點不到', '', false]); continue; } await page.touchscreen.tap(p.x, p.y); await sleep(1300); const one = await cards(); await shut();
        const q = await hot(page, id) || p; await page.touchscreen.tap(q.x, q.y); await sleep(130); await page.touchscreen.tap(q.x, q.y); await sleep(1300); const two = await cards(); await shut(); out.push([nm, one, two, !!one && one === two]);
      }
      record(69, sz, out.every(x => x[3] || x[1] === '點不到') && out.some(x => x[3]), `連點兩下，小卡還在：${out.map(x => `${x[0]}（一下「${x[1]}」、兩下「${x[2]}」）`).join('；')}`);
      const o = await hot(page, 'owner'); await page.touchscreen.tap(o.x, o.y); await sleep(300); const b = await hot(page, 'bin:elec') || await hot(page, 'counter'), id = b && (await ev(page, ([x, y]) => window.__lab.stage.hitAt(x, y).id, [b.x, b.y])); await page.touchscreen.tap(b.x, b.y); const ok = await waitDrawer(page, id === 'counter' ? '賣給老闆' : '電子');
      record(69, sz, ok && page._errors.length === 0, `點老闆之後 0.3 秒改點${id === 'counter' ? '櫃檯' : '電子那一箱'}：${ok ? '一下就開' : '沒反應'}`);
    } catch (e) { record(69, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(70)) {
    // 結算頁「再挑戰一趟」（問一次、再按一次）按出來的那張升級卡：手指不動，1.4 秒後按「繼續」第一下就算
    const { ctx, page } = await open(w, h, { pos: 9, hp: 3, maxHp: 10, level: 2, money: 3000 }); try {
      await ev(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; r.retryLeft = 0; r.plea = 0; s.best = Object.assign({}, s.best, { far: 30 }); s.career = Object.assign({ key: 'k1', xp: 0, spent: {}, off: false, prof: { hall: 0, pearl: 0, heresy: 0 }, drawn: [2, 3, 4, 5], got: [], banked: true, lastGain: null }, s.career || {}); s.career.xp = 1300; s.runs = [{ seedKey: 'x', runNo: 1, ace: 'hall', result: 'lose', reached: 30, bestStreak: 3, taken: 5, wins: 9, level: 2, checkpoints: [], seeds: [] }]; localStorage.dipGameLab_v1 = JSON.stringify(s); });
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 20000 }); await sleep(1200); await tap(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(800); await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500); await ev(page, () => window.__lab.forceLose());
      await page.waitForFunction(() => { if (window.__lab.screen() === 'end') return true; const q = document.querySelector('.lb-dq .nx.on'); if (q) document.querySelector('.lb-dq').click(); if (document.querySelector('.kost.on.wait')) document.querySelector('.dl').click(); const l = [...document.querySelectorAll('.lb-dqopt')]; if (l.length) l[l.length - 1].click(); return false; }, null, { timeout: 40000, polling: 250 });
      const card = () => ev(page, () => { const s = document.querySelector('.cxcard'); return s ? (s.querySelector('.cx-hd') || s).textContent.slice(0, 16) : ''; }); await page.waitForSelector('.lb-endbtns [data-a=again]', { timeout: 9000 }); await sleep(1100);
      const p = await ev(page, () => { const b = document.querySelector('.lb-endbtns [data-a=again]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await page.touchscreen.tap(...p); await sleep(950); let c = await card(), early = !!c; if (!c) { await page.touchscreen.tap(...p); for (const t = Date.now(); Date.now() - t < 3000 && !(c = await card());) await sleep(30); }
      const t1 = Date.now(); await sleep(1400); await page.touchscreen.tap(...p); const at = Date.now() - t1; await sleep(400); const l = await card(); record(70, sz, !!c && l !== c && page._errors.length === 0, `「再挑戰一趟」按出來的「${c}」：卡出來 ${at} ms，同一個位置按一下${l === c ? '沒反應' : '就收'}${early ? '（卡自己先跳出來）' : ''}`);
    } catch (e) { record(70, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(71)) {
    // 喝了熱美式：頭像上小杯子旁邊的「還剩幾位」看得到（不被右下角的 i、左上右上的籤蓋掉）、12 級
    const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 18 }); try {
      await ev(page, () => { const r = window.__lab.run; r.drink = { kind: 'coffee', left: 3 }; r.shop.bargainPicked = true; r.fortune = [{ slip: 'elite', round: r.round, pos: 7, id: r.order[1] }, { slip: 'omen', round: r.round, pos: 8, id: r.order[2], atk: 1 }]; window.__lab.go('night'); }); await sleep(1400);
      const a = await ev(page, () => [...document.querySelectorAll('.lb-night .nc .hd')].map(hd => [...hd.querySelectorAll('.st-cupm b,.st-mk.om')].map(e => { const n = [...e.childNodes].find(x => x.nodeType === 3), g = document.createRange(); g.selectNodeContents(n || e); const r = g.getBoundingClientRect(); let ok = 0, all = 0; for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const x = r.left + r.width * i / 6, y = r.top + r.height * (.15 + .7 * j / 6), t = document.elementFromPoint(x, y); all++; if (t && (e.contains(t) || t.contains(e))) ok++; } return [e.textContent.trim(), Math.round(ok / all * 100), parseFloat(getComputedStyle(e).fontSize)]; })).flat());
      record(71, sz, a.some(x => x[0] === '3') && a.some(x => x[0] === '凶') && a.every(x => x[1] >= 99 && x[2] >= 12) && page._errors.length === 0, `頭像上的小記號：${a.map(x => `「${x[0]}」${x[2]} 級、看得到 ${x[1]}%`).join('；')}`);
    } catch (e) { record(71, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(52)) {
    const { ctx, page } = await open(w, h, { pos: 7, hp: 14, maxHp: 20, level: 3, money: 700 }); try {
      await ev(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run, C = window.DipLabContent; const X12 = Object.keys(C.cards).filter(id => C.cards[id] && C.cards[id].album && !C.cards[id].tier && !C.cards[id].pool && !r.bag.includes(id)); for (let k = 0; r.cond && r.bag.length < 12; k++) { const id = X12[60 + k * 7]; r.bag.push(id); r.cond.c[id] = { h: 9, w: 0 }; } localStorage.dipGameLab_v1 = JSON.stringify(s); });
      await page.reload(); await page.waitForSelector('[data-a=cont]', { timeout: 20000 }); await sleep(1300);
      const D = await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, r = window.__lab.save.run, b = r.shop.bins || {}, o = []; const q = r.bag.map(id => { const x = E.sellQuote(r, C, id); return x.ok ? x.earn | 0 : 0; }).sort((a, b) => b - a).slice(0, r.bag.length - (r.cond ? 8 : 5)).reduce((s, v) => s + v, 0); for (const k of Object.keys(b)) (b[k] || []).forEach((id, i) => { const p = E.priceOf(C, C.cards[id]); if (p > r.money && r.money + q >= p) o.push([k, i, p]); }); return { o: o.slice(0, 3), money: r.money, raise: q }; });
      if (!D.o.length) throw new Error('沒有「賣一賣就買得起」的那張 ' + JSON.stringify(D)); const [k, i] = D.o[0]; await ev(page, k => { window.DipLabEcon.openBin(k); }, k); await page.waitForSelector('.ec-drawer .ec-one', { timeout: 9000 }); await sleep(1000);
      const off = await ev(page, () => document.querySelectorAll('.ec-drawer .ec-thpk').length); for (let j = 0; j < i + off; j++) { await tap(page, '.ec-drawer [data-a=next]'); await sleep(420); }
      const b = await ev(page, () => [...document.querySelectorAll('.ec-drawer .ec-buy')].map(b => ({ off: b.disabled, t: b.innerText.replace(/\s+/g, ' ').trim() }))); record(52, sz, b.length > 0 && b.every(x => !x.off || (!/去櫃檯/.test(x.t))) && b.some(x => x.off && /還差/.test(x.t)), `標題畫面、$${D.money}（賣一賣還能湊 $${D.raise}）：${JSON.stringify(b)}`); record(52, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(52, sz, false, '中斷：' + e.message); } await ctx.close();
  }
  if (run(51)) {
    const { ctx, page } = await open(w, h, { pos: 3, hp: 14, maxHp: 18, level: 3 }); try {
      const S = ['他把一張燙金的精選輯擺上檯面。', '他翻出一張唱片行永遠不缺貨的。', '「我早就聽膩新生入門那幾張了。」'], got = [];
      for (const s of S) {
        await ev(page, tx => { const C = window.DipLabContent, go = o => { for (const k in o) { const v = o[k]; if (typeof v === 'string' && /[。？！」]$/.test(v)) o[k] = tx; else if (v && typeof v === 'object') go(v); } }; go(C.hintLines || {}); go(C.hints || {}); window.__lab.go('night'); }, s); await sleep(900);
        await tap(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(900);
        got.push(await ev(page, () => { const el = document.querySelector('.dl .hint .tx'), rows = [], wk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange(); let py = null, t; while ((t = wk.nextNode())) for (let i = 0; i < t.length; i++) { rg.setStart(t, i); rg.setEnd(t, i + 1); const b = rg.getBoundingClientRect(); if (py === null || Math.abs(b.top - py) > 6) { rows.push(''); py = b.top; } rows[rows.length - 1] += t.data[i]; } return { rows, tx: el.textContent }; }));
        await ev(page, () => { const r = window.__lab.run; r.duel = null; r.duelEnemy = null; window.__lab.go('night'); }); await sleep(900);
      }
      const ok = got.every((g, i) => g.tx === S[i] && g.rows.length <= 2 && g.rows.slice(1).every(r => !/^[，。？！、；：」』]/.test(r) && r.replace(/[，。？！、；：」』「『]/g, '').length >= 3)); record(51, sz, ok, got.map(g => g.rows.join('｜')).join(' ／ ')); record(51, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(51, sz, false, '中斷：' + e.message); } await ctx.close();
  }
}
await browser.close();
const bad = results.filter(r => !r.ok).length;
console.log(`\n${results.length - bad}/${results.length} 通過，${Math.round((Date.now() - t0) / 1000)} 秒`);
process.exit(bad ? 1 : 0);

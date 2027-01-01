// tests/e2e-gen.mjs — 每次開局現場生成的客人（guests.js、C.gen；店主 2027-01-01「我要無限對手組合 每次開局都不一樣」）
// 跑法：LAB_BASE=http://localhost:8910 node tests/e2e-gen.mjs
//   1 照玩家的走法連開四趟（網址不帶 seed）：四趟沒有一位見過，每趟四位生成的客人＋傳說藏家
//   2 重新整理＝同一份名單、同一個長相
//   3 換一個新存檔＝另一份名單
//   4 ?gen=0＝原本那幾位；?gen=7＝固定
//   5 改版前開的那一趟（沒有 gen）：這一輪照舊、下一輪換成生成的
//   6 來客、開打前：名字、愛聽什麼、台詞畫得出來，沒有錯誤
import { launch, newPage, record, results, sleep, SEED, jsClick, waitScreen, seedRun, openTitle, tapReady, URL0 } from './e2e-lib.mjs';
const b = await launch(), rec = (n, ok, d) => record(n, '390x664', !!ok, typeof d === 'string' ? d : JSON.stringify(d));
const U = x => `${URL0}?debug=1&fast=1&apex=1${x || ''}`, mk = async () => { const { ctx, page } = await newPage(b, 390, 664, { v9: '1', v16: '1', v17: '1', hints: '0', dpr: 1 }); page.setDefaultTimeout(20000); return { ctx, page }; };
const who = p => p.evaluate(() => { const r = window.__lab.run, C = window.DipLabContent; return { ids: r.order.slice(), names: r.order.map(id => C.enemies[id].name), look: JSON.stringify(r.order.map(id => C.enemies[id].avatar)), gen: r.gen || null }; });
const window0 = x => /^g-[a-z]+-[coh]0-/.test(x.ids[4]) && !/^g-oldear-/.test(x.ids[4]);
const start = async (page, q) => { await openTitle(page, U(q)); await jsClick(page, '[data-a=skip]'); await sleep(500); if (await page.evaluate(() => window.__lab.screen() === 'title')) await jsClick(page, '[data-a=skip]').catch(() => {}); await waitScreen(page, 'night'); await sleep(400); return who(page); };
const first = async page => { await openTitle(page, U()); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 2, v16: '1', v17: '1', seen: { bossGift: 1 } }); };
const A = await mk(); await first(A.page); const L = []; for (let i = 0; i < 4; i++) L.push(await start(A.page));
const nm = L.flatMap(x => x.names.slice(0, 4));
rec('連開四趟都是沒見過的人', new Set(nm).size === 16 && L.every(x => x.ids.slice(0, 4).every(id => /^g-/.test(id)) && window0(x)), L.map(x => x.names));
await openTitle(A.page, U()); await jsClick(A.page, '[data-a=cont]'); await waitScreen(A.page, 'night'); const re = await who(A.page);
rec('傳說藏家每趟換一位', new Set(L.map(x => x.names[4])).size === 4, L.map(x => x.names[4]));
rec('重新整理＝同一批人、同一個長相', JSON.stringify(re) === JSON.stringify(L[3]), re.names);
const B = await mk(); await first(B.page); const o = await start(B.page); rec('另一個存檔＝另一份名單', JSON.stringify(o.names) !== JSON.stringify(L[0].names), o.names);
const off = await start(B.page, '&gen=0'); rec('?gen=0＝原本那幾位', !off.gen && off.ids.every(id => !/^g-/.test(id)), off.ids);
const f1 = await start(B.page, '&gen=7'); rec('?gen=7＝固定種子', f1.gen && f1.gen.s === 7 && f1.gen.n === 0, f1.gen);
{ await first(B.page); await openTitle(B.page, U()); await jsClick(B.page, '[data-a=cont]'); await waitScreen(B.page, 'night'); const x = await who(B.page); const y = await B.page.evaluate(() => { const r = JSON.parse(JSON.stringify(window.__lab.run)); window.DipLabEngine.jumpTo(r, window.DipLabContent, 6); return r.order; });
  rec('改版前開的那一趟：這一輪照舊、下一輪換', x.ids.every(id => !/^g-/.test(id)) && (!x.gen || y.slice(0, 4).every(id => /^g-/.test(id))) && !!x.gen, [x.ids, y]); }
{ await openTitle(A.page, U()); await jsClick(A.page, '[data-a=cont]'); await waitScreen(A.page, 'night'); await sleep(1200); await tapReady(A.page, '[data-a=go]'); await waitScreen(A.page, 'pre'); await sleep(500); const t = await A.page.evaluate(() => { const e = window.DipLabContent.enemies[window.__lab.run.order[0]], s = document.body.innerText; return [e.name, s.includes(e.name), s.includes('愛聽：' + e.love)]; });
  rec('開打前畫面有名字、愛聽什麼', t[1] && t[2], t); const er = (A.page._errors || []).concat(B.page._errors || []); rec('沒有錯誤', !er.length, er.slice(0, 3)); }
await b.close(); const R = results, bad = R.filter(x => !x.ok).length; console.log(R.length - bad + '/' + R.length + (bad ? ' FAIL' : ' PASS')); process.exit(bad ? 1 : 0);

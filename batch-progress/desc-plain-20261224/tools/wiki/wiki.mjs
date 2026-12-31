// 抓維基原文：先猜標題批次抓，猜不中再搜尋。結果存 wiki.json（key → {pages:[{lang,title,text,refs}], artist:{...}}）
import fs from 'node:fs';
const S = process.argv[2], C = JSON.parse(fs.readFileSync(S + '/cards.json'));
const UA = { 'User-Agent': 'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function api(lang, p) { const u = `https://${lang}.wikipedia.org/w/api.php?format=json&formatversion=2&maxlag=5&` + new URLSearchParams(p);
  for (let t = 0; t < 12; t++) { const wait = last + 350 - Date.now(); last = Math.max(Date.now(), last + 350); if (wait > 0) await sleep(wait);
    try { const r = await fetch(u, { headers: UA }); if (r.status === 429 || r.status === 503) { await sleep(((+r.headers.get('retry-after') || 5) + t * 3) * 1000); continue } const j = await r.json(); if (j.error?.code === 'maxlag') { await sleep(5000); continue } return j } catch { await sleep(3000) } }
  return null }
const cf = S + '/pages.json', P = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : {}; // `${lang}:${title}` → {title, src, ll}|null
const save = () => fs.writeFileSync(cf, JSON.stringify(P));
async function pages(lang, titles) { titles = [...new Set(titles)].filter(t => !(`${lang}:${t}` in P)); const q = []; for (let i = 0; i < titles.length; i += 40) q.push(titles.slice(i, i + 40)); let done = 0;
  for (const b of q) { let cont = {}; const got = {}, ll = {}, map = {}; do { const j = await api(lang, { action: 'query', prop: 'revisions|langlinks', rvslots: 'main', rvprop: 'content', lllimit: '500', redirects: '1', titles: b.join('|'), ...cont }); if (!j) break; for (const x of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) map[x.from] = x.to; for (const p of j.query?.pages || []) { if (p.revisions?.[0]) got[p.title] = p.revisions[0].slots.main.content; if (p.langlinks) ll[p.title] = { ...(ll[p.title] || {}), ...Object.fromEntries(p.langlinks.map(l => [l.lang, l.title])) } } cont = j.continue || null } while (cont);
    for (const t of b) { let k = t; for (let n = 0; n < 4 && map[k]; n++) k = map[k]; P[`${lang}:${t}`] = got[k] ? { title: k, src: got[k], ll: ll[k] || {} } : null } done += b.length; if (done % 400 < 40) { save(); console.log(lang, done, '/', titles.length) } } save() }
export const norm = s => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/^(the|a|an) /, '').trim();
const cap = s => s[0].toUpperCase() + s.slice(1);
const cand = c => { const a = cap(c.album.replace(/[#<>\[\]|{}]/g, '')), v = [a, `${a} (album)`, `${a} (${c.artist} album)`]; const st = a.replace(/\s*[\(\[].*$/, ''); if (st && st !== a) v.push(st, `${st} (album)`, `${st} (${c.artist} album)`); const tc = a.replace(/\b(\p{Ll})/gu, m => m.toUpperCase()); if (tc !== a) v.push(tc, `${tc} (album)`); return v.filter(x => x && x.length < 200) };
export const isAlbum = s => /\{\{\s*Infobox (album|musical composition|soundtrack)|Infobox [Aa]lbum|\{\{Infobox アルバム|Infobox Album/i.test(s);
const lead = s => s.slice(0, 6000);
const artistIn = (c, s) => { const n = norm(s), ns = norm(c.artist).split(/ (?:and|with|feat|featuring|vs|meets) |, /).filter(x => x.length > 2); const comp = c.composer ? norm(c.composer) : ''; return ns.some(x => n.includes(x) || (x.split(' ').length > 1 && n.includes(x.split(' ').at(-1)) && x.split(' ').at(-1).length > 4)) || (comp && n.includes(comp)) };
const good = (c, p) => p && isAlbum(p.src) && artistIn(c, lead(p.src));
const cmd = process.argv[3];
if (cmd === 'guess') { await pages('en', C.flatMap(cand)); const hit = C.filter(c => cand(c).some(t => good(c, P['en:' + t]))); console.log('猜中', hit.length, '/', C.length) }
if (cmd === 'search') { const sf = S + '/search.json', R = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf)) : {}; const miss = C.filter(c => !cand(c).some(t => good(c, P['en:' + t])) && !(c.key in R)); console.log('要搜', miss.length); let n = 0, i = 0;
  await Promise.all([0, 1, 2].map(async () => { while (i < miss.length) { const c = miss[i++]; const j = await api('en', { action: 'query', list: 'search', srlimit: '6', srprop: 'snippet', srsearch: `"${c.album.replace(/["]/g, '')}" ${c.artist}` }); if (j) R[c.key] = (j.query?.search || []).map(x => x.title); if (++n % 50 === 0) { fs.writeFileSync(sf, JSON.stringify(R)); console.log(n, '/', miss.length) } } })); fs.writeFileSync(sf, JSON.stringify(R));
  await pages('en', Object.values(R).flat()); const h = miss.filter(c => (R[c.key] || []).some(t => good(c, P['en:' + t]))); console.log('搜到專輯頁', h.length) }
if (cmd === "artist") { await pages('en', C.flatMap(c => [cap(c.artist), `${cap(c.artist)} (band)`, `${cap(c.artist)} (musician)`])) }
export { P, C, cand, good, api, pages, artistIn, cap };

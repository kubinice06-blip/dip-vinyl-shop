// 12-28：用 Apple 正式盤名找 Spotify（吃 API 額度）。每張卡：① dz-official 的條碼（曲數與 Apple 相同的優先）→ upc:；② 沒中再用「正式盤名＋正式歌手」文字查一次（條碼 57 次中 9、文字 340 次中約 200，額度緊就 --mode=text）。
// 比對：條碼命中一律當候選；文字命中要盤名與正式名相同。古典用「盤名＋演出者」查，曲數相同的都留著給 sp-dur.mjs 對秒數。記下曲數是否與 Apple 相同（sameN）。
// how：盤名、歌手都和「卡片」相同 → exact（交 sp-apply 原本那套自動條件）；否則 official-title（一律先審）。
// 遇長 429 立刻停；可續跑。輸出 sp-official-search.jsonl。用法：node sp-official-search.mjs --budget=580 [--mode=upc|text|both]
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { normalize, titleMatch, nameVariants, langOf } from '../spotify-fill-20261106/match.mjs';
import { kvBulk } from './kv-bulk.mjs';
import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname, OUT = D + 'sp-official-search.jsonl', arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const BUDGET = +arg('budget', 0), MODE = arg('mode', 'both'), sleep = ms => new Promise(r => setTimeout(r, ms));
const J = f => JSON.parse(fs.readFileSync(D + f)), L = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const aliases = J('../../data/artist-romanization.json').entries || {}, off = J('apple-official.json'), dz = new Map(L('dz-official.jsonl').map(r => [r.kvKey, r])), V = J('sp-verdicts.json');
const rejected = new Set(J('../spotify-fill-20261106/rejected.json').map(r => r.key)), prev = new Map(); for (const r of L('sp-official-search.jsonl')) prev.set(r.kvKey, r);
// 台灣不能播的（歌手頁已經找到、公開頁確認過）不再花額度
const lastSkip = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]).pop(), noTW = new Set(J(lastSkip).filter(x => /^not-in-TW/.test(x.why)).map(x => x.key));
const ONLY = arg('only', ''); // --only=classical｜other
const todo = J('inventory.json').filter(c => (!ONLY || (ONLY === 'classical') === isClassicalKv(c.kvKey)) && c.spotify !== 'url' && off[c.kvKey] && !rejected.has(c.kvKey) && !noTW.has(c.kvKey)).map(c => {
  const p = prev.get(c.kvKey), u = dz.get(c.kvKey)?.upcs || []; return { c, o: off[c.kvKey], u: p?.upcDone ? null : u[0], strong: !!u[0]?.strong, text: !p?.textDone, p }; })
  .filter(t => !t.p?.found && ((MODE !== 'text' && t.u) || (MODE !== 'upc' && t.text)));
const now = await kvBulk(todo.map(t => t.c.kvKey)); for (let i = todo.length - 1; i >= 0; i--) if (now.get(todo[i].c.kvKey)?.spotifyUrl) todo.splice(i, 1);
const FIRST = new Set(arg('first', '') ? J(arg('first')).map(x => x.k || x.kvKey) : []); // --first=<清單>：這些卡先搜
todo.sort((a, b) => FIRST.has(b.c.kvKey) - FIRST.has(a.c.kvKey) || (!!b.u && b.strong) - (!!a.u && a.strong) || !!b.u - !!a.u); // 條碼最準的先
console.log(`todo ${todo.length}（條碼且曲數相同 ${todo.filter(t => t.u && t.strong).length}、條碼 ${todo.filter(t => t.u && !t.strong).length}、只能文字 ${todo.filter(t => !t.u).length}；台灣不能播略過 ${noTW.size}）`);
let token = '', at = 0, calls = 0, stop = '';
async function search(q, lang) { for (let i = 0; i < 4; i++) {
  if (calls >= BUDGET) { stop = 'budget'; return null; } await sleep(1500); calls++;
  if (!token || Date.now() - at > 45 * 60000) { token = JSON.parse(execSync('curl -s -X POST -H "Content-Type: application/x-www-form-urlencoded" -d grant_type=client_credentials https://accounts.spotify.com/api/token', { encoding: 'utf8' })).access_token; at = Date.now(); }
  const r = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&market=TW&q=${encodeURIComponent(q)}`, { headers: { Authorization: 'Bearer ' + token, 'Accept-Language': lang } }).catch(() => null);
  if (r?.status === 429) { const w = +(r.headers.get('retry-after') || 60); if (w > 120) { stop = '429 ' + w; return null; } await sleep((w + 1) * 1000); continue; }
  if (r?.status === 401) { token = ''; continue; } if (!r?.ok) { await sleep(2000); continue; } return (await r.json()).albums?.items || []; } return null; }
let n = 0, hit = 0, hu = 0, ht = 0;
for (const { c, o, u, text, p } of todo) { if (stop) break;
  const vars = nameVariants(c.artist, aliases), row = { kvKey: c.kvKey, artist: c.artist, album: c.album, year: c.year, off: o.names.at(-1), upcDone: !!p?.upcDone, textDone: !!p?.textDone, found: false }, lang = langOf(o.names[0]);
  const take = (x, via) => { const nm = x.artists?.some(a => vars.has(normalize(a.name))); Object.assign(row, { found: true, via, id: x.id, name: x.name, by: x.artists?.map(a => a.name).join(', '), date: x.release_date, n: x.total_tracks, sameN: x.total_tracks === o.n, type: x.album_type, how: nm && titleMatch(c.album, x.name) === 'exact' ? 'exact' : 'official-title' }); };
  if (MODE !== 'text' && u && !row.upcDone) { const it = await search('upc:' + (u.upc.length === 12 ? '0' + u.upc : u.upc), lang); if (!it) break; row.upcDone = true; if (it[0]) { take(it[0], 'search-upc'); hu++; } }
  if (!row.found && MODE !== 'upc' && text && isClassicalKv(c.kvKey)) {
    // 12-28：古典只用盤名查會拿到同曲別人的錄音（43 張錯 24 張）；「盤名＋演出者」不加欄位的查法重搜 19 張中 18 張。全部同曲數的結果存進 cands，由 sp-dur.mjs 用每軌秒數挑
    const perf = /[A-Za-zÀ-ÿ]{2}/.test(c.artist) ? c.artist.replace(/[^\x20-\u024f]+/g, ' ') : o.artists.at(-1), it = await search(`${o.names.at(-1).replace(/["“”:]/g, ' ').slice(0, 70)} ${perf}`.replace(/\s+/g, ' ').trim(), lang); if (!it) break; row.textDone = true;
    const m = it.filter(x => x.total_tracks === o.n); if (m[0]) { take(m[0], 'search-text'); row.how = 'official-title'; row.cands = m.slice(0, 6).map(x => x.id); ht++; } }
  else if (!row.found && MODE !== 'upc' && text) {
    const q = s => s.replace(/"/g, ''), it = await search(`album:"${q(o.names.at(-1)).slice(0, 90)}" artist:"${q(o.artists.at(-1)).split(/\s*[,&]\s*/)[0]}"`, lang); if (!it) break; row.textDone = true;
    const m = it.filter(x => o.names.some(t => titleMatch(t, x.name))).sort((a, b) => (b.total_tracks === o.n) - (a.total_tracks === o.n)); if (m[0]) { take(m[0], 'search-text'); ht++; } }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); n++; hit += row.found; if (n % 25 === 0) console.log(n, 'hit', hit, '(upc', hu, 'text', ht + ') calls', calls); }
console.log('done', n, 'hit', hit, `(upc ${hu} text ${ht}) calls`, calls, stop);

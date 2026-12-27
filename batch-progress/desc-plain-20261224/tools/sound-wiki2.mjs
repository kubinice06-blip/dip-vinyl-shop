#!/usr/bin/env node
// 第二輪：搜尋抓錯條目的，改用「專輯名」「專輯名 (藝人 album)」「專輯名 (album)」直接找。
//   node …/tools/sound-wiki2.mjs <cards.json> <wiki.json,…> <out.json>   可續跑
import fs from 'node:fs';
const [cf, wf, of] = process.argv.slice(2), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), W = Object.assign({}, ...wf.split(',').map(J)), O = fs.existsSync(of) ? J(of) : {};
const nz = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const API = 'https://en.wikipedia.org/w/api.php?format=json&action=query&redirects=1&maxlag=5&', H = { headers: { 'User-Agent': 'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)' } }, z = ms => new Promise(r => setTimeout(r, ms));
const get = async u => { for (let i = 0; i < 5; i++) { const r = await fetch(API + u, H).catch(() => null); if (r?.status === 200) return r.json(); await z(6000 * (i + 1)); } throw new Error('維基沒回應'); };
const P = J(cf).filter(x => W[x.n] && !(x.n in O) && nz(x.album) && !nz(W[x.n].t).startsWith(nz(x.album))), cand = x => [`${x.album} (${x.artist} album)`, `${x.album} (album)`, x.album].map(t => t.replace(/[#<>[\]|{}_]/g, ' '));
console.log('要重找', P.length); let ok = 0;
for (let i = 0; i < P.length; i += 16) { const c = P.slice(i, i + 16), j = await get('prop=pageprops&ppprop=disambiguation&titles=' + encodeURIComponent(c.flatMap(cand).join('|')));
  const nm = new Map((j.query.normalized || []).map(q => [q.from, q.to])), rd = new Map((j.query.redirects || []).map(q => [q.from, q.to])), ex = new Map(Object.values(j.query.pages).filter(p => p.pageid && !p.pageprops).map(p => [p.title, p]));
  for (const x of c) { O[x.n] = null; for (const t0 of cand(x)) { const a = nm.get(t0) || t0, t = rd.get(a) || a; if (!ex.has(t)) continue; await z(700); const g = Object.values((await get('prop=extracts&explaintext=1&titles=' + encodeURIComponent(t))).query.pages)[0], s = g.extract || ''; const ar = nz(x.artist).split(' ').filter(q => q.length > 3); if (!ar.some(q => nz(s.slice(0, 1500)).includes(q)) || !/album|soundtrack|recording|single/i.test(s.slice(0, 600))) continue; O[x.n] = { t: g.title, x: s }; ok++; break; } }
  fs.writeFileSync(of, JSON.stringify(O)); await z(700); }
console.log('補到', ok);

#!/usr/bin/env node
// 整批抓維基原文當第二來源：研究稿已有維基網址的直接用標題，沒有的試「專輯 (藝人 album)」「專輯 (album)」「專輯」。一次 50 個標題、間隔 4 秒，被限速就照對方說的時間等。
//   node …/sound3-wiki.mjs <cards.json> <out.json>   可續跑；輸出 {n:{t,x}} 給 sound-pack.mjs 用
import fs from 'node:fs';
const [cf, of] = process.argv.slice(2), D = 'batch-progress/desc-plain-20261224/', J = f => JSON.parse(fs.readFileSync(f, 'utf8')), W = fs.existsSync(of) ? J(of) : {}, z = ms => new Promise(r => setTimeout(r, ms));
const KNOWN = process.argv.includes('--known'); // --known＝只抓研究稿用過的維基條目，不猜標題（猜的幾乎都沒有，又容易被限速）
const nz = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const by = new Map(fs.readdirSync(D + 'work').filter(f => /^c\d+\.json$/.test(f)).flatMap(f => J(D + 'work/' + f)).map(x => [x.id, x.key])), src = new Map();
for (const f of fs.readdirSync(D + 'r/facts')) for (const x of J(D + 'r/facts/' + f)) src.set(by.get(x.id), (x.facts || []).map(y => String(y.src || '').match(/https?:\/\/(\w+)\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/)).filter(Boolean).map(m => { try { return [m[1], decodeURIComponent(m[2]).replace(/_/g, ' ')] } catch { return [m[1], m[2].replace(/_/g, ' ')] } }));
const strip = s => { s = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, ''); for (let i = 0; i < 6; i++) s = s.replace(/\{\{(?:quote|blockquote|cquote)\|([^{}]*)\}\}/gi, '$1').replace(/\{\{[^{}]*\}\}/g, ''); return s.replace(/\{\|[\s\S]*?\|\}/g, '').replace(/\[\[(?:File|Image|Category|檔案|ファイル|Datei|Fichier):[^\]]*\]\]/gi, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/\n{2,}/g, '\n').trim(); };
const P = J(cf).filter(x => !(x.n in W)), want = new Map(), bad = /[#<>[\]|{}]/;
for (const x of P) { const s = src.get(x.key) || [], a = nz(x.album), own = s.filter(([, t]) => a && nz(t).startsWith(a)); // 只收專輯條目
  for (const [l, t] of own.length ? [own.find(q => q[0] === 'en') || own[0]] : KNOWN ? [] : [`${x.album} (${x.artist} album)`, `${x.album} (album)`, x.album].map(t => ['en', t])) { if (bad.test(t) || !t.trim()) continue; if (!want.has(l)) want.set(l, new Map()); const m = want.get(l); if (!m.has(t)) m.set(t, []); m.get(t).push(x); x.left = (x.left || 0) + 1; } }
let req = 0, got = 0, slow = 0;
for (const [l, m] of want) { const T = [...m.keys()]; for (let i = 0; i < T.length; i += 50) { const c = T.slice(i, i + 50); let j;
  for (let k = 0; k < 8; k++) { const r = await fetch(`https://${l}.wikipedia.org/w/api.php`, { method: 'POST', headers: { 'User-Agent': 'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', maxlag: '5', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: c.join('|') }) }).catch(() => null); req++; if (r?.status === 200) { j = await r.json(); if (!j.error) break; j = null; } slow++; await z(Math.max(+(r?.headers.get('retry-after') || 0) * 1000, 15000 * (k + 1))); }
  if (!j || j.continue) { console.log(j ? '回應太大被切斷' : '沒抓到', l, i); break; } console.log(new Date().toISOString().slice(11, 19), l, i, T.length, '請求', req, '被限速', slow);
  const nm = new Map((j.query.normalized || []).map(q => [q.from, q.to])), rd = new Map((j.query.redirects || []).map(q => [q.from, q.to])), pg = new Map(j.query.pages.filter(p => p.revisions).map(p => [p.title, p.revisions[0].slots.main.content]));
  for (const t of c) { const a = nm.get(t) || t, b = rd.get(a) || a, raw = pg.get(b); if (!raw || /\{\{(disambig|dab|hndis|曖昧さ回避)/i.test(raw)) continue; const x0 = strip(raw); for (const x of m.get(t)) { if (W[x.n]) continue; const known = (src.get(x.key) || []).some(q => q[1] === t), ar = nz(x.artist).split(' ').filter(q => q.length > 2);
    if (!known && (!ar.some(q => nz(raw.slice(0, 2500)).includes(q)) || !/infobox album|album|soundtrack/i.test(raw.slice(0, 2500)))) continue; W[x.n] = { t: b, x: x0, l }; got++; } }
  for (const t of c) for (const x of m.get(t)) { x.left--; if (!x.left && !(x.n in W)) W[x.n] = null; }
  fs.writeFileSync(of, JSON.stringify(W)); await z(4000); } }
for (const x of P) if (!(x.n in W)) W[x.n] = null; fs.writeFileSync(of, JSON.stringify(W)); console.log({ 要找: P.length, 抓到: got, 請求: req, 被限速: slow });

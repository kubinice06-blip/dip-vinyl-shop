#!/usr/bin/env node
// 上線工具（desc-plain-20261224）。repo 根執行。rows = [{key, artist, album, desc}]
//   node …/pub.mjs put <name> <rows.json>    存舊值 → 比對現行稿沒被別線改過 → 寫 KV（desc2；原有 desc4 或 CJK 同步 desc4）
//   node …/pub.mjs verify <name> <rows.json> 回讀 KV ＋ 前台逐張比對
//   node …/pub.mjs manifest <name> <rows.json> [--write]
import fs from 'node:fs';
const [cmd, name, rf, ...rest] = process.argv.slice(2);
const D = 'batch-progress/desc-plain-20261224';
const BASE = 'https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk';
const H = { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' };
const cjk = v => /[぀-ヿ㐀-鿿豈-﫿가-힯]/.test(String(v || ''));
const parse = v => { if (v == null) return null; try { return JSON.parse(v).desc ?? null } catch { return v } };
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rows = J(rf).filter(r => r.desc && !r.need);
async function get(ks) { const o = {}; for (let i = 0; i < ks.length; i += 90) { let j; for (let t = 0; t < 5; t++) { try { j = await (await fetch(BASE + '/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: ks.slice(i, i + 90) }) })).json(); if (j.success) break } catch {} await new Promise(s => setTimeout(s, 3000)) } if (!j?.success) throw new Error(JSON.stringify(j?.errors)); Object.assign(o, j.result.values) } return o; }
if (cmd === 'put') {
  const bf = `${D}/kv-before-${name}.json`;
  const v = await get(rows.flatMap(r => ['desc2:' + r.key, 'desc4:' + r.key]));
  if (!fs.existsSync(bf)) fs.writeFileSync(bf, JSON.stringify(Object.fromEntries(rows.flatMap(r => ['desc2:' + r.key, 'desc4:' + r.key]).map(k => [k, v[k] ?? null])), null, 1));
  const puts = []; let skip = 0, same = 0;
  for (const r of rows) { const now = parse(v['desc2:' + r.key]) ?? parse(v['desc4:' + r.key]);
    if (now === r.desc) { same++; continue; }
    if (r.from && now !== r.from) { console.log('⚠ 現行稿被別線改過，跳過', r.key); skip++; continue; }
    const value = JSON.stringify({ desc: r.desc }); puts.push({ key: 'desc2:' + r.key, value });
    if (v['desc4:' + r.key] != null || cjk(r.artist) || cjk(r.album)) puts.push({ key: 'desc4:' + r.key, value }); }
  for (let i = 0; i < puts.length; i += 500) { const j = await (await fetch(BASE, { method: 'PUT', headers: H, body: JSON.stringify(puts.slice(i, i + 500)) })).json(); if (!j.success) throw new Error(JSON.stringify(j.errors)); if (j.result?.unsuccessful_keys?.length) console.log('未寫入', j.result.unsuccessful_keys); }
  console.log(`寫入 ${puts.length} 鍵（${rows.length - skip - same} 張），已是新稿 ${same}，跳過 ${skip}`);
}
if (cmd === 'verify') {
  const v = await get(rows.map(r => 'desc2:' + r.key)); const bad = rows.filter(r => parse(v['desc2:' + r.key]) !== r.desc);
  console.log(`KV 回讀一致 ${rows.length - bad.length}/${rows.length}`, bad.slice(0, 5).map(r => r.key));
  const res = { ok: 0, curated: [], other: [] }; let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < rows.length) { const r = rows[i++]; let j = {}, xc; for (let t = 0; t < 3; t++) { try { const x = await fetch(`https://dip-vinyl-worker.kubinice06.workers.dev/album-desc?artist=${encodeURIComponent(r.artist)}&album=${encodeURIComponent(r.album)}&verify=${Date.now()}`, { headers: { 'User-Agent': 'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)' } }); xc = x.headers.get('x-cache'); j = await x.json(); break } catch { await new Promise(s => setTimeout(s, 1500)) } }
    if (j.desc === r.desc) res.ok++; else (xc === 'CURATED' ? res.curated : res.other).push(`${r.key} [${xc}]`); } }));
  console.log(`前台新稿 ${res.ok}/${rows.length}｜CURATED 蓋住 ${res.curated.length}｜其他不符 ${res.other.length}`); for (const k of [...res.curated, ...res.other].slice(0, 30)) console.log('  ' + k);
}
if (cmd === 'manifest') {
  const write = rest.includes('--write'), m2 = new Map(rows.map(r => [r.key, r])); let hits = 0;
  for (const f of fs.readdirSync('.').filter(f => /^onboarding-manifest-.*\.json$/.test(f))) { const raw = fs.readFileSync(f, 'utf8'), m = JSON.parse(raw); let ch = 0;
    for (const a of m.albums || []) { const r = m2.get(`${String(a.artist || '').trim().toLowerCase()}|${String(a.album || '').trim().toLowerCase()}`); if (r && a.description && typeof a.description === 'object' && a.description.text !== r.desc) { a.description.text = r.desc; ch++; } }
    if (ch) { hits += ch; if (write) fs.writeFileSync(f, JSON.stringify(m, null, raw.includes('\n  "') ? 2 : raw.includes('\n "') ? 1 : 0) + (raw.endsWith('\n') ? '\n' : '')); } }
  console.log(`manifest 需同步 ${hits} 處${write ? '（已寫）' : '（乾跑）'}`);
}

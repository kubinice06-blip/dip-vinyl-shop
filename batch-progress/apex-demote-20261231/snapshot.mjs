#!/usr/bin/env node
// 降級前先把線上三份文件讀下來存檔（只讀）：card_catalog、album_overrides、apex_pool。
// 用法（repo 根目錄）：node batch-progress/apex-demote-20261231/snapshot.mjs <輸出檔>
import fs from 'node:fs';
const D = 'batch-progress/apex-demote-20261231/';
const BASE = 'https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/';
const KEY = 'AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg';
const idOf = (a, b) => `${a}|${b}`.toLowerCase().replace(/\//g, '-').trim();
const plain = v => v == null ? null : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'timestampValue' in v ? v.timestampValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(plain) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)])) : null;
const get = async (col, id) => {
  for (let i = 1; i <= 4; i++) {
    const r = await fetch(`${BASE}${col}/${encodeURIComponent(id)}?key=${KEY}`, { signal: AbortSignal.timeout(20000) }).catch(e => ({ status: 0, e }));
    if (r.status === 404) return null;
    if (r.ok) { const j = await r.json(); return Object.fromEntries(Object.entries(j.fields || {}).map(([k, v]) => [k, plain(v)])); }
    if (r.status === 403) return { _error: 403 };
    await new Promise(s => setTimeout(s, 800 * i));
  }
  return { _error: '讀不到' };
};
const keys = JSON.parse(fs.readFileSync('batch-progress/apex-review-20261230/review.json', 'utf8')).filter(x => x.verdict === 'drop').map(x => x.key);
const out = [];
await Promise.all([0, 1, 2, 3].map(async w => { for (let i = w; i < keys.length; i += 4) { const k = keys[i], j = k.indexOf('|'), id = idOf(k.slice(0, j), k.slice(j + 1)); const [cc, ov, ap] = await Promise.all(['card_catalog', 'album_overrides', 'apex_pool'].map(c => get(c, id))); out[i] = { key: k, docId: id, card_catalog: cc, album_overrides: ov, apex_pool: ap }; } }));
fs.writeFileSync(process.argv[2] || D + 'before.json', JSON.stringify(out, null, 1) + '\n');
for (const x of out) console.log(x.key, '｜cc', x.card_catalog && [x.card_catalog.tier, x.card_catalog.apex, x.card_catalog.seed, x.card_catalog.rarity, [x.card_catalog.classic, x.card_catalog.obscurity, x.card_catalog.accessibility].join('/')].join(' '), '｜ov', x.album_overrides && (x.album_overrides._error || JSON.stringify(Object.keys(x.album_overrides)) + ' tier=' + x.album_overrides.tier), '｜ap', x.apex_pool && (x.apex_pool._error || 'tier=' + x.apex_pool.tier + ' demoted=' + x.apex_pool.demoted));

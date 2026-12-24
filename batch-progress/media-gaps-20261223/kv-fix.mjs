// 單張修正 KV cover6 值（封面／Spotify 連結配錯時用）。12-24 起。
// 用法：node kv-fix.mjs <修正檔.json> [--dry]
// 修正檔：[{ key, value, why }]，value 是整筆新值（物件）。寫入前把現值備份到 kv-fix-before-<檔名>，寫完記 kv-fix-applied-<檔名>；
// 還原＝把 before 檔的值寫回。KV 寫入約 1 分鐘後全球可讀，讀回驗證要隔 90 秒以上。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const FILE = process.argv[2]; const DRY = process.argv.includes('--dry');
if (!FILE) { console.error('usage: kv-fix.mjs <fix.json> [--dry]'); process.exit(1); }
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const fixes = JSON.parse(fs.readFileSync(path.resolve(D, FILE), 'utf8'));
const base = path.basename(FILE, '.json');
const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: fixes.map(f => f.key) }) })).json();
if (!j.success) throw new Error('bulk get ' + JSON.stringify(j.errors));
const before = Object.fromEntries(fixes.map(f => [f.key, j.result?.values?.[f.key] ?? null]));
for (const f of fixes) console.log(f.key, '\n  before:', String(before[f.key]).slice(0, 300), '\n  after: ', JSON.stringify(f.value).slice(0, 300), '\n  why:   ', f.why);
if (DRY) process.exit(0);
fs.writeFileSync(D + `kv-fix-before-${base}.json`, JSON.stringify(before, null, 1));
const r = await (await fetch(KV + '/bulk', { method: 'PUT', headers: H, body: JSON.stringify(fixes.map(f => ({ key: f.key, value: JSON.stringify(f.value) }))) })).json();
if (!r.success || r.result?.unsuccessful_keys?.length) throw new Error('bulk put ' + JSON.stringify(r.errors) + ' unsuccessful ' + JSON.stringify(r.result?.unsuccessful_keys));
fs.writeFileSync(D + `kv-fix-applied-${base}.json`, JSON.stringify(fixes.map(f => ({ key: f.key, value: f.value, why: f.why, at: new Date().toISOString() })), null, 1));
console.log(`KV written ${fixes.length}`);

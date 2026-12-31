// 古典 retro 審核（sp3）退回的連結：主線逐張以 Apple 釘選版（上架時 UPC-first）的發行日、曲目數、曲名順序比對 Spotify 藝人頁上的同曲錄音，
// 找得到同一版就換成正確專輯（連封面），找不到就拿掉 spotifyUrl（保留鍵與封面——刪鍵會讓正式站現場搜尋又配回錯的那張）。
// 每次執行前讀現值、寫 <清單名>-log.json（含 before，可回復）。用法：node sp-classical-fix.mjs [清單.json] [--dry]
// 12-23 起也拿來寫主線手動收的非古典連結（sp-manual.json）；寫入前沒有鍵的就照 sp-apply 新建（Spotify 封面）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const DRY = process.argv.includes('--dry');
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const LIST = process.argv.slice(2).find(a => a.endsWith('.json')) || 'sp-classical-manual.json';
const FIX = JSON.parse(fs.readFileSync(D + LIST, 'utf8'));
const LOG = LIST === 'sp-classical-manual.json' ? 'sp-classical-fix-log.json' : LIST.replace(/\.json$/, '-log.json');
const keys = FIX.map(f => f.key);
const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys }) })).json();
if (!j.success) throw new Error('bulk get ' + JSON.stringify(j.errors));
const writes = [], log = [];
for (const f of FIX) {
  const raw = j.result?.values?.[f.key] ?? null;
  const o = raw == null ? null : (typeof raw === 'string' ? JSON.parse(raw) : raw);
  if (!o && f.action !== 'replace') { log.push({ ...f, skipped: 'no current value' }); continue; }
  let val;
  if (f.action === 'replace') {
    const pg = JSON.parse(fs.readFileSync(`${D}sp-pages/${f.id}.json`, 'utf8'));
    if (!(pg.markets > 0)) throw new Error('not live ' + f.id);
    const keepCover = o && o.coverSource && o.coverSource !== 'spotify' && o.imageUrl; // 原本就有非 Spotify 封面（如 CAA）→ 留著
    val = { ...(o || {}), ...(keepCover ? {} : { imageUrl: pg.img || o?.imageUrl || null, coverSource: 'spotify' }), spotifyUrl: 'https://open.spotify.com/album/' + f.id, spotifyFix: f.fix || 'media-gaps-20261223-classical' };
  } else if (f.action === 'unlink') {
    val = { ...o, spotifyFix: f.fix || 'media-gaps-20261223-classical-unlinked', ...(f.imageUrl ? { imageUrl: f.imageUrl, coverSource: f.coverSource || 'discogs' } : {}) };
    delete val.spotifyUrl;
  } else throw new Error('bad action ' + f.action);
  delete val.spotifyUnchecked;
  writes.push({ key: f.key, value: JSON.stringify(val) });
  log.push({ ...f, before: raw, after: val });
}
for (const l of log) console.log(l.action, l.key, '→', l.after?.spotifyUrl || '(no link)', l.skipped || '');
if (DRY) process.exit(0);
const r = await (await fetch(KV + '/bulk', { method: 'PUT', headers: H, body: JSON.stringify(writes) })).json();
if (!r.success || r.result?.unsuccessful_keys?.length) throw new Error('bulk put ' + JSON.stringify(r.errors));
fs.writeFileSync(D + LOG, JSON.stringify(log, null, 1));
console.log('KV written', writes.length);

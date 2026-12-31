// 修正已寫入 KV、但指向「可播市場 0」舊 Spotify ID 的連結：同藝人公開頁＋該專輯頁「更多專輯」找同名現行版（台灣可播、盤名 exact）→ 換掉。
// 找不到時：死連結／只有部分曲目能播（dead、partial）→ 還原寫入前的值；曲目能轉連結（relinked）→ 保留。
// 用法：node sp-fix-dead.mjs <sp-w1-zero-markets.json> [--dry]
import fs from 'node:fs';
import { spAlbum } from './sp-page.mjs';
import { liveReplacement } from './sp-live.mjs';
const D = new URL('.', import.meta.url).pathname;
const DRY = process.argv.includes('--dry');
const src = JSON.parse(fs.readFileSync(D + process.argv[2], 'utf8'));
const rows = [...src.partial.map(r => ({ ...r, kind: 'partial' })), ...src.dead.map(r => ({ ...r, kind: 'dead' })), ...src.relinked.map(r => ({ ...r, kind: 'relinked' }))];
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const before = {};
for (const f of fs.readdirSync(D).filter(f => /^sp-before-w\d+\.json$/.test(f))) Object.assign(before, JSON.parse(fs.readFileSync(D + f, 'utf8')));
const KV = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105`;
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
// 12-25：bulk/get 一次最多 100 鍵，分批讀；讀失敗就停，不可當成空值（會把封面洗掉）
const cur = {};
for (let i = 0; i < rows.length; i += 100) {
  const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: rows.slice(i, i + 100).map(r => r.key) }) })).json();
  if (!j.success) throw new Error('bulk get ' + JSON.stringify(j.errors));
  Object.assign(cur, j.result.values);
}
const puts = [], dels = [], log = [];
for (const r of rows) {
  const card = inv.get(r.key);
  // 12-25：現值已經不是那個舊 ID（後來被別的步驟換過）→ 不動
  { let c = cur[r.key]; try { c = typeof c === 'string' ? JSON.parse(c) : c; } catch { c = null; } if (!(c?.spotifyUrl || '').endsWith('/' + r.id)) { log.push({ key: r.key, act: 'skip-changed', from: r.id, near: c?.spotifyUrl || '' }); continue; } }
  const dead = await spAlbum(r.id, { needPlayable: true });
  const rep = await liveReplacement(dead, card);
  const pick = rep ? { id: rep.id, name: rep.name, year: rep.year, how: rep.how, img: rep.img } : null;
  let v = cur[r.key]; try { v = typeof v === 'string' ? JSON.parse(v) : v; } catch { v = null; }
  if (pick && pick.how === 'exact') {
    const nv = { ...(v || {}), spotifyUrl: 'https://open.spotify.com/album/' + pick.id, spotifyFix: 'media-gaps-20261223' };
    if (nv.coverSource === 'spotify' && pick.img) nv.imageUrl = pick.img;
    puts.push({ key: r.key, value: JSON.stringify(nv) });
    log.push({ key: r.key, act: 'replace', from: r.id, to: pick.id, name: pick.name, year: pick.year });
  } else if (r.kind === 'relinked') {
    log.push({ key: r.key, act: 'keep-relinked', from: r.id, near: pick ? `${pick.name} (${pick.year}) ${pick.id} ${pick.how}` : '' });
  } else {
    const b = before[r.key];
    if (b) puts.push({ key: r.key, value: typeof b === 'string' ? b : JSON.stringify(b) }); else dels.push(r.key);
    log.push({ key: r.key, act: b ? 'restore-old-value' : 'delete-key', from: r.id, near: pick ? `${pick.name} (${pick.year}) ${pick.id} ${pick.how}` : '' });
  }
}
fs.writeFileSync(D + 'sp-fix-dead-log.json', JSON.stringify({ log, oldValues: Object.fromEntries(rows.map(r => [r.key, cur[r.key] ?? null])) }, null, 1));
console.log(log.filter(l => l.act !== 'keep-relinked').map(l => `${l.act} ${l.key} ${l.from}→${l.to || ''} ${l.name || l.near || ''}`).join('\n'));
const cnt = {}; for (const l of log) cnt[l.act] = (cnt[l.act] || 0) + 1; console.log(JSON.stringify(cnt));
if (DRY) process.exit(0);
if (puts.length) { const j = await (await fetch(KV + '/bulk', { method: 'PUT', headers: H, body: JSON.stringify(puts) })).json(); if (!j.success || j.result?.unsuccessful_keys?.length) throw new Error(JSON.stringify(j)); }
if (dels.length) { const j = await (await fetch(KV + '/bulk/delete', { method: 'POST', headers: H, body: JSON.stringify(dels) })).json(); if (!j.success) throw new Error(JSON.stringify(j)); }
console.log(`put ${puts.length}, deleted ${dels.length}`);

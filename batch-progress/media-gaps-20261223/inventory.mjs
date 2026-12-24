// 全卡池串流／試聽缺口盤點（2026-12-23 店主：「Spotify 還是有遺漏，比如伍佰的單程車票；有些試聽還是沒掛到，顯示沒試聽。盡你所能把所有缺失補齊」）
// 不經過 worker 網址：KV 直接用 Cloudflare API 讀、album_overrides 走 Firestore 公開 REST。
// 輸出 inventory.json：每張卡 { artist, album, year, kvKey, spotify: url|nourl|nokey, spTag, preview: ready|pinned-m4a|pinned-yt|status-unavail|map-unavail|none }
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID || '3a23f905e8f31d91c85050f2ed304321';
const NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;

const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed_cards.json'), 'utf8'));

// ── KV cover6:* ──
const keys = []; let cursor = null;
do {
  const u = new URL(KV + '/keys'); u.searchParams.set('prefix', 'cover6:'); u.searchParams.set('limit', '1000'); if (cursor) u.searchParams.set('cursor', cursor);
  const j = await (await fetch(u, { headers: H })).json();
  if (!j.success) throw new Error('KV list ' + JSON.stringify(j.errors));
  keys.push(...j.result.map(k => k.name)); cursor = j.result_info?.cursor || null;
} while (cursor);
const vals = {};
for (let i = 0; i < keys.length; i += 100) {
  const chunk = keys.slice(i, i + 100);
  const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: chunk }) })).json();
  if (!j.success) throw new Error('KV bulk ' + JSON.stringify(j.errors));
  for (const k of chunk) { const v = j.result?.values?.[k]; vals[k] = v == null ? null : (typeof v === 'string' ? v : JSON.stringify(v)); }
}

// ── 試聽：runtime 靜態地圖、狀態檔、album_overrides ──
const src = fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8');
const norm = eval('(' + src.match(/function normalizePreviewText\(value\) \{[\s\S]*?\n  \}/)[0] + ')');
const akey = (a, b) => `${norm(a)}\u0000${norm(b)}`;
const runtime = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-runtime-v1.json'), 'utf8')).entries;
const mapEntries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const statusRaw = fs.readFileSync(path.join(ROOT, 'card-preview-status.js'), 'utf8');
const status = (() => { const box = { window: {} }; vm.runInNewContext(statusRaw, box); return box.window.DipPreviewStatus || {}; })();
const ov = {};
{
  let tok = null;
  do {
    const u = 'https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/album_overrides?pageSize=300&mask.fieldPaths=previewUrl&mask.fieldPaths=previewStatus' + (tok ? '&pageToken=' + tok : '');
    const j = await (await fetch(u)).json();
    for (const d of j.documents || []) { const f = d.fields || {}; ov[(() => { const n = d.name.split('/').pop(); try { return decodeURIComponent(n); } catch { return n; } })()] = { url: f.previewUrl?.stringValue || '', st: f.previewStatus?.stringValue || '' }; }
    tok = j.nextPageToken;
  } while (tok);
}

const out = [];
const c = { cards: seed.length, kvKeys: keys.length, sp: {}, pv: {} };
for (const r of seed) {
  const [artist, album] = r; const year = r[6];
  const kvKey = `cover6:${String(artist).trim().toLowerCase()}|${String(album).trim().toLowerCase()}`;
  const v = vals[kvKey];
  let spotify, spTag = '';
  if (v == null) spotify = 'nokey';
  else { let o = {}; try { o = JSON.parse(v); } catch {} if (o.spotifyUrl) spotify = 'url'; else { spotify = 'nourl'; spTag = o.replacedSpotifyAlbum ? 'replaced' : o.spotifyChecked ? 'checked' : o.spotifyUnchecked ? 'unchecked' : (o.coverSource || 'spotify-cover'); } }
  const id = `${artist}|${album}`.toLowerCase().replace(/\//g, '-').trim(); // 前台 cardIdOf：斜線換連字號（12-23 修正，見 inv-slash-fix.mjs）
  const o2 = ov[id];
  let preview;
  if (o2?.url && /itunes\.apple\.com|\.m4a/i.test(o2.url)) preview = 'pinned-m4a';
  else if (o2?.url && /youtu/i.test(o2.url)) preview = 'pinned-yt';
  else if (o2?.st === 'unavailable' || o2?.st === 'disabled' || status[id] === 'unavailable' || status[id] === 'disabled' || status[id] === 'youtube') preview = 'status-unavail'; // youtube＝Apple 缺、暫掛 YouTube（12-23）
  else if (runtime[akey(artist, album)]) preview = 'ready';
  else if (mapEntries[akey(artist, album)]) preview = 'map-' + mapEntries[akey(artist, album)].status;
  else preview = 'none';
  c.sp[spotify] = (c.sp[spotify] || 0) + 1; c.pv[preview] = (c.pv[preview] || 0) + 1;
  out.push({ artist, album, year, kvKey, spotify, spTag, preview, mapKey: akey(artist, album) });
}
fs.writeFileSync(D + 'inventory.json', JSON.stringify(out));
console.log(JSON.stringify(c, null, 1));

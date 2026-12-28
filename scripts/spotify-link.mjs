#!/usr/bin/env node
// 新增專輯：接 Spotify 連結（2026-12-28 起是固定上架步驟，見 ALBUM_ONBOARDING.md §5.8）。
//
// 用法（manifest 寫好、prepare gate 之前跑；可重跑，已有結論的卡不重查）：
//   node scripts/spotify-link.mjs <manifest.json> [--budget=300] [--minutes=8]   # 找，結果寫回 manifest 的 spotify 欄
//   node scripts/spotify-link.mjs <manifest.json> --show                          # 列出要人工審的（版權、演出者、曲目）
//   node scripts/spotify-link.mjs <manifest.json> --decide=<裁定.json>            # [{"n":編號,"id":"22 碼專輯 id"|"none"|"retry","why":"理由"}]，retry＝候選都不對、再找別的
//   node scripts/spotify-link.mjs <manifest.json> --merge                         # 只把已有的結論寫回 manifest（manifest 重建後用）
//   node scripts/spotify-link.mjs <manifest.json> --write [--overwrite]           # 寫 KV（寫 seed 之前；先跑 kv-token-check）
//   node scripts/spotify-link.mjs --pending                                       # 列出所有批次還沒收尾的卡（不連網）
//
// 找的順序：KV 已有的 → MusicBrainz 登記的 → 條碼（manifest 的 UPC、Deezer 的 UPC）→ 藝人＋盤名文字。前兩個與 Deezer 不花 Spotify 額度。
// 歌手、盤名完全相同又沒有疑點才自動收；古典一律人工審（同一位演奏家常錄同一首好幾次，要是卡片那一次錄音）。
// 額度用完（429 或 --budget）→ status=deferred，不擋上架，之後用同一個指令補查、--write。
// 結論存在 batch-progress/spotify-links/<批>.json（要提交）；manifest 重建也不會丟。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spotifyToken } from './spotify-token.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STORE = process.env.DIP_SPLINK_STORE || path.join(ROOT, 'batch-progress', 'spotify-links');
const API = process.env.DIP_SPLINK_API || 'https://api.spotify.com/v1';
const PAGE = process.env.DIP_SPLINK_PAGE || 'https://open.spotify.com/album/';
const MB = process.env.DIP_SPLINK_MB || 'https://musicbrainz.org/ws/2';
const DZ = process.env.DIP_SPLINK_DZ || 'https://api.deezer.com';
const KV = process.env.DIP_SPLINK_KV || `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID || '3a23f905e8f31d91c85050f2ed304321'}/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105`;
const FAST = !!process.env.DIP_SPLINK_FAST; // 測試用：不節流

const argv = process.argv.slice(2);
const has = f => argv.includes(f);
const opt = (k, d) => { const m = argv.find(a => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const die = m => { console.error('✘ ' + m); process.exit(1); };
const sleep = ms => new Promise(r => setTimeout(r, FAST ? 0 : ms));
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const kvKeyOf = (artist, album) => `cover6:${String(artist).trim().toLowerCase()}|${String(album).trim().toLowerCase()}`;
const DONE = new Set(['linked', 'none']);

if (has('--pending')) {
  let n = 0;
  for (const f of fs.existsSync(STORE) ? fs.readdirSync(STORE).filter(x => x.endsWith('.json')).sort() : []) {
    const open = Object.values(readJson(path.join(STORE, f)).albums).filter(e => !DONE.has(e.status) || !e.writtenAt);
    if (open.length) console.log(`${f}：${open.length} 張（${Object.entries(open.reduce((o, e) => { const k = DONE.has(e.status) ? e.status + ' 未寫 KV' : e.status; o[k] = (o[k] || 0) + 1; return o; }, {})).map(([k, v]) => `${k} ${v}`).join('、')}）`);
    n += open.length;
  }
  console.log(`共 ${n} 張還沒收尾`);
  process.exit(0);
}

const manifestPath = argv.find(a => !a.startsWith('--'));
if (!manifestPath) die('用法：node scripts/spotify-link.mjs <manifest.json> [--show|--decide=檔|--merge|--write]，或 --pending');
const rawManifest = fs.readFileSync(manifestPath, 'utf8');
const manifest = JSON.parse(rawManifest);
const albums = manifest.albums || [];
if (!albums.length) die('manifest 沒有 albums');
const storeFile = path.join(STORE, path.basename(manifestPath, '.json').replace(/^onboarding-manifest-/, '') + '.json');
const store = fs.existsSync(storeFile) ? readJson(storeFile) : { manifest: path.basename(manifestPath), albums: {} };
// 編號第一次看到就定下來，之後 manifest 增減卡也不變（裁定檔靠它對人）
for (const a of albums) {
  const k = kvKeyOf(a.artist, a.album);
  if (!store.albums[k]) store.albums[k] = { n: Math.max(0, ...Object.values(store.albums).map(e => e.n)) + 1, artist: a.artist, album: a.album, status: 'todo' };
}
const entryOf = a => store.albums[kvKeyOf(a.artist, a.album)];
const now = () => new Date().toISOString();

function save() {
  fs.mkdirSync(STORE, { recursive: true });
  fs.writeFileSync(storeFile, JSON.stringify(store, null, 1) + '\n');
  for (const a of albums) {
    const e = entryOf(a);
    if (e.status === 'todo') { delete a.spotify; continue; }
    a.spotify = { status: e.status, ...(e.status === 'linked' ? { url: 'https://open.spotify.com/album/' + e.id } : {}), via: e.via || '', reviewed: !!e.reviewed, note: e.note || '', checkedAt: e.checkedAt };
  }
  const indent = /^\{\r?\n( +)/.exec(rawManifest)?.[1].length ?? 0;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, indent) + (/\n$/.test(rawManifest) ? '\n' : ''));
}
function summary() {
  const c = {};
  for (const a of albums) { const s = entryOf(a).status; c[s] = (c[s] || 0) + 1; }
  const zh = { linked: '接好', none: '查過沒有', review: '待人工審', deferred: '額度用完待補', todo: '還沒查' };
  console.log(`${path.basename(manifestPath)}　${albums.length} 張：` + Object.keys(zh).filter(k => c[k]).map(k => `${zh[k]} ${c[k]}`).join('、'));
  if (c.todo) console.log('→ 時間到先停，重跑同一個指令接著查');
  if (c.review) console.log('→ --show 看待審的卡，寫裁定檔後 --decide');
  if (c.deferred) console.log('→ 額度約一天後恢復，再跑同一個指令補查');
}

// ---------- 專輯公開頁：盤名、歌手、年份、版權、演出者、台灣能不能播 ----------
const gate = gap => { let next = 0; return async () => { const t = Date.now(), at = Math.max(t, next); next = at + gap; if (at > t) await sleep(at - t); }; };
const gPage = gate(800), gMb = gate(1100), gDz = gate(150), gApi = gate(1500);
async function albumPage(id) {
  for (let i = 0; i < 4; i++) {
    await gPage();
    try {
      const r = await fetch(PAGE + id, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en' } });
      if (r.status === 404 || r.status === 400) return { id, gone: true };
      if (!r.ok) throw new Error('http ' + r.status);
      const m = (await r.text()).match(/initialState" type="text\/plain">([^<]+)</);
      if (!m) throw new Error('no state');
      const v = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).entities?.items?.['spotify:album:' + id];
      if (!v) return { id, gone: true };
      const T = v.tracksV2?.items || [], who = {};
      for (const t of T) for (const a of t.track?.artists?.items || []) who[a.profile?.name] = (who[a.profile?.name] || 0) + 1;
      const mk = (v.availableMarkets?.items || (Array.isArray(v.availableMarkets) ? v.availableMarkets : [])).map(x => x?.countryCode || x).filter(Boolean);
      const pl = T.map(x => x.track?.playability?.playable).filter(x => typeof x === 'boolean');
      return { id, name: v.name || '', type: v.type || '', year: v.date?.year || 0, artists: (v.artists?.items || []).map(a => a.profile?.name || ''),
        c: [...new Set((v.copyright?.items || []).map(x => x.text))], who: Object.entries(who).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x[0]),
        n: v.tracksV2?.totalCount || T.length, tracks: T.map(t => t.track?.name || ''), tw: mk.length ? mk.includes('TW') : null, markets: mk.length, play: pl.length ? pl.filter(Boolean).length / pl.length : null };
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null; // 連不到：不能當成「沒有」
}

// ---------- 裁定 ----------
if (has('--show')) {
  for (const a of [...albums].sort((x, y) => entryOf(x).n - entryOf(y).n)) {
    const e = entryOf(a); if (e.status !== 'review') continue;
    console.log(`\n#${e.n} ${a.artist} — ${a.album}（${a.research?.suggestedYear ?? '?'}）${a.composer ? ' 作曲 ' + a.composer : ''}`);
    if (a.description?.text) console.log('   簡介：' + a.description.text);
    for (const c of e.candidates || []) console.log(`   [${c.id}] ${c.artists.join(', ')} — ${c.name}（${c.year}，${c.type}，${c.n} 軌）來源 ${c.via}；疑點 ${c.flags.join('、')}\n     版權：${c.c.join(' / ')}\n     演出：${c.who.join(', ')}\n     曲目：${c.tracks.slice(0, 14).join(' | ')}${c.tracks.length > 14 ? ' …' : ''}`);
  }
  summary(); process.exit(0);
}
if (opt('decide', '')) {
  const byN = new Map(Object.values(store.albums).map(e => [e.n, e]));
  const list = readJson(opt('decide', ''));
  for (const d of list) { // 先全部驗過再寫，免得寫到一半
    if (!byN.has(d.n)) die(`編號 ${d.n} 不存在`);
    if (Array.from(String(d.why || '').trim()).length < 6) die(`#${d.n} 要寫理由（why）`);
    if (!['none', 'retry'].includes(d.id) && !/^[A-Za-z0-9]{22}$/.test(d.id || '')) die(`#${d.n} 的 id 要是 22 碼專輯 id、"none" 或 "retry"`);
    if (!['none', 'retry'].includes(d.id)) { const p = await albumPage(d.id); if (!p) die(`#${d.n} 專輯頁讀不到，稍後再試`); if (p.gone || p.tw === false) die(`#${d.n} ${d.id} ${p.gone ? '已下架' : '台灣不能播'}`); d.name = p.name; }
  }
  for (const d of list) {
    const e = byN.get(d.n), id = ['none', 'retry'].includes(d.id) ? null : d.id;
    if (!id) e.rejected = [...new Set([...(e.rejected || []), ...(e.candidates || []).map(c => c.id), ...(e.id ? [e.id] : [])])]; // 退掉的不會再出現
    if (d.id === 'retry') { Object.assign(e, { status: 'todo', id: null, note: String(d.why).trim() }); delete e.candidates; delete e.writtenAt; continue; }
    if (e.id !== id || !DONE.has(e.status)) delete e.writtenAt;
    Object.assign(e, { status: id ? 'linked' : 'none', id, name: d.name || '', reviewed: true, note: String(d.why).trim(), checkedAt: now(), via: id ? (e.candidates || []).find(c => c.id === id)?.via || 'manual' : 'reviewed' });
    delete e.candidates;
  }
  save(); summary(); process.exit(0);
}
if (has('--merge')) { save(); summary(); process.exit(0); }

// ---------- KV ----------
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
async function kvGet(keys) {
  const out = {};
  for (let i = 0; i < keys.length; i += 100) {
    const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: keys.slice(i, i + 100) }), signal: AbortSignal.timeout(30000) })).json();
    if (!j.success) throw new Error('KV 讀取失敗 ' + JSON.stringify(j.errors));
    for (const [k, v] of Object.entries(j.result?.values || {})) { try { out[k] = typeof v === 'string' ? JSON.parse(v) : v; } catch { out[k] = null; } }
  }
  return out;
}
if (has('--write')) {
  if (!process.env.CLOUDFLARE_API_TOKEN) die('沒有 CLOUDFLARE_API_TOKEN，留給本機寫');
  const rows = albums.filter(a => DONE.has(entryOf(a).status) && !entryOf(a).writtenAt);
  const cur = await kvGet(rows.map(a => kvKeyOf(a.artist, a.album)));
  const puts = [], conflicts = [];
  for (const a of rows) {
    const key = kvKeyOf(a.artist, a.album), e = store.albums[key], old = cur[key] || null, url = e.id ? 'https://open.spotify.com/album/' + e.id : null;
    if (old?.spotifyUrl && old.spotifyUrl !== url && !has('--overwrite')) { conflicts.push(`#${e.n} ${a.artist} — ${a.album}：KV 是 ${old.spotifyUrl}，這次定的是 ${url || '沒有'}`); continue; }
    const base = old || { ...(a.identity?.rgMbid ? { rgMbid: a.identity.rgMbid } : {}) };
    const val = { ...base, ...(base.imageUrl ? {} : { imageUrl: a.cover?.url || null, coverSource: a.cover?.source === 'caa' ? 'coverartarchive' : a.cover?.source || '' }), spotifyFix: 'onboarding' };
    // 查過沒有也寫：KV 有記錄，後端就不會在有人看卡時自己再搜一次（花額度、還可能配錯）
    if (url) val.spotifyUrl = url; else { delete val.spotifyUrl; val.spotifyChecked = 'onboarding'; }
    delete val.spotifyUnchecked;
    puts.push({ key, value: JSON.stringify(val), e, old });
  }
  for (let i = 0; i < puts.length; i += 1000) {
    const j = await (await fetch(KV + '/bulk', { method: 'PUT', headers: H, body: JSON.stringify(puts.slice(i, i + 1000).map(({ key, value }) => ({ key, value }))) })).json();
    if (!j.success || j.result?.unsuccessful_keys?.length) die('KV 寫入失敗 ' + JSON.stringify(j.errors || j.result?.unsuccessful_keys));
    for (const p of puts.slice(i, i + 1000)) { p.e.writtenAt = now(); if (p.old) p.e.before = p.old; }
    save();
  }
  console.log(`KV 寫入 ${puts.length} 張（有連結 ${puts.filter(p => p.e.id).length}、查過沒有 ${puts.filter(p => !p.e.id).length}）。回讀由 published gate 做，至少隔 90 秒。`);
  for (const c of conflicts) console.log('✘ 沒寫：' + c);
  if (conflicts.length) { console.log('→ 看過確定這次的才對，再加 --overwrite'); process.exit(1); }
  summary(); process.exit(0);
}

// ---------- 找 ----------
let M, plausible;
try { M = await import('../batch-progress/spotify-fill-20261106/match.mjs'); ({ plausible } = await import('../batch-progress/media-gaps-20261223/sp-upc-plausible.mjs')); }
catch (e) { die(/opencc/.test(e.message) ? '少一個套件，先跑：npm install --prefix batch-progress/spotify-fill-20261106 --no-save opencc-js' : e.message); }
const { normalize, titleMatch, nameVariants, langOf } = M;
const aliases = readJson(path.join(ROOT, 'data', 'artist-romanization.json')).entries || {};
const BUDGET = +opt('budget', 300), DEADLINE = Date.now() + +opt('minutes', 8) * 60000;
let calls = 0, stopped = '', token = '', tokenAt = 0;

const isClassical = a => (Array.isArray(a.genres) && a.genres.includes('classical')) || !!a.composer;
// Apple 商店上的正式盤名（跟卡片盤名不同時才有用）
const shopTitle = a => { const t = String(a.preview?.appleCollectionName || a.cover?.appleCollectionName || '').replace(/ - (EP|Single)$/, '').trim(); return t && normalize(t) !== normalize(a.album) ? t : ''; };
const EDITION_TAIL = /remaster|edition|version|deluxe|expanded|anniversary|mono|stereo|bonus|reissue|original|soundtrack|score|o\.?s\.?t|live at|vol\.|volume|\d{4}/i;
const COMP = /best|greatest|hits|collection|anthology|essential|精選|ベスト|golden|selected|retrospective|story of/i;
// 疑點與 batch-progress/media-gaps-20261223/sp-apply.mjs 同一套（每條都有配錯過的實例）；沒有疑點才自動收
function flagsOf(a, p) {
  const f = [], year = a.research?.suggestedYear, vars = nameVariants(a.artist, aliases), tm = titleMatch(a.album, p.name);
  if (isClassical(a)) f.push('古典：要核對是不是同一次錄音');
  if (!tm) f.push(shopTitle(a) && titleMatch(shopTitle(a), p.name) ? '盤名跟卡片不同，但跟 Apple 那張相同' : '盤名不同'); else if (tm !== 'exact') f.push('盤名差版本字樣');
  if (!p.artists.some(x => vars.has(normalize(x)))) f.push('歌手名不同');
  const tail = !/[:／|]|\s\/\s/.test(a.album) && p.name.match(/^(.*?)\s*(?::|：|\s\/\s|\s\|\s)\s*(.+)$/);
  if (tail && normalize(tail[1]) === normalize(a.album) && !EDITION_TAIL.test(tail[2])) f.push('盤名後面多一段（可能是二合一）');
  if (year && p.year && p.year < year - 1) f.push(`Spotify 年份較早 ${p.year}`);
  const short = normalize(a.album) === normalize(a.artist) || normalize(a.artist).length <= 4 || normalize(a.album).length <= 3;
  if (short && year && p.year && Math.abs(p.year - year) > 2) f.push('同名或短名，年份差太多');
  if (p.type === 'COMPILATION' && !COMP.test(a.album)) f.push('Spotify 標成合輯');
  if (p.type === 'SINGLE' && p.n < 4) f.push('單曲');
  if (year && year < 1940) f.push('1940 年以前');
  if (p.markets === 0) f.push('舊編號，靠轉址播放');
  return f;
}
async function getJ(url, g, headers = {}) {
  for (let i = 0; i < 4; i++) {
    await g();
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(25000) });
      if (r.status === 404) return {};
      if (!r.ok) throw new Error('http ' + r.status);
      const j = await r.json(); if (j?.error?.code === 4) throw new Error('quota');
      return j;
    } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
async function spSearch(q, lang) {
  for (let i = 0; i < 4; i++) {
    if (stopped) return null;
    if (calls >= BUDGET) { stopped = `到了這次的上限 ${BUDGET} 次`; return null; }
    calls++; await gApi();
    if (!token || Date.now() - tokenAt > 45 * 60000) { token = process.env.DIP_SPLINK_API ? 'test' : await spotifyToken(); tokenAt = Date.now(); if (!token) { stopped = '拿不到 Spotify 權杖'; return null; } }
    const r = await fetch(`${API}/search?type=album&limit=10&market=TW&q=${encodeURIComponent(q)}`, { headers: { Authorization: 'Bearer ' + token, 'Accept-Language': lang }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r?.status === 429) { const w = +(r.headers.get('retry-after') || 60); if (w > 120) { stopped = `Spotify 額度用完（要等 ${w} 秒）`; return null; } await sleep((w + 1) * 1000); continue; }
    if (r?.status === 401) { token = ''; continue; }
    if (!r?.ok) { await sleep(2000); continue; }
    return (await r.json()).albums?.items || [];
  }
  return null;
}
const upc13 = u => { u = String(u || '').replace(/\D/g, ''); return u.length === 12 ? '0' + u : u; }; // Spotify 的 upc 是 13 碼，12 碼要補 0

async function resolve(a, kvNow) {
  const e = entryOf(a), lang = langOf(a.artist + ' ' + a.album), card = { artist: a.artist, album: a.album };
  const seen = new Set(e.rejected || []), cands = [], unusable = []; let failed = false, needApi = false, linked = null;
  const consider = async (id, via) => {
    if (!id || seen.has(id) || linked) return; seen.add(id);
    const p = await albumPage(id);
    if (!p) { failed = true; return; }
    if (p.gone) return;
    if (p.tw === false || (p.markets === 0 && !(p.play >= 0.8))) { unusable.push(`${p.name}（${p.tw === false ? '台灣不能播' : '已不能播'}）${id}`); return; }
    const flags = flagsOf(a, p);
    if (!flags.length) linked = { ...p, via }; else cands.push({ id: p.id, name: p.name, type: p.type, year: p.year, artists: p.artists, n: p.n, c: p.c, who: p.who, tracks: p.tracks.slice(0, 40), via, flags });
  };
  const shop = shopTitle(a), okTitle = t => titleMatch(a.album, t) || (shop && titleMatch(shop, t));
  // 古典：Spotify／Deezer 常把作曲家掛成歌手，兩種都算合理（演出者留給人工審看）
  const fits = d => plausible(card, d, aliases) || (shop && plausible({ ...card, album: shop }, d, aliases)) || (isClassical(a) && a.composer && plausible({ artist: a.composer, album: shop || a.album }, d, aliases));
  const enough = () => linked || cands.some(c => c.via !== 'kv');
  const idIn = u => String(u || '').match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]{22})/)?.[1];

  await consider(idIn(kvNow?.spotifyUrl), 'kv');
  if (!enough() && a.identity?.rgMbid) {
    const j = await getJ(`${MB}/release?release-group=${a.identity.rgMbid}&inc=url-rels&fmt=json&limit=100`, gMb, { 'User-Agent': 'dip-vinyl-tools/1.0 ( album onboarding )' });
    if (!j) failed = true;
    for (const id of [...new Set((j?.releases || []).flatMap(r => (r.relations || []).map(x => idIn(x.url?.resource))).filter(Boolean))].slice(0, 4)) await consider(id, 'musicbrainz');
  }
  const byUpc = async u => { const items = await spSearch('upc:' + upc13(u), lang === 'en' ? 'en' : lang); if (!items) needApi = true; for (const x of (items || []).slice(0, 2)) await consider(x.id, 'upc'); };
  if (!enough() && /^\d{12,13}$/.test(String(a.identity?.upc || ''))) await byUpc(a.identity.upc);
  if (!enough()) {
    const alt = aliases[a.artist], q = s => s.replace(/"/g, ''), hits = new Map();
    for (const s of [...(shop ? [`${a.artist} ${shop}`] : []), `artist:"${q(a.artist)}" album:"${q(a.album)}"`, `${a.artist} ${a.album}`, ...(alt ? [`${alt} ${a.album}`] : [])]) {
      const j = await getJ(`${DZ}/search/album?limit=10&q=${encodeURIComponent(s)}`, gDz); if (!j) { failed = true; continue; }
      for (const x of j.data || []) if (okTitle(x.title) || fits({ upc: '1', title: x.title, artist: x.artist?.name })) hits.set(x.id, x);
      if (hits.size) break;
    }
    const upcs = new Set();
    for (const x of [...hits.values()].slice(0, 3)) {
      const d = await getJ(`${DZ}/album/${x.id}`, gDz); if (!d) { failed = true; continue; }
      if (d.upc && fits({ upc: d.upc, title: d.title, artist: d.artist?.name, contributors: (d.contributors || []).map(c => c.name) })) upcs.add(upc13(d.upc));
    }
    upcs.delete(upc13(a.identity?.upc));
    for (const u of [...upcs].slice(0, 2)) if (!enough()) await byUpc(u);
  }
  if (!enough()) {
    const t = a.album.replace(/"/g, ''), vars = nameVariants(a.artist, aliases), qs = [a.artist, aliases[a.artist]].filter(Boolean).map(n => `album:"${t}" artist:"${n.replace(/"/g, '')}"`);
    // 卡片盤名常是我們自己整理的寫法，Spotify 用的是唱片公司的正式盤名、古典還把歌手掛成作曲家；Apple 那邊記下的盤名就是正式名，拿它只查盤名
    //（Fazil Say《Mozart: Piano Sonatas》→《Mozart: Piano Sonatas, K. 330, 331 "Alla turca" & 333 "Linz"》，掛 Mozart）
    if (shop) qs.unshift(`album:"${shop.replace(/"/g, '')}"`);
    if (lang !== 'en') qs.push(`album:"${t}"`); // 中日韓：Spotify 常用羅馬拼音藝人名，只用盤名再查一次
    for (const q of qs) {
      if (enough()) break;
      const items = await spSearch(q, lang); if (!items) { needApi = true; continue; }
      const ok = items.filter(x => (x.artists || []).some(y => vars.has(normalize(y.name))) && okTitle(x.name));
      const near = items.filter(x => !ok.includes(x) && fits({ upc: '1', title: x.name, artist: x.artists?.[0]?.name, contributors: (x.artists || []).map(y => y.name) }));
      for (const x of [...ok, ...near].slice(0, 4)) await consider(x.id, 'text');
    }
  }
  e.checkedAt = now(); delete e.candidates;
  if (linked) Object.assign(e, { status: 'linked', id: linked.id, name: linked.name, via: linked.via, reviewed: false, note: `自動：盤名與歌手完全相同（${linked.name}，${linked.year}）` });
  else if (cands.length) Object.assign(e, { status: 'review', candidates: cands.slice(0, 5), note: '' });
  else if (needApi || failed) Object.assign(e, { status: 'deferred', note: needApi ? 'Spotify 額度不夠，還沒搜' : '來源連不到，還沒查完' });
  else Object.assign(e, { status: 'none', id: null, via: 'searched', reviewed: false, note: 'MusicBrainz、條碼、藝人＋盤名都查過，' + (unusable.length ? '只找到不能播的：' + unusable.slice(0, 3).join('、') : 'Spotify 沒有') });
}

const todo = albums.filter(a => ['todo', 'deferred'].includes(entryOf(a).status));
let kv = {};
if (process.env.CLOUDFLARE_API_TOKEN && todo.length) { try { kv = await kvGet(todo.map(a => kvKeyOf(a.artist, a.album))); } catch (e) { console.log('（' + e.message + '，略過 KV 這個來源）'); } }
let at = 0, n = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (at < todo.length && Date.now() < DEADLINE) {
    const a = todo[at++];
    try { await resolve(a, kv[kvKeyOf(a.artist, a.album)]); } catch (e) { console.log(`✘ ${a.artist} — ${a.album}：${e.message}`); }
    save(); if (++n % 10 === 0) console.log(`${n}/${todo.length}，Spotify 搜尋 ${calls} 次`);
  }
}));
save();
console.log(`查了 ${n} 張，Spotify 搜尋 ${calls} 次${stopped ? `；${stopped}` : ''}`);
summary();

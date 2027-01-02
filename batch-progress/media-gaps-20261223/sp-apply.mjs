// Spotify 補連結寫入 KV（cover6:*）。來源優先序：UPC 搜尋 > Wikidata > 藝人頁 > MusicBrainz > 藝人目錄 API > ListenBrainz > 文字搜尋 > 審核通過的近似候選。
// 寫入前最後一道關：專輯公開頁還在、台灣可播（不是 false）；自動來源須盤名 titleMatch。
// nourl（已有 KV）只補 spotifyUrl＋spotifyFix；nokey 新建 {imageUrl(Spotify 640), spotifyUrl, coverSource:'spotify', spotifyFix}。
// 先備份 before-<tag>.json，寫完記 applied-<tag>.json。用法：node sp-apply.mjs <tag> [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { titleMatch, normalize } from '../spotify-fill-20261106/match.mjs';
import { spAlbum } from './sp-page.mjs';
import { liveReplacement } from './sp-live.mjs';
import { isClassicalKv } from './pv-risk.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const TAG = process.argv[2]; const DRY = process.argv.includes('--dry');
if (!TAG) { console.error('usage: sp-apply.mjs <tag> [--dry]'); process.exit(1); }
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(r => [r.kvKey, r]));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
// 2027-01-02：以前掛過又撤下的卡，只擋同一個 ID；主線後來逐軌核過收下別張的（rules main-0xxx）放行（Big Bill Broonzy《Sings Country Blues》）
const appliedIds = new Map(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + f, 'utf8'))) { if (!appliedIds.has(x.key)) appliedIds.set(x.key, new Set()); appliedIds.get(x.key).add(String(x.id || x.url || x.spotifyUrl || '').match(/[A-Za-z0-9]{22}/)?.[0] || ''); }
const appliedBefore = { has: key => { const s = appliedIds.get(key); if (!s) return false; const v = [verdicts['retro:' + key], verdicts[key]].find(v => v?.verdict === 'accept' && /^main-0/.test(v.rules || '') && v.id); return !v || s.has(v.id) || s.has(''); } };
const verdicts = fs.existsSync(D + 'sp-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'sp-verdicts.json', 'utf8')) : {};
// 審核只因「可播市場 0（舊 ID）」退回的：專輯身分沒問題，找得到現行版就用現行版
const zeroMk = new Set(fs.existsSync(D + 'sp-rejected-zero-markets.json') ? JSON.parse(fs.readFileSync(D + 'sp-rejected-zero-markets.json', 'utf8')) : []);
// 每張卡收集所有來源的候選，完全同名優先、再依來源優先序；逐一驗證到第一個「頁面還在、台灣可播」的。
const SRC_ORDER = ['search-upc', 'wikidata', 'artist-page', 'musicbrainz', 'artist-albums-api', 'web-search', 'listenbrainz', 'search-text', 'xlang-manual']; // xlang-manual：非古典卡一律先審（title-other-language）；古典卡靠 retro 題 accept 才放行
const cands = new Map();
// 審核通過的 ID 若已由某來源提過，就把那一筆升成 reviewed（12-23 09:15：Iron Maiden 2015 Remaster 審過 accept，
// 但 sp-mb 已先提同一個 ID（how=edition），reviewed 那筆被去重吃掉，排序落在已死的 1998 版後面）
const offer = (key, id, via, how, name) => { if (!key || !id) return; if (!cands.has(key)) cands.set(key, []); const L = cands.get(key); const old = L.find(c => c.id === id); if (!old) L.push({ key, id, via, how: how || '', name }); else if (how === 'reviewed' && old.how !== 'reviewed') { old.how = 'reviewed'; old.via = via; } };
// rv-items 換 ID 出題時把舊裁定移到 prev:<鍵>:<舊ID>；那個舊 ID 的否決仍有效
const prevRej = new Set(Object.entries(verdicts).filter(([k, v]) => k.startsWith('prev:') && v.verdict !== 'accept').map(([k]) => k.slice(5)));
for (const r of readJsonl('sp-search.jsonl')) if (r.found) offer(r.kvKey, r.id, r.via, r.how, r.name);
for (const r of readJsonl('sp-wd.jsonl')) if (r.found) offer(r.kvKey, r.id, 'wikidata', r.how, r.name);
for (const r of readJsonl('sp-crawl.jsonl')) if (r.found) offer(r.kvKey, r.id, 'artist-page', r.how, r.name);
for (const r of readJsonl('sp-mb.jsonl')) if (r.url) offer(r.kvKey, r.id, 'musicbrainz', r.how, r.title);
for (const r of readJsonl('sp-mbdump.jsonl')) if (r.found) offer(r.kvKey, r.id, 'musicbrainz', r.how, r.name); // 12-24：MusicBrainz 整包資料庫離線比對
for (const r of readJsonl('sp-albums.jsonl')) if (r.found) offer(r.kvKey, r.id, 'artist-albums-api', r.how, r.name);
for (const r of readJsonl('sp-ws.jsonl')) if (r.found) offer(r.kvKey, r.id, 'web-search', r.how, r.name); // 12-25：網路搜尋逐張找專輯頁（sp-ws.mjs 核過藝人與盤名）
for (const r of [...readJsonl('sp-official-pages.jsonl'), ...readJsonl('sp-official-artists.jsonl')]) if (!(r.m === 'near' && /^(various artists|original soundtrack|soundtrack)$/i.test(r.by || ''))) offer(r.kvKey, r.id, 'artist-page', titleMatch(inv.get(r.kvKey)?.album || '', r.name) === 'exact' && normalize(r.by) === normalize(inv.get(r.kvKey)?.artist || '') ? 'exact' : 'official-title', r.name); // 12-28：用 Apple 正式盤名重比歌手頁；盤名或歌手跟卡片不同的一律先審
for (const r of readJsonl('sp-official-search.jsonl')) if (r.found) offer(r.kvKey, r.id, r.via, r.how, r.name); // 12-28：Apple 正式盤名／條碼搜尋；how=official-title 一律先審
for (const r of readJsonl('sp-lb.jsonl')) if (r.found) offer(r.kvKey, r.id, 'listenbrainz', r.how, r.name);
// 12-24：跨語言盤名人工配對（Boomerang↔ブーメラン、失語的鱷魚社會↔The Crocodile Society of Aphasia），how=xlang 一律交審核
for (const r of readJsonl('sp-xlang.jsonl')) if (r.found) offer(r.kvKey, r.id, 'xlang-manual', r.how, r.name);
// 審核通過的近似候選／高風險候選（rv-batches 裡帶 id；裁定只對那一個 id 有效）
const rvId = new Map(), retroSeen = new Set(); // retroSeen＝古典題問過的 key:id
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => f.startsWith('sp-'))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (x.id) { rvId.set(x.k, x); if (x.k.startsWith('retro:')) retroSeen.add(x.k.slice(6) + ':' + x.id); }
for (const [k, v] of Object.entries(verdicts)) if (v.verdict === 'accept' && !/^(prev|retro)/.test(k) && (v.id || rvId.has(k))) offer(k, v.id || rvId.get(k).id, 'review-' + (rvId.get(k)?.via || ''), 'reviewed', ''); // 12-28：以裁定上的 id 為準（改判成別張時，題目檔的 id 是被退掉的那張）
for (const [k, v] of Object.entries(verdicts)) if (v.verdict === 'accept' && k.startsWith('retro:') && (v.id || rvId.has(k))) offer(k.slice(6), v.id || rvId.get(k).id, 'review-retro', 'reviewed', ''); // 12-28：古典題收下的也直接當候選
// 12-28：退過的 key:id 全部記住（含改判時移到 prev-unsure: 的），不重複出題；同一張後來收下的不算
const rejIds = new Set(), base = k => k.replace(/^((prev-unsure|prev|retro):)+/, '').replace(/\++$/, '');
for (const [k, v] of Object.entries(verdicts)) if (v.id && v.verdict === 'reject') rejIds.add(base(k) + ':' + v.id);
for (const [k, v] of Object.entries(verdicts)) if (v.id && v.verdict === 'accept' && !k.startsWith('prev')) rejIds.delete(base(k) + ':' + v.id);
const rank = c => (c.how === 'reviewed' ? 0 : c.how === 'exact' ? 1 : 2) * 10 + Math.max(0, SRC_ORDER.indexOf(c.via));
// 12-23（11:35 UTC 記）：Esplendor Geométrico《Comisario de la luz》被 ListenBrainz 對到《Comisario De La Luz: Blanco De Fuerza》（三卷合輯），
// titleMatch 把冒號後面當副標、算 exact。Spotify 盤名＝卡片盤名＋「: 其他字」或「 / 其他字」、而且那段不是版本字樣時，一律交審核。
const EDITION_TAIL = /remaster|edition|version|deluxe|expanded|anniversary|mono|stereo|bonus|reissue|original|soundtrack|score|o\.?s\.?t|live at|vol\.|volume|\d{4}/i;
// 同日補「 | 」：Farmers Manual《fsck》→《Fsck | Less》（fsck 十段＋另一張 Less 的五首）
const extraTail = (cardTitle, spName) => { if (/[:／|]|\s\/\s/.test(cardTitle || '')) return false; const m = String(spName || '').match(/^(.*?)\s*(?::|：|\s\/\s|\s\|\s)\s*(.+)$/); return !!(m && normalize(m[1]) === normalize(cardTitle) && !EDITION_TAIL.test(m[2])); };
const isComp = s => /best|greatest|hits|collection|anthology|essential|精選|ベスト|golden|selected|retrospective|story of/i.test(s || '');
const pick = new Map();
const plan = [];
const skipped = [];
const risky = [];
const classicalPending = []; // 古典卡待出 retro 題（sp-classical-retro.mjs 讀）
// 2027-01-01：rejected.json 是整張卡不再配，但當時退的只是某一張錯的；之後主線逐軌核過收下別張的（rules main-0xxx）放行
for (const [key, L] of cands) {
  const card = inv.get(key);
  if (!card || card.spotify === 'url' || (rejected.has(key) && !/^main-0/.test((verdicts['retro:' + key]?.verdict === 'accept' ? verdicts['retro:' + key] : verdicts[key]?.verdict === 'accept' ? verdicts[key] : {}).rules || '')) || appliedBefore.has(key)) continue;
  L.sort((a, b) => rank(a) - rank(b));
  let done = false;
  for (const p of L) {
    if (prevRej.has(key + ':' + p.id)) { skipped.push({ ...p, why: 'prev-review-reject' }); continue; }
    if (rejIds.has(key + ':' + p.id)) { skipped.push({ ...p, why: 'review-reject (earlier)' }); continue; }
    const page = await spAlbum(p.id);
    if (!page || page.gone) { skipped.push({ ...p, why: 'page-gone' }); continue; }
    if (page.tw === false) { skipped.push({ ...p, why: 'not-in-TW' }); continue; }
    const v = verdicts[key], vid = v?.id || rvId.get(key)?.id;
    const zeroRej = !!(v && vid === p.id && v.verdict !== 'accept' && zeroMk.has(key));
    // 可播市場 0 的舊 ID：先找台灣可播的現行版；找不到時，曲目能轉連結（本機市場 ≥80% 可播）才沿用舊 ID，否則跳過
    let use = page, relive = null;
    if (page.markets === 0) {
      const pp = await spAlbum(p.id, { needPlayable: true });
      relive = await liveReplacement(pp, card);
      if (relive) use = relive;
      else if (zeroRej || !(pp.play >= 0.8)) { skipped.push({ ...p, why: `dead-id markets 0 play ${pp.play}` }); continue; }
    }
    // 古典卡（12-23 起）：同一位演奏家／指揮常錄同一曲目好幾次，盤名＋藝人對得上不代表是卡片那一次錄音。
    // 只認「古典規則」版審核（題目 k = retro:<key>，sp3 起）對這個 id 的 accept；沒出過題的先出題，舊審核的 accept 也要重審。
    if (relive && rejIds.has(key + ':' + use.id)) { skipped.push({ ...p, why: 'review-reject (earlier, relive)' }); continue; }
    let classicalOk = false;
    if (isClassicalKv(key)) {
      const rv = verdicts['retro:' + key], rItem = rv?.id ? { id: rv.id } : rvId.get('retro:' + key);
      if (rItem && rItem.id === use.id && rv) {
        if (rv.verdict !== 'accept') { skipped.push({ ...p, why: 'classical-recheck-reject ' + (rv.reason || '').slice(0, 60) }); continue; } // 12-28：退的只是這一張，繼續看下一個候選
        classicalOk = true;
      } else if (!rItem || (rv && rv.verdict !== 'accept' && !retroSeen.has(key + ':' + use.id))) { // 12-28：上一張被退、這張沒問過 → 重新出題
        classicalPending.push({ k: 'retro:' + key, card: `${card.artist} — ${card.album} (${card.year})`, spotify: `${(use.artists || []).map(a => a.name).join(', ')} — ${use.name} (${use.date?.year || use.year}, ${use.type}, ${use.n} 軌, 台灣可播 ${use.tw})`, id: use.id, flags: 'classical-recording' + (relive ? `, relive (原候選 ${p.id} 是舊 ID)` : ''), via: p.via });
        done = true; break;
      } else { skipped.push({ ...p, why: `classical-recheck-pending (asked ${rItem.id})` }); continue; } // 12-28：別擋住後面的候選
    }
    // 裁定只對出題時那一個 id 有效：舊 ID 或（換成現行版後再審的）現行版 ID
    if (!classicalOk && v && (vid === p.id || (relive && vid === relive.id))) { // 12-28：古典題重審收下的，不再被更早的一般裁定擋住
      if (v.verdict !== 'accept' && !(zeroRej && relive && vid === p.id)) { skipped.push({ ...p, why: 'review-reject ' + (v.reason || '').slice(0, 60) }); continue; }
      // 審過的是舊 ID、現行版只有版本後綴相符：不自動換（極少數，記下來）
      if (relive && vid === p.id && relive.how !== 'exact') { skipped.push({ ...p, why: `relive-edition ${relive.id} ${relive.name}` }); continue; }
    } else if (!classicalOk) {
      // 高風險 → 交審核（2026-12-23：版本後綴放太寬，冨田勲 Planets→2011 重錄 Ultimate Edition、Silent Hill→另一款遊戲原聲、Ravel Bolero→2025 電影原聲）
      const flags = [];
      const howUse = relive ? (titleMatch(card.album, use.name) === 'exact' ? 'exact' : 'edition') : p.how;
      if (howUse !== 'exact') flags.push(howUse.includes('artist-component') ? 'artist-is-leader-or-member' : howUse.includes('spname') ? 'artist-name-differs' : howUse === 'xlang' ? 'title-other-language' : howUse === 'tracklist' ? 'title-differs-same-tracklist' : howUse.includes('mbtitle') ? 'title-via-mb-release-name' : howUse.includes('prefix') ? 'artist-prefix' : 'edition-suffix'); // mbtitle：12-24 sp-lb --mbrel
      else if (extraTail(card.album, use.name)) flags.push('title-tail-after-colon-or-slash (twofer?)');
      const self = normalize(card.album) === normalize(card.artist) || normalize(card.artist).length <= 4 || normalize(card.album).length <= 3;
      if (self && card.year && use.year && Math.abs(use.year - card.year) > 2) flags.push('self-titled-or-short-name-year-gap');
      if (use.type === 'SINGLE' && use.n <= 3) flags.push('single-not-album?'); // 12-28：Horace Andy《Skylarking》、張清芳《激情過後》等整張專輯接到同名單曲
      if (use.type === 'COMPILATION' && !isComp(card.album)) flags.push('compilation-type');
      if (card.year && card.year < 1940) flags.push('pre-1940-card (classical work?)');
      if (flags.length) { risky.push({ k: key, card: `${card.artist} — ${card.album} (${card.year})`, spotify: `${(use.artists || []).map(a => a.name).join(', ')} — ${use.name} (${use.date?.year || use.year}, ${use.type}, ${use.n} 軌, 台灣可播 ${use.tw})`, id: use.id, flags: flags.join(', ') + (relive ? `, relive (原候選 ${p.id} 是舊 ID)` : ''), via: p.via }); done = true; break; }
    }
    if (p.how !== 'reviewed' && !titleMatch(card.album, use.name) && !p.how?.startsWith?.('alias') && !relive) {
      if (![...SRC_ORDER].includes(p.via) || !p.how) { skipped.push({ ...p, why: 'title-recheck ' + use.name }); continue; }
    }
    pick.set(key, p);
    plan.push({ key, artist: card.artist, album: card.album, kv: card.spotify, url: 'https://open.spotify.com/album/' + use.id, id: use.id, spName: use.name, spYear: use.year, spArtists: use.artists.map(a => a.name), via: p.via + (relive ? '+relive' : ''), how: p.how, img: use.img, ...(relive ? { relivedFrom: p.id } : {}), ...(use.markets === 0 ? { relinked: true } : {}) });
    done = true; break;
  }
}
fs.writeFileSync(D + 'sp-risky.json', JSON.stringify(risky, null, 1));
fs.writeFileSync(D + 'sp-classical-pending.json', JSON.stringify(classicalPending, null, 1));
console.log(`cards with candidates ${cands.size}, plan ${plan.length}, risky→review ${risky.length}, classical→retro ${classicalPending.length}, skipped ${skipped.length}`);
fs.writeFileSync(D + `sp-plan-${TAG}.json`, JSON.stringify(plan, null, 1));
fs.writeFileSync(D + `sp-skipped-${TAG}.json`, JSON.stringify(skipped, null, 1));
if (DRY || !plan.length) process.exit(0);

// 備份現值
const before = {};
for (let i = 0; i < plan.length; i += 100) {
  const keys = plan.slice(i, i + 100).map(p => p.key);
  const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys }) })).json();
  if (!j.success) throw new Error('bulk get ' + JSON.stringify(j.errors));
  for (const k of keys) before[k] = j.result?.values?.[k] ?? null;
}
fs.writeFileSync(D + `sp-before-${TAG}.json`, JSON.stringify(before, null, 1));
const writes = [];
// 12-23 10:56 UTC：KV 期間已被正式站補上連結的卡，記進 sp-applied-kvfilled.json（檔名符合各支腳本讀「已寫入」的 /^sp-applied-.*\.json$/），
// 讓 sp-crawl／sp-mb／rv-items 等當成已解決，不再每波都進計畫（w13～w15 同一批 14 張，正式站配的 ID 與我們找到的相同）。累計寫入數不含這個檔。
const kvFilled = [];
for (const p of plan) {
  const old = before[p.key];
  let o = null; try { o = old == null ? null : (typeof old === 'string' ? JSON.parse(old) : old); } catch { o = null; }
  if (o && o.spotifyUrl) { kvFilled.push({ key: p.key, url: o.spotifyUrl, ours: p.url, prod: true }); continue; } // 期間已被正式站補上 → 不覆蓋
  // 舊值沒封面（7 天／3 小時的查無快取）就順手補 Spotify 封面，前台才會存本機快取、卡面也有圖
  const val = o ? { ...o, ...(o.imageUrl ? {} : { imageUrl: p.img || null, coverSource: 'spotify' }), spotifyUrl: p.url, spotifyFix: 'media-gaps-20261223' } : { imageUrl: p.img || null, spotifyUrl: p.url, coverSource: 'spotify', spotifyFix: 'media-gaps-20261223' };
  delete val.spotifyUnchecked;
  writes.push({ key: p.key, value: JSON.stringify(val) });
}
for (let i = 0; i < writes.length; i += 1000) {
  const j = await (await fetch(KV + '/bulk', { method: 'PUT', headers: H, body: JSON.stringify(writes.slice(i, i + 1000)) })).json();
  if (!j.success || j.result?.unsuccessful_keys?.length) throw new Error('bulk put ' + JSON.stringify(j.errors) + ' unsuccessful ' + JSON.stringify(j.result?.unsuccessful_keys?.slice(0, 5)));
}
// KV 寫入約 1 分鐘後才全球可讀：讀回驗證要隔 90 秒以上（立刻讀會讀到舊值，還會被邊緣快取 60 秒）
fs.writeFileSync(D + `sp-applied-${TAG}.json`, JSON.stringify(plan.filter(p => writes.some(w => w.key === p.key)).map(p => ({ key: p.key, url: p.url, spName: p.spName, via: p.via, how: p.how })), null, 1));
{ const f = D + 'sp-applied-kvfilled.json'; const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; const seen = new Set(prev.map(x => x.key)); for (const x of kvFilled) if (!seen.has(x.key)) prev.push(x); fs.writeFileSync(f, JSON.stringify(prev, null, 1)); }
console.log(`KV written ${writes.length}, already filled by production ${kvFilled.length}`);

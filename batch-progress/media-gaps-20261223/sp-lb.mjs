// Spotify 缺口卡 × ListenBrainz labs「spotify-id-from-metadata」（免 Spotify 配額）：
// 藝人＋專輯＋曲名 → Spotify 單曲 ID → 單曲公開頁 albumOfTrack → 專輯公開頁驗證（盤名、藝人、年份、台灣可播、非單曲）。
// 曲名來源：Apple 試聽索引已覆核的試聽曲（previewTrackName）→ 本輪辨識的 Deezer／Apple 曲目 → Deezer 專輯曲目。
// 輸出 sp-lb.jsonl（逐張寫、可續跑）。用法：node sp-lb.mjs [--limit=N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { spAlbum, spTrack } from './sp-page.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-lb.jsonl';
const LIMIT = +(process.argv.find(a => a.startsWith('--limit='))?.split('=')[1] || 0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const resolved = new Set();
for (const f of ['sp-wd.jsonl', 'sp-albums.jsonl', 'sp-search.jsonl', 'sp-crawl.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
for (const r of readJsonl('sp-mb.jsonl')) if (r.url) resolved.add(r.kvKey);
// --deep（12-23 10:59 UTC）：一般模式每張卡只問前兩首（試聽曲、Deezer 熱門度最高的）——最紅的歌最常被收進精選／合輯，
// ListenBrainz 對到的 Spotify 單曲就落在別張上（未命中 5,812 張裡 1,035 張是這樣，title-other 1,725 次）。
// 深挖模式：一般模式沒找到的卡，改問第 3～6 首（只在原盤上的歌較可能對到原盤），每張最多查 6 個 Spotify 單曲。
const DEEP = process.argv.includes('--deep');
// --mbrel（12-24）：曲名改用 sp-mbrel.json——卡片封面那張 MusicBrainz 發行的原盤曲目，不用辨識候選借來的曲名
// （伍佰《順流逆流》借到的是 Apple 候選《愛你伍佰年: 3》的〈真世界〉〈白鴿〉，曲名錯了怎麼查都對不上）。
// 每張問 3 首（長度最長、沒問過的，較可能是只在原盤上的歌）；盤名對不上的那張，比對曲目是否整張收在裡面（title-contains，交審核）。
const MBREL = process.argv.includes('--mbrel');
// --spname（12-24 店主「繼續把連結補齊」）：先前送出去的藝人名只有卡片寫法（浅川マキ），Spotify 上叫 Maki Asakawa 的一律對不上。
// 改送「已知 Spotify 藝人 ID 的頁面名字」和 artist-romanization 的別名，曲名把所有來源合起來（原盤曲目優先）。
// 命中的標 how +spname；藝人名若只靠 Spotify 名字對上，sp-apply 一律交審核。
const SPNAME = process.argv.includes('--spname');
const mbrel = (MBREL || SPNAME) && fs.existsSync(D + 'sp-mbrel.json') ? JSON.parse(fs.readFileSync(D + 'sp-mbrel.json', 'utf8')) : {};
const lbRows = readJsonl('sp-lb.jsonl');
const done = new Set(lbRows.filter(r => !r.err && (DEEP ? r.via === 'listenbrainz-deep' : MBREL ? r.via === 'listenbrainz-mbrel' : SPNAME ? r.via === 'listenbrainz-spname' : true)).map(r => r.kvKey));
const triedTracks = new Map(); for (const r of lbRows) if (!r.err) { if (!triedTracks.has(r.kvKey)) triedTracks.set(r.kvKey, new Set()); for (const x of r.tracks || []) triedTracks.get(r.kvKey).add(x); }
const foundLb = new Set(lbRows.filter(r => r.found).map(r => r.kvKey));
// 本輪各波已寫入（含正式站已補的 sp-applied-kvfilled）的卡不再查
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key || a);
const idf = new Map(); for (const r of readJsonl('identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const VA = /^(various artists?|v\.?\s*a\.?|群星|合輯|오리지널|オムニバス)$/i;

// ── 名稱前綴關係（Wu Bai ↔ Wu Bai & China Blue）：只在盤名完全相同、年份差 ≤1 時放行（同 sp-search）
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function prefixRel(a, b) {
  a = String(a || '').toLowerCase().trim(); b = String(b || '').toLowerCase().trim();
  if (a.length < 3 || b.length < 3) return false;
  const re = x => new RegExp('^' + esc(x) + '\\s*(&|and|with|\\+|,|feat\\.?|featuring|/)\\s', 'i');
  return re(a).test(b) || re(b).test(a);
}

// ── Deezer 專輯曲目（只在前兩種來源都沒有曲名時才打；與辨識程序共用 IP 額度，放慢）
let dzNext = 0;
async function dzTracks(id) {
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, dzNext); dzNext = at + 700; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(`https://api.deezer.com/album/${id}/tracks?limit=100`, { signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      if (j?.error) throw new Error('dz ' + j.error.code);
      return (j.data || []).map(t => ({ title: t.title_short || t.title, rank: t.rank || 0, pos: t.track_position || 0 }));
    } catch { await sleep(3000 * (i + 1)); }
  }
  return [];
}

// ── ListenBrainz：一次送多筆，回傳順序與送出相同
let lbNext = 0;
async function lb(queries) {
  for (let i = 0; i < 5; i++) {
    const now = Date.now(); const at = Math.max(now, lbNext); lbNext = at + 1200; if (at > now) await sleep(at - now);
    try {
      const r = await fetch('https://labs.api.listenbrainz.org/spotify-id-from-metadata/json', { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(queries) });
      if (r.status === 429) { await sleep(10000 * (i + 1)); continue; }
      if (!r.ok) throw new Error('lb ' + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || j.length !== queries.length) throw new Error('lb shape');
      return j.map(x => x.spotify_track_ids || []);
    } catch { await sleep(4000 * (i + 1)); }
  }
  return null;
}

const mbTracks = fs.existsSync(D + 'sp-mbtracks.json') ? JSON.parse(fs.readFileSync(D + 'sp-mbtracks.json', 'utf8')) : {};
const spIds = SPNAME ? JSON.parse(fs.readFileSync(D + 'sp-artist-ids-all.json', 'utf8')) : {};
const COMPOSERS = /^(various artists|ludwig van beethoven|johann sebastian bach|wolfgang amadeus mozart|robert schumann|gustav mahler|modest mussorgsky|george frideric handel|gaetano donizetti|jean-philippe rameau|johannes brahms|franz schubert|frédéric chopin|claude debussy|maurice ravel|igor stravinsky|antonio vivaldi|joseph haydn|franz liszt|richard wagner|giuseppe verdi|richard strauss|pyotr ilyich tchaikovsky|sergei rachmaninoff|antonín dvořák|jean sibelius|anton bruckner|giacomo puccini)$/i;
function spNames(c) {
  const out = [], seen = new Set([normalize(c.artist)]);
  const push = n => { const k = normalize(n || ''); if (k && !seen.has(k) && !COMPOSERS.test(n)) { seen.add(k); out.push(n); } };
  for (const id of spIds[c.artist] || []) { const f = `${D}sp-pages/artist-${id}.json`; if (fs.existsSync(f)) push(JSON.parse(fs.readFileSync(f, 'utf8')).name); }
  const al = aliases[c.artist]; for (const v of Array.isArray(al) ? al : typeof al === 'string' ? [al] : Object.values(al || {}).flat()) if (typeof v === 'string') push(v);
  return out.slice(0, 3);
}
// ── 待辦：沒有連結、沒被其他來源解掉、不是合輯卡；有曲名來源的先做
const todo = [];
let noSource = 0;
for (const c of inv) {
  if (c.spotify === 'url' || rejected.has(c.kvKey) || resolved.has(c.kvKey) || done.has(c.kvKey) || VA.test(c.artist.trim())) continue;
  if (DEEP && (!triedTracks.has(c.kvKey) || foundLb.has(c.kvKey))) continue; // 深挖只做一般模式問過、沒找到的
  if (MBREL) {
    const m = mbrel[c.kvKey];
    if (!m?.tracks?.length || foundLb.has(c.kvKey)) continue;
    const tried = triedTracks.get(c.kvKey) || new Set();
    const tl = [...new Set(m.tracks.slice().sort((a, b) => (b.ms || 0) - (a.ms || 0)).map(x => x.t).filter(Boolean))].filter(x => !tried.has(x)).slice(0, 3);
    if (!tl.length) continue;
    const titles = [c.album]; if (m.title && normalize(m.title) !== normalize(c.album)) titles.push(m.title);
    todo.push({ c, dz: null, titles, artists: [c.artist], tracks: tl, mb: m });
    continue;
  }
  const r = idf.get(c.kvKey);
  const dz = r?.best?.dz || r?.dz || null;
  const e = map[c.mapKey];
  const titles = [c.album], artists = [c.artist];
  if (e?.status === 'matched' && e.collectionName) titles.push(e.collectionName);
  if (r?.cls === 'auto') { if (dz?.title) titles.push(dz.title); if (r.best?.collectionName) titles.push(r.best.collectionName); if (dz?.artist) artists.push(dz.artist); if (r.best?.artistName) artists.push(r.best.artistName); }
  const tracks = [];
  if (e?.status === 'matched' && e.previewTrackName) tracks.push(e.previewTrackName);
  if (r?.cls === 'auto') {
    for (const t of (r.best?.rows || []).filter(x => !dz?.id || String(x.albumId) === String(dz.id)).sort((a, b) => (b.rank || 0) - (a.rank || 0))) tracks.push(t.title);
    for (const t of (r.best?.tracks || []).slice().sort((a, b) => (a.disc - b.disc) || (a.n - b.n))) tracks.push(t.name);
  } else if (r?.cls === 'review' && r.best) {
    // review 級（12-23 第三輪起）：只借曲名、不借盤名與藝人別名——候選可能是別張，找到的 Spotify 專輯仍要對得上卡片自己的盤名與藝人
    for (const t of (r.best?.tracks || []).slice().sort((a, b) => (a.disc - b.disc) || (a.n - b.n))) tracks.push(t.name);
  }
  // MusicBrainz 錄音搜尋（sp-mbtracks.mjs，12-23 起）：Deezer／Apple 都沒有曲名的卡，借 MB 的曲名（同樣只借曲名）
  if (!tracks.length && mbTracks[c.kvKey]?.tracks) tracks.push(...mbTracks[c.kvKey].tracks);
  if (!tracks.length && !(SPNAME && mbrel[c.kvKey]?.tracks?.length) && !(r?.cls === 'auto' && dz?.id)) { noSource++; continue; } // 沒曲名、也沒有 Deezer 專輯可抓曲目：先不寫列（辨識跑完後重跑可補）
  let tl = [...new Set(tracks.filter(Boolean))];
  if (SPNAME) {
    if (foundLb.has(c.kvKey)) continue;
    const names = spNames(c); if (!names.length) continue;
    const m = mbrel[c.kvKey];
    const mt = (m?.tracks || []).slice().sort((a, b) => (b.ms || 0) - (a.ms || 0)).map(x => x.t).filter(Boolean);
    tl = [...new Set([...mt.slice(0, 2), ...tl.slice(0, 2), ...mt.slice(2), ...tl.slice(2)])].slice(0, 4);
    if (!tl.length) continue;
    if (m?.title && !titles.some(x => normalize(x) === normalize(m.title))) titles.push(m.title);
    todo.push({ c, dz: null, names, titles: [...new Set(titles.filter(Boolean))], artists: [...new Set(artists.filter(Boolean))], tracks: tl });
    continue;
  }
  if (DEEP) { const tried = triedTracks.get(c.kvKey) || new Set(); tl = tl.filter(x => !tried.has(x)).slice(0, 4); if (!tl.length && !(r?.cls === 'auto' && dz?.id)) continue; }
  todo.push({ c, dz: r?.cls === 'auto' ? dz : null, titles: [...new Set(titles.filter(Boolean))], artists: [...new Set(artists.filter(Boolean))], tracks: tl });
}
todo.sort((a, b) => (b.tracks.length > 0) - (a.tracks.length > 0));
// --shard=i/n：分 n 份同時跑（各自寫同一個 jsonl，一行一筆）
const SHARD = process.argv.find(a => a.startsWith('--shard='))?.split('=')[1]?.split('/').map(Number);
if (SHARD) { const keep = todo.filter((_, i) => i % SHARD[1] === SHARD[0]); todo.length = 0; todo.push(...keep); }
if (LIMIT) todo.length = Math.min(todo.length, LIMIT);
console.log(`no track source yet ${noSource}; todo ${todo.length} (with track names ${todo.filter(t => t.tracks.length).length}, deezer-only ${todo.filter(t => !t.tracks.length && t.dz?.id).length})`);

// 卡片原盤曲目（MB）在 Spotify 那張的曲目裡依序出現幾首；長度兩邊都有時差 3 秒內才算（曲名一邊包含另一邊也算，例：「對白''再來一杯''」⊃「再來一杯」）
function overlap(mbTracks, spTracks) {
  const sp = spTracks.map(x => ({ k: normalize(x.t), s: x.s || 0 }));
  let last = -1, hit = 0, first = 0, end = 0, dur = 0;
  for (const m of mbTracks) {
    const k = normalize(m.t); if (!k) continue;
    const ms = Math.round((m.ms || 0) / 1000);
    const j = sp.findIndex((x, i) => i > last && x.k && (x.k === k || (k.length >= 2 && x.k.includes(k)) || (x.k.length >= 2 && k.includes(x.k))) && (!ms || !x.s || Math.abs(ms - x.s) <= 3));
    if (j < 0) continue;
    hit++; last = j; if (!first) first = j + 1; end = j + 1; if (ms && sp[j].s) dur++;
  }
  return { hit, of: mbTracks.length, first, end, dur, spN: sp.length };
}
let n = 0, hit = 0, lbCards = 0;
const BATCH = SPNAME ? 2 : DEEP || MBREL ? 5 : 10;
const NT = DEEP || SPNAME ? 4 : MBREL ? 3 : 2, NCHECK = DEEP || MBREL || SPNAME ? 6 : 4;
for (let i = 0; i < todo.length; i += BATCH) {
  const group = todo.slice(i, i + BATCH);
  for (const t of group) if (!t.tracks.length && t.dz?.id) {
    const tr = await dzTracks(t.dz.id);
    if (DEEP) { const tried = triedTracks.get(t.c.kvKey) || new Set(); for (const x of tr.slice().sort((a, b) => a.rank - b.rank)) if (!tried.has(x.title)) t.tracks.push(x.title); t.tracks = [...new Set(t.tracks)].slice(0, 4); continue; }
    for (const x of tr.slice().sort((a, b) => b.rank - a.rank).slice(0, 2)) t.tracks.push(x.title);
    for (const x of tr.filter(x => x.pos === 1)) t.tracks.push(x.title);
    t.tracks = [...new Set(t.tracks)];
  }
  // 每張最多 4 組查詢：{卡片藝人, 別名藝人} × {前兩首曲名}；別名藝人配別名盤名（Deezer／Apple 的拼法通常就是 Spotify 的拼法）
  const qs = [], owner = [];
  for (const t of group) {
    const pairs = SPNAME ? t.names.map(a => [a, t.c.album]) : [[t.c.artist, t.c.album]];
    const altA = t.artists.find(a => normalize(a) !== normalize(t.c.artist));
    if (altA && !SPNAME) pairs.push([altA, t.titles.find(x => normalize(x) !== normalize(t.c.album)) || t.c.album]);
    if (t.mb && t.titles[1]) pairs.push([t.c.artist, t.titles[1]]); // MB 發行名和卡片盤名不同（例：英文名）
    for (const [a, b] of pairs) for (const tr of t.tracks.slice(0, NT)) { qs.push({ artist_name: a, release_name: b, track_name: tr }); owner.push(t); }
  }
  let res = qs.length ? await lb(qs) : [];
  for (let k = 1; res === null && k <= 6; k++) { // LB 偶爾整段掛掉（12-23 02:00 曾掛數分鐘）：等 1–6 分鐘再試
    console.log(`lb failed at ${i}; wait ${k} min`); await sleep(60000 * k); res = await lb(qs);
  }
  if (res === null) { console.log(`lb failed at ${i}; skip batch (rerun later)`); continue; }
  const ids = new Map(group.map(t => [t, []]));
  res.forEach((arr, j) => { for (const id of arr) if (!ids.get(owner[j]).includes(id)) ids.get(owner[j]).push(id); });
  for (const t of group) {
    const c = t.c;
    const vars = nameVariants(c.artist, aliases); for (const a of t.artists) vars.add(normalize(a));
    const row = { kvKey: c.kvKey, artist: c.artist, album: c.album, year: c.year, spotify: c.spotify, found: false, via: DEEP ? 'listenbrainz-deep' : MBREL ? 'listenbrainz-mbrel' : SPNAME ? 'listenbrainz-spname' : 'listenbrainz', tracks: t.tracks.slice(0, NT), lbIds: ids.get(t).slice(0, DEEP ? 10 : 6), checked: [] };
    if (row.lbIds.length) lbCards++;
    const seenAlbum = new Set();
    for (const tid of row.lbIds.slice(0, NCHECK)) {
      const T = await spTrack(tid);
      if (!T || T.gone || !T.album?.id || seenAlbum.has(T.album.id)) continue;
      seenAlbum.add(T.album.id);
      const how = t.titles.map(x => titleMatch(x, T.album.name)).find(Boolean) || '';
      if (!how && MBREL && t.mb) {
        const P = await spAlbum(T.album.id, { needAll: true });
        const ov = P && !P.gone ? overlap(t.mb.tracks, P.tracksAll || []) : null;
        if (ov && ov.hit >= Math.min(3, t.mb.tracks.length) && ov.hit >= Math.ceil(t.mb.tracks.length * 0.6)) {
          // 從第 1 首開始、曲數只多 4 首以內、八成以上對上：同一張換了盤名（英文名、再版名、加收曲），標 found＋how=tracklist（sp-apply 一律交審核）；
          // 其餘（套裝、精選、卡片那張在中段）記 title-contains，額度日先確認 Spotify 沒有單出的版本再審。
          const same = ov.first === 1 && P.n <= ov.of + 4 && ov.hit >= 0.8 * ov.of && P.tw !== false && !(P.markets === 0 && (P.play ?? 0) < 0.5);
          row.checked.push({ id: T.album.id, name: T.album.name, year: T.album.year, n: P.n, tw: P.tw, type: P.type, bad: same ? '' : 'title-contains', ov });
          if (same) { Object.assign(row, { found: true, id: P.id, name: P.name, date: String(P.year), n: P.n, img: P.img, how: 'tracklist', spArtists: P.artists.map(a => a.name) }); break; }
          continue;
        }
      }
      if (!how) {
        // 盤名對不上：多半是精選／別張收錄同一首。只有中日韓盤（可能是譯名）且是 ALBUM 時留作近似候選給審核
        if ((CJK.test(c.album) || CJK.test(T.album.name)) && T.album.type === 'ALBUM') row.checked.push({ id: T.album.id, name: T.album.name, year: T.album.year, bad: 'title' });
        else row.checked.push({ id: T.album.id, name: T.album.name, year: T.album.year, bad: 'title-other' });
        continue;
      }
      const p = await spAlbum(T.album.id);
      if (!p || p.gone) { row.checked.push({ id: T.album.id, bad: 'gone' }); continue; }
      const why = [];
      const spSet = new Set((t.names || []).map(normalize));
      const cardArtist = p.artists.some(a => vars.has(normalize(a.name)));
      const exactArtist = cardArtist || p.artists.some(a => spSet.has(normalize(a.name)));
      const prefixArtist = !exactArtist && how === 'exact' && p.artists.some(a => t.artists.some(x => prefixRel(x, a.name))) && (!c.year || (p.year && Math.abs(p.year - c.year) <= 1));
      if (!exactArtist && !prefixArtist) why.push('artist');
      if (c.year && p.year && p.year < c.year - 1) why.push('early ' + p.year);
      if (p.tw === false) why.push('not-in-TW');
      if (p.type === 'SINGLE' && p.n < 4) why.push('single');
      if (p.type === 'COMPILATION' && !/best|greatest|collection|精選|ベスト|anthology/i.test(c.album)) why.push('compilation');
      row.checked.push({ id: p.id, name: p.name, year: p.year, n: p.n, tw: p.tw, type: p.type, bad: why.join(',') });
      // --mbrel：只靠 MB 發行名（不是卡片盤名）對上的標 +mbtitle，sp-apply 交審核——CAA 封面可能取自再版／合輯那張（Bola Sete《Ocean》的封面是 1999《Ocean Memories》）
      const viaMb = (MBREL || SPNAME) && !titleMatch(c.album, p.name);
      if (!why.length) { Object.assign(row, { found: true, id: p.id, name: p.name, date: String(p.year), n: p.n, img: p.img, how: (prefixArtist ? how + '+artist-prefix' : how) + (viaMb ? '+mbtitle' : '') + (SPNAME && !cardArtist ? '+spname' : ''), spArtists: p.artists.map(a => a.name) }); break; }
    }
    fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
    n++; if (row.found) hit++;
  }
  if (Math.floor(i / BATCH) % 10 === 9) console.log(`${n}/${todo.length} lb-mapped ${lbCards} hit ${hit}`);
}
console.log(`sp-lb done${DEEP ? ' (deep)' : MBREL ? ' (mbrel)' : SPNAME ? ' (spname)' : ''} ${n}, lb-mapped ${lbCards}, hit ${hit}`);

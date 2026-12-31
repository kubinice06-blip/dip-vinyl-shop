#!/usr/bin/env node
// 試聽改播「該專輯最紅的那首」（2026-11-05 店主：「試聽播出時都是播在該專輯最紅的歌或片段上」）。
//
// Apple 的 30 秒試聽片段由 Apple 決定，前台改不了起點；能改的是「播哪一首」。
// 以前 build-apple-audio-map／fix-cleaned-previews 一律取第一軌（previews[0]），
// 第一軌常是前奏、短曲或非主打。本工具改成：
//   熱度來源 1（主）：Deezer 單曲 rank（search/track 帶 artist:"" album:""，同名曲跨版本取最高）。
//   熱度來源 2（備）：Apple Music 專輯頁的熱門星號 showPopularityIndicator（同商店、Apple 自己的播放量）。
//   都查不到：保留原本那首；原本那首若是 60 秒以下的前奏／短曲，改成第一首 ≥90 秒的歌。
//
// 子命令（皆可中斷續跑，結果逐筆 append 進 JSONL）：
//   node scripts/popular-preview.mjs apple   <outDir> [--only=keys.json]   # iTunes lookup，10 張一批
//   node scripts/popular-preview.mjs deezer  <outDir> [--only=keys.json]   # Deezer rank
//   node scripts/popular-preview.mjs amp     <outDir>                      # Deezer 落空者抓 Apple Music 頁星號
//   node scripts/popular-preview.mjs pick    <outDir>                      # 合併 → picks.json＋報告
//   node scripts/popular-preview.mjs apply   <outDir> [--dry]              # 寫回 apple-audio-map＋manifest
//
// 新卡上架：manifest 寫好 preview（ready、Apple collectionId）後跑
//   node scripts/popular-preview.mjs manifest <manifest.json>
// 會就地把 preview.url 換成該盤最紅那首（同一 collectionId、同一商店），並寫 preview.trackName／popularity。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP_FILE = path.join(ROOT, 'data', 'apple-audio-map-v1.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- 文字正規化 ----------
const VARIANT_WORDS = 'remaster(?:ed)?|re-?master|mono|stereo|version|edit|mix|remix|live|demo|take|feat\\.?|featuring|ft\\.|with|bonus|single|explicit|clean|deluxe|from|soundtrack|original|instrumental|acoustic|session|radio|album|extended|reprise version|bbc|outtake|alternate|alt\\.?|early|rough|unreleased|mono mix|stereo mix|19\\d\\d|20\\d\\d';
const VARIANT_BRACKET = new RegExp(`[\\(\\[\\{（【][^\\)\\]\\}）】]*(?:${VARIANT_WORDS})[^\\)\\]\\}）】]*[\\)\\]\\}）】]`, 'gi');
const VARIANT_DASH = new RegExp(`\\s[-–—]\\s.*(?:${VARIANT_WORDS}).*$`, 'i');
const FLAG_VARIANT = /\b(demo|live|remix|instrumental|karaoke|a ?cappella|acapella|alternate|outtake|rough|take \d|session|rehearsal|bbc|radio edit|backing track|mono)\b/i;

export function normText(value) {
  return String(value || '').normalize('NFKD').toLowerCase()
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9㐀-鿿぀-ヿᄀ-ᇿ㄰-㆏가-힯Ͱ-ϿЀ-ԯ֐-ۿऀ-ॿ฀-๿]+/g, '');
}
// tier 1：只拿掉版本註記；tier 2：拿掉所有括號與破折號後綴
export function titleCore(title) {
  return normText(String(title || '').replace(VARIANT_BRACKET, ' ').replace(VARIANT_DASH, ' '));
}
export function titleBare(title) {
  return normText(String(title || '').replace(/[\(\[\{（【][^\)\]\}）】]*[\)\]\}）】]/g, ' ').replace(/\s[-–—]\s.*$/, ' '));
}
const ALBUM_EDITION = /[\(\[\{（【][^\)\]\}）】]*(?:remaster|deluxe|expanded|anniversary|reissue|edition|version|bonus|mono|stereo|legacy|collector|special)[^\)\]\}）】]*[\)\]\}）】]/gi;
function albumCore(value) {
  return normText(String(value || '').replace(ALBUM_EDITION, ' ').replace(/\s[-–—]\s.*(?:remaster|deluxe|edition|anniversary|version).*$/i, ' '));
}
function albumMatches(candidate, wanted) {
  const c = albumCore(candidate), w = albumCore(wanted);
  if (!c || !w) return false;
  if (c === w) return true;
  // 「OK Computer OKNOTOK 1997 2017」這類加尾巴的再版：開頭相同且原名夠長才算
  return w.length >= 6 && c.startsWith(w) && c.length - w.length <= 24;
}
function artistMatches(candidate, wanted) {
  const c = normText(candidate), w = normText(wanted);
  if (!c || !w) return false;
  return c === w || (Math.min(c.length, w.length) >= 3 && (c.includes(w) || w.includes(c)));
}
const mzaf = url => String(url || '').match(/mzaf_(\d+)/)?.[1] || '';

// ---------- I/O ----------
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
function readJsonl(file) {
  const out = new Map();
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { const row = JSON.parse(line); out.set(row.key, row); } catch (_) {}
  }
  return out;
}
const append = (file, row) => fs.appendFileSync(file, JSON.stringify(row) + '\n');

async function getJson(url, { tries = 6, label = '' } = {}) {
  let wait = 2000;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) });
      if (res.status === 403 || res.status === 429 || res.status >= 500) throw new Error(`http-${res.status}`);
      if (!res.ok) return { __error: `http-${res.status}` };
      const text = await res.text();
      const json = JSON.parse(text);
      if (json?.error?.code === 4) throw new Error('deezer-quota'); // Deezer 配額：回 200 但 error.code=4
      return json;
    } catch (e) {
      if (i === tries - 1) return { __error: String(e.message || e) };
      await sleep(wait); wait = Math.min(wait * 2, 60000);
    }
  }
}

function targetsFromMap(onlyFile) {
  const map = readJson(MAP_FILE).entries;
  const only = onlyFile ? new Set(readJson(onlyFile)) : null;
  const list = [];
  for (const [key, e] of Object.entries(map)) {
    if (e.status !== 'matched' || !e.collectionId || !e.previewUrl || e.previewOnly) continue; // previewOnly：借自精選輯，不能在那張裡重挑
    if (only && !only.has(key)) continue;
    list.push({ key, artist: e.artist, album: e.album, storefront: String(e.storefront || 'US').toUpperCase(), collectionId: String(e.collectionId), previewUrl: e.previewUrl, artistName: e.artistName || '', collectionName: e.collectionName || '' });
  }
  return list;
}

// ---------- 1. Apple lookup ----------
function appleTracks(results, cid) {
  return (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === cid && x.previewUrl)
    .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
    .sort((a, b) => (a.disc - b.disc) || (a.n - b.n));
}
async function cmdApple(outDir, onlyFile) {
  const file = path.join(outDir, 'apple.jsonl');
  const done = readJsonl(file);
  const todo = targetsFromMap(onlyFile).filter(t => !done.has(t.key));
  console.log(`apple: ${done.size} done, ${todo.length} todo`);
  const byStore = new Map();
  for (const t of todo) { if (!byStore.has(t.storefront)) byStore.set(t.storefront, []); byStore.get(t.storefront).push(t); }
  let n = 0;
  for (const [store, list] of byStore) {
    for (let i = 0; i < list.length; i += 8) {
      const batch = list.slice(i, i + 8);
      const ids = [...new Set(batch.map(t => t.collectionId))];
      let json = await getJson(`https://itunes.apple.com/lookup?id=${ids.join(',')}&entity=song&limit=200&country=${store}`);
      // 一批結果滿 200 筆可能被截斷 → 拆成單張重查
      const truncated = (json?.resultCount || 0) >= 200;
      for (const t of batch) {
        let tracks = json?.__error ? null : appleTracks(json?.results, t.collectionId);
        if (truncated || !tracks || !tracks.length) {
          const one = await getJson(`https://itunes.apple.com/lookup?id=${t.collectionId}&entity=song&limit=200&country=${store}`);
          tracks = one?.__error ? null : appleTracks(one?.results, t.collectionId);
          let usedStore = store;
          if (tracks && !tracks.length) { // 本店無試聽 → 換另一間（2Pac《All Eyez on Me》TW 無、US 有）
            const alt = store === 'US' ? 'TW' : 'US';
            const two = await getJson(`https://itunes.apple.com/lookup?id=${t.collectionId}&entity=song&limit=200&country=${alt}`);
            const t2 = two?.__error ? [] : appleTracks(two?.results, t.collectionId);
            if (t2.length) { tracks = t2; usedStore = alt; }
            await sleep(400);
          }
          append(file, { key: t.key, store: usedStore, tracks: tracks || [], error: tracks ? '' : (one?.__error || 'error') });
          await sleep(400);
        } else append(file, { key: t.key, store, tracks, error: '' });
        n++;
      }
      if (n % 400 < 8) console.log(`apple ${n}/${todo.length}`);
      await sleep(600);
    }
  }
  console.log('apple: finished');
}

// ---------- 2. Deezer ----------
function deezerFilter(data, artistNames, albumNames) {
  return (data || []).filter(x => x?.title && x.album && x.artist
    && artistNames.some(a => artistMatches(x.artist.name, a) || (x.contributors || []).some(c => artistMatches(c.name, a)))
    && albumNames.some(b => albumMatches(x.album.title, b)))
    .map(x => ({ title: x.title, rank: x.rank || 0, album: x.album.title, albumId: x.album.id }));
}
// Deezer 配額 50 次／5 秒：全域節流在每秒 8 次
let dzNext = 0;
async function dzGet(url) {
  const now = Date.now(); const at = Math.max(now, dzNext); dzNext = at + 125;
  if (at > now) await sleep(at - now);
  return getJson(url);
}
const topCache = new Map();
function artistTop(id) {
  if (!topCache.has(id)) topCache.set(id, dzGet(`https://api.deezer.com/artist/${id}/top?limit=100`).then(j => j?.data || []));
  return topCache.get(id);
}
// 主路徑：search/album 找到同一張專輯 → album/{id}/tracks 取整張曲目的 rank（完整，不像 search/track 會漏曲）
// 同名多版本（原版＋豪華版）最多取兩個版本，同曲取最高 rank。
export async function deezerFor(t) {
  const artists = [...new Set([t.artist, t.artistName].filter(Boolean))];
  const albums = [...new Set([t.album, t.collectionName].filter(Boolean))];
  const clean = b => String(b).replace(ALBUM_EDITION, ' ').replace(/\s+/g, ' ').trim();
  const queries = [];
  for (const a of artists) for (const b of albums) queries.push(`${a} ${clean(b)}`, `artist:"${a.replace(/"/g, '')}" album:"${clean(b).replace(/"/g, '')}"`);
  const seenQ = new Set();
  let lastError = '';
  for (const q of queries) {
    if (seenQ.has(q)) continue; seenQ.add(q);
    const json = await dzGet(`https://api.deezer.com/search/album?q=${encodeURIComponent(q)}&limit=25`);
    if (json?.__error) { lastError = json.__error; continue; }
    const hits = (json?.data || []).filter(x => artists.some(n => artistMatches(x.artist?.name, n)) && albums.some(n => albumMatches(x.title, n)));
    if (!hits.length) continue;
    // 先取盤名完全相同的，再取加尾巴的再版
    hits.sort((x, y) => (albums.some(n => albumCore(y.title) === albumCore(n)) - albums.some(n => albumCore(x.title) === albumCore(n))));
    const rows = [];
    for (const h of hits.slice(0, 2)) {
      const tr = await dzGet(`https://api.deezer.com/album/${h.id}/tracks?limit=300`);
      for (const x of tr?.data || []) rows.push({ title: x.title, rank: x.rank || 0, album: h.title, albumId: h.id, s: x.duration || 0, n: x.track_position || 0, disc: x.disk_number || 1 });
    }
    // 藝人熱門榜：同一首歌在精選輯／單曲版的 rank 常遠高於這張專輯的版本
    //（Bob Seger《Night Moves》Deezer 是新上架再版，專輯內〈Rock and Roll Never Forgets〉24 萬 > 〈Night Moves〉18 萬；
    //  藝人榜上〈Night Moves〉64 萬）。歌的熱度＝所有版本中最高的 rank。top 列不計入覆蓋率。
    const artistId = hits[0]?.artist?.id;
    if (artistId && rows.length) for (const x of await artistTop(artistId)) rows.push({ title: x.title, rank: x.rank || 0, album: x.album?.title || '', albumId: 'top', top: true });
    if (rows.length) return { q, rows };
  }
  return { rows: [], error: lastError && !seenQ.size ? lastError : '' };
}
async function cmdDeezer(outDir, onlyFile) {
  const file = path.join(outDir, 'deezer.jsonl');
  const done = readJsonl(file);
  const todo = targetsFromMap(onlyFile).filter(t => !done.has(t.key) || done.get(t.key).error);
  console.log(`deezer: ${done.size} done, ${todo.length} todo`);
  let n = 0;
  const workers = 8;
  let idx = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    while (idx < todo.length) {
      const t = todo[idx++];
      const r = await deezerFor(t);
      append(file, { key: t.key, q: r.q || '', rows: r.rows || [], error: r.error || '' });
      if (++n % 500 === 0) console.log(`deezer ${n}/${todo.length}`);
    }
  }));
  console.log('deezer: finished');
}

// ---------- 3. Apple Music 頁熱門星號 ----------
function ampStars(html) {
  const m = html.match(/<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/);
  if (!m) return null;
  let data; try { data = JSON.parse(m[1]); } catch (_) { return null; }
  const out = [];
  const walk = o => {
    if (Array.isArray(o)) { for (const v of o) walk(v); return; }
    if (!o || typeof o !== 'object') return;
    if ('showPopularityIndicator' in o && o.title) out.push({ title: o.title, disc: o.discNumber || 1, n: o.trackNumber || 0, star: !!o.showPopularityIndicator });
    for (const v of Object.values(o)) walk(v);
  };
  walk(data);
  return out;
}
async function cmdAmp(outDir, onlyFile) {
  const file = path.join(outDir, 'amp.jsonl');
  const done = readJsonl(file);
  const apple = readJsonl(path.join(outDir, 'apple.jsonl'));
  const targets = targetsFromMap(onlyFile);
  const todo = targets.filter(t => {
    if (done.has(t.key)) return false;
    const a = apple.get(t.key); return a && a.tracks?.length >= 2;
  });
  console.log(`amp: ${done.size} done, ${todo.length} todo`);
  let n = 0;
  let idx = 0;
  await Promise.all(Array.from({ length: 3 }, async () => { while (idx < todo.length) {
    const t = todo[idx++];
    const store = apple.get(t.key).store.toLowerCase();
    let stars = null, error = '';
    for (let i = 0, wait = 3000; i < 5; i++) {
      try {
        const res = await fetch(`https://music.apple.com/${store}/album/${t.collectionId}`, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(25000) });
        if (res.status === 404) { error = 'http-404'; break; }
        if (!res.ok) throw new Error(`http-${res.status}`);
        stars = ampStars(await res.text());
        break;
      } catch (e) { error = String(e.message || e); await sleep(wait); wait *= 2; }
    }
    append(file, { key: t.key, stars: stars || [], error: stars ? '' : error });
    if (++n % 200 === 0) console.log(`amp ${n}/${todo.length}`);
    await sleep(700);
  } }));
  console.log('amp: finished');
}

// ---------- 3b. Spotify 藝人公開頁：熱門 5 首的實際播放次數 ----------
export async function spotifyTop(artistId) {
  const res = await fetch('https://open.spotify.com/artist/' + artistId, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) return [];
  const m = (await res.text()).match(/initialState" type="text\/plain">([^<]+)</);
  if (!m) return [];
  const v = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).entities?.items?.['spotify:artist:' + artistId];
  return (v?.discography?.topTracks?.items || []).map(x => ({ t: x.track?.name || '', c: +x.track?.playcount || 0, al: x.track?.albumOfTrack?.name || '' }));
}
export async function spotifyArtistsOfAlbum(albumId) {
  const res = await fetch('https://open.spotify.com/album/' + albumId, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) return [];
  const m = (await res.text()).match(/initialState" type="text\/plain">([^<]+)</);
  if (!m) return [];
  const v = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8')).entities?.items?.['spotify:album:' + albumId];
  return (v?.artists?.items || []).filter(a => !/^various artists$/i.test(a.profile?.name || '')).map(a => (a.uri || '').split(':').pop()).filter(Boolean).slice(0, 3);
}
// 介紹裡講到哪幾首：〈歌名〉，以及「標題曲／同名曲」
export function descSignals(text) {
  const t = String(text || '');
  return { descSongs: [...t.matchAll(/〈([^〉]+)〉/g)].map(m => m[1]), descTitle: /標題曲|標題歌|同名曲|同名歌|同名單曲/.test(t) };
}

// ---------- 4. 選曲（2026-12-25 改版）----------
// 店主 12-25（Mal Waldron《Left Alone》放成〈Minor Pulsation〉）：「最好都是播放專輯主打歌以及最紅的播放次數最高的那首」。
//   1. Spotify 藝人公開頁「目前熱門前 5 名」有落在這張專輯的，取播放次數最高的那首（是目前熱門，不是歷來總次數前 5）
//   2. 沒有 → Deezer rank＋標題曲／介紹提到／曲序／Apple 星號合併評分（權重用第 1 類的卡校準，見 WEIGHTS）
//   3. 都沒有 → Apple 星號 → 標題曲 → 介紹提到的第一首 → 保留原曲
const cut = t => String(t || '').replace(/[\(\[（【]\s*(?:feat|ft|featuring|with)\b[^\)\]）】]*[\)\]）】]/gi, ' ').replace(/\s(?:feat|ft)\.?\s.*$/i, ' ');
const quals = t => [...String(t || '').matchAll(/[\(\[（【]([^\)\]）】]+)[\)\]）】]/g)].map(m => m[1]).concat(String(t || '').match(/\s[-–—]\s(.*)$/)?.[1] || []).join(' | ');
const NEVER = /\b(interview|commentary|karaoke|backing track|spoken|skit|track by track)\b/i;
const VARIANT_Q = /\b(demo|live|remix|instrumental|a ?cappella|acapella|alternate|alternative (?:take|version|mix)|outtake|rough|takes? \d+|session|rehearsal|bbc|reprise|bonus|unreleased|early version|vip|dub)\b/i;
const MIX_Q = /\b(mix|edit|mono|stereo|version|acoustic)\b/i;
const SEGMENT = /^(?:the )?(?:intro|outro|interlude|prelude|prologue|epilogue|introduction|opening|ending|skit)\b|^instrumental$/i;
// 0 正曲、1 混音／單曲版、2 前奏間奏、3 變體（現場、demo、附贈曲…）、4 絕不播（訪談、解說、伴唱）
function trackGrade(name, ignore = '') {
  let q = quals(name);
  if (ignore) q = q.split(' | ').filter(x => normText(x) !== ignore).join(' | ');
  if (NEVER.test(name)) return 4;
  if (VARIANT_Q.test(q)) return 3;
  if (SEGMENT.test(name) || /\b(?:intro|interlude|outro)\b/i.test(q)) return 2;
  return MIX_Q.test(q) ? 1 : 0;
}
export function songKeys(title) {
  const t = cut(title);
  const out = new Set([titleCore(t), titleBare(t)].filter(Boolean));
  for (const m of t.matchAll(/[\(\[（【]([^\)\]）】]+)[\)\]）】]/g)) {
    const k = normText(m[1]);
    if (k.length >= 5 && !VARIANT_Q.test(m[1]) && !MIX_Q.test(m[1]) && !/remaster/i.test(m[1])) out.add(k);
  }
  return out;
}
const meets = (a, b) => { for (const x of a) if (b.has(x)) return true; return false; };
// 寫法差一點（〈Left Alone〉↔〈I'm Left Alone〉）：短的整段包在長的裡面、佔六成以上，且長度差 3 秒內才算
function nearTitle(a, b) {
  const x = titleCore(cut(a)), y = titleCore(cut(b));
  const [s, l] = x.length < y.length ? [x, y] : [y, x];
  return s.length >= 5 && l.includes(s) && s.length / l.length >= 0.6;
}
function deezerRankOf(t, rows, ownOnly = false) {
  const k = new Set(songKeys(t.name)), sec = t.ms / 1000;
  const hit = rows.filter(r => !r.top && (meets(k, songKeys(r.title))
    || (r.s && Math.abs(r.s - sec) <= 3 && ((r.n === t.n && r.disc === t.disc) || nearTitle(t.name, r.title)))));
  if (!hit.length) return null; // 必須在 Deezer「這張專輯」的曲目裡；藝人熱門榜只加權
  if (ownOnly) return Math.max(...hit.map(r => r.rank)); // 只看這張專輯自己的錄音
  for (const r of hit) for (const x of songKeys(r.title)) k.add(x);
  return Math.max(...hit.map(r => r.rank), ...rows.filter(r => r.top && meets(k, songKeys(r.title))).map(r => r.rank));
}
const EDITION = /deluxe|expanded|anniversary|legacy|bonus|collector|special edition|complete|super/i;
// 專輯 → 可播的歌（同一首的多個版本併成一組，取最像正曲的那軌）＋每首的各項線索
export function songGroups(tracks, deezerRows, stars, extra = {}) {
  // Deezer rank 剛好 100000 是沒資料時的預設值（全池出現 3,085 次），當成 0
  const rows = (deezerRows || []).map(r => r.rank === 100000 ? { ...r, rank: 0 } : r);
  // 整張都掛同一個註記（(Live at …)、(Steven Wilson Remix)）時，那個註記不算變體；看前 6 首，附贈曲都排在後面
  const head = tracks.slice(0, 6).map(t => quals(t.name).split(' | ').map(normText));
  const common = head.flat().filter(Boolean).find(q => head.filter(h => h.includes(q)).length >= Math.max(2, head.length * 0.8)) || '';
  const graded = tracks.map(t => ({ t, g: trackGrade(t.name, common) }));
  const plain = graded.filter(x => x.g <= 1 && x.t.ms >= 60000).length;
  const variantAlbum = plain < 4 && graded.filter(x => x.g === 3).length > tracks.length / 2; // 整張現場／混音盤
  const discs = new Set(tracks.map(t => t.disc)).size;
  const boxLike = (discs >= 3 && tracks.length > 40) || tracks.length > 60;
  // 豪華版的第二片以後多半是加收：第一片有 6 首以上正曲就只從第一片挑
  const deluxe = EDITION.test(extra.collectionName || '') && !EDITION.test(extra.album || '') && graded.filter(x => x.t.disc === 1 && x.g <= 1).length >= 6;
  const albumKeys = new Set([extra.album, extra.collectionName].flatMap(x => x ? [titleCore(x), titleBare(x)] : []).filter(x => x.length >= 2));
  const groups = [];
  for (const x of graded) {
    if (x.g === 4 || (deluxe && x.t.disc > 1)) continue;
    const keys = songKeys(x.t.name);
    let grp = groups.find(y => meets(y.core, new Set([titleCore(cut(x.t.name))])));
    if (!grp) groups.push(grp = { core: new Set([titleCore(cut(x.t.name))]), keys: new Set(), items: [] });
    for (const k of keys) grp.keys.add(k);
    grp.items.push(x);
  }
  const desc = extra.descSongs || [];
  for (const grp of groups) {
    grp.items.sort((a, b) => (a.g - b.g) || (a.t.disc - b.t.disc) || (a.t.n - b.t.n));
    const { t, g } = grp.items[0];
    grp.t = t; grp.g = g;
    grp.dz = grp.items.reduce((m, x) => { const r = deezerRankOf(x.t, rows); return r == null ? m : Math.max(m ?? 0, r); }, null);
    grp.own = grp.items.reduce((m, x) => Math.max(m, deezerRankOf(x.t, rows, true) ?? 0), 0);
    grp.title = meets(grp.keys, albumKeys) || [extra.album, extra.collectionName].some(n => n && nearTitle(t.name, n)); // 〈I'm Left Alone〉也算《Left Alone》的標題曲
    grp.desc = desc.findIndex(d => meets(grp.keys, songKeys(d)));
    if (grp.desc < 0 && extra.descTitle && grp.title) grp.desc = desc.length;
    grp.star = !!stars?.some(s => s.star && grp.items.some(x => (x.t.disc === s.disc && x.t.n === s.n) || titleBare(x.t.name) === titleBare(s.title)));
    grp.spHits = (extra.sp || []).filter(o => trackGrade(o.t) !== 4 && meets(grp.keys, songKeys(o.t)));
    // iTunes 查藝人時的歌曲順序（照熱門度，前 100～200 首）；取這首歌各版本最前面的名次
    const at = (extra.itunes || []).findIndex(o => trackGrade(o) !== 4 && meets(grp.keys, songKeys(o)));
    grp.it = at < 0 ? null : at + 1;
    grp.pos = tracks.indexOf(t);
  }
  const told = groups.filter(x => x.desc >= 0);
  if (told.length === 1) told[0].only = true; // 介紹只講這一首
  // 同名歌可能紅的是別張專輯的錄音（Chet Baker《Strollin'》的〈But Not For Me〉紅的是演唱版）：
  // Spotify 那首就在這張專輯裡，或 Deezer／Apple 也顯示它在這張裡夠紅，才採用播放次數
  const maxDz = Math.max(0, ...groups.map(x => x.own));
  const names = [extra.album, extra.collectionName].filter(Boolean);
  for (const grp of groups) {
    const { t, g } = grp;
    grp.sp = Math.max(0, ...grp.spHits.filter(o => names.some(n => albumMatches(o.al, n) || albumMatches(n, o.al) || (titleBare(o.al).length >= 3 && titleBare(o.al) === titleBare(n))) || (!maxDz && grp.desc >= 0) || grp.star || grp.title || (maxDz && grp.own >= 0.7 * maxDz)).map(o => o.c));
    grp.ok = t.ms >= 60000 && (g <= 1 || (g === 3 && variantAlbum) || (g === 2 && t.ms >= 90000 && (grp.sp > 0 || grp.dz)));
  }
  const matched = groups.filter(x => x.dz != null).length;
  const deezerOk = matched >= 2 && (matched / groups.length >= 0.4 || matched >= 5) || (matched === 1 && groups.length <= 3);
  let cand = groups.filter(x => x.ok);
  if (!cand.length) cand = groups.filter(x => x.t.ms >= 60000);
  if (!cand.length) cand = groups;
  // 套裝盒：只能從確定屬於這張專輯的歌裡挑
  if (boxLike) cand = cand.filter(x => x.dz != null);
  return { cand, groups, deezerOk, boxLike };
}
// 12-25 校準：1,084 張有 Spotify 答案的卡，這組命中 74.5%；只看 Deezer 68.8%；改版前的選曲 68.0%
export const WEIGHTS = { dz: 5, title: 0.5, desc: 0.5, only: 0.5, titleOnly: 2, star: 2.5, first: 0.4, intro: -1, cur: 1.5 };
export function songScore(x, maxDz, w = WEIGHTS) {
  return w.dz * Math.log(Math.max(x.dz || 0, maxDz * 0.05) / maxDz) + w.title * x.title + w.desc * (x.desc >= 0) + w.only * !!x.only + w.titleOnly * !!(x.only && x.title) + w.star * x.star + w.first * (x.pos <= 2) + w.intro * (x.g === 2) + w.cur * !!x.cur;
}
export function choose(apple, deezerRows, stars, currentUrl, extra = {}) {
  const tracks = apple.tracks;
  const current = tracks.find(t => t.url === currentUrl) || tracks.find(t => mzaf(t.url) && mzaf(t.url) === mzaf(currentUrl)) || null;
  const { cand, deezerOk, boxLike } = songGroups(tracks, deezerRows, stars, extra);
  const out = (x, source, more) => ({ track: x.t, source, current, ...more });
  for (const x of cand) x.cur = !!current && x.items.some(i => i.t === current);
  const sp = cand.filter(x => x.sp > 0).sort((a, b) => b.sp - a.sp);
  if (sp.length) return out(sp[0], 'spotify-plays', { rank: sp[0].sp, margin: sp[1] ? +(sp[0].sp / sp[1].sp).toFixed(3) : null });
  if (deezerOk && cand.length) {
    const max = Math.max(1, ...cand.map(x => x.dz || 0));
    const list = cand.map(x => ({ x, v: songScore(x, max) })).sort((a, b) => (b.v - a.v) || (a.x.pos - b.x.pos));
    return out(list[0].x, 'deezer-rank', { rank: list[0].x.dz || 0, margin: list[1] ? +Math.exp(list[0].v - list[1].v).toFixed(3) : null });
  }
  if (boxLike) return { track: null, source: 'box-untouched', current };
  const starred = cand.filter(x => x.star).sort((a, b) => ((b.dz || 0) - (a.dz || 0)) || (b.title - a.title) || ((b.desc >= 0) - (a.desc >= 0)) || (a.pos - b.pos));
  if (starred.length) return out(starred[0], starred.length === 1 ? 'apple-star' : 'apple-star-multi', { stars: starred.length });
  // 這次查不到熱度，但現在這首當初是有熱度依據選的 → 不動，不要退回標題曲（Kesha《Rainbow》的〈Praying〉）
  const byCur = cand.find(x => x.cur);
  if (byCur && /^(deezer-rank|apple-star|spotify-plays|audit-fix|track-audit)/.test(extra.pick || '')) return { track: byCur.items.some(i => i.t === current && i.g <= 1) ? current : byCur.t, source: 'keep-earlier-signal', current };
  // iTunes 藝人熱門歌順序（單用約七成準，跟 Deezer 差不多）
  const itScore = x => -Math.log(x.it || 200) + 0.5 * x.title + 0.7 * (x.desc >= 0) + 1 * x.cur;
  const byIt = cand.some(x => x.it) && [...cand].sort((a, b) => (itScore(b) - itScore(a)) || (a.pos - b.pos))[0];
  if (byIt) return out(byIt, 'itunes-order', { rank: byIt.it });
  const title = cand.find(x => x.title);
  if (title) return out(title, 'title-track');
  const told = cand.filter(x => x.desc >= 0).sort((a, b) => a.desc - b.desc)[0];
  if (told) return out(told, 'desc-song');
  if (byCur) return { track: current, source: 'keep-no-signal', current };
  const firstReal = cand.find(x => x.t.ms >= 90000) || cand[0];
  return firstReal ? out(firstReal, current ? 'skip-intro' : 'first-real') : { track: current || tracks[0], source: 'first-real', current };
}

async function cmdPick(outDir) {
  const apple = readJsonl(path.join(outDir, 'apple.jsonl'));
  const deezer = readJsonl(path.join(outDir, 'deezer.jsonl'));
  const amp = readJsonl(path.join(outDir, 'amp.jsonl'));
  // extras.json：{ key: { sp:[{t,c}], descSongs:[…], descTitle, itunes:[…] } }，由批次目錄的 extras 腳本產生；沒有就只用 Deezer＋星號
  const extrasFile = path.join(outDir, 'extras.json');
  const extras = fs.existsSync(extrasFile) ? readJson(extrasFile) : {};
  const mapNow = readJson(MAP_FILE).entries;
  const picks = {}, stats = {}, changed = [];
  let missingApple = 0;
  for (const t of targetsFromMap()) {
    const a = apple.get(t.key);
    if (!a || !a.tracks?.length) { missingApple++; continue; }
    const r = choose(a, deezer.get(t.key)?.rows, amp.get(t.key)?.stars, t.previewUrl, { album: t.album, collectionName: t.collectionName, pick: mapNow[t.key]?.previewPick || '', ...extras[t.key] });
    stats[r.source] = (stats[r.source] || 0) + 1;
    if (!r.track) continue;
    const same = r.current && r.current.id === r.track.id;
    picks[t.key] = {
      artist: t.artist, album: t.album, store: a.store, collectionId: t.collectionId,
      trackId: r.track.id, trackName: r.track.name, trackNumber: r.track.n, disc: r.track.disc, url: r.track.url,
      source: r.source, rank: r.rank ?? null, margin: r.margin ?? null, appleTracks: a.tracks.length,
      suspectBox: (() => { const dz = new Set((deezer.get(t.key)?.rows || []).filter(x => !x.top).map(x => titleCore(x.title))); const discs = new Set(a.tracks.map(x => x.disc)).size; return discs >= 3 && (a.tracks.length > 40 || (dz.size >= 4 && a.tracks.length > dz.size * 2.5)); })(),
      oldTrack: r.current ? `${r.current.n}. ${r.current.name}` : '(舊網址已不在 lookup 結果)', changed: !same,
    };
    if (!same) changed.push(t.key);
  }
  fs.writeFileSync(path.join(outDir, 'picks.json'), JSON.stringify(picks, null, 1));
  const firstTrackBefore = Object.values(picks).filter(p => /^1\. /.test(p.oldTrack)).length;
  const firstTrackAfter = Object.values(picks).filter(p => p.trackNumber === 1 && p.disc === 1).length;
  const suspectBox = Object.values(picks).filter(p => p.suspectBox).length;
  const summary = { total: Object.keys(picks).length, missingApple, changed: changed.length, bySource: stats, firstTrackBefore, firstTrackAfter, suspectBox };
  fs.writeFileSync(path.join(outDir, 'pick-summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
}

// ---------- 5. 寫回 ----------
async function cmdApply(outDir, dry) {
  const picks = readJson(fs.existsSync(path.join(outDir, 'picks.json')) ? path.join(outDir, 'picks.json') : path.join(outDir, '..', 'picks.json'));
  const mapDoc = readJson(MAP_FILE);
  const now = new Date().toISOString();
  const perKey = new Map(); // key → {before, after}（給 manifest 用）
  let mapChanged = 0, refreshed = 0;
  for (const [key, p] of Object.entries(picks)) {
    const e = mapDoc.entries[key];
    if (!e || e.status !== 'matched') continue;
    const before = e.previewUrl;
    perKey.set(key, { before, after: p.url });
    if (before !== p.url) { if (p.changed) mapChanged++; else refreshed++; }
    e.previewUrl = p.url;
    if (p.store && p.store !== String(e.storefront || '').toUpperCase()) e.storefront = p.store;
    e.previewTrackId = p.trackId;
    e.previewTrackName = p.trackName;
    e.previewPick = p.rank != null ? `${p.source}:${p.rank}` : p.source; // 例：deezer-rank:640568（日期見 PROJECT_MEMORY 2026-11-05）
  }
  mapDoc.generatedAt = now;
  // manifest：逐卡比對，preview.url 等於該卡舊地圖網址的才換新（published gate 比對「靜態地圖 previewUrl 與 manifest」）
  const src = fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8');
  const norm = eval('(' + src.match(/function normalizePreviewText\(value\) \{[\s\S]*?\n  \}/)[0] + ')');
  const manifests = fs.readdirSync(ROOT).filter(f => /^onboarding-manifest-.*\.json$/.test(f));
  let manFiles = 0, manRows = 0;
  for (const f of manifests) {
    const file = path.join(ROOT, f);
    let raw = fs.readFileSync(file, 'utf8');
    const doc = JSON.parse(raw);
    // 依文件順序列出每一列 preview.url 該變成什麼；同一網址被多張卡共用時（例：Swanee Quintet 兩張）逐次替換，
    // 不能整檔一次換。網址只出現在 preview.url；出現次數與列數對不上就整檔跳過、記下來。
    const plan = new Map(); // url → [新值或 null（不換）, …]，依出現順序
    for (const row of doc.albums || []) {
      const url = row.preview?.url;
      if (!url) continue;
      const sw = perKey.get(`${norm(row.artist)}\u0000${norm(row.album)}`);
      if (!plan.has(url)) plan.set(url, []);
      plan.get(url).push(sw && sw.before === url && sw.before !== sw.after ? sw.after : null);
    }
    let hits = 0, skipped = false;
    for (const [url, seq] of plan) {
      if (!seq.some(Boolean)) continue;
      const needle = JSON.stringify(url);
      const parts = raw.split(needle);
      if (parts.length - 1 !== seq.length) { skipped = true; console.warn(`skip ${f}: ${url} 出現 ${parts.length - 1} 次、列 ${seq.length}`); continue; }
      raw = parts.reduce((acc, part, i) => i === 0 ? part : acc + JSON.stringify(seq[i - 1] || url) + part, '');
      hits += seq.filter(Boolean).length;
    }
    if (hits) { manFiles++; manRows += hits; if (!dry) fs.writeFileSync(file, raw); }
  }
  if (!dry) fs.writeFileSync(MAP_FILE, JSON.stringify(mapDoc, null, 1) + '\n'); // 原檔是 1 格縮排
  console.log(JSON.stringify({ dry: !!dry, mapChanged, refreshedSameTrack: refreshed, manifestFiles: manFiles, manifestUrls: manRows }, null, 2));
}

// ---------- 新卡 manifest ----------
async function cmdManifest(file) {
  const doc = readJson(file);
  const albums = doc.albums || doc.cards || doc;
  let changed = 0;
  for (const a of albums) {
    const p = a.preview;
    if (p?.status !== 'ready' || !/itunes\.apple\.com/.test(p.url || '')) continue;
    const cid = String(p.appleCollectionId || p.collectionId || '');
    const store = String(p.storefront || 'US').toUpperCase();
    if (!cid) continue;
    const look = await getJson(`https://itunes.apple.com/lookup?id=${cid}&entity=song&limit=200&country=${store}`);
    const tracks = appleTracks(look?.results, cid);
    if (!tracks.length) continue;
    const dz = await deezerFor({ artist: a.artist, album: a.album, artistName: p.appleArtistName || '', collectionName: p.appleCollectionName || '' });
    let stars = null, sp = [];
    try { stars = ampStars(await (await fetch(`https://music.apple.com/${store.toLowerCase()}/album/${cid}`, { headers: { 'User-Agent': UA } })).text()); } catch (_) {}
    try {
      const albumId = JSON.stringify(a).match(/open\.spotify\.com\/album\/([A-Za-z0-9]{22})/)?.[1];
      for (const id of albumId ? await spotifyArtistsOfAlbum(albumId) : []) { sp.push(...await spotifyTop(id)); await sleep(800); }
    } catch (_) {}
    const r = choose({ tracks }, dz.rows, stars, p.url, { album: a.album, collectionName: p.appleCollectionName || '', sp, ...descSignals(a.description?.text ?? a.desc ?? '') });
    if (!r.track) continue;
    if (r.track.url !== p.url) {
      const head = await fetch(r.track.url, { method: 'HEAD' }).catch(() => null);
      if (!head?.ok) { console.log(`${a.artist} — ${a.album}: 新網址 HEAD ${head?.status || 'fail'}，保留原網址`); continue; }
      changed++;
      p.httpStatus = head.status;
      p.checkedAt = new Date().toISOString();
    }
    p.url = r.track.url;
    p.trackName = r.track.name;
    p.popularity = r.source;
    console.log(`${a.artist} — ${a.album}: ${r.track.n}. ${r.track.name} [${r.source}${r.rank ? ' ' + r.rank : ''}]`);
    await sleep(500);
  }
  fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
  console.log(`manifest: ${changed} 張換成最紅那首`);
}

const [cmd, arg, ...rest] = process.argv.slice(2);
const only = rest.find(x => x.startsWith('--only='))?.slice(7);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (cmd === 'manifest') await cmdManifest(arg);
  else {
    if (!arg) { console.error('usage: popular-preview.mjs <apple|deezer|amp|pick|apply> <outDir>'); process.exit(1); }
    fs.mkdirSync(arg, { recursive: true });
    if (cmd === 'apple') await cmdApple(arg, only);
    else if (cmd === 'deezer') await cmdDeezer(arg, only);
    else if (cmd === 'amp') await cmdAmp(arg, only);
    else if (cmd === 'pick') await cmdPick(arg);
    else if (cmd === 'apply') await cmdApply(arg, rest.includes('--dry'));
    else { console.error('unknown command'); process.exit(1); }
  }
}

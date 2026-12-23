// Spotify 缺口卡裡「沒有任何曲名來源」的（Deezer／Apple 都查無、試聽索引也沒有）→ MusicBrainz 找同名發行的曲目，
// 交給 sp-lb.mjs 當 ListenBrainz 的曲名（只借曲名；找到的 Spotify 專輯仍要對得上卡片自己的盤名與藝人）。
// 12-23：已寫入的連結裡有 378 張是 Deezer／Apple 都查無、Spotify 卻有的，這一類值得補曲名。
// MusicBrainz 每秒最多 1 次。輸出 sp-mbtracks.json（每 10 張寫一次，可續跑）。用法：node sp-mbtracks.mjs [--limit=N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-mbtracks.json';
const LIMIT = +(process.argv.find(a => a.startsWith('--limit='))?.split('=')[1] || 0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const VA = /^(various artists?|v\.?\s*a\.?|群星|合輯|오리지널|オムニバス)$/i;
const resolved = new Set();
for (const f of ['sp-wd.jsonl', 'sp-albums.jsonl', 'sp-search.jsonl', 'sp-crawl.jsonl', 'sp-lb.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key || a);
const idf = new Map(); for (const r of readJsonl('identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
// 待辦：沒連結、沒解掉、不是合輯卡、沒有曲名來源（同 sp-lb 的 noSource）；辨識查無的先做，還沒辨識的排後面
const todo = [];
for (const c of inv) {
  if (c.spotify === 'url' || resolved.has(c.kvKey) || rejected.has(c.kvKey) || VA.test(c.artist.trim()) || out[c.kvKey]) continue;
  const r = idf.get(c.kvKey), e = map[c.mapKey];
  const hasTracks = (e?.status === 'matched' && e.previewTrackName) || ((r?.cls === 'auto' || r?.cls === 'review') && (r.best?.tracks?.length || r.best?.rows?.length));
  if (hasTracks) continue;
  todo.push({ c, pri: r ? 0 : 1 });
}
todo.sort((a, b) => a.pri - b.pri);
if (LIMIT) todo.length = Math.min(todo.length, LIMIT);
console.log(`todo ${todo.length} (identify none ${todo.filter(t => !t.pri).length}, not identified yet ${todo.filter(t => t.pri).length})`);

let next = 0, throttled = 0;
// 12-23 實測：這台容器出口打 MusicBrainz 約六成回「server busy」503（共用出口 IP），指數退避會拖到一張卡要好幾分鐘。
// 改成固定 2 秒重試、最多 10 次；每張卡只打一次「錄音搜尋」（release＋artist），一次拿到曲名，不再先搜發行再查曲目。
async function mb(url) {
  for (let i = 0; i < 10; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 1200; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'dip-media-gaps/1.0 (batch script; music catalogue matching)', Accept: 'application/json' } });
      if (r.status === 503 || r.status === 429) { throttled++; await r.text().catch(() => {}); next = Date.now() + 2000; continue; }
      if (r.status === 404 || r.status === 400) return null;
      if (!r.ok) throw new Error('mb ' + r.status);
      return await r.json();
    } catch (e) { await sleep(3000); }
  }
  return undefined; // 連不上：不寫列，下次重跑
}
const q = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const ODD = /\b(demo|session|live|remix|mix|version|edit|take|instrumental|acoustic|outtake|rehearsal|alternate|reprise)\b/i;
let n = 0, hit = 0;
for (const { c } of todo) {
  const vars = nameVariants(c.artist, aliases);
  const artOk = credit => {
    const names = (credit || []).map(a => normalize(a.name || a.artist?.name || '')).filter(Boolean);
    const joined = normalize((credit || []).map(a => (a.name || '') + (a.joinphrase || '')).join(''));
    return names.some(x => vars.has(x)) || vars.has(joined) || [...vars].some(v => v.length >= 4 && (joined.includes(v) || v.includes(joined) && joined.length >= 4));
  };
  const j = await mb(`https://musicbrainz.org/ws/2/recording/?query=${encodeURIComponent(`release:${q(c.album)} AND artist:${q(c.artist)}`)}&fmt=json&limit=40`);
  if (j === undefined) continue;
  // 錄音的所屬發行要有一張盤名對得上卡片、錄音署名要對得上卡片藝人；怪版本（demo／live／remix…）排後面
  const recs = (j?.recordings || []).filter(x => (x.score || 0) >= 70 && artOk(x['artist-credit']) && (x.releases || []).some(r => titleMatch(c.album, r.title)));
  const exactRel = x => (x.releases || []).some(r => titleMatch(c.album, r.title) === 'exact');
  recs.sort((a, b) => (exactRel(b) - exactRel(a)) || (ODD.test(a.title) - ODD.test(b.title)) || (b.score - a.score));
  const titles = [...new Set(recs.map(x => x.title).filter(Boolean))];
  const plain = titles.filter(t => !ODD.test(t) && !/[([]/.test(t));
  const pick = [...new Set([...plain.filter(t => normalize(t) !== normalize(c.album)), ...plain, ...titles])].slice(0, 4);
  const row = pick.length ? { tracks: pick, recs: recs.length } : { none: true };
  if (pick.length) hit++;
  out[c.kvKey] = row; n++;
  if (n % 10 === 0) { fs.writeFileSync(OUT, JSON.stringify(out)); }
  if (n % 50 === 0) console.log(`${n}/${todo.length} with tracks ${hit} | 503 ${throttled}`);
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`sp-mbtracks done ${n}, with tracks ${hit}`);

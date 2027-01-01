// 2027-01-01：純文字搜尋「藝人 盤名」，一張卡只花 1 次額度（同時要專輯與單曲結果）。
// 20 張已知有連結的卡實測：欄位式 album:"" artist:"" 找到 5 張，純文字找到 19 張——所以以前用欄位式搜過的也全部重搜。
// 只記錄前 10 名，不在這裡下判斷（sp-plain-check.mjs 用曲目、秒數、盤名、藝人核對）。遇長 429 立刻停；可續跑。
// 順序：Apple 有的 → MusicBrainz 有秒數的 → 其他 → 台灣不能播的。輸出 sp-plain.jsonl。用法：node sp-plain.mjs --budget=N（0＝只看待搜數）
import fs from 'node:fs'; import { execSync } from 'node:child_process'; import { langOf } from '../spotify-fill-20261106/match.mjs'; import { kvBulk } from './kv-bulk.mjs';
const D = new URL('.', import.meta.url).pathname, OUT = D + 'sp-plain.jsonl', J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), BUDGET = +(process.argv.find(a => a.startsWith('--budget='))?.slice(9) || 0), sleep = ms => new Promise(r => setTimeout(r, ms));
const done = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).kvKey) : []), am = J('../../data/apple-audio-map-v1.json').entries, T = J('pv-song-tracks.json');
const last = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]).pop(), noTW = new Set(J(last).filter(x => /^not-in-TW/.test(x.why)).map(x => x.key));
const isApple = c => am[c.mapKey]?.status === 'matched' && !am[c.mapKey].previewOnly, rank = c => noTW.has(c.kvKey) ? 3 : isApple(c) ? 0 : T[c.kvKey]?.tracks.some(t => t[1]) ? 1 : 2;
export const plain = s => String(s || '').replace(/[()\[\]{}（）【】《》〈〉「」『』"“”*:：;,，、\/／|~～…!?！？#]/g, ' ').replace(/\b(nos?|op|vol|volume|feat|the original soundtrack)\b\.?/gi, m => /^(no|op|vol)/i.test(m) ? m : ' ').replace(/\s+/g, ' ').trim();
const q = c => { const a = /^(various artists?|群星|v\.?a\.?)$/i.test(c.artist) ? '' : plain(c.artist), b = plain(c.album); const t = a && b.toLowerCase().includes(a.toLowerCase()) ? b : (a.slice(0, 60) + ' ' + b).trim(); return t.slice(0, 120); };
if (process.argv[1]?.endsWith('sp-plain.mjs')) {
  const todo = J('inventory.json').filter(c => c.spotify !== 'url' && !done.has(c.kvKey)).sort((a, b) => rank(a) - rank(b)), now = await kvBulk(todo.map(c => c.kvKey)), L = todo.filter(c => !now.get(c.kvKey)?.spotifyUrl);
  console.log('待搜', L.length, [0, 1, 2, 3].map(k => L.filter(c => rank(c) === k).length).join('/'), '（Apple 有／有秒數／其他／台灣不能播）'); let calls = 0, n = 0, tok = '', at = 0, stop = '';
  for (const c of L) { let j = null; for (let i = 0; i < 3 && !j && !stop; i++) { if (calls >= BUDGET) { stop = 'budget'; break; } await sleep(1300); calls++;
      if (!tok || Date.now() - at > 45 * 6e4) { tok = JSON.parse(execSync('curl -s -X POST -H "Content-Type: application/x-www-form-urlencoded" -d grant_type=client_credentials https://accounts.spotify.com/api/token', { encoding: 'utf8' })).access_token; at = Date.now(); }
      const r = await fetch(`https://api.spotify.com/v1/search?type=album,track&limit=10&market=TW&q=${encodeURIComponent(q(c))}`, { headers: { Authorization: 'Bearer ' + tok, 'Accept-Language': langOf(c.artist + ' ' + c.album) }, signal: AbortSignal.timeout(20000) }).catch(() => null);
      if (r?.status === 429) { const w = +(r.headers.get('retry-after') || 60); if (w > 120) { stop = '429 ' + w; break; } await sleep((w + 1) * 1000); continue; } if (r?.status === 401) { tok = ''; continue; } if (!r?.ok) { await sleep(2000); continue; } j = await r.json(); }
    if (stop) break; if (!j) continue; const by = x => (x.artists || []).map(a => a.name).join(', '), A = new Map(); for (const x of j.albums?.items || []) if (x) A.set(x.id, { id: x.id, name: x.name, by: by(x), date: x.release_date, n: x.total_tracks, type: x.album_type });
    for (const t of j.tracks?.items || []) { const x = t?.album; if (!x) continue; const o = A.get(x.id) || { id: x.id, name: x.name, by: by(x), date: x.release_date, n: x.total_tracks, type: x.album_type, viaTrack: 1 }; (o.tr ||= []).push([t.name, by(t), Math.round(t.duration_ms / 1000)]); A.set(x.id, o); }
    fs.appendFileSync(OUT, JSON.stringify({ kvKey: c.kvKey, q: q(c), at: new Date().toISOString(), r: [...A.values()] }) + '\n'); if (++n % 50 === 0) console.log(n, 'calls', calls); }
  console.log('done', n, 'calls', calls, stop); }

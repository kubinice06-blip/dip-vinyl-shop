// 12-30：沒試聽的卡 → 原盤曲目＋秒數（給 pv-song.mjs 在 Apple 找同一段錄音）。這支處理有 Spotify 連結的卡；MusicBrainz 傾印那半在 pv-song-mb.py。
// 輸出 pv-song-tracks.json { kvKey: { src, artist, tracks: [[曲名, 秒數, 曲目藝人?]] } }。用法：node pv-song-tracks.mjs
import fs from 'node:fs'; import { spAlbum } from './sp-page.mjs'; import { kvBulk } from './kv-bulk.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), F = D + 'pv-song-tracks.json', out = fs.existsSync(F) ? J('pv-song-tracks.json') : {};
export const silent = () => { const yt = J('../../data/youtube-preview-runtime-v1.json').entries, rt = J('../../data/apple-audio-runtime-v1.json').entries; return J('inventory.json').filter(r => !/^pinned/.test(r.preview) && !rt[r.mapKey] && !yt[r.mapKey]); };
if (process.argv[1]?.endsWith('pv-song-tracks.mjs')) { const T = silent().filter(r => r.spotify === 'url' && !out[r.kvKey]), kv = await kvBulk(T.map(r => r.kvKey)); let i = 0;
  await Promise.all([0, 1].map(async () => { while (i < T.length) { const r = T[i++], id = kv.get(r.kvKey)?.spotifyUrl?.match(/album\/(\w{22})/)?.[1]; if (!id) continue; const p = await spAlbum(id, { needTracks: true, needAll: true }).catch(() => null); if (p?.tracksAll?.length) out[r.kvKey] = { src: 'spotify:' + id, artist: r.artist, tracks: p.tracksAll.map(t => [t.t, t.s, ...(t.a ? [t.a] : [])]) }; } }));
  fs.writeFileSync(F, JSON.stringify(out).replace(/\]\},"/g, ']},\n"') + '\n'); console.log('沒試聽', silent().length, '有 Spotify', T.length, '曲目', Object.keys(out).length); }

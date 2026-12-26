// 12-26：只重盤 Spotify 欄位的快速版（約半分鐘；inventory.mjs 要列出整個 KV，兩分鐘以上）。
// 以現行 seed_cards.json 為準：改名／下架的舊鍵會消失、新卡會進來；每張的 spotify 欄位是正式站現值。
// 試聽欄位沿用舊檔（新卡填 'unknown'）——要用試聽缺口的工具請跑 inventory.mjs。
import fs from 'node:fs';
import { kvBulk } from './kv-bulk.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const seed = J(D + '../../seed_cards.json'), old = new Map(J(D + 'inventory.json').map(r => [r.kvKey, r]));
const src = fs.readFileSync(D + '../../dip-player.js', 'utf8');
const norm = eval('(' + src.match(/function normalizePreviewText\(value\) \{[\s\S]*?\n  \}/)[0] + ')');
const key = r => `cover6:${String(r[0]).trim().toLowerCase()}|${String(r[1]).trim().toLowerCase()}`;
const keys = [...new Set(seed.map(key))], parts = Array.from({ length: 6 }, (_, i) => keys.filter((_, n) => Math.floor(n / 100) % 6 === i));
const kv = new Map((await Promise.all(parts.map(kvBulk))).flatMap(m => [...m]));
const c = {}, out = seed.map(r => {
  const k = key(r), v = kv.get(k), o = old.get(k);
  const spotify = !v ? 'nokey' : v.spotifyUrl ? 'url' : 'nourl'; c[spotify] = (c[spotify] || 0) + 1;
  return { artist: r[0], album: r[1], year: r[6], ...(r[7] ? { composer: r[7] } : {}), kvKey: k, spotify, spTag: v?.spotifyUrl || !v ? '' : v.replacedSpotifyAlbum ? 'replaced' : v.spotifyChecked ? 'checked' : v.spotifyUnchecked ? 'unchecked' : '', preview: o?.preview || 'unknown', mapKey: `${norm(r[0])}\0${norm(r[1])}` };
});
if (kv.size < 15000) throw new Error('KV 只讀到 ' + kv.size + ' 筆，不寫檔');
fs.writeFileSync(D + 'inventory.json', JSON.stringify(out)); console.log(out.length, c);

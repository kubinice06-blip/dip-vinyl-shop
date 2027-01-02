// 唱片櫃 /shelf/ 的資料：把整個卡池壓成四個小檔。部署時由 scripts/pages-build.sh 呼叫，產物不進版控。
//   用法：node scripts/build-shelf-data.mjs <repo 根目錄> <輸出資料夾>       本機試跑：node scripts/build-shelf-data.mjs . shelf/data
//   測試：node --test scripts/shelf-data.test.mjs
// seed_cards.json 讀不到就 exit 1；其他來源少了哪一個，那一欄填 0、印一行，照樣產出（唱片櫃少一點東西，不擋部署）。
// 台灣有沒有看 data/apple-tw.json（scripts/build-apple-tw.mjs 產生）。還沒查過的編號，索引寫台灣商店的算有、外國商店的算沒有；整個檔讀不到就印一行、索引裡有的全部當作有。
//
// ── pool.bin ── 全部 little-endian，一欄放完再放下一欄（同一欄的值很像，壓縮起來小很多）
//   0–3   'DSP1'
//   4–7   uint32  n     幾張
//   8–11  uint32  sig   簽章：從 2166136261 開始，照順序把每張的 hash、Spotify id 的雜湊、Bandcamp 網址的雜湊、Apple「名稱/編號」的雜湊（沒有直連的用空字串）各做一次 sig = (sig XOR 值) × 16777619（只留 32 位元）。連結改正了簽章也會變，瀏覽器記著的舊連結才會丟掉。
//                       spotify.bin、apple.txt 也寫同一個值；兩邊不一樣代表瀏覽器拿到不同次部署的檔，第幾筆會對不上，不能用
//   hash   Uint32×n     卡片代號（idOf）的 FNV-1a，由小到大；後面每一欄、spotify.bin、apple.txt 都照這個順序。短代碼＝hash.toString(36)
//   year   Uint8×n      0＝不知道，否則加 1899
//   genres Uint16×n     bit0–9＝有沒有這個曲風（順序見 GENRES），bit10–13＝第一個曲風是第幾個；低 10 位元全 0＝沒有曲風
//   stars  Uint16×n     classic | obscurity<<3 | accessibility<<6 | tier<<9（見 TIERS）| 心情格<<11（見 CELLS）| 有座標<<14
//   flags  Uint8×n      1 台灣的 Apple Music 有這張（網址在 apple.txt）、2 有 Spotify、4 有 Bandcamp、8 沒有試聽、16 試聽是 YouTube、32 已經移出卡池（有人的唱片櫃裡還有，資料照給，但不推薦給人；來自 data/pool-removed-rows.json）
//   pos    Uint8×n 三次  先全部的靜躁、再全部的輕重、再全部的冷暖；0–255＝0–100%，算法見 place
//   tone   Uint8×n 三次  先全部的紅、再綠、再藍；只留 5 位元的精細度；三個都是 0＝不知道，真的全黑寫成 8,8,8
//   ⚠ n 是奇數時 genres、stars 會落在奇數位址，new Uint16Array(buf, 位址, n) 會丟錯，要先 buf.slice(起, 迄) 再包
// ── spotify.bin ── 'DSS1'、n、sig，接著每張 16 bytes：22 碼 id 當成 62 進位的數字（0-9 a-z A-Z），寫成 128 位元、高位在前；沒有的全 0
// ── apple.txt ── 第一行「DSA1 n sig」，接著一張一行：台灣 Apple Music 的「名稱/編號」，沒有的空著。網址是 https://music.apple.com/tw/album/<那一行>。
//   名稱要用台灣版的、不能省：iPhone 的 Apple Music 不跟轉址，名稱少了或不對會停在首頁（2026-10-01 店主實測，見 dip-player.js 的 appleAlbumUrl）
// ── bandcamp.json ── { 短代碼: 網址 }，認短代碼不認第幾筆，所以不用簽章
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib';
import { readTw, direct } from './build-apple-tw.mjs';

export const GENRES = ['jazz', 'rock', 'electronic', 'soul', 'hiphop', 'folk', 'classical', 'world', 'pop', 'blues'], TIERS = ['', 'hall', 'pearl', 'heresy'], CELLS = ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'];
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
// 22 碼 → 16 bytes；不是 22 碼、或大到 128 位元裝不下的（不會是真的 id）回 null
export function packId(id) { if (!/^[0-9A-Za-z]{22}$/.test(id || '')) return null; let n = 0n; for (const c of id) n = n * 62n + BigInt(B62.indexOf(c)); return n >> 128n ? null : Buffer.from(n.toString(16).padStart(32, '0'), 'hex'); }

// 心情座標：原始分數 → 贏過全卡池百分之幾（breaks 是 0–100 百分位的分數；同分的佔一段就取中間），再照卡片的雜湊撥開正負 1.5，同分的才不會疊成一點。
// 格子用原始分數跟門檻比（x 靜躁、y 輕重、z 冷暖），跟頻率光譜同一組；cards 每筆的第四個數字是「把握」，不是格子
const rank = (v, br) => { let lo = br.findIndex(b => b >= v); if (lo < 0) lo = br.length - 1; let hi = lo; while (hi + 1 < br.length && br[hi + 1] === v) hi++; return (lo + hi) / 2; };
const BOX = { '000': 'still', '001': 'calm', '010': 'decay', '011': 'languid', 100: 'crisp', 101: 'lift', 110: 'charge', 111: 'boil' };
export function place(r, h, M) {
  const off = k => ((Math.imul(h ^ (k * 2654435761), 2246822519) >>> 0) / 4294967296 - .5) * 3, pos = ['x', 'y', 'z'].map((a, i) => Math.round(Math.max(0, Math.min(100, rank(r[i], M.breaks[a]) + off(i + 1))) * 10) / 10);
  return { pos, byte: pos.map(p => Math.round(p * 2.55)), cell: BOX[['x', 'y', 'z'].map((a, i) => (r[i] >= M.thresholds[a] ? 1 : 0)).join('')] };
}

export function buildShelf(root, outDir, say = console.log) {
  const at = f => path.join(root, f), miss = [], rd = (f, pick = x => x) => { try { const v = pick(JSON.parse(fs.readFileSync(at(f), 'utf8'))); if (!v || typeof v !== 'object') throw new Error('格式不對'); return v; } catch (e) { miss.push(`${f}（${e.code === 'ENOENT' ? '沒有這個檔' : e.message.slice(0, 60)}）`); return null; } };
  const seed = rd('seed_cards.json', x => Array.isArray(x) && x.length && x); if (!seed) throw new Error('seed_cards.json 讀不到，唱片櫃沒有卡池可用：' + miss[0]);
  const moods = rd('data/mood/card-moods.json', x => x._h?.length === x.cards?.length && x.breaks && x.thresholds && x), audio = rd('data/apple-audio-runtime-v1.json', x => x.entries), tube = rd('data/youtube-preview-runtime-v1.json', x => x.entries);
  const ids = rd('data/spotify-ids.json', x => x.ids) || {}, links = rd('data/bandcamp-links.json', x => x.links) || {}, tones = rd('data/cover-tones.json', x => x.tones) || {};
  let status = {}, norm = null;
  try { const st = { window: {} }; vm.runInNewContext(fs.readFileSync(at('card-preview-status.js'), 'utf8'), st); status = st.window.DipPreviewStatus || {}; } catch (e) { miss.push('card-preview-status.js（' + e.message.slice(0, 60) + '）'); }
  try { norm = vm.runInNewContext(`(${fs.readFileSync(at('dip-player.js'), 'utf8').match(/function normalizePreviewText\([\s\S]*?\n  \}/)[0]})`); } catch { miss.push('dip-player.js 的 normalizePreviewText（Apple 與 YouTube 的索引對不起來）'); }

  let tw = null; try { const t = JSON.parse(fs.readFileSync(at('data/apple-tw.json'), 'utf8')); if (!Array.isArray(t.no) || !t.seen) throw new Error('格式不對'); tw = readTw(t); } catch (e) { say(`⚠ data/apple-tw.json 讀不到（${e.code === 'ENOENT' ? '沒有這個檔' : e.message.slice(0, 60)}），分不出台灣有沒有，Apple 直連照索引全給`); }

  // 一張一個雜湊。同一張重複列只留第一筆；兩張不同的撞在一起，兩張都不放（分不出是誰，放了會開錯張）
  const by = new Map(), clash = new Set(); let twice = 0;
  for (const row of seed) { const id = idOf(row[0], row[1]), h = fnv(id), was = by.get(h); if (!was) by.set(h, { h, id, row }); else if (was.id === id) twice++; else { clash.add(h); say(`⚠ 雜湊相撞，兩張都不放：${was.id} ／ ${id}`); } }
  for (const h of clash) by.delete(h);
  let out = 0; for (const row of rd('data/pool-removed-rows.json', x => Array.isArray(x) && x) || []) { const id = idOf(row[0], row[1]), h = fnv(id); if (!by.has(h) && !clash.has(h)) { by.set(h, { h, id, row, out: 32 }); out++; } }      // 撞到卡池的就讓卡池的
  const L = [...by.values()].sort((a, b) => a.h - b.h), n = L.length, mix = (s, v) => Math.imul(s ^ v, 16777619) >>> 0;
  const hit = (from, key) => { const v = key && from ? from[key] : null; try { return Array.isArray(v) ? v : typeof v === 'string' ? JSON.parse(v) : null; } catch { return null; } };
  for (const c of L) { c.key = norm && norm(c.row[0]) + '\0' + norm(c.row[1]); c.a = hit(audio, c.key); c.ap = direct(c.a) && (tw ? tw(c.a[1]) ?? c.a[0] === 'TW' : true) ? (tw?.slug?.[c.a[1]] || c.a[3]) + '/' + c.a[1] : ''; }      // ap：台灣有的「名稱/編號」
  const sig = L.reduce((s, c) => { const k = c.h.toString(36); return [ids[k], links[k], c.ap].reduce((t, v) => mix(t, fnv(String(v || ''))), mix(s, c.h)); }, 2166136261);

  const mood = new Map(); moods?._h.forEach((h, i) => { if (moods.cards[i]) mood.set(h, moods.cards[i]); });
  const col = { hash: Buffer.alloc(n * 4), year: Buffer.alloc(n), genres: Buffer.alloc(n * 2), stars: Buffer.alloc(n * 2), flags: Buffer.alloc(n), pos: Buffer.alloc(n * 3), tone: Buffer.alloc(n * 3) }, sp = Buffer.alloc(n * 16), am = Array(n).fill(''), bc = {}, sum = { apple: 0, spotify: 0, bandcamp: 0, mute: 0, youtube: 0, pos: 0, tone: 0, year: 0 }, odd = new Set();
  L.forEach(({ h, id, row, key, a, ap, out: bit = 0 }, i) => {
    const code = h.toString(36), y = hit(tube, key), off = ['unavailable', 'disabled'].includes(status[id]);
    col.hash.writeUInt32LE(h, i * 4);
    const yr = Number(row[6]); if (Number.isInteger(yr) && yr >= 1900 && yr <= 2154) { col.year[i] = yr - 1899; sum.year++; }
    const gs = (row[5] || []).map(g => { const k = GENRES.indexOf(g); if (k < 0) odd.add(g); return k; }).filter(k => k >= 0); if (gs.length) col.genres.writeUInt16LE(gs.reduce((s, k) => s | 1 << k, gs[0] << 10), i * 2);
    const st = k => Math.max(0, Math.min(7, Math.round(Number(row[k]) || 0))), m = mood.get(h), p = m && place(m, h, moods), t = Math.max(0, TIERS.indexOf(row[8] || ''));
    col.stars.writeUInt16LE(st(2) | st(3) << 3 | st(4) << 6 | t << 9 | (p ? CELLS.indexOf(p.cell) << 11 | 1 << 14 : 0), i * 2);
    if (p) { p.byte.forEach((v, k) => { col.pos[n * k + i] = v; }); sum.pos++; }
    const s16 = packId(ids[code]); if (s16) { s16.copy(sp, i * 16); sum.spotify++; } if (/^https:\/\//.test(links[code] || '')) { bc[code] = links[code]; sum.bandcamp++; }
    am[i] = ap;
    // 試聽：名單上寫沒有的才算沒有。兩份索引都查不到、名單也沒寫的，播放器會當場去找，可能放得出來，先不說沒有
    const own = !!a && /^https:\/\//.test(String(a[2] || '')) && !off, yt = !!(y && (y[0] || y[1])), mute = !yt && off;
    col.flags[i] = (ap && ++sum.apple ? 1 : 0) | (s16 ? 2 : 0) | (bc[code] ? 4 : 0) | (mute && ++sum.mute ? 8 : 0) | (yt && !own && ++sum.youtube ? 16 : 0) | bit;
    if (/^[0-9a-f]{6}$/i.test(tones[code] || '')) { const c = [0, 2, 4].map(k => { const q = Math.round(parseInt(tones[code].slice(k, k + 2), 16) * 31 / 255); return q << 3 | q >> 2; }); (c.some(Boolean) ? c : [8, 8, 8]).forEach((v, k) => { col.tone[n * k + i] = v; }); sum.tone++; }
  });
  if (odd.size) say('⚠ 不認得的曲風，略過：' + [...odd].join('、'));
  const head = tag => { const b = Buffer.alloc(12); b.write(tag, 0, 'latin1'); b.writeUInt32LE(n, 4); b.writeUInt32LE(sig, 8); return b; };
  const files = { 'pool.bin': Buffer.concat([head('DSP1'), col.hash, col.year, col.genres, col.stars, col.flags, col.pos, col.tone]), 'spotify.bin': Buffer.concat([head('DSS1'), sp]), 'apple.txt': Buffer.from([`DSA1 ${n} ${sig}`, ...am].join('\n')), 'bandcamp.json': Buffer.from(JSON.stringify(bc)) };
  fs.mkdirSync(outDir, { recursive: true }); for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(outDir, f), b);
  if (miss.length) say('⚠ 少了這些來源，對應的欄位填 0：' + miss.join('、'));
  const kb = b => (b.length / 1024).toFixed(0), size = Object.entries(files).map(([f, b]) => `${f} ${kb(b)} KB（gzip ${kb(zlib.gzipSync(b))}）`).join('、');
  say(`✓ 唱片櫃資料 ${n} 張${clash.size ? `（相撞沒放 ${seed.length - twice - n + out}）` : ''}（其中 ${out} 張已移出卡池）：Apple ${sum.apple}、Spotify ${sum.spotify}、Bandcamp ${sum.bandcamp}、沒有試聽 ${sum.mute}、YouTube 試聽 ${sum.youtube}、座標 ${sum.pos}、書背顏色 ${sum.tone}、年份 ${sum.year}；${size}`);
  return { n, out, sig, sum, miss, clash: clash.size };
}
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) { const [root = '.', out = 'shelf/data'] = process.argv.slice(2); try { buildShelf(root, out); } catch (e) { console.error('✘ ' + e.message); process.exit(1); } }

// 唱片櫃資料檔的測試：node --test scripts/shelf-data.test.mjs（不連網路；產物寫在系統暫存夾，跑完就刪）
// 把 build-shelf-data.mjs 的輸出當成網頁那樣讀回來，抽 300 張跟來源檔逐欄對；另外用假卡池試相撞、缺檔、沒有卡池。
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { buildShelf, packId, GENRES, TIERS, CELLS } from './build-shelf-data.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'shelf-data-')), rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), eq = assert.deepEqual;
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();

// ── 讀檔：網頁上也是這樣讀 ──
function read(dir) {
  const ab = f => { const b = fs.readFileSync(path.join(dir, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, P = ab('pool.bin'), S = ab('spotify.bin'), tag = b => String.fromCharCode(...new Uint8Array(b, 0, 4)), [n, sig] = new Uint32Array(P, 4, 2);
  let at = 12; const col = (T, k = 1) => { const a = new T(P.slice(at, at + n * k * T.BYTES_PER_ELEMENT)); at += n * k * T.BYTES_PER_ELEMENT; return a; };
  const o = { n, sig, tag: [tag(P), tag(S)], sn: [...new Uint32Array(S, 4, 2)], hash: col(Uint32Array), year: col(Uint8Array), genres: col(Uint16Array), stars: col(Uint16Array), flags: col(Uint8Array), pos: col(Uint8Array, 3), tone: col(Uint8Array, 3), sp: new Uint8Array(S, 12), bc: JSON.parse(fs.readFileSync(path.join(dir, 'bandcamp.json'), 'utf8')) };
  eq(at, P.byteLength, 'pool.bin 長度不對'); eq(o.sp.length, n * 16, 'spotify.bin 長度不對'); return o;
}
const unpack = b => { let v = 0n, s = ''; for (const x of b) v = v << 8n | BigInt(x); if (!v) return ''; for (let i = 0; i < 22; i++) { s = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'[Number(v % 62n)] + s; v /= 62n; } return s; };
const find = (d, h) => { let a = 0, b = d.n - 1; while (a <= b) { const m = a + b >> 1; if (d.hash[m] === h) return m; if (d.hash[m] < h) a = m + 1; else b = m - 1; } return -1; };

test('真的卡池：抽 300 張，每一欄都跟來源一樣', () => {
  const dir = path.join(TMP, 'real'), r = buildShelf(ROOT, dir, () => {}), d = read(dir); eq(r.miss, [], '來源檔少了');
  eq(d.tag, ['DSP1', 'DSS1']); eq(d.sn, [d.n, d.sig], '兩個檔的筆數、簽章要一樣'); assert.ok(d.sig > 0);
  for (let i = 1; i < d.n; i++) assert.ok(d.hash[i - 1] < d.hash[i], '雜湊要由小到大、不重複');
  const seed = rd('seed_cards.json'), M = rd('data/mood/card-moods.json'), A = rd('data/apple-audio-runtime-v1.json').entries, Y = rd('data/youtube-preview-runtime-v1.json').entries, ids = rd('data/spotify-ids.json').ids, links = rd('data/bandcamp-links.json').links, tones = rd('data/cover-tones.json').tones;
  const st = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'card-preview-status.js'), 'utf8'), st); const status = st.window.DipPreviewStatus, norm = vm.runInNewContext(`(${fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8').match(/function normalizePreviewText\([\s\S]*?\n  \}/)[0]})`);
  const mood = new Map(M._h.map((h, i) => [h, M.cards[i]])), BY = { 靜輕冷: 'still', 靜輕暖: 'calm', 靜重冷: 'decay', 靜重暖: 'languid', 躁輕冷: 'crisp', 躁輕暖: 'lift', 躁重冷: 'charge', 躁重暖: 'boil' };
  eq(d.n, new Set(seed.map(c => idOf(c[0], c[1]))).size, '卡池的每一張都要在（相撞的除外，現在沒有相撞）');
  const bit = k => d.flags.reduce((s, f) => s + !!(f & k), 0); eq([bit(1), bit(2), bit(4), bit(8), bit(16)], [r.sum.apple, r.sum.spotify, r.sum.bandcamp, r.sum.mute, r.sum.youtube]);
  // 一般的平均抽 200 張，頂點、沒試聽、YouTube、沒 Spotify 的各補 25 張，少見的情形才一定抽得到
  const even = (L, k) => Array.from({ length: Math.min(k, L.length) }, (_, i) => L[Math.floor(i * L.length / Math.min(k, L.length))]), key = c => norm(c[0]) + '\0' + norm(c[1]), code = c => fnv(idOf(c[0], c[1])).toString(36);
  const pick = [...even(seed, 200), ...even(seed.filter(c => c[8]), 25), ...even(seed.filter(c => !A[key(c)]), 25), ...even(seed.filter(c => Y[key(c)]), 25), ...even(seed.filter(c => !ids[code(c)]), 25)]; eq(pick.length, 300);
  for (const c of pick) {
    const id = idOf(c[0], c[1]), h = fnv(id), i = find(d, h), a = A[key(c)], y = Y[key(c)], no = ['unavailable', 'disabled'].includes(status[id]), f = d.flags[i], s = d.stars[i], g = d.genres[i], m = mood.get(h); assert.ok(i >= 0, id + ' 找不到');
    eq(d.year[i] + 1899, c[6], id); eq(GENRES.filter((_, k) => g >> k & 1).sort(), [...new Set(c[5])].sort(), id); eq(GENRES[g >> 10], c[5][0], id);
    eq([s & 7, s >> 3 & 7, s >> 6 & 7, TIERS[s >> 9 & 3]], [c[2], c[3], c[4], c[8] || ''], id);
    eq(!!(s >> 14 & 1), !!m, id); eq(CELLS[s >> 11 & 7], BY[(m[0] >= M.thresholds.x ? '躁' : '靜') + (m[1] >= M.thresholds.y ? '重' : '輕') + (m[2] >= M.thresholds.z ? '暖' : '冷')], id);
    // 座標：同分的那一段百分位取中間，撥開最多 1.5，再加進位的誤差
    ['x', 'y', 'z'].forEach((k, j) => { const B = M.breaks[k], lo = B.filter(b => b < m[j]).length, hi = B.filter(b => b <= m[j]).length, mid = hi > lo ? (lo + hi - 1) / 2 : Math.min(lo, 100); assert.ok(Math.abs(d.pos[d.n * j + i] / 2.55 - mid) <= 1.8, `${id} 的 ${k}：${d.pos[d.n * j + i] / 2.55}，應該在 ${mid} 附近`); });
    eq(!!(f & 1), !!(a && /^[A-Z]{2}$/.test(a[0]) && /^\d+$/.test(a[1]) && a[3]), id + ' Apple'); eq(!!(f & 2), !!ids[code(c)], id); eq(!!(f & 4), !!links[code(c)], id);
    eq(!!(f & 8), !y && no, id + ' 沒有試聽'); eq(!!(f & 16), !!y && (!a || no), id + ' YouTube');
    eq(unpack(d.sp.subarray(i * 16, i * 16 + 16)), ids[code(c)] || '', id + ' Spotify'); eq(d.bc[code(c)], links[code(c)], id);
    const t = [0, 1, 2].map(k => d.tone[d.n * k + i]), w = tones[code(c)]; if (!w) eq(t, [0, 0, 0], id); else { assert.ok(t.some(Boolean), id + ' 有顏色的不能是 0,0,0'); if (w !== '000000') t.forEach((v, k) => assert.ok(Math.abs(v - parseInt(w.slice(k * 2, k * 2 + 2), 16)) <= 5 || t.join() === '8,8,8', `${id} ${t} ${w}`)); }
  }
});

test('Spotify id 來回轉換', () => {
  const ids = Object.values(rd('data/spotify-ids.json').ids); for (const id of ids) eq(unpack(packId(id) || []), id);
  eq(packId('0000000000000000000001').toString('hex'), '0'.repeat(31) + '1'); eq(packId('短'), null); eq(packId(''), null); eq(packId('Z'.repeat(22)), null, '128 位元裝不下的不收');
});

test('假卡池：相撞、重複、缺檔、純黑、沒有卡池', () => {
  const root = path.join(TMP, 'fake'), out = path.join(TMP, 'fake-out'), put = (f, v) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), typeof v === 'string' ? v : JSON.stringify(v)); };
  // 找一對雜湊相同的假卡名（試幾十萬個就碰得到）
  const seen = new Map(); let pair = null; for (let i = 0; !pair; i++) { const a = 'x' + i, h = fnv(idOf(a, 'y')); if (seen.has(h)) pair = [seen.get(h), a]; else seen.set(h, a); }
  put('seed_cards.json', [[pair[0], 'y', 3, 3, 3, ['jazz'], 1970], ['Nina', 'A', 5, 1, 2, ['soul', 'jazz'], 1965, '', 'hall'], [pair[1], 'y', 3, 3, 3, ['rock'], 1971], ['NINA', 'a', 1, 1, 1, ['rock'], 1999], ['Bob', 'C', 4, 2, 1, [], null]]);
  const said = [], r = buildShelf(root, out, s => said.push(s)), d = read(out), i = find(d, fnv('nina|a')), j = find(d, fnv('bob|c'));
  eq(d.n, 2); eq(r.clash, 1); assert.ok(said.some(s => s.includes('相撞') && s.includes(pair[0]) && s.includes(pair[1]))); assert.ok(r.miss.length >= 7, '缺的來源都要講');
  eq([d.year[i], d.stars[i], d.genres[i]], [66, 5 | 1 << 3 | 2 << 6 | 1 << 9, 1 | 1 << 3 | 3 << 10], '重複的那張留第一筆'); eq([d.year[j], d.genres[j]], [0, 0]); eq([...d.flags, ...d.pos, ...d.tone, ...d.sp].filter(Boolean), [], '來源沒有的欄位都是 0');
  put('data/cover-tones.json', { tones: { [fnv('nina|a').toString(36)]: '000000', [fnv('bob|c').toString(36)]: 'ff8001' } }); buildShelf(root, out, () => {}); const t = read(out), at = k => [0, 1, 2].map(c => t.tone[t.n * c + k]); eq(at(i), [8, 8, 8], '純黑不能寫成不知道'); eq(at(j), [255, 132, 0]);
  const run = dir => spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-shelf-data.mjs'), dir, out], { encoding: 'utf8' }); eq(run(root).status, 0); put('seed_cards.json', '{壞掉'); eq(run(root).status, 1); eq(run(path.join(TMP, 'nothing')).status, 1);
});

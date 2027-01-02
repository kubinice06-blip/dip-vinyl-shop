// 唱片櫃 /shelf/ 的書背顏色：每張封面挑一個代表色，寫成 data/cover-tones.json { tones: { 短代碼: "rrggbb" } }，進版控。
// 部署時 scripts/build-shelf-data.mjs 會把它壓進 pool.bin；沒有顏色的，頁面用原本的土黃。
//
// 什麼時候跑：上架新專輯之後（跟 scripts/export-stream-links.mjs 一起，先跑那支），跑完把資料檔一起提交。
//   用法：node scripts/build-cover-tones.mjs            只補還沒有顏色的；每 2000 張存一次，斷掉重跑會接著做
//         node scripts/build-cover-tones.mjs --force    全部重算
//   要環境變數 CLOUDFLARE_ACCOUNT_ID、CLOUDFLARE_API_TOKEN（只讀 KV），與 python3＋Pillow（解圖用，這支自己會叫它）
//
// 封面從哪裡來，前面的有就用前面的：
//   一、KV 的 cover6 imageUrl　二、KV 的 bc2 imageUrl（藝人對得上的才算）　三、batch-progress/tune-lab/fly-record.json 的封面短碼
//   四、前面都沒有快的圖：用固定試聽那張的 Apple 專輯 id 一次問 200 張封面，再沒有就用 Spotify 專輯 id 問
// 只抓 i.scdn.co、*.mzstatic.com、f4.bcbits.com 三家的小圖。Cover Art Archive、Discogs 一張要等好幾秒，跳過，那幾張就沒有顏色。
//
// 挑色跟 shelf/js/lists.js 的 tint() 一樣：縮成 8×8，每格算「鮮豔度×1.4＋亮度×0.4」，最高分那一格就是。兩邊要一起改。
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { kvRead, kvKey, codeOf, writeList, bandcampRule } from './export-stream-links.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), at = f => path.join(ROOT, f), rd = (f, d) => (d !== undefined && !fs.existsSync(at(f)) ? d : JSON.parse(fs.readFileSync(at(f), 'utf8')));
const { thumb } = createRequire(import.meta.url)('../dip-cover.js'), OUT = at('data/cover-tones.json'), LANES = 40, EVERY = 2000, force = process.argv.includes('--force');
const NOTE = '封面代表色，唱片櫃的書背用。由 scripts/build-cover-tones.mjs 產生，不要手改；上架之後重跑一次會補上新的（--force 全部重算）。';
const wait = ms => new Promise(r => setTimeout(r, ms)), fast = u => /^https:\/\/(i\.scdn\.co|[\w-]+\.mzstatic\.com|f4\.bcbits\.com)\//.test(u || '');
async function get(url, as) {      // 抓一個網址，失敗再試兩次；真的沒有（404）就不試
  for (let t = 0; t < 3; t++) { if (t) await wait(800 * t); try { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (r.ok) return as === 'json' ? await r.json() : Buffer.from(await r.arrayBuffer()); if (r.status === 404 || r.status === 400) return null; if (r.status === 429) await wait(4000); } catch { /* 再試 */ } } return null;
}
async function lanes(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await fn(list[k], k); } })); }

// fly-record.json 的封面短碼 → 小圖網址（寫法在 batch-progress/tune-lab/fly-record.mjs，還原在 dip-tune-fly.js 的 picOf）。慢的圖床回 ''
function picOf(code) {
  const k = code?.[0], s = code?.slice(1); if (!s) return ''; const hex = x => Buffer.from(x, 'base64url').toString('hex');
  if (k === 's') return 'https://i.scdn.co/image/ab67616d0000b273' + hex(s);
  if (k === 'a') { const r = s.split('.'), u = hex(r[1]).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); return `https://is1-ssl.mzstatic.com/image/thumb/Music${r[0]}/v4/${u.slice(0, 2)}/${u.slice(2, 4)}/${u.slice(4, 6)}/${u}/${r.slice(2).join('.')}/300x300bb.jpg`; }
  if (k === 'A') return `https://is1-ssl.mzstatic.com/image/thumb/${s}/300x300bb.jpg`;
  return k === 'b' ? `https://f4.bcbits.com/img/a${s}_9.jpg` : '';
}

// 解圖與挑色交給 python 的 Pillow，只開一支，圖一張一張送過去：送「編號、長度、圖」，回「編號 顏色」
const PY = `
import io,struct,sys
from PIL import Image
i,o=sys.stdin.buffer,sys.stdout
while True:
    h=i.read(8)
    if len(h)<8: break
    n,size=struct.unpack('<II',h); b=i.read(size); c='-'
    try:
        p=Image.open(io.BytesIO(b)).convert('RGB').resize((8,8),Image.BOX).tobytes(); top=-1
        for k in range(0,192,3):
            v=p[k:k+3]; M=max(v); s=(M-min(v))*1.4+M*.4
            if s>top: top,c=s,'%02x%02x%02x'%tuple(v)
    except Exception: pass
    o.write('%d %s\\n'%(n,c)); o.flush()
`;
function painter() {
  const p = spawn('python3', ['-I', '-c', PY], { stdio: ['pipe', 'pipe', 'inherit'] }), ask = new Map(); let n = 0, rest = '', dead = null;
  const fail = e => { dead ||= e; for (const f of ask.values()) f.no(dead); ask.clear(); };
  p.stdin.on('error', () => {}); p.on('error', e => fail(new Error('叫不動 python3：' + e.message))); p.on('exit', c => { if (c) fail(new Error('python3 停了（少了 Pillow？pip install pillow）')); });
  p.stdout.on('data', d => { const L = (rest + d).split('\n'); rest = L.pop(); for (const l of L) { const [i, c] = l.split(' '), f = ask.get(+i); ask.delete(+i); f?.ok(c === '-' ? '' : c); } });
  return { tone: b => new Promise((ok, no) => { if (dead) return no(dead); const h = Buffer.alloc(8); h.writeUInt32LE(++n, 0); h.writeUInt32LE(b.length, 4); ask.set(n, { ok, no }); p.stdin.write(Buffer.concat([h, b])); }), end: () => p.stdin.end() };
}

const t0 = Date.now(), seed = rd('seed_cards.json'), rec = rd('batch-progress/tune-lab/fly-record.json', {}), old = rd('data/cover-tones.json', { tones: {} }).tones, tones = {};
if (!force) for (const [a, b] of seed) { const c = codeOf(a, b); if (/^[0-9a-f]{6}$/.test(old[c] || '')) tones[c] = old[c]; }      // 下架的順便拿掉
const todo = seed.filter(([a, b]) => !tones[codeOf(a, b)]); console.log(`要算 ${todo.length} 張，已經有 ${Object.keys(tones).length} 張`);

// 一、先排好每一張可以用的封面
const kv = todo.length ? await kvRead(todo.flatMap(([a, b]) => [kvKey('cover6', a, b), kvKey('bc2', a, b)])) : new Map(), rule = await bandcampRule(ROOT), jobs = [], bare = [], from = {};
const add = (c, list) => { const urls = [...new Map(list.filter(([, u]) => fast(u)).map(([k, u]) => [thumb(u, 64), k]))]; if (urls.length) jobs.push({ c, urls }); return urls.length; };
for (const [a, b] of todo) { const c = codeOf(a, b), bc = kv.get(kvKey('bc2', a, b)); if (!add(c, [['KV', kv.get(kvKey('cover6', a, b))?.imageUrl], ['Bandcamp', rule(a, b, bc?.bandcampUrl) && bc.imageUrl], ['星圖', picOf(rec[c]?.[0])]])) bare.push([a, b, c]); }
if (bare.length) {
  const norm = vm.runInNewContext(`(${fs.readFileSync(at('dip-player.js'), 'utf8').match(/function normalizePreviewText\([\s\S]*?\n  \}/)[0]})`), audio = rd('data/apple-audio-runtime-v1.json', { entries: {} }).entries, ids = rd('data/spotify-ids.json', { ids: {} }).ids, by = {}, art = new Map(), left = [];
  for (const x of bare) { const v = audio[norm(x[0]) + '\0' + norm(x[1])]; if (v?.[1]) { x.id = String(v[1]); (by[v[0]] ??= new Set()).add(x.id); } }
  const asks = Object.entries(by).flatMap(([cc, s]) => { const L = [...s], o = []; for (let i = 0; i < L.length; i += 200) o.push(`https://itunes.apple.com/lookup?country=${cc.toLowerCase()}&id=${L.slice(i, i + 200).join(',')}`); return o; });
  await lanes(asks, 3, async u => { for (const r of (await get(u, 'json'))?.results || []) if (r.collectionId && r.artworkUrl100) art.set(String(r.collectionId), r.artworkUrl100); });
  for (const x of bare) if (!add(x[2], [['Apple 專輯', art.get(x.id)]])) left.push(x);
  await lanes(left.filter(x => ids[x[2]]), 6, async x => { const m = /\/image\/ab67616d0000[0-9a-f]{4}([0-9a-f]{24})$/.exec((await get('https://open.spotify.com/oembed?url=https://open.spotify.com/album/' + ids[x[2]], 'json'))?.thumbnail_url || ''); if (m) add(x[2], [['Spotify 專輯', 'https://i.scdn.co/image/ab67616d0000b273' + m[1]]]); });
}
console.log(`有快的封面可以抓 ${jobs.length} 張，沒有的 ${todo.length - jobs.length} 張`);

// 二、抓圖、挑色；第一個網址壞掉就換下一個
const save = () => writeList(OUT, NOTE, 'tones', tones), py = painter(); let done = 0, bad = 0;
try {
  await lanes(jobs, LANES, async ({ c, urls }) => {
    for (const [u, k] of urls) { const b = await get(u), t = b?.length ? await py.tone(b) : ''; if (t) { tones[c] = t; from[k] = (from[k] || 0) + 1; break; } }
    if (!tones[c]) bad++; if (++done % EVERY === 0) { save(); console.log(`  ${done}／${jobs.length}，${((Date.now() - t0) / 1000).toFixed(0)} 秒`); }
  });
} finally { py.end(); }
const r = save(); console.log(`✓ data/cover-tones.json：${r.n} 張（${(r.n / seed.length * 100).toFixed(1)}%），${(r.bytes / 1024).toFixed(0)} KB；這次用的封面`, from, `；抓不到的 ${bad} 張，${((Date.now() - t0) / 1000).toFixed(0)} 秒`);

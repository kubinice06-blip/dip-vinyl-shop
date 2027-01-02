// 唱片櫃 /shelf/ 的「去聽」要直接開到那張專輯，靠這支把串流連結從 Cloudflare KV 整批讀下來，寫成兩個進版控的檔：
//   data/spotify-ids.json     { ids:   { 短代碼: Spotify 專輯 id（22 碼） } }   ← KV 的 cover6:<藝人>|<專輯> → spotifyUrl
//   data/bandcamp-links.json  { links: { 短代碼: Bandcamp 網址 } }              ← KV 的 bc2:<藝人>|<專輯> → bandcampUrl
// 部署時 scripts/build-shelf-data.mjs 再把它們壓成小檔。
//
// 什麼時候跑：上架新專輯、補完或改過串流連結之後。跑完把兩個檔一起提交。
// 沒跑也不會壞，只是那幾張在唱片櫃裡按「去聽」會變成搜尋。
//   用法：node scripts/export-stream-links.mjs        （要環境變數 CLOUDFLARE_ACCOUNT_ID、CLOUDFLARE_API_TOKEN；只讀 KV，不寫，約半分鐘）
//
// Bandcamp 照 dip-bandcamp.js 的規則收：網址是藝人本人的頁面，或在 data/bandcamp-ok.json 逐頁查過的名單裡。兩個都不是就不收。
// 藝人對了、但網址寫的是現場、混音、續集、選輯這類另一張的，也不收（同一支檔的 other）。誤擋或漏擋的，改那支檔裡的兩份名單。
// 短代碼＝卡片代號（idOf）的 FNV-1a 32 位元雜湊，寫成 36 進位；跟 data/mood/card-moods.json 的 _h 是同一個數字。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

export const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
export const codeOf = (a, b) => fnv(idOf(a, b)).toString(36);
const low = s => String(s || '').trim().toLowerCase();
export const kvKey = (kind, a, b) => `${kind}:${low(a)}|${low(b)}`;      // 跟後端存的時候同一種寫法

// KV 整批讀：一次 100 鍵，平行好幾路。回 Map(鍵 → 物件)；KV 裡沒有的鍵不放進去
export async function kvRead(keys, lanes = 6) {
  const { CLOUDFLARE_ACCOUNT_ID: acc, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (!acc || !token) throw new Error('少了環境變數 CLOUDFLARE_ACCOUNT_ID 或 CLOUDFLARE_API_TOKEN');
  const url = `https://api.cloudflare.com/client/v4/accounts/${acc}/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get`;
  const uniq = [...new Set(keys)], out = new Map(), jobs = []; for (let i = 0; i < uniq.length; i += 100) jobs.push(uniq.slice(i, i + 100));
  const lane = async () => {
    for (let part; (part = jobs.shift());) {
      let j = null, why = '';
      for (let t = 0; t < 5 && !j?.success; t++) {
        if (t) await new Promise(r => setTimeout(r, 1500 * t));
        try { j = await (await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: part }), signal: AbortSignal.timeout(20000) })).json(); why = JSON.stringify(j?.errors || ''); } catch (e) { j = null; why = e.message; }
      }
      if (!j?.success) throw new Error('KV 讀不到：' + why);
      for (const [k, v] of Object.entries(j.result?.values || {})) { if (v == null) continue; try { out.set(k, typeof v === 'string' ? JSON.parse(v) : v); } catch { /* 壞掉的當作沒有 */ } }
    }
  };
  await Promise.all(Array.from({ length: lanes }, lane)); return out;
}

// 一張一行、照短代碼排，git diff 才看得出動了哪幾張。先寫暫存檔再換上去，中途斷掉不會留下半個檔
export function writeList(file, note, name, o) {
  const keys = Object.keys(o).sort(), s = `{\n"_note":${JSON.stringify(note)},\n"${name}":{\n${keys.map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',\n')}\n}}\n`;
  fs.writeFileSync(file + '.tmp', s); fs.renameSync(file + '.tmp', file); return { n: keys.length, bytes: Buffer.byteLength(s) };
}

// 這個 Bandcamp 網址能不能用：能就回乾淨的網址，不能回 ''
export async function bandcampRule(root) {
  await import('../dip-bandcamp.js'); const { own, other, host, key } = globalThis.DipBandcamp, ok = JSON.parse(fs.readFileSync(path.join(root, 'data/bandcamp-ok.json'), 'utf8')).ok;
  return (artist, album, raw) => { const u = String(raw || '').trim().replace(/^http:/, 'https:'); return /^https:\/\/[^\s"'<>\\`]+$/.test(u) && (own(artist, u) || ok[host(u)]?.includes(key(artist, album))) && !other(album, u) ? u : ''; };
}

async function main() {
  const root = fileURLToPath(new URL('../', import.meta.url)), at = f => path.join(root, f), t0 = Date.now();
  const seed = JSON.parse(fs.readFileSync(at('seed_cards.json'), 'utf8')), rule = await bandcampRule(root);
  const kv = await kvRead(seed.flatMap(([a, b]) => [kvKey('cover6', a, b), kvKey('bc2', a, b)]));
  const ids = {}, links = {}; let odd = 0, out = 0;
  for (const [a, b] of seed) {
    const c = codeOf(a, b), sp = kv.get(kvKey('cover6', a, b))?.spotifyUrl, bc = kv.get(kvKey('bc2', a, b))?.bandcampUrl;
    if (sp) { const m = /^https:\/\/open\.spotify\.com\/album\/([0-9A-Za-z]{22})(?:[/?#]|$)/.exec(sp); if (m) ids[c] = m[1]; else odd++; }
    if (bc) { const u = rule(a, b, bc); if (u) links[c] = u; else out++; }
  }
  const ns = Object.keys(ids).length, nb = Object.keys(links).length;
  // 正常是將近兩萬張。少這麼多代表 KV 沒讀完整，寫下去會把唱片櫃的直連洗掉
  if (ns < 15000) { console.error(`✘ Spotify 只讀到 ${ns} 張（少於 15000），KV 沒讀完整，兩個檔都沒動`); process.exit(1); }
  const how = '由 scripts/export-stream-links.mjs 從 KV 讀出來，不要手改；上架或補連結之後重跑一次再提交。';
  const s = writeList(at('data/spotify-ids.json'), 'Spotify 專輯 id。' + how, 'ids', ids), b = writeList(at('data/bandcamp-links.json'), 'Bandcamp 專輯網址，只收藝人本人頁面與逐頁查過的，開到現場版、混音版這類另一張的不收。' + how, 'links', links);
  const pc = n => (n / seed.length * 100).toFixed(1) + '%';
  console.log(`✓ data/spotify-ids.json：${s.n} 張（${pc(s.n)}），${(s.bytes / 1024).toFixed(0)} KB${odd ? `；網址不是專輯頁的 ${odd}` : ''}\n✓ data/bandcamp-links.json：${b.n} 張（${pc(b.n)}），${(b.bytes / 1024).toFixed(0)} KB；對不上藝人或開到另一張、沒收的 ${out}\n  ${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
}
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) await main();

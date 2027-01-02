// 唱片櫃 /shelf/ 的 Apple 連結一律連台灣商店（COLLECTION_PLAN.md）。這支拿試聽索引裡的每一個專輯編號去問台灣商店有沒有，寫成 data/apple-tw.json：
//   { "no": [台灣查不到的專輯編號…], "slug": { 編號: 台灣版網址裡的名稱 }, "seen": "查過的全部編號" }
//   slug 只記跟試聽索引第 4 欄不一樣的那幾張。iPhone 的 Apple Music 不跟轉址，/tw/album/<名稱>/<編號> 的名稱寫錯就只會停在首頁
//   seen 是由小到大排好、每個只記「比前一個大多少」、寫成 36 進位用逗號隔開（兩萬多個編號約 100 KB）；解開用下面的 readTw
// 部署時 scripts/build-shelf-data.mjs 讀它：台灣有的才給直連，沒有的變成搜尋。這個檔本身不上傳到網站。
//
// 什麼時候跑：上架新專輯、試聽索引（data/apple-audio-runtime-v1.json）換過編號之後。只查沒查過的，平常幾秒到幾分鐘；跑完把 data/apple-tw.json 一起提交。
// 沒跑也不會壞：沒查過的編號，原本就是從台灣商店對到的照樣直連，從外國商店對到的先當作沒有。
//   用法：node scripts/build-apple-tw.mjs [--all] [進度檔]
//     --all    全部重查一遍（唱片會上架也會下架，一年一次就夠），約一小時
//     進度檔   不寫就放在系統暫存夾。中途斷掉再跑一次會接著做，做完自己刪掉
//   不用任何金鑰。Apple 一分鐘大約只讓人問 20 次，被擋就等一下再問。
//
// 一次問 150 張，回來會漏；漏掉的縮成 20 張一組再問，還是沒有的最後一張一張問，單獨問也沒有才算台灣沒有。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

export const packSeen = ids => { let p = 0; return [...ids].map(Number).sort((a, b) => a - b).map(n => { const d = n - p; p = n; return d.toString(36); }).join(','); };
// data/apple-tw.json 的內容 → 問一個編號回 true（台灣有）、false（台灣沒有）、undefined（沒查過）；.slug＝{ 編號: 台灣版網址裡的名稱 }，沒列到的照試聽索引第 4 欄
export function readTw(x) { let p = 0; const seen = new Set(String(x.seen || '').split(',').filter(Boolean).map(d => String(p += parseInt(d, 36)))), no = new Set((x.no || []).map(String)); return Object.assign(id => (no.has(String(id)) ? false : seen.has(String(id)) ? true : undefined), { seen, no, slug: x.slug || {} }); }
// 試聽索引的一筆開不開得成直連。跟 dip-player.js 的 appleAlbumUrl 同一組條件
export const direct = v => !!v && /^[A-Z]{2}$/.test(String(v[0] || '')) && /^\d+$/.test(String(v[1] || '')) && /^[^/?#\s]+$/.test(String(v[3] || ''));

const wait = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function ask(ids) {      // 回 { 編號: [台灣版的專輯名, 藝人, 網址裡的名稱] }，只有問到的
  for (let t = 0; t < 12; t++) {
    await wait(Math.max(0, last + 3100 - Date.now())); last = Date.now();
    try { const r = await fetch(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=tw&entity=album`, { signal: AbortSignal.timeout(30000) }); if (r.ok) { const j = await r.json(); return Object.fromEntries((j.results || []).filter(x => x.wrapperType === 'collection').map(x => [String(x.collectionId), [x.collectionName || '', x.artistName || '', /\/album\/([^/?#]+)\/\d+/.exec(x.collectionViewUrl || '')?.[1] || '']])); } console.log(`  Apple 回 ${r.status}，等一下再問`); } catch (e) { console.log('  沒連上（' + e.message + '），等一下再問'); }
    await wait(Math.min(120, 20 * (t + 1)) * 1000);
  }
  throw new Error('Apple 一直不回，先停在這裡；再跑一次會接著做');
}

async function main() {
  const root = fileURLToPath(new URL('../', import.meta.url)), out = path.join(root, 'data/apple-tw.json'), args = process.argv.slice(2), all = args.includes('--all'), work = args.find(a => !a.startsWith('--')) || path.join(os.tmpdir(), 'dip-apple-tw.json');
  const rows = Object.values(JSON.parse(fs.readFileSync(path.join(root, 'data/apple-audio-runtime-v1.json'), 'utf8')).entries).map(v => (typeof v === 'string' ? JSON.parse(v) : v)).filter(direct), now = new Set(rows.map(v => String(v[1])));
  let was = readTw({}); try { was = readTw(JSON.parse(fs.readFileSync(out, 'utf8'))); } catch { /* 第一次跑 */ }
  // 進度：got＝台灣有的、miss＝問過幾輪還沒有的（1 大組、2 小組、3 單獨問過，確定沒有）
  let P = { got: {}, miss: {} }; try { P = JSON.parse(fs.readFileSync(work, 'utf8')); } catch { /* 從頭開始 */ }
  const save = () => { fs.writeFileSync(work + '.tmp', JSON.stringify(P)); fs.renameSync(work + '.tmp', work); }, todo = [...now].filter(id => all || !was.seen.has(id));
  console.log(`試聽索引 ${now.size} 個編號，這次要查 ${todo.length} 個${Object.keys(P.got).length ? `（接著做，已經問到 ${Object.keys(P.got).length} 個）` : ''}`);
  for (const [step, size] of [[1, 150], [2, 20], [3, 1]]) {
    const left = todo.filter(id => !P.got[id] && (P.miss[id] || 0) < step);
    for (let i = 0; i < left.length; i += size) { const a = left.slice(i, i + size), r = await ask(a); for (const id of a) { if (r[id]) { P.got[id] = r[id]; delete P.miss[id]; } else P.miss[id] = step; } save(); if (size > 1 || !(i % 20)) console.log(`  第 ${step} 輪 ${Math.min(i + size, left.length)}/${left.length}；台灣有 ${Object.keys(P.got).length}、還沒問到 ${Object.keys(P.miss).length}`); }
  }
  // 索引裡已經沒有的編號不留
  const fresh = new Set(todo), no = [...now].filter(id => (fresh.has(id) ? !P.got[id] : was.no.has(id))).map(Number).sort((a, b) => a - b), note = '台灣的 Apple Music 有沒有這張。no＝沒有的專輯編號，slug＝網址裡的名稱跟試聽索引不一樣的，seen＝查過的全部編號（壓過，解法在 scripts/build-apple-tw.mjs）。由那支產生，不要手改。';
  // 名稱：這次問到的用新的，沒問的留著上次的；跟索引一樣的、台灣沒有的、索引已經換掉的都不記
  const slug = {}, gone = new Set(no.map(String)); for (const v of rows) { const id = String(v[1]), tw = fresh.has(id) ? P.got[id]?.[2] : was.slug[id]; if (tw && tw !== v[3] && !gone.has(id) && /^[^/?#\s]+$/.test(tw)) slug[id] = tw; }
  const s = `{\n"_":${JSON.stringify(note)},\n"no":[\n${no.join(',\n')}\n],\n"slug":${JSON.stringify(slug, null, 1)},\n"seen":"${packSeen(now)}"\n}\n`; fs.writeFileSync(out + '.tmp', s); fs.renameSync(out + '.tmp', out);
  const home = new Set(rows.filter(v => v[0] === 'TW').map(v => String(v[1])));
  console.log(`✓ data/apple-tw.json：查過 ${now.size} 個編號，台灣有 ${now.size - no.length}、沒有 ${no.length}（原本就是台灣商店的 ${home.size} 個裡少了 ${[...home].filter(id => gone.has(id)).length}），網址名稱不一樣的 ${Object.keys(slug).length}，${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`);
  if (!args.includes('--keep')) fs.rmSync(work, { force: true });
}
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) { try { await main(); } catch (e) { console.error('✘ ' + e.message); process.exit(1); } }

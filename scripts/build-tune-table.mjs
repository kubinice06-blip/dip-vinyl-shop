// 頻率光譜（dip-tune-fly.js）的小表：每張唱片的封面縮圖、試聽網址、介紹第一句、試聽的是哪一首，依星圖上的位置切成 512 小檔，
// 飛到哪裡才載哪一檔（一檔約 6 KB）——執行時不查 Firestore／Worker／iTunes，一靠近就有封面、有聲音。
// 部署時由 build-tune-page.mjs 呼叫，產物不進版控。來源都在 repo 裡：
//   batch-progress/tune-lab/fly-record.json   { 雜湊: [封面短碼, 第一句] }（batch-progress/tune-lab/fly-record.mjs 產生；新上架的卡沒有也沒關係，頁面會自己去查）
//   data/apple-audio-runtime-v1.json          固定試聽
//   data/apple-audio-map-v1.json              試聽的歌名（previewTrackName）；沒記到的、要改寫的用 batch-progress/tune-lab/fly-songs.json 補（fly-songs.mjs 產生）
//   data/mood/card-moods.json                 三軸座標（切檔用原始分數的界線，同一張卡在頁面上算得出自己在哪一檔）
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';
export function buildTable(root, outDir) {
  const rd = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
  const src = fs.readFileSync(path.join(root, 'dip-player.js'), 'utf8'), m = src.match(/function normalizePreviewText\([\s\S]*?\n  \}/); if (!m) throw new Error('dip-player.js 找不到 normalizePreviewText');
  const norm = vm.runInNewContext(`(${m[0]})`), st = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'card-preview-status.js'), 'utf8'), st); const status = st.window.DipPreviewStatus || {};
  const rec = rd('batch-progress/tune-lab/fly-record.json'), audio = rd('data/apple-audio-runtime-v1.json').entries, moods = rd('data/mood/card-moods.json'), seed = rd('seed_cards.json');
  const pos = new Map(); moods._h.forEach((h, i) => { if (moods.cards[i]) pos.set(h, moods.cards[i]); });
  const cut = [0, 1, 2].map(k => { const v = [...pos.values()].map(c => c[k]).sort((a, b) => a - b); return [1, 2, 3, 4, 5, 6, 7].map(i => v[Math.floor(v.length * i / 8)]); });
  const cell = c => [0, 1, 2].reduce((s, k) => s * 8 + cut[k].filter(b => c[k] >= b).length, 0);
  // 試聽短碼：a221.<uuid base64>.<檔號>＝AudioPreview221、m4.…＝Music4；對不上樣式的原樣放
  const aud = u => { const r = /^https:\/\/audio-ssl\.itunes\.apple\.com\/itunes-assets\/(AudioPreview|Music)(\d*)\/v4\/..\/..\/..\/([0-9a-f-]{36})\/mzaf_(\d+)\.plus\.aac\.p\.m4a$/.exec(u); return r ? (r[1] === 'Music' ? 'm' : 'a') + r[2] + '.' + Buffer.from(r[3].replace(/-/g, ''), 'hex').toString('base64url') + '.' + r[4] : u; };
  // 歌名：拿掉重製、版本這種尾巴（「(2011 Remaster)」「- Remastered」「[Bonus Track]」），現場、合作、副題留著
  const names = rd('data/apple-audio-map-v1.json').entries, more = rd('batch-progress/tune-lab/fly-songs.json'), NOTE = /remaster|remast[eé]ri[sz]|(album|lp|single|original|standard|mono|stereo) version|bonus track|^(mono|stereo)$|^\d{4} (mix|version)$/i;
  const tidy = t => { const s = t.replace(/\s*[(\[（]([^()\[\]（）]*)[)\]）]/g, (m, x) => NOTE.test(x) ? '' : m).replace(/\s+[-–]\s+([^-–]+)$/, (m, x) => NOTE.test(x) ? '' : m).replace(/\s+/g, ' ').trim(); return [...(s || t)].slice(0, 80).join(''); };
  // 沒有 Apple 試聽、但專輯頁放得出 YouTube 試聽的（data/youtube-preview-runtime-v1.json）：星圖上還是不出聲，只是話要講對
  const ytf = path.join(root, 'data/youtube-preview-runtime-v1.json'), tube = fs.existsSync(ytf) ? JSON.parse(fs.readFileSync(ytf, 'utf8')).entries || {} : {}, yt = [];
  const files = new Map(), np = []; let ns = 0, n = 0, nv = 0, nc = 0, big = 0;
  for (const [artist, album] of seed) {
    const id = idOf(artist, album), h = fnv(id), c = pos.get(h); if (!c) continue;
    const key = norm(artist) + '\0' + norm(album), hit = audio[key], v = Array.isArray(hit) ? hit : typeof hit === 'string' ? JSON.parse(hit) : null, pv = v?.[2] && !['unavailable', 'disabled'].includes(status[id]) ? aud(v[2]) : '';
    const nm = names[key], song = pv ? tidy(more[key.replace('\0', '|')] || (nm?.previewUrl === v[2] ? nm.previewTrackName : '') || '') : '';
    const r = rec[h.toString(36)] || ['', '']; const k = cell(c); if (!files.has(k)) files.set(k, {}); files.get(k)[h.toString(36)] = song ? [r[0], pv, r[1], song] : [r[0], pv, r[1]]; n++; if (song) ns++; if (pv) nv++; else { np.push(h); if ((tube[key]?.[0] || tube[key]?.[1]) && status[id] !== 'disabled') yt.push(h); } if (r[0]) nc++;
  }
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const sum = crypto.createHash('sha1');
  for (const [k, o] of files) { const s = JSON.stringify(o); big = Math.max(big, Buffer.byteLength(s)); sum.update(s); fs.writeFileSync(path.join(outDir, k + '.json'), s); }
  // 索引檔：切檔界線、沒有試聽的卡（飛的時候不會停在上面）、其中翻開才聽得到的（yt）、內容版號（小檔的網址帶它，內容變了才重抓）
  const ver = sum.digest('hex').slice(0, 8), b64 = L => Buffer.from(new Uint32Array(L).buffer).toString('base64'), idx = JSON.stringify({ ver, cut, np: b64(np), yt: b64(yt) });
  fs.writeFileSync(path.join(outDir, 'i.json'), idx); return { ver: crypto.createHash('sha1').update(idx).digest('hex').slice(0, 8), cut, n, nv, nc, ns, files: files.size, big };
}
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) { const [root = '.', out = 'tune/t'] = process.argv.slice(2); const r = buildTable(root, out); console.log(`${r.files} 檔，${r.n} 張（有試聽 ${r.nv}、有歌名 ${r.ns}、有封面 ${r.nc}），最大一檔 ${(r.big / 1024).toFixed(1)} KB`, JSON.stringify(r.cut)); }

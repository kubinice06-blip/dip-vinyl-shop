// 12-28：寫入前的複核。sp-dur 秒數相同只代表「Spotify＝Apple 配到的那張」，Apple 配錯時會一起錯（Irish Coffee 1971 配到 2004 年新專輯）。
// 列出收下的卡裡：① 以前有人退過的（附當時理由）② 簡介用〈〉點名的歌、連結那張一首都沒有的。用法：node sp-recheck.mjs <NNN> [簡介.json（mapKey → 文字）]
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), items = J(`${D}rv-batches/sp-${process.argv[2]}.json`).filter(x => x.verdict === 'accept'), desc = process.argv[3] ? J(process.argv[3]) : {};
const inv = new Map(J(D + 'inventory.json').map(r => [r.kvKey, r])), base = k => k.replace(/^((prev-unsure|prev|retro|audit|stale):)+/, '').replace(/\++$/, '').replace(/:[A-Za-z0-9]{22}$/, ''), old = {};
for (const [k, v] of Object.entries(J(D + 'sp-verdicts.json'))) if (v.verdict !== 'accept') (old[base(k)] ||= []).push(v);
const n = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
let a = 0, b = 0;
for (const x of items) { const k = base(x.k), head = `${x.card || k} → ${x.spotify || ''} ${x.id}`;
  if (old[k]) { a++; console.log('① ' + head); for (const v of old[k]) console.log('     ', v.id === x.id ? '（同一個 ID）' : v.id || '（沒記 ID）', v.reason.slice(0, 200)); }
  const f = `${D}sp-pages/${x.id}.json`, names = [...String(desc[inv.get(k)?.mapKey] || '').matchAll(/〈([^〉]+)〉/g)].map(m => m[1]); if (!names.length || !fs.existsSync(f)) continue;
  const p = J(f), T = (p.tracksAll || p.tracks || []).map(t => n(t.t || t)); if (!names.some(s => T.some(t => t.includes(n(s)) || (t.length > 3 && n(s).includes(t))))) { b++; console.log('② ' + head + '｜點名的歌：' + names.join('、')); } }
console.log(`收下 ${items.length}：以前退過 ${a}、點名的歌都沒有 ${b}`);

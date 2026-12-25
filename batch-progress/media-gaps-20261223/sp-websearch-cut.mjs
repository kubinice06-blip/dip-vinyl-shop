// 12-25：網路搜尋（代理、限定 open.spotify.com）逐張找專輯頁的題目。對象＝有藝人 ID 但公開頁目錄被截斷、又沒用 API 搜過的缺口卡
// （試查 6 張中 3 張）。輸出 ws-batches/ws-NNN.tsv（編號\t查詢字）與 ws-index.json（編號→kvKey）；代理交 ws-batches/ws-NNN.out（編號\tID ID …）。
// 用法：node sp-websearch-cut.mjs [--per=90] [--files=6] [--pool=trunc|noid|classical|full]；可重跑，已出過的不重出。
import fs from 'node:fs';
import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const PER = +arg('per', 90), FILES = +arg('files', 6), POOL = arg('pool', 'trunc');
const inv = J('inventory.json'), ids = J('sp-artist-ids-all.json'), trunc = J('sp-artist-ids-trunc.json');
const done = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of J(f)) done.add(a.key);
const rej = new Set(J('../spotify-fill-20261106/rejected.json').map(r => r.key));
for (const l of fs.readFileSync(D + 'sp-search.jsonl', 'utf8').split('\n')) if (l.trim()) done.add(JSON.parse(l).kvKey);
const index = fs.existsSync(D + 'ws-index.json') ? J('ws-index.json') : []; const asked = new Set(index);
const n = new Map(); const L = inv.filter(r => r.spotify !== 'url' && !done.has(r.kvKey) && !rej.has(r.kvKey) && !asked.has(r.kvKey)).filter(r => {
  const va = /^(various|v\.?a\.?$|群星|original soundtrack)/i.test(r.artist), cl = isClassicalKv(r.kvKey), has = !!ids[r.artist]?.length;
  if (POOL === 'classical') return cl; if (cl) return false;
  if (POOL === 'noid') return !has || va; if (va) return false;
  return POOL === 'trunc' ? !!trunc[r.artist] : has && !trunc[r.artist];
});
for (const r of L) n.set(r.artist, (n.get(r.artist) || 0) + 1);
L.sort((a, b) => (b.spotify === 'nourl') - (a.spotify === 'nourl') || n.get(b.artist) - n.get(a.artist) || a.artist.localeCompare(b.artist));
fs.mkdirSync(D + 'ws-batches', { recursive: true });
let b = fs.readdirSync(D + 'ws-batches').filter(f => f.endsWith('.tsv')).length; const cut = L.slice(0, PER * FILES);
for (let i = 0; i < cut.length; i += PER) {
  const f = `ws-batches/ws-${String(++b).padStart(3, '0')}.tsv`;
  fs.writeFileSync(D + f, cut.slice(i, i + PER).map(r => { index.push(r.kvKey); return `${index.length - 1}\t${r.artist} "${r.album.replace(/"/g, '')}" album spotify`; }).join('\n') + '\n'); console.log(f);
}
fs.writeFileSync(D + 'ws-index.json', JSON.stringify(index)); console.log(`pool ${POOL} ${L.length}, cut ${cut.length}, left ${L.length - cut.length}`);

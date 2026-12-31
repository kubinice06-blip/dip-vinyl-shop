// 古典卡試聽的「錄音層級」重審（12-23）：v4 以前的審核提示沒有要求核對是哪一次錄音（同一位演奏家／指揮
// 常錄同一曲目好幾次），那些 accept 一律用 v4 規則重審一次。題目沿用原本的 k（rv-collect 以最後收的裁定為準，
// 重審 reject 會蓋掉舊 accept），flags 加上 classical-recording, recheck。
// 用法：node rv-classical-recheck.mjs [--since=pv-034]（只重審在這個批次之前出過題的；預設 pv-034＝v4 第一批）
import fs from 'node:fs';
import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname;
const SINCE = (process.argv.find(a => a.startsWith('--since='))?.split('=')[1]) || 'pv-034';
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const files = fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f)).sort();
const latest = new Map(), v4asked = new Set(), rechecked = new Set();
for (const f of files) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) {
  if (f.replace('.json', '') >= SINCE) { v4asked.add(x.k); if (/recheck/.test(x.flags || '')) rechecked.add(x.k); }
  else latest.set(x.k, x);
}
const items = [];
for (const [k, x] of latest) {
  if (verdicts[k]?.verdict !== 'accept' || !isClassicalKv(k) || v4asked.has(k) || rechecked.has(k)) continue;
  const flags = String(x.flags || '').split(', ').filter(Boolean);
  for (const f of ['classical-recording', 'recheck']) if (!flags.includes(f)) flags.push(f);
  items.push({ ...x, flags: flags.join(', ') });
}
let next = +files.at(-1).match(/\d+/)[0] + 1;
const out = [];
for (let i = 0; i < items.length; i += 40) {
  const f = `pv-${String(next++).padStart(3, '0')}.json`;
  fs.writeFileSync(D + 'rv-batches/' + f, JSON.stringify(items.slice(i, i + 40), null, 1));
  out.push(f);
}
console.log(JSON.stringify({ items: items.length, files: out }));

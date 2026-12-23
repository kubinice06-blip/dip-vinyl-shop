// 收審核代理的裁定：讀 workflow 的 journal.jsonl（每個代理的回傳值），合成 <kind>-verdicts.json。
// 最終 accept＝判定代理 accept 且反方代理沒有 refute；其餘（reject／unsure／被 refute／沒回到）一律 reject。
// 用法：node rv-collect.mjs <pv|sp> <journal.jsonl> [...更多 journal]——種類一定要明寫：同一張卡可能同時有試聽題和 Spotify 題，
// 不能靠鍵去猜（2026-12-23 曾因此把試聽裁定誤記成 Spotify 裁定，已修）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const out = { pv: {}, sp: {} };
for (const k of ['pv', 'sp']) if (fs.existsSync(D + `${k}-verdicts.json`)) out[k] = JSON.parse(fs.readFileSync(D + `${k}-verdicts.json`, 'utf8'));
const KIND = process.argv[2];
// --rules=v4：這次收的裁定是用哪一版審核規則判的（古典卡只認 v4 起的 accept；舊裁定沒有這個欄位）
const RULES = process.argv.find(a => a.startsWith('--rules='))?.split('=')[1] || '';
if (!['pv', 'sp'].includes(KIND)) { console.error('usage: rv-collect.mjs <pv|sp> <journal.jsonl>...'); process.exit(1); }
// 只收這個種類批次裡出過的題
const asked = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => f.startsWith(KIND + '-'))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) asked.add(x.k);
let judged = 0, acc = 0, ref = 0;
for (const jf of process.argv.slice(3).filter(a => !a.startsWith('--'))) {
  const judge = new Map(), skep = new Map();
  for (const l of fs.readFileSync(jf, 'utf8').split('\n')) {
    if (!l.trim()) continue; let e; try { e = JSON.parse(l); } catch { continue; }
    const v = e.result ?? e.value ?? e.output ?? e.return ?? e;
    const arr = v?.verdicts; if (!Array.isArray(arr)) continue;
    for (const x of arr) {
      if (!x?.k) continue;
      if ('verdict' in x) judge.set(x.k, x); else if ('refuted' in x) skep.set(x.k, x);
    }
  }
  for (const [k, j] of judge) {
    if (!asked.has(k)) continue;
    const kind = KIND;
    judged++;
    let verdict = 'reject', reason = j.reason;
    if (j.verdict === 'accept') {
      const s = skep.get(k);
      if (s && !s.refuted) { verdict = 'accept'; acc++; reason = `${j.reason}｜反方：${s.reason}`; }
      else { ref++; reason = `${j.reason}｜反方：${s ? s.reason : '（未回覆，視同否決）'}`; }
    } else reason = `${j.verdict}：${j.reason}`;
    out[kind][k] = RULES ? { verdict, reason, rules: RULES } : { verdict, reason };
  }
}
for (const k of ['pv', 'sp']) fs.writeFileSync(D + `${k}-verdicts.json`, JSON.stringify(out[k], null, 1));
console.log(`judged ${judged}, accepted ${acc}, refuted-after-accept ${ref}; totals pv ${Object.keys(out.pv).length} sp ${Object.keys(out.sp).length}`);

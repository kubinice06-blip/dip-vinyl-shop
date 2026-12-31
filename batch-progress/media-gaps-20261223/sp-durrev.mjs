// 12-29：sp-dur 結果審稿用。把還沒裁定的列分兩堆：秒數合（預設收）與要人工看的；--write 時套用人工決定並寫 rv-batches 與 sp-verdicts。
// 人工決定檔：{"no":{"kvKey 去掉 cover6: 的開頭":"理由"},"yes":{…}}。用法：node sp-durrev.mjs <NNN> [決定.json] [--write]
import fs from 'node:fs'; import { isClassicalKv } from './pv-risk.mjs';
const DAY = new Date().toISOString().slice(5, 10);
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), [N, DEC] = process.argv.slice(2).filter(x => !x.startsWith('--')), dec = DEC ? J(DEC) : {}, V = J(D + 'sp-verdicts.json');
const rows = new Map(fs.readFileSync(D + 'sp-dur.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).map(r => [r.kvKey, r])), inv = new Map(J(D + 'inventory.json').map(r => [r.kvKey, r])), pick = (o, k) => Object.entries(o || {}).find(([p]) => k.slice(7).startsWith(p))?.[1];
const items = [], open = [];
for (const [kv, r] of rows) { const k = isClassicalKv(kv) ? 'retro:' + kv : kv; if (inv.get(kv)?.spotify === 'url' || (V[k]?.rules || '').startsWith('main-122') && V[k].id === r.id) continue;
  const no = pick(dec.no, kv), yes = pick(dec.yes, kv), ok = r.tw === true && (r.apN === r.spN || (r.spN === 30 && r.apN >= 30)) && r.same >= Math.min(r.apN, 30) * .86;
  if (!no && !yes && !ok) { open.push(r); continue; }
  items.push({ k, id: r.id, card: r.card, spotify: `${r.spBy} — ${r.sp} (${r.spY})`, verdict: no ? 'reject' : 'accept', why: no || yes || '每軌秒數與 Apple 版相同' + (r.apN > 30 ? '（公開頁只給前 30 軌）' : ''), r }); }
if (process.argv.includes('--write')) { const F = `${D}rv-batches/sp-${N}.json`; if (fs.existsSync(F)) throw new Error('已有 ' + F);
  for (const x of items) { const v = { verdict: x.verdict, reason: `主線審（${DAY}）：${x.why}`, rules: 'main-' + DAY.replace('-', ''), id: x.id }; if (V[x.k] && V[x.k].id !== x.id) { let p = 'prev-unsure:' + x.k; while (V[p]) p += '+'; V[p] = V[x.k]; } V[x.k] = v; }
  fs.writeFileSync(F, JSON.stringify(items.map(({ r, ...x }) => x), null, 1)); fs.writeFileSync(D + 'sp-verdicts.json', JSON.stringify(V, null, 1)); }
else { for (const x of items) if (x.verdict === 'accept') console.log(`+ ${x.k.replace(/^(retro:)?cover6:/, '')} | ${x.card.match(/\((\S+)\)$/)?.[1]} | ${x.r.ap.slice(0, 70)} | ${x.r.apBy.slice(0, 60)} | ${(x.r.apC || '').match(/(19|20)\d\d/)?.[0] || '-'} | ${x.r.sp === x.r.ap ? '=' : x.r.sp.slice(0, 60)} | ${x.r.spY} | ${x.r.apN}`);
  for (const r of open) console.log(`? ${r.kvKey.slice(7)} ${r.id}\n   A ${r.ap} | ${r.apBy.slice(0, 80)} | ${(r.apC || '').slice(0, 40)} | ${r.apN}: ${r.A.join(' ')}\n   S ${r.sp} | ${r.spBy.slice(0, 60)} | ${r.spY} ${r.spN} tw=${r.tw} 同位 ${r.same} 有 ${r.any}: ${r.S.join(' ')}`); }
console.log('收', items.filter(x => x.verdict === 'accept').length, '退', items.filter(x => x.verdict === 'reject').length, '待看', open.length);

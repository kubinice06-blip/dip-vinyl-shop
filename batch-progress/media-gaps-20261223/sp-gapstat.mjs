// 12-30：剩下沒有 Spotify 連結的卡，依「為什麼沒有」分類（每張只算一類，依序判斷）。用法：node sp-gapstat.mjs [--list=類別]
import fs from 'node:fs'; import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), am = J('../../data/apple-audio-map-v1.json').entries, off = J('apple-official.json'), V = J('sp-verdicts.json');
const S = new Map(fs.readFileSync(D + 'sp-official-search.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).map(r => [r.kvKey, r])), last = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]).pop();
const noTW = new Set(J(last).filter(x => /^not-in-TW/.test(x.why)).map(x => x.key)), G = {}, LIST = process.argv.find(a => a.startsWith('--list='))?.slice(7);
for (const c of J('inventory.json')) { if (c.spotify === 'url') continue; const k = c.kvKey, s = S.get(k), v = V[k] || V['retro:' + k];
  const g = noTW.has(k) ? '台灣不能播' : off[k] ? (s?.found ? '找到的是別張，審掉' : s?.textDone ? 'Apple 有、正式盤名搜不到' : 'Apple 有、還沒搜') : am[c.mapKey]?.status === 'matched' ? 'Apple 有、查不到正式盤名' : v?.verdict === 'reject' ? 'Apple 沒有、找過的候選都不對' : 'Apple 沒有、沒有候選';
  (G[g] ||= [0, 0])[+isClassicalKv(k)]++; if (g === LIST) console.log(k, c.year); }
if (!LIST) for (const [g, [o, c]] of Object.entries(G).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1])) console.log(g, o + c, `（古典 ${c}）`);

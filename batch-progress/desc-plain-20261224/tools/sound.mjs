#!/usr/bin/env node
// 聽感要確定（2026-12-26 店主：「只有確定聽感才寫，不確定不寫」）。repo 根執行。
//   node …/sound.mjs list [--json]   列出聽感只靠一個網站的卡（r/facts 的 sound 條目，維基各語言算同一個網站）
//   node …/sound.mjs draw <n> <種子>  從「只靠一個網站」與「只改字句」兩批各抽 n 張，查證用
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const [cmd, a, b] = process.argv.slice(2), D = 'batch-progress/desc-plain-20261224/';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const seed = new Map(J('seed_cards.json').map(r => [(r[0] + '|' + r[1]).toLowerCase(), r]));
const by = new Map(fs.readdirSync(D + 'work').filter(f => /^c\d+\.json$/.test(f)).flatMap(f => J(D + 'work/' + f)).map(x => [x.id, x.key]));
const host = u => { const m = String(u || '').match(/https?:\/\/([^/]+)/); if (!m) return ''; const h = m[1].replace(/^www\./, ''); return /wikipedia\.org$/.test(h) ? 'wikipedia.org' : h.replace(/^(cdn|m|en|shop)\./, ''); };
const one = fs.readdirSync(D + 'r/facts').flatMap(f => J(D + 'r/facts/' + f)).map(x => ({ id: x.id, key: by.get(x.id), hosts: [...new Set((x.facts || []).filter(y => y.block === 'sound').map(y => host(y.src)))] })).filter(x => x.hosts.length < 2 && seed.has(x.key));
if (cmd === 'list') { console.log(process.argv.includes('--json') ? JSON.stringify(one, null, 1) : one.map(x => `${x.id}\t${x.key}\t${x.hosts[0] || '無'}`).join('\n')); console.error(`只靠一個網站 ${one.length} 張`); }
if (cmd === 'draw') { const h = k => createHash('sha1').update(b + '|' + k).digest('hex'), pick = l => l.sort((x, y) => h(x) < h(y) ? -1 : 1).slice(0, +a);
  const pq = fs.readdirSync(D + 'rows').filter(f => /^[pq]\d+\.json$/.test(f)).flatMap(f => J(D + 'rows/' + f)).map(r => r.key).filter(k => seed.has(k));
  console.log('只靠一個網站：\n  ' + pick(one.map(x => x.key)).join('\n  ') + '\n只改字句：\n  ' + pick(pq).join('\n  ')); }

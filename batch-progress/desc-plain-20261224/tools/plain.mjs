#!/usr/bin/env node
// 白話改寫的機器檢查。repo 根執行。
//   node …/plain.mjs qa <work.json> <out.json> [--ids=1,2,3]   ids＝該寫的 id（沒給就只檢查有交的）
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export const ban = /主事者|盤名|織體|肌理|音景|音場|場域|語彙|操刀|執掌|操持|撐起|貫穿|收束|推進|鋪陳|鋪成|織進|織成|交織|勾勒|骨架|底色|張力|脈衝|辯證|解構|文本|語境|聲響建構|敘事性|擔綱|坐鎮|自成一格|獨樹一格|傑作|必聽|里程碑|層次豐富|融合多種|具有代表性|不容錯過|淋漓盡致|本作|全碟|彼此滲透|遊走|游走/;
export const soft = /質地|密度|線條|顆粒|堆疊|疊上|敘事|語言|班底|掛名|首作|聲響|氛圍|基調|底子|收尾|並置|駁雜|領銜|被視為|常被|為核心|的存在|空間感|意象|留白|路數|亮相|現身|索性|偏偏|不料|反倒/;
const jargon = /\b(drone|riff|loop|riddim|lap steel|vamp|ostinato|breakbeat|sequencer|field recording|overdub|dubplate|toasting|slackness|tape delay|feedback|groove|crossover|session)s?\b|對位|調式|微分音|複節奏|泛音|回授|賦格|無調性|切分|動機|宣敘調|複調|序列/i;
const simp = /[们这来说过时国际开关见证华语电视习动员双专辑签约终选价观论坛对从会众组织实现发达经济应该请问题让边书买卖东车马鸟鱼龙凤丰艺术录历纪乐为无与软权变现类点热战强气长闻队]/;
const w = t => [...t].reduce((a, ch) => a + (/[\x00-\x7F]/.test(ch) ? 0.5 : 1), 0);
export function check(c, d) {
  const p = [], s = [], n = [...d].length;
  if (n > 240 || n < 150) p.push('字數 ' + n);
  const bare = d.replace(/《[^》]*》|〈[^〉]*〉/g, '');
  if (/[一-鿿][,;:?!]|[,;:?!][一-鿿]|\([一-鿿]|[一-鿿]\)/.test(bare)) p.push('半形標點');
  const noName = c && c.artist ? bare.split(c.artist).join('') : bare; // 日文團名本來就寫「国」
  if (simp.test(noName)) p.push('簡體? ' + noName.match(simp)[0]);
  if (ban.test(bare)) p.push('禁詞 ' + [...new Set(bare.match(new RegExp(ban, 'g')))].join('、'));
  if (soft.test(bare)) s.push('書面詞? ' + [...new Set(bare.match(new RegExp(soft, 'g')))].join('、'));
  const jg = bare.match(new RegExp(jargon, 'gi')); if (jg) s.push('術語有解釋嗎? ' + [...new Set(jg)].join('、'));
  if (!d.includes('《')) p.push('沒有盤名《》');
  if (/\b\d{1,2}:\d\d\b/.test(bare)) p.push('曲長');
  if (/第\s?[一二三四五六七八九十\d]+\s?軌|軌數|[AB]\s?面/.test(d)) s.push('軌序?');
  if (/\d{4}\s?年\s?\d{1,2}\s?月\s?\d{1,2}\s?日/.test(d)) p.push('發行日到日');
  if (/不只[^。]*而是|不僅[^。]*而是|不是[^。，]*[，]?而是|與其說/.test(d)) p.push('不是…而是');
  if (/？/.test(bare)) p.push('設問');
  if (/受訪|訪談|表示|坦言|直言|自述|自陳|樂評|媒體形容|曾說|他說|她說|回憶說/.test(bare)) s.push('誰說的?');
  if (/告示牌|Billboard|排行榜|榜第|萬張|銷量|白金|金唱片/.test(bare)) s.push('榜位／銷量?');
  const h = (d.match(/^[^。！？]*[。！？]/) || [''])[0];
  if (w(h) > 50) p.push('第一句加權 ' + w(h));
  if (/^這張專輯/.test(h)) p.push('這張專輯開頭');
  if (/你|我/.test(bare)) s.push('你我?');
  if (/軌|盤號|封套|封面|版本|再版|廠牌|唱片公司|銷量/.test(h)) s.push('第一句雜項?');
  for (const t of bare.split(/[。！？；]/)) if ((t.match(/，/g) || []).length > 3) s.push('長句：' + t.slice(0, 12) + '…');
  const src = (c.desc + ' ' + (c.older || '') + ' ' + c.artist + ' ' + c.album + ' ' + c.year + ' ' + (c.genres || []).join(' ')).toLowerCase();
  const num = t => (t.match(/\d+/g) || []);
  const nw = [...new Set([...num(d), ...(d.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.-]{2,}/g) || []).map(x => x.toLowerCase().replace(/[.’']$/, ''))])].filter(x => !src.includes(x));
  if (nw.length) s.push('原稿沒有：' + nw.join(' '));
  return { p, s, n };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, wf, of, ...rest] = process.argv.slice(2);
  if (cmd !== 'qa') process.exit(2);
  const W = new Map(JSON.parse(fs.readFileSync(wf, 'utf8')).map(x => [x.id, x])), O = JSON.parse(fs.readFileSync(of, 'utf8'));
  const ids = (rest.find(x => x.startsWith('--ids=')) || '').slice(6).split(',').filter(Boolean).map(Number);
  let bad = 0; const seen = new Set(), f4 = new Map();
  for (const r of O) { const c = W.get(r.id); seen.add(r.id); if (!c) { console.log('✗', r.id, 'id 不在卡單'); bad++; continue; }
    if (r.need) continue; if (!r.desc) { console.log('✗', r.id, '沒有 desc 也沒有 need'); bad++; continue; }
    const { p, s, n } = check(c, r.desc); const k = [...r.desc.replace(/\s/g, '')].slice(0, 4).join(''); if (f4.has(k)) s.push('開頭四字同 ' + f4.get(k)); f4.set(k, r.id);
    if (p.length) bad++; if (p.length || s.length) console.log(p.length ? '✗' : '·', r.id, n, [...p, ...s.map(x => `（${x}）`)].join('、')); }
  for (const i of ids) if (!seen.has(i)) { console.log('✗ 缺', i); bad++; }
  console.log(bad ? `✗ ${bad} 張有硬傷` : '✓ 沒有硬傷', `｜寫好 ${O.filter(r => r.desc && !r.need).length}、退回 ${O.filter(r => r.need).length}`);
  process.exit(bad ? 1 : 0);
}

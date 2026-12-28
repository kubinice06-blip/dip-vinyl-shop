#!/usr/bin/env node
// 聽感逐張改稿：把卡片切成一份一份給代理讀。repo 根執行。
//   node …/sound-pack.mjs <cards.json> <wiki.json,…> <outDir> <prefix> <每份張數> <五分|非五分> [--ready]   --ready＝只切維基已抓完的份
import fs from 'node:fs';
const [cf, wf, od, pre, per, which, ...rest] = process.argv.slice(2);
const SO = rest.includes('--sound'); // --sound＝維基只附樂評與聲音段
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), W = {}, DONE = new Set(); for (const f of wf.split(',')) for (const [n, w] of Object.entries(J(f))) { DONE.add(+n); if (w) W[n] = w; } // 後面的檔蓋前面的
const P = J(cf).filter(x => (x.classic == 5) === (which === '五分'));
const nz = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const cut = (s, n) => s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') + ' …' : s;
export function wiki(x) {
  const w = W[x.n]; if (!w?.x) return null; const t = nz(w.t), a = nz(x.album), r = nz(x.artist);
  const T = w.x.replace(/\r/g, ''), hit = a && (t === a || t.startsWith(a) || a.startsWith(t) && t.length > 3 && t !== r) && !(t === r && !/album|soundtrack/i.test(T.slice(0, 220)));
  if (hit) { // 專輯條目
    const secs = T.split(/\n(?===[^=])/), head = cut(secs[0].replace(/\n+/g, ' '), SO ? 250 : 700); let o = head, left = SO ? 2600 : 3000;
    const pick = re => { for (const s of secs.slice(1)) { const h = (s.match(/^==+\s*(.*?)\s*==+/) || [])[1] || ''; if (!re.test(h) || o.includes('【' + h + '】')) continue; const b = s.replace(/^==+.*?==+/, '').replace(/\n+/g, ' ').trim(); if (!b) continue; const c = cut(b, Math.min(left, /person|musician|credit|line/i.test(h) ? 500 : 1700)); left -= c.length; o += `\n【${h}】${c}`; if (left < 150) return; } };
    pick(/recep|critic|review|kritik|rezep|critique|accueil|評/i); pick(/music|compos|style|sound|content|overview|theme|musik|音楽|音樂/i); if (!SO) pick(/legacy/i); if (!SO) { pick(/^(personnel|musicians|credits|line-?up)/i); pick(/record|background|production|history/i); }
    return { t: w.t, o };
  }
  if (t === r || t.includes(r) || r.includes(t)) { // 藝人條目：只留提到這張的句子
    if (a.length < 4 || a === r) return null; const s = T.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/).filter(q => nz(q).includes(a)); return s.length ? { t: w.t + '（藝人條目，只列提到這張的句子）', o: cut(s.join(' '), 1200) } : null;
  }
  return null;
}
if (od) {
  const n = +per; let k = 0, made = 0, noW = 0;
  for (let i = 0; i < P.length; i += n) { k++; const c = P.slice(i, i + n), f = `${od}/${pre}${String(k).padStart(2, '0')}.txt`; if (fs.existsSync(f)) continue; if (rest.includes('--ready') && c.some(x => !DONE.has(x.n))) continue;
    fs.writeFileSync(f, c.map(x => { const w = wiki(x); if (!w) noW++; return `@${x.n} ｜${x.artist}《${x.album}》${x.year}｜經典度 ${x.classic}｜${(x.genres || []).join('、')}\n現在線上：${x.desc}${x.facts ? `\n研究稿${x.hosts ? `（全部只來自 ${x.hosts}）` : ''}：` + x.facts.map(q => `\n [${q.block}${q.h ? '｜' + q.h : ''}] ${q.text}`).join('') + (x.notes ? `\n備註：${x.notes}` : '') : ''}\n${w ? `維基〈${w.t}〉：${w.o}` : '維基：沒有這張的條目'}`; }).join('\n\n----\n\n') + '\n'); made++; }
  console.log(`共 ${P.length} 張 ${k} 份，這次切出 ${made} 份，其中沒有維基條目 ${noW} 張`);
}

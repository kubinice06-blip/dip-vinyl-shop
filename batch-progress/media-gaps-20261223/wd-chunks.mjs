// Wikidata（WDQS）分段下載 Spotify 專輯 ID（P2205）＋盤名＋演出者名（多語）。QLever 額度被共用出口 IP 用光時的備援。
// 以 Spotify ID 首字元切 62 段，每段一個查詢；已下載的段跳過。輸出 wd/albums-<c>.tsv
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname + 'wd/';
fs.mkdirSync(D, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('');
const LANGS = '"en","zh","zh-tw","zh-hant","zh-hk","zh-cn","zh-hans","ja","ko","mul"';
for (const c of chars) {
  const f = `${D}albums-${c}.tsv`;
  if (fs.existsSync(f) && fs.statSync(f).size > 100) continue;
  const q = `SELECT ?a ?s ?l ?pl WHERE { ?a wdt:P2205 ?s . FILTER(STRSTARTS(?s, "${c}")) ?a rdfs:label ?l . FILTER(LANG(?l) IN (${LANGS})) OPTIONAL { ?a wdt:P175 ?p . ?p rdfs:label ?pl . FILTER(LANG(?pl) IN (${LANGS})) } }`;
  for (let i = 0; i < 5; i++) {
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/tab-separated-values', 'User-Agent': 'dip-vinyl-media-gaps/1.0 (https://dipvinyl.tw)' }, body: 'query=' + encodeURIComponent(q) }).catch(e => ({ ok: false, status: String(e) }));
    if (r.ok) { const t = await r.text(); fs.writeFileSync(f, t); console.log(c, t.split('\n').length); break; }
    console.log(c, 'fail', r.status); await sleep(20000 * (i + 1));
  }
  await sleep(1500);
}
console.log('wd-chunks done');

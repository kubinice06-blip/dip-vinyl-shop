// 已寫進 KV、沒經過審核的古典卡 Spotify 連結補審（12-23 主線複查：同一位演奏家／指揮常錄同一曲目好幾次，
// 盤名「作曲家: 曲名」＋藝人對得上，不代表是卡片那一次錄音；試聽那邊抓到 Gilels《Brahms 2》→ 拿坡里現場版）。
// 題目的 k 是 'retro:'+kvKey（不和 sp-apply 的出題撞鍵），flags 標 classical-recording, already-linked。
// 可重跑：已出過題、已有裁定的跳過。用法：node sp-classical-retro.mjs
import fs from 'node:fs';
import { spAlbum } from './sp-page.mjs';
import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname;
const verdicts = fs.existsSync(D + 'sp-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'sp-verdicts.json', 'utf8')) : {};
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const files = fs.readdirSync(D + 'rv-batches').filter(f => /^sp-\d+\.json$/.test(f)).sort();
const asked = new Set(); for (const f of files) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) asked.add(x.k);
let next = files.length ? +files.at(-1).match(/\d+/)[0] + 1 : 0;
const waves = fs.readdirSync(D).map(f => f.match(/^sp-applied-(w\d+)\.json$/)?.[1]).filter(Boolean).sort();
const items = [];
for (const w of waves) {
  if (!fs.existsSync(D + `sp-plan-${w}.json`)) continue; // 12-26：w74 是手動單筆，沒有計畫檔
  const plan = JSON.parse(fs.readFileSync(D + `sp-plan-${w}.json`, 'utf8'));
  const applied = new Set(JSON.parse(fs.readFileSync(D + `sp-applied-${w}.json`, 'utf8')).map(x => x.key || x));
  for (const p of plan) {
    if (!applied.has(p.key) || !isClassicalKv(p.key)) continue; // 審核過的也重審：舊審核規則對古典只要求「是這首曲子的正常錄音」
    const k = 'retro:' + p.key;
    if (asked.has(k) || verdicts[k]) continue;
    asked.add(k);
    const pg = await spAlbum(p.id, { needTracks: true }).catch(() => null);
    const c = inv.get(p.key);
    items.push({
      k, card: `${p.artist} — ${p.album} (${c?.year || ''})`,
      spotify: pg ? `${(pg.artists || []).map(a => a.name).join(', ')} — ${pg.name} (${pg.year}, ${pg.type}, ${pg.n} 軌, 台灣可播 ${pg.tw})` : `${(p.spArtists || []).join(', ')} — ${p.spName} (${p.spYear})`,
      id: p.id, flags: 'classical-recording, already-linked', via: `${p.via} (${w})`,
      tracks: (pg?.tracks || []).slice(0, 12),
    });
  }
}
// sp-apply 列出的待審古典候選（還沒寫進 KV）
for (const x of (fs.existsSync(D + 'sp-classical-pending.json') ? JSON.parse(fs.readFileSync(D + 'sp-classical-pending.json', 'utf8')) : [])) {
  if (asked.has(x.k) || verdicts[x.k]) continue;
  asked.add(x.k);
  const pg = await spAlbum(x.id, { needTracks: true }).catch(() => null);
  items.push({ ...x, tracks: (pg?.tracks || []).slice(0, 12) });
}
const out = [];
for (let i = 0; i < items.length; i += 40) {
  const f = `sp-${String(next++).padStart(3, '0')}.json`;
  fs.writeFileSync(D + 'rv-batches/' + f, JSON.stringify(items.slice(i, i + 40), null, 1));
  out.push(f);
}
console.log(JSON.stringify({ items: items.length, files: out }));

#!/usr/bin/env node
// 產生 data/shop/cards.json：店內在售唱片的「卡面資料」（三軸、年份、作曲家、頂點級別、封面、開場一句）。
//
// 為什麼要有這份：首頁與「店內挖寶」只要一百多張的資料，原本卻得先載整份 seed_cards.json（傳輸 470 KB），
// 再向 Firestore 逐批問封面，手機上要 4 秒才看得到第一張。這份傳輸約 10 KB，一開頁就能畫。
//
//   node scripts/build-shop-cards.mjs            離線重組：封面與開場句沿用現有檔案
//   node scripts/build-shop-cards.mjs --covers   另外把封面更新成後台現在設定的那張（Pages 部署時跑這個；連不上就沿用舊的）
//   node scripts/build-shop-cards.mjs --fetch    再加上向 Worker /album-desc 補齊缺的開場句
//
// 門市清單一有變動（scripts/sync-shop-inventory.mjs 跑過）就跑一次 --fetch，連同 inventory.json 一起提交。
// 沒跑也不會壞：前台碰到這份沒有的卡，會自己退回去載卡池與問封面，只是慢一點。
//
// names：還沒進卡池、標價單寫法又不同的那幾張，用介紹檔（descs.json）整理過的 [藝人, 片名]；介紹是照這個名字對的，沒有它會變成「暫無介紹」。
// rows 每列欄位順序＝卡池 seed_cards.json 的前九欄，後面多兩欄：
//   [藝人, 專輯, 經典度, 冷門度, 硬蕊度, 曲風, 年份, 作曲家, 頂點級別, 封面網址, 開場一句]
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Shop = require('../dip-shop.js');
const Cover = require('../dip-cover.js');
const FETCH = process.argv.includes('--fetch'), COVERS = FETCH || process.argv.includes('--covers');
const OUT = 'data/shop/cards.json';
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

const seed = read('seed_cards.json', []);
const inv = read('data/shop/inventory.json', { items: [] });
const pending = read('data/shop/pending-meta.json', {}).items || {};
const nameById = new Map((read('data/shop/descs.json', {}).items || []).flatMap(d => (d.ids || []).map(id => [id, [d.artist, d.album]])));
const names = Object.fromEntries(inv.items.filter(it => !it.artist && nameById.has(it.id)).map(it => [it.id, nameById.get(it.id)]));
const old = new Map((read(OUT, { rows: [] }).rows || []).map(r => [Shop.keyOf(r[0], r[1]), r]));
if (!seed.length || !inv.items.length) { console.error('✘ 卡池或門市清單讀不到，沒有產出'); process.exit(1); }

const seedBy = new Map(seed.map(r => [Shop.keyOf(r[0], r[1]), r]));
const rows = [], missing = [];
const seen = new Set();
for (const it of inv.items) {
  if (it.status !== 'in_stock' && it.status !== 'pending_card') continue;
  const key = it.cardKey || Shop.keyOf(it.artist, it.album);
  if (seen.has(key)) continue;
  seen.add(key);
  const s = seedBy.get(key);
  if (!s) { if (!pending[it.id]) missing.push(`${it.artist || it.listedArtist}《${it.album || it.listedTitle}》`); continue; }   // 還沒進卡池的由 pending-meta.json 供資料
  const prev = old.get(key) || [];
  rows.push([s[0], s[1], s[2], s[3], s[4], s[5], s[6] || 0, s[7] || '', s[8] || '', prev[9] || '', prev[10] || '']);
}

const cardIdOf = (artist, album) => (artist + '|' + album).toLowerCase().replace(/\//g, '-').trim();   // ＝index.html cardIdOf
const html = COVERS ? fs.readFileSync('index.html', 'utf8') : '';
if (COVERS) {
  const project = (html.match(/projectId: "([^"]+)"/) || [])[1];
  const root = `projects/${project}/databases/(default)/documents`;
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    try {
      const res = await fetch(`https://firestore.googleapis.com/v1/${root}:batchGet`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ documents: part.map(r => `${root}/card_catalog/${cardIdOf(r[0], r[1])}`), mask: { fieldPaths: ['coverUrl'] } }),
      });
      if (!res.ok) throw new Error('Firestore ' + res.status);
      const by = new Map((await res.json()).filter(x => x.found).map(x => [x.found.name.split('/').pop(), x.found.fields?.coverUrl?.stringValue || '']));
      for (const r of part) { const u = Cover.safe(by.get(cardIdOf(r[0], r[1])) || ''); if (u) r[9] = u; }
    } catch (e) { console.error(`⚠ 封面沒更新（${e.message}），沿用舊的`); }
  }
}
if (FETCH) {
  const worker = (html.match(/const WORKER_URL = '([^']+)'/) || [])[1];
  // 開場一句：卡池介紹的第一句，夠短（46 字內）才用；介紹都已預先寫好存在 KV，這裡只是讀出來
  const need = rows.filter(r => !r[10]);
  for (let i = 0; i < need.length; i += 8) {
    await Promise.all(need.slice(i, i + 8).map(async r => {
      try {
        const res = await fetch(`${worker}/album-desc?artist=${encodeURIComponent(r[0])}&album=${encodeURIComponent(r[1])}`);
        const first = ((res.ok ? (await res.json()).desc : '') || '').match(/^[\s\S]+?[。！？]/);
        const line = first ? first[0].trim() : '';
        if (line && line.length <= 46) r[10] = line;
      } catch { /* 沒拿到就空著，前台不顯示這一句 */ }
    }));
  }
}

// pool：整個卡池幾張，首頁的搜尋結果說明文字（build-home-meta.mjs）用
fs.writeFileSync(OUT, JSON.stringify({ v: 1, inventoryAt: inv.snapshotAt || '', pool: seedBy.size, names, rows }) + '\n');
console.log(`✓ ${OUT}：${rows.length} 張、有封面 ${rows.filter(r => r[9]).length}、有開場句 ${rows.filter(r => r[10]).length}、${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);
if (missing.length) console.log('⚠ 不在卡池也沒有補充資料：' + missing.join('、'));

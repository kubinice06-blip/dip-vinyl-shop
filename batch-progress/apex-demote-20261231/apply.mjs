#!/usr/bin/env node
// 頂點卡降級（2026-12-31 店主：建議降的 26 張「開始動工吧」）。名單＝apex-review-20261230/review.json 裡 verdict 是 drop 的。
// 只拿掉 tier，三軸不動，稀有度照公式。做法同 apex-rebalance-20261103/apply-r.mjs。可重跑，已是新值的略過。
// 用法（repo 根目錄）：
//   node batch-progress/apex-demote-20261231/apply.mjs --build      # 產 apply.json（驗名單與卡池現值）
//   node batch-progress/apex-demote-20261231/apply.mjs --catalog    # 產 card-catalog-patches.json
//   node batch-progress/apex-demote-20261231/apply.mjs --push       # 寫 card_catalog
//   node batch-progress/apex-demote-20261231/apply.mjs --verify     # 26 張全部讀回比對
//   node batch-progress/apex-demote-20261231/apply.mjs --seed       # seed_cards.json 第 9 欄
//   node batch-progress/apex-demote-20261231/apply.mjs --manifest   # 根目錄 manifest＋batch-progress/add-*/ 副本
import fs from 'node:fs';
const D = 'batch-progress/apex-demote-20261231/';
const SRC = 'manual:apex-demote-20261231', AT = '2026-12-31T00:00:00Z';
const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const W = (p, o) => fs.writeFileSync(p, o);
const rarityOf = (c, o, a) => { const s = c + a + (o >= 5 ? 1 : 0); return s >= 9 ? 'legendary' : s >= 8 ? 'epic' : s >= 7 ? 'uncommon' : s >= 6 ? 'rare' : 'common'; };
const TN = { hall: '殿堂', pearl: '流亡', heresy: '異端' };
const EXPECT = { hall: 2, pearl: 13, heresy: 11 };
const has = f => process.argv.includes(f);
const count = rows => { const c = { hall: 0, pearl: 0, heresy: 0, none: 0 }; for (const r of rows) c[r[8] || 'none']++; return c; };

if (has('--build')) {
  const drop = J('batch-progress/apex-review-20261230/review.json').filter(x => x.verdict === 'drop');
  const seed = J('seed_cards.json'), by = new Map();
  for (const r of seed) { const k = r[0] + '|' + r[1]; if (by.has(k)) throw new Error('卡池重複鍵 ' + k); by.set(k, r); }
  const out = drop.map(x => {
    const r = by.get(x.key); if (!r) throw new Error('卡池沒有 ' + x.key);
    if (r[8] !== x.tier) throw new Error(`卡池現值不符 ${x.key}：${r[8]}／名單 ${x.tier}`);
    if ([0, 1, 2].some(i => r[2 + i] !== x.axes[i])) throw new Error('三軸不符 ' + x.key);
    if (!Array.isArray(r[5]) || !r[5].length) throw new Error('沒有曲風，降級後抽不到 ' + x.key);
    return { key: x.key, from: x.tier, axes: x.axes, rarity: rarityOf(...x.axes), reason: x.reason, evidence: x.evidence || [], ...(x.ownerPick ? { ownerPick: x.ownerPick } : {}) };
  });
  const n = {}; for (const x of out) n[x.from] = (n[x.from] || 0) + 1;
  for (const t in EXPECT) if (n[t] !== EXPECT[t]) throw new Error(`${t} ${n[t]} 張，應為 ${EXPECT[t]}`);
  W(D + 'apply.json', '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  const rc = {}; for (const x of out) rc[x.rarity] = (rc[x.rarity] || 0) + 1;
  console.log(`apply.json ${out.length} 張`, n, '｜降級後稀有度', rc, '｜卡池現況', count(seed));
}

const list = fs.existsSync(D + 'apply.json') ? J(D + 'apply.json') : [];
const map = new Map(list.map(x => [x.key, x]));

if (has('--catalog')) {
  const before = new Map(J(D + 'before.json').map(x => [x.key, x]));
  const int = v => ({ integerValue: String(v) });
  const patches = list.map(x => {
    const b = before.get(x.key), cc = b?.card_catalog; if (!cc || cc._error) throw new Error('card_catalog 沒有這份文件 ' + x.key);
    const fields = { rarity: { stringValue: x.rarity }, seed: { booleanValue: true } }, mask = ['rarity', 'seed', 'tier', 'apex'];
    // 早期頂點卡的文件沒有三軸：補成跟一般卡一樣（取卡池值）
    ['classic', 'obscurity', 'accessibility'].forEach((f, i) => { if (cc[f] == null) { fields[f] = int(x.axes[i]); mask.push(f); } else if (cc[f] !== x.axes[i]) throw new Error(`三軸與卡池不同 ${x.key} ${f}`); });
    return { key: x.key, docId: b.docId, updateMask: mask, body: { fields } };
  });
  W(D + 'card-catalog-patches.json', JSON.stringify(patches, null, 1) + '\n');
  console.log(`card_catalog ${patches.length} 筆｜順手補三軸：${patches.filter(p => p.updateMask.length > 4).map(p => p.key).join('、') || '無'}`);
}

const BASE = 'https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/';
const KEY = 'AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg';
const each = async (arr, n, f) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < arr.length) await f(arr[i++]); })); };

if (has('--push')) {
  const patches = J(D + 'card-catalog-patches.json'); let ok = 0; const fails = [];
  await each(patches, 6, async p => {
    const url = `${BASE}${encodeURIComponent(p.docId)}?${p.updateMask.map(m => 'updateMask.fieldPaths=' + m).join('&')}&currentDocument.exists=true&key=${KEY}`;
    for (let t = 1; ; t++) {
      const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p.body), signal: AbortSignal.timeout(20000) }).catch(e => ({ ok: false, status: 0, text: async () => String(e) }));
      if (r.ok) { ok++; return; }
      if (t >= 4 || (r.status && r.status !== 429 && r.status < 500)) { fails.push([p.docId, r.status, (await r.text()).slice(0, 160)]); return; }
      await new Promise(s => setTimeout(s, 1200 * t));
    }
  });
  console.log(`寫入 ${ok}／${patches.length}｜失敗 ${fails.length}`); fails.forEach(f => console.log('✗', ...f));
  if (fails.length) process.exit(1);
}

if (has('--verify')) {
  const before = new Map(J(D + 'before.json').map(x => [x.key, x.card_catalog])); let ok = 0;
  await each(list, 6, async x => {
    const p = J(D + 'card-catalog-patches.json').find(q => q.key === x.key), j = await (await fetch(`${BASE}${encodeURIComponent(p.docId)}?key=${KEY}`)).json(), f = j.fields || {}, bad = [], b = before.get(x.key);
    if ('tier' in f) bad.push('還有 tier'); if ('apex' in f) bad.push('還有 apex');
    if (f.seed?.booleanValue !== true) bad.push('seed'); if (f.rarity?.stringValue !== x.rarity) bad.push('rarity');
    ['classic', 'obscurity', 'accessibility'].forEach((k, i) => { if (Number(f[k]?.integerValue) !== x.axes[i]) bad.push(k); });
    for (const k of ['artist', 'album', 'coverUrl', 'cardId', 'rgMbid']) if ((f[k]?.stringValue ?? null) !== (b[k] ?? null)) bad.push('動到 ' + k);
    if (bad.length) console.log('✗', x.key, bad.join('、')); else ok++;
  });
  console.log(`讀回一致 ${ok}／${list.length}`); if (ok !== list.length) process.exit(1);
}

if (has('--seed')) {
  const raw = fs.readFileSync('seed_cards.json', 'utf8'), before = JSON.parse(raw);
  const eol = raw.includes('],\r\n[') ? ',\r\n' : ',\n', tail = /\r?\n$/.exec(raw)?.[0] || '';
  const render = rows => '[' + rows.map(r => JSON.stringify(r)).join(eol) + ']' + tail;
  if (render(before) !== raw) throw new Error('卡池排版跟重建方式不同，先停');
  let hits = 0, already = 0;
  const after = before.map(r => {
    const x = map.get(r[0] + '|' + r[1]); if (!x) return r;
    if (!r[8]) { already++; return r; }
    if (r[8] !== x.from || [0, 1, 2].some(i => r[2 + i] !== x.axes[i])) throw new Error('卡池現值跟名單不同 ' + x.key);
    hits++; const row = r.slice(0, 8); if (row[7] == null) row.length = 7; return row; // 一般卡：沒有作曲家就 7 欄
  });
  // 防呆：總筆數不變、命中＝名單張數、除了 tier 一個字都沒動
  if (after.length !== before.length) throw new Error('總筆數變了');
  if (hits + already !== list.length) throw new Error(`命中 ${hits}＋${already} ≠ ${list.length}`);
  before.forEach((b, i) => {
    const a = after[i], rest = r => JSON.stringify([...r.slice(0, 7), r[7] ?? null]);
    if (rest(a) !== rest(b)) throw new Error('動到 tier 以外的欄 ' + b[0]);
    if (!map.has(b[0] + '|' + b[1]) && JSON.stringify(a) !== JSON.stringify(b)) throw new Error('動到名單外的卡 ' + b[0]);
  });
  const out = render(after); if (out !== raw) W('seed_cards.json', out);
  console.log(`卡池：改 ${hits}（已改過 ${already}）｜共 ${after.length} 張`, count(before), '→', count(after));
}

if (has('--manifest')) {
  let files = 0, cards = 0; const seen = new Set(), touched = [];
  for (const f of fs.readdirSync('.').filter(f => /^onboarding-manifest-.*\.json$/.test(f)).sort()) {
    const b = (f.match(/^onboarding-manifest-(add-.*?)-\d{8}b?\.json$/) || [])[1], copy = b && `batch-progress/${b}/onboarding-manifest.json`;
    for (const p of [f, ...(copy && fs.existsSync(copy) ? [copy] : [])]) {
      const raw = fs.readFileSync(p, 'utf8'); if (!list.some(x => raw.includes(JSON.stringify(x.key.slice(x.key.indexOf('|') + 1))))) continue;
      const m = JSON.parse(raw), ind = (raw.match(/^\{\r?\n( +|\t)/) || [, ' '])[1], end = raw.endsWith('\n') ? '\n' : '';
      if (JSON.stringify(m, null, ind) + end !== raw) throw new Error('排版跟重建方式不同，先停：' + p);
      let n = 0;
      for (const a of m.albums || []) {
        const x = map.get(a.artist + '|' + a.album); if (!x) continue;
        seen.add(x.key); const r = a.ratings || {}, ap = a.apexAssessment || {};
        if (r.classic !== x.axes[0] || r.obscurity !== x.axes[1] || r.accessibility !== x.axes[2]) throw new Error('三軸跟卡池不同 ' + p + ' ' + x.key);
        if (ap.eligible === false && ap.source === SRC) continue;
        a.apexAssessment = { eligible: false, tier: null, reason: `頂點卡重看（apex-review-20261230，店主 2026-12-31 同意）：原${TN[x.from]}降為一般卡。${x.reason}`, evidenceUrls: x.evidence,
          previous: { eligible: !!ap.eligible, tier: ap.tier ?? null, reason: ap.reason ?? null, evidenceUrls: ap.evidenceUrls || [], ...(ap.source ? { source: ap.source } : {}) }, assessedAt: AT, source: SRC };
        a.rarity = x.rarity;
        if (a.published && (a.published.seedCards || a.published.apexPool)) { a.published.seedCards = true; a.published.apexPool = false; }
        n++;
      }
      if (n) { W(p, JSON.stringify(m, null, ind) + end); files++; cards += n; touched.push(p); }
    }
  }
  console.log(`上架紀錄：改 ${files} 檔、${cards} 筆｜有紀錄的 ${seen.size}／${list.length}｜沒有的：${list.filter(x => !seen.has(x.key)).map(x => x.key).join('、')}`);
  if (touched.length) W(D + 'touched-manifests.json', JSON.stringify(touched, null, 1) + '\n');
}

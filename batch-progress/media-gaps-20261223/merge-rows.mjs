// 新路徑（artist-browse／wikidata）找到的候選併進 identify.jsonl（下游讀取都是後寫覆蓋）。
// pv-verdicts.json 的裁定只按卡片鍵記、不記 collectionId：卡片若曾被審過別張（reject，或 accept 之後被撤／被擋），
// 新候選會被 rv-items 當成「已審過」跳過、pv-plan 也會沿用舊裁定——reject 讓新候選永遠不上線，accept 更糟（沒審就上線）。
// 所以 collectionId 不同時，把舊裁定移到 prev:<k>:<舊 collectionId>，讓新候選重新出題；同一張則保留裁定。
import fs from 'node:fs';

const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

export function mergeRows(D, rows, { dry = false } = {}) {
  const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
  const vPath = D + 'pv-verdicts.json';
  const v = JSON.parse(fs.readFileSync(vPath, 'utf8'));
  // 不換候選的兩種卡：已經有試聽在線上（runtime 有鍵——換掉會被 pv-apply 收回迴圈拿掉已審過的試聽），
  // 題目還在審（rv-batches 裡有題、還沒裁定——舊題的答案會被套到新候選上）
  const runtime = new Set(Object.keys(JSON.parse(fs.readFileSync(D + '../../data/apple-audio-runtime-v1.json', 'utf8')).entries));
  const pending = new Set();
  for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (!v[x.k]) pending.add(x.k);
  const lines = []; let archived = 0; const seen = new Set(); const held = { live: 0, pending: 0 };
  for (const r of rows) {
    if (!r?.best?.tracks?.length || seen.has(r.kvKey)) continue;
    seen.add(r.kvKey);
    const cur = idf.get(r.kvKey);
    const curCid = String(cur?.best?.collectionId || '');
    if (curCid && curCid === String(r.best.collectionId)) continue; // 已是同一張（已合併過，或舊路徑就是這張）
    if (runtime.has(r.mapKey)) { held.live++; continue; }
    if (pending.has(r.kvKey)) { held.pending++; continue; }
    const old = v[r.kvKey];
    if (old) { v[`prev:${r.kvKey}:${curCid}`] = { ...old, movedBy: r.how || r.best.how || 'merge' }; delete v[r.kvKey]; archived++; }
    lines.push(JSON.stringify(r));
  }
  if (!dry) {
    if (lines.length) fs.appendFileSync(D + 'identify.jsonl', lines.join('\n') + '\n');
    if (archived) fs.writeFileSync(vPath, JSON.stringify(v, null, 1));
  }
  return { merged: lines.length, archived, held };
}

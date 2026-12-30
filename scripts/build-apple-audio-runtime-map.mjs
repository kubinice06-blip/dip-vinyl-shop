import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'data', 'apple-audio-map-v1.json');
const outputPath = path.join(root, 'data', 'apple-audio-runtime-v1.json');

async function writeJsonAtomically(file, value) {
  await fs.mkdir(path.dirname(file), { recursive:true });
  const temporaryPath = `${file}.${process.pid}.tmp`;
  try {
    // Keep this compact: it is fetched by every browser client, not read by people.
    await fs.writeFile(temporaryPath, `${JSON.stringify(value)}\n`, 'utf8');
    await fs.rename(temporaryPath, file);
  } catch (error) {
    await fs.rm(temporaryPath, { force:true }).catch(() => {});
    throw error;
  }
}

const source = JSON.parse(await fs.readFile(sourcePath, 'utf8'));
if (!source.entries || typeof source.entries !== 'object' || Array.isArray(source.entries)) {
  throw new Error('apple-audio-map-v1.json must contain an entries object');
}

const entries = {};
let matched = 0;
let skippedInvalid = 0;
for (const [key, entry] of Object.entries(source.entries).sort(([left], [right]) => left.localeCompare(right))) {
  if (entry?.status !== 'matched') continue;
  matched++;
  const storefront = String(entry.storefront || '').toUpperCase();
  const collectionId = String(entry.collectionId || '');
  const previewUrl = String(entry.previewUrl || '');
  if (!/^[A-Z]{2}$/.test(storefront) || !/^\d+$/.test(collectionId) || !/^https:\/\//.test(previewUrl)) {
    skippedInvalid++;
    continue;
  }
  // 第 4 欄是 Apple 正式專輯網址的名稱段（collectionViewUrl 的 /album/<slug>/<id>），
  // 串流按鈕靠它組出 App 認得的網址；專輯已下架或尚未 lookup 則留空、前台退回搜尋。
  // previewOnly＝試聽借自同一段錄音的精選／套裝，那張不是這張專輯，不能當串流連結
  const slug = (entry.collectionGone || entry.previewOnly) ? '' : (String(entry.collectionViewUrl || '').match(/\/album\/([^/?#]+)\/\d+/)?.[1] || '');
  // [storefront, collectionId, previewUrl, albumSlug] is deliberately positional to minimize transfer size.
  entries[key] = [storefront, collectionId, previewUrl, slug];
}

const runtime = {
  version:1,
  sourceVersion:source.version || 1,
  sourceGeneratedAt:source.generatedAt || '',
  entries
};
await writeJsonAtomically(outputPath, runtime);

console.log(JSON.stringify({
  output:path.relative(root, outputPath).replace(/\\/g, '/'),
  sourceEntries:Object.keys(source.entries).length,
  matched,
  written:Object.keys(entries).length,
  skippedInvalid,
  missingSlug:Object.values(entries).filter(entry => !entry[3]).length
}));
// 名稱段空白的列，前台 Apple 串流按鈕會灰（下架的除外）；多半是忘了先跑 fetch-apple-album-urls.mjs
const unfetched = Object.values(source.entries).filter(entry => entry?.status === 'matched' && !entry.collectionViewUrl && !entry.collectionGone && !entry.previewOnly).length;
if (unfetched) console.warn(`⚠ ${unfetched} 張還沒有 Apple 專輯網址：先跑 node scripts/fetch-apple-album-urls.mjs 再重建`);

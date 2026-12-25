// 試聽索引切片：node scripts/build-audio-shards.mjs <輸出目錄>（部署時由 pages-build.sh 呼叫）
//
// data/apple-audio-runtime-v1.json 是整池的固定試聽（解開 4.4 MB、傳輸 1.4 MB），前台一次卻只查一張。
// 這裡照鍵的雜湊切成 64 片放進 <輸出目錄>/data/apple-audio-runtime/，播放器只抓需要的那一片（約 22 KB）。
// repo 裡仍然只有整份那一個檔，產線腳本都不用改；切片只存在於部署成品，不提交。
// 雜湊算法與片數跟 dip-player.js 的 appleAudioShard() 是同一套，改一邊要改兩邊。
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
if (!out) { console.error('用法：node scripts/build-audio-shards.mjs <輸出目錄>'); process.exit(1); }
const SHARDS = 64;
const shardOf = key => {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  return (h >>> 0) % SHARDS;
};

const source = JSON.parse(fs.readFileSync(path.join(out, 'data', 'apple-audio-runtime-v1.json'), 'utf8'));
if (source.version !== 1 || !source.entries || typeof source.entries !== 'object') throw new Error('apple-audio-runtime-v1.json 的格式變了');
const parts = Array.from({ length: SHARDS }, () => ({}));
const keys = Object.keys(source.entries);
for (const key of keys) parts[shardOf(key)][key] = source.entries[key];

const dir = path.join(out, 'data', 'apple-audio-runtime');
fs.mkdirSync(dir, { recursive: true });
parts.forEach((entries, i) => fs.writeFileSync(path.join(dir, `${i}.json`), JSON.stringify({ version: 1, entries })));
const written = parts.reduce((n, e) => n + Object.keys(e).length, 0);
if (written !== keys.length) throw new Error(`切片後少了 ${keys.length - written} 張`);
console.log(`✓ 試聽索引切成 ${SHARDS} 片：${written} 張，最大一片 ${Math.max(...parts.map(e => JSON.stringify(e).length)) >> 10} KB（未壓縮）`);

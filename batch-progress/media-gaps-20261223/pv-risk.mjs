// 試聽 auto 列的高風險判定（2026-12-23 主線複查：版本後綴放太寬——The Alarm《Declaration》→ 2014 重錄、
// Koyaanisqatsi 1998 重錄 → 2009 電影原錄音、Ravel《Bolero》→ 2025 電影原聲、Bruno Walter 1936 → 1960 另一場錄音）。
// 命中任一條就不自動上，要審核 accept 才上。
import fs from 'node:fs';
import { titleMatch, normalize, OTHER_WORK } from '../spotify-fill-20261106/match.mjs';
// 古典卡（seed 類型含 classical，1,730 張）：同一位演奏家／指揮常錄同一曲目好幾次，盤名又都是「作曲家: 曲名」，
// 藝人＋盤名對得上不代表是卡片那一次錄音（12-23 抓到：Gilels《Brahms 2》→ 拿坡里現場版、Karajan《La Bohème》→ 另一場、
// I Musici《四季》六次錄音）。一律要審核 accept 才上，舊條目走「盤名完全相同」捷徑的也一樣。
const SEED = JSON.parse(fs.readFileSync(new URL('../../seed_cards.json', import.meta.url), 'utf8'));
const CLASSICAL = new Set(SEED.filter(r => Array.isArray(r[5]) && r[5].includes('classical')).map(r => `${String(r[0]).trim().toLowerCase()}|${String(r[1]).trim().toLowerCase()}`));
export const isClassicalKv = kv => CLASSICAL.has(String(kv || '').replace(/^(stale:)?cover6:/, ''));
export const isClassical = (artist, album) => CLASSICAL.has(`${String(artist || '').trim().toLowerCase()}|${String(album || '').trim().toLowerCase()}`);
// 裁定是否算數：一般卡 accept 即可；古典卡要 v4 起（有核對錄音）的 accept
export const accepted = (verdicts, k) => verdicts[k]?.verdict === 'accept' && (!isClassicalKv(k) || verdicts[k]?.rules === 'v4');
export function pvRisk(r) {
  const b = r.best || {}, flags = [];
  if (isClassical(r.artist, r.album)) flags.push('classical-recording');
  const tA = titleMatch(r.album, b.collectionName || ''), tD = b.dz ? titleMatch(r.album, b.dz.title || '') : '';
  if (tA !== 'exact' && tD !== 'exact') flags.push('edition-suffix');
  const self = normalize(r.album) === normalize(r.artist) || normalize(r.artist).length <= 4 || normalize(r.album).length <= 3;
  if (self && r.year && b.appleYear && Math.abs(b.appleYear - r.year) > 2) flags.push('self-titled-or-short-name-year-gap');
  if (r.year && r.year < 1940) flags.push('pre-1940-card');
  if ([b.collectionName, b.dz?.title].some(t => t && OTHER_WORK.test(t) && !OTHER_WORK.test(r.album))) flags.push('other-work-marker');
  if (/^(群星|various artists?|v\.?a\.?)$/i.test(String(b.artistName || '').trim()) && !/^(群星|various artists?|v\.?a\.?)$/i.test(String(r.artist).trim())) flags.push('apple-artist-various');
  return flags;
}

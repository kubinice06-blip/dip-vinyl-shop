// 試聽 auto 列的高風險判定（2026-12-23 主線複查：版本後綴放太寬——The Alarm《Declaration》→ 2014 重錄、
// Koyaanisqatsi 1998 重錄 → 2009 電影原錄音、Ravel《Bolero》→ 2025 電影原聲、Bruno Walter 1936 → 1960 另一場錄音）。
// 命中任一條就不自動上，要審核 accept 才上。
import { titleMatch, normalize, OTHER_WORK } from '../spotify-fill-20261106/match.mjs';
export function pvRisk(r) {
  const b = r.best || {}, flags = [];
  const tA = titleMatch(r.album, b.collectionName || ''), tD = b.dz ? titleMatch(r.album, b.dz.title || '') : '';
  if (tA !== 'exact' && tD !== 'exact') flags.push('edition-suffix');
  const self = normalize(r.album) === normalize(r.artist) || normalize(r.artist).length <= 4 || normalize(r.album).length <= 3;
  if (self && r.year && b.appleYear && Math.abs(b.appleYear - r.year) > 2) flags.push('self-titled-or-short-name-year-gap');
  if (r.year && r.year < 1940) flags.push('pre-1940-card');
  if ([b.collectionName, b.dz?.title].some(t => t && OTHER_WORK.test(t) && !OTHER_WORK.test(r.album))) flags.push('other-work-marker');
  if (/^(群星|various artists?|v\.?a\.?)$/i.test(String(b.artistName || '').trim()) && !/^(群星|various artists?|v\.?a\.?)$/i.test(String(r.artist).trim())) flags.push('apple-artist-various');
  return flags;
}

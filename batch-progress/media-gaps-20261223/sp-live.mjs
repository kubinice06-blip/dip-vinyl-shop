// Spotify 舊 ID（專輯頁 availableMarkets 是空的）→ 找同一張的現行版本。
// 2026-12-23 審核發現：Wikidata／ListenBrainz 常給被取代的舊 ID；多數曲目仍會「轉連結」到現行版而能播，
// 但也有整張死掉的（Godspeed You! Black Emperor、Henry Cow《Legend》…）。一律優先換成台灣可播的現行版。
import { titleMatch, OTHER_WORK } from '../spotify-fill-20261106/match.mjs';
import { spAlbum, spArtist } from './sp-page.mjs';
export async function liveReplacement(page, card) {
  const pool = new Map();
  for (const a of (page.artists || []).slice(0, 2)) {
    if (!a.id) continue;
    const A = await spArtist(a.id);
    for (const x of A?.items || []) if (x?.id && x.id !== page.id && !pool.has(x.id)) pool.set(x.id, x);
  }
  for (const x of page.more || []) if (x?.id && x.id !== page.id && !pool.has(x.id)) pool.set(x.id, x);
  const refYear = page.year || card.year || 0;
  const cands = [...pool.values()]
    .map(x => { const a = titleMatch(card.album, x.name), b = titleMatch(page.name, x.name); return { x, how: a === 'exact' || b === 'exact' ? 'exact' : (a || b) }; })
    .filter(c => c.how && !(OTHER_WORK.test(c.x.name) && !OTHER_WORK.test(card.album) && !OTHER_WORK.test(page.name)))
    .sort((p, q) => (p.how === 'exact' ? 0 : 1) - (q.how === 'exact' ? 0 : 1) || Math.abs((p.x.year || 9999) - refYear) - Math.abs((q.x.year || 9999) - refYear));
  for (const c of cands.slice(0, 4)) {
    const p = await spAlbum(c.x.id, { needPlayable: true });
    if (!p || p.gone || p.tw !== true) continue;
    if (card.year && p.year && p.year < card.year - 1) continue;
    if (p.type === 'SINGLE' && p.n < 4 && !(page.type === 'SINGLE' && page.n < 4)) continue;
    return { ...p, how: c.how };
  }
  return null;
}

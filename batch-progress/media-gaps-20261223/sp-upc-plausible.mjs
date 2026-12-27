// 12-27：待審（cls review）卡的 Deezer 候選，歌手與盤名都合理才拿它的 UPC 去搜 Spotify（命中不自動收，走 rv-items 的 upc-name-mismatch 審）。
import { normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
const STOP = new Set('the a an of and in on for no nos op de la le el in to with by from vol volume live original motion picture soundtrack major minor flat sharp complete remastered edition symphony symphonies concerto concertos sonata sonatas piano violin cello orchestra string quartet quartets works music'.split(' '));
const plain = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const tok = s => new Set((plain(s).match(/[\p{L}\p{N}]+/gu) || []).filter(w => !STOP.has(w)));
const inter = (a, b) => [...a].filter(x => b.has(x)).length;
export function plausible(card, dz, aliases = {}) {
  if (!dz?.upc || !dz.title) return false;
  const names = [...(nameVariants(card.artist, aliases) || []), card.artist, aliases[card.artist]].filter(Boolean);
  const da = [dz.artist, ...(dz.contributors || [])].filter(Boolean);
  const aOk = da.some(x => names.some(n => normalize(x) === normalize(n) || (inter(tok(x), tok(n)) >= Math.min(2, tok(n).size, tok(x).size) && tok(n).size > 0 && tok(x).size > 0)));
  if (!aOk) return false;
  const strip = s => { const t = tok(s); for (const n of [card.artist, ...da]) for (const w of tok(n)) if (t.size > 1) t.delete(w); return t; };
  let a = strip(card.album), b = strip(dz.title); if (!a.size) a = tok(card.album); if (!b.size) b = tok(dz.title);
  if (!a.size || !b.size) return normalize(card.album) === normalize(dz.title);
  return inter(a, b) / Math.min(a.size, b.size) >= 0.6 && inter(a, b) / a.size >= 0.5;
}

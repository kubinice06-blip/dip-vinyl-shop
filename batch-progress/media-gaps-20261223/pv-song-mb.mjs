// 12-30：沒試聽的卡 → 從 MusicBrainz 整包傾印取原盤曲目與秒數，併進 pv-song-tracks.json（給 pv-song.mjs）；順便記 YouTube 連結 → pv-mb-youtube.json。
// 前置：$MBX 放 artist artist_alias artist_credit_name release_group release_group_alias release release_country medium track url(只留 youtube) l_recording_url l_release_url l_release_group_url
// 用法：MBX=<dir> node --max-old-space-size=8000 pv-song-mb.mjs
import fs from 'node:fs'; import readline from 'node:readline';
import { normalize, titleMatch, nameVariants, stripEdition } from '../spotify-fill-20261106/match.mjs'; import { silent } from './pv-song-tracks.mjs';
const D = new URL('.', import.meta.url).pathname, X = process.env.MBX + '/', J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
const aliases = J('../../data/artist-romanization.json').entries, OUT = fs.existsSync(D + 'pv-song-tracks.json') ? J('pv-song-tracks.json') : {}, gap = silent();
const un = s => s === '\\N' ? '' : s.includes('\\') ? s.replace(/\\(.)/g, (m, c) => ({ t: '\t', n: '\n', r: '\r' })[c] || c) : s;
async function each(f, fn) { for await (const l of readline.createInterface({ input: fs.createReadStream(X + f, { highWaterMark: 1 << 22 }), crlfDelay: Infinity })) fn(l.split('\t')); }
const HAN = /[㐀-鿿]/;
const quick = s => s.replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/ß/g, 'ss').normalize('NFKC').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/&/g, ' and ').replace(/\byr\b\.?/g, 'your').replace(/\bvol(ume)?\b\.?/g, 'vol').replace(/[^a-z0-9Ͱ-ϿЀ-ӿ\u0530-\u058f\u0590-\u05ff\u0600-\u06ff\u0750-\u077f\u0900-\u0dff\u0e00-\u0eff\u1000-\u109f\u10a0-\u10ff\u1200-\u137f\u1780-\u17ff぀-ヿ㐀-鿿가-힯]/g, '');
const norm = s => HAN.test(s) ? normalize(s) : quick(s), strip = s => s.replace(/^(the|a)(?=.{4})/, ''), VA = /^(various artists?|v\.?a\.?|群星|合輯|オムニバス)/i;
const want = new Map(), cardsBy = new Map(); for (const r of gap) (cardsBy.get(r.artist) || cardsBy.set(r.artist, []).get(r.artist)).push(r);
for (const a of cardsBy.keys()) for (const v of nameVariants(a, aliases)) for (const k of new Set([v, strip(v)])) if (k) (want.get(k) || want.set(k, new Set()).get(k)).add(a);
// 「A & B」「A x B」這種掛名：拆開的每一位也算（盤名要對得上才會用）
for (const a of cardsBy.keys()) { const P = a.split(/\s*(?:,|&|＆|\/|、|\band\b|\bx\b|\bwith\b|\bfeat\.?)\s*/i).filter(x => x.length >= 3); if (P.length > 1) for (const p of P) { const k = norm(p); if (k.length >= 4) (want.get(k) || want.set(k, new Set()).get(k)).add(a); } }
const art = new Map(), see = (id, name) => { const k = norm(name), L = want.get(k) || want.get(strip(k)); if (L) { const s = art.get(id) || art.set(id, new Set()).get(id); for (const a of L) s.add(a); } };
await each('artist', c => see(c[0], un(c[2]))); await each('artist_alias', c => see(c[1], un(c[2]))); log('artists', art.size);
const va = [...cardsBy.keys()].filter(a => VA.test(a)); if (va.length) art.set('1', new Set([...(art.get('1') || []), ...va]));
const credit = new Map(); await each('artist_credit_name', c => { const L = art.get(c[2]); if (L) { const s = credit.get(c[0]) || credit.set(c[0], new Set()).get(c[0]); for (const a of L) s.add(a); } }); log('credits', credit.size);
const rgCards = new Map(), rgAc = new Map(), relOf = new Map(), keysOf = t => { const x = t.replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').trim(); return new Set([norm(t), norm(stripEdition(t)), norm(x || t), norm(t.replace(/\s*[:：].*$/, ''))].filter(k => k.length >= 1)); },
  byKey = new Map(gap.flatMap(c => [...new Set([norm(c.album), norm(stripEdition(c.album)), norm(c.album.replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').trim() || c.album), ...nameVariants(c.album)])].filter(Boolean).map(k => [k, c])).reduce((m, [k, c]) => (m.get(k) || m.set(k, new Set()).get(k)).add(c) && m, new Map())),
  hitCards = (ac, name) => { const L = credit.get(ac); if (!L) return []; const o = new Set(); for (const k of keysOf(un(name))) for (const c of byKey.get(k) || []) if (L.has(c.artist)) o.add(c); return o; };
await each('release_group', c => { if (!credit.has(c[3])) return; rgAc.set(c[0], c[3]); for (const k of hitCards(c[3], c[2])) (rgCards.get(c[0]) || rgCards.set(c[0], new Set()).get(c[0])).add(k); });
await each('release_group_alias', c => { const ac = rgAc.get(c[1]); if (ac) for (const k of hitCards(ac, c[2])) (rgCards.get(c[1]) || rgCards.set(c[1], new Set()).get(c[1])).add(k); });
await each('release', c => { for (const k of hitCards(c[3], c[2])) (rgCards.get(c[4]) || rgCards.set(c[4], new Set()).get(c[4])).add(k); }); log('rgs', rgCards.size);
await each('release', c => { if (rgCards.has(c[4])) relOf.set(c[0], { gid: c[1], rg: c[4], name: un(c[2]), status: c[5], year: 0, tr: [] }); });
await each('release_country', c => { const r = relOf.get(c[0]); if (r && +c[2] && (!r.year || +c[2] < r.year)) r.year = +c[2]; });
const med = new Map(); await each('medium', c => { if (relOf.has(c[1])) med.set(c[0], [c[1], +c[2]]); }); log('releases', relOf.size, 'media', med.size);
const acn = new Set(), recs = new Map();
await new Promise((ok, no) => { let tail = ''; const s = fs.createReadStream(X + 'track', { highWaterMark: 1 << 24, encoding: 'latin1' }); s.on('data', b => { b = tail + b; let i = 0, j; while ((j = b.indexOf('\n', i)) >= 0) { let p = i; for (let k = 0; k < 3; k++) p = b.indexOf('\t', p) + 1; const m = med.get(b.slice(p, b.indexOf('\t', p))); if (m) { const c = Buffer.from(b.slice(i, j), 'latin1').toString('utf8').split('\t'); relOf.get(m[0]).tr.push([m[1], +c[4], un(c[6]), Math.round((+c[8] || 0) / 1000), c[7], c[2]]); acn.add(c[7]); } i = j + 1; } tail = b.slice(i); }); s.on('end', ok); s.on('error', no); }); log('tracks');
const vaAc = new Map(); { const id = new Map(); await each('artist_credit_name', c => { if (acn.has(c[0])) { const L = vaAc.get(c[0]) || vaAc.set(c[0], []).get(c[0]); L[+c[1]] = un(c[3]); } }); }
const byRg = new Map(); for (const r of relOf.values()) (byRg.get(r.rg) || byRg.set(r.rg, []).get(r.rg)).push(r);
const cand = new Map(); for (const [rg, S] of rgCards) for (const c of S) for (const r of byRg.get(rg) || []) (cand.get(c.kvKey) || cand.set(c.kvKey, { c, L: [] }).get(c.kvKey)).L.push(r);
let withLen = 0, mis = 0; for (const { c, L } of cand.values()) { const T = L.filter(r => r.tr.length); if (!T.length) continue; const len = r => r.tr.filter(t => t[3]).length / r.tr.length;
  // 有秒數的優先，其次年份最近，再來是曲數最少（少加收曲）
  T.sort((a, b) => (len(b) > .6) - (len(a) > .6) || Math.abs((a.year || 9999) - c.year) - Math.abs((b.year || 9999) - c.year) || a.tr.length - b.tr.length); const m = T[0]; m.tr.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const gap = m.year && c.year ? m.year - c.year : null; const early = Math.min(...L.map(r => r.year || 9999)); const alt = new Map(); for (const r of T) for (const t of r.tr) if (t[3]) { const k = norm(t[2]); (alt.get(k) || alt.set(k, new Set()).get(k)).add(t[3]); }
  const tracks = m.tr.map(t => [t[2], t[3] || [...(alt.get(norm(t[2])) || [])][0] || 0, (vaAc.get(t[4]) || []).filter(Boolean).join(' & '), [...(alt.get(norm(t[2])) || [])].slice(0, 6)]); if (tracks.some(t => t[1])) withLen++;
  const sp = OUT[c.kvKey]?.src?.startsWith('spotify') ? OUT[c.kvKey] : null; // 有 Spotify 曲目的：Spotify 那張常是二合一／擴充版，只留原盤有的曲子
  if (sp) { const M = new Set(m.tr.map(t => norm(stripEdition(t[2])))), keep = sp.tracks.filter(t => M.has(norm(stripEdition(t[0].replace(/\s+-\s+.*$/, ''))))); if (keep.length >= m.tr.length * 0.5) OUT[c.kvKey] = { ...sp, src: sp.src.replace(/\+mb.*/, '') + '+mb:' + m.gid, y: m.year, cut: sp.tracks.length - keep.length, tracks: keep }; else sp.mbMiss = m.gid; continue; }
  OUT[c.kvKey] = { src: 'mb:' + m.gid, artist: c.artist, y: m.year, early: early === 9999 ? 0 : early, tracks }; for (const r of T) for (const t of r.tr) (recs.get(t[5]) || recs.set(t[5], new Set()).get(t[5])).add(c.kvKey); }
fs.writeFileSync(D + 'pv-song-tracks.json', JSON.stringify(OUT).replace(/\]\},"/g, ']},\n"') + '\n'); log('缺口', gap.length, '有曲目', cand.size, '有秒數', withLen);
const yt = new Map(); await each('url', c => yt.set(c[0], c[2])); const Y = {}, add = (k, x) => { (Y[k] ||= []).push(x); };
await each('l_recording_url', c => { const u = yt.get(c[3]); if (u) for (const k of recs.get(c[2]) || []) add(k, ['rec', u]); }); await each('l_release_url', c => { const u = yt.get(c[3]), r = relOf.get(c[2]); if (u && r) for (const k of rgCards.get(r.rg)) add(k.kvKey, ['rel', u]); }); await each('l_release_group_url', c => { const u = yt.get(c[3]); if (u) for (const k of rgCards.get(c[2]) || []) add(k.kvKey, ['rg', u]); });
fs.writeFileSync(D + 'pv-mb-youtube.json', JSON.stringify(Y, null, 1)); log('YouTube 連結', Object.keys(Y).length);

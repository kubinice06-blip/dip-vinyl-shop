// 12-24（店主「繼續把連結補齊」）：MusicBrainz 整包資料庫（data.metabrainz.org fullexport）離線比對，取代逐筆 API（八成回 503）。
//   A. 缺口卡 → 藝人（名字＋別名）× 盤名（release group／release／兩者別名）→ 底下任何一個發行版掛的 open.spotify.com/album → 寫 sp-mbdump-cands.json
//   B. 沒有 Spotify 藝人 ID 的藝人 → 名字或別名對上、且該 MB 藝人名下有這張卡的盤名 → open.spotify.com/artist → 併進 sp-artists-mb.json（src=mbdump）
//   C. --verify：A 的候選逐一抓 Spotify 公開頁核盤名／藝人／年份／台灣可播 → sp-mbdump.jsonl（sp-apply 讀，via=musicbrainz）
// 前置：表檔放 $MBX（url 只留 open.spotify.com 的列；另要 l_artist_url l_release_url artist artist_alias artist_credit_name release release_group release_alias release_group_alias）
// 用法：MBX=<dir> node sp-mbdump.mjs　→　node sp-mbdump.mjs --verify
import fs from 'node:fs';
import readline from 'node:readline';
import { normalize, titleMatch, nameVariants, stripEdition } from '../spotify-fill-20261106/match.mjs';
import { spAlbum } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname, X = process.env.MBX + '/';
const J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const aliases = J('../../data/artist-romanization.json').entries || {};
const inv = J('inventory.json');
const done = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f) || /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of J(f)) done.add(a.key || a);
const gap = inv.filter(r => r.spotify !== 'url' && !done.has(r.kvKey));
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';

if (process.argv.includes('--verify')) {
  const OUT = D + 'sp-mbdump.jsonl', C = J('sp-mbdump-cands.json');
  const have = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).kvKey) : []);
  const spIds = J('sp-artist-ids-all.json');
  let n = 0, hit = 0;
  for (const c of gap) {
    const cs = C[c.kvKey]; if (!cs || have.has(c.kvKey)) continue;
    const vars = nameVariants(c.artist, aliases); for (const x of cs) for (const a of x.artists || []) vars.add(normalize(a));
    const row = { kvKey: c.kvKey, artist: c.artist, album: c.album, year: c.year, found: false, via: 'musicbrainz', checked: [] };
    let weak = null; // 沒有任何市場的舊 ID：先往下找台灣可播的那張，都沒有才留它（sp-apply 會再找現行版或剔除）
    for (const x of cs.slice(0, 8)) {
      const p = await spAlbum(x.id); if (!p || p.gone) { row.checked.push({ id: x.id, bad: 'gone' }); continue; }
      const why = [], h0 = titleMatch(c.album, p.name), h = h0 || (titleMatch(x.title, p.name) || titleMatch(x.rel, p.name) ? 'mb+mbtitle' : '');
      const own = nameVariants(c.artist, aliases), okName = p.artists.some(a => own.has(normalize(a.name)) || (spIds[c.artist] || []).includes(a.id)), okMb = p.artists.some(a => vars.has(normalize(a.name)));
      if (!h) why.push('title'); if (!okName && !okMb) why.push('artist');
      if (c.year && p.year && p.year < c.year - 1) why.push('early ' + p.year);
      if (p.tw === false) why.push('not-in-TW'); if (p.type === 'SINGLE' && p.n < 4) why.push('single');
      row.checked.push({ id: p.id, name: p.name, year: p.year, n: p.n, tw: p.tw, type: p.type, by: p.artists.map(a => a.name).join(', '), bad: why.join(',') });
      const rec = { found: true, id: p.id, name: p.name, date: String(p.year), n: p.n, img: p.img, how: h + (okName ? '' : '+spname'), spArtists: p.artists.map(a => a.name) };
      if (!why.length && p.tw !== true) weak ||= rec;
      if (!why.length && p.tw === true) { Object.assign(row, rec); break; }
    }
    if (!row.found && weak) Object.assign(row, weak);
    fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); n++; if (row.found) hit++;
    if (n % 50 === 0) console.log(`${T()} ${n} hit ${hit}`);
  }
  console.log(`sp-mbdump verify done ${n} hit ${hit}`); process.exit(0);
}

// --soft：核對時只差在盤名寫法、署名、或「曲數少被標單曲」（Fela Kuti 一面一首的 LP）的，MB 既然把它掛在同一張 release group 底下，就交審核而不丟。
if (process.argv.includes('--soft')) {
  const OUT = D + 'sp-mbdump.jsonl', rows = fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); let n = 0;
  for (const r of rows) {
    if (r.found) continue;
    const L = r.checked.filter(x => x.id && x.bad && x.tw !== false && x.bad.split(',').every(b => ['title', 'artist', 'single'].includes(b))).sort((a, b) => a.bad.length - b.bad.length || Math.abs((a.year || 9999) - r.year) - Math.abs((b.year || 9999) - r.year));
    const x = L[0]; if (!x) continue; const p = await spAlbum(x.id);
    Object.assign(r, { found: true, soft: true, id: p.id, name: p.name, date: String(p.year), n: p.n, img: p.img, how: 'mb+mbtitle' + (x.bad.includes('artist') ? '+spname' : ''), spArtists: p.artists.map(a => a.name) }); n++;
  }
  fs.writeFileSync(OUT, rows.map(r => JSON.stringify(r)).join('\n') + '\n'); console.log('soft', n); process.exit(0);
}

const un = s => s === '\\N' ? '' : s.includes('\\') ? s.replace(/\\(.)/g, (m, c) => ({ t: '\t', n: '\n', r: '\r' })[c] || c) : s;
async function each(f, fn) { for await (const l of readline.createInterface({ input: fs.createReadStream(X + f, { highWaterMark: 1 << 22 }), crlfDelay: Infinity })) fn(l.split('\t')); }
// 不含漢字時不必過繁簡轉換（快很多，結果相同）
const HAN = /[㐀-鿿]/;
const quick = s => s.replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/ß/g, 'ss').normalize('NFKC').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/&/g, ' and ').replace(/\byr\b\.?/g, 'your').replace(/\bvol(ume)?\b\.?/g, 'vol').replace(/[^a-z0-9Ͱ-ϿЀ-ӿ\u0530-\u058f\u0590-\u05ff\u0600-\u06ff\u0750-\u077f\u0900-\u0dff\u0e00-\u0eff\u1000-\u109f\u10a0-\u10ff\u1200-\u137f\u1780-\u17ff぀-ヿ㐀-鿿가-힯]/g, '');
const norm = s => HAN.test(s) ? normalize(s) : quick(s);
for (const r of gap.slice(0, 3000)) if (norm(r.album) !== normalize(r.album)) throw new Error('quick norm differs: ' + r.album);

const wantName = new Map(); // 正規化藝人名 → [卡片藝人]
const cardsBy = new Map(); for (const r of gap) { if (!cardsBy.has(r.artist)) cardsBy.set(r.artist, []); cardsBy.get(r.artist).push(r); }
const strip = s => s.replace(/^(the|a)(?=.{4})/, '');
for (const a of cardsBy.keys()) for (const v of nameVariants(a, aliases)) for (const k of new Set([v, strip(v)])) { if (!wantName.has(k)) wantName.set(k, []); if (!wantName.get(k).includes(a)) wantName.get(k).push(a); }
const mbArtist = new Map(); // MB 藝人 id → { name, gid, cards:Set, names }
const see = (id, name) => { const k = norm(name); const L = wantName.get(k) || wantName.get(strip(k)); if (!L) return; if (!mbArtist.has(id)) mbArtist.set(id, { cards: new Set(), names: new Set() }); for (const a of L) mbArtist.get(id).cards.add(a); };
await each('artist', c => see(c[0], un(c[2])));
await each('artist_alias', c => see(c[1], un(c[2])));
await each('artist', c => { const m = mbArtist.get(c[0]); if (m) { m.name = un(c[2]); m.gid = c[1]; m.names.add(un(c[2])); } });
await each('artist_alias', c => { const m = mbArtist.get(c[1]); if (m && m.names.size < 30) m.names.add(un(c[2])); });
console.log(T(), 'mb artists', mbArtist.size);
const credit = new Map(); // artist_credit → Set(MB 藝人 id)
await each('artist_credit_name', c => { if (mbArtist.has(c[2])) { if (!credit.has(c[0])) credit.set(c[0], new Set()); credit.get(c[0]).add(c[2]); } });
// 整個掛名（A & B）就是卡片藝人的也收：artist_credit.name
const creditFull = new Map(); await each('artist_credit', c => { const L = wantName.get(norm(un(c[1]))); if (L) creditFull.set(c[0], L); });
const cardsOfCredit = ac => { const s = new Set(creditFull.get(ac) || []); for (const id of credit.get(ac) || []) for (const a of mbArtist.get(id).cards) s.add(a); return s; };
console.log(T(), 'credits', credit.size, creditFull.size);
const rgs = new Map(); // rg id → { t:[names], ac, cards }
await each('release_group', c => { const s = cardsOfCredit(c[3]); if (s.size) rgs.set(c[0], { name: un(c[2]), t: new Set([un(c[2])]), ac: c[3], artists: s }); });
await each('release_group_alias', c => { const g = rgs.get(c[1]); if (g) g.t.add(un(c[2])); });
const rel = new Map(); // release id → rg id
await each('release', c => { const g = rgs.get(c[4]); if (g) { g.t.add(un(c[2])); rel.set(c[0], { g: c[4], name: un(c[2]) }); } });
if (fs.existsSync(X + 'release_alias')) await each('release_alias', c => { const r = rel.get(c[1]); if (r) rgs.get(r.g).t.add(un(c[2])); });
console.log(T(), 'release groups', rgs.size, 'releases', rel.size);
const urlAlb = new Map(), urlArt = new Map();
await each('url', c => { let m = c[2].match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]{22})/); if (m) urlAlb.set(c[0], m[1]); else if ((m = c[2].match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?artist\/([A-Za-z0-9]{22})/))) urlArt.set(c[0], m[1]); });
await each('l_release_url', c => { const s = urlAlb.get(c[3]); if (!s) return; const r = rel.get(c[2]); if (r) { const g = rgs.get(r.g); (g.sp ||= []).push({ id: s, rel: r.name }); } });
const artSp = new Map(); await each('l_artist_url', c => { const s = urlArt.get(c[3]); if (s && mbArtist.has(c[2])) { if (!artSp.has(c[2])) artSp.set(c[2], new Set()); artSp.get(c[2]).add(s); } });
console.log(T(), 'spotify album urls', urlAlb.size, 'artist urls', urlArt.size, 'groups with spotify', [...rgs.values()].filter(g => g.sp).length);
// 卡 → 盤名對上的 rg
// titleMatch 放行的必要條件是下列任一鍵相同（全名、去版本後綴、再去冠詞）：先用鍵篩，再用 titleMatch 精確比
const ART = /^(the|a|an|le|la|les|el|los|las|il|der|die|das)(?=[a-z0-9])/;
const keysOf = t => { const n = norm(t), st = norm(stripEdition(t)); return new Set([n, st, st.replace(ART, '')].filter(Boolean)); };
const wantKey = new Map(); // 卡片藝人 → Map(鍵 → [卡])
for (const [a, cs] of cardsBy) { const m = new Map(); for (const c of cs) for (const k of keysOf(c.album)) { if (!m.has(k)) m.set(k, []); m.get(k).push(c); } wantKey.set(a, m); }
const hits = new Map(); // kvKey → [rg]
for (const g of rgs.values()) for (const t of g.t) { const ks = keysOf(t); for (const a of g.artists) { const m = wantKey.get(a); for (const k of ks) for (const c of m.get(k) || []) if (!hits.get(c.kvKey)?.includes(g) && titleMatch(c.album, t)) { if (!hits.has(c.kvKey)) hits.set(c.kvKey, []); hits.get(c.kvKey).push(g); } } }
console.log(T(), 'title index done');
const cands = {}, confirmed = new Map(); let matched = 0;
for (const [a, cs] of cardsBy) for (const c of cs) {
  const G = hits.get(c.kvKey) || []; if (!G.length) continue; matched++;
  for (const g of G) for (const id of credit.get(g.ac) || []) if (mbArtist.get(id).cards.has(a)) { if (!confirmed.has(a)) confirmed.set(a, new Set()); confirmed.get(a).add(id); }
  const L = []; for (const g of G) for (const s of g.sp || []) if (!L.some(x => x.id === s.id)) L.push({ id: s.id, rel: s.rel, title: g.name, artists: [...(credit.get(g.ac) || [])].flatMap(id => [...mbArtist.get(id).names]).slice(0, 20) });
  if (L.length) cands[c.kvKey] = L;
}
fs.writeFileSync(D + 'sp-mbdump-cands.json', JSON.stringify(cands, null, 1));
// 藝人 ID：盤名確認過的才收
const mb = J('sp-artists-mb.json'), known = J('sp-artist-ids-all.json'); let add = 0, addCards = 0, namesAdded = 0; const aliasOut = {};
for (const [a, S] of confirmed) {
  const sp = new Set([...S].flatMap(id => [...(artSp.get(id) || [])])); const fresh = [...sp].filter(x => !(known[a] || []).includes(x));
  aliasOut[a] = [...new Set([...S].flatMap(id => [...mbArtist.get(id).names]))].slice(0, 40);
  if (!fresh.length) continue;
  const o = mb[a] && mb[a].ids ? mb[a] : { ids: [], mbids: [], names: [] };
  mb[a] = { ids: [...new Set([...o.ids, ...fresh])], mbids: [...new Set([...(o.mbids || []), ...[...S].map(id => mbArtist.get(id).gid)])], names: [...new Set([...(o.names || []), ...[...S].map(id => mbArtist.get(id).name)])], src: 'mbdump' };
  add++; if (!known[a]?.length) addCards += cardsBy.get(a).length;
}
fs.writeFileSync(D + 'sp-artists-mb.json', JSON.stringify(mb, null, 1));
fs.writeFileSync(D + 'sp-mb-names.json', JSON.stringify(aliasOut));
console.log(T(), `gap ${gap.length}; title matched in MB ${matched}; cards with spotify url ${Object.keys(cands).length}; artists with new spotify ids ${add} (原本沒有 ID 的缺口卡 ${addCards})`);

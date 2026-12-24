// 審核批次：把需要人工判斷的候選切成每批 40 張的 JSON 檔（rv-batches/<kind>-NNN.json），給審核代理讀。
// kind=pv：identify.jsonl 的 review 列＋auto 但帶「另一種作品」字樣的列；kind=sp：Spotify 各來源的近似候選。
// 已有裁定（pv-verdicts.json／sp-verdicts.json）的鍵不再出題。用法：node rv-items.mjs pv|sp [--start=N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spAlbum } from './sp-page.mjs';
import { normalize, titleMatch } from '../spotify-fill-20261106/match.mjs';
import { pvRisk, isClassical } from './pv-risk.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const kind = process.argv[2];
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const verdicts = fs.existsSync(D + `${kind}-verdicts.json`) ? JSON.parse(fs.readFileSync(D + `${kind}-verdicts.json`, 'utf8')) : {};
const BD = D + 'rv-batches/'; fs.mkdirSync(BD, { recursive: true });
const existing = new Set(fs.readdirSync(BD).filter(f => f.startsWith(kind + '-')).flatMap(f => JSON.parse(fs.readFileSync(BD + f, 'utf8')).map(x => x.k)));
// 新路徑（artist-browse／wikidata）的候選是換了一張 Apple 專輯再問：只有同一張（k＋collectionId）出過題才跳過
// （merge-rows.mjs 合併時已把舊裁定移到 prev:；舊題目沒記 cid，不能拿來擋新候選）
const existingCid = new Set(fs.readdirSync(BD).filter(f => f.startsWith(kind + '-')).flatMap(f => JSON.parse(fs.readFileSync(BD + f, 'utf8')).filter(x => x.cid).map(x => x.k + '|' + x.cid)));
const FRESH = new Set(['artist-browse', 'wikidata', 'alt-cand']); // alt-cand：identify-alts.mjs 的候選遞補（12-23 10:40 UTC）
// Spotify 也一樣（12-23 09:13）：裁定按卡片鍵存，舊題否決的是另一個 ID 時，新 ID 會被整張擋掉（Iron Maiden：舊 1998 版 ID 已死被否決、
// 理由寫「藝人頁改列 2015 Remaster」，sp-mb 找到 2015 Remaster 卻出不了題）→ 只有同一個 ID 出過題才跳過；換 ID 時舊裁定移到 prev:<鍵>:<舊ID>
const existingId = new Set(fs.readdirSync(BD).filter(f => f.startsWith(kind + '-')).flatMap(f => JSON.parse(fs.readFileSync(BD + f, 'utf8')).filter(x => x.id).map(x => x.k + '|' + x.id)));
const lastId = new Map(); for (const f of fs.readdirSync(BD).filter(f => f.startsWith(kind + '-')).sort()) for (const x of JSON.parse(fs.readFileSync(BD + f, 'utf8'))) if (x.id) lastId.set(x.k, x.id);
let verdictsDirty = false;
const archiveVerdict = (k, newId) => {
  if (!verdicts[k]) return true;
  const old = lastId.get(k);
  if (!old || old === newId) return false;
  verdicts[`prev:${k}:${old}`] = { ...verdicts[k], movedBy: 'rv-items sp new id ' + newId };
  delete verdicts[k]; verdictsDirty = true; return true;
};
const items = [];
// 專輯頁的 date 是 {year, month, day} 物件（舊版直接印成 [object Object]）
const spDate = p => p?.date && typeof p.date === 'object' ? [p.date.year, p.date.month, p.date.day].filter(Boolean).map((x, i) => i ? String(x).padStart(2, '0') : x).join('-') : (p?.date || p?.year || '');
let skipped = 0;
if (kind === 'pv') {
  const rows = new Map(); for (const r of readJsonl('identify.jsonl')) if (r.needPreview) rows.set(r.kvKey, r);
  for (const r of rows.values()) {
    const b = r.best; if (!b?.tracks?.length) continue;
    const risk = r.cls === 'auto' ? pvRisk(r) : isClassical(r.artist, r.album) ? ['classical-recording'] : [];
    const needs = r.cls === 'review' || (r.cls === 'auto' && ((r.why || []).length || risk.length));
    if (!needs || verdicts[r.kvKey] || (FRESH.has(r.how) ? existingCid.has(r.kvKey + '|' + b.collectionId) : existing.has(r.kvKey))) continue;
    // 明顯是別張：卡名與 Apple、Deezer 盤名都對不上、都是拉丁字（排除日文／中文譯名的情形）、且沒有任何 3 字以上的共同詞 → 不出題（等同 reject）
    const latin = x => !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(x || '');
    // 12-23 10:47 UTC：複數去 s 再比（Muzsikás《The Prisoner's Song》↔ Deezer《Prisoners' Songs …》，條碼連到 Apple 匈牙利文盤名）
    const toks = x => new Set(String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !['the', 'and', 'live', 'edition', 'remastered', 'deluxe', 'version', 'vol', 'of', 'in', 'on', 'to', 'at', 'a'].includes(w)).map(w => w.length >= 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w));
    const share = (a, b) => { const A = toks(a); return [...toks(b)].some(w => A.has(w)); };
    // 12-23 09:35：拼字只差一兩個字母的也不能當「明顯是別張」丟掉（Mr. Fingers《Ammnesia》＝Apple《Amnesia》、Pan Sonic《Aaltopiiri》＝《Aaltopiri》、渡辺香津美《Kilowatt》＝《Kirowatt》）
    const lev = (x, y) => { if (Math.abs(x.length - y.length) > 3) return 9; let p = Array.from({ length: y.length + 1 }, (_, j) => j); for (let i = 1; i <= x.length; i++) { const c = [i]; for (let j = 1; j <= y.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; } return p[y.length]; };
    const nb = x => normalize(String(x || '').replace(/\s*[\(\[][^\)\]]*[\)\]]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
    const near = (a, b) => { const A = nb(a), B = nb(b); return A.length >= 4 && !!B && lev(A, B) <= Math.max(1, Math.floor(A.length * 0.15)); };
    const selfOrSym = toks(r.album).size === 0 || normalize(r.album) === normalize(r.artist) || normalize(b.collectionName.replace(/\s*[\(\[].*$/, '')) === normalize(r.artist);
    if (!selfOrSym && r.cls === 'review' && latin(r.album) && latin(b.collectionName) && !titleMatch(r.album, b.collectionName) && !(b.dz && titleMatch(r.album, b.dz.title)) && !share(r.album, b.collectionName) && !(b.dz && share(r.album, b.dz.title)) && !near(r.album, b.collectionName) && !(b.dz && near(r.album, b.dz.title))) { skipped++; continue; }
    items.push({ k: r.kvKey, cid: String(b.collectionId), card: `${r.artist} — ${r.album} (${r.year})`,
      apple: `${b.artistName} — ${b.collectionName} (${b.appleYear}) [Apple ${b.sf}, ${b.nTracks} 軌${b.release ? `, released ${b.release}` : ''}${b.copyright ? `, ${String(b.copyright).slice(0, 80)}` : ''}]`,
      deezer: b.dz ? `${b.dz.artist} — ${b.dz.title} (${b.dz.release}, ${b.dz.type}, ${b.dz.nb} 軌)` : '',
      flags: [...(r.why || []).map(w => w === 'artist-browse' ? "artist-browse (found by browsing the artist's Apple discography after title search failed — check it is the SAME album, not a same-named compilation, re-recording or remix; use the release date and copyright line)" : w === 'title-paren' ? 'title-paren (same title once the parenthetical subtitle is removed)' : w === 'title-prefix' ? 'title-prefix (one title is the start of the other)' : w === 'wikidata' ? "wikidata (Wikidata's entry for this album links this Apple Music ID — usually right, but the link may point to a reissue, deluxe set, compilation or a different same-named album; check tracks, release date and copyright)" : w === 'apple-title-differs' ? 'apple-title-differs (the Apple title does not match the card title; only the Wikidata labels matched)' : w === 'amsearch' ? "amsearch (found by the Apple Music web search, which shows the localized title and artist that the iTunes API romanizes — check it is the SAME album, not a same-named compilation, live album, re-recording or single)" : w === 'title-contains' ? 'title-contains (the card title is only part of the Apple title, e.g. the full official title or a subtitle — check the Apple album really is this album, not a compilation, live album or single named after the title track)' : w === 'romaji-bridge' ? 'romaji-bridge (the iTunes API gave a romanized title; the localized title on the Apple Music album page matched the card)' : w === 'artist-prefix' ? 'artist-prefix (the artist credit only shares a prefix, e.g. a band vs. its leader)' : w === 'alt-cand' ? "alt-cand (an earlier candidate for this card was rejected; this album was already among the original search or UPC results — judge it on its own: same album, not a compilation, live album, re-recording or different same-named album)" : w === 'title-artist-title' ? 'title-artist-title (the titles match once the artist name is removed from one of them, e.g. \"The Beach Boys Today!\" vs \"Today!\")' : w === 'title-near' ? 'title-near (the titles differ by one or two letters)' : w === 'dice' ? "dice (found by comparing the card title with every album in the artist's Apple catalog by character similarity — the next flag gives the score; the titles are only SIMILAR: a spelling variant, different word order, an added subtitle or artist name is fine, but a different album with a similar name, another volume or part, a compilation, a live album, a re-recording or a single is not; use the release date, copyright line and tracks)" : w === 'src-map-review' ? 'src-map-review (this collection was in the preview map but parked for review on 2026-10-24 because the album-level artist credit is \"Various Artists\"; check the track-level performers)' : w === 'src-upc' ? 'src-upc (Deezer found this release by the card artist and title, and its UPC led to this Apple album)' : w === 'reviewer-named' ? 'reviewer-named (an earlier reviewer, rejecting another candidate for this card, named this Apple album ID as the right one — verify it independently)' : /^wikidata-year /.test(w) ? w + ' (Wikidata publication year differs from the card year by more than 1)' : w), ...risk].join(', '), tracks: b.tracks.slice(0, 10).map(t => t.name) });
  }
} else if (kind === 'sp') {
  // Spotify：各來源被規則擋下、但盤名或藝人只差一點的候選。
  // 12-23 10:36 UTC 改寫（漏洞稽核 sp-flow-near-cardkeyed／near-flags-dropped／mb-mismatch-dropped）：
  //  (1) 舊版按卡片鍵擋（verdicts[k]、existing.has(k)）：一個近似候選被否決後，其他來源的近似候選、審核理由裡點名的 ID 都問不到
  //      （Fela Kuti《Expensive Shit》、Allman Brothers 審核說「改用可播的 Deluxe 3BnNGoffl0O96ZlxYiPuml」卻沒人問）。
  //      改成和高風險路徑一樣按 kvKey|id：同一個 ID 問過、或 prev: 封存為否決的才跳過；換 ID 時舊裁定移到 prev:（sp-apply 的 prevRej 照擋舊 ID）。
  //  (2) 舊版只問 bad 是 title／artist／single／title,single：合輯、Spotify 年份早於卡片（early）、在地盤名＋在地藝人名（title,artist）
  //      都沒出路，但同樣情形在高風險路徑、search near 路徑都會出題。title-other（ListenBrainz 由曲目找到的別張）只收括號副標拿掉後
  //      相同或拼字差一兩字母的（Erasmo Carlos《Carlos, Erasmo [Versão Com Bônus (1971)]》）。
  //  (3) 舊版取第一個符合的：可能是已下架的 sp-wd ID 排在活的 sp-lb ID 前面 → 台灣可播的優先。
  //  (4) 免費來源「找到」、但 sp-apply 沒寫成的卡（已下架、審核否決、台灣不能播）不算已解決（同 sp-search 09:37 的修正）。
  const appliedKeys = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) appliedKeys.add(a.key || a);
  const manualKeys = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) manualKeys.add(a.key);
  const inReview = new Set([...(fs.existsSync(D + 'sp-classical-pending.json') ? JSON.parse(fs.readFileSync(D + 'sp-classical-pending.json', 'utf8')).map(x => String(x.k).replace(/^retro:/, '')) : [])]);
  const lastSkip = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).pop();
  const skippedNow = new Set((lastSkip ? JSON.parse(fs.readFileSync(D + lastSkip, 'utf8')) : []).map(x => x.key));
  const resolved = new Set([...appliedKeys, ...manualKeys, ...inReview]);
  for (const f of ['sp-wd.jsonl', 'sp-crawl.jsonl', 'sp-search.jsonl', 'sp-lb.jsonl', 'sp-albums.jsonl']) for (const r of readJsonl(f)) if (r.found && !skippedNow.has(r.kvKey)) resolved.add(r.kvKey);
  for (const r of readJsonl('sp-mb.jsonl')) if (r.url && !skippedNow.has(r.kvKey)) resolved.add(r.kvKey);
  const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
  const gapKeys = new Set(inv.filter(c => c.spotify !== 'url').map(c => c.kvKey));
  const invByKey = new Map(inv.map(c => [c.kvKey, c]));
  const prevRejId = new Set(Object.entries(verdicts).filter(([pk, pv]) => pk.startsWith('prev:') && pv?.verdict !== 'accept').map(([pk]) => pk.slice(5)));
  // 還在審的卡（題目出了、還沒裁定）不再出第二題：裁定只按卡片鍵存，兩題同時在審，後收的會蓋掉先收的、還可能套到另一個 ID
  const pendingSp = new Set(); for (const f of fs.readdirSync(BD).filter(f => /^sp-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(BD + f, 'utf8'))) if (!verdicts[x.k]) pendingSp.add(x.k);
  const askable = (k, id) => !pendingSp.has(k) && !existingId.has(k + '|' + id) && !prevRejId.has(k + ':' + id) && !(verdicts[k] && lastId.get(k) === id);
  const seen = new Set();
  const NEAR_BAD = /^(title|artist|single|title,single|title,artist|artist,single|compilation|artist,compilation|early \d{4}|early \d{4},single|early \d{4},compilation|artist,early \d{4})$/;
  const nb = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' '));
  const levS = (x, y) => { if (Math.abs(x.length - y.length) > 3) return 9; let p = Array.from({ length: y.length + 1 }, (_, j) => j); for (let i = 1; i <= x.length; i++) { const c = [i]; for (let j = 1; j <= y.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; } return p[y.length]; };
  const closeTitle = (a, b) => { const A = nb(a), B = nb(b); return !!A && !!B && (A === B || (A.length >= 4 && levS(A, B) <= Math.max(1, Math.floor(A.length * 0.15)))); };
  const pri = bad => /^(title|artist|single|title,single|artist,single)$/.test(bad) ? 0 : bad === 'title,artist' ? 1 : bad === 'title-other' ? 2 : 3;
  const byCard = new Map();
  for (const [f, via] of [['sp-wd.jsonl', 'wikidata'], ['sp-crawl.jsonl', 'artist-page'], ['sp-lb.jsonl', 'listenbrainz']]) for (const r of readJsonl(f)) {
    if (!gapKeys.has(r.kvKey) || resolved.has(r.kvKey)) continue;
    for (const c of r.checked || []) {
      if (!c.id || !c.name || c.tw === false) continue;
      const bad = c.bad || '';
      if (!(NEAR_BAD.test(bad) || (bad === 'title-other' && closeTitle(r.album, c.name)))) continue;
      if (!askable(r.kvKey, c.id)) continue;
      if (!byCard.has(r.kvKey)) byCard.set(r.kvKey, { r, list: [] });
      byCard.get(r.kvKey).list.push({ c, via: r.via || via });
    }
  }
  // 審核理由裡點名的 Spotify ID（「藝人頁改列 <id>」「可以改查 <id>」）
  for (const [k, v] of Object.entries(verdicts)) {
    const kk = k.replace(/^prev:(.*):\w{22}$/, '$1');
    if (!kk.startsWith('cover6:') || !gapKeys.has(kk) || resolved.has(kk) || v?.verdict === 'accept') continue;
    for (const id of new Set(String(v?.reason || '').match(/\b[0-9A-Za-z]{22}\b/g) || [])) {
      if (!/\d/.test(id) || !/[A-Za-z]/.test(id) || !askable(kk, id)) continue;
      const row = byCard.get(kk)?.r || invByKey.get(kk);
      if (!row) continue;
      if (!byCard.has(kk)) byCard.set(kk, { r: row, list: [] });
      if (!byCard.get(kk).list.some(x => x.c.id === id)) byCard.get(kk).list.push({ c: { id, bad: 'reviewer-named' }, via: 'review-named' });
    }
  }
  for (const [k, { r, list }] of byCard) {
    list.sort((a, b) => (b.c.tw === true) - (a.c.tw === true) || pri(a.c.bad) - pri(b.c.bad));
    for (const { c, via } of list) {
      const p = await spAlbum(c.id).catch(() => null);
      if (!p || p.gone || p.tw === false) continue;
      if (!archiveVerdict(k, c.id)) continue;
      seen.add(k);
      items.push({ k, card: `${r.artist} — ${r.album} (${r.year})`, spotify: `${(p.artists || []).map(a => a.name).join(', ')} — ${p.name} (${spDate(p)}, ${p.type || ''}, ${p.n} 軌, 台灣可播 ${p.tw})`, id: c.id, flags: c.bad, via });
      break;
    }
  }
  // sp-apply --dry 判為高風險的自動命中（版本後綴、自題專輯年份差大、合輯類型、1940 前的卡）
  for (const x of (fs.existsSync(D + 'sp-risky.json') ? JSON.parse(fs.readFileSync(D + 'sp-risky.json', 'utf8')) : [])) {
    if (seen.has(x.k) || pendingSp.has(x.k) || existingId.has(x.k + '|' + x.id) || !archiveVerdict(x.k, x.id)) continue;
    seen.add(x.k); items.push(x);
  }
  // 近似盤名稽核（sp-nearmiss.mjs，12-23 下午 14:5x UTC 起）：藝人頁上有、但盤名寫法不同（拼字、詞序、副標、作曲家前綴）
  // 而 titleMatch 沒放行、爬蟲也沒驗過的專輯。卷號不同的已在 sp-nearmiss 濾掉；其餘一律出題，不自動寫。
  for (const x of (fs.existsSync(D + 'sp-nearmiss.json') ? JSON.parse(fs.readFileSync(D + 'sp-nearmiss.json', 'utf8')) : [])) {
    if (seen.has(x.key) || resolved.has(x.key) || !gapKeys.has(x.key)) continue;
    // 每張卡最多三個候選（相似度由高到低）：第一個否決過就問下一個
    for (const c of (x.cands || [x])) {
      if (!askable(x.key, c.id)) continue;
      const p = await spAlbum(c.id).catch(() => null);
      if (!p || p.gone || p.tw === false) continue;
      if (!archiveVerdict(x.key, c.id)) continue;
      seen.add(x.key);
      items.push({ k: x.key, card: x.card, spotify: `${(p.artists || []).map(a => a.name).join(', ')} — ${p.name} (${spDate(p)}, ${p.type || ''}, ${p.n} 軌, 台灣可播 ${p.tw})`, id: c.id, flags: 'nearmiss-title ' + c.sim, via: 'nearmiss' });
      break;
    }
  }
  for (const r of readJsonl('sp-search.jsonl')) {
    if (r.found || resolved.has(r.kvKey) || seen.has(r.kvKey) || !r.near?.length) continue;
    // UPC 命中但名字對不上（同一個發行，最可能是譯名差）優先；其次是文字搜尋被「年份早於卡片」或藝人寫法擋下的近似結果
    const u = r.near.find(x => x.includes('[UPC]') && /id=\w{22}/.test(x)) || r.near.find(x => /id=\w{22}/.test(x) && !/, single\)/.test(x));
    if (!u) continue;
    const id = u.match(/id=(\w{22})/)[1];
    if (!askable(r.kvKey, id)) continue;
    const p = await spAlbum(id).catch(() => null);
    if (!p || p.gone) continue;
    if (!archiveVerdict(r.kvKey, id)) continue;
    seen.add(r.kvKey);
    const flag = u.includes('[UPC]') ? 'upc-name-mismatch' : /\[early/.test(u) ? 'spotify-year-earlier-than-card' : 'artist-or-title-variant';
    items.push({ k: r.kvKey, card: `${r.artist} — ${r.album} (${r.year})`, spotify: `${(p.artists || []).map(a => a.name).join(', ')} — ${p.name} (${spDate(p)}, ${p.type || ''}, ${p.n} 軌, 台灣可播 ${p.tw})`, id, flags: flag, via: 'search' });
  }
}
// --dry：只印題數與前幾題，不寫批次檔、不封存裁定（舊版 --dry 照樣寫批次檔）
if (process.argv.includes('--dry')) {
  console.log(JSON.stringify({ dry: true, items: items.length, skippedObviousMismatch: skipped, byFlag: items.reduce((m, x) => { const f = String(x.flags || '').split(',')[0].replace(/\d{4}/, 'YYYY'); m[f] = (m[f] || 0) + 1; return m; }, {}) }));
  for (const x of items.slice(0, +(process.env.SHOW || 30))) console.log(' ', x.card.slice(0, 60), '→', String(x.spotify || x.apple).slice(0, 90), '|', String(x.flags).slice(0, 40), x.via || '');
  process.exit(0);
}
const start = fs.readdirSync(BD).filter(f => f.startsWith(kind + '-')).length;
const files = [];
for (let i = 0; i < items.length; i += 40) {
  const f = `${BD}${kind}-${String(start + i / 40).padStart(3, '0')}.json`;
  fs.writeFileSync(f, JSON.stringify(items.slice(i, i + 40), null, 1));
  files.push(f);
}
if (verdictsDirty && !process.argv.includes('--dry')) fs.writeFileSync(D + `${kind}-verdicts.json`, JSON.stringify(verdicts, null, 1));
console.log(JSON.stringify({ items: items.length, skippedObviousMismatch: skipped, files, archivedVerdicts: verdictsDirty }));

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
const FRESH = new Set(['artist-browse', 'wikidata']);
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
    const toks = x => new Set(String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !['the', 'and', 'live', 'edition', 'remastered', 'deluxe', 'version', 'vol', 'of', 'in', 'on', 'to', 'at', 'a'].includes(w)));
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
      flags: [...(r.why || []).map(w => w === 'artist-browse' ? "artist-browse (found by browsing the artist's Apple discography after title search failed — check it is the SAME album, not a same-named compilation, re-recording or remix; use the release date and copyright line)" : w === 'title-paren' ? 'title-paren (same title once the parenthetical subtitle is removed)' : w === 'title-prefix' ? 'title-prefix (one title is the start of the other)' : w === 'wikidata' ? "wikidata (Wikidata's entry for this album links this Apple Music ID — usually right, but the link may point to a reissue, deluxe set, compilation or a different same-named album; check tracks, release date and copyright)" : w === 'apple-title-differs' ? 'apple-title-differs (the Apple title does not match the card title; only the Wikidata labels matched)' : w === 'amsearch' ? "amsearch (found by the Apple Music web search, which shows the localized title and artist that the iTunes API romanizes — check it is the SAME album, not a same-named compilation, live album, re-recording or single)" : w === 'title-contains' ? 'title-contains (the card title is only part of the Apple title, e.g. the full official title or a subtitle — check the Apple album really is this album, not a compilation, live album or single named after the title track)' : w === 'romaji-bridge' ? 'romaji-bridge (the iTunes API gave a romanized title; the localized title on the Apple Music album page matched the card)' : w === 'artist-prefix' ? 'artist-prefix (the artist credit only shares a prefix, e.g. a band vs. its leader)' : /^wikidata-year /.test(w) ? w + ' (Wikidata publication year differs from the card year by more than 1)' : w), ...risk].join(', '), tracks: b.tracks.slice(0, 10).map(t => t.name) });
  }
} else if (kind === 'sp') {
  // Spotify：各來源被規則擋下、但盤名或藝人只差一點的候選（checked 列中只有 artist／title／single 其一不合格者）
  const resolved = new Set();
  for (const f of ['sp-wd.jsonl', 'sp-crawl.jsonl', 'sp-search.jsonl', 'sp-lb.jsonl', 'sp-albums.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
  const seen = new Set();
  for (const f of ['sp-wd.jsonl', 'sp-crawl.jsonl', 'sp-lb.jsonl']) for (const r of readJsonl(f)) {
    if (resolved.has(r.kvKey) || seen.has(r.kvKey) || verdicts[r.kvKey] || existing.has(r.kvKey)) continue;
    const c = (r.checked || []).find(x => x.name && /^(title|artist|single|title,single)$/.test(x.bad || ''));
    if (!c) continue;
    seen.add(r.kvKey);
    const p = fs.existsSync(`${D}sp-pages/${c.id}.json`) ? JSON.parse(fs.readFileSync(`${D}sp-pages/${c.id}.json`, 'utf8')) : {};
    items.push({ k: r.kvKey, card: `${r.artist} — ${r.album} (${r.year})`, spotify: `${(p.artists || []).map(a => a.name).join(', ')} — ${c.name} (${c.year}, ${p.type || ''}, ${c.n} 軌, 台灣可播 ${p.tw})`, id: c.id, flags: c.bad, via: r.via });
  }
  // sp-apply --dry 判為高風險的自動命中（版本後綴、自題專輯年份差大、合輯類型、1940 前的卡）
  for (const x of (fs.existsSync(D + 'sp-risky.json') ? JSON.parse(fs.readFileSync(D + 'sp-risky.json', 'utf8')) : [])) {
    if (seen.has(x.k) || existingId.has(x.k + '|' + x.id) || !archiveVerdict(x.k, x.id)) continue;
    seen.add(x.k); items.push(x);
  }
  for (const r of readJsonl('sp-search.jsonl')) {
    if (r.found || resolved.has(r.kvKey) || seen.has(r.kvKey) || verdicts[r.kvKey] || existing.has(r.kvKey) || !r.near?.length) continue;
    // UPC 命中但名字對不上（同一個發行，最可能是譯名差）優先；其次是文字搜尋被「年份早於卡片」或藝人寫法擋下的近似結果
    const u = r.near.find(x => x.includes('[UPC]') && /id=\w{22}/.test(x)) || r.near.find(x => /id=\w{22}/.test(x) && !/, single\)/.test(x));
    if (!u) continue;
    const id = u.match(/id=(\w{22})/)[1];
    const p = await spAlbum(id).catch(() => null);
    if (!p || p.gone) continue;
    seen.add(r.kvKey);
    const flag = u.includes('[UPC]') ? 'upc-name-mismatch' : /\[early/.test(u) ? 'spotify-year-earlier-than-card' : 'artist-or-title-variant';
    items.push({ k: r.kvKey, card: `${r.artist} — ${r.album} (${r.year})`, spotify: `${(p.artists || []).map(a => a.name).join(', ')} — ${p.name} (${p.date || p.year}, ${p.type || ''}, ${p.n} 軌, 台灣可播 ${p.tw})`, id, flags: flag, via: 'search' });
  }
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

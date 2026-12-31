// yt-resolve.jsonl 的離線分級（不連網）：auto＝直接收、reject＝直接退、review＝送 judge＋反方審。
// 解析時的 cls 只是初判；Worker /yt-music-link 的比對很寬（自我同名卡會配到 Best Of、「En Vivo」沒擋、二合一照收），
// 所以收不收由這支決定，規則改了重跑這支即可，不必重新連網。
// 用法：node yt-classify.mjs [--show=reject|review|auto] [--n=40]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, stripEdition } from '../spotify-fill-20261106/match.mjs';
import { isClassical } from './pv-risk.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};

// 卡名沒有、候選標題有 → 不是同一個版本（Worker 的 PLAYBACK_VERSION_FLAGS 全收，再加現場／精選／重錄的各國寫法）
export const VERSION = [
  ['live', /\blive\b|\bao vivo\b|\ben vivo\b|\ben directo\b|\bin concert\b|\bconcert\b|\bunplugged\b|ライブ|ライヴ|実況|라이브|現場|现场|演唱會|演唱会|實況|实况/i],
  ['sessions', /\bsessions?\b|\bpeel\b|\bbbc\b/i],
  ['talk', /\binterview\b|\bpodcast\b|\bcommentary\b|\btrack[\s-]*by[\s-]*track\b|\breaction\b|\breview\b/i],
  ['cover', /\bcovers?\b|\btribute\b|\bkaraoke\b|\bplays\b|\bsings\b|\bsongbook\b|\blullab(?:y|ies)\b|\bfor babies\b/i],
  ['rerecord', /\btransformed\b|\btaylor['’]?s\s+version\b|\bre-?record(?:ed|ing|ings)?\b|\brevisited\b|\breimagined\b|\bredux\b|\breloaded\b|\breworked\b|\bdirector['’]?s cut\b|\bnew\s+version\b/i],
  ['remix', /\bremix(?:es|ed)?\b|\bdub\s+version\b|\binstrumentals?\b|\bacoustic\b|\bdemos?\b|\bsped\s*up\b|\bslowed\b|\borchestral\b|\bsymphonic\b/i],
  ['comp', /\bgreatest\s+hits\b|\bbest\s+of\b|\bthe\s+best\b|\bvery\s+best\b|\banthology\b|\bessentials?\b|\bcollection\b|\bhits\b|\bhighlights\b|\bselections?\b|\bclassics\b|\bgold\b|\bplatinum\b|\bdefinitive\b|\bretrospective\b|\bsingles\b|\brarities\b|\bb-sides\b|\bcomplete\s+recordings\b|\bbox\s*set\b|ベスト|精選|全集|金曲/i],
  ['season', /\bchristmas\b|\bxmas\b|\bholiday\b|聖誕|クリスマス/i],
];
export const versionFlags = (cand, card) => VERSION.filter(([, re]) => re.test(cand) && !re.test(card)).map(([k]) => k);
const dropParens = s => String(s || '').replace(/\s*[\(\[（【][^\)\]）】]*[\)\]）】]/g, ' ').replace(/\s+-\s+(single|ep)$/i, '').trim();
export function titleLevel(card, cand) {
  const t = titleMatch(card, cand); if (t) return t; // exact／edition
  const a = normalize(dropParens(card)), b = normalize(dropParens(cand));
  if (a && a === b) return 'paren';
  for (const v of nameVariants(card)) if (v && (v === normalize(cand) || v === b)) return 'variant';
  for (const v of nameVariants(cand)) if (v && (v === normalize(card) || v === a)) return 'variant';
  const A = normalize(stripEdition(card)), B = normalize(stripEdition(cand));
  if (A.length >= 4 && B.includes(A)) return 'contains';
  if (B.length >= 6 && A.startsWith(B)) return 'prefix';
  return '';
}
const splitArtists = s => String(s || '').split(/\s*(?:,|&|＆|\band\b|\bwith\b|\bfeat\.?|\bfeaturing\b|\bx\b|\/|、|•)\s*/i).map(normalize).filter(x => x.length >= 2);
export function artistLevel(card, candText) {
  const vars = nameVariants(card, aliases);
  const whole = normalize(candText);
  if (!whole) return '';
  if (vars.has(whole)) return 'exact';
  const parts = splitArtists(candText);
  if (parts.some(p => vars.has(p))) return 'exact';
  for (const cp of splitArtists(card)) if (cp.length >= 3 && (parts.includes(cp) || whole === cp)) return 'exact';
  if (/^variousartists$/.test(whole)) return 'various';
  for (const v of vars) if (v.length >= 3 && (whole.includes(v) || (whole.length >= 3 && v.includes(whole)))) return 'contains';
  const core = normalize(String(card).replace(/\s*(?:&|and)\s+(?:his|her|the)\s+.*$/i, '').replace(/\s+(?:trio|quartet|quintet|sextet|septet|octet|orchestra|big band|band|group|ensemble|all[- ]?stars)$/i, ''));
  if (core.length >= 3 && parts.some(p => p.includes(core) || core.includes(p))) return 'contains';
  return '';
}
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
// 「Pärt: Spiegel im Spiegel」「Beethoven: Symphony No. 7」：古典曲名前面的作曲家前綴不算曲名
const cleanTrack = s => normalize(stripEdition(dropParens(String(s || '').replace(/^[^:：]{2,40}[:：]\s+(?=\S{2})/, '').replace(/\s+-\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|mono|stereo|single|album)\b.*$/i, ''))));
// 最紅那首在不在 Spotify 那張的曲目裡；曲名文字系統不同（Spotify 公開頁給片假名、YouTube 給英文）就不算數
export function hlInSp(title, sp) {
  const tracks = sp?.tracks || [];
  if (!tracks.length || !title) return null;
  const cjkShare = tracks.filter(t => CJK.test(t)).length / tracks.length;
  if (CJK.test(title) ? cjkShare < 0.5 : cjkShare > 0.5) return null;
  const t = cleanTrack(title);
  if (!t) return null;
  return tracks.some(x => { const c = cleanTrack(x); return c === t || (c.length >= 6 && t.length >= 6 && (c.startsWith(t) || t.startsWith(c))); });
}
// 最紅那首的曲名若是現場／混音／重錄版本（「(Re-Recorded)」「(Taylor's Version)」「(New Version)」）就送審——重錄版曲名照舊，比曲名抓不到
const VARIANT = /\b(live|remix|demo|instrumental|karaoke|rehearsal|outtake|alternate take|re-?record(?:ed|ing)?|new version)\b|\btaylor['’]?s\s+version\b|ライブ|ライヴ|実況|現場|现场|實況|实况/i;
const selfTitled = c => { const a = normalize(c.artist), b = normalize(stripEdition(c.album)); return !!a && !!b && (a === b || [...nameVariants(c.artist, aliases)].includes(b)); };

export function classify(r) {
  const c = { artist: r.artist, album: r.album, year: r.year };
  const f = r.found;
  if (!f) return { cls: r.err ? 'err' : 'none', why: r.why || [] };
  const why = [];
  const title = f.title || '';
  const hl = f.highlight || null;
  const tl = f.src.startsWith('pinned') && !title ? 'pinned' : titleLevel(c.album, title);
  // 「X plays X」「X sings X」（前後同一個名字＝演奏自己的作品，例：Toshiko Plays Toshiko）不是翻唱／致敬盤，不算 cover 字樣（12-24）
  const vf = versionFlags(title.replace(/\bfull[\s-]*album\b|\bfull\s+lp\b|\bcomplete\s+album\b/ig, '').replace(/\b(\p{L}+)\s+(?:plays|sings)\s+\1\b/giu, '$1 $1'), c.album);
  // 「(2010 Version)」：年份跟卡片差兩年以上＝之後重錄的版本（同年的「(1985 Version)」是原錄音、用來跟後來的重錄區分）
  const yv = title.match(/\b((?:19|20)\d\d)\s+version\b/i);
  if (yv && c.year && Math.abs(+yv[1] - c.year) > 1 && !c.album.includes(yv[1]) && !vf.includes('rerecord')) vf.push('rerecord');
  // 二合一：「A / B」「A;B」（古典常用分號接兩部作品）
  const twofer = (/\s\/\s|[a-z0-9]\/[A-Z]/.test(title) && !/\s?\/\s?/.test(c.album) && !/\b(?:remaster(?:ed)?|expanded|deluxe|mono|stereo)\s*\/\s*(?:remaster(?:ed)?|expanded|deluxe|mono|stereo)\b/i.test(title))
    || (/;\s*\S/.test(title) && !/;/.test(c.album));
  const self = selfTitled(c);
  const classical = isClassical(c.artist, c.album);
  // 解析器的 al 會把「上傳頻道名部分相符」也算 channel；這裡重算，只有頻道名完全相符才算（影片標題含藝人名的 video-title 保留給審核看）
  let al = f.al === 'video-title' ? 'video-title' : '';
  if (!f.src.startsWith('pinned')) {
    if (f.artistText) al = artistLevel(c.artist, f.artistText) || al;
    const authorCore = (hl?.author || '').replace(/\s+-\s+Topic$/i, '');
    if ((!al || al === 'contains') && authorCore && artistLevel(c.artist, authorCore) === 'exact') al = 'channel';
  }
  const inSp = hl && !['worker-full-album', 'pinned-video'].includes(f.src) ? hlInSp(hl.title, r.sp) : null;
  const yearGap = f.year && c.year ? f.year - c.year : 0;
  const hlVariant = hl && VARIANT.test(hl.title) && !VARIANT.test(c.album);
  const hlVarious = hl && /^various artists/i.test(hl.author || '') && !/various/i.test(c.artist);

  // ── 直接退 ──
  if (vf.length && !f.src.startsWith('pinned')) return { cls: 'reject', why: vf.map(x => 'yt-adds-' + x), al, inSp };
  // 整張影片：標題拿掉一次藝人名、Full Album 字樣後，盤名還得在（擋「Björk - Post (1995) Full Album」配給同名首張這種）
  if (f.src === 'worker-full-album') {
    const rest0 = normalize(title.replace(/\b(?:full[\s-]*album|full\s+lp|complete\s+album|vinyl\s+rip|hq|hd|1080p|720p)\b/ig, ' ').replace(/[\(\[（【][^\)\]）】]*(?:19|20)\d\d[^\)\]）】]*[\)\]）】]/g, ' '));
    // 12-24：藝人名另加去掉編制字樣的領隊名（Marion Brown Quartet → Marion Brown），扣藝人名時每個寫法、每個出現位置都試一次，
    // 只要有一種扣法扣完盤名還在就算有盤名（「Marion Brown - Marion Brown Quartet」扣掉開頭的 Marion Brown，盤名還在）
    const leaderCore = normalize(String(c.artist).replace(/\s*(?:&|and)\s+(?:his|her|the)\s+.*$/i, '').replace(/\s+(?:trio|quartet|quintet|sextet|septet|octet|orchestra|big band|band|group|ensemble|all[- ]?stars)$/i, ''));
    const vars = [...new Set([...nameVariants(c.artist, aliases), leaderCore])].filter(v => v.length >= 2).sort((a, b) => b.length - a.length);
    const core = normalize(stripEdition(c.album)), core2 = normalize(dropParens(stripEdition(c.album)));
    // 手動換寫法查的（--alt，例：日文盤名改羅馬字）：標題含那個寫法也算有盤名，但一律送審（alt-query）
    const altAlb = r.altQuery ? normalize(stripEdition(String(r.altQuery).split(' — ').slice(1).join(' — '))) : '';
    const hasAlb = t => (core.length >= 2 && t.includes(core)) || (core2.length >= 2 && t.includes(core2)) || (altAlb.length >= 2 && t.includes(altAlb));
    let found = false, ok = false;
    for (const v of vars) for (let i = rest0.indexOf(v); i >= 0; i = rest0.indexOf(v, i + 1)) { found = true; if (hasAlb(rest0.slice(0, i) + '|' + rest0.slice(i + v.length))) ok = true; }
    if (!found) ok = hasAlb(rest0);
    // 盤名比藝人名長、整串出現在標題（Clifford Brown → 《Clifford Brown Quartet》）：標題那串就是盤名，不是只有藝人名（「Björk - Post」配給同名首張那種仍擋：盤名＝藝人名）
    // 只拿卡片藝人名本身的寫法比（不含去掉編制字樣的領隊名：Baroque Jazz Trio 自題盤的標題只提一次團名，仍擋）
    const artVars = [...nameVariants(c.artist, aliases)].filter(v => v.length >= 2);
    if (!ok && core.length >= 2 && rest0.includes(core) && !artVars.includes(core) && artVars.some(v => core.length > v.length && core.includes(v))) ok = true;
    if (core.length >= 2 && !ok) return { cls: 'reject', why: ['video-title-lacks-album'], al, inSp };
  }
  if (/^(Single|シングル|單曲|单曲|싱글)$/i.test(f.type || '') && !/\bsingle\b|シングル|單曲/i.test(c.album)) return { cls: 'reject', why: ['type-single'], al, inSp };
  if (twofer && inSp === false && (r.sp?.n || 99) <= 20) return { cls: 'reject', why: ['twofer-highlight-from-other-album'], al, inSp };

  // ── 旗標 ──
  if (!tl) why.push('title-differs');
  else if (!['exact', 'edition', 'pinned'].includes(tl)) why.push('title-' + tl);
  // 固定連結：7 月店主釘的也會錯（12-23 審核抓到同名不同人、六首選輯、套裝盒），版本字樣／標題讀不到一律送審（不直接退）
  if (f.src.startsWith('pinned')) { for (const k of vf) why.push('pinned-adds-' + k); if (tl === 'pinned') why.push('pinned-title-unknown'); }
  // 古典卡：同一位演奏家常錄好幾次、曲名都一樣，曲目對得上不代表是卡片那一次錄音（比照 Apple 試聽 pv-risk 的規則，一律審核）
  if (classical) why.push('classical');
  if (twofer) why.push('twofer');
  if (self) why.push('self-titled');
  if (!f.src.startsWith('pinned') && !['exact', 'channel'].includes(al)) why.push(al ? 'artist-' + al : (CJK.test(c.artist) ? 'artist-romanized?' : 'artist-differs'));
  if (f.type && /^EP$/i.test(f.type) && !/\bep\b/i.test(c.album)) why.push('type-ep');
  if (Math.abs(yearGap) > 1) why.push('year-gap-' + yearGap);
  if (hlVariant) why.push('highlight-variant');
  if (hlVarious) why.push('highlight-various');
  if (hl && f.list && hl.author && !/\s-\s+Topic$/i.test(hl.author) && !artistLevel(c.artist, hl.author)) why.push('highlight-uploader');
  if (!hl && f.list) why.push('highlight-none');
  if (inSp === false && (r.sp?.n || 99) <= 20) why.push('highlight-not-on-spotify-album');
  if (f.src === 'worker-full-album') why.push('full-album-video');
  if (f.src === 'pinned-video') why.push('pinned-video');
  if (r.reason === 'disabled') why.push('tbm-disabled'); // 三盲鼠：2026-07-22 店主曾指示不處理試聽，這次一律送審
  // 換過盤名／藝人寫法查的（Spotify 寫法、去括號盤名）：Worker 是拿替代寫法比對的，一律送審（羅馬字藝人名照舊：分類本來就認同一份別名表）
  // （例：「不失者 (Double Live)」去括號查成「不失者」，找到的會是同名錄音室專輯，不是卡片這張現場盤）
  if (r.shortQuery) why.push('short-query');
  if (r.spQuery) why.push('spotify-name-query');
  if (r.altQuery) why.push('alt-query');

  // ── 直接收 ──
  // 年份差只在「最紅那首確實在 Spotify 那張的曲目裡」時放行（重發版常見）；highlight-none 不擋（清單從第一首播）
  const soft = new Set(['highlight-none']);
  // 年份差只放行「YouTube 那張比卡片晚」（重發版）；古典卡不放行（重錄曲名相同）
  // 年份差放行只到 10 年：再久的可能是同名重錄（12-23 審查：Chrisye《Badai Pasti Berlalu》1977 → 1999 年 Erwin Gutawa 重錄版，曲名全同）
  if ((inSp === true || (f.src.startsWith('pinned') && !self)) && yearGap > 0 && yearGap <= 10 && !classical) for (const w of why) if (/^year-gap-/.test(w)) soft.add(w); // 固定連結是 7 月店主覆核過的，年份差多半是重發版
  const hard = why.filter(w => !soft.has(w));
  const albumOk = f.src === 'worker-album' && ['exact', 'edition'].includes(tl) && /^(Album|アルバム|專輯|专辑|앨범)$/i.test(f.type || '');
  if (albumOk && !hard.length && hl) return { cls: 'auto', why, al, inSp };
  if (f.src.startsWith('pinned') && !hard.filter(w => !['pinned-video'].includes(w)).length && ['exact', 'edition'].includes(tl)) return { cls: 'auto', why, al, inSp }; // 2026-07-22 店主批次覆核過的固定連結，盤名也對得上
  return { cls: 'review', why, al, inSp };
}

const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
export function loadClassified(file = D + 'yt-resolve.jsonl') {
  const last = new Map(); for (const r of readJsonl(file)) last.set(r.kvKey, r);
  return [...last.values()].map(r => ({ ...r, final: classify(r) }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = loadClassified(D + (process.argv.find(a => a.startsWith('--file='))?.slice(7) || 'yt-resolve.jsonl'));
  const cnt = {}; for (const r of rows) cnt[r.final.cls] = (cnt[r.final.cls] || 0) + 1;
  console.log(rows.length, cnt);
  const show = process.argv.find(a => a.startsWith('--show='))?.slice(7);
  const N = +(process.argv.find(a => a.startsWith('--n='))?.slice(4) || 40);
  if (show) for (const r of rows.filter(x => x.final.cls === show).slice(0, N)) {
    const f = r.found || {}, hl = f.highlight || {};
    console.log(`${r.artist.slice(0, 22).padEnd(22)} | ${r.album.slice(0, 32).padEnd(32)} (${r.year}) || ${String(f.src || '').slice(0, 12).padEnd(12)} ${String(f.title || '').slice(0, 44).padEnd(44)} | ${String(f.artistText || '').slice(0, 18).padEnd(18)} ${f.year || ''} | HL ${String(hl.title || '').slice(0, 22)} inSp=${r.final.inSp} | ${r.final.why.join(',')}`);
  }
}

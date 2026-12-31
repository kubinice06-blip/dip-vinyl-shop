// 頻率光譜「在星圖裡飛」的資料紀錄檔 fly-record.json ＝ { 雜湊: [封面短碼, 介紹裡挑的一句] }
// 部署時 scripts/build-tune-table.mjs 拿它切小檔；新上架的卡不在裡面也不會壞（頁面會自己去查封面、那句留白），攢一批再重跑就好。
//
// 用法（repo 根目錄；工作檔放 $FLY_WORK，預設 /tmp/fly-record；每一步都能中斷續跑）：
//   NODE_USE_ENV_PROXY=1 node batch-progress/tune-lab/fly-record.mjs covers     站上現用封面（Firestore card_catalog）
//   NODE_USE_ENV_PROXY=1 node batch-progress/tune-lab/fly-record.mjs desc       線上最終版介紹（KV，只讀；要 CLOUDFLARE_API_TOKEN）
//   NODE_USE_ENV_PROXY=1 node batch-progress/tune-lab/fly-record.mjs caa        coverartarchive 的封面換成 archive.org 直連（省一次轉址）
//   NODE_USE_ENV_PROXY=1 node batch-progress/tune-lab/fly-record.mjs art        固定試聽對到的 Apple 專輯縮圖（台灣載入快很多）
//   node batch-progress/tune-lab/fly-record.mjs diff-jobs ＋ python3 batch-progress/tune-lab/fly-diff.py   Apple 縮圖跟站上封面不是同一張圖的挑出來，留站上的
//     fly-site-cover.json（{ 雜湊: 藝人|專輯 }）＝看過圖、指定用站上那張的：Apple 那邊是豪華版、週年版、合輯，門檻抓不到
//   node batch-progress/tune-lab/fly-record.mjs pack                            寫出 batch-progress/tune-lab/fly-record.json
// 那一句：站上介紹的原文一字不改。fly-hooks.json 是逐張讀過挑的（老介紹第一句多半是「《某某》是某人的專輯」）；其餘用第一句，太長的照規則挑。
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), WORK = process.env.FLY_WORK || '/tmp/fly-record', [step, min = '9'] = process.argv.slice(2), end = Date.now() + 6e4 * +min;
const rd = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d, W = f => path.join(WORK, f), keep = (f, o) => { fs.writeFileSync(W(f + '.tmp'), JSON.stringify(o)); fs.renameSync(W(f + '.tmp'), W(f)); }, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(WORK, { recursive: true });
const seed = rd(path.join(ROOT, 'seed_cards.json')), idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, key = r => fnv(idOf(r[0], r[1])).toString(36);
const UA = { 'user-agent': 'dip-vinyl-repair/1.0 (https://dipvinyl.tw)' };
const audioMap = () => { const e = rd(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries, m = fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8').match(/function normalizePreviewText\([\s\S]*?\n  \}/), norm = vm.runInNewContext(`(${m[0]})`); return r => { const v = e[norm(r[0]) + '\0' + norm(r[1])]; return typeof v === 'string' ? JSON.parse(v) : v; }; };

// ── 抓資料 ──
if (step === 'covers') {
  const rec = rd(W('rec.json'), {}); rec.live ||= {}; const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), KEY = /apiKey:\s*["']([\w-]+)["']/.exec(page)[1], PROJ = /projectId:\s*["']([\w-]+)["']/.exec(page)[1];
  const base = `projects/${PROJ}/databases/(default)/documents`, ids = [...new Set(seed.map(r => idOf(r[0], r[1])))].filter(id => !(id in rec.live)); console.log('要讀', ids.length);
  for (let i = 0; i < ids.length && Date.now() < end; i += 300) {
    const part = ids.slice(i, i + 300); let j; for (let t = 0; t < 5 && !j; t++) { try { const res = await fetch(`https://firestore.googleapis.com/v1/${base}:batchGet?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ documents: part.map(id => `${base}/card_catalog/${id}`), mask: { fieldPaths: ['coverUrl'] } }), signal: AbortSignal.timeout(40000) }); if (res.ok) j = await res.json(); else console.log('HTTP', res.status); } catch (e) { console.log(String(e?.cause?.code || e)); } if (!j) await sleep(1500 * (t + 1)); }
    if (!j) { console.log('停在', i); break; }
    for (const id of part) rec.live[id] = ''; for (const d of j) { const u = d.found?.fields?.coverUrl?.stringValue; if (u) rec.live[d.found.name.slice(d.found.name.indexOf('/card_catalog/') + 14)] = u; }
    if (i % 3000 === 0) keep('rec.json', rec);
  }
  keep('rec.json', rec); console.log('有封面', Object.values(rec.live).filter(Boolean).length, '/', Object.keys(rec.live).length);
}
if (step === 'desc') {
  const rec = rd(W('rec.json'), {}); rec.desc ||= {}; const ACC = '3a23f905e8f31d91c85050f2ed304321', NS = '5f65e74b17d644b68a3f542b08a5c105', H = { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' };
  const rows = seed.filter(r => !(idOf(r[0], r[1]) in rec.desc)), jobs = []; console.log('要讀', rows.length); for (let i = 0; i < rows.length; i += 45) jobs.push(rows.slice(i, i + 45)); let n = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length && Date.now() < end) { const part = jobs.shift(), keys = [...new Set(part.flatMap(r => ['desc2:', 'desc4:'].map(p => p + r[0].toLowerCase() + '|' + r[1].toLowerCase())))]; let j;
    for (let t = 0; t < 5 && !j; t++) { try { const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/bulk/get`, { method: 'POST', headers: H, body: JSON.stringify({ keys }), signal: AbortSignal.timeout(40000) }); if (r.ok) j = await r.json(); else { console.log('HTTP', r.status); await sleep(2000 * (t + 1)); } } catch (e) { console.log(String(e?.cause?.code || e)); await sleep(1500); } }
    if (!j) continue; const V = j.result?.values || {};
    for (const r of part) { let d = '', src = ''; for (const p of ['desc2:', 'desc4:']) { const v = V[p + r[0].toLowerCase() + '|' + r[1].toLowerCase()]; if (v == null) continue; let o = v; if (typeof v === 'string') { try { o = JSON.parse(v); } catch (_) { o = { desc: v }; } } if (o?.desc) { d = o.desc; src = p[4]; break; } } rec.desc[idOf(r[0], r[1])] = d ? src + d : ''; }
    if (++n % 40 === 0) keep('rec.json', rec); } }));
  keep('rec.json', rec); console.log('有介紹', Object.values(rec.desc).filter(Boolean).length, '/', Object.keys(rec.desc).length);
}
if (step === 'caa') {
  const rec = rd(W('rec.json'), {}), caa = rec.caa ||= {}, keyOf = u => /^https?:\/\/coverartarchive\.org\/(release(?:-group)?)\/([0-9a-f-]{36})\/front/.exec(u)?.slice(1).join('/') || '';
  const todo = [...new Set(Object.values(rec.live).map(keyOf).filter(k => k && !(k in caa)))]; console.log('要轉', todo.length); let n = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length && Date.now() < end) { const k = todo.shift(); try { const r = await fetch(`https://coverartarchive.org/${k}/front-500`, { redirect: 'manual', headers: UA, signal: AbortSignal.timeout(25000) }), m = /\/download\/mbid-([0-9a-f-]{36})\/mbid-\1-(\d+)_thumb500\.jpg/.exec(r.headers.get('location') || ''); if (m) caa[k] = m[1] + '/' + m[2]; else if (r.status === 404) caa[k] = ''; else if (r.status === 503 || r.status === 429) await sleep(3000); } catch (_) {} if (++n % 200 === 0) keep('rec.json', rec); } }));
  keep('rec.json', rec); console.log('轉好', Object.values(caa).filter(Boolean).length, '還剩', todo.length);
}
if (step === 'art') {
  const art = rd(W('art.json'), {}), of = audioMap(), by = {}; for (const r of seed) { const v = of(r), id = String(v?.[1] || ''); if (id && !(id in art)) (by[v[0]] ||= new Set()).add(id); }
  const jobs = Object.entries(by).flatMap(([c, s]) => { const a = [...s], o = []; for (let i = 0; i < a.length; i += 180) o.push([c, a.slice(i, i + 180)]); return o; }); console.log('批數', jobs.length); let n = 0;
  for (const [c, ids] of jobs) {
    if (Date.now() > end) break; let j; for (let t = 0; t < 6 && !j; t++) { try { const r = await fetch(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=${c.toLowerCase()}&entity=album`, { signal: AbortSignal.timeout(40000) }); if (r.ok) j = await r.json(); else { console.log('HTTP', r.status); await sleep(15000 * (t + 1)); } } catch (e) { console.log(String(e?.cause?.code || e)); await sleep(4000); } }
    if (!j) continue; for (const id of ids) art[id] ??= ''; for (const r of j.results) { const u = /\/image\/thumb\/(.+)\/100x100bb\.(jpg|png)$/.exec(r.artworkUrl100 || ''); if (u && r.collectionId) art[r.collectionId] = u[1]; }
    if (++n % 10 === 0) keep('art.json', art); await sleep(3050);
  }
  keep('art.json', art); console.log('有縮圖', Object.values(art).filter(Boolean).length, '/', Object.keys(art).length);
}

// ── 封面短碼 ──（引擎的 coverUrl() 還原）
const b64 = h => Buffer.from(h.replace(/-/g, ''), 'hex').toString('base64url');
// 蘋果的圖：路徑裡的前三段是檔名 uuid 的開頭，省掉；沒有 uuid 的舊式路徑原樣放
const apple = p => { const r = /^(Music|Features|Video|Podcasts)(\d*)\/v4\/..\/..\/..\/([0-9a-f-]{36})\/(.+)$/.exec(p); return r && r[1] === 'Music' ? 'a' + r[2] + '.' + b64(r[3]) + '.' + r[4] : 'A' + p; };
function short(u, caa) {
  let r; if (!u) return '';
  if ((r = /^https:\/\/i\.scdn\.co\/image\/ab67616d0000b273([0-9a-f]{24})$/.exec(u))) return 's' + b64(r[1]);
  if ((r = /mzstatic\.com\/image\/thumb\/(.+)\/[^/]+$/.exec(u))) return apple(r[1]);
  if ((r = /^https?:\/\/f4\.bcbits\.com\/img\/(a\d+)_\d+\.(?:jpg|png)/.exec(u))) return 'b' + r[1].slice(1);
  if ((r = /^https?:\/\/coverartarchive\.org\/(release(?:-group)?)\/([0-9a-f-]{36})\/front/.exec(u))) { const v = caa?.[r[1] + '/' + r[2]]; if (v) { const [id, no] = v.split('/'); return 'x' + b64(id) + (+no).toString(36); } return (r[1] === 'release' ? 'r' : 'g') + b64(r[2]); }
  if ((r = /^https?:\/\/coverartarchive\.org\/release\/([0-9a-f-]{36})\/(\d+)/.exec(u))) return 'x' + b64(r[1]) + (+r[2]).toString(36);
  if ((r = /\/mbid-([0-9a-f-]{36})-(\d+)/.exec(u)) && /archive\.org/.test(u)) return 'x' + b64(r[1]) + (+r[2]).toString(36);
  return 'u' + u;
}

// ── 挑那一句 ──（寬度單位＝字級，俐方體 12 px 的字寬；畫面上最多兩行，每行約 21 個全形字）
const ADV = {}, MAX = 42; for (const [v, s] of [[0, '\u0300\u0302\u0304\u0306\u030b\u030c\u030d\u0358'], [.25, '¦‘’•'], [.333, " !',.:;I`ijl¡¹ÌÍÎìíîï˙′₁"], [.417, 'rt°²³Ï“”⁰⁴⁵⁶⁷⁸⁹₀₂₃₄₅₆₇₈₉'], [.5, '"()*1[]^abcdefghknopqsuvxyz|\u00a0¸¿ßàáâãäåçèéêëðñòóôõöøùúûüýþÿńōŏőǒ⁺ⁿ'], [.583, '#$&-023456789=?BCEFJKLPRSXZ_~¢ªµ·ºÇÈÉÊËÞ″'], [.667, '%+/<>@ADGHNOQTUVY\\m{}£¤¥¯±ÀÁÂÃÄÅÑÒÓÔÕÖ×ÙÚÛÜÝŃŌŎŐǑḿ–€−'], [.75, '¬¼½¾ÆÐ'], [.833, 'MWw«»Øæ÷œ'], [.917, '©®Œ']]) for (const c of s) ADV[c] = v;
const wid = s => { let n = 0; for (const c of s) n += ADV[c] ?? 1.083; return n; };
const pair = s => [['《', '》'], ['〈', '〉'], ['「', '」'], ['『', '』'], ['（', '）'], ['(', ')']].every(([a, b]) => s.split(a).length === s.split(b).length);
const GOOD = /卻|只有|只錄|只花|沒人|沒有人|不肯|不准|拒絕|自己|第一次|偷偷|被抓|被關|結果|居然|原本|原來|後來|直到|才發現|才肯|一個人|一次錄|當天|半夜|凌晨|監獄|教堂|家裡|家中|臥室|廚房|地下室|車庫|浴室|穀倉|森林|海邊|沙漠|過世|去世|離婚|分手|失戀|車禍|失明|中風|戒|毒|酒|吵|打架|解散|退出|最後一|禁|燒|丟|撿|借來|壞掉|故障|意外|誤|騙|逃|流亡|戰爭|罷工|停電|關門|破產|賣不|沒賣|退貨|錯|笑|哭|夢|鬼|貓|狗|雨|火車|電話|信/;
const DULL = /常被列|列為|被視為|最重要|史上|榜|銷量|售出|賣出|葛萊美|入選|獲選|得獎|獎|名單|選為|評為|評選|冠軍|亞軍|白金|金唱片|登記表|編號|重發|再版|CD 版|公分/, PLAIN = /^《[^》]+》(?:是|為|收錄)/, HANG = /^(?:其中|另|此外|這|它|而|也|同|並|前者|後者|兩|第二面|B 面)/;
// 切句：書名號、引號裡的驚嘆號問號不算句尾；半形的也不算（P!nk、Impulse!、Al B. Sure!）
const sentences = t => { const O = '《〈「『（(', C = '》〉」』）)', out = []; let d = 0, k = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (O.includes(c)) d++; else if (C.includes(c)) d = Math.max(0, d - 1); else if (!d && /[。！？]/.test(c)) { let j = i + 1; while (j < t.length && /[。！？」』〉》”"）)]/.test(t[j])) j++; out.push(t.slice(k, j).trim()); k = j; i = j - 1; } } if (k < t.length) out.push(t.slice(k).trim()); return out.filter(Boolean); };
function autoHook(t) {
  const S = sentences(t), s0 = S[0], dull0 = PLAIN.test(s0) || (DULL.test(s0) && !GOOD.test(s0));
  if (!dull0) { if (wid(s0) < 11 && S[1] && wid(s0 + S[1]) <= MAX) return s0 + S[1]; if (wid(s0) <= MAX) return s0; }
  const C = []; S.forEach((s, i) => { if (i && HANG.test(s)) return; if (wid(s) <= MAX && wid(s) >= 11 && pair(s)) C.push({ s, i, cut: 0 });
    for (const m of s.matchAll(/[，；：]/g)) { const a = s.slice(0, m.index); if (wid(a) >= 12 && wid(a) <= MAX - 1 && pair(a)) C.push({ s: a + (m[0] === '；' ? '。' : '⋯'), i, cut: m[0] === '；' ? 0 : 1 }); }
    for (const part of s.split('；').slice(1)) { const a = part.replace(/^[，\s]+/, ''); if (HANG.test(a) || /^第/.test(a)) continue; if (wid(a) >= 12 && wid(a) <= MAX && pair(a)) C.push({ s: /[。！？]$/.test(a) ? a : a + '。', i, cut: 0 }); } });
  if (!C.length) { let k = s0.length; while (wid(s0.slice(0, k)) > MAX - 1.1) k--; return s0.slice(0, k).trim() + '⋯'; }
  const sc = c => (GOOD.test(c.s) ? 3 : 0) - (DULL.test(c.s) ? 4 : 0) - (PLAIN.test(c.s) ? 3.5 : 0) - c.cut * 1.6 - c.i * .45 + (c.i === 0 && !dull0 ? 1.6 : 0) + Math.min(2, wid(c.s) / 18) - ((c.s.match(/、/g) || []).length > 2 ? 1.5 : 0) - ((c.s.match(/〈/g) || []).length > 1 ? 1.5 : 0) - (/\d+ 分 ?\d*|首共|全長/.test(c.s) ? 1.2 : 0);
  return C.sort((a, b) => sc(b) - sc(a))[0].s;
}
const st = { apple: 0, site: 0, slow: 0, none: 0, hook: 0, pick: 0, auto: 0, gone: 0 };
function hook(t, s) {
  t = t.replace(/\s+/g, ' ').trim(); s = s?.trim(); const i = s ? t.indexOf(s) : -1; if (s && i < 0) st.gone++;   // 介紹改寫過，挑的那句不在了：照規則挑
  if (i >= 0) { st.pick++; if (/[。！？!?」』）)]$/.test(s)) return s; const nx = t.slice(i + s.length).trim()[0] || ''; if (/[。！？!?]/.test(nx)) return s + nx; if (nx === '；') return s + '。'; return s.replace(/[，：、；]$/, '') + '⋯'; }
  const S = sentences(t), s0 = S[0]; if (wid(s0) <= MAX && !PLAIN.test(s0)) return wid(s0) < 11 && S[1] && wid(s0 + S[1]) <= MAX ? s0 + S[1] : s0;
  st.auto++; return autoHook(t);
}

if (step === 'diff-jobs') {   // 站上封面走慢的來源、又有 Apple 縮圖可換的：先比是不是同一張圖
  const rec = rd(W('rec.json')), art = rd(W('art.json')), of = audioMap(), J = [];
  for (const r of seed) { const u = rec.live[idOf(r[0], r[1])] || '', v = of(r), a = v && art[String(v[1])], s = short(u, rec.caa); if (!u || !a || !/^[xrgu]/.test(s)) continue; const id = s[0] === 'x' ? Buffer.from(s.slice(1, 23), 'base64url').toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : ''; J.push([key(r), `https://is1-ssl.mzstatic.com/image/thumb/${a}/100x100bb.jpg`, id ? `https://archive.org/download/mbid-${id}/mbid-${id}-${parseInt(s.slice(23), 36)}_thumb250.jpg` : u]); }
  keep('diff-jobs.json', J); console.log('要比', J.length);
}
if (step === 'pack') {
  const rec = rd(W('rec.json')), art = rd(W('art.json'), {}), diff = rd(W('diff.json'), {}), picks = rd(path.join(HERE, 'fly-hooks.json'), {}), siteOnly = rd(path.join(HERE, 'fly-site-cover.json'), {}), of = audioMap(), o = {}, out = path.join(HERE, 'fly-record.json');
  for (const r of seed) {
    const id = idOf(r[0], r[1]), h = key(r), site = short(rec.live[id] || '', rec.caa), v = of(r), a = v && art[String(v[1])]; let c = site;
    if (/^[xrgu]/.test(site) || !site) { if (a && diff[h] !== 1 && !siteOnly[h]) { c = apple(a); st.apple++; } else if (site) st[site[0] === 'x' ? 'site' : 'slow']++; } else st.site++;
    if (!c) st.none++; const t = rec.desc[id]?.slice(1).replace(/\s+/g, ' ').trim() || '', d = t ? hook(t, picks[h]) : ''; if (d) st.hook++; o[h] = [c, d];
    if (d.endsWith('⋯')) { const x = d.slice(0, -1), nx = t[t.indexOf(x) + x.length]; if (nx && !/[，：、；—。！？「（(〈《 ]/.test(nx)) { st.torn = (st.torn || 0) + 1; console.log('切在詞中間：', h, id, d); } }
  }
  fs.writeFileSync(out, '{\n' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(o[k])).join(',\n') + '\n}\n'); console.log(st, (fs.statSync(out).size / 1048576).toFixed(2) + ' MB');
}

#!/usr/bin/env node
// 一般卡簡介輕修線（desc-polish-20261201，批名 pl-NNN）的每批工具。repo 根執行。改自 desc-severe-20261117/tools/sd.mjs。
//   node …/pl.mjs cut                 從 retriage.json 取 polish 切批 → batches.json（只在建線時跑一次；已存在就不覆寫）
//   node …/pl.mjs cards  pl-001       讀 KV 現行簡介（desc2 ?? desc4）產卡單 → desc-tools/batches/cards/pl-001-cards.json
//   node …/pl.mjs before pl-001       存 KV 舊值 kv-before-pl-001.json（desc2＋desc4）
//   node …/pl.mjs qa     pl-001       機器 QA：字數、簡體、半形標點、雜項、鉤子、前四字互異、新增事實疑點（數字／原文詞不在舊稿）
//   node …/pl.mjs diff   pl-001       逐張印舊稿／新稿給主線審（--only=key1,key2 可篩）
//   node …/pl.mjs bulk   pl-001       產 publish-stage/kv-pl-001-<stamp>.json（只放有改動的卡；desc2 一律、原有 desc4 或 CJK 也寫 desc4）
//   node …/pl.mjs verify pl-001       bulk get 逐字回讀
//   node …/pl.mjs manifest pl-001 [--write]  同步 onboarding manifest 的 description.text
import fs from 'node:fs';
const [cmd, batch, ...rest] = process.argv.slice(2);
const DIR = 'batch-progress/desc-polish-20261201';
const ACC = '3a23f905e8f31d91c85050f2ed304321', NS = '5f65e74b17d644b68a3f542b08a5c105';
const STAMP = '20261201';
const PER = 50;
const cjk = v => /[぀-ヿ㐀-鿿豈-﫿가-힯]/.test(String(v || ''));
const OUTDIR = 'desc-tools/batches/output', CARDDIR = 'desc-tools/batches/cards';
const parse = v => { if (v == null) return null; try { return JSON.parse(v).desc ?? null } catch { return v } };
async function bulkGet(ks) {
  const vals = {};
  for (let i = 0; i < ks.length; i += 90) {
    let j; for (let t = 0; t < 4; t++) { try { j = await (await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/bulk/get`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: ks.slice(i, i + 90) }) })).json(); if (j.success) break } catch {} await new Promise(s => setTimeout(s, 3000)) }
    if (!j?.success) throw new Error(JSON.stringify(j?.errors));
    Object.assign(vals, j.result.values);
  }
  return vals;
}

if (cmd === 'cut') {
  const f = `${DIR}/batches.json`;
  if (fs.existsSync(f) && !rest.includes('--force')) { console.log('batches.json 已存在，不覆寫（--force 才重切）'); process.exit(0); }
  const seed = JSON.parse(fs.readFileSync('seed_cards.json', 'utf8'));
  const inSeed = new Map(seed.map(r => [`${r[0].toLowerCase()}|${r[1].toLowerCase()}`, r]));
  const rows = JSON.parse(fs.readFileSync('batch-progress/desc-retriage-20261118/retriage.json', 'utf8')).filter(r => r.grade === 'polish');
  const gone = rows.filter(r => !inSeed.has(r.k) || inSeed.get(r.k)[8]);
  const ok = rows.filter(r => inSeed.has(r.k) && !inSeed.get(r.k)[8]);
  const tierOf = r => { const c = cjk(r.artist) || cjk(r.album), hi = (r.classic || 0) >= 4; return c && hi ? 0 : hi ? 1 : c ? 2 : 3; };
  ok.sort((a, b) => tierOf(a) - tierOf(b) || a.artist.localeCompare(b.artist, 'en') || (a.year || 0) - (b.year || 0) || a.album.localeCompare(b.album, 'en'));
  const plan = {}, table = [];
  for (let i = 0; i < ok.length; i += PER) {
    const part = ok.slice(i, i + PER), name = 'pl-' + String(i / PER + 1).padStart(3, '0');
    plan[name] = part.map(r => r.k);
    const tiers = [...new Set(part.map(tierOf))].map(t => ['CJK＋經典≥4', '經典≥4', 'CJK', '其餘'][t]).join('＋');
    table.push(`| ${name} | ${tiers}（${part[0].artist} … ${part.at(-1).artist}） | ${part.length} | | 待做 |`);
  }
  fs.writeFileSync(f, JSON.stringify(plan, null, 1));
  fs.writeFileSync(`${DIR}/batch-table.md`, table.join('\n') + '\n');
  console.log(`polish ${rows.length}，不在 seed 或已帶 tier ${gone.length}：${gone.map(r => r.k).join('、')}`);
  console.log(`切 ${Object.keys(plan).length} 批 → ${f}；各層張數`, [0, 1, 2, 3].map(t => ok.filter(r => tierOf(r) === t).length));
  process.exit(0);
}

const plan = JSON.parse(fs.readFileSync(`${DIR}/batches.json`, 'utf8'));
const keys = plan[batch];
if (!keys) throw new Error('沒有這一批：' + batch);
const tri = new Map(JSON.parse(fs.readFileSync('batch-progress/desc-retriage-20261118/retriage.json', 'utf8')).map(c => [c.k, c]));
const seed = new Map(JSON.parse(fs.readFileSync('seed_cards.json', 'utf8')).map(r => [`${r[0].toLowerCase()}|${r[1].toLowerCase()}`, r]));
const CODE = { 1: '雜項開頭', 2: '第二句沒講是什麼', 4: '雜項（發行日／錄音室／銷量等）可刪', 5: '做作修辭', 6: '沒出處的封號', 8: '主體偏離專輯（廠牌／人員／單曲）', 9: '超過 240 字' };
const cardsFile = `${CARDDIR}/${batch}-cards.json`;
const cards = () => new Map(JSON.parse(fs.readFileSync(cardsFile, 'utf8')).map(c => [c.key, c]));
const outFiles = () => fs.readdirSync(OUTDIR).filter(f => new RegExp('^' + batch + '-out-\\d+\\.json$').test(f));
const allOut = () => outFiles().flatMap(f => JSON.parse(fs.readFileSync(OUTDIR + '/' + f, 'utf8')));
// 上線列：有 desc、非 hold、且與現行稿不同
const outRows = () => { const c = cards(); return allOut().filter(r => !r.hold && r.desc && c.get(r.key) && r.desc !== c.get(r.key).currentDesc); };

if (cmd === 'cards') {
  const v = await bulkGet(keys.flatMap(k => ['desc2:' + k, 'desc4:' + k]));
  const out = keys.map(k => { const t = tri.get(k) || {}, s = seed.get(k) || [];
    const d2 = parse(v['desc2:' + k]), d4 = parse(v['desc4:' + k]);
    return { key: k, artist: s[0] ?? t.artist, album: s[1] ?? t.album, year: s[6] ?? t.year, classic: t.classic, genres: s[5] || [],
      currentDesc: d2 ?? d4, chars: [...(d2 ?? d4 ?? '')].length,
      retriage: `codes ${JSON.stringify(t.codes || [])}（${(t.codes || []).map(x => CODE[x] || x).join('；')}）｜${t.why || ''}` }; });
  const miss = out.filter(c => !c.currentDesc); if (miss.length) console.log('KV 無現行簡介：', miss.map(c => c.key));
  fs.writeFileSync(cardsFile, JSON.stringify(out, null, 1));
  console.log(`卡單 ${out.length} 張 → ${cardsFile}`);
}
if (cmd === 'before') {
  const ks = keys.flatMap(k => ['desc2:' + k, 'desc4:' + k]);
  const v = await bulkGet(ks); const out = ks.map(k => ({ key: k, value: v[k] ?? null }));
  fs.writeFileSync(`${DIR}/kv-before-${batch}.json`, JSON.stringify(out, null, 1));
  // 防撞：卡單抓的現行稿若已被別線改掉，警告（不要蓋掉別人的新稿）
  const c = cards(); let drift = 0;
  for (const k of keys) { const now = parse(v['desc2:' + k]) ?? parse(v['desc4:' + k]); if (c.get(k) && now !== c.get(k).currentDesc) { console.log('⚠ 現行稿已變動', k); drift++; } }
  console.log(`舊值 ${out.length} 鍵（非 null ${out.filter(x => x.value != null).length}）→ ${DIR}/kv-before-${batch}.json；變動 ${drift}`);
}
if (cmd === 'qa') {
  const { execFileSync } = await import('node:child_process');
  const c = cards(); const all = allOut(); const have = new Set(all.map(r => r.key)); let bad = 0;
  for (const k of keys) if (!have.has(k)) { console.log('缺稿', k); bad++; }
  const simp = /[们这来说过时国际开关见证华语电视习动员双专辑签约终选价观论坛对从会众组织实现发达经济应该请问题让边书买卖东车马鸟鱼龙凤丰艺术录历纪乐为无与软权变现类点热战强气长闻队]/;
  const w = t => [...t].reduce((a, ch) => a + (/[\x00-\x7F]/.test(ch) ? 0.5 : 1), 0);
  const ban = /傑作|必聽|里程碑|獨樹一格|融合多種元素|具有代表性|層次豐富|你|我/;
  const miscHook = /軌|曲長|盤號|目錄號|品番|封套|封面|版本|再版|復刻|重發|曲名|A 面|B 面|\d+:\d\d|分鐘|發行|廠牌|唱片公司|錄音室/;
  const head4 = new Map(); let same = 0;
  for (const r of all) {
    const cur = c.get(r.key)?.currentDesc || ''; if (r.hold || !r.desc) { console.log(r.key, '｜留置', r.why || ''); continue; }
    if (r.desc === cur) { same++; continue; }
    const d = r.desc, n = [...d].length, n0 = [...cur].length, p = [], soft = [];
    if (n > 240 || n < 150) p.push('字數 ' + n); else if (n < 180) soft.push('短 ' + n + '（原 ' + n0 + '）'); // 刪雜項後 150–179 可接受（rulings 建線段）
    if (simp.test(d)) p.push('簡體? ' + d.match(simp)[0]);
    if (/[一-鿿][,;:?!]|[,;:?!][一-鿿]|\([一-鿿]|[一-鿿]\)/.test(d)) p.push('半形標點');
    if (/\b\d{1,2}:\d\d\b/.test(d)) p.push('曲長');
    if (/第\s?[一二三四五六七八九十\d]+\s?軌|軌數|\d+\s?軌/.test(d)) p.push('軌序／軌數');
    if (/[A-D]\s?面|Side\s?[A-D12]/.test(d)) soft.push('A／B 面?');
    if (/盤號|目錄號|編號|款號|品番|catalog/i.test(d)) p.push('盤號');
    if (/\d{4}\s?年\s?\d{1,2}\s?月\s?\d{1,2}\s?日/.test(d)) p.push('發行日到日');
    if (/不只[^。]*而是|不僅[^。]*而是/.test(d)) p.push('不只…而是');
    if (/？/.test(d.replace(/^[^。！？]*[。！？]/, ''))) p.push('正文設問');
    if (/告示牌|Billboard|排行榜|榜第|最高第|萬張|銷量|白金|金唱片/.test(d)) soft.push('榜位／銷量? ' + d.match(/告示牌|Billboard|排行榜|榜第|最高第|萬張|銷量|白金|金唱片/)[0]);
    if (/錄音室|Studio/.test(d)) soft.push('錄音室?');
    if (!d.includes('《')) soft.push('無《》');
    // 新增事實疑點：新稿的數字與原文詞（≥3 字母）在舊稿找不到
    const toks = s => new Set((s.match(/\d+|[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.-]{2,}/g) || []).map(x => x.toLowerCase().replace(/[.’']$/, '')));
    const ca = c.get(r.key); const old = toks(cur + ' ' + ca.artist + ' ' + ca.album), oldLow = (cur + ' ' + ca.artist + ' ' + ca.album).toLowerCase(); const nw = [...toks(d)].filter(x => !old.has(x) && !oldLow.includes(x));
    if (nw.length) p.push('新詞／數字不在舊稿：' + nw.join(' '));
    const m = d.match(/^[^。！？]*[。！？]/); const h = m ? m[0] : '';
    if (!h) p.push('找不到鉤子句'); else {
      if (w(h) > 50) p.push('鉤子加權 ' + w(h));
      if (/^這張專輯/.test(h)) p.push('這張專輯開頭');
      if (ban.test(h)) p.push('鉤子禁詞 ' + h.match(ban)[0]);
      if (miscHook.test(h)) soft.push('鉤子雜項? ' + h.match(miscHook)[0]);
      if (/^[「『].*[」』][。！？]$/.test(h)) p.push('引號整句');
      if (/？$/.test(h)) soft.push('設問鉤子');
    }
    const f4 = [...(h || d).replace(/\s/g, '')].slice(0, 4).join(''); (head4.get(f4) || head4.set(f4, []).get(f4)).push(r.key);
    if (p.length || soft.length) console.log(r.key, `｜${n0}→${n}｜`, [...p, ...soft.map(x => '（' + x + '）')].join('、'));
    if (p.length) bad++;
  }
  for (const [f4, ks] of head4) if (ks.length > 1) { console.log('前四字撞', f4, ks.join(' ／ ')); bad++; }
  console.log(`QA ${all.length} 張（未改 ${same}），硬傷 ${bad}`);
  for (const f of outFiles()) console.log('fix-spacing', f, execFileSync('node', ['desc-tools/fix-spacing.mjs', OUTDIR + '/' + f]).toString().trim().split('\n').slice(-3).join(' / '));
}
if (cmd === 'diff') {
  const only = (rest.find(x => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
  const c = cards(); const o = new Map(allOut().map(r => [r.key, r]));
  keys.forEach((k, i) => { if (only.length && !only.includes(k)) return; const a = c.get(k), r = o.get(k);
    console.log(`\n#${i + 1} ${k}｜${a.retriage}\n舊(${a.chars})：${a.currentDesc}\n新(${r?.desc ? [...r.desc].length : '-'})：${r?.hold ? '【留置】' + (r.why || '') : r?.desc === a.currentDesc ? '【未改】' : r?.desc}`); });
}
if (cmd === 'bulk') {
  const before = new Map(JSON.parse(fs.readFileSync(`${DIR}/kv-before-${batch}.json`, 'utf8')).map(x => [x.key, x.value]));
  const c = cards(); const rows = new Map(outRows().map(r => [r.key, r]));
  const puts = [];
  for (const k of keys) {
    const r = rows.get(k); if (!r) continue;
    const now = parse(before.get('desc2:' + k)) ?? parse(before.get('desc4:' + k));
    if (now !== c.get(k).currentDesc) { console.log('⚠ 現行稿已被別線改過，跳過', k); continue; }
    const value = JSON.stringify({ desc: r.desc });
    puts.push({ key: 'desc2:' + k, value });
    if (before.get('desc4:' + k) != null || cjk(c.get(k).artist) || cjk(c.get(k).album)) puts.push({ key: 'desc4:' + k, value });
  }
  const f = `publish-stage/kv-${batch}-${STAMP}.json`; fs.mkdirSync('publish-stage', { recursive: true });
  fs.writeFileSync(f, JSON.stringify(puts)); console.log(`${puts.length} 鍵（${rows.size} 張改動）→ ${f}`);
}
if (cmd === 'verify') {
  const puts = JSON.parse(fs.readFileSync(`publish-stage/kv-${batch}-${STAMP}.json`, 'utf8'));
  const v = await bulkGet(puts.map(p => p.key)); let ok = 0;
  for (const p of puts) { if (parse(v[p.key]) === JSON.parse(p.value).desc) ok++; else console.log('不符', p.key); }
  console.log(`回讀 ${ok}/${puts.length} 一致`);
}
if (cmd === 'manifest') {
  const write = rest.includes('--write');
  const rows = new Map(outRows().map(r => [r.key, r]));
  const files = fs.readdirSync('.').filter(f => /^onboarding-manifest-.*\.json$/.test(f));
  let hits = 0;
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8'); const m = JSON.parse(raw); let ch = 0;
    for (const a of m.albums || []) {
      const k = `${String(a.artist || '').trim().toLowerCase()}|${String(a.album || '').trim().toLowerCase()}`;
      const r = rows.get(k);
      if (r && a.description && typeof a.description === 'object' && a.description.text !== r.desc) { a.description.text = r.desc; ch++; }
    }
    if (ch) { hits += ch; console.log(f, ch); if (write) fs.writeFileSync(f, JSON.stringify(m, null, raw.includes('\n  "') ? 2 : raw.includes('\n "') ? 1 : 0) + (raw.endsWith('\n') ? '\n' : '')); }
  }
  console.log(`manifest 需同步 ${hits} 處${write ? '（已寫）' : '（乾跑）'}`);
}

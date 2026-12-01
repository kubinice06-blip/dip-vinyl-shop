#!/usr/bin/env node
// 一般卡簡介 rewrite 線的每批工具（repo 根執行；改自 desc-severe-20261117/tools/sd.mjs）。
//   node …/rw.mjs cards  rw-001          產卡單（現行簡介取 KV desc2 即時值，附 11-18 重判理由）→ desc-tools/batches/cards/rw-001-cards.json
//   node …/rw.mjs before rw-001          讀 KV 現值存 kv-before-rw-001.json（desc2＋desc4）
//   node …/rw.mjs qa     rw-001          機器 QA：字數 180–240（薄寫下限 150）、簡體、半形標點、軌序／曲長／盤號、鉤子（加權 ≤50、前四字互異、禁詞、雜項）、fix-spacing
//   node …/rw.mjs bulk   rw-001          產 publish-stage/kv-rw-001-<stamp>.json（desc2 一律；原有 desc4 或 CJK 卡也寫 desc4）
//   node …/rw.mjs verify rw-001          bulk get 逐字回讀
//   node …/rw.mjs manifest rw-001 [--write]  同步 onboarding manifest 的 description.text
import fs from 'node:fs';
const [cmd, batch, ...rest] = process.argv.slice(2);
const DIR = 'batch-progress/desc-rewrite-20261201';
const ACC = '3a23f905e8f31d91c85050f2ed304321', NS = '5f65e74b17d644b68a3f542b08a5c105';
const STAMP = '20261201';
const cjk = v => /[぀-ヿ㐀-鿿豈-﫿가-힯]/.test(String(v || ''));
const plan = JSON.parse(fs.readFileSync(`${DIR}/batches.json`, 'utf8'));
const keys = plan[batch];
if (!keys) throw new Error('沒有這一批：' + batch);
const OUTDIR = 'desc-tools/batches/output';
const inRows = new Map(JSON.parse(fs.readFileSync(`${DIR}/rewrite-descs.json`, 'utf8')).map(c => [c.k, c]));
const seed = new Map(JSON.parse(fs.readFileSync('seed_cards.json', 'utf8')).map(r => [`${r[0].toLowerCase()}|${r[1].toLowerCase()}`, r]));
async function bulkGet(ks) {
  const vals = {};
  for (let i = 0; i < ks.length; i += 90) {
    const j = await (await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/bulk/get`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: ks.slice(i, i + 90) }) })).json();
    if (!j.success) throw new Error(JSON.stringify(j.errors));
    Object.assign(vals, j.result.values);
  }
  return vals;
}
const outRows = () => fs.readdirSync(OUTDIR).filter(f => new RegExp('^' + batch + '-out-\\d+\\.json$').test(f))
  .flatMap(f => JSON.parse(fs.readFileSync(OUTDIR + '/' + f, 'utf8')))
  .filter(r => !r.hold && r.desc); // 寫作層回報的留置列（hold:true、desc 空）不進 QA／KV／manifest
const parse = v => { if (v == null) return null; try { return JSON.parse(v).desc ?? null } catch { return v } };

if (cmd === 'cards') {
  const v = await bulkGet(keys.map(k => 'desc2:' + k));
  let changed = 0;
  const cards = keys.map(k => { const c = inRows.get(k), s = seed.get(k) || [];
    const live = parse(v['desc2:' + k]); if (live && live !== c.desc) changed++;
    return { key: k, artist: c.artist, album: c.album, year: c.year, classic: c.classic, genres: s[5] || [], currentDesc: live || c.desc,
      triageReason: `${c.grade} ${JSON.stringify(c.codes || [])} ${c.why || ''}` }; });
  fs.writeFileSync(`desc-tools/batches/cards/${batch}-cards.json`, JSON.stringify(cards, null, 1));
  console.log(`卡單 ${cards.length} 張 → desc-tools/batches/cards/${batch}-cards.json（KV 現行稿與 11-18 快照不同 ${changed} 張）`);
}
if (cmd === 'before') {
  const ks = keys.flatMap(k => ['desc2:' + k, 'desc4:' + k]);
  const v = await bulkGet(ks); const out = ks.map(k => ({ key: k, value: v[k] ?? null }));
  fs.writeFileSync(`${DIR}/kv-before-${batch}.json`, JSON.stringify(out, null, 1));
  console.log(`舊值 ${out.length} 鍵（非 null ${out.filter(x => x.value != null).length}）→ ${DIR}/kv-before-${batch}.json`);
}
if (cmd === 'qa') {
  const { execFileSync } = await import('node:child_process');
  const rows = outRows(); const have = new Set(rows.map(r => r.key)); let bad = 0;
  for (const k of keys) if (!have.has(k)) { console.log('缺稿', k); bad++; }
  const simp = /[们这来说过时国际开关见证华语电视习动员双专辑签约终选价观论坛对从会众组织实现发达经济应该请问题让边书买卖东车马鸟鱼龙凤丰艺术录历纪乐为无与软权变现类点热战强气长闻队]/; // 取自 desc-tools/qa-batch.mjs SIMP
  for (const r of rows) {
    const d = r.desc, n = [...d].length, p = [];
    if (n < 150 || n > 240) p.push('字數 ' + n); else if (n < 180) p.push('薄寫 ' + n);
    if (simp.test(d)) p.push('簡體? ' + d.match(simp)[0]);
    if (/[一-鿿][,;:?!]|[,;:?!][一-鿿]|\([一-鿿]|[一-鿿]\)/.test(d)) p.push('半形標點');
    if (/\b\d{1,2}:\d\d\b/.test(d)) p.push('曲長');
    if (/第\s?[一二三四五六七八九十\d]+\s?軌|[A-D]\s?面|Side\s?[A-D12]|軌數|\d+\s?軌/.test(d)) p.push('軌序／軌數');
    if (/盤號|目錄號|編號|款號|品番|catalog/i.test(d)) p.push('盤號');
    if (!d.includes('《')) p.push('無《》');
    if (p.length) { console.log(r.key, '｜', p.join('、')); if (p.some(x => !x.startsWith('薄寫'))) bad++; }
  }
  // 鉤子檢查：第一句＝鉤子（hook-base「對每張」第 2 點＋general-desc-base 第三節）
  const w = t => [...t].reduce((a, ch) => a + (/[\x00-\x7F]/.test(ch) ? 0.5 : 1), 0);
  const ban = /傑作|必聽|里程碑|獨樹一格|融合多種元素|具有代表性|層次豐富|你|我/;
  const misc = /軌|曲長|盤號|目錄號|品番|封套|封面|版本|再版|復刻|重發|曲名|A 面|B 面|\d+:\d\d|分鐘/;
  const head4 = new Map();
  for (const r of rows) {
    const m = r.desc.match(/^[^。！？]*[。！？]/); const h = m ? m[0] : ''; const p = [];
    if (!h) p.push('找不到鉤子句'); else {
      if (w(h) > 50) p.push('鉤子加權 ' + w(h));
      if (/^這張專輯/.test(h)) p.push('這張專輯開頭');
      if (ban.test(h)) p.push('鉤子禁詞 ' + h.match(ban)[0]);
      if (misc.test(h)) p.push('鉤子雜項? ' + h.match(misc)[0]);
      if (/^[「『].*[」』][。！？]$/.test(h)) p.push('引號整句');
      const f4 = [...h.replace(/\s/g, '')].slice(0, 4).join(''); (head4.get(f4) || head4.set(f4, []).get(f4)).push(r.key);
    }
    if (p.length) { console.log(r.key, '｜鉤子｜', p.join('、')); bad++; }
  }
  for (const [f4, ks] of head4) if (ks.length > 1) { console.log('前四字撞', f4, ks.join(' ／ ')); bad++; }
  console.log(`QA ${rows.length} 張，有問題 ${bad}`);
  for (const f of fs.readdirSync(OUTDIR).filter(f => new RegExp('^' + batch + '-out-\\d+\\.json$').test(f)))
    console.log('fix-spacing', f, execFileSync('node', ['desc-tools/fix-spacing.mjs', OUTDIR + '/' + f]).toString().trim().split('\n').slice(-3).join(' / '));
}
if (cmd === 'bulk') {
  const before = new Map(JSON.parse(fs.readFileSync(`${DIR}/kv-before-${batch}.json`, 'utf8')).map(x => [x.key, x.value]));
  const rows = new Map(outRows().map(r => [r.key, r]));
  const puts = [];
  for (const k of keys) {
    const r = rows.get(k); if (!r) { console.log('缺稿', k); continue; }
    const c = inRows.get(k); const value = JSON.stringify({ desc: r.desc });
    puts.push({ key: 'desc2:' + k, value });
    if (before.get('desc4:' + k) != null || cjk(c.artist) || cjk(c.album)) puts.push({ key: 'desc4:' + k, value });
  }
  const f = `publish-stage/kv-${batch}-${STAMP}.json`; fs.mkdirSync('publish-stage', { recursive: true });
  fs.writeFileSync(f, JSON.stringify(puts)); console.log(`${puts.length} 鍵（${rows.size} 張）→ ${f}`);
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

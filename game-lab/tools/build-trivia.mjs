// build-trivia.mjs：熟客講唱片冷知識的資料檔 game-lab/trivia.json（v6 第 4 段；店主 11-28 第 4 條「目前都沒有遇到熟客講唱片冷知識」；設計 scratchpad v6/s4/design.md A-3）。
//
//   node game-lab/tools/build-trivia.mjs --from <查核完的 final.json>   # 產生 game-lab/trivia.json（再跑一次 --check）
//   node game-lab/tools/build-trivia.mjs --check                        # 只檢查 game-lab/trivia.json；有問題 exit 1（lint-copy 也會叫 triviaProblems）
//
// 來源：只准 desc-tools/batches/research/*.json 已查證的研究筆記（每筆 {key, facts:[{f|text, src}]}）；摘句兩棒寫成 1–2 泡、查核棒逐條對過原文（scratchpad v6/s4/lore/verify.md）。
//   final.json 的形狀：{ cards: { <卡 id>: [ { t:[泡…], src, ref:'檔#筆#條'|[…], orig } ] }, skip, dropped, fixed }；trivia.json 不帶 orig（--check 照 ref 回研究筆記讀原文）。
//
// trivia.json 形狀：{ v:1, n:<卡數>, src:{ built:'YYYY-MM-DD', research:'desc-tools/batches/research' }, c:{ <卡 id>: [ { t:['泡 1','泡 2'], src:'https://…', ref:'c76-a.json#2#5' } ] } }
//   條目 id＝'卡 id#陣列索引'（存檔 save.regulars.tv.said 記這個）
//
// 檢查（triviaProblems）：
//   1. 形狀、大小 ≤160 KB、每張 1–2 條、每條 1–2 泡、每泡 ≤28 字（[...s].length）、沒有破折號／波浪號、禁用字（lint-copy FORBID＋支語延伸表；「磁帶」「打造」台灣通用、「島唄」是曲名，查核棒裁定照留）；
//   2. 防編造：每泡裡的數字串、拉丁字、〈〉《》「」『』（）裡的字，都要是 ref 那條事實原文的子字串（大小寫照原文）；
//   3. ref 指到的檔、筆、條存在；那筆的鍵正規化後＝卡 id；那條沒有 uncertain 之類的旗標；src＝那條事實的 src；
//   4. 卡 id 在 C.cards。
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const LAB = path.resolve(HERE, '..');
const ROOT = path.resolve(LAB, '..');
const RES = path.join(ROOT, 'desc-tools', 'batches', 'research');
const OUT = path.join(LAB, 'trivia.json');
const require = createRequire(import.meta.url);

export const MAX_BYTES = 160 * 1024;
export const MAX_BUB = 28;
const FORBID = ['——', '櫃台', '遺物', '卡片資訊', '派對', '全場大合唱', '心聲', '反咬', '安可', '視頻', '質量', '信息', '網絡', '軟件', '默認', '用戶', '屏幕', '登錄', '鼠標', '硬盤', '打印', '緩存', '加載',
  '樂隊', '音頻', '採樣', '數碼', '激光', '光盤', '錄像', '程序', '信號', '網上', '互聯網', '博客', '顏值', '接地氣', '反饋', '優化', '立馬', '靠譜', '給力', '搞定', '視屏', '碟片', '數字化', '盒帶',
  '出租車', '公交', '攝像', '屌', '高端', '大佬', '專業戶', '小伙', '小夥', '咱', '您', '啥', '倍兒', '這塊', '那塊'];
const DASH = /[—―–─‒﹘－~～]|--/;
const len = s => [...String(s)].length;

// 研究筆記的鍵 → 卡 id（同 s4/w/lore-cards.mjs 的正規化：去 descN: 前綴、NFKC、小寫、引號統一、「/」換「-」、空白收斂）
export function normKey(s) {
  s = String(s || '').replace(/^desc\d+:/, '').normalize('NFKC').toLowerCase();
  s = s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\//g, '-');
  return s.replace(/\s+/g, ' ').trim();
}
const fileCache = new Map();
function research(f) {
  if (!fileCache.has(f)) { let j = null; try { j = JSON.parse(fs.readFileSync(path.join(RES, f), 'utf8')); } catch (_) { j = null; } fileCache.set(f, j); }
  return fileCache.get(f);
}
// ref 'file#筆#條' → { entry, fact, text } | { error }
export function factOf(ref) {
  const m = /^([\w.-]+\.json)#(\d+)#(\d+)$/.exec(String(ref || ''));
  if (!m) return { error: 'ref 格式不對：' + ref };
  const J = research(m[1]);
  if (!Array.isArray(J)) return { error: 'ref 的檔不存在或不是陣列：' + m[1] };
  const entry = J[+m[2]]; if (!entry || !Array.isArray(entry.facts)) return { error: 'ref 的筆不存在：' + ref };
  const fact = entry.facts[+m[3]]; if (!fact || typeof fact !== 'object') return { error: 'ref 的條不存在：' + ref };
  const text = typeof fact.f === 'string' ? fact.f : typeof fact.text === 'string' ? fact.text : null;
  if (text == null) return { error: 'ref 那條沒有文字：' + ref };
  return { entry, fact, text };
}
const NUM = /\d+(?:[.,:]\d+)*/g;
const LAT = /[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ0-9'’.&\-]*/g;
const BR = /[〈《「『（(]([^〉》」』）)]+)[〉》」』）)]/g;
// 一泡的「事實字」：數字串、拉丁字、括號裡的字
export function factTokens(b) {
  const out = [];
  for (const m of String(b).matchAll(NUM)) out.push(['數字', m[0]]);
  for (const m of String(b).matchAll(LAT)) { const w = m[0].replace(/^[.'’-]+|[.'’-]+$/g, ''); if (w) out.push(['拉丁字', w]); }
  for (const m of String(b).matchAll(BR)) out.push(['括號裡', m[1]]);
  return out;
}

// json＝trivia.json 物件；C＝content（有 cards）。回傳問題字串陣列（空＝過）
export function triviaProblems(json, C, o = {}) {
  const P = [];
  const at = (id, k) => id + (k != null ? '#' + k : '');
  if (!json || typeof json !== 'object') return ['trivia.json 不是物件'];
  if (json.v !== 1) P.push('v 要是 1');
  const cards = json.c && typeof json.c === 'object' && !Array.isArray(json.c) ? json.c : null;
  if (!cards) return P.concat(['c 要是物件 { 卡 id: [條目…] }']);
  if (json.n !== Object.keys(cards).length) P.push('n（' + json.n + '）要＝卡數（' + Object.keys(cards).length + '）');
  if (!json.src || typeof json.src.built !== 'string' || json.src.research !== 'desc-tools/batches/research') P.push('src 要有 built（日期）與 research（desc-tools/batches/research）');
  const bytes = o.bytes != null ? o.bytes : Buffer.byteLength(JSON.stringify(json));
  if (bytes > MAX_BYTES) P.push('大小 ' + bytes + ' 位元組超過 ' + MAX_BYTES);
  const CC = C && C.cards ? C.cards : null;
  for (const id of Object.keys(cards)) {
    if (CC && !CC[id]) P.push(id + '：卡 id 不在 C.cards');
    const arr = cards[id];
    if (!Array.isArray(arr) || arr.length < 1 || arr.length > 2) { P.push(id + '：每張要 1–2 條'); continue; }
    arr.forEach((it, k) => {
      const w = at(id, k);
      if (!it || typeof it !== 'object') { P.push(w + '：條目不是物件'); return; }
      const extra = Object.keys(it).filter(x => x !== 't' && x !== 'src' && x !== 'ref');
      if (extra.length) P.push(w + '：多了欄位 ' + extra.join('、'));
      if (!Array.isArray(it.t) || it.t.length < 1 || it.t.length > 2 || it.t.some(b => typeof b !== 'string' || !b.trim())) { P.push(w + '：t 要 1–2 泡字串'); return; }
      if (typeof it.src !== 'string' || !/^https?:\/\//.test(it.src)) P.push(w + '：src 要是網址');
      const refs = Array.isArray(it.ref) ? it.ref : [it.ref];
      if (!refs.length || refs.some(r => typeof r !== 'string')) { P.push(w + '：ref 要是字串或字串陣列'); return; }
      const origs = [];
      for (const r of refs) {
        const F = factOf(r);
        if (F.error) { P.push(w + '：' + F.error); continue; }
        if (normKey(F.entry.key) !== normKey(id)) P.push(w + '：ref 那筆的鍵（' + F.entry.key + '）不是這張卡');
        const flags = Object.keys(F.fact).filter(x => x !== 'f' && x !== 'text' && x !== 'src' && x !== 'block');
        if (flags.length) P.push(w + '：ref 那條有旗標 ' + flags.join('、') + '（uncertain／single 之類的不收）');
        if (F.fact.src !== it.src) P.push(w + '：src 跟 ref 那條的 src 不一樣（' + F.fact.src + '）');
        origs.push(F.text);
      }
      const O = origs.join('\n');
      it.t.forEach(b => {
        if (len(b) > MAX_BUB) P.push(w + '：泡泡超過 ' + MAX_BUB + ' 字（' + len(b) + '）：' + b);
        if (DASH.test(b)) P.push(w + '：有破折號／波浪號：' + b);
        for (const f of FORBID) if (b.includes(f)) P.push(w + '：禁用字「' + f + '」：' + b);
        if (b.includes('唄') && !b.includes('島唄')) P.push(w + '：禁用字「唄」：' + b);
        if (O) for (const [kind, tok] of factTokens(b)) if (!O.includes(tok)) P.push(w + '：' + kind + '「' + tok + '」不在 ref 那條原文裡（防編造）：' + b);
      });
    });
  }
  return P;
}

// 產生：final.json → trivia.json（卡照 final.json 的順序；條目只留 t／src／ref）
export function buildFrom(final, built) {
  const c = {};
  for (const [id, arr] of Object.entries(final.cards || {})) {
    const items = (arr || []).map(it => ({ t: it.t.slice(), src: it.src, ref: Array.isArray(it.ref) ? it.ref.slice() : it.ref }));
    if (items.length) c[id] = items;
  }
  return { v: 1, n: Object.keys(c).length, src: { built, research: 'desc-tools/batches/research' }, c };
}

function main() {
  const args = process.argv.slice(2);
  const C = require(path.join(LAB, 'content.js'));
  const fi = args.indexOf('--from');
  if (fi >= 0) {
    const src = args[fi + 1];
    const final = JSON.parse(fs.readFileSync(src, 'utf8'));
    const day = new Date().toISOString().slice(0, 10);
    const J = buildFrom(final, day);
    fs.writeFileSync(OUT, JSON.stringify(J) + '\n');
    console.log('寫好 ' + path.relative(ROOT, OUT) + '：' + J.n + ' 張卡、' + Object.values(J.c).reduce((a, x) => a + x.length, 0) + ' 條、' +
      Object.values(J.c).reduce((a, x) => a + x.reduce((b, y) => b + y.t.length, 0), 0) + ' 泡、' + fs.statSync(OUT).size + ' 位元組');
  }
  let J = null;
  try { J = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { console.error('trivia.json 讀不到：' + e.message); process.exit(1); }
  const P = triviaProblems(J, C, { bytes: fs.statSync(OUT).size });
  if (P.length) { P.slice(0, 80).forEach(p => console.error('✗ ' + p)); console.error('trivia.json：' + P.length + ' 個問題'); process.exit(1); }
  console.log('trivia.json OK：' + J.n + ' 張卡、' + Object.values(J.c).reduce((a, x) => a + x.length, 0) + ' 條、' + fs.statSync(OUT).size + ' 位元組');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) main();

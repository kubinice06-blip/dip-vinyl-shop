// 試聽缺口卡的共用判定（12-23 10:28 UTC，漏洞稽核 state-map-only-unavailable-outside-gap-set）。
// 舊判定只認狀態檔的 "unavailable" 行（＋YT 固定卡沒有 runtime 條目），但地圖標 unavailable、狀態檔沒有行、
// runtime 也沒有條目的卡有 249 張：identify.mjs 只搜過一次，之後每條路（藝人目錄兩輪、羅馬拼音、網頁搜尋、Wikidata）
// 都不選它們，「沒試聽」數字也不算它們；前台對這種卡做一次即時 iTunes 搜尋，盤名要正規化後完全相同才放，
// 地圖建置時就是這個搜尋失敗（一半以上當時還撞到 403／429）。
// 改成依卡片現況判定：runtime 沒有條目、且
//   status   狀態檔是 unavailable（鍵把各種連字號折成 "-"：有兩行用 U+2010，前台對不到卡）
//   yt       YT 固定卡
//   override album_overrides 標 unavailable（coil|ans）
//   map      地圖條目不是 matched（unavailable／review）
// 不算缺口：狀態檔 disabled（店主關掉的）、自帶 m4a 的固定卡、runtime 已有條目。
// 不替這些卡新增狀態行：會關掉前台的即時搜尋（稽核反方的意見）；數字另列。
import fs from 'node:fs';
import path from 'node:path';

export const cardIdOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const fold = s => String(s).replace(/[\u2010-\u2015\u2212]/g, '-');

export function loadGapSet(D) {
  const ROOT = path.resolve(D, '..', '..');
  const status = fs.readFileSync(path.join(ROOT, 'card-preview-status.js'), 'utf8');
  const st = new Map();
  // 12-23："youtube"＝Apple 沒有、暫掛覆核過的 YouTube——對 Apple 管線仍是缺口（之後配上 Apple 就換回 Apple）；
  // 但轉成 youtube 前是 disabled 的（三盲鼠）仍算 disabled（原值在 yt-status-prev.json；程式碼審查 consumers-6）
  const ytPrev = fs.existsSync(D + 'yt-status-prev.json') ? JSON.parse(fs.readFileSync(D + 'yt-status-prev.json', 'utf8')) : {};
  for (const m of status.matchAll(/^\s*"(.*)": "(unavailable|disabled|youtube)"/gm)) {
    const id = JSON.parse('"' + m[1] + '"');
    st.set(fold(id), m[2] === 'youtube' ? (ytPrev[id] === 'disabled' ? 'disabled' : 'unavailable') : m[2]);
  }
  const runtime = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-runtime-v1.json'), 'utf8')).entries));
  const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
  const ov = fs.existsSync(D + 'overrides.json') ? JSON.parse(fs.readFileSync(D + 'overrides.json', 'utf8')) : {};
  // 回傳缺口原因（空字串＝不是缺口）
  const gapReason = c => {
    const id = fold(cardIdOf(c.artist, c.album));
    const s = st.get(id);
    if (s === 'disabled' || c.preview === 'pinned-m4a') return '';
    if (runtime.has(c.mapKey)) return '';
    if (s === 'unavailable') return 'status';
    if (c.preview === 'pinned-yt') return 'yt';
    if (ov[(String(c.artist).trim() + '|' + String(c.album).trim()).toLowerCase().replace(/\//g, '-')]?.st === 'unavailable') return 'override'; // album_overrides 文件 ID：斜線換連字號
    const e = map[c.mapKey];
    if (e && e.status !== 'matched') return 'map';
    return '';
  };
  return { gapReason, isGap: c => !!gapReason(c), runtime, map };
}

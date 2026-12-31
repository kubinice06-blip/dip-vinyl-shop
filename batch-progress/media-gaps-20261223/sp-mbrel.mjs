// 12-24：Spotify 還沒接上、但 KV 封面來自 Cover Art Archive（＝知道是 MusicBrainz 哪一張發行）或有 rgMbid 的卡，
// 抓那張發行的「原盤曲目」（曲名＋長度）存 sp-mbrel.json，給 sp-lb.mjs --mbrel 用正確曲名重查。
// 起因：伍佰《順流逆流》之前借的是 Apple 候選《愛你伍佰年: 3》的曲名（〈真世界〉〈白鴿〉…），曲名錯了怎麼查都對不上；
// 改用 MB 原盤曲名〈殺手驪歌〉一搜就找到它收在《伍佰電影歌曲典藏》第 17～26 首。
// 可續跑：已有結果的卡跳過；每 10 張寫一次。節流同 sp-mb-artists（1.2 秒一次，503 隔 2 秒重試）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const OUT = D + 'sp-mbrel.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { kvBulk } = await import(D + 'kv-bulk.mjs');

const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const done = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f) || /^sp-(classical-)?manual(-\d+)?\.json$/.test(f)))
  for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) done.add(a.key || a);
const gap = inv.filter(r => r.spotify !== 'url' && !done.has(r.kvKey));
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const kv = await kvBulk(gap.filter(r => !(r.kvKey in out)).map(r => r.kvKey));
const todo = [];
for (const r of gap) {
  if (r.kvKey in out) continue;
  const v = kv.get(r.kvKey) || {};
  if (v.spotifyUrl) continue; // 正式站已經補上
  const rel = String(v.imageUrl || '').match(/coverartarchive\.org\/release\/([0-9a-f-]{36})/)?.[1] || null;
  if (rel || v.rgMbid) todo.push({ key: r.kvKey, rel, rg: v.rgMbid || null });
}
console.log(`unlinked ${gap.length}, done ${Object.keys(out).length}, todo ${todo.length}`);

const UA = { 'User-Agent': 'dip-vinyl-tools/1.0 ( media-gaps audit )', Accept: 'application/json' };
let next = 0, calls = 0, throttled = 0, errs = 0;
async function mb(url) {
  for (let i = 0; i < 15; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 1200; if (at > now) await sleep(at - now);
    try {
      calls++;
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (r.status === 503 || r.status === 429) { throttled++; await r.text().catch(() => {}); next = Date.now() + 2000; continue; }
      if (r.status === 404) return null;
      if (!r.ok) return { __error: r.status };
      return await r.json();
    } catch { await sleep(4000 * (i + 1)); }
  }
  errs++;
  return { __error: 'retries' };
}
const pack = rel => ({
  release: rel.id, title: rel.title || '', date: rel.date || '', status: rel.status || '',
  tracks: (rel.media || []).flatMap(m => (m.tracks || []).map(t => ({ d: m.position || 1, n: t.position || 0, t: t.title || '', ms: t.length || 0 }))),
});
let n = 0, got = 0;
const save = () => fs.writeFileSync(OUT, JSON.stringify(out));
for (const x of todo) {
  let res = null;
  if (x.rel) {
    const j = await mb(`https://musicbrainz.org/ws/2/release/${x.rel}?inc=recordings&fmt=json`);
    if (j && j.__error) { if (++n % 10 === 0) { save(); console.log(`${n}/${todo.length} got ${got} | mb ${calls} (503 ${throttled}, fail ${errs})`); } continue; } // 不寫：下次重試
    if (j) res = pack(j);
  }
  if (!res && x.rg) {
    const j = await mb(`https://musicbrainz.org/ws/2/release?release-group=${x.rg}&inc=recordings&limit=5&fmt=json`);
    if (j && j.__error) { if (++n % 10 === 0) { save(); console.log(`${n}/${todo.length} got ${got} | mb ${calls} (503 ${throttled}, fail ${errs})`); } continue; }
    const rels = (j?.releases || []).filter(r => (r.media || []).some(m => (m.tracks || []).length));
    const pick = rels.find(r => r.status === 'Official') || rels[0];
    if (pick) res = { ...pack(pick), viaRg: x.rg };
  }
  out[x.key] = res && res.tracks.length ? res : { none: true, rel: x.rel, rg: x.rg };
  if (res && res.tracks.length) got++;
  if (++n % 10 === 0) { save(); console.log(`${n}/${todo.length} got ${got} | mb ${calls} (503 ${throttled}, fail ${errs})`); }
}
save();
console.log(`sp-mbrel done: ${n} cards, got ${got}, mb ${calls} (503 ${throttled}, fail ${errs})`);

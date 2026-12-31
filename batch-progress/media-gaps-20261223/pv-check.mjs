// 試聽套用後的一致性檢查（12-23）：runtime＝map matched、古典都有 v4 accept、review-accepted 都有 accept、
// 拿掉的「沒試聽」行都有對應 matched、沒有新增的「沒試聽」行、狀態檔語法、隨機 40 個新試聽網址 HEAD。
import fs from 'node:fs';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { isClassical, accepted } from './pv-risk.mjs';
const ROOT = new URL('../../', import.meta.url).pathname;
const BASE = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim();
const map = JSON.parse(fs.readFileSync(ROOT + 'data/apple-audio-map-v1.json', 'utf8')).entries;
const rtRaw = JSON.parse(fs.readFileSync(ROOT + 'data/apple-audio-runtime-v1.json', 'utf8'));
const rt = rtRaw.entries || rtRaw;
const verdicts = JSON.parse(fs.readFileSync(new URL('./pv-verdicts.json', import.meta.url), 'utf8'));
const statusOf = src => { const ctx = { window: {} }; vm.runInNewContext(src, ctx); const w = ctx.window; return w.DipPreviewStatus || w.DIP_PREVIEW_STATUS || Object.values(w)[0] || {}; };
const now = statusOf(fs.readFileSync(ROOT + 'card-preview-status.js', 'utf8'));
const base = statusOf(execSync(`git show ${BASE}:card-preview-status.js`, { cwd: ROOT, maxBuffer: 1 << 28 }).toString());
const cardId = (a, b) => `${a}|${b}`.toLowerCase().replace(/\//g, '-').trim();
const out = {};
const matched = Object.entries(map).filter(([, e]) => e.status === 'matched');
out.mapMatched = matched.length; out.runtime = Object.keys(rt).length;
const mg = matched.filter(([, e]) => e.source === 'media-gaps-20261223');
out.mediaGapsMatched = mg.length;
out.held = Object.values(map).filter(e => e.hold === 'media-gaps-20261223').length;
const kv = e => `cover6:${String(e.artist).trim().toLowerCase()}|${String(e.album).trim().toLowerCase()}`;
const OVR = new Set(['cover6:krzysztof komeda|knife in the water']);
out.classicalWithoutV4 = mg.filter(([, e]) => e.note !== 'same-recording' && isClassical(e.artist, e.album) && !OVR.has(kv(e)) && !accepted(verdicts, kv(e)) && !accepted(verdicts, 'stale:' + kv(e))).map(([k]) => k);
out.reviewedWithoutAccept = mg.filter(([, e]) => e.note === 'review-accepted' && !OVR.has(kv(e)) && !accepted(verdicts, kv(e)) && !accepted(verdicts, 'stale:' + kv(e))).map(([k]) => k);
const unav = s => new Set(Object.entries(s).filter(([, v]) => v === 'unavailable').map(([k]) => k));
const U0 = unav(base), U1 = unav(now);
out.statusUnavailableBase = U0.size; out.statusUnavailableNow = U1.size;
out.newlyUnavailable = [...U1].filter(k => !U0.has(k));
const matchedIds = new Set(matched.map(([, e]) => cardId(e.artist, e.album)));
// 12-23：Apple 沒有、改掛覆核過 YouTube 的卡標 "youtube"——仍算「Apple 缺」，不算誤刪；也不得與 Apple 配上的卡重疊
const Y1 = new Set(Object.entries(now).filter(([, v]) => v === 'youtube').map(([k]) => k));
out.statusYoutubeNow = Y1.size;
const dropped = [...U0].filter(k => !U1.has(k) && !Y1.has(k));
out.dropped = dropped.length; out.droppedWithoutMatch = dropped.filter(k => !matchedIds.has(k));
out.youtubeWithApple = [...Y1].filter(k => matchedIds.has(k));
// 隨機 40 個本輪新試聽網址
const urls = mg.map(([, e]) => e.previewUrl).filter(Boolean).sort(() => Math.random() - 0.5).slice(0, 40);
let ok = 0; const bad = [];
for (const u of urls) { try { const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20000) }); if (r.ok) ok++; else bad.push(r.status + ' ' + u); } catch (e) { bad.push('err ' + u); } }
out.previewHead = `${ok}/${urls.length}`; if (bad.length) out.previewHeadBad = bad;
for (const k of ['classicalWithoutV4', 'reviewedWithoutAccept', 'newlyUnavailable', 'droppedWithoutMatch', 'youtubeWithApple']) out[k] = out[k].length ? out[k].slice(0, 10).concat(out[k].length > 10 ? [`…${out[k].length}`] : []) : 0;
console.log(JSON.stringify(out, null, 1));

// 12-27：審稿用。讀 rv-batches 的題目，抓 Spotify 專輯公開頁，輸出版權／每軌演出者／總長（id → 摘要）。可續跑。用法：node sp-dump.mjs <part> <parts> sp-181.json …
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname, OUT = process.env.OUT, [part, parts, ...fsn] = process.argv.slice(2);
const ids = [...new Set(fsn.flatMap(f => JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))).map(x => x.id))].filter((_, i) => i % +parts === +part);
const file = `${OUT}/dump-${part}.jsonl`, have = new Set(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).id) : []);
for (const id of ids) { if (have.has(id)) continue; try {
  const h = await (await fetch('https://open.spotify.com/album/' + id, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en' } })).text();
  const v = JSON.parse(Buffer.from(h.match(/initialState" type="text\/plain">([^<]+)</)[1], 'base64').toString()).entities.items['spotify:album:' + id], T = v.tracksV2.items, cnt = {};
  for (const t of T) for (const a of t.track.artists?.items || []) cnt[a.profile.name] = (cnt[a.profile.name] || 0) + 1;
  fs.appendFileSync(file, JSON.stringify({ id, name: v.name, year: v.date?.year, c: [...new Set((v.copyright?.items || []).map(x => x.text))], who: Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 9).map(x => x[0]), n: v.tracksV2.totalCount, min: Math.round(T.reduce((s, t) => s + t.track.duration.totalMilliseconds, 0) / 60000), t: T.map(t => t.track.name) }) + '\n');
} catch (e) { console.log(id, e.message); } await new Promise(r => setTimeout(r, 1700)); }
console.log('done', part, ids.length);

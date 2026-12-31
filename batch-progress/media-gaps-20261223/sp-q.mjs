// 手動查 Spotify 搜尋（吃配額，一個查詢一次）：node sp-q.mjs [--type=album,track] "查詢1" "查詢2" …
// 12-25：店主點名單張卡時用；只印結果、不寫檔。遇 429 立刻停。
import { execSync } from 'node:child_process';
const args = process.argv.slice(2); const type = (args.find(a => a.startsWith('--type=')) || '--type=album,track').split('=')[1];
const market = (args.find(a => a.startsWith('--market=')) || '--market=TW').split('=')[1];
const token = JSON.parse(execSync('curl -s -X POST -H "Content-Type: application/x-www-form-urlencoded" -d grant_type=client_credentials https://accounts.spotify.com/api/token', { encoding: 'utf8' })).access_token;
let calls = 0;
for (const q of args.filter(a => !a.startsWith('--'))) {
  const r = await fetch(`https://api.spotify.com/v1/search?type=${type}&limit=10&market=${market}&q=${encodeURIComponent(q)}`, { headers: { Authorization: 'Bearer ' + token, 'Accept-Language': 'ja' } }); calls++;
  if (r.status === 429) { console.log('429 retry-after', r.headers.get('retry-after')); break; }
  const j = await r.json(); console.log('##', q, r.status);
  for (const a of j.albums?.items || []) if (a) console.log('  A', a.id, a.artists.map(x => x.name).join(', '), '|', a.name, a.release_date, a.total_tracks);
  for (const t of j.tracks?.items || []) if (t) console.log('  T', t.album.id, t.artists.map(x => x.name).join(', '), '|', t.name, '|', t.album.name, t.album.release_date, t.id);
  await new Promise(s => setTimeout(s, 700));
}
console.log('calls', calls);

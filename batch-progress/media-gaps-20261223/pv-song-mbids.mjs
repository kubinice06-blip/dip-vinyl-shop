// 12-30：曲目來源那張 MusicBrainz 發行的藝人 → 該藝人頁掛的 Apple 藝人連結 → 補進 pv-song-artists.json（少花 Apple 搜尋額度）。前置：$MBX/artist.apple（藝人 id＋網址）。用法：MBX=<dir> node pv-song-mbids.mjs
import fs from 'node:fs'; import readline from 'node:readline';
const D = new URL('.', import.meta.url).pathname, X = process.env.MBX + '/', J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), T = J('pv-song-tracks.json'), A = J('pv-song-artists.json');
async function each(f, fn) { for await (const l of readline.createInterface({ input: fs.createReadStream(X + f, { highWaterMark: 1 << 22 }), crlfDelay: Infinity })) fn(l.split('\t')); }
const by = new Map(); for (const t of Object.values(T)) { const g = t.src.match(/mb:([0-9a-f-]{36})/)?.[1], a = t.artist.toLowerCase(); if (g && !A[a]) by.set(g, a); }
const ac = new Map(); await each('release', c => { if (by.has(c[1])) (ac.get(c[3]) || ac.set(c[3], new Set()).get(c[3])).add(by.get(c[1])); });
const ar = new Map(); await each('artist_credit_name', c => { if (ac.has(c[0]) && c[1] === '0' && c[2] !== '1') for (const a of ac.get(c[0])) (ar.get(c[2]) || ar.set(c[2], new Set()).get(c[2])).add(a); });
let n = 0; await each('artist.apple', c => { const S = ar.get(c[0]), id = c[1]?.match(/\/artist\/(?:[^/]*\/)?(?:id)?(\d+)/)?.[1]; if (S && id) for (const a of S) if (!A[a]) { A[a] = { id: +id, name: a, src: 'mb' }; n++; } });
fs.writeFileSync(D + 'pv-song-artists.json', JSON.stringify(A).replace(/\},"/g, '},\n"') + '\n'); console.log('要補', new Set(by.values()).size, '補到', n, '共', Object.keys(A).length);

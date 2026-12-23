// YouTube 試聽配對送審：
//   node yt-rv.mjs items            → yt-classify 判 review、還沒出過題的列，每 40 題切成 rv-batches/yt-NNN.json
//   node yt-rv.mjs collect <journal.jsonl>...  → yt-verdicts.json（judge accept 且反方沒 refute 才算 accept；其餘一律 reject）
// 審核腳本：workflows/scripts/media-gaps-review-yt.js（args { files:[...] }）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const B = D + 'rv-batches/';
const cmd = process.argv[2];
const mmss = s => { s = Math.round(+s || 0); return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '?'; };
// 出過題＝同一張卡、同一個 YouTube 來源（u）出過題。來源換了（重解、固定連結鍵修正）要重審（12-23 18:10 起）。
const asked = () => { const s = new Set(); for (const f of fs.readdirSync(B).filter(f => /^yt-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(B + f, 'utf8'))) s.add(x.k + '\t' + (x.u || '')); return s; };
const itemOf = () => { const m = new Map(); for (const f of fs.readdirSync(B).filter(f => /^yt-\d+\.json$/.test(f)).sort()) for (const x of JSON.parse(fs.readFileSync(B + f, 'utf8'))) m.set(x.k, x); return m; };

if (cmd === 'items') {
  const { loadClassified } = await import('./yt-classify.mjs');
  const seen = asked();
  const rows = loadClassified().filter(r => r.final.cls === 'review' && !seen.has(r.kvKey + '\t' + (r.found.url || '')));
  const items = rows.map(r => {
    const f = r.found, hl = f.highlight || {}, sp = r.sp;
    const video = f.src === 'worker-full-album' || f.src === 'pinned-video';
    return {
      k: r.kvKey,
      u: f.url || '',
      card: `${r.artist} — ${r.album} (${r.year || '?'})`,
      flags: r.final.why,
      youtube: video
        ? `VIDEO uploaded by "${hl.author || f.artistText || '?'}": "${f.title}" (length ${mmss(hl.duration)})`
        : `${f.type || 'playlist'}: "${f.title || '(title unknown)'}" — ${f.artistText || '?'} (${f.year || '?'})${f.src.startsWith('pinned') ? ' [link pinned by the owner in July]' : ''}`,
      highlight: video ? 'a random 30-second window of the video' : (hl.videoId ? `"${hl.title}" — channel "${hl.author || '?'}" (${mmss(hl.duration)}, ${hl.views || 0} views)` : 'none (plays from track 1)'),
      ...(f.tracks?.length ? { ytTracks: f.tracks.slice(0, 14).map(t => t.title) } : {}),
      ...(sp ? { spotifyRef: `Spotify album already linked to this card: "${sp.name}" (${sp.year}, ${sp.n} tracks): ${sp.tracks.slice(0, 14).join(' / ')}` } : {}),
    };
  });
  let n = fs.readdirSync(B).filter(f => /^yt-\d+\.json$/.test(f)).length;
  const files = [];
  const PER = +((process.argv.find(a => a.startsWith('--per=')) || '').split('=')[1] || 40);
  for (let i = 0; i < items.length; i += PER) {
    const f = B + `yt-${String(++n).padStart(3, '0')}.json`;
    fs.writeFileSync(f, JSON.stringify(items.slice(i, i + PER), null, 1));
    files.push(f);
  }
  console.log(`${items.length} items → ${files.length} files`);
  console.log(JSON.stringify(files));
} else if (cmd === 'collect') {
  const OUT = D + 'yt-verdicts.json';
  const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const items = itemOf();
  let judged = 0, acc = 0, ref = 0;
  for (const jf of process.argv.slice(3)) {
    const judge = new Map(), skep = new Map();
    for (const l of fs.readFileSync(jf, 'utf8').split('\n')) {
      if (!l.trim()) continue; let e; try { e = JSON.parse(l); } catch { continue; }
      const v = e.result ?? e.value ?? e.output ?? e.return ?? e;
      const arr = v?.verdicts; if (!Array.isArray(arr)) continue;
      for (const x of arr) { if (!x?.k) continue; if ('verdict' in x) judge.set(x.k, x); else if ('refuted' in x) skep.set(x.k, x); }
    }
    for (const [k, j] of judge) {
      if (!items.has(k)) continue;
      judged++;
      let verdict = 'reject', reason = j.reason;
      if (j.verdict === 'accept') {
        const s = skep.get(k);
        if (s && !s.refuted) { verdict = 'accept'; acc++; reason = `${j.reason}｜反方：${s.reason}`; }
        else { ref++; reason = `${j.reason}｜反方：${s ? s.reason : '（未回覆，視同否決）'}`; }
      } else reason = `${j.verdict}：${j.reason}`;
      out[k] = { verdict, reason, u: items.get(k).u || '' };
    }
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(`judged ${judged}, accepted ${acc}, refuted-after-accept ${ref}; total ${Object.keys(out).length}`);
} else { console.error('usage: yt-rv.mjs items | collect <journal.jsonl>...'); process.exit(1); }

// 每張卡一份底稿：專輯頁（en＋母語）全文；沒有專輯頁就給藝人頁裡提到盤名的段落
import fs from 'node:fs';
const S = process.argv[2]; process.argv[3] = '';
const { P, C, cand, good, pages, norm, cap, isAlbum, artistIn } = await import('./wiki.mjs');
const { strip } = await import('./strip.mjs');
const R = JSON.parse(fs.readFileSync(S + '/search.json')); const alb = new Map(), art = new Map();
for (const c of C) { let p = cand(c).map(t => P['en:' + t]).find(p => good(c, p)); if (!p) { const na = norm(c.album); p = (R[c.key] || []).map(t => P['en:' + t]).find(p => good(c, p) && (() => { const nt = norm(p.title.replace(/\s*\([^)]*\)$/, '')); return nt === na || nt.includes(na) || na.includes(nt) })()) } if (p) alb.set(c.key, p);
  let a = [cap(c.artist), `${cap(c.artist)} (band)`, `${cap(c.artist)} (musician)`].map(t => P['en:' + t]).find(p => p && !/may refer to|\{\{(disambig|hndis|surname)/i.test(p.src) && /music|band|singer|jazz|composer|album/i.test(p.src.slice(0, 5000))); if (!a) a = (R[c.key] || []).map(t => P['en:' + t]).find(p => p && !isAlbum(p.src) && norm(p.title.replace(/\s*\([^)]*\)$/, '')) === norm(c.artist)); if (a) art.set(c.key, a) }
const native = { ja: [], zh: [], fr: [], de: [], it: [], es: [], pt: [], ko: [] };
for (const p of [...alb.values()]) for (const l in native) if (p.ll?.[l]) native[l].push(p.ll[l]);
for (const [k, a] of art) if (!alb.has(k)) for (const l in native) if (a.ll?.[l]) native[l].push(a.ll[l]);
await Promise.all(Object.entries(native).map(([l, t]) => pages(l, t)));
const out = {}; const st = { full: 0, short: 0, artistOnly: 0, none: 0 };
const mention = (src, c) => { const t = strip(src).text; const na = norm(c.album); const ps = t.split(/\n+/).filter(x => x.length > 60); const hit = ps.filter(x => norm(x).includes(na)); return { intro: ps.slice(0, 2).join('\n').slice(0, 900), hit: hit.join('\n').slice(0, 2500) } };
for (const c of C) { const o = { pages: [] }; const p = alb.get(c.key), a = art.get(c.key); let n = 0;
  if (p) { const x = strip(p.src); n = x.text.length; o.pages.push({ lang: 'en', url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), box: x.box, links: x.links, text: x.text.slice(0, 9000) }); for (const l in native) { const q = p.ll?.[l] && P[`${l}:${p.ll[l]}`]; if (q) { const y = strip(q.src); if (y.text.length > 700) { o.pages.push({ lang: l, url: `https://${l}.wikipedia.org/wiki/` + encodeURIComponent(q.title.replace(/ /g, '_')), text: y.text.slice(0, 3500) }); n += Math.min(y.text.length, 3500) } } } }
  if (a) { const m = mention(a.src, c); o.artist = { url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(a.title.replace(/ /g, '_')), ...m }; if (!p || n < 1500) for (const l in native) { const q = a.ll?.[l] && P[`${l}:${a.ll[l]}`]; if (q) { const y = mention(q.src, c); if (y.hit) (o.artistNative ||= []).push({ lang: l, url: `https://${l}.wikipedia.org/wiki/` + encodeURIComponent(q.title.replace(/ /g, '_')), hit: y.hit.slice(0, 1500) }) } } }
  o.chars = n; o.level = n >= 1800 ? 'full' : p ? 'short' : a ? 'artistOnly' : 'none'; st[o.level]++; out[c.key] = o }
fs.writeFileSync(S + '/packs.json', JSON.stringify(out)); console.log(st);

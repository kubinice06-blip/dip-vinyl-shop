// Spotify 藝人 ID（不吃搜尋額度）：同一藝人已有 Spotify 連結的卡 → 專輯頁 HTML 的 music:musician → 藝人 ID。
// 專輯頁多位藝人時再讀藝人頁 og:title 對名字。可續跑（sp-artists.json 逐批寫回）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const OUT = D + 'sp-artists.json';
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const gapArtists = new Set(inv.filter(r => r.spotify !== 'url').map(r => r.artist));
const linked = new Map();
for (const r of inv) if (r.spotify === 'url' && gapArtists.has(r.artist)) { if (!linked.has(r.artist)) linked.set(r.artist, []); linked.get(r.artist).push(r.kvKey); }
const todo = [...linked.keys()].filter(a => !out[a]);
console.log(`gap artists ${gapArtists.size}, with linked cards ${linked.size}, todo ${todo.length}`);

async function kvGet(keys) {
  const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys }) })).json();
  return j.result?.values || {};
}
let next = 0;
async function page(url) {
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 700; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' } });
      if (r.status === 404) return '';
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.text();
    } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
const metaAll = (html, name) => [...html.matchAll(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`, 'g'))].map(m => m[1]);
const unesc = s => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

let n = 0;
for (let i = 0; i < todo.length; i += 50) {
  const chunk = todo.slice(i, i + 50);
  const keys = chunk.flatMap(a => linked.get(a).slice(0, 2));
  const vals = await kvGet(keys);
  for (const artist of chunk) {
    const set = nameVariants(artist, aliases);
    const albumIds = linked.get(artist).slice(0, 2).map(k => { try { const v = vals[k]; const o = typeof v === 'string' ? JSON.parse(v) : v; return (o?.spotifyUrl || '').match(/album\/([A-Za-z0-9]{22})/)?.[1]; } catch { return null; } }).filter(Boolean);
    let res = null;
    for (const id of albumIds) {
      const html = await page('https://open.spotify.com/album/' + id);
      if (!html) continue;
      const ids = [...new Set(metaAll(html, 'music:musician').map(u => u.match(/artist\/([A-Za-z0-9]{22})/)?.[1]).filter(Boolean))];
      const desc = unesc(metaAll(html, 'og:description')[0] || '');
      const firstName = desc.split(' · ')[0] || '';
      if (ids.length === 1) { res = { id: ids[0], name: firstName, src: 'kv-album', album: id, nameOk: set.has(normalize(firstName)) }; break; }
      for (const aid of ids.slice(0, 6)) {
        const ah = await page('https://open.spotify.com/artist/' + aid);
        const nm = unesc((metaAll(ah || '', 'og:title')[0] || '').replace(/ \| Spotify$/, ''));
        if (set.has(normalize(nm))) { res = { id: aid, name: nm, src: 'kv-album-multi', album: id, nameOk: true }; break; }
      }
      if (res) break;
    }
    out[artist] = res || { id: '', src: 'kv-album-none', albums: albumIds };
    n++;
  }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`${Math.min(i + 50, todo.length)}/${todo.length} resolved ${Object.values(out).filter(x => x.id).length}`);
}
console.log('sp-artists done');

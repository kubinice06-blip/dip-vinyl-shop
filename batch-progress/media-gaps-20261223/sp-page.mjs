// Spotify 專輯公開頁（open.spotify.com/album/{id}）內嵌的 initialState：免 API 額度取得盤名、藝人、日期、曲數、
// 可播市場（availableMarkets）與封面。快取在 sp-pages/{id}.json；節流 0.8 秒一頁。
// 12-24：needAll 時另存 tracksAll（完整曲名＋秒數；tracks 仍只留前 20 首），舊快取沒有就重抓。
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname;
const CDIR = D + 'sp-pages/'; fs.mkdirSync(CDIR, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let next = 0;
// needPlayable：可播市場清單是空的（markets 0）時，Spotify 多半是舊 ID——曲目若能「轉連結」到現行版本仍可播（play 比例高），
// 否則就是死連結。舊快取沒有 play 欄位的，遇到 markets 0 就重抓一次。注意 play 是依本機出口 IP 的市場判定，不是台灣。
export async function spAlbum(id, { needTracks = false, needPlayable = false, needAll = false } = {}) {
  const f = `${CDIR}${id}.json`;
  if (fs.existsSync(f)) { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if ((!needTracks || c.gone || Array.isArray(c.tracks)) && (!needAll || c.gone || Array.isArray(c.tracksAll)) && (!needPlayable || c.gone || c.markets !== 0 || c.play != null)) return c; }
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 800; if (at > now) await sleep(at - now);
    try {
      const r = await fetch('https://open.spotify.com/album/' + id, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en' } });
      if (r.status === 404) { const res = { id, gone: true }; fs.writeFileSync(f, JSON.stringify(res)); return res; }
      if (!r.ok) throw new Error('http ' + r.status);
      const h = await r.text();
      const m = h.match(/initialState" type="text\/plain">([^<]+)</);
      if (!m) throw new Error('no state');
      const st = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
      const v = st.entities?.items?.['spotify:album:' + id];
      if (!v) { const res = { id, gone: true }; fs.writeFileSync(f, JSON.stringify(res)); return res; }
      const img = (v.coverArt?.sources || []).sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.url || '';
      const res = { id, name: v.name || '', type: v.type || '', date: v.date || null, year: v.date?.year || 0,
        artists: (v.artists?.items || []).map(a => ({ name: a.profile?.name || '', id: (a.uri || '').split(':').pop() })),
        play: (() => { const it = (v.tracksV2?.items || []).map(x => x.track?.playability?.playable).filter(x => typeof x === 'boolean'); return it.length ? +(it.filter(Boolean).length / it.length).toFixed(2) : null; })(),
        n: v.tracksV2?.totalCount || 0, tracks: (v.tracksV2?.items || []).map(x => x.track?.name || '').filter(Boolean).slice(0, 20), tracksAll: (v.tracksV2?.items || []).map(x => ({ t: x.track?.name || '', s: Math.round((x.track?.duration?.totalMilliseconds || 0) / 1000) })).filter(x => x.t), ...(() => { const mk = (v.availableMarkets?.items || (Array.isArray(v.availableMarkets) ? v.availableMarkets : [])).map(x => x?.countryCode || x).filter(Boolean); return { tw: mk.length ? mk.includes('TW') : null, markets: mk.length }; })(), img,
        more: (v.moreAlbumsByArtist?.items || []).flatMap(x => x.discography?.popularReleasesAlbums?.items || []).map(a => ({ id: (a.uri || '').split(':').pop(), name: a.name, year: a.date?.year || 0, type: a.type })).slice(0, 20) };
      fs.writeFileSync(f, JSON.stringify(res));
      return res;
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null;
}

// 藝人公開頁 initialState：專輯／合輯／單曲各最多 8 張＋熱門 5 張（不完整，但經典專輯多半在熱門裡）。快取 sp-pages/artist-{id}.json
// 12-26：另收「熱門歌所屬的專輯」（sec: 'topTracks'）——藝人頁各區最多列 8 張，經典盤常只出現在熱門歌裡。
//        舊快取沒有這區；needTop 時重抓一次（舊清單保留、併入新的）。
export async function spArtist(id, { needTop = false } = {}) {
  const f = `${CDIR}artist-${id}.json`;
  let old = null;
  if (fs.existsSync(f)) { old = JSON.parse(fs.readFileSync(f, 'utf8')); if (!needTop || old.gone || old.top) return old; }
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 800; if (at > now) await sleep(at - now);
    try {
      const r = await fetch('https://open.spotify.com/artist/' + id, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en' } });
      if (r.status === 404) { const res = { id, gone: true, items: [] }; fs.writeFileSync(f, JSON.stringify(res)); return res; }
      if (!r.ok) throw new Error('http ' + r.status);
      const h = await r.text();
      const m = h.match(/initialState" type="text\/plain">([^<]+)</);
      if (!m) throw new Error('no state');
      const st = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
      const v = st.entities?.items?.['spotify:artist:' + id];
      const disc = v?.discography || {};
      const items = [];
      for (const sec of ['popularReleasesAlbums', 'albums', 'compilations', 'singles']) for (const x of disc[sec]?.items || []) {
        for (const a of (x.releases?.items || [x])) if (a?.uri) items.push({ id: a.uri.split(':').pop(), name: a.name, year: a.date?.year || 0, type: a.type, sec });
      }
      for (const x of disc.topTracks?.items || []) { const a = x?.track?.albumOfTrack; if (a?.uri) items.push({ id: a.uri.split(':').pop(), name: a.name, year: 0, type: '', sec: 'topTracks' }); }
      const have = new Set(items.map(x => x.id)); for (const x of old?.items || []) if (!have.has(x.id)) items.push(x);
      const res = { id, name: v?.profile?.name || '', items, top: true };
      fs.writeFileSync(f, JSON.stringify(res));
      return res;
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null;
}

// 單曲公開頁 initialState 的 albumOfTrack：單曲 ID → 所屬專輯（ID、名稱、類型、年份）。快取 sp-pages/track-{id}.json
export async function spTrack(id) {
  const f = `${CDIR}track-${id}.json`;
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 800; if (at > now) await sleep(at - now);
    try {
      const r = await fetch('https://open.spotify.com/track/' + id, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en' } });
      if (r.status === 404) { const res = { id, gone: true }; fs.writeFileSync(f, JSON.stringify(res)); return res; }
      if (!r.ok) throw new Error('http ' + r.status);
      const h = await r.text();
      const m = h.match(/initialState" type="text\/plain">([^<]+)</);
      if (!m) throw new Error('no state');
      const st = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
      const v = st.entities?.items?.['spotify:track:' + id];
      if (!v) { const res = { id, gone: true }; fs.writeFileSync(f, JSON.stringify(res)); return res; }
      const a = v.albumOfTrack || {};
      const res = { id, name: v.name || '', album: { id: (a.uri || '').split(':').pop(), name: a.name || '', type: a.type || '', year: a.date?.year || 0 },
        artists: [...(v.firstArtist?.items || []), ...(v.otherArtists?.items || [])].map(x => x.profile?.name || '') };
      fs.writeFileSync(f, JSON.stringify(res));
      return res;
    } catch (e) { await sleep(3000 * (i + 1)); }
  }
  return null;
}

// Bandcamp 按鈕要不要顯示（2026-12-25 店主：「藝人名字對不上就不顯示按鈕」）。
// 後端 /bandcamp-search 找不到藝人時只比片名，會連到翻唱、網友混音、同名的別人；它只回網址，不回頁面掛名，所以在這裡擋：
//   一、網址就是藝人本人的頁面（aldousharding.bandcamp.com ＝ Aldous Harding）→ 顯示
//   二、放在廠牌或別人的頁面上 → 要在逐頁查過的名單 data/bandcamp-ok.json 裡才顯示（scripts/build-bandcamp-ok.mjs 產生）
// 兩個都不符，網址與那張備用封面一起不用。名單抓不到時也當作不符。
(function (root) {
  const flat = s => String(s || '').toLowerCase().replace(/&/g, 'and').normalize('NFD').replace(/[^a-z0-9]+/g, '');
  const host = u => { try { const h = new URL(u); return h.protocol === 'https:' || h.protocol === 'http:' ? h.hostname.replace(/\.bandcamp\.com$/, '') : ''; } catch (e) { return ''; } };
  const key = (artist, album) => `${artist || ''}|${album || ''}`.toLowerCase().trim();
  function own(artist, url) {
    const h = flat(host(url)); if (!h) return false;
    return [flat(artist), flat(String(artist || '').replace(/^the /i, ''))].some(a => a.length > 1 && ['', 'music', 'official', 'band', 'theband', 'bandcamp'].some(t => h === a + t) || a.length > 1 && h === 'the' + a);
  }
  let list = null;
  const load = () => list || (list = fetch('/data/bandcamp-ok.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => d.ok).catch(() => { list = null; return {}; }));
  async function check(artist, album, r) {
    if (!r || !r.bandcampUrl) return r || {};
    if (own(artist, r.bandcampUrl)) return r;
    const ok = (await load())[host(r.bandcampUrl)];
    return ok && ok.includes(key(artist, album)) ? r : {};
  }
  root.DipBandcamp = { check, own, host, key };
})(typeof window === 'undefined' ? globalThis : window);

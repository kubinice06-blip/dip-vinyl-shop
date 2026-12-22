// 封面縮圖：把各家圖床的原尺寸網址換成「剛好夠大」的那一檔（2026-12-23）。
//
// 為什麼要有這支：卡池與門市的封面多半存成原尺寸網址（Cover Art Archive 的 /front 動輒 3–9 MB），
// 首頁放著不動 14 秒就下載 33 MB，全是抽卡動畫預載的 60 張原圖。各家圖床本來就有小圖，換網址就好。
//
//   DipCover.thumb(url, px)   px＝畫面上要顯示的寬度（已乘螢幕倍率）；回傳 ≥ px 的最小一檔，
//                             認不得的圖床（Discogs 是簽名網址、不能改）原樣回傳。
//   DipCover.px(cssWidth)     CSS 寬度 → 要抓的像素寬（倍率最多算 2 倍，3 倍螢幕看不出差別）。
//   DipCover.live             是不是正式站（抽到的卡要不要寫進全站目錄）。
//   DipCover.safe(url)        只收乾淨的 https 網址，其餘一律當作沒有封面。從資料庫讀封面的地方都先過這一關。
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DipCover = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const pick = (sizes, px) => sizes.find(s => s >= px * 0.9) || sizes[sizes.length - 1];     // 差一成以內看不出來，不必為此抓大一檔

  function thumb(url, px) {
    const u = String(url || '');
    if (!u || !px) return u;
    let m;
    // Cover Art Archive：/front、/front-500、/<圖號>.jpg、/<圖號>-500.jpg → 250／500／1200
    if ((m = u.match(/^(https?:\/\/(?:www\.)?coverartarchive\.org\/release(?:-group)?\/[\da-f-]{36}\/)(front|\d+)(?:-(?:250|500|1200))?(\.\w+)?$/i)))
      return `${m[1]}${m[2]}-${pick([250, 500, 1200], px)}${m[2].toLowerCase() === 'front' ? '' : (m[3] || '.jpg')}`;
    // 上面那個轉址後的實體檔
    if (/\.archive\.org\/.+_thumb\d+\.jpg$/i.test(u)) return u.replace(/_thumb\d+\.jpg$/i, `_thumb${pick([250, 500, 1200], px)}.jpg`);
    // Apple：尺寸寫在檔名，要多大給多大
    if (/\.mzstatic\.com\//.test(u)) return u.replace(/\/\d+x\d+([a-z]*(?:-\d+)?)\.(jpg|jpeg|png|webp)$/i, `/${Math.min(1200, Math.max(100, Math.ceil(px / 50) * 50))}x${Math.min(1200, Math.max(100, Math.ceil(px / 50) * 50))}$1.$2`);
    // Spotify：同一張圖三檔 64／300／640，差在前綴
    if ((m = u.match(/^(https?:\/\/i\.scdn\.co\/image\/ab67616d)(?:0000b273|00001e02|00004851)([\da-f]+)$/i)))
      return m[1] + ({ 64: '00004851', 300: '00001e02', 640: '0000b273' })[pick([64, 300, 640], px)] + m[2];
    // Cloudinary（店主上傳的實拍照與橫幅）：交給它縮圖並轉成瀏覽器吃得下的最小格式
    if ((m = u.match(/^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:f_auto[^/]*\/)?(.+)$/i)))
      return `${m[1]}f_auto,q_auto,c_limit,w_${Math.ceil(px / 100) * 100}/${m[2]}`;
    // Bandcamp：檔名尾碼就是尺寸
    if (/^https?:\/\/f\d+\.bcbits\.com\/img\/a\d+_\d+\.\w+$/.test(u))
      return u.replace(/_\d+(\.\w+)$/, `_${({ 150: 7, 210: 9, 350: 2, 700: 16, 1200: 10 })[pick([150, 210, 350, 700, 1200], px)]}$1`);
    return u;
  }

  const safe = url => (typeof url === 'string' && /^https:\/\/[^\s"'<>\\`]+$/.test(url) && !/&(#|[a-z\d]+;)/i.test(url)) ? url : '';
  const px = cssWidth => Math.round(cssWidth * Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1));
  // 抽到的卡會寫進全站目錄（後台「卡牌校正」的清單）。只有正式站、真的客人抽的才寫：
  // 自動測試、本機與分支預覽都不寫，免得清單被測試卡洗掉。
  const live = typeof location !== 'undefined' && /(^|\.)dipvinyl\.tw$/.test(location.hostname) && !(typeof navigator !== 'undefined' && navigator.webdriver);
  return { thumb, px, safe, live };
});

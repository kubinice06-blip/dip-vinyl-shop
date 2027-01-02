// dip 選歌 PWA service worker
// 原則：線上內容永遠優先取最新（網站更新 → App 同步），
// service worker 只負責「離線時的後備」與靜態資源快取。
// Firestore / Firebase SDK / 字型等跨網域請求一律不攔截，直接走網路。

const VERSION = 'v7';
const CACHE = `dip-song-${VERSION}`;

// 程式碼與資料一律「網路優先」：舊版的 stale-while-revalidate 會在部署後
// 先回舊檔、背景才更新，等於使用者這一趟跑的是上一版的 JS——
// 2026-07-27 追查「抽牌沒聲音的修正沒生效」就是卡在這裡（手機上的
// dip-player.js?v=31 一直是舊的）。圖片／字型這類不影響行為的才留快取優先。
// 2027-01-02 加 .bin、.txt：唱片櫃的卡池檔跟 Spotify、Apple 直連檔是一組，一新一舊就對不起來。
const NETWORK_FIRST = /\.(js|css|json|bin|txt)(\?|$)/i;

// 只預快取「外殼」與離線後備所需的同源靜態檔。
// 2026-12-23 瘦身：原本第一次來的人背景要多抓 1.9 MB（首頁抓兩份、頁面用不到的圖示四張）。
// 首頁用 force-cache：直接拿瀏覽器剛下載好的那份，不再跟伺服器要一次。
const PRECACHE = [
  new Request('/', { cache: 'force-cache' }),
  '/manifest.json',
  '/site.css',
  '/dip-nav.css',
  '/fonts/space-mono.css',
  '/logo-tc.png?v=5',
  '/questions.json',
  '/reels.json',
  // 心情選歌離線版的判定層（39KB）。內容層 mood-bank.json 有 400KB，
  // 不預快取——它只在按下送出時才需要，走網路優先＋執行期快取就夠了。
  '/mood-quiz.json',
  '/icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // 個別加入，避免單一檔 404 就讓整包安裝失敗
      Promise.allSettled(PRECACHE.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 只處理 GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 跨網域（Firestore、Firebase SDK、Google Fonts 等）不攔截，交給瀏覽器，
  // 確保即時資料永遠是最新的。
  if (url.origin !== self.location.origin) return;

  // 頻率光譜的五百個小表（飛到哪抓到哪）不存；/tune-lab/ 只是轉到 /tune/ 的舊試用網址，它也是 /tune 開頭，存了會蓋掉 /tune/ 的離線副本
  if (url.pathname.startsWith('/tune/t/') || url.pathname.startsWith('/tune-lab')) return;

  // HTML 導覽：網路優先，失敗才回退快取（離線可用）。
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // 只存首頁、/tune/（首頁的另一份，標題與分享預覽不同）、唱片櫃。原本不管開哪一頁都存成首頁，
          // 開過對戰頁或打錯網址之後，離線時首頁就變成那一頁。
          const key = /^\/(index\.html)?$/.test(url.pathname) ? '/' : url.pathname.startsWith('/tune') ? '/tune/' : /^\/shelf\/?(index\.html)?$/.test(url.pathname) ? '/shelf/' : null;
          if (key && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then((hit) => hit || caches.match('/'))
        )
    );
    return;
  }

  // 程式碼與資料：網路優先，成功就順手更新快取；離線或失敗才回退快取。
  if (NETWORK_FIRST.test(url.pathname + url.search)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        // 版本號（?v=）對不上也先用手上那份：離線時有樣式的舊版，比沒樣式好
        .catch(() => caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error()))
    );
    return;
  }

  // 圖片／字型等：stale-while-revalidate（先回快取、背景更新）。
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

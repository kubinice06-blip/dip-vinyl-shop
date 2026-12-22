// 只給草稿分支的預覽站用（https://claude-relaxed-ptolemy-cidgh.dip-vinyl-shop.pages.dev/w/…）：把畫面要用的查詢代轉給後端 Worker。
// 為什麼需要：線上的 Worker 還沒放行預覽網域，瀏覽器會擋掉，預覽站的專輯介紹、串流連結與部分封面就全是空的。
// 部署時由 scripts/pages-build.sh 把預覽版的後端網址換成 /w；正式站仍直接問 Worker，走到這裡一律 404。
// Worker 部署到 2026-10-26（ca5b351）之後的版本，這支與 pages-build.sh 那一段就可以刪。
const WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';
const HOST = 'claude-relaxed-ptolemy-cidgh.dip-vinyl-shop.pages.dev';
const ASK = /^\/(album-(desc|genres|rating)|bandcamp-search|spotify-(artist-albums|search)|yt-(album-verify|music-link))$/;

export async function onRequest({ request }) {
  const url = new URL(request.url), path = url.pathname.slice(2);
  if (url.hostname !== HOST || !ASK.test(path)) return new Response('Not found', { status: 404 });
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const r = await fetch(WORKER + path + url.search, { headers: { Origin: 'https://dipvinyl.tw' } });
  const headers = new Headers({ 'Content-Type': r.headers.get('Content-Type') || 'application/json' });
  if (r.headers.get('Cache-Control')) headers.set('Cache-Control', r.headers.get('Cache-Control'));
  return new Response(r.body, { status: r.status, headers });
}

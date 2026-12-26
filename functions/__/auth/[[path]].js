// 登入視窗的網址用自己的網域：dipvinyl.tw/__/auth/… 原樣轉給 Firebase 的登入小頁。
// 這是 Firebase 官方建議的做法（把 authDomain 換成自己的網域，再代轉 /__/auth/）。
// 只轉這個固定位置的 GET，不帶 cookie 與任何使用者標頭過去，也不留紀錄。
// 各頁的 authDomain 只有在 dipvinyl.tw 才用自己的網域；預覽站與本機照舊用 firebaseapp.com。
const FIREBASE = 'https://price-manager-e8846.firebaseapp.com';
const FILES = new Set(['handler', 'handler.js', 'iframe', 'iframe.js', 'experiments.js', 'links', 'links.js']);

export async function onRequest({ request, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const file = (params.path || []).join('/');
  if (!FILES.has(file)) return new Response('Not found', { status: 404 });
  // 網址後面帶的是登入過程的一次性代號，由小頁自己在瀏覽器裡讀，不必轉過去
  const r = await fetch(`${FIREBASE}/__/auth/${file}`);
  if (!r.ok) return new Response('Login page unavailable', { status: 502 });
  return new Response(request.method === 'HEAD' ? null : r.body, {
    headers: {
      'Content-Type': r.headers.get('Content-Type') || 'text/html; charset=utf-8',
      'Cache-Control': file.endsWith('.js') ? 'public, max-age=1800' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Strict-Transport-Security': 'max-age=15552000',
      'Content-Security-Policy': "frame-ancestors 'self'",
    },
  });
}

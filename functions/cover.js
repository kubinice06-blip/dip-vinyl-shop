// /cover?u=<封面網址>：分享圖要把封面畫進圖裡，瀏覽器只准畫「圖片所在網站同意」的圖。
// Discogs 與 Bandcamp 沒有開放（全站約 7% 的封面放在這兩家），所以由本站代拿一份。
// 只認這兩個網站的點陣圖，不是通用的代轉站；平常顯示封面不走這裡，只有按下分享才會用到。
const HOSTS = new Set(['i.discogs.com', 'f4.bcbits.com']);

export async function onRequestGet({ request }) {
  let u = null;
  try { u = new URL(new URL(request.url).searchParams.get('u')); } catch (e) { /* 下面一起擋 */ }
  if (!u || u.protocol !== 'https:' || u.port || !HOSTS.has(u.hostname)) return new Response('Bad request', { status: 400 });
  const r = await fetch(u.href, { redirect: 'manual', cf: { cacheEverything: true, cacheTtl: 2592000 } });
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !/^image\/(jpeg|png|webp|gif)\b/.test(type)) return new Response('Not found', { status: 404 });
  return new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=2592000', 'X-Content-Type-Options': 'nosniff' } });
}

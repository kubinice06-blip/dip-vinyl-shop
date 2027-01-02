// 首頁與「店內挖寶」頁的標題、說明、分享預覽、結構化資料（部署時由 scripts/pages-build.sh 呼叫）。
// 為什麼不直接寫在 index.html：/tune/ 與 /tune-lab/ 也是拿 index.html 複製出來、各自換上自己的標題，
// 寫死在裡面會變成一頁兩套 description。所以順序是「先做那兩頁，再跑這支」。
//   ・dist/index.html         加上首頁自己的
//   ・dist/records/index.html 複製首頁、換成店內挖寶的，並附一份純文字清單給沒有 JS 的訪客與讀原始碼的搜尋引擎
// repo 裡的 records/index.html 是本機開發用的轉址頁（→ /#records），正式站會被這支的輸出蓋掉。
//   用法：node scripts/build-home-meta.mjs dist
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Shop = require('../dip-shop.js');
const out = process.argv[2] || 'dist', SITE = 'https://dipvinyl.tw';
const src = fs.readFileSync(`${out}/index.html`, 'utf8');
const read = f => JSON.parse(fs.readFileSync(`${out}/data/shop/${f}.json`, 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const swap = (h, from, to) => { if (h.split(from).length !== 2) throw new Error('index.html 裡要剛好一處：' + from); return h.replace(from, () => to); };

const inv = read('inventory'), cards = read('cards'), pending = read('pending-meta');
const recs = Shop.merge([], inv.items, { items: inv.items, seed: cards.rows, names: cards.names, pending: pending.items || {} });
if (!recs.length) throw new Error('店內清單是空的，不像對的');
if (recs.length < 10) console.warn(`⚠ 店內清單只有 ${recs.length} 張，請確認 data/shop/inventory.json 是不是對的（照樣部署）`);

const head = (o) => [
  `<title>${esc(o.title)}</title>`,
  `  <meta name="description" content="${esc(o.desc)}">`,
  // 首頁也是每張唱片的分享連結（/?album=…）打開的那一份：寫死首頁的網址，臉書會把每張唱片都當成首頁。
  // 所以首頁不寫 og:url，正本網址由網頁自己照網址填
  o.path === '/'
    ? `  <script>(function(){var a=/[?&]album=(\\w+)/.exec(location.search),l=document.createElement('link');l.rel='canonical';l.href='${SITE}/'+(a?'?album='+a[1]:'');document.head.appendChild(l)})()</script>`
    : `  <link rel="canonical" href="${SITE}${o.path}">`,
  '  <meta property="og:site_name" content="沾記唱片 dip vinyl shop">',
  '  <meta property="og:type" content="website">',
  '  <meta property="og:locale" content="zh_TW">',
  `  <meta property="og:title" content="${esc(o.og)}">`,
  `  <meta property="og:description" content="${esc(o.desc)}">`,
  ...(o.path === '/' ? [] : [`  <meta property="og:url" content="${SITE}${o.path}">`]),
  `  <meta property="og:image" content="${SITE}/${o.img}">`,
  '  <meta property="og:image:width" content="1200">',
  '  <meta property="og:image:height" content="630">',
  '  <meta name="twitter:card" content="summary_large_image">',
  ...(o.ld ? [`  <script type="application/ld+json">${JSON.stringify(o.ld).replace(/</g, '\\u003c')}</script>`] : []),
].join('\n');

const TITLE = '<title>dip vinyl shop</title>';
const home = swap(src, TITLE, head({
  path: '/', title: '沾記唱片 dip vinyl shop', og: '沾記唱片', img: 'og-home-v2.png',
  desc: `歌荒了？沾記幫你挖一張。黑膠唱片架上 ${recs.length} 張，目前於水星藝大書店寄售中；也可以打開「歌荒救星」，用頻率、心情或類型，從 ${Number(cards.pool).toLocaleString('en-US')} 張專輯裡找一張來聽。`,
  ld: [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: '沾記唱片', alternateName: ['dip vinyl shop', 'dip vinyl'], url: SITE + '/' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: '沾記唱片', alternateName: 'dip vinyl shop', url: SITE + '/', logo: SITE + '/icons/icon-512.png', sameAs: ['https://www.instagram.com/dip.vinyl/'] },
  ],
}));

// 清單照藝人排，純文字；有 JS 的人看到的是封面牆（每次打開都亂數）
const list = recs.slice().sort((a, b) => a.artist.localeCompare(b.artist, 'zh-Hant')).map(r =>
  `<li><a href="/?album=${Shop.albumCode(r.artist, r.album)}">${esc(r.artist)}《${esc(r.album)}》</a>${r.year ? `（${r.year}）` : ''}${r.price ? ' ' + Shop.money(r.price) : ''}</li>`).join('\n');
let shop = swap(src, TITLE, head({
  path: '/records/', title: '店內挖寶 — 沾記唱片 dip vinyl shop', og: '店內挖寶', img: 'og-records.png',
  desc: `沾記唱片架上的 ${recs.length} 張黑膠，目前於水星藝大書店寄售中：${Shop.genreCounts(recs).slice(0, 5).map(g => g.zh).join('、')}。附價格與介紹，大多能直接試聽。`,
}));
shop = swap(shop, '<div class="rec-grid" id="recGrid"></div>', `<div class="rec-grid" id="recGrid"></div>
  <noscript><style>.view.show,#recordsView{display:block}#homeHub{display:none}</style><ul class="rec-plain">
${list}
</ul></noscript>`);

fs.writeFileSync(`${out}/index.html`, home);
fs.mkdirSync(`${out}/records`, { recursive: true });
fs.writeFileSync(`${out}/records/index.html`, shop);
console.log(`✓ 首頁與店內挖寶頁的分享資料：架上 ${recs.length} 張、卡池 ${cards.pool} 張`);

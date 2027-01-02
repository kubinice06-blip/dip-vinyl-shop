/* 全站共用的導覽列與像素圖示（2026-12-23）。
 *
 * 圖示五張都是照店主提供的原圖逐格描出來的（找一張來聽、店內挖寶、品味生死鬥、你的收藏、放大鏡），
 * 原本寫死在 index.html；導覽列要在首頁以外的頁面（唱片櫃 /shelf/、找不到頁面）一起出現，所以搬到這支共用。
 * 改圖請照原圖重描，不要憑印象畫（前六版都不像，見 PROJECT_MEMORY）。
 *
 * 歌荒救星五個玩法的小圖示（tune／quiz／genre／artist／random）也放在這裡，首頁與店內挖寶頁用。
 *
 *   DipNav.icon(name, size)   回一段 <svg>；黑色格子是 currentColor，深色底會自動反白
 *   DipNav.mountIcons(root)   把 [data-hubico] 補上圖示
 *   DipNav.inApp()            在哪個 App 裡面開的（LINE、Instagram⋯），一般瀏覽器回空字串；Google 不准在那裡登入
 *   DipNav.mount(active, mine) 在 <body> 開頭插入整條頂欄與導覽；給 mine 就再加「你的收藏」三個子分頁
 *                              （index.html 自己有寫死的 HTML，不走這支）
 */
(function (global) {
  'use strict';
  const HUB_PIX = {
    // 直接照抄店主提供的 find_a_record.jpg：由 scratchpad/trace.js 逐格讀取原圖像素轉成，
    // 不是憑印象重畫（憑印象畫了六版都不像，這點別再重蹈覆轍）
    pick: [
      '................................', '.................kkkkkkkkkk.....', '..............kkkkssssssssk.....',
      '...........kkkksssssssssssk.....', '..........kkssssssssssssssk.....', '.........kksssssssssssssssk.....',
      '........kkssssssssssssskkkk.....', '........kssskkkssssssskk........', '.......kssskwwkkssssskk.........',
      '.......ksskkkkkksssssk..........', '.......kskkkkkkksssskk..........', '.......kkkkkkkkkssskk...........',
      '.......kkkkskkkssskkkk..........', '......kkksskkkssskkkkkk.........', '......kkskkkkksskkkkkkkk........',
      '.....kkskkkskksskkkkkkkkk.......', '.....kskkkskkkkkkkkkkkkkk.......', '....kkskkskkkwwwkkkkkkkkkk......',
      '....kkkkkkkkwwwwwkkkkkkkkk......', '....kkkkkkkkwwwwwkkkkkkkkk......', '....kkkkkkkkwwkwwkkkkkkkkk......',
      '....kkkkkkkkwwwwwkkkkkkkkk......', '....kkkkkkkkkwwwkkkkskskkk......', '.....kkkkkkkkkkkkkkskkskk.......',
      '.....kkkkkkkkkkkksskkskkk.......', '......kkkkkkkkkkkkkkskkk........', '.......kkkkkkkkkkkkskkk.........',
      '........kkkkkkkkksskkk..........', '........kkkkkkkkkkkkk...........', '..........kkkkkkkkk.............',
      '................................', '................................',
    ],
    // 交叉雙劍（品味生死鬥）：刀身 2 格寬、金護手與刀身垂直、握把與金劍柄頭。
    // 刀身畫 3 格寬會讓交叉處糊成一團；45 度斜線要沿軸鋪實心方塊，用垂直位移會變點狀虛線
    // 兩張唱片對撞（品味生死鬥）：直接照抄店主提供的 battle.jpg，
    // 由 scratchpad/trace2.js 逐格讀取原圖像素轉成（原圖就是 49 格見方）
    battle: [
      '.................................................', '.................................................', '.................................................',
      '.................................................', '..............kkkkkkkk...........................', '............kkkkkkkkkkkk.........k...............',
      '..........kkkkkkkkkkkkkkkk......kkk...k..........', '.........kkkkkkkkkkkkkkkkkk.....kkk...k..........', '........kkkkkkkkkkkkkkkkkkkk.....kk..k...........',
      '.......kkkkkkkkkkkkkkkkkkkkkk....k...k.....k.....', '......kkkkkkkkkkkkkkkkkkkkkkkk......k.....k......', '.....kkkkkkkkkkkkkkkkkkkkkkkkkk....k.....k.......',
      '.....kkkkkkkkkkkkkkkkkkkkkkkkkk....k....k........', '.....kkkkkkkkkkrrrrrrkkkkkkkkkk...k....k.........', '....kkkkkkkkkkrrrrrrrrkkkkkkkkkk..k...k..........',
      '....kkkkkkkkkrrrrrrrrrrkkkkkkkkk....k....kkgk....', '....kkkkkkkkkrrrrrrrrrrkkkkkkkkk.........kggk....', '....kkkkkkkkkrrrrrrrrrrkkkkkkkkk.....kk..kkk.....',
      '....kkkkkkkkkrrrrrrrrrrkkkkkkkkwkkkk.............', '....kkkkkkkkkkrrrrrrrrkkkkkkkkwkkwwwkkk..........', '.....kkkkkkkkkkrrrrrrkkkkkkkwwkwwwkkwwwk.........',
      '.....kkkkkkkkkkkkkkkkkkkkkkwwkkkkkwwwwwwk........', '......kkkkkkkkkkkkkkkkkkkkkwkkkkwwwkkwwwwk.......', '......kkkkkkkkkkkkkkkkkkkkwkwkwwkwwwwwwwwwk......',
      '.......kkkkkkkkkkkkkkkkkkwkwwwwwwkkwwwwwwwk......', '........kkkkkkkkkkkkkkkkwkwwwwwwwwwwwwwwwwwk.....', '.........kkkkkkkkkkkkkkwkwkwwkkkkkwwwwwwwwwk.....',
      '..........kkkkkkkkkkkkwwkwkwkgggggkwwwwwwwwwk....', '............kkkkkkkkkwwkwwwkgggggggkwwwwwwwwk....', '..............kkkkkwwwkkwwkgggggggggkwwwwwwwk....',
      '......kk...k......kkwwwwwwkggggkggggkwwwwwwwk....', '.....kkkk.....k...kkwkwwkwkgggggggggkwwwwwwwk....', '.....kkkk........kkwwkwwkwkgggggggggkwwwwwwwk....',
      '...........k.....kwwkwwkwwkggggggggkwwwwwwwwk....', '..........kk.....kwkkwwkwwwkggggggkkwwwwwwwwk....', '.........k......k.kkwwwkwwwwkgggggkwwwwwwwwk.....',
      '.............k.....kwwwwwwwwwkkkkwwwwwwwwwwk.....', '............k.......kwwwwwwwwwwwwwwwwwwwwwk......', '...........k........kwwwwwwwwwwwwwwwwwwwwwk......',
      '..........k.....kk...kwwwwwwwwwwwwwwwwwwwk.......', '.........k.....k.k....kwwwwwwwwwwwwwwwwwk........', '........k......k.k.....kwwwwwwwwwwwwwwwk.........',
      '.......k.........k......kkwwwwwwwwwwwkk..........', '..........................kkwwwwwwwkk............', '............................kkkkkkk..............',
      '.................................................', '.................................................', '.................................................',
      '.................................................',
    ],
    // 兩層唱片櫃（你的收藏），上層一張金色的是你的招牌盤。
    // 刻意畫小：墨水佔滿畫布時，跟其他圖示並排會顯得特別大
    crate: [
      '................................', '................................', '................................',
      '................................', '....kkkkkkkkkkkkkkkkkkkkkkkkkk..', '....k........................k..',
      '....k.k..k..k..g..k..k..k..k.k..', '....k.k..k..k..g..k..k..k..k.k..', '....k.k..k..k..g..k..k..k..k.k..',
      '....k.k..k..k..g..k..k..k..k.k..', '....k.k..k..k..g..k..k..k..k.k..', '....k.k..k..k..g..k..k..k..k.k..',
      '....k.k..k..k..g..k..k..k..k.k..', '....k.k..k..k..g..k..k..k..k.k..', '....k........................k..',
      '....kkkkkkkkkkkkkkkkkkkkkkkkkk..', '....k........................k..', '....k.k..k..k..k..k..k..k..k.k..',
      '....k.k..k..k..k..k..k..k..k.k..', '....k.k..k..k..k..k..k..k..k.k..', '....k.k..k..k..k..k..k..k..k.k..',
      '....k.k..k..k..k..k..k..k..k.k..', '....k.k..k..k..k..k..k..k..k.k..', '....k.k..k..k..k..k..k..k..k.k..',
      '....k.k..k..k..k..k..k..k..k.k..', '....kkkkkkkkkkkkkkkkkkkkkkkkkk..', '......k....................k....',
      '......k....................k....', '................................', '................................',
      '................................', '................................',
    ],
    // 唱片箱（店內挖寶）：45 度等角的木頭唱片箱，裡面插滿直立唱片，照店主 2026-10-07 手繪草圖。
    // 木色四階（o 亮面、b 高光、n 暗面、m 深木輪廓／接縫／提把孔）；唱片黑封套＋灰頂邊與書背，金、紅各一張點綴。
    // 由 scripts/icons/gen-shopcrate.py 用等角投影產生，改圖請改生成器再貼回。
    shopcrate: [
      '................................', '................................', '................................',
      '................................', '................................', '................................',
      '............kkdkd...............', '........kd..rrkkdkd.............', '........gkkddrrrkkdkd...........',
      '........gggkkddrrrkkdkd.........', '......kdgggggkkddrrrkkdkd.......', '......kkkdgggggkkddrrrkkdkd.....',
      '.....mkkkkkdgggggkkddrrrdkd.....', '...mm.kkkkkkkdgggggkdkdrdkd.....', '...mb.kkkkkkkkkdggggdkdrdkdmm...',
      '...mobbkkkkkkkkkkdggdkdrdkdoom..', '...mooobbkkkkkkkkkdgdkdrdoonnm..', '...mooooobbkkkkkkkdgdkdoonnnnm..',
      '...mnoooooobbkkkkkdgdoonnnnnnm..', '...monnoooooobbkkkdoonnmmnnmmm..', '...mooonnoooooobboonnmmnnmmnnm..',
      '...mooooonnoooooomnnnnnmmnnnnm..', '...mmoooooonnoooomnnnmmnnnnnnm..', '.....mmoooooonnoomnmmnnnnnnmmm..',
      '.......mmoooooonnmmnnnnnnmm.....', '.........mmoooooomnnnnnmm.......', '...........mmoooomnnnmm.........',
      '.............mmoomnmm...........', '...............mmmm.............', '.................m..............',
      '................................', '................................',
    ],
    // 放大鏡（搜尋專輯）：刻意畫小一圈——墨水佔滿畫布時，跟其他圖示並排會顯得特別大
    lens: [
      '................................', '................................', '................................',
      '................................', '..........kkk...................', '........kkkkkkk.................',
      '......kkk.....kkk...............', '......kk.......kk...............', '.....kkggg......kk..............',
      '.....k.ggg.......k..............', '....kk...........kk.............', '....kk...........kk.............',
      '....kk...........kk.............', '.....k...........k..............', '.....kk.........kk..............',
      '......kk.......kkk..............', '......kkk.....kkkkk.............', '........kkkkkkkkkkkk............',
      '..........kkk...kkkkk...........', '.................kkkkk..........', '..................kkkkk.........',
      '...................kkkk.........', '....................kkk.........', '................................',
      '................................', '................................', '................................',
      '................................', '................................', '................................',
      '................................', '................................',
    ],
    // ── 歌荒救星五個玩法（2026-12-24，28×28 格，用 28px 畫＝一格 1px，跟上面同粗細、同一組顏色）。這五張不是照原圖描的，要換掉改這裡就好
    // 頻率光譜：音響上跳動的燈條
    tune: [
      '............................', '............rrrr............', '............rrrr............',
      '............................', '............gggg............', '............gggg............',
      '............................', '............gggg......gggg..', '............gggg......gggg..',
      '............................', '.......kkkk.kkkk......kkkk..', '.......kkkk.kkkk......kkkk..',
      '............................', '.......kkkk.kkkk.kkkk.kkkk..', '.......kkkk.kkkk.kkkk.kkkk..',
      '............................', '.......kkkk.kkkk.kkkk.kkkk..', '.......kkkk.kkkk.kkkk.kkkk..',
      '............................', '..kkkk.kkkk.kkkk.kkkk.kkkk..', '..kkkk.kkkk.kkkk.kkkk.kkkk..',
      '............................', '..kkkk.kkkk.kkkk.kkkk.kkkk..', '..kkkk.kkkk.kkkk.kkkk.kkkk..',
      '............................', '..kkkk.kkkk.kkkk.kkkk.kkkk..', '..kkkk.kkkk.kkkk.kkkk.kkkk..',
      '............................',
    ],
    // 心情選歌：占卜球裡一張黑膠（2026-12-28 店主：占卜球從猜你喜歡換過來，愛心換成唱片）
    quiz: [
      '............................', '............................', '........................g...',
      '...........kkkkkk......ggg..', '...g.....kk......kk.....g...', '..ggg..ke..........kk.......',
      '...g..ke.............k......', '......ke...kkkkkk....k......', '.....ke...kkkkkkkk....k.....',
      '.....ke..kkdkkkkkkk...k.....', '....k.e.kkdkkkkkkkkk...k....', '....k.e.kkkkrrrrkkkk...k....',
      '....k...kkkkrwwrkkkk...k....', '....k...kkkkrwwrkkkk...k....', '....k...kkkkrrrrkkkk...k....',
      '....k...kkkkkkkkkdkk...k....', '.....k...kkkkkkkdkk...k.....', '.....k....kkkkkkkk....k.....',
      '......k....kkkkkk....k......', '......k..............k......', '.......kk..........kk.......',
      '.........kk......kk.........', '.......kkkkkkkkkkkkkk.......', '.....knoooooooooooooonk.....',
      '.....knnnnnnnnnnnnnnnnk.....', '....knoooooooooooooooonk....', '....knnnnnnnnnnnnnnnnnnk....',
      '.....kkkkkkkkkkkkkkkkkk.....',
    ],
    // 類型挑片：一疊封套，後面露出紅色的分類標
    genre: [
      '.................rrrrrrrr...', '.................rrrrrrrr...', '.................rrrrrrrr...',
      '.................rrrrrrrr...', '........kkkkkkkkkrrrrrrrrk..', '........k................k..',
      '........k................k..', '.....kkkkkkkkkkkkkkkkkk..k..', '.....kggggggggggggggggk..k..',
      '.....kggggggggggggggggk..k..', '..kkkkkkkkkkkkkkkkkkggk..k..', '..k................kggk..k..',
      '..k................kggk..k..', '..k.....dkkkkk.....kggk..k..', '..k....dkkkkkkk....kggk..k..',
      '..k...kkkkkkkkkk...kggk..k..', '..k..kkkkkkkkkkkk..kggk..k..', '..k..kkkkkggkkkkk..kggk..k..',
      '..k..kkkkg..gkkkk..kggk..k..', '..k..kkkkg..gkkkk..kggk..k..', '..k..kkkkkggkkkkk..kggk..k..',
      '..k..kkkkkkkkkkkk..kggkkkk..', '..k...kkkkkkkkkk...kggk.....', '..k....kkkkkkkd....kggk.....',
      '..k.....kkkkkd.....kkkk.....', '..k................k........', '..k................k........',
      '..kkkkkkkkkkkkkkkkkk........',
    ],
    // 猜你喜歡：三位藝人（2026-12-28 店主從十個提案裡選的 3 號）
    artist: [
      '............................', '............................', '............................',
      '.............kk.............', '...........kkrrkk...........', '..........krrrrrrk..........',
      '.....kk...krrrrrrk...kk.....', '...kkeekkkrrrrrrrrkkkeekk...', '...keeeekkrrrrrrrrkkeeeek...',
      '..keeeeeekkrrrrrrkkeeeeeek..', '..keeeeeekkrrrrrrkkeeeeeek..', '...keeeek..kkrrkk..keeeek...',
      '...kkeekk....kk....kkeekk...', '.....kk..kkkkkkkkkk..kk.....', '...kkkkkkrrrrrrrrrrkkkkkk...',
      '..keeeekrrrrrrrrrrrrkeeeek..', '.keeeeekrrrrrrrrrrrrkeeeeek.', '.keeeeekrrrrrrrrrrrrkeeeeek.',
      '.keeeeekrrrrrrrrrrrrkeeeeek.', '.keeeeekrrrrrrrrrrrrkeeeeek.', '.keeeeekrrrrrrrrrrrrkeeeeek.',
      '.keeeeekrrrrrrrrrrrrkeeeeek.', '.keeeeekrrrrrrrrrrrrkeeeeek.', '.kkkkkkkrrrrrrrrrrrrkkkkkkk.',
      '.......krrrrrrrrrrrrk.......', '.......kkkkkkkkkkkkkk.......', '............................',
      '............................',
    ],
    // 直接來一張：骰子
    random: [
      '............................', '............kkkk............', '..........kk....kk..........',
      '........kk........kk........', '......kk............kk......', '....kk.......rr.......kk....',
      '..kk........rrrr........kk..', '..kk........rrrr........kk..', '..k.kk.......rr.......kkek..',
      '..k...kk............kkeeek..', '..k.....kk........kkeeeeek..', '..k..kk...kk....kkeeeeeeek..',
      '..k..kk.....kkkkeeeeekkeek..', '..k..kk......kkeeeeeekkeek..', '..k..........kkeekkeekkeek..',
      '..k..........kkeekkeeeeeek..', '..k..........kkeekkeeeeeek..', '..k..........kkeeeeeeeeeek..',
      '..k..........kkeeeeeekkeek..', '..k......kk..kkeeeeeekkeek..', '..k......kk..kkeekkeekkeek..',
      '..kk.....kk..kkeekkeeeeekk..', '....kk.......kkeekkeeekk....', '......kk.....kkeeeeekk......',
      '........kk...kkeeekk........', '..........kk.kkekk..........', '............kkkk............',
      '............................',
    ],
  };
  function hubPixSvg(rows, size) {
    // o／b／n／m：唱片箱的木色（亮面／高光／暗面／深木），2026-10-07
    const pal = { k: 'currentColor', g: '#b8860b', s: '#e8b48c', r: '#c11628', w: '#fff', d: '#888', e: '#d8d8d8', o: '#c08a52', b: '#e0b480', n: '#8f5f32', m: '#5c3a1c' };
    const w = rows[0].length, h = rows.length;
    const d = {};      // 同一個顏色的格子併成一條路徑（一格一個方塊的話，一張圖示就要三四百個節點）
    rows.forEach((row, y) => {
      for (let x = 0, n; x < row.length; x += n) {
        for (n = 1; row[x + n] === row[x];) n++;
        if (pal[row[x]]) d[row[x]] = (d[row[x]] || '') + `M${x} ${y}h${n}v1h-${n}z`;
      }
    });
    const rects = Object.keys(d).map(c => `<path fill="${pal[c]}" d="${d[c]}"/>`).join('');
    return `<svg width="${size}" height="${Math.round(size * h / w)}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }
  const icon = (name, size) => (HUB_PIX[name] ? hubPixSvg(HUB_PIX[name], size || 32) : '');
  function mountIcons(root) {
    (root || document).querySelectorAll('[data-hubico]').forEach(el => {
      if (el.querySelector('svg')) return;
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.hubico, Number(el.dataset.icoSize) || 32));
    });
  }

  // 順序＝原本首頁由上到下的順序；名稱都是既有的，不另外取新名字
  const ITEMS = [
    ['home', '/', 'pick', '歌荒救星'],
    ['records', '/records/', 'shopcrate', '店內挖寶'],
    ['pvp', '/pvp.html', 'battle', '品味生死鬥'],
    ['album-search', '/#album-search', 'lens', '搜尋專輯'],
    ['collection', '/shelf/', 'crate', '你的收藏'],
  ];
  function navHtml(active) {
    return ITEMS.map(([id, href, ico, name]) =>
      `<a class="nav-item${id === active ? ' on' : ''}" href="${href}" data-nav="${id}"${id === active ? ' aria-current="page"' : ''}><span class="nav-ico" data-hubico="${ico}"></span><span class="nav-name">${name}</span></a>`).join('');
  }
  // 「你的收藏」三個子分頁，都在 /shelf/ 這一頁裡切換
  const MINE = [['collection', '/shelf/', '我的唱片櫃'], ['history', '/shelf/#history', '我的抽卡紀錄'], ['sky', '/shelf/#sky', '星圖']];
  const mineHtml = active => `<h1 class="view-title">你的收藏</h1><nav class="mine-tabs" aria-label="你的收藏">${MINE.map(([id, href, name]) =>
    `<a href="${href}"${id === active ? ' class="on" aria-current="page"' : ''}>${name}</a>`).join('')}</nav>`;
  // 購物車存在瀏覽器裡（index.html 的 dipCart_v1），這幾頁只看數量，點了回主站打開
  function cartHtml() {
    let n = 0;
    try { n = JSON.parse(localStorage.getItem('dipCart_v1') || '[]').length; } catch (e) { /* 壞掉就當沒有 */ }
    return n ? `<div class="topbar-right"><a class="cart-btn" href="/#cart" aria-label="購物車，${n} 張">購物車 <span class="cart-count">${n}</span></a></div>` : '';
  }
  function mount(active, mine) {
    const bar = document.createElement('header');
    bar.className = 'site-top';
    bar.innerHTML = `<a class="site-logo" href="/" aria-label="沾記唱片，回首頁"><img alt="沾記唱片" src="/logo-tc.png?v=5" width="143" height="32"></a><nav class="site-nav" aria-label="主選單">${navHtml(active)}</nav>${cartHtml()}`;
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.classList.add('has-nav');
    mountIcons(bar);
    if (!mine) return;
    const head = document.createElement('div');
    head.className = 'mine-head';
    head.innerHTML = mineHtml(mine);
    bar.after(head);
  }

  const inApp = () => { const u = navigator.userAgent; return /Line\//i.test(u) ? 'LINE' : /Instagram/i.test(u) ? 'Instagram' : /FBAN|FBAV|FB_IAB/i.test(u) ? 'Facebook' : /Barcelona|Threads/i.test(u) ? 'Threads' : ''; };
  global.DipNav = { icon, mountIcons, mount, navHtml, ITEMS, inApp };
})(window);

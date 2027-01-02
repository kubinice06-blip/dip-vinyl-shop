唱片櫃：怎麼加畫面、資料從哪裡來
================================

/shelf/ 是一頁，裡面三個分頁：唱片櫃（#shelf）、抽卡紀錄（#history）、星圖（#sky，#sky/代號 直接停在那一張）；打開一張是 #open/代號。
檔案照 index.html 的順序載：
  /dip-shelf-store.js  收藏的資料層（首頁也用同一支）：訪客存這台裝置、會員存雲端、登入併進來、刪除復原、抽卡紀錄。不碰畫面
  core.js   底：狀態、元件、放歌、面板、網址　live.js  把真資料填成畫面要的樣子　fire.js  登入
  shelf 唱片櫃　deck 唱盤機　turntable 畫唱盤的　open 打開自己的一張　album 還沒收的那張　sky 星圖　find 篩選、選平台　mine 訪客、空櫃、抽卡紀錄、抽卡券、登入併入
設計稿（74 個畫面，含還沒做的清單、多選、匯入匯出、想要清單、九宮格、用唱片櫃猜）在 git 歷史 3401cb94e 的 shelf-lab/。

真資料（都在 window.SHELF，寫成 H；H.live 是 live.js）
-----------------------------------------------------
  H.items  自己的唱片，新到舊。同一張永遠是同一個物件，就地改欄位，改完 H.emit('change')。不要自己 splice，要收要拿掉走下面的 H.collect／H.remove
  一張唱片有：id 短代碼（網址、data-* 都用它）　doc 資料庫代號（藝人|片名）　rec 原始那筆　no 第幾張　at 收的時間（0＝很舊、不知道）　t {y,m,d}
      artist album year(0＝不知道) genres[] stars[經典,冷門,硬蕊]（全 0＝還沒評分） tier apex cell('' ＝不知道) pos[3 個 0–100]｜null  spine '#hex'｜''
      cover 500 寬、coverS 300 寬、url 原圖（都可能是 ''）　source note count reel(IG 貼文) desc（不一定有，H.live.desc(x) 去問）
      preview 有沒有試聽　dir {apple,spotify,bandcamp} 有沒有直連　apple spotify bandcamp 直連網址（比 dir 晚到）　known 在不在卡池
      price 店裡有而且有標價｜null　net 可不可以線上訂　shop 店裡那一筆（dip-shop.js 的格式：itemId price online condition edition…）｜null
      ⚠ year、tier、cell、pos、stars 都可能沒有，每個地方都要想到；很舊的收藏 at、source 也沒有
  H.live.of({ artist, album, cover })  任何一張（不一定收過）變成唱片物件，拿去給 H.card／H.goBtn 用　H.live.bare(藝人, 片名) 同上沒有封面
  H.live.see([唱片…])  去問後台校正、補封面。畫好之後 H.emit('painted', 容器) 就會自動問畫面上 <article data-id> 的那些，通常不用自己叫
  H.live.desc(x) → Promise 介紹全文　H.live.like(x, 6) → Promise 跟這張像、還沒收的幾張（會載卡池檔與名字）
  H.live.pool() → Promise 整個卡池 { n, hash, year, genres, stars, flags, pos }（欄位見 scripts/build-shelf-data.mjs 開頭；pos 是三欄連著放：pos[i], pos[i+n], pos[i+2n]）；H.live.bin 載好了沒　H.live.factAt(i) 第 i 筆攤開　H.live.nameOf(代號) → Promise 卡池那一列
  H.live.loadShop() / H.live.shop 店裡的清單 / H.live.shopSure 能不能線上訂問到了 / H.on('shop')
  身分：H.live.ST.who 'guest'｜'member'　ST.known 登入狀態確定了沒　H.live.waiting 還不知道櫃子裡有什麼（這時不要說「是空的」）　H.live.offline 連不上雲端
  H.live.login()／logout()　登入完走 H.on('login', r)：r null＝登出了；{ asked 是客人剛按的, before 登入前這台裝置有幾張, added:[資料庫代號…], dup:[…], left 沒併完剩幾張 }
  H.live.retry()　連不上的時候再連一次，沒併完的也接著放進來。回連上了沒；登入的程式根本沒載到回 null（要整頁重開）
  H.on('inapp', 名字)  在 LINE、Instagram 裡面開的，Google 不准在那裡登入，要請客人用外部瀏覽器開
  H.on('offline')  連不上　H.on('nosave', { x, source, o, why })  收不進去：why 'full' 訪客滿了｜'nosave' 瀏覽器不讓存｜'error' 沒連上
  抽卡紀錄：H.live.ST.draws.list() → [{ id, type, artist, album, reason, at?, cover?, coverData?（舊的，存圖）, date? }]，新到舊；clear() 回清掉的那些，save(陣列) 放回去
      舊的沒有 at，用 Number(id)（那是時間）
  新手禮、抽卡券：H.live.gift() 有沒有　H.live.tickets() 券的陣列（tier：hall pearl heresy random3）　H.live.draw('gift'｜'ticket') → Promise 那一張｜null（抽好、收好、扣掉都做完了）

最短的例子
----------
  (function (H) {
    H.screen({ id: 'history', title: '抽卡紀錄', tab: 'history', enter(el, arg, { fresh }) { el.innerHTML = '…'; H.emit('painted', el); }, leave() {} });      // 一整頁，tab 是哪個分頁，'' ＝不顯示標題與分頁
    H.screen({ id: 'filter', title: '篩選', over: 'shelf', enter(el, arg, o) { H.sheet({ … }); } });      // 蓋在唱片櫃上面，後面的會留著。over 可以是函式
    H.action('filter', () => H.go('filter'));
  })(window.SHELF);
screen 還可以給 nav（導覽亮哪一格，不寫就是「你的收藏」）、solo: true（不要頂欄、導覽、唱盤機）、hash（網址上的名字，不寫就是 id）。
fresh：直接從網址進來的是 true；自己點進來、按上一頁的是 false。
H.sheet／H.page 要在 enter 裡馬上開，不要等資料回來才開：晚開的會被當成臨時面板，多疊一筆上一頁。先開，資料到了用 set({ html }) 換。
離開的畫面只是藏起來，DOM 還在：找東西用 el.querySelector，不要用 document.querySelector。

狀態
----
  H.state：{ app 平台, view, sort, q, genre, dec, cell, src, tier（四個是 Set）, shop }。改完 H.emit('change')。app、view、sort 記在這台裝置（H.mem／H.memo）
  H.get(代號或唱片)　H.has(x)　H.list() 照目前篩選排序的順序　H.sections() 同上但分段
  H.pass(x, 跳過哪項)　H.count('cell', x => x.cell) 每個選項剩幾張　H.nFilter()　H.facet() 一句話（H.facet('q') 不含搜尋的字）　H.clear()
  H.hits() 只看搜尋的字有幾張　H.loosen() 曲風、篩選放回全部，搜尋的字留著
  H.match(x, 打的字)　H.words(打的字) → 拆好的字　H.norm(字) 比對用：大小寫、空白、標點、附加符號都拿掉；注音沒選完字（e.isComposing）不要找

收進唱片櫃（每個入口都走這裡。都是 async）
  await H.collect(x, 'search', o)  收，再跳「收進唱片櫃了，第 101 張。」＋「去看」。回那一張；被擋下來、沒收成回 null。畫面會先畫上去，沒寫成再拿掉
      o.undo: true 或 fn   按鈕換成「復原」　o.wait 等動畫幾毫秒再說　o.quiet 不說話　o.drawId 哪一次抽卡　o.note 心情選歌那段話
  await H.add(x, 來源, o)    只收，不說話　await H.unadd(x) 反悔　H.said(x, o) 只要那句話　H.remove(x) 拿掉＋復原 8 秒
  H.before('add', fn(x, 來源, o))  收之前問一聲，回 false 就不收　H.after('add', fn(x, 來源))  收好以後；自己有話要說就回 false，那句「收進唱片櫃了」不跳
  H.know(x) 登記一張（H.live.of 已經會做）　H.locate(x) 回唱片櫃捲到那一張

名字與寫法
----------
  名字對照：H.GENRE H.TIER H.NAMES（心情八格）H.CELL（八格顏色）H.SRC（[短, 側標上的長句]）H.APPS H.DEC H.SORT
  H.nt(1000) → NT$1,000　H.zhDate(x.t) → 二〇二六年十二月二十二日　H.esc(字)　H.cut(片名, 22) 太長的截斷（中文算兩格）
          號碼一律寫「第 94 張」，不補零

元件（都回一段 HTML，放進去就會動）
------------------------------------
  H.card(x, { foot, sub, obi, cls, w, eager })  封面格。外面包 <div class="grid">。foot 換掉「去聽／ⓘ」那排，sub 換掉年份
  H.row(x, { foot })                            清單一行
  H.cover(x, 大概多寬px)                        只有封面；抓不到圖會換成黑底片名
  H.obi({ text:'剛收的', no:101 })              貼在封面左緣的側標（外層要 position:relative），下面會寫成直排的「第／101／張」
  H.nth(94)　H.nth(100, '')                     那三行字本身，自己畫側標時用；第二個是一共幾張（不寫「第」）
  H.obi(x)                                      打開一張那條寬側標：號碼、日期、來源、×2、等級。寬高你定，它是直的 flex
  H.spines([唱片…], { pitch:6 有縫／4 緊貼, max })  一排書背
  H.secLabel('爵士', [唱片…])                     段頭＋書背，後面虛線拉到張數；第二個不給就是虛線；給數字就只寫張數（{ unit:'個' }）。下面留 8px
  H.btn('收進唱片櫃', '屬性', 'btn-k btn-w')     btn-k 米白主鈕（一個畫面一顆）、不寫是次鈕、btn-w 滿寬。停用加 disabled
  H.check('八〇年代', true, 'data-act="x"', 7)   勾選格，外面包 <div class="chs">
  H.seg([['a','年代'],['b','心情',8]], 'a', k => `data-act="tab" data-arg="${k}"`)  分段切換
  H.input({ id, icon:'search', ph:'…', value, area:true 多行, attr:'maxlength="300"' })
  H.pick({ title, value, opts:[[鍵, 名字, 張數]], fn(鍵), at 桌機貼著的那顆鈕, note })  單選面板，排序就是它
  H.fields([['發行','1971'],['曲風','爵士']])    一排欄位　H.stars(x) 三軸星星　H.sq('hall') 等級小色塊
  H.goBtn(x, { long:true })                     去聽（沒直連自動變「在 Spotify 找」）　H.link(x, 'apple') → { href, direct, other, short, long }
      選了 Bandcamp 又沒直連：other 是 true，字是「看別的平台」，按了跑 action 'elsewhere' 列出另外三個。一律用 goBtn，不要自己拼 <a>
  H.goAct(x)                                    同一件事，給提示條用：H.toast('沒有試聽。', H.goAct(x))
  H.sheet({ title, html, foot, at, cls, focus, onClose })  底部面板，桌機是置中小視窗；給 at 就貼著那顆鈕，
                                                右緣對齊外層掛 data-edge 的那一塊（沒有就對齊視窗）；再給 fit: true 就跟 at 一樣寬
  H.page({ html, foot, label, cls, onClose })   手機整頁、桌機大視窗
      兩個都回 { box, body, set({ html }) 換內容, close() }；Esc、點外面、手機上一頁都會關，焦點會還回去。裡面放 data-close 的鈕就是關
      內容區沒有留白，自己包一層 <div style="padding:16px var(--pad)">；整條的列表就不用包。
      在畫面的 enter() 裡開的，關掉＝離開那個畫面；其他時候開的就只是關掉
  H.toast('已拿掉。', { act:'復原', fn, ms, href })  一行放不下，按鈕自己換到第二排。焦點在裡面就不倒數；面板底部有一排鈕（foot）時會自己站到上面
  H.keep(() => 重畫)　重畫以後焦點還在同一顆鈕上（鈕要有 data-*、id 或 href），面板裡也行　H.land() 焦點沒地方去時，給看得到的第一張唱片
      換畫面、按上一頁、關面板的焦點 core 會管：回到離開時按的那顆，找不到給目前的分頁。開面板的鈕掛 aria-haspopup="dialog"，aria-expanded 會自己跟著變
  H.dot('history', '有新的')　分頁和「你的收藏」亮紅點；H.dot('history', false) 關；H.dot('history') 問亮著沒有
  H.setWho('guest'｜'member')　訪客看不到「登出」
  H.px('heart')  像素圖示，一格 2px，顏色跟著文字。有：search grid list info out ok plus x share back sort filter clock
      import export heart heart0 trash pen lock deck（隨便放一張）play stop next left right up down more minus
      up、down 是跟在字旁邊的小箭頭；單獨放在一顆鈕裡用 up2、down2，不要寫 H.px('up', 4) 把小的放大
      站上原本那十張：H.px('quiz', 28)。自己加：H.px.add('名字', '..kk..|.kkkk.|…')

不用寫監聽就會動的屬性
----------------------
  data-play="編號" 放／停　data-open="編號" 打開一張　data-stop　data-next　data-any 隨便放　data-loop　data-close
  data-act="名字" data-arg="…" → 跑 H.action('名字', (arg, 按的那顆) => …)　href="#history" 換畫面
  可以接手的 action：filter 篩選、app 選平台、find-out 去站上搜尋、
  listen 按了去聽（回 true 就擋下連結，例如第一次要先問平台）、elsewhere 看別的平台、album 沒收的那張打開、artist、
  logout 登出、share 分享（data-arg 給編號就是那張的專輯頁；手機叫系統分享單，桌機真的把連結複製起來。H.albumUrl(x) 是那條網址）
  做完一件事要回唱片櫃：H.home()（退回原本那一頁、捲到最上面），H.home(true) 停在原本的地方。不要用 go('shelf')，會多疊一筆上一頁
  唱片櫃留了兩個位置：H.slot('shelf-top') 工具表上面、H.slot('shelf-end') 唱片後面；捲回唱片開頭用 H.toTop()

放歌：H.play(x, { from: 封面元素 })　H.stop()　H.P 狀態（x, st: ''／load／on／end, loop, ask 要客人再點一下才出聲, slow 唱片放好了聲音還沒到）。聲音走站上的 dip-player.js
  放不出來會自己收掉、跳提示條
  手機展開還是一條由 deck.js 決定：螢幕矮於 600、點的那張會被蓋到剩不到三分之一、往下捲 120px，都用一條；按那條一定展開
  事件 H.on('play'|'tick'|'change'|'route'|'painted'|'login'|'shop'|'pool'|'offline', fn)。自己畫了卡片或書背之後 H.emit('painted')，正在放的那張才會變金色：認的是 <article data-id="編號">，會加上 is-on，不用自己補
  底部自己要固定一排東西：H.dock('名字', 高度)，提示條與頁尾會讓開；關掉給 0。唱盤機自己也佔一份

外觀的規矩
----------
  黑底，沒有一塊白。有字的地方後面墊 background: var(--bk)（黑；在面板裡是透明的），星點才不會落在字旁邊像標點；卡片、清單、段頭已經墊好。框用 class="fr"（--pl 是線色，外面留 2px）。一段一段讀的字放進 <p class="say">（對話框）或 class="read"。
  字：思源黑體。--t1 12px 小字、--t2 16px 一般、--t3、--t4 標題；會截斷的字（overflow: hidden），16px 行高至少 22、12–13px 至少 18，不然 g、y 的尾巴會被切掉；點陣字（class="pxt"）只給唱盤機燈牌與秒數、價格標籤。不用粗體，靠顏色：--px-head 片名、--px-hot 現在、--gray 其他、#837a5f 不能按。
  金色只給「現在」：現在選的、正在放的。按鈕要醒目用米白。
  虛線底：.go 與 .lnk 都畫在字下面 3px，要包 <span> 也可以；自己的檔裡把線搬位置的那幾條可以拿掉。
  等級小色塊旁邊一定要有等級的字；封面牆不放，頂點三種直接寫「殿堂 1981」。段頭寫現在看的是什麼（全部、爵士），不寫排序。
  寬度分三段：900 以下手機；900–1179 有左欄、工具表與清單照手機排；1180 以上四格併進第一排、清單八欄。置中用 round(down, …, 1px)，不要停在半個 px。
  橘色（#ffb753）只在唱盤機的秒數、進度格、燈；按鈕的圖示是米白。
  尺寸都是 2 的倍數；不要圓角、漸層、陰影、半透明。動畫用 steps()，120–420ms。可以按的至少 44×44。

還沒收的唱片要開專輯頁：data-act="album" data-arg="代號"（或 data-open），從抽卡紀錄點的再給 data-src（哪個玩法）、data-rid（哪一筆紀錄），收的時候才認得是同一次抽卡。
放歌以前播放器要先有地方待：H.ready()。H.play 自己會叫；自己要先呼叫 DipPlayer.unlock 的地方，前面也要叫一次。
H.unsure()：會員的櫃子還沒讀到。這時候不要說「沒收過」，「收進唱片櫃」也先不給按（按了會多加一張）。
Apple 的直連一律連台灣商店：有沒有看 pool.bin 的旗標 1，名稱與編號在 apple.txt（兩段都要，iPhone 的 App 不跟轉址），網址由 live.js 的 linkUp 補上，不要再放 data-apple-artist（播放器會換成外國商店的網址）。

唱片櫃設計稿：怎麼加畫面
========================

你只碰自己那一組：js/名字.js 與 css/名字.css。名字已經排好（index.html 的 PARTS）：
  open 打開一張　sky 星圖　find 搜尋、篩選、選平台　mine 訪客、空櫃、想要清單、抽卡紀錄
  lists 多選、清單、匯入匯出、加卡池外的　edge 專輯頁收藏鈕、分享圖、用我的唱片櫃猜
shelf（唱片櫃）、deck（唱盤機）、core、turntable、base.css 不要改；少了什麼元件寫在自己的檔裡，順手告訴主設計師。

最短的例子
----------
  (function (H) {
    // 一整頁（自己的分頁）：tab 是上面四個分頁的哪一個 shelf／want／history／sky，'' ＝不顯示標題與分頁
    H.screen({ id: 'want', title: '想要清單', tab: 'want',
      enter(el, arg, o) { el.innerHTML = '<div style="padding:16px var(--pad)">' + H.secLabel('店裡現在有', H.want.filter(x => x.price)) + '<div class="grid">' + H.want.map(x => H.card(x)).join('') + '</div></div>'; },
      leave() {} });

    // 蓋在唱片櫃上面的東西：over:'shelf'，後面的唱片櫃會留著，捲到哪裡不會跑
    H.screen({ id: 'filter', title: '篩選', over: 'shelf',
      enter(el, arg, o) { H.sheet({ title: '篩選', html: '…', foot: H.btn('清掉') + H.btn('看 19 張', 'data-close', 'btn-k') }); } });
    H.action('filter', () => H.go('filter'));      // 唱片櫃那格「篩選」按下去就改成開你這個
  })(window.SHELF);

登記完自動出現在最上面的設計稿切換列，網址是 #id（或自己給 hash）。#open/94 這種後面帶的字會進 arg。
目錄分九組（唱片櫃、放歌、打開一張、找、星圖、整理、想要與紀錄、第一次來與訪客、站上其他地方），哪個畫面在哪一組、排第幾，
都寫在 core.js 的 GROUPS，左右鍵照它走。新畫面要在那裡加一筆，沒寫的會排到最後一組後面。
標題開頭跟組名一樣的（「打開一張：放歌中」）目錄裡會自動省掉前半。

screen 還可以給：
  over: () => '哪一頁'   蓋在哪一頁上面可以現場決定（從星圖打開一張，後面就留星圖）
  nav: 'album-search'    導覽亮哪一格，不寫就是「你的收藏」。導覽的「搜尋專輯」「你的收藏」會留在設計稿裡，不用自己攔
  solo: true             這一頁不要頂欄、導覽、唱盤機（專輯頁）

enter(el, arg, { fresh })：每一種畫面都有第三個參數。從切換列或網址直接進來時 fresh 是 true，這時才把狀態擺成要給店主看的樣子；
客人自己點進來、按上一頁回來時不要動他的狀態。換畫面時 core 會先把篩選排序清回原樣、把歌停掉。
H.sheet／H.page 要在 enter 裡馬上開，不要等資料回來才開：晚開的會被當成臨時面板，多疊一筆上一頁。先開，資料到了用 set({ html }) 換。
同一個畫面的幾種狀態（空的、選了三張的……）各登記一個，店主才翻得到。

離開的畫面只是藏起來，DOM 還在：找東西用 el.querySelector，不要用 document.querySelector。

截圖：網址加 ?bare=1 會藏掉切換列。例：/shelf-lab/?bare=1#want

資料（都在 window.SHELF，下面寫成 H）
------------------------------------
  H.items 櫃子裡 100 張（新到舊）　H.want 想要的　H.next 可以推薦的　H.lists 清單名稱陣列
  H.get(編號或第幾張)　H.has(x)　H.list() 照目前篩選排序的順序　H.sections() 同上但分段
  H.state：{ app 平台, view, sort, q, genre, list, dec, cell, src, tier（四個是 Set）, shop }。改完 H.emit('change')
  H.pass(x, 跳過哪項)　H.count('cell', x => x.cell) 每個選項剩幾張　H.nFilter()　H.facet() 一句話（H.facet('q') 不含搜尋的字）　H.clear()
  H.hits() 只看搜尋的字有幾張　H.loosen() 曲風、篩選、清單放回全部，搜尋的字留著
  H.match(x, 打的字) 這張符不符合，可以打好幾個字（davis blue、豎琴 雨），片名、藝人、備註都算　H.words(打的字) → 拆好的字，標黃底時一個一個標
  H.norm(字) 比對用：大小寫、空白、標點、附加符號都拿掉（bjork＝Björk）。自己做搜尋框時兩邊都過這支；注音沒選完字（e.isComposing）不要找
  H.remove(x) 拿掉＋復原 8 秒　H.inList(x, 名)　H.addList(名)　H.nameBox(輸入框) 清單名字打超過 12 個字就不收（英文、數字算半個）　H.nameLen(字) 算幾個字　x.memo 備註　x.note 那天那段話

收進唱片櫃（每個入口都走這裡）
  H.collect(x, 'search', o)  收，再跳「收進唱片櫃了，第 101 張。」＋「去看」。回那一張；被擋下來回 null
      o.undo: true 或 fn   按鈕換成「復原」（給人還留在原地的畫面：跟這張像的、猜）　o.wait 等動畫幾毫秒再說　o.quiet 不說話
  H.add(x, 來源)             只收，不說話。一樣會問關卡，被擋下來回 null
  H.addMany([…], 來源)       一次收很多張，只重畫一次。回真的收進去的那些
  H.unadd(x 或 […])          當作沒收過（號碼、日期、來源都放回原樣）
  H.said(x, o)               只要那句話
  H.before('add', fn(x, 來源))  收之前問一聲，回 false 就不收：訪客滿 300 張掛這裡
  H.after('add', fn(x, 來源))   收好以後；自己有話要說（第 20 張的提醒）就回 false，那句「收進唱片櫃了」不跳。兩個都回一支拿掉自己的函式
  H.know(x)                  登記一張還沒收的：get 找得到、開得了專輯頁，但不在櫃子裡
  H.locate(x)                回唱片櫃捲到那一張（被篩選擋住會先放開）

名字與寫法
----------
  名字對照：H.GENRE H.TIER H.NAMES（心情八格）H.CELL（八格顏色）H.SRC（[短, 側標上的長句]）H.APPS H.DEC H.SORT
  H.nt(1000) → NT$1,000　H.zhDate(x.t) → 二〇二六年十二月二十二日　H.esc(字)
          號碼一律寫「第 94 張」，不補零
          H.cut(片名, 22) 太長的截斷（中文算兩格），放進一句話裡用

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
  H.check('週日早上', true, 'data-act="x"', 7)   勾選格，外面包 <div class="chs">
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
  H.dot('want', '店裡有貨')　分頁和「你的收藏」亮紅點；H.dot('want', false) 關；H.dot('want') 問亮著沒有
  H.setWho('guest'｜'member')　訪客看不到「登出」
  H.px('heart')  像素圖示，一格 2px，顏色跟著文字。有：search grid list info out ok plus x share back sort filter clock
      import export heart heart0 trash pen lock deck（隨便放一張）play stop next left right up down more minus
      up、down 是跟在字旁邊的小箭頭；單獨放在一顆鈕裡用 up2、down2，不要寫 H.px('up', 4) 把小的放大
      站上原本那十張：H.px('quiz', 28)。自己加：H.px.add('名字', '..kk..|.kkkk.|…')

不用寫監聽就會動的屬性
----------------------
  data-play="編號" 放／停　data-open="編號" 打開一張　data-stop　data-next　data-any 隨便放　data-loop　data-close
  data-act="名字" data-arg="…" → 跑 H.action('名字', (arg, 按的那顆) => …)　href="#want" 換畫面
  可以接手的 action：filter 篩選、app 選平台、lists 清單、multi 長按一張進多選（arg 是那張）、find-out 去站上搜尋、
  listen 按了去聽（回 true 就擋下連結，例如第一次要先問平台）、elsewhere 看別的平台、album 沒收的那張打開、artist、
  logout 登出、share 分享（data-arg 給編號就是那張的專輯頁；手機叫系統分享單，桌機真的把連結複製起來。H.albumUrl(x) 是那條網址）
  做完一件事要回唱片櫃：H.home()（退回原本那一頁、捲到最上面），H.home(true) 停在原本的地方。不要用 go('shelf')，會多疊一筆上一頁
  唱片櫃留了兩個位置：H.slot('shelf-top') 工具表上面、H.slot('shelf-end') 唱片後面；捲回唱片開頭用 H.toTop()

放歌：H.play(x, { from: 封面元素 })　H.stop()　H.P 狀態（x, st: ''／load／on／end, loop, ask 瀏覽器擋聲音, slow 唱片放好了聲音還沒到）
  放不出來會自己收掉、跳提示條。設計稿的畫面要「一定看得到放歌的樣子」就加 demo:true，沒聲音也照時間跑；?bare=1 一律當成 demo
  手機展開還是一條由 deck.js 決定：螢幕矮於 600、點的那張會被蓋到剩不到三分之一、往下捲 120px，都用一條；按那條一定展開
  事件 H.on('play'|'tick'|'change'|'route'|'multi'|'painted', fn)。自己畫了卡片或書背之後 H.emit('painted')，正在放的那張才會變金色：認的是 <article data-id="編號">，會加上 is-on，不用自己補
  底部自己要固定一排東西：H.dock('名字', 高度)，提示條與頁尾會讓開；關掉給 0。唱盤機自己也佔一份
多選：H.multi.start(x)／end()／toggle(x)／items()／size；卡片上的勾會自己出現，H.on('multi', …)

外觀的規矩
----------
  黑底，沒有一塊白。有字的地方後面墊 background: var(--bk)（黑；在面板裡是透明的），星點才不會落在字旁邊像標點；卡片、清單、段頭已經墊好。框用 class="fr"（--pl 是線色，外面留 2px）。一段一段讀的字放進 <p class="say">（對話框）或 class="read"。
  字：思源黑體。--t1 12px 小字、--t2 16px 一般、--t3、--t4 標題；會截斷的字（overflow: hidden），16px 行高至少 22、12–13px 至少 18，不然 g、y 的尾巴會被切掉；點陣字（class="pxt"）只給 24px 頁標題、唱盤機燈牌與秒數、價格標籤。不用粗體，靠顏色：--px-head 片名、--px-hot 現在、--gray 其他、#837a5f 不能按。
  金色只給「現在」：現在選的、正在放的。按鈕要醒目用米白。
  虛線底：.go 與 .lnk 都畫在字下面 3px，要包 <span> 也可以；自己的檔裡把線搬位置的那幾條可以拿掉。
  等級小色塊旁邊一定要有等級的字；封面牆不放，頂點三種直接寫「殿堂 1981」。段頭寫現在看的是什麼（全部、爵士），不寫排序。
  寬度分三段：900 以下手機；900–1179 有左欄、工具表與清單照手機排；1180 以上四格併進第一排、清單八欄。置中用 round(down, …, 1px)，不要停在半個 px。
  橘色（#ffb753）只在唱盤機的秒數、進度格、燈；按鈕的圖示是米白。
  尺寸都是 2 的倍數；不要圓角、漸層、陰影、半透明。動畫用 steps()，120–420ms。可以按的至少 44×44。

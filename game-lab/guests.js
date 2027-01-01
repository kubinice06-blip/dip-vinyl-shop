/* guests.js：每次開局現場生成的客人（店主 2027-01-01：「我要無限對手組合 每次開局都不一樣」；RULINGS 664）。
 *
 * 一位客人＝身分 × 愛聽什麼 × 主打哪派 × 長相 × 數字的小差別 × 唱片（唱片由 engine deckV7 照他愛聽的從整個卡池抽）。
 * 全部寫在客人編號裡：'g-<身分>-<主打 c|o|h><留下來做什麼 0–5>-<雜湊>'。存檔只存編號，讀回來一定是同一個人。
 *
 * install(C)（content.js 最後呼叫）：C.enemies、C.lines、C.guestKin、C.v16 的三張台詞表、C.v17.ui.stay.say、C.v20.like 各包一層——
 *   查得到原本那幾位＝原樣；查 'g-…'＝現場生成（留著，同一個編號永遠同一個物件）。Object.keys 還是只看得到原本那幾位。
 * 名單怎麼排：engine genRound（run.gen＝{ s 種子, n 從第幾位一般客人接著排, e 從第幾位達人接著排 }；ui.js genNext）：
 *   全部的身分洗一遍再照順序來，用完才重洗 → 同一趟不會碰到同一種人，連著幾趟也不會。
 * 傳說藏家不生成：永遠是同一位，唱片每次不同。沒有 run.gen 的一趟（單元測試、sim、?gen=0）＝整支檔案沒有作用。
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DipLabGuests = api;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function (W) {
  'use strict';
  var KINDS = ['sell', 'tip', 'wash', 'dare', 'buy', 'sign'];

  // ---- 愛聽什麼：l 畫面寫的、k 從卡池挑哪些（形狀同 C.guestKin；y0＝最早哪一年）、m 哪幾派撐得起主打（那一派至少 20 張）、s 點他頭像看到的那句
  var TASTE = {
    jazz: { l: '爵士', k: [{ g: ['jazz'] }], m: 'coh', s: ['鼓刷一出來，我就坐不住。', '我家的貓叫 Mingus。'] },
    classical: { l: '古典', k: [{ g: ['classical'] }], m: 'ch', s: ['我都從慢板開始聽。', '坐第一排，聽得到翻譜的聲音。'] },
    hiphop: { l: '嘻哈', k: [{ g: ['hiphop'] }], m: 'coh', s: ['我點頭的時候，不要跟我講話。', '一段取樣，我可以找三年。'] },
    soul: { l: '靈魂樂', k: [{ g: ['soul'] }], m: 'co', s: ['合音一進來，我就想哭。', '我洗碗都開很大聲。'] },
    blues: { l: '藍調', k: [{ g: ['blues'] }], m: 'co', s: ['十二小節，夠我講一輩子。', '失戀那年，我只聽這個。'] },
    folk: { l: '民謠', k: [{ g: ['folk'] }], m: 'co', s: ['一把吉他就夠了。', '歌詞我都抄在筆記本裡。'] },
    world: { l: '世界音樂', k: [{ g: ['world'] }], m: 'co', s: ['聽不懂歌詞，才會注意聽。', '護照蓋滿了，唱片也是。'] },
    elec: { l: '電子', k: [{ g: ['electronic'] }], m: 'coh', s: ['插電之後，世界才開始。', '我家插座不夠用。'] },
    ambient: { l: '氛圍', k: [{ g: ['electronic'], t: ['still', 'calm', 'decay', 'languid'] }], m: 'coh', s: ['我邊睡邊聽，也算聽。', '冰箱的聲音，其實也不錯。'] },
    loud: { l: '很吵的搖滾', k: [{ g: ['rock'], t: ['charge'] }], m: 'ch', s: ['耳塞我自己帶了。', '鄰居已經搬走兩戶。'] },
    dark: { l: '陰沉的搖滾', k: [{ g: ['rock'], t: ['decay', 'crisp'] }], m: 'ch', s: ['我窗簾一年沒打開了。', '天氣這麼差，剛好。'] },
    dream: { l: '迷濛的歌', k: [{ g: ['rock', 'pop', 'folk'], t: ['languid'] }], m: 'c', s: ['歌詞聽不清楚，才對。', '我常常聽到忘記下車。'] },
    jp: { l: '日本音樂', k: [{ r: ['jp'] }], m: 'co', s: ['我為了一條側標，飛去大阪。', '日文我只會講買唱片的那幾句。'] },
    tw: { l: '台灣音樂', k: [{ r: ['tw'] }], m: 'co', s: ['阿公的收音機，現在還會響。', '台語歌詞，要慢慢聽。'] },
    indie: { l: '獨立樂團', k: [{ b: ['indiepop', 'indierock'] }], m: 'c', s: ['表演我都站第一排左邊。', '台下五個人，我是其中一個。'] },
    pop: { l: '流行歌', k: [{ g: ['pop'] }], m: 'co', s: ['副歌我都會唱，不丟臉。', '好聽就好聽，哪來那麼多理由。'] },
    old: { l: '很老的唱片', k: [{ y1: 1965 }], m: 'co', s: ['裡面的雜音，也是音樂。', '我的唱片比我爸還老。'] },
    y70: { l: '七零年代', k: [{ y0: 1970, y1: 1979 }], m: 'co', s: ['喇叭褲我還留著。', '那十年的鼓，打得最鬆。'] },
    y80: { l: '八零年代', k: [{ y0: 1980, y1: 1989 }], m: 'coh', s: ['鼓聲要大，頭髮也要大。', '第一張是拿壓歲錢買的。'] },
    y90: { l: '九零年代', k: [{ y0: 1990, y1: 1999 }], m: 'coh', s: ['我還留著一整箱 CD。', '那時候買錯一張，要餓一個禮拜。'] },
    y00: { l: '兩千年代', k: [{ y0: 2000, y1: 2009 }], m: 'coh', s: ['我的 iPod 還開得了機。', '下載太慢，我才開始買唱片。'] },
    now: { l: '這幾年的新歌', k: [{ y0: 2020 }], m: 'coh', s: ['新的也會變舊，我先聽。', '我每個禮拜五都不睡。'] },
    calm: { l: '安靜的音樂', k: [{ t: ['calm', 'still'] }], m: 'co', s: ['講話小聲一點，謝謝。', '我聽唱片的時候不開燈。'] },
    lift: { l: '輕快的音樂', k: [{ t: ['lift'] }], m: 'co', s: ['我走路都會踩到拍子。', '心情不好，更要聽這種。'] },
    boil: { l: '熱血的音樂', k: [{ t: ['boil'] }], m: 'co', s: ['聽完要流汗才算數。', '我聽到一半都會站起來。'] }
  };

  // ---- 身分：[名字, 哪一類人（打贏拿到哪一件、喜歡你穿什麼）, 開打前嗆你的兩句, 走到唱盤台那句, 他贏了那句, 他輸了那句, 長相（其他零件隨機）]
  //   類：copycat 文青、already 念書的、needle 手巧的、skip 做生意的、broke 玩音樂的、buyer 怪人（一般）；label 做唱片的、critic 講唱片的（達人）
  var N = {
    cafe: ['咖啡店店員', 'copycat', ['我一天聽八小時店裡的音樂，你呢？', '手沖要等，輸贏很快。'], '剛下班，身上都是咖啡味。', '杯子我收走囉。', '……我回去重新磨豆子。', { top: 'apron', topColor: 'cream', top2Color: 'forest', hold: 'coffee', hat: 'none' }],
    photo: ['底片攝影師', 'copycat', ['我只按一次快門，你也只有一次機會。', '光線不錯，適合拍你輸的樣子。'], '先讓我拍一下這面牆。', '這個表情好，別動。', '……這捲底片算我浪費。', { top: 'vest', topColor: 'khaki', bag: 'crossbag', hold: 'none' }],
    zine: ['小誌作者', 'copycat', ['這場我會印三十本。', '你會出現在第二頁，很小一格。'], '門口可以放我的小誌嗎？', '標題有了。', '……這頁我撕掉。', { glasses: 'round', bag: 'tote', top: 'stripe' }],
    florist: ['花店店長', 'copycat', ['花三天會謝，你大概撐三手。', '我挑花跟挑唱片一樣兇。'], '剛送完一場婚禮的花。', '下次帶花來看你。', '……我被刺到了。', { top: 'apron', topColor: 'w', top2Color: 'moss', hold: 'flower', hat: 'none' }],
    design: ['接案設計師', 'copycat', ['這場我只改一版。', '你的背包，字距太擠。'], '稿子還沒交，先來聽一下。', '這版過了。', '……好，我再改一版。', { top: 'turtle', topColor: 'k', glasses: 'big', hat: 'none' }],
    books: ['書店店員', 'copycat', ['這本我看過結局，你會輸。', '我排書照作者，排你照輸贏。'], '我們店今天盤點，我溜出來的。', '要打烊了，請往門口走。', '……我回去翻書。', { top: 'cardigan', glasses: 'round', bag: 'satchel' }],
    music: ['國中音樂老師', 'already', ['上課不要講話，出唱片。', '這題會考，你先寫。'], '我改完考卷才來的。', '下課。', '……今天換我罰站。', { top: 'knitvest', bottom: 'pants', glasses: 'classic', hat: 'none' }],
    fresh: ['大一新生', 'already', ['我開學才開始聽，你別讓我。', '室友說你很厲害，是真的嗎？'], '請問……這裡可以坐嗎？', '欸？我贏了？', '……我回宿舍練。', { top: 'hoodie', bag: 'backpack', hat: 'none' }],
    grad: ['博士生', 'already', ['我的論文題目，就是你怎麼輸。', '你這樣出，有根據嗎？'], '指導教授找不到我，很好。', '結論：你還要再修改。', '……樣本數不夠，再一次。', { glasses: 'square', top: 'flannel', hold: 'coffee', eyes: 'tired' }],
    cram: ['補習班老師', 'already', ['三個重點，你漏了兩個。', '這題我教過八百個人。'], '下一堂七點，我們快一點。', '回去訂正。', '……這題是送分題啊。', { top: 'polo', hold: 'mic', hat: 'none' }],
    band: ['管樂社社長', 'already', ['我肺活量很好，等你慢慢想。', '社課停一次，專程來贏你。'], '制服還沒換，不好意思。', '回去練長音。', '……我回去吹音階。', { top: 'parade', hold: 'horn', hat: 'none' }],
    debate: ['辯論社社長', 'already', ['我方立場：你會輸。', '你有三分鐘可以後悔。'], '我從校門口就想好開場了。', '時間到，請坐。', '……對方說的有理。', { top: 'suit', topColor: 'navy', neck: 'tie', hat: 'none' }],
    lib: ['圖書館員', 'already', ['安靜，我要出了。', '逾期的人我看多了。'], '門上的鈴有點大聲。', '還書記得準時。', '……我幫你延長借期。', { top: 'cardigan', glasses: 'lennon', hat: 'none' }],
    astro: ['天文館解說員', 'already', ['你看到的星星，有些早就不在了。', '下一次日全食，我都排好了。'], '今天雲太厚，看不到星星。', '這叫日全食。', '……我偏離軌道了。', { top: 'jacket', topColor: 'navy', pat: 'none', hat: 'none' }],
    clock: ['鐘錶師傅', 'needle', ['差一秒，我就聽得出來。', '慢工出細活，你急什麼。'], '牆上的鐘慢了兩分鐘。', '時間到。', '……我回去上發條。', { glasses: 'monocle', wrist: 'watch', top: 'knitvest', hairColor: 'd' }],
    lifts: ['電梯維修員', 'needle', ['我吊在二十樓都不怕，會怕你？', '你往上，我就往下。'], '剛修完隔壁的電梯。', '到一樓了。', '……卡在半空中了。', { hat: 'helmet', top: 'jacket', topColor: 'mustard', bottom: 'cargo' }],
    dentist: ['牙醫', 'needle', ['嘴巴張開，讓我看看你帶什麼。', '不會痛，騙你的。'], '診所今天公休。', '三個月後回來複診。', '……這次換我喊痛。', { top: 'longtee', topColor: 'w', wrist: 'gloves', hat: 'none' }],
    tuner: ['鋼琴調音師', 'needle', ['你差了四分之一個音。', '先聽你呼吸，我就知道了。'], '這間店的回音不錯。', '音準了。', '……我耳朵要重調。', { top: 'vest', topColor: 'char', glasses: 'browline' }],
    plumber: ['水電師傅', 'needle', ['這個線路我一看就懂。', '你的保險絲太細。'], '隔壁叫我來看跳電，先聽一下。', '好了，收工。', '……跳電了。', { bottom: 'overalls', top: 'tee', topColor: 'e', hat: 'cap', wrist: 'gloves' }],
    optic: ['眼鏡行老闆', 'needle', ['上排第三個，看得清楚嗎？', '你看到的，跟我看到的不一樣。'], '這裡的燈可以再亮一點。', '你度數又加深了。', '……我看走眼了。', { glasses: 'cateye', top: 'polo', hat: 'none' }],
    nurse: ['夜班護士', 'needle', ['凌晨四點我都醒著，你呢？', '放輕鬆，手伸出來。'], '下班睡不著，來走走。', '下一位。', '……我需要補眠。', { top: 'tee', topColor: 'mint', bottomColor: 'mint', bottom: 'pants', eyes: 'tired', hat: 'none', pat: 'none' }],
    barber: ['理髮師', 'needle', ['坐好，頭不要動。', '你這樣的，我十分鐘剪完。'], '今天剪了十一顆頭。', '後面也幫你推乾淨了。', '……剪壞了。', { hair: 'pomp', facial: 'curl', top: 'apron', topColor: 'w', top2Color: 'k', hat: 'none' }],
    tattoo: ['刺青師', 'needle', ['我下針，沒有復原鍵。', '痛一下就過去了。'], '客人放我鳥，剛好有空。', '這一場，幫你刺在手上。', '……好痛。', { top: 'tank', topColor: 'k', wrist: 'tattoo', hat: 'none' }],
    taxi: ['計程車司機', 'skip', ['我載過的客人，比你聽過的歌多。', '這條路我熟，你跟好。'], '車停在巷口，十五分鐘。', '到了，慢走。', '……我開過頭了。', { hat: 'newsboy', top: 'polo', wrist: 'beads' }],
    stall: ['夜市攤販', 'skip', ['三張一百，你挑，我照樣贏。', '我喊一整晚，喉嚨都沒事。'], '今天下雨，沒擺攤。', '要不要加辣？', '……收攤收攤。', { neck: 'towel', hat: 'sunvisor', top: 'tee' }],
    fish: ['魚販', 'skip', ['新不新鮮，我聞一下就知道。', '我早上三點就開工了。'], '我洗過手了，真的。', '殺好了，要不要送蔥？', '……被放生了。', { shoes: 'rain', top: 'apron', topColor: 'e', top2Color: 'b', hat: 'bucket' }],
    pawn: ['當鋪老闆', 'skip', ['我估價沒失手過。', '東西放這裡，三個月來贖。'], '別緊張，我今天不收東西。', '時間到，這就是我的了。', '……這筆我認賠。', { top: 'vest', topColor: 'wine', neck: 'chain', glasses: 'lennon' }],
    rent: ['包租公', 'skip', ['我收租，比你收唱片準時。', '樓上樓下都是我的。'], '這棟的房租，我都知道。', '月底記得繳。', '……這個月少收一間。', { shoes: 'slip', top: 'hawaii', bottom: 'shorts', hat: 'none' }],
    insure: ['保險業務', 'skip', ['輸了有理賠，你保了嗎？', '我只佔用你三分鐘。'], '方便留個電話嗎？', '這個不在保障範圍。', '……我自己也該保一張。', { top: 'suit', topColor: 'd', neck: 'tie', bag: 'satchel', hat: 'none' }],
    baker: ['麵包師傅', 'skip', ['發酵要等，我等得起。', '我凌晨兩點就在揉麵了。'], '這袋給老闆，剛出爐的。', '出爐了。', '……烤焦了。', { top: 'apron', topColor: 'w', top2Color: 'w', hat: 'beret', hatColor: 'w' }],
    post: ['郵差', 'skip', ['這封是你的，退不掉。', '這條巷子我走過九千次。'], '這一區的信都是我送的。', '麻煩簽收。', '……查無此人。', { hat: 'cap', hatColor: 'forest', top: 'jacket', topColor: 'forest', bag: 'satchel' }],
    drummer: ['代班鼓手', 'broke', ['數到四就開始，跟得上嗎？', '我遲到過，沒有慢過。'], '鼓棒放哪裡比較好？', '收得很乾淨。', '……我掉拍了。', { hold: 'sticks', top: 'tank', hat: 'bandana' }],
    wedding: ['婚禮歌手', 'broke', ['你講得出來的，我都會唱。', '我讓三百個人一起哭過。'], '衣服還沒換，別介意。', '謝謝大家，新人送客。', '……我清唱一首賠你。', { top: 'sequin', hold: 'mic', hat: 'none' }],
    busker: ['街頭藝人', 'broke', ['箱子打開了，記得投錢。', '下雨我都照唱。'], '外面雨太大，躲一下。', '謝謝，今天就到這裡。', '……換我投錢給你。', { bag: 'guitar', hat: 'fedora' }],
    strings: ['吉他老師', 'broke', ['手指按緊，不要悶掉。', '等你按得了 F 和弦，再來找我。'], '學生今天請假。', '回家功課，練五十遍。', '……我弦斷了。', { bag: 'eguitar', top: 'flannel' }],
    roadie: ['巡演搬運工', 'broke', ['我搬過的音箱，都比你重。', '卡車還有兩小時才開。'], '車停外面，我腰好痠。', '裝車，走人。', '……搬不動了。', { neck: 'pass', top: 'tee', topColor: 'k', bottom: 'cargo', wrist: 'gloves' }],
    ktv: ['包廂麥霸', 'broke', ['麥克風給我，你坐著。', '我一個人唱過六小時。'], '隔壁包廂客滿了。', '一百分。', '……切歌。', { hold: 'mic', glasses: 'star', hat: 'none' }],
    dance: ['街舞老師', 'broke', ['五、六、七、八，到你了。', '我轉三圈，都還站得穩。'], '教室在樓上，喇叭壞了。', '再來一個八拍。', '……我腳打結了。', { top: 'track', bottom: 'baggy', shoes: 'high', hat: 'capback' }],
    dub: ['配音員', 'broke', ['我一個人，可以跟你吵十個人的架。', '這句我可以用三種口氣講。'], '喉糖你要不要？', '這條過了。', '……重來。', { hat: 'bigphones', top: 'sweater' }],
    scent: ['調香師', 'buyer', ['你身上有緊張的味道。', '一開始是你，最後會是我。'], '這裡聞起來像舊紙箱，很好。', '味道散了。', '……我鼻子塞住了。', { top: 'turtle', topColor: 'lavender', neck: 'longscarf' }],
    guard: ['大樓夜班警衛', 'buyer', ['整棟樓只有我醒著。', '監視器我看了十二年，你瞞不了我。'], '換班之前，我都在聽唱片。', '登記一下再走。', '……我漏巡了一層。', { top: 'jacket', topColor: 'navy', hat: 'cap', hatColor: 'navy', neck: 'tie' }],
    oracle: ['算命師', 'buyer', ['你要出什麼，我昨天就看到了。', '你等一下會問我同一句話兩次。'], '我算到今天有空。', '時也，命也。', '……這一卦我沒算到。', { glasses: 'sunglasses', facial: 'big', facialColor: 'w', top: 'longtee', topColor: 'wine' }],
    magic: ['魔術師', 'buyer', ['看我右手，不要看左手。', '你心裡想的，我早就知道了。'], '我從後門進來的，你沒發現。', '變不見了。', '……機關被你看到了。', { hat: 'tophat', bag: 'cape', neck: 'bowtie' }],
    light: ['燈塔管理員', 'buyer', ['我一個月講不到十句話。', '海上什麼聲音都有，我都聽過。'], '難得上岸一趟。', '霧散了。', '……燈熄了。', { hat: 'trapper', top: 'sweater', facial: 'beard' }],
    yoga: ['瑜伽老師', 'buyer', ['吸氣，然後輸。', '你肩膀太緊了。'], '鞋子要脫嗎？', '好，躺下來休息。', '……我呼吸亂了。', { hat: 'sweat', top: 'crop', bottom: 'tights', wrist: 'beads' }],
    chess: ['公園棋王', 'buyer', ['起手無回，想清楚。', '你先，我已經看到三步以後了。'], '公園在下雨，棋盤收了。', '將軍。', '……再擺一盤。', { hat: 'straw', shoes: 'sandal', facial: 'goatee', hairColor: 'w' }]
  };
  var T = {
    radio: ['深夜電台主持人', 'critic', ['這麼晚還醒著的人，我都認得。', '你在哪個頻率，我一轉就到。'], '節目錄完了，來透口氣。', '今天就到這裡，晚安。', '……電台空白了三秒。', { hat: 'bigphones', top: 'turtle', hold: 'mic' }],
    master: ['母帶工程師', 'label', ['你聽的是歌，我聽的是多出來的三分貝。', '我動過的地方，沒有人聽得出來。'], '先別說話，我聽一下房間。', '好，可以送去壓片了。', '……破音了。', { hat: 'phones', top: 'longtee', topColor: 'k', glasses: 'square' }],
    producer: ['唱片製作人', 'label', ['再來一次，這次多一點感情。', '最好的我留到最後，你等著。'], '我聽前五秒就夠了。', '這軌留著。', '……重錄。', { glasses: 'aviator', top: 'leather' }],
    dj: ['夜店 DJ', 'critic', ['下一首，我早就對好拍了。', '全場都看著我，我看著你。'], '我十二點上班，來得及。', '燈亮了，回家。', '……我放錯面了。', { hat: 'neckphones', top: 'graphic', bag: 'recordbag', glasses: 'vushade' }],
    fest: ['音樂祭總監', 'label', ['你排在下午一點那一場。', '下雨照辦，從來沒停過。'], '我在找壓軸的人。', '謝謝參加，明年見。', '……壓軸給你。', { neck: 'pass', hat: 'bucket', glasses: 'sunglasses' }],
    prof: ['音樂系教授', 'critic', ['你的答案對，理由錯。', '我出的題，沒有人拿過滿分。'], '學生推薦這間，我來看看。', '重修。', '……你來當我的助教。', { top: 'suit', topColor: 'u', glasses: 'classic', hairColor: 'w', neck: 'bowtie' }],
    hammer: ['唱片拍賣官', 'critic', ['第一次，第二次，你還要跟嗎？', '我一槌下去，沒有人能反悔。'], '今天不拍，只看。', '成交。', '……流標。', { top: 'tux', wrist: 'gloves', hat: 'none' }],
    press: ['壓片廠廠長', 'label', ['你手上的，說不定是我壓的。', '機器停一小時，我賠很多錢。'], '機油味有點重，抱歉。', '合格，出貨。', '……這批報廢。', { bottom: 'overalls', top: 'longtee', hat: 'helmet', wrist: 'gloves' }],
    store: ['唱片倉庫管理員', 'label', ['四萬張，我閉著眼睛都找得到。', '編號報給我，不用講歌名。'], '倉庫沒有窗，出來看看雨。', '歸位。', '……數量對不起來。', { top: 'vest', topColor: 'moss', hat: 'beanie', bag: 'waist' }],
    museum: ['樂器博物館館長', 'critic', ['我們館裡最年輕的，也比你大。', '玻璃後面的，我都彈過。'], '今天休館。', '展期結束。', '……破例，讓你摸一下。', { top: 'suit', topColor: 'forest', facial: 'walrus', facialColor: 'd', hat: 'bowler' }],
    lyric: ['歌詞譯者', 'critic', ['這句有三種意思，你只聽到一種。', '我替別人寫情書，寫了二十年。'], '門口的招牌，很難翻。', '句點。', '……我翻錯了。', { top: 'cardigan', glasses: 'round', neck: 'scarf' }],
    import: ['進口唱片盤商', 'label', ['貨櫃下禮拜才到，你等不到。', '我講價，沒有輸過。'], '海關今天放我早走。', '銀貨兩訖。', '……這批算我的。', { top: 'puffer', bag: 'recordbag', glasses: 'aviator' }],
    score: ['電影配樂師', 'critic', ['你輸的時候，我幫你配一段弦樂。', '畫面先走，聲音隨後就到。'], '片子還沒剪完，我先聽。', '上片尾名單。', '……這段要剪掉。', { top: 'turtle', topColor: 'k', hat: 'beret' }],
    digger: ['挖片獵人', 'label', ['我翻過的箱子，排起來可以到高雄。', '看一眼側標，我就知道是哪一版。'], '哪一箱是今天剛到的？', '撿到了。', '……我漏看一箱。', { bag: 'discpack', hat: 'capback', top: 'flannel', wrist: 'gloves' }]
  };
  // 原本那八位也在名單裡：名字、長相、台詞照他自己的，愛聽什麼照他原本的（C.guestKin），唱片改成現場抽
  var OWN = { copycat: '獨立流行', already: '氛圍跟電子', needle: '爵士跟古典', skip: '很老的民謠藍調', broke: '台灣日本的搖滾', buyer: '噪音跟前衛', label: '日本地下跟台灣獨立', critic: '迷幻跟前衛' };

  // ---- 誰都會講的：挑戰打開、先不打、打輸了留下來找你
  var UP = ['認真的？那我也認真了。', '你自己說的喔。', '好，我把外套脫掉。', '等一下，我先喝口水。', '這樣才有意思。', '行，那我不客氣了。', '你膽子不小。', '好啊，輸了別找我哭。', '可以，你別後悔。', '那我拿壓箱底的出來。'];
  var STAY = ['去吧，我先看牆上的。', '不急，我坐一下。', '慢慢挑，我不趕時間。', '去吧，回來記得找我。', '我先聽店裡放的這首。', '行，我幫你顧位子。', '那我先翻兩箱。', '去吧，我也要想一下。'];
  var SAY = {
    sell: ['輸得服氣。這張半價讓給你。', '我家放不下了，這張半價給你。', '這張跟你比較合，算你半價。', '我下禮拜搬家，這張半價拿去。'],
    tip: ['下一位我認識，他第一手放什麼我知道。要聽嗎？', '剛剛在門口遇到下一位，他第一手放什麼我看到了。要聽嗎？', '我跟下一位比過，他第一手放什麼我記得。要聽嗎？'],
    wash: ['你的唱片有指紋。拿一張來，我幫你洗。', '清潔液我剛好有帶，這次幫你洗一張。', '灰塵這麼多，我聽不下去。拿一張來，我幫你洗。'],
    dare: ['不服。再比一手，輸了這張給你。', '再一手就好，你贏了這張拿走。', '最後一手，我拿這張跟你比。'],
    buy: ['你背包裡有一張我想要。兩倍價錢，賣不賣？', '挑一張賣我，我出兩倍。', '我看到了，你有好東西。挑一張賣我，兩倍。'],
    sign: ['我晚上會遇到一個樂手。拿一張來，我幫你要簽名。', '我有朋友在後台。拿一張來，我請他簽。', '等一下有場簽名會，我幫你排。拿一張來。']
  };
  var LIKE = { already: '「這件好看，哪裡買的？」', label: '「衣服自己畫的？借我拍一張。」' };   // 原本那句只有他自己講得通的，換一句
  // 哪一類人（衣櫃「打贏…拿到的」）
  var FAM = { copycat: '文青', already: '念書的人', needle: '手巧的人', skip: '做生意的人', broke: '玩音樂的人', buyer: '怪人', label: '做唱片的人', critic: '講唱片的人' };
  // 數字的小差別（第 3 位起；總強度差不多）：[聲望, 品味, 底氣]
  var VARY = [[0, 0, 0], [0, 0, 0], [3, 0, 0], [-3, 1, 0], [-4, 0, 1]];

  // 長相收斂一點（店主：避免風格差異過大）：髮色九成自然色；帽子、眼鏡、鬍子、包、配件大多沒有；一個人身上最多一樣搶眼的
  function calm(id) {
    var b = { skin: pick(id, 'sk', ['v', 's', 's', 'honey', 'honey', 'rose', 't', 'u', 'deep']), hairColor: u(id, 'hc') < 0.9 ? pick(id, 'hc2', ['k', 'k', 'k', 'choco', 'choco', 'u', 'auburn', 'd', 'ash']) : pick(id, 'hc3', ['y', 'r', 'b', 'm', 'w']), hold: 'none', wrist: 'none', dye: 'none', marks: '', neck: 'none', pat: 'none', bpat: 'none', bag: 'none', hat: 'none', glasses: 'none', facial: 'none', ear: 'none',
      hatColor: pick(id, 'htc', CLOTH), topColor: pick(id, 'tc', CLOTH), top2Color: 'auto', glassesColor: 'k', bottomColor: pick(id, 'bc', ['k', 'denim', 'navy', 'char', 'khaki', 'd', 'u']), bottom: pick(id, 'bt', ['pants', 'pants', 'jeans', 'slim', 'skirt', 'longskirt', 'cargo']), shoesColor: pick(id, 'sc', ['k', 'w', 'u', 'k', 'r']), shoes: pick(id, 'sh', ['plain', 'sneak', 'canvas', 'boots']),
      hair: pick(id, 'hr', ['neat', 'bob', 'long', 'sidepart', 'curtain', 'buzz', 'bun', 'ponytail', 'bangs', 'wavy', 'curly', 'pixie', 'bowl', 'slick', 'afro', 'wolf', 'longpart', 'lob', 'perm', 'spike']), top: pick(id, 'tp', ['tee', 'stripe', 'hoodie', 'sweater', 'flannel', 'jacket', 'longtee', 'raglan', 'polo', 'turtle', 'cardigan']) };
    if (b.skin === 'u' || b.skin === 'deep') b.hairColor = 'k';   // 深膚色配棕髮＝臉跟頭髮糊成一塊
    if (b.hair === 'curtain') b.hair = 'sidepart';
    var x = u(id, 'x');
    if (x < 0.22) b.glasses = pick(id, 'gl', ['classic', 'round', 'square', 'browline', 'lennon', 'big', 'cateye']);
    else if (x < 0.36) b.hat = pick(id, 'ht', ['cap', 'beanie', 'bucket', 'beret', 'newsboy']);
    else if (x < 0.48) b.facial = pick(id, 'fc', ['beard', 'mustache', 'stubble', 'goatee']);
    else if (x < 0.56) b.neck = pick(id, 'nk', ['scarf', 'necklace', 'kerchief']);
    else if (x < 0.62) b.marks = pick(id, 'mk', ['freck', 'mole', 'blush']);
    return b;
  }
  var CLOTH = ['w', 'cream', 'e', 'd', 'char', 'k', 'wine', 'brick', 'mustard', 'khaki', 'moss', 'forest', 'sky', 'denim', 'navy', 'lavender', 'pink', 'r', 'b'];

  function h32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0; }
  function u(id, k) { return h32(id + '|' + k) / 4294967296; }
  function pick(id, k, a) { return a[Math.floor(u(id, k) * a.length) % a.length]; }
  var RE = /^g-([a-z]+)-([coh])([0-5])-([0-9a-z]+)$/;
  function isGen(id) { return typeof id === 'string' && RE.test(id); }
  function keys(cls) { return Object.keys(cls === 'elite' ? T : N).concat(cls === 'elite' ? ['label', 'critic'] : ['copycat', 'already', 'needle', 'skip', 'broke', 'buyer']); }
  function idOf(role, main, kind, n) { return 'g-' + role + '-' + main + kind + '-' + (n >>> 0).toString(36); }

  // 第 k 位（從 0 數）是哪一種人：全部洗一遍照順序來，用完重洗；重洗後的頭幾位避開上一遍的最後幾位
  function roleAt(cls, s, k) {
    var L = keys(cls), n = L.length, c = Math.floor(k / n), gap = Math.min(12, n >> 1);
    function perm(c) { return L.map(function (x) { return [h32(s + '|' + cls + '|' + c + '|' + x), x]; }).sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1); }).map(function (x) { return x[1]; }); }
    function raw(c) { var p = perm(c); return p; }
    var p = raw(c);
    if (c > 0) { var tail = full(c - 1).slice(n - gap); p = p.filter(function (x) { return tail.indexOf(x) < 0; }).concat(p.filter(function (x) { return tail.indexOf(x) >= 0; })); }
    return p[k % n];
    function full(c0) { var q = perm(0); for (var i = 1; i <= c0; i++) { var t = q.slice(n - gap), r = perm(i); q = r.filter(function (x) { return t.indexOf(x) < 0; }).concat(r.filter(function (x) { return t.indexOf(x) >= 0; })); } return q; }
  }

  function install(C) {
    var base = C.enemies, memo = {};
    function make(id) {
      if (memo[id]) return memo[id];
      var m = RE.exec(id); if (!m) return null;
      var role = m[1], main = m[2], own = !!OWN[role], R = N[role] || T[role], elite = !!T[role] || (own && !!(base[role] || {}).elite);
      if (!own && !R) { var ks = Object.keys(N); role = ks[h32(id) % ks.length]; R = N[role]; }                   // 以後拿掉的身分：舊存檔裡的換一個，同一個編號永遠換到同一個
      var fam = own ? role : R[1], B = base[fam], tk = Object.keys(TASTE).filter(function (k) { return TASTE[k].m.indexOf(main) >= 0; }), t = own ? null : TASTE[pick(id, 'taste', tk)];
      var kind = own ? null : elite ? KINDS[+m[3] % 2] : KINDS[+m[3]];
      var e = {
        id: id, gen: true, key: role, fam: fam, main: main, love: own ? OWN[role] : t.l, kin: own ? C0.guestKin[role] : t.k, stay: kind,
        name: own ? B.name : R[0], spr: own ? B.spr : null, honesty: B.honesty, hp: B.hp, taste: main + 'coh'.replace(main, ''), tune: null,
        deck: B.deck, shape: pick(id, 'shape', [[4, 2, 1], [3, 3, 1], [3, 2, 2]]), vary: pick(id, 'vary', VARY),
        voice: own ? B.voice : { freq: [262, 294, 330, 349, 392, 440, 494, 523, 587, 659][h32(id + '|v') % 10], wave: u(id, 'w') < 0.75 ? 'square' : 'triangle' }
      };
      if (elite) e.elite = true;
      var av = own ? B.avatar : undefined;
      // 長相：捏人那一套隨機組，身分有固定的零件照身分（只有瀏覽器算；node 沒有 DipLabChars＝null）
      Object.defineProperty(e, 'avatar', { enumerable: true, configurable: true, get: function () {
        if (av !== undefined) return av; var CH = W && W.DipLabChars; if (!CH || !CH.random) return null;
        try { av = CH.random(id, { base: Object.assign(calm(id), R[6]) }); } catch (x) { av = null; } return av;
      } });
      e.lines = own ? C0.lines[role] : { line: pick(id, 'line', t.s), intro: R[3], lose: [R[5]], win: R[4] };
      e.taunt = own ? C0.taunt[role] : R[2]; e.up = own ? C0.up[role] : pick(id, 'up', UP); e.wait = own ? C0.wait[role] : pick(id, 'wait', STAY);
      e.say = own ? C0.say[role] : SAY[kind];
      var K = C0.like[fam]; e.like = K && !own && LIKE[fam] ? Object.assign({}, K, { say: LIKE[fam] }) : K;
      return memo[id] = e;
    }
    var v16 = C.v16 || {}, stay = (((C.v17 || {}).ui || {}).stay) || {}, v20 = C.v20 || {};
    var C0 = { guestKin: C.guestKin || {}, lines: C.lines || {}, taunt: v16.taunt || {}, up: v16.upSay || {}, wait: v16.staySay || {}, say: stay.say || {}, like: v20.like || {} };
    function wrap(o, k) { return new Proxy(o, { get: function (t, p) { if (p in t || !isGen(p)) return t[p]; var e = make(p); return e ? (k ? e[k] : e) : undefined; } }); }
    C.enemies = wrap(base); C.lines = wrap(C0.lines, 'lines'); C.guestKin = wrap(C0.guestKin, 'kin');
    if (v16.taunt) { v16.taunt = wrap(C0.taunt, 'taunt'); v16.upSay = wrap(C0.up, 'up'); v16.staySay = wrap(C0.wait, 'wait'); }
    if (stay.say) stay.say = wrap(C0.say, 'say');
    if (v20.like) v20.like = wrap(C0.like, 'like');
    Object.defineProperty(C, 'guests', { value: { roleAt: roleAt, idOf: idOf, h32: h32 }, enumerable: false });   // engine genRound 用
    return C;
  }
  return { install: install, isGen: isGen, roleAt: roleAt, idOf: idOf, h32: h32, keys: keys, KINDS: KINDS, FAM: FAM, TASTE: TASTE, N: N, T: T, OWN: OWN, UP: UP, STAY: STAY, SAY: SAY, LIKE: LIKE, VARY: VARY };
});

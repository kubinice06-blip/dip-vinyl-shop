# 藝人／作曲家介紹批 ar-d-944：名冊、事實檔、卡單、稿子、進度。之後照 dip-artist-intro：qa-artist out → alias → issues → build-artist-intros
import json,re
R='/home/user/dip-vinyl-shop/';B='ar-d-944';D=R+'desc-tools/batches/artist/'
g=lambda n:json.load(open(D+f'research/{B}-g{n}.json',encoding='utf8'))
W='https://en.wikipedia.org/wiki/';Z='https://zh.wikipedia.org/zh-tw/蘇顯達'
def P(k,n,o,s,l,note):return dict(key=k,name=n,slots={a:dict(status='gap',facts=[dict(f=x[0],src=x[1],**({'src2':x[2]} if len(x)>2 else {'single':True}),**{'from':'new'}) for x in b]) for a,b in(('origin',o),('sound',s),('legacy',l),('era',[]))},milestones=[],conflicts=[],pubIssues=[],searches=0,failedFetches=0,status='full',notes=note)
TA='https://taiwaneseamericanhistory.org/blog/mystories311/';MS='https://musikershop.com/goods.php?id=5624';MW='http://www.musicweb-international.com/classrev/2004/jan04/HSIAO.htm'
g3=[P('shien-ta su 蘇顯達','Shien-Ta Su 蘇顯達',[('1957 年生於台南善化，五歲跟叔叔學琴，後從李淑德、陳秋盛。',Z),('東吳大學第一名畢業後留學法國，隨謝霖與 Gérard Poulet 學習；第一年考試沒過，苦練後取得巴黎師範音樂學院最高文憑。',Z)],[('1986 年起任台北愛樂室內及管弦樂團首席。',Z),('演奏蕭泰然作品多年，1998 年底完整錄下其小提琴小品。',MS,TA)],[('《台灣情．泰然心》獲金曲獎最佳古典音樂唱片。',Z,MS),('2002 年金曲獎最佳演奏人。',Z),('2016 年吳三連獎，首位得獎的演奏家。',Z)],'主線自查：中文維基（有逐條引註）＋大陸書店譜序。'),
P('vakhtang jordania','Vakhtang Jordania',[('1943 年生於喬治亞提比里斯，2005 年逝於美國維吉尼亞州。',W+'Vakhtang_Jordania'),('列寧格勒音樂院學指揮，1971 年卡拉揚指揮大賽得獎，曾任穆拉汶斯基助理。',W+'Vakhtang_Jordania')],[('曾任列寧格勒廣播、薩拉托夫、哈爾科夫樂團音樂總監。',W+'Vakhtang_Jordania'),('指揮俄羅斯聯邦交響樂團錄蕭泰然管弦作品。',MW)],[('1983 年與小提琴家 Viktoria Mullova 在芬蘭演出時越境到瑞典投奔西方。',W+'Vakhtang_Jordania',W+'Viktoria_Mullova'),('哈爾科夫舉辦以他為名的國際指揮大賽。',W+'Vakhtang_Jordania')],'主線自查。')]
json.dump(g3,open(D+f'research/{B}-g3.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
T={
'gordon shi-wen chin':'〈雨夜花〉的旋律，被金希文寫進一首講二二八的交響曲。他 1957 年生於雲林斗六，父親是高中音樂老師，小學畢業後全家搬到日本，高中以後又去了美國，原本主修數學，後來才轉向鋼琴與作曲，再進伊士曼音樂院攻讀作曲博士，回台後長年在大學任教。他慣用西方管弦樂團講台灣的故事：《第三號交響曲「台灣」》是台灣第一首以二二八為主題的交響曲，歌劇《黑鬚馬偕》以台語演唱，常被稱為第一部台語歌劇。他獲頒國家文藝獎，之後又寫了向李登輝致敬的《第五號交響曲》，國家交響樂團把其中兩個樂章帶到東京演出。',
'ching-ju shih':'詩句唸起來哪裡高、哪裡低，石青如的旋律就跟著走。出身音樂家庭，四歲由父親教小提琴，七歲學鋼琴，台灣師範大學畢業後赴美，在波士頓大學同時主修作曲與鋼琴，再到紐約跟 David Del Tredici 等人學作曲，後來定居舊金山。人在美國，寫的多半是台灣：把台灣民謠改編成室內樂，也長年替向陽的台語詩譜合唱曲，交給福爾摩沙合唱團演唱，這批歌在傳藝金曲獎拿下三個獎。蔣渭水的故事也寫了兩次，一次是取材獄中日記的清唱劇，一次是雙協奏曲《破曉—大稻埕的天光》。',
'nan-chang chien':'「不要實驗」，錢南章在自己的樂譜上寫過這四個字。他 1948 年生於江蘇常熟，隔年隨家人來台，先主修鋼琴，再到慕尼黑音樂學院學作曲，老師 Killmayer 鼓勵他做自己。他常替大合唱團與管弦樂團寫曲，題材多半來自台灣：《馬蘭姑娘》以原住民歌謠為素材，首演二十多年後仍常有人演出；交響曲《那魯灣》加入原住民合唱，《背向大海》用的是洛夫的詩。後來他聽力嚴重退化，主要靠右耳，交響曲仍一部接一部，而且很少拖稿，樂界叫他「音樂公務員」。他多次獲得金曲獎最佳作曲人，也獲頒國家文藝獎。',
'高一生':'高一生寫的歌，要到他過世四十年後才錄成唱片。他是鄒族人，本名 Uyongu Yata\'uyungana，1908 年生於阿里山，師範學校畢業後回鄉教書、當警察，也用鄒語和日語寫歌，唱山林、遷徙與親情。戰後他是吳鳳鄉（今阿里山鄉）首任鄉長，主張原住民自治，二二八時參與嘉義的武裝行動，後來被誘下山逮捕，1954 年遭槍決。獄中他寫了三十多封家書，也繼續寫歌，訣別信交代妻子別賣水田，說自己的魂會守著田地與山野。長女高菊花為了養家到美軍俱樂部唱歌，次子高英傑整理樂譜、翻譯家書。閃靈的〈護國山〉紀念的就是他和高菊花。',
'formosa singers 福爾摩沙合唱團':'把台灣人自己的歌重新編成合唱，是福爾摩沙合唱團一直在做的事。合唱指揮蘇慶俊留美回來後，在 1994 年創立這個團，從傳統歌謠唱到現代創作，台語、客語都有，也長期請作曲家寫新曲，合作過蕭泰然、石青如與日本的松下耕。他們把唱過的曲子印成合唱譜，累積超過一百首，讓別的合唱團也能唱。石青如替向陽台語詩譜的那批曲子，由他們錄成《土地的歌》，在傳藝金曲獎拿下作詞、專輯製作人與演唱詮釋三個獎。',
'lanyang symphony orchestra 蘭陽交響樂團':'宜蘭從前沒有自己的交響樂團，學音樂的孩子得往返台北。2016 年，團長陳仕杰與一群同好返鄉成立蘭陽交響樂團。他們也到學校與社區演出，還另外成立少年樂團，讓在地的孩子練習合奏。2019 年第一次登上國家音樂廳，演的是石青如紀念蔣渭水的雙協奏曲，後來又在宜蘭演出清唱劇《那些天，蔣渭水在牢裡》。',
'elite artists trio 菁英藝術家三重奏':'菁英藝術家三重奏用鋼琴、小提琴與大提琴，專門錄台灣的音樂。這個團成立於 2007 年，核心是鋼琴家陳玲玉與大提琴家婭力木，曲目有台灣民謠、客家歌與原住民音樂的改編，也委託年輕的台灣作曲家寫新曲。好幾張專輯都以「福爾摩沙」命名，其中一張全是蕭泰然的室內樂。他們也受邀到愛丁堡藝術節與北美演出。',
'tim lane & szu ling wu':'美國長笛家 Tim Lane 與鋼琴家 Szu Ling Wu 合作，用長笛與鋼琴錄了一整張蕭泰然的小品，還另外出版樂譜。Tim Lane 從 1989 年起在威斯康辛大學 Eau Claire 分校任教，曾在克里夫蘭管弦樂團演奏，也在當地創辦室內樂團。兩人還合作錄過 Ivar Lunde Jr. 的長笛曲。',
'sung-jen hsu':'作曲、鋼琴、指揮，徐頌仁三樣都做，走的是老一輩音樂家的路。他 1941 年生於花蓮，新竹中學時就替合唱團伴奏、指揮管樂團；大學先念物理，再轉哲學，同時跟許常惠、史惟亮學音樂，後來拿獎學金到德國科隆音樂院深造。他常把客家曲調放進西方古典的形式：鋼琴協奏曲用〈落大雨〉當主題，一段一段變化；鋼琴三重奏乾脆就叫《民謠》。回台後他指揮過臺北市立交響樂團，又在國立藝術學院任教多年，教出好幾位指揮，2013 年病逝。',
'su-ti chen':'牧師、校長、鋼琴家，陳泗治同時也是台灣最早一批作曲家之一。他 1911 年生於台北士林，在淡水中學校跟宣教士吳威廉的夫人學琴，後來到東京念神學，同時向木岡英三郎學作曲。他把台灣歌謠常用的五聲音階與歐洲浪漫派的和聲放在一起，寫下鋼琴曲《幻想曲－淡水》《臺灣素描》；清唱劇《上帝的羔羊》被稱為台灣第一首聖樂合唱曲。戰後他主持淡江中學約二十五年，退休後移居美國，1992 年在加州過世。2023 年中華郵政發行台灣近代作曲家郵票，他是其中一位。',
'鄭智仁':'診所看病之外，高雄的醫師鄭智仁寫了幾十年台語歌。他沒受過正規音樂教育，念醫學院時在美軍俱樂部跟樂團演出，靠自己摸索吉他與電子琴；1991 年結婚生子後，開始用母語寫歌，題材是土地、親情，還有台灣的動物與植物。他要求歌詞一聽就懂，旋律也簡單，好幾首收進中小學音樂課本。這些歌長年不靠唱片公司，由民間一個傳一個唱開，〈福爾摩莎頌〉更成了海外台灣人想家時唱的歌，李登輝 2001 年訪美時也與僑民合唱。福爾摩沙合唱團唱他的歌，拿過金曲獎最佳作詞與最佳演唱。',
'shien-ta su 蘇顯達':'到巴黎的第一年，蘇顯達連考試都沒通過。他是台南善化人，五歲跟叔叔學小提琴，東吳大學第一名畢業後拿獎學金留法，隨 Henryk Szeryng 與 Gérard Poulet 學習，從基本功重新練起，最後取得巴黎師範音樂學院的最高文憑。1986 年回台後，他擔任台北愛樂的樂團首席，也在大學任教。他拉蕭泰然的曲子特別久，把他的小提琴小品完整錄下，唱片獲得金曲獎，還把弓法指法整理成樂譜，讓後來的學生照著拉。他自己也拿過金曲獎最佳演奏人，2016 年獲頒吳三連獎，是第一位得獎的演奏家。',
'vakhtang jordania':'1983 年在芬蘭巡演時，Vakhtang Jordania 與小提琴家 Viktoria Mullova 坐車越過邊界到瑞典，從此離開蘇聯。兩人的照片登上各報頭版，躲了兩天才拿到簽證飛往美國。他是喬治亞人，在列寧格勒音樂院學指揮，1971 年在卡拉揚指揮大賽得獎，當過名指揮 Yevgeny Mravinsky 的助理，並帶領列寧格勒廣播等樂團。到美國後他重新開始，在卡內基音樂廳登台，又在美國、韓國與俄羅斯的樂團擔任指揮，也在莫斯科錄過蕭泰然的管弦樂曲。烏克蘭後來有一個以他為名的國際指揮大賽。',
}
res={x['key']:x for n in(1,2,3) for x in g(n)}
seed=[c+[None]*(9-len(c)) for c in json.load(open(R+'seed_cards.json',encoding='utf8'))]
comp={}
for l in open(R+'data/composers.txt',encoding='utf8'):
    p=l.rstrip('\n').split('|')
    if len(p)>3 and l[0]!='#':comp[p[1].lower()]=p[0]
ro=[];fa=[];out=[]
for k,t in T.items():
    x=res[k];cs=[c for c in seed if c[0].lower()==k or (k in comp and comp[k] in str(c[7]).split(' / '))];ys=[c[6] for c in cs] or [0];sc='cjk' if re.search('[\u4e00-\u9fff]',k) else 'latin';isc=k in comp
    print(k,len(cs))
    ro.append(dict(key=k,name=x['name'],variants=None,cards=len(cs),tier='D',mainGenre='classical',yearMin=min(ys),yearMax=max(ys),script=sc,classicalPerformer=not isc,collab=False,composer=isc,sampleAlbums=[c[0]+'｜'+c[1] for c in cs[:3]],shard=None,addedBy='taiwan-classical-20261226'))
    fa.append(dict(key=k,name=x['name'],tier='D',cards=len(cs),mainGenre='classical',yearRange=[min(ys),max(ys)],script=sc,collab=False,classicalPerformer=not isc,composerIntro=isc,poolAlbums=[dict(album=c[1],year=c[6],genres=c[5],composer=c[7],performer=c[0]) for c in cs],stats={},slotsHint={},research=[],published=[]))
    src=[]
    for v in x['slots'].values():
        for f in v['facts']:
            for u in(f['src'],f.get('src2')):
                if u and u not in src:src.append(u.replace('http://','https://'))
    out.append(dict(key=k,name=x['name'],status='thin' if x['status']=='thin' else 'full',intro=t,src=src[:5]))
S=lambda p,o:json.dump(o,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=1)
S(R+f'batch-progress/artist-intro/roster-taiwan-{B}.json',dict(generatedAt='2026-12-26',source='taiwan-classical-20261226',addedBy='taiwan-classical-20261226',artists=len(ro),entries=ro))
S(D+f'facts/{B}-facts.json',fa);S(D+f'output/{B}-out-1.json',out)
open(D+f'cut/{B}.txt','w',encoding='utf8').write('\n'.join(T)+'\n')
p=D+'progress.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);L=d['batches'] if 'batches' in d else d[list(d)[-1]]
L[:]=[b for b in L if b['batch']!=B]+[dict(batch=B,tier='D',genres=['classical'],keys=list(T),state='published',note='台灣音樂家古典批（taiwan-classical-20261226）的作曲家與演奏者 13 位；鄭大猷查無生平，不寫',reviewFixes=0)]
open(p,'w',encoding='utf8').write(json.dumps(d,ensure_ascii=False,indent=1)+('\n' if raw.endswith('\n') else ''))

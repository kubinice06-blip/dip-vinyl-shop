# 樂評預抓：每張卡去十幾個樂評站的內容接口查，整篇存下來給研究組讀（不吃搜尋額度）。
#   python3 src.py <批次,批次…>        → data/src/<編號>.json；已有的跳過
#   python3 src.py q "Reiner Strauss"  → 臨時查一組字，印出標題與網址
#   python3 src.py read <網址或 wp-json 網址>  → 印出內文
import json,re,os,sys,time,html,threading,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data')+'/'; UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
WP={'classicstoday':'https://www.classicstoday.com','musicweb':'https://musicwebinternational.com','audaud':'https://www.audaud.com','classicreview':'https://theclassicreview.com','pizzicato':'https://www.pizzicato.lu','limelight':'https://limelight-arts.com.au','colinscolumn':'https://www.colinscolumn.com','posfeed':'https://positive-feedback.com','strings':'https://stringsmagazine.com','cguitar':'https://classicalguitarmagazine.com','operatoday':'https://operatoday.com','bostonmi':'https://www.classical-scene.com'}
BLOG={'candor':'https://classicalcandor.blogspot.com'}
last={};lock={k:threading.Lock() for k in [*WP,*BLOG,'arkiv','web']}
def get(site,u,gap=1.1,tries=2):
    for i in range(tries):
        with lock[site]:
            w=last.get(site,0)+gap-time.time()
            if w>0: time.sleep(w)
            last[site]=time.time()
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=22).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if e.code in (404,400,401,403): return ''
            time.sleep(6)
        except Exception: time.sleep(2)
    return ''
def clean(h):
    h=re.sub(r'(?is)<(script|style|figure|iframe|noscript).*?</\1>',' ',h or ''); h=re.sub(r'(?i)<br\s*/?>|</p>|</div>|</li>|</h\d>|</tr>','\n',h)
    return re.sub(r'\n\s*\n+','\n',re.sub(r'[ \t\xa0]+',' ',html.unescape(re.sub(r'<[^>]+>','',h)))).strip()
def wp(site,q,n=6):
    j=get(site,WP[site]+'/wp-json/wp/v2/search?'+urllib.parse.urlencode(dict(search=q,per_page=n)))
    try: return [dict(site=site,title=clean(x['title']),url=x['url'],api=x['_links']['self'][0]['href']) for x in json.loads(j) if x.get('subtype') not in ('page','category','product')]
    except Exception: return []
def wptext(r):
    try: x=json.loads(get(r['site'],r['api'])); r['date']=x.get('date','')[:10]; return clean((x.get('content') or {}).get('rendered',''))
    except Exception: return ''
def blog(site,q,n=6):
    try: return [dict(site=site,title=e['title']['$t'],url=next(l['href'] for l in e['link'] if l['rel']=='alternate'),date=e['published']['$t'][:10],text=clean((e.get('content') or e.get('summary') or {}).get('$t',''))) for e in json.loads(get(site,BLOG[site]+'/feeds/posts/default?'+urllib.parse.urlencode(dict(q=q,alt='json')|{'max-results':n}))).get('feed',{}).get('entry',[])]
    except Exception: return []
def arkiv(q,n=8):
    try: return [dict(site='arkiv',title=p['title'],url='https://arkivmusic.com'+p['url'].split('?')[0],text=clean(p.get('body',''))) for p in json.loads(get('arkiv','https://arkivmusic.com/search/suggest.json?'+urllib.parse.urlencode({'q':q,'resources[type]':'product','resources[limit]':n})))['resources']['results']['products']]
    except Exception: return []
def excerpt(t,names,cap=6500):
    if len(t)<=cap: return t
    ps=t.split('\n'); hit=[i for i,p in enumerate(ps) if any(n in norm(p) for n in names)]; keep=sorted({j for i in hit for j in (i-1,i,i+1) if 0<=j<len(ps)}|{0}); out='';prev=-1
    for j in keep:
        out+=('\n…\n' if j!=prev+1 and prev>=0 else '\n')+ps[j]; prev=j
        if len(out)>cap: break
    return out.strip()[:cap+400]
import unicodedata
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^a-z0-9 ]',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').replace('ø','o').replace('ł','l').replace('ß','ss').lower()) if not unicodedata.combining(c)))).strip()
PART={'de','la','von','van','der','di','du','los','the','of','and','le','del'}
def surname(a):
    a=re.sub(r'\s*[\u3000-\u9fff\uac00-\ud7af\u0400-\u04ff].*','',a).strip() or a
    if re.search(r'Quartet|Trio|Orchestra|Ensemble|Singers|Choir|Musici|Consort|Quintet|Chor|Philharmon|Symphony|Players|Solisti|Virtuosi|Brass|Academy|Scholars|Sixteen|Voces|Duo\b',a): return norm(a)
    w=norm(a).split(); return w[-1] if w else ''
FULL={}
for f in ('/home/user/dip-vinyl-shop/data/composers.txt',H+'/../composers-new.txt',H+'/../composers-new2.txt'):
    for l in open(f,encoding='utf8'):
        p=l.rstrip('\n').split('|')
        if len(p)>1 and l[0]!='#': FULL[p[0]]=p[1]
def cname(x):
    w=norm(x if norm(x) else FULL.get(x,'')) or norm(FULL.get(x,'')); w=re.sub(r' (ii|i|iii)$','',w).split(); return w[-1] if w else ''
def card(c):
    f=D+f"src/{c['n']}.json"
    if os.path.exists(f): return
    ns=[x for x in (surname(x) for x in re.split(r' & |, |／| / ',c['artist'])) if x][:2] or [w for w in norm(c.get('lab') or c['album']).split() if len(w)>3][:1] or ['classical']; comps=[x for x in dict.fromkeys(cname(x) for x in c['comp'][:3]) if x]
    words=[w for w in norm(re.sub(r'\(.*?\)','',c['album'])).split() if len(w)>3 and w not in comps and not w.isdigit() and w not in {'symphony','symphonies','concerto','concertos','sonata','sonatas','piano','violin','cello','quartet','quartets','suite','suites','complete','works','music','overture','overtures','orchestral'}][:2]
    qs=[f'{ns[0]} {k}' for k in comps[:2]]+([f"{ns[0]} {' '.join(words)}"] if words else []); qs=list(dict.fromkeys(qs))[:3] or [ns[0]]
    al=[*ns,*[surname(p) for p in c['people'][:4]]]; keys={*comps,*words}
    def ok(x):
        t=norm(x['title']+' '+x['text']); s=sum(4 for n in ns if n in norm(x['title']))+sum(2 for k in keys if k in norm(x['title']))+min(6,sum(t.count(n) for n in ns))+min(4,sum(1 for k in keys if k in t))
        return s if any(n in t for n in ns) and any(k in t for k in keys) else 0
    opera=c['cat'] in ('歌劇','歌曲、合唱與跨界','歌手與合唱名家'); sites=[s for s in WP if not((s=='operatoday' and not opera) or (s=='cguitar' and not re.search('guitar|吉他',c['album']+c['cat'],re.I)) or (s=='strings' and not re.search('小提琴|大提琴|弦樂|室內樂',c['cat'])))]
    def job(s):
        seen={}
        for q in qs:
            for r in (wp(s,q) if s in WP else blog(s,q) if s in BLOG else arkiv(q)): seen.setdefault(r['url'],r)
        R=sorted(seen.values(),key=lambda r:-(sum(4 for n in ns if n in norm(r['title']))+sum(2 for k in keys if k in norm(r['title']))))[:5 if s in WP else 10]
        for r in R:
            if 'text' not in r: r['text']=wptext(r)
            r['score']=ok(r)
        return sorted([r for r in R if r['score']],key=lambda r:-r['score'])[:3]
    with ThreadPoolExecutor(16) as ex: got=[x for L in ex.map(job,[*sites,*BLOG,'arkiv']) for x in L]
    got.sort(key=lambda r:-r['score']); al=[n for n in al if n]
    for r in got: r.pop('api',None); r['text']=excerpt(r['text'],al)
    json.dump(dict(n=c['n'],artist=c['artist'],album=c['album'],q=qs,items=got[:12]),open(f,'w'),ensure_ascii=False,indent=1); return len(got)
if __name__=='__main__':
    os.makedirs(D+'src',exist_ok=True); a=sys.argv
    if a[1]=='q':
        with ThreadPoolExecutor(16) as ex:
            for L in ex.map(lambda s:wp(s,a[2]) if s in WP else blog(s,a[2]) if s in BLOG else arkiv(a[2]),[*WP,*BLOG,'arkiv']):
                for r in L: print(r['site'],'|',r['title'][:110],'|',r['url'])
    elif a[1]=='read':
        u=a[2]; s=next((k for k,v in {**WP,**BLOG}.items() if v.split('//')[1].replace('www.','') in u),'web'); print(clean(get(s,u))[:int(a[3]) if len(a)>3 else 9000])
    else:
        want={int(x) for x in a[1].split(',')}; C=[c for c in json.load(open(H+'/cards.json')) if c['b'] in want]; t0=time.time()
        with ThreadPoolExecutor(5) as ex:
            for i,(c,k) in enumerate(zip(C,ex.map(card,C))): print(c['n'],c['artist'][:24],'|',c['album'][:40],'→',k,f'{time.time()-t0:.0f}s',flush=True)

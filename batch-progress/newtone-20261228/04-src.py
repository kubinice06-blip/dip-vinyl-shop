# 樂評預抓（不吃搜尋額度）：python3 04-src.py <起>-<迄> → data/src/<n>.json；q "字" 臨時查；read <網址>
import json,re,os,sys,time,html,threading,unicodedata,subprocess,urllib.parse
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));D=H+'/data/';UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
WP={'igloo':'https://igloomag.com','xlr8r':'https://xlr8r.com','acloserlisten':'https://acloserlisten.com','stampthewax':'https://stampthewax.com','quietus':'https://thequietus.com','popmatters':'https://www.popmatters.com','musicomh':'https://www.musicomh.com','backseat':'https://backseatmafia.com','freq':'https://freq.org.uk','ransomnote':'https://theransomnote.com','clash':'https://www.clashmusic.com','esound':'https://www.electronicsound.co.uk','crack':'https://crackmagazine.net','selftitled':'https://self-titledmag.com','sanctuary':'https://musicismysanctuary.com','spectrum':'https://www.spectrumculture.com','ein':'https://everythingisnoise.net','paste':'https://www.pastemagazine.com','inverted':'https://inverted-audio.com','kmag':'https://www.kmag.co.uk','loudquiet':'https://www.loudandquiet.com'}
WC={'banbantonton':'banbantonton.com'}
last={};lock={k:threading.Lock() for k in [*WP,*WC,'web']}
def get(site,u,gap=1.0):
    for i in range(2):
        with lock[site]:
            w=last.get(site,0)+gap-time.time()
            if w>0: time.sleep(w)
            last[site]=time.time()
        r=subprocess.run(['curl','-s','-L','-m','18','-A',UA,'-w','\n%{http_code}',u],capture_output=True).stdout.decode('utf8','ignore');t,_,k=r.rpartition('\n')
        if k=='200': return t
        if k in('404','400','401','403'): return ''
        time.sleep(5)
    return ''
def clean(h):
    h=re.sub(r'(?is)<(script|style|figure|iframe|noscript).*?</\1>',' ',h or '');h=re.sub(r'(?i)<br\s*/?>|</p>|</div>|</li>|</h\d>|</tr>','\n',h)
    return re.sub(r'\n\s*\n+','\n',re.sub(r'[ \t\xa0]+',' ',html.unescape(re.sub(r'<[^>]+>','',h)))).strip()
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^\w ]|_',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower().replace("'",'').replace('’','')) if not unicodedata.combining(c)))).strip()
def wp(s,q,n=5):
    try: return [dict(site=s,title=clean(x['title']),url=x['url'],api=x['_links']['self'][0]['href']) for x in json.loads(get(s,WP[s]+'/wp-json/wp/v2/search?'+urllib.parse.urlencode(dict(search=q,per_page=n)))) if x.get('subtype') not in('page','category','product')]
    except Exception: return []
def wc(s,q,n=6):
    try: return [dict(site=s,title=clean(p['title']),url=p['URL'],date=p['date'][:10],text=clean(p['content'])) for p in json.loads(get(s,f'https://public-api.wordpress.com/rest/v1.1/sites/{WC[s]}/posts?'+urllib.parse.urlencode(dict(search=q,number=n))))['posts']]
    except Exception: return []
def full(r):
    if 'text' in r: return
    try: x=json.loads(get(r['site'],r['api']));r['date']=x.get('date','')[:10];r['text']=clean((x.get('content') or {}).get('rendered',''))
    except Exception: r['text']=''
def excerpt(t,names,cap=4500):
    if len(t)<=cap: return t
    ps=t.split('\n');hit=[i for i,p in enumerate(ps) if any(n in norm(p) for n in names)];keep=sorted({j for i in hit for j in(i-1,i,i+1,i+2) if 0<=j<len(ps)});o='';pv=-1
    for j in keep:
        o+=('\n…\n' if j!=pv+1 and pv>=0 else '\n')+ps[j];pv=j
        if len(o)>cap: break
    return o.strip()[:cap+300]
def card(c):
    f=D+f"src/{c['n']}.json"
    if os.path.exists(f): return
    ar=norm(re.split(r'\s*/\s*| feat| ft\.',c['a'],flags=re.I)[0]);al=norm(re.sub(r'\s*[\(（\[].*?[\)）\]]','',c['b'])) or norm(c['b']);q=f'{ar} {al}'
    def job(s):
        R=wp(s,q) if s in WP else wc(s,q);out=[]
        for r in R:
            t0=norm(r['title'])
            if s in WP and not(ar in t0 or al in t0): continue
            full(r);t=norm(r['title']+' '+r['text'])
            if ar in t and al in t: r['score']=(4 if ar in t0 else 0)+(3 if al in t0 else 0)+min(4,t.count(ar))+min(3,t.count(al));out.append(r)
        return sorted(out,key=lambda r:-r['score'])[:2]
    with ThreadPoolExecutor(22) as ex: got=[x for L in ex.map(job,[*WP,*WC]) for x in L]
    got.sort(key=lambda r:-r['score'])
    for r in got: r.pop('api',None);r['text']=excerpt(r['text'],[ar,al] if len(al)>4 else [ar])
    json.dump(dict(n=c['n'],a=c['a'],b=c['b'],items=got[:8]),open(f,'w'),ensure_ascii=False,indent=1);return len(got)
if __name__=='__main__':
    os.makedirs(D+'src',exist_ok=True);a=sys.argv
    if a[1]=='q':
        with ThreadPoolExecutor(22) as ex:
            for L in ex.map(lambda s:wp(s,a[2]) if s in WP else wc(s,a[2]),[*WP,*WC]):
                for r in L: print(r['site'],'|',r['title'][:110],'|',r['url'])
    elif a[1]=='read':
        u=a[2];s=next((k for k,v in WP.items() if v.split('//')[1].replace('www.','') in u),'web');print(clean(get(s,u))[:int(a[3]) if len(a)>3 else 9000])
    else:
        x,y=map(int,a[1].split('-'));C=[c for c in json.load(open(D+'list.json')) if x<=c['n']<=y];t=time.time()
        with ThreadPoolExecutor(3) as ex:
            for c,k in zip(C,ex.map(card,C)): print(c['n'],c['a'][:22],'|',c['b'][:32],'→',k,f'{time.time()-t:.0f}s',flush=True)

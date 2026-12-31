# MusicBrainz 找 release-group：python3 02-mb.py（1 次／秒、可續跑）→ data/mb.json
import json,os,re,sys,time,unicodedata,urllib.parse,urllib.request
H=os.path.dirname(os.path.abspath(__file__));F=H+'/data/mb.json';D=json.load(open(F)) if os.path.exists(F) else {}
UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
import threading
from concurrent.futures import ThreadPoolExecutor
LK=threading.Lock();LT=[0]
def mb(u):
    for i in range(40):
        with LK:
            w=LT[0]+1.15-time.time()
            if w>0: time.sleep(w)
            LT[0]=time.time()
        try: return json.loads(urllib.request.urlopen(urllib.request.Request('https://musicbrainz.org/ws/2/'+u,headers={'User-Agent':UA}),timeout=40).read())
        except Exception as e:
            if getattr(e,'code',0) in(400,404): return {}
            time.sleep(3)
    return None
q=lambda s:re.sub(r'([+\-&|!(){}\[\]^"~*?:\\/])',r'\\\1',s)
def cand(g): return dict(id=g['id'],t=g['title'],p=g.get('primary-type'),s=g.get('secondary-types') or [],d=g.get('first-release-date'),a=''.join(x['name']+x.get('joinphrase','') for x in g.get('artist-credit',[])),dis=[x['artist'].get('disambiguation','') for x in g.get('artist-credit',[])],sc=g.get('score'))
def one(c):
    k=str(c['n']);al=re.sub(r'\s*[\(（\[].*?[\)）\]]','',c['b']).strip() or c['b'];ar=re.split(r'\s*/\s*',c['a'])[0]
    r=mb('release-group/?'+urllib.parse.urlencode(dict(query=f'releasegroup:"{q(al)}" AND artist:"{q(ar)}"',fmt='json',limit=8)))
    if r is None: return
    G=[cand(g) for g in r.get('release-groups',[])]
    if not G:
        r=mb('release-group/?'+urllib.parse.urlencode(dict(query=f'releasegroup:({q(al)}) AND artist:({q(ar)})',fmt='json',limit=8)))
        if r is None: return
        G=[cand(g) for g in r.get('release-groups',[])]
    with LK: D[k]=G;json.dump(D,open(F,'w'),ensure_ascii=False)
    print(len(D),c['n'],len(G),flush=True)
B=json.load(open(H+'/batches.json'));LL={c['n']:c for c in json.load(open(H+'/data/list.json'))}
with ThreadPoolExecutor(4) as ex: list(ex.map(one,[LL[n] for v in B.values() for n in v if str(n) not in D]))
print('done',len(D),'空',sum(1 for v in D.values() if not v))

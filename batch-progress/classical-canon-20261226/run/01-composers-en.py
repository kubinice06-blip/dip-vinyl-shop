# 每軌作曲家的英文名：先抓 Apple 美國頁，沒有就英國頁、再沒有留空（用台灣頁的中文名補）→ data/compen.json。只抓還沒有的
import json,os,sys,time,threading,urllib.request
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); D=os.path.join(H,'..','data')+'/'; sys.path.insert(0,os.path.join(H,'..','tools'))
from amweb import data
F=D+'compen.json'; R=json.load(open(F)) if os.path.exists(F) else {}; L=threading.Lock(); last=[0]
def page(u):
    for k in range(3):
        with L:
            w=last[0]+0.35-time.time()
            if w>0: time.sleep(w)
            last[0]=time.time()
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 dip-vinyl-shop/1.0'}),timeout=40).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if e.code==404: return ''
            print('web',e.code,flush=True); time.sleep(15)
        except Exception: time.sleep(3)
    return ''
def one(c):
    for cc in ('us','gb'):
        h=page(f'https://music.apple.com/{cc}/album/{c}'); d=data(h) if h else {}; out=[]
        def walk(x):
            if isinstance(x,dict):
                if 'trackNumber' in x and x.get('title'): out.append([x.get('title'),x.get('workName') or '',x.get('composer') or '',x.get('artistName') or ''])
                else:
                    for v in x.values(): walk(v)
            elif isinstance(x,list):
                for v in x: walk(v)
        walk(d)
        if out: return c,dict(cc=cc,t=out)
    return c,None
todo=[str(e['rec']['cid']) for e in json.load(open(D+'verified.json')) if not R.get(str(e['rec']['cid']))]; print('要抓',len(todo),flush=True)
with ThreadPoolExecutor(6) as ex:
    for i,(c,o) in enumerate(ex.map(one,todo)):
        if o: R[c]=o
        if i%40==39: json.dump(R,open(F,'w'),ensure_ascii=False); print(i+1,flush=True)
json.dump(R,open(F,'w'),ensure_ascii=False); print('完成',len(R),flush=True)

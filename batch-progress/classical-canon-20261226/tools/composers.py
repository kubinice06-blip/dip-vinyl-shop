# 抓每張選片在 Apple Music 台灣頁「每一軌：曲名、作品名、作曲家」→ trkcomp.json；只抓還沒有的。用法：python3 tools/composers.py [資料夾，預設 data]
import json,re,os,sys,time,urllib.request,threading
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); S=(sys.argv[1] if len(sys.argv)>1 else os.path.join(H,'..','data'))+'/'; sys.path.insert(0,H)
from amweb import data
F=S+'trkcomp.json'; R=json.load(open(F)) if os.path.exists(F) else {}
L=threading.Lock(); last=[0]; GAP=0.35
def page(u):
    for k in range(3):
        with L:
            w=last[0]+GAP-time.time()
            if w>0: time.sleep(w)
            last[0]=time.time()
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 dip-vinyl-shop/1.0'}),timeout=40).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if e.code==404: return ''
            print('web',e.code,flush=True); time.sleep(15)
        except Exception as e: time.sleep(3)
    return ''
def one(c):
    h=page(f'https://music.apple.com/tw/album/{c}'); d=data(h) if h else {}; out=[]
    def walk(x):
        if isinstance(x,dict):
            if 'trackNumber' in x and x.get('title'): out.append([x.get('title'),x.get('workName') or '',x.get('composer') or ''])
            else:
                for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(d); return c,out
ids=[str(e['rec']['cid']) for e in json.load(open(S+'verified.json'))]
todo=[c for c in ids if not R.get(c)]
print('要抓',len(todo),flush=True)
with ThreadPoolExecutor(5) as ex:
    for i,(c,o) in enumerate(ex.map(one,todo)):
        R[c]=o
        if i%40==39: json.dump(R,open(F,'w'),ensure_ascii=False); print(i+1,flush=True)
json.dump(R,open(F,'w'),ensure_ascii=False); print('完成',len(R),'空的',sum(1 for v in R.values() if not v),flush=True)

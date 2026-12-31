# 抓沒填作曲家的獨奏會／選輯卡：Apple 英文頁每軌的作曲家 → tracks.json。python3 fetch.py
import json,re,sys,os,time,unicodedata,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,H+'../tools'); from amweb import data
R='/home/user/dip-vinyl-shop/'; n=lambda s:re.sub(r'[^\w]+','',unicodedata.normalize('NFKC',s).lower())
M=json.load(open(R+'data/apple-audio-map-v1.json'))['entries']; X={n(v['artist'])+'|'+n(v['album']):v for v in M.values()}
S={(c[0],c[1]):c for c in json.load(open(R+'seed_cards.json'))}; F=H+'tracks.json'; O=json.load(open(F)) if os.path.exists(F) else {}
def page(u):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 dip-vinyl-shop/1.0'}),timeout=40).read().decode('utf8','ignore')
        except urllib.error.HTTPError as e:
            if e.code==404: return ''
            time.sleep(12)
        except Exception: time.sleep(3)
    return ''
def one(l):
    a,b=l.split('|',1); c=S.get((a,b)); v=X.get(n(a)+'|'+n(b))
    if not c: return l,'卡池沒有',None
    if not v or not v.get('collectionId'): return l,'沒有 Apple 編號',None
    if O.get(l,{}).get('t'): return l,None,O[l]
    cc=(v.get('storefront') or 'TW').lower(); out=[]
    for u in (f"https://music.apple.com/{cc}/album/{v['collectionId']}?l=en-GB",f"https://music.apple.com/us/album/{v['collectionId']}",):
        h=page(u); d=data(h) if h else {}
        def walk(x):
            if isinstance(x,dict):
                if 'trackNumber' in x and x.get('title'): out.append([x.get('title'),x.get('workName') or '',x.get('composer') or ''])
                else:
                    for w in x.values(): walk(w)
            elif isinstance(x,list):
                for w in x: walk(w)
        walk(d)
        if out: break
    return l,None,{'cid':v['collectionId'],'name':v.get('collectionName'),'t':out}
L=[l.strip() for l in open(H+'list.txt') if l.strip()]
for l,err,v in ThreadPoolExecutor(5).map(one,L):
    if err: print('✗',l,err)
    else: O[l]=v
json.dump(O,open(F,'w'),ensure_ascii=False); print(len(O),'空的',[k for k,v in O.items() if not v['t']])

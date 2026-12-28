# 選封面並排聯絡表：python3 11-covers.py 1 → cover.json（Bandcamp → CAA → Apple 專輯頁）＋ data/covers/b1-1.jpg；cover-pick.json 可指定 {"n":{"url","source","cid"}}
# 同時選 Apple 專輯：apple-pick.json（人工優先；沒有就取第一個不待核對、非 Single／Live／Remix 的）
import json,os,sys,re,io,subprocess
from concurrent.futures import ThreadPoolExecutor as P
from PIL import Image,ImageDraw,ImageFont
H=os.path.dirname(os.path.abspath(__file__))+'/';J=lambda f,d={}:json.load(open(H+f)) if os.path.exists(H+f) else dict(d)
b=sys.argv[1];DR=J('drop.json');NS=[n for n in J('batches.json')[b] if str(n) not in DR];L={c['n']:c for c in json.load(open(H+'data/list.json'))}
bc,ap,ID,PK,CV,AP=J('data/bc.json'),J('data/apple.json'),J('ident.json'),J('cover-pick.json'),J('cover.json'),J('apple-pick.json')
os.makedirs(H+'data/covers',exist_ok=True);UA='dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'
def dl(u):
    r=subprocess.run(['curl','-s','-L','-m','45','-A',UA,u],capture_output=True).stdout
    try: im=Image.open(io.BytesIO(r)).convert('RGB');return im
    except Exception: return None
def apimg(cid,cc='tw'):
    r=subprocess.run(['curl','-s','-m','20',f'https://itunes.apple.com/lookup?id={cid}&country={cc}'],capture_output=True).stdout
    try: return json.loads(r)['results'][0]['artworkUrl100'].replace('100x100bb','1000x1000bb')
    except Exception: return None
def g(n):
    s=str(n)
    if not AP.get(s):
        X0=[x for x in (ap.get(s) or []) if x[-1]!='?'];X=[x for x in X0 if not re.search(r'single|live|remix|anniversary|instrumental|expanded',x[1],re.I)] or X0;AP[s]=dict(cid=X[0][0],cc=X[0][4] if len(X[0])>4 else 'tw',name=X[0][1]) if X else None
    T=[]
    if s in PK: T=[PK[s]]
    else:
        for x in (bc.get(s) or [])[:1]:
            if x.get('img') and x['s']>=1.7: T.append(dict(url=re.sub(r'_\d+\.jpg$','_10.jpg',x['img']),source='bandcamp'))
        if ID.get(s,{}).get('rg'): T.append(dict(url=f"https://coverartarchive.org/release-group/{ID[s]['rg']}/front-500",source='caa'))
        if AP.get(s): T.append(dict(source='apple-verified-collection',cid=AP[s]['cid']))
    for t in T+T[-1:]:
        if t['source'].startswith('apple') and not t.get('url'): t['url']=apimg(t['cid'],AP[s].get('cc','tw')) if AP.get(s) else None
        im=t.get('url') and dl(t['url'])
        if im: im.save(H+f'data/covers/{n}.jpg');return n,t,im
    return n,None,None
R=list(P(6).map(g,NS));F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for n,t,im in R:
    if t: CV[str(n)]=t
    else: print('沒封面',n,L[n]['a'],'|',L[n]['b']);CV.pop(str(n),None)
    if im and (min(im.size)<450 or abs(im.size[0]-im.size[1])>12): print('尺寸',n,im.size,t['source'])
json.dump(CV,open(H+'cover.json','w'),ensure_ascii=False,indent=0);json.dump(AP,open(H+'apple-pick.json','w'),ensure_ascii=False,indent=0)
R=[r for r in R if r[2]]
for p in range(0,len(R),25):
    S=Image.new('RGB',(5*260,5*296),'white');d=ImageDraw.Draw(S)
    for i,(n,t,im) in enumerate(R[p:p+25]):
        x,y=(i%5)*260,(i//5)*296;S.paste(im.resize((250,250)),(x+5,y+3));q=lambda s:s.encode('latin1','ignore').decode('latin1')
        d.text((x+6,y+254),f"{n} {q(L[n]['a'])[:22]} [{t['source'][:2]}]",fill='black',font=F);d.text((x+6,y+272),q(L[n]['b'])[:30],fill='#555',font=F)
    S.save(H+f'data/covers/b{b}-{p//25+1}.jpg',quality=80)
print(len(R),'/',len(NS))

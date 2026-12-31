# 抓每張選片的封面縮圖，依批次各拼成一張 WebP（8 欄，每格 160px）。用法：python3 tools/covers.py <資料夾> <輸出資料夾>
import json,sys,os,io,urllib.request,concurrent.futures as cf
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from batches import O,order,bat
D,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True); C=os.path.join(D,'cov'); os.makedirs(C,exist_ok=True)
T=160
def get(n):
    f=os.path.join(C,f"{O[n]['rec']['cid']}.jpg")
    if os.path.exists(f) and os.path.getsize(f)>500: return n,None
    u=O[n]['rec']['img'].replace('100x100bb',f'{T}x{T}bb')
    for k in range(3):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20).read()
            Image.open(io.BytesIO(b)).verify(); open(f,'wb').write(b); return n,None
        except Exception as e: err=str(e)
    return n,err
with cf.ThreadPoolExecutor(8) as ex: bad=[(O[n]['key'],e) for n,e in ex.map(get,order) if e]
print('抓不到',len(bad),bad[:5])
if not bad:
    for b in range(1,15):
        L=[n for n in order if bat[n]==b]; rows=(len(L)+7)//8; S=Image.new('RGB',(8*T,rows*T),(200,200,200))
        for i,n in enumerate(L):
            im=Image.open(os.path.join(C,f"{O[n]['rec']['cid']}.jpg")).convert('RGB').resize((T,T),Image.LANCZOS); S.paste(im,((i%8)*T,(i//8)*T))
        f=os.path.join(OUT,f'b{b}.webp'); S.save(f,'WEBP',quality=72,method=6); print(b,len(L),S.size,os.path.getsize(f)//1024,'KB')

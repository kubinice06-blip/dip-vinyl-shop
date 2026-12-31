# 全部上架以後的名單頁資料：albums.json（盤名、演出者、年份改用上架時的定稿，多一欄站上卡片代碼）＋各批封面拼圖。
# 用法（repo 根目錄）：python3 batch-progress/classical-canon-20261226/tools/page-done.py <舊的頁面資料夾> <輸出資料夾>
import json,sys,os,io,re,subprocess,urllib.request,concurrent.futures as cf
from PIL import Image
OLD,OUT=sys.argv[1],sys.argv[2]; T=160
M={}
for b in range(1,15):
    for a in json.load(open(f'onboarding-manifest-classical-canon-b{b:02d}.json',encoding='utf8'))['albums']: M[a['_n']]=(b,a)
seed={(r[0],r[1]):r for r in json.load(open('seed_cards.json',encoding='utf8'))}
old=json.load(open(os.path.join(OLD,'albums.json'),encoding='utf8')); cjk=re.compile(r'[\u3040-\u30ff\u4e00-\u9fff]')
gone={r[0] for r in old if (M[r[0]][1]['artist'],M[r[0]][1]['album']) not in seed}   # 上架後又移除的卡，不列
old=[r for r in old if r[0] not in gone]
keys=[(M[r[0]][1]['artist'],M[r[0]][1]['album']) for r in old]
code=json.loads(subprocess.run(['node','-e','const S=require(process.cwd()+"/dip-shop.js");const D=S.albumCode?S:globalThis.DipShop;let t="";process.stdin.on("data",d=>t+=d).on("end",()=>console.log(JSON.stringify(JSON.parse(t).map(([a,b])=>D.albumCode(a,b)))))'],input=json.dumps(keys),capture_output=True,text=True,check=True).stdout)
assert len(set(code))==len(old)
new=[]
for r,c in zip(old,code):
    b,a=M[r[0]]; assert b==r[1]
    y=seed[(a['artist'],a['album'])][6]; assert isinstance(y,int),(r[0],y)
    new.append([r[0],b,a['artist'],'' if cjk.search(a['artist']) else r[3],a['album'],y,r[6],r[7],r[8],r[9],c])
L=json.load(open(os.path.join(OLD,'people.json'),encoding='utf8'))   # 名家：拿掉移除的專輯；一張唱片都不剩的人也不列
for r in L: r[6]=[n for n in r[6] if n not in gone]
keep=[i for i,r in enumerate(L) if r[4] or r[5] or r[6]]; seq={i:j for j,i in enumerate(keep)}; L=[L[i] for i in keep]; print('people',len(L))
open(os.path.join(OUT,'people.json'),'w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in L)+'\n]\n')
for r in new: r[9]=[seq[i] for i in r[9]]   # 這一欄是名家的序，有人拿掉就要重編
open(os.path.join(OUT,'albums.json'),'w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in new)+'\n]\n')
C=os.path.join(OUT,'..','cov2'); os.makedirs(C,exist_ok=True); os.makedirs(os.path.join(OUT,'covers'),exist_ok=True)
def get(n):
    f=os.path.join(C,f'{n}.jpg')
    if os.path.exists(f) and os.path.getsize(f)>500: return n,None
    u=re.sub(r'/\d+x\d+bb(-\d+)?\.',f'/{T}x{T}bb.',M[n][1]['cover']['url']).replace('/front-500','/front-250')
    for k in range(3):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'dip-vinyl-shop/1.0'}),timeout=25).read()
            Image.open(io.BytesIO(d)).verify(); open(f,'wb').write(d); return n,None
        except Exception as e: err=str(e)
    return n,err+' '+u
with cf.ThreadPoolExecutor(10) as ex: bad=[x for x in ex.map(get,[r[0] for r in old]) if x[1]]
print('抓不到',len(bad),bad[:5])
if not bad:
    for b in range(1,15):
        L=[r[0] for r in old if r[1]==b]; rows=(len(L)+7)//8; S=Image.new('RGB',(8*T,rows*T),(200,200,200))
        for i,n in enumerate(L):
            im=Image.open(os.path.join(C,f'{n}.jpg')).convert('RGB').resize((T,T),Image.LANCZOS); S.paste(im,((i%8)*T,(i//8)*T))
        S.save(os.path.join(OUT,'covers',f'b{b}.webp'),'WEBP',quality=72,method=6)
print('albums',len(new),'年份',min(r[5] for r in new),max(r[5] for r in new))

# 封面聯絡表：python3 covers.py 1 → data/covers/b1-1.jpg …（24 張一頁，標編號與掛名），封面本體存 data/covers/<編號>.jpg
import json,os,sys,io,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
from PIL import Image,ImageDraw,ImageFont
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../data/covers/'; os.makedirs(D,exist_ok=True); b=int(sys.argv[1]); C=[c for c in json.load(open(H+'/cards.json')) if c['b']==b]
def g(c):
    f=D+f"{c['n']}.jpg"
    if not os.path.exists(f):
        for i in range(3):
            try: open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(c['img'],headers={'User-Agent':'dip-vinyl-shop/1.0'}),timeout=20).read()); break
            except Exception as e: err=e
        else: return c['n'],None,str(err)
    im=Image.open(f); return c['n'],im.size,None
R=list(P(12).map(g,C)); print([r for r in R if not r[1] or r[1][0]<500 or abs(r[1][0]-r[1][1])>4])
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()
for p in range(0,len(C),24):
    S=Image.new('RGB',(6*260,4*300),'white'); d=ImageDraw.Draw(S)
    for i,c in enumerate(C[p:p+24]):
        x,y=(i%6)*260,(i//6)*300
        try: S.paste(Image.open(D+f"{c['n']}.jpg").convert('RGB').resize((250,250)),(x+5,y+5))
        except Exception as e: d.text((x+9,y+100),'X '+str(e)[:20],fill='red',font=F)
        d.text((x+6,y+257),f"{c['n']} {c['artist'].encode('latin1','ignore').decode('latin1')[:24]}",fill='black',font=F); d.text((x+6,y+276),c['album'].encode('latin1','ignore').decode('latin1')[:28],fill='#555',font=F)
    S.save(D+f'b{b}-{p//24+1}.jpg',quality=82)
print(len(C))

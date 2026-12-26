# 頁首封面牆：每批挑幾張，拼成 2 列 × 20 欄。用法：python3 tools/wall.py <資料夾> <輸出檔>
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from batches import O,order
from PIL import Image
import colorsys
D,F=sys.argv[1],sys.argv[2]; T=120
def score(n):
    im=Image.open(os.path.join(D,'cov',f"{O[n]['rec']['cid']}.jpg")).convert('RGB').resize((12,12)); px=list(im.getdata())
    return sum(colorsys.rgb_to_hsv(r/255,g/255,b/255)[1]*(max(r,g,b)/255) for r,g,b in px)/len(px)
k=len(order)/40; pick=[max(order[int(i*k):int((i+1)*k)],key=score) for i in range(40)]
S=Image.new('RGB',(20*T,2*T))
for i,n in enumerate(pick):
    im=Image.open(os.path.join(D,'cov',f"{O[n]['rec']['cid']}.jpg")).convert('RGB').resize((T,T),Image.LANCZOS); j=(i*7)%40; S.paste(im,((j%20)*T,(j//20)*T))
S.save(F,'WEBP',quality=74,method=6); print(S.size,os.path.getsize(F)//1024,'KB')

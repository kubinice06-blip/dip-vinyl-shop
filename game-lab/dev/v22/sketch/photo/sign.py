# 招牌（店主 2026-12-28「參考台灣老招牌 最佳範例是台南四四拍唱片行／dip vinyl用小寫」）：
# 白底板、粗黑框＋一圈細線、手寫隸書黑字（四個字逐格自己寫的，不是字型）、兩側紅字、黑緞帶夾小寫英文
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'gl.py'),encoding='utf8').read())
LAT={'d':['0001','0001','0111','1001','1001','1001','0111'],'i':['1','0','1','1','1','1','1'],'p':['0000','0000','1110','1001','1001','1110','1000','1000'],'v':['000','000','101','101','101','101','010'],'n':['0000','0000','1110','1001','1001','1001','1001'],'y':['0000','0000','1001','1001','1001','0111','0001','0110'],'l':['1']*7,' ':['00']}
def glyph27(ch):
    L=G[ch].strip('\n').split('\n');w=max(map(len,L));return np.array([[c=='#' for c in r.ljust(w,'.')] for r in L])
def sign(im,x0,y0,x1,y1,night,cf):
    d=ImageDraw.Draw(im);d.fontmode='1';K=(26,22,26);W=(240,234,218) if night else (228,226,218);W2=(216,208,190) if night else (204,200,190);R=(188,38,40)
    d.rectangle([x0,y0,x1,y1],fill=K);d.rectangle([x0+2,y0+2,x1-2,y1-2],fill=W);d.rectangle([x0+4,y0+4,x1-4,y1-4],outline=K)
    d.line([x0,y0,x1,y0],fill=(70,62,66));r=np.random.RandomState(8)
    for _ in range(9):   # 舊舊的水痕
        X=x0+7+r.randint(x1-x0-14);d.line([X,y0+5,X,y0+5+2+r.randint(5)],fill=W2)
    d.line([x0+5,y1-5,x1-5,y1-5],fill=W2)
    p=np.asarray(im).copy();cx=(x0+x1)/2;pit=33
    for i,ch in enumerate('品味對決'):
        g=glyph27(ch);h,w=g.shape;X=int(round(cx+(i-1.5)*pit-w/2));Y=y0+8;sub=p[Y:Y+h,X:X+w];sub[g]=K
    im=Image.fromarray(p);d=ImageDraw.Draw(im);d.fontmode='1';f=ImageFont.truetype(cf,12)
    for X,t in((x0+8,'黑膠'),(x1-19,'唱片')):
        for j,c in enumerate(t):d.text((X,y0+8+j*14),c,font=f,fill=R)
    s='dip vinyl';tw=sum(len(LAT[c][0])+1 for c in s)-1;X=int(round(cx-tw/2));Y=y1-13;b0=int(cx-63);b1=int(cx+63);l=X-5;q=X+tw+4
    for k in range(5):
        n=abs(2-k);d.line([b0,Y+1+k,l-2+n,Y+1+k],fill=K);d.line([q+2-n,Y+1+k,b1,Y+1+k],fill=K)
    for c in s:
        for j,row in enumerate(LAT[c]):
            for i,v in enumerate(row):
                if v=='1':d.point((X+i,Y+j),fill=K)
        X+=len(LAT[c][0])+1
    return im
if __name__=='__main__':
    im=Image.new('RGB',(200,56),(70,74,96));im=sign(im,11,5,189,51,True,'fonts12.ttf');im.resize((1400,392),0).save('sg.png')

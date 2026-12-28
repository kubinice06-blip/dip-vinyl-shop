# 整張重做成遊戲的格子（292 格寬，跟小人同一格）＋限色；黑線保住、材質雜點壓平、字用點陣重寫
import numpy as np,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
exec(open('mk.py').read().split("day=extend(")[0].replace("300,983,.8,True","x").replace("(212,622,395,983,.8,True)","(212,622,395,983,.8,False)").replace("(415,622,600,983,.3,True)","(415,622,600,983,.3,False)").replace("(948,620,1172,1010,.3,True)","(948,620,1172,1010,.3,False)").replace("for k,c in zip(ks,cut):im.paste(c,(k[0],k[1]))","pass").replace("n=760","n=1200").replace("*9)[:n]","*14)[:n]").replace("amb=np.array([.40,.47,.62])","amb=np.array([.55,.62,.78])"))
W,H=292,700;NC=int(sys.argv[1]) if len(sys.argv)>1 else 44
def hsv_boost(a,s,c):
    L=a.mean(-1,keepdims=True);a=L+(a-L)*s;return np.clip((a-105)*c+105,0,255)
def cells(im,top):   # top：原圖座標的上緣
    y0=int(top);im=im.crop((0,y0,1449,y0+int(H*1449/W))).filter(ImageFilter.MedianFilter(3)).resize((W*5,H*5),Image.LANCZOS)
    a=np.asarray(im).astype(float).reshape(H,5,W,5,3).transpose(0,2,1,3,4).reshape(H,W,25,3);l=a@np.array([.3,.59,.11]);m=np.median(l,2,keepdims=True)
    big=l.mean(2);dk=(l<np.minimum(np.percentile(l,85,axis=2,keepdims=True)*.55,72));f=dk.mean(2)
    d=(a*dk[...,None]).sum(2)/np.maximum(dk.sum(2),1)[...,None];n=(a*~dk[...,None]).sum(2)/np.maximum((~dk).sum(2),1)[...,None]
    return np.where((f>.31)[...,None],d*.8,n)
def flat(a,it=2):    # 保邊抹平：只跟顏色相近的鄰格平均
    for _ in range(it):
        s=a.copy();w=np.ones(a.shape[:2]+(1,))
        for dy,dx in((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            b=np.roll(a,(dy,dx),(0,1));k=np.exp(-((a-b)**2).sum(-1,keepdims=True)/(2*17**2));s+=b*k;w+=k
        a=s/w
    return a
def kmeans(a,k,seed=3):
    p=a.reshape(-1,3);u,c=np.unique((p//6).astype(int),axis=0,return_counts=True);u=u*6+3.;w=c**.45;r=np.random.RandomState(seed);C=[u[np.argmax(w)]]
    for _ in range(k-1):
        d=np.min([((u-x)**2).sum(1) for x in C],0);C.append(u[np.argmax(d*w**.7)])
    C=np.array(C)
    for _ in range(14):
        i=((u[:,None]-C[None])**2).sum(2).argmin(1)
        for j in range(k):
            m=i==j
            if m.any():C[j]=(u[m]*w[m,None]).sum(0)/w[m].sum()
    return np.round(C/8.226)*8.226
def apply(a,C):
    i=np.zeros(a.shape[:2],int);
    for y in range(a.shape[0]):i[y]=((a[y][:,None]-C[None])**2).sum(2).argmin(1)
    for _ in range(2):   # 單顆雜點併進鄰居
        n=np.stack([np.roll(i,s,(0,1)) for s in((0,1),(0,-1),(1,0),(-1,0))]);same=(n==i).sum(0);v=n[0];cnt=(n==n[0]).sum(0);v2=n[2];c2=(n==n[2]).sum(0);v=np.where(c2>cnt,v2,v);cnt=np.maximum(cnt,c2)
        far=((C[i]-C[v])**2).sum(-1)>95**2;i=np.where((same==0)&(cnt>=3)&~far,v,i)
    return C[i]
def G(x,y,top):return x*W/1125,(y*S-top)*W/1449   # 1125 座標 → 格
def glyph(d,x,y,t,f,c,adv=None,bold=0):
    d.fontmode='1'
    for ch in t:
        for b in range(bold+1):d.text((x+b,y),ch,font=f,fill=c)
        x+=adv or f.size
UNI=None
def bmp(size):
    return ImageFont.truetype(FP[size],size)
import subprocess
fl=subprocess.run(['fc-list',':','file','family'],capture_output=True,text=True).stdout.splitlines()
uni=[l.split(':')[0] for l in fl if 'Unifont' in l and 'Upper' not in l and 'Sample' not in l and 'CSUR' not in l]
FU=sorted(uni,key=len)[0]
def text(im,top,night):
    d=ImageDraw.Draw(im);K=(24,24,32)
    # 招牌
    x0,y0=G(236,1120,top);x1,y1=G(894,1232,top);x0,y0,x1,y1=[int(round(v)) for v in(x0,y0,x1,y1)];w,h=x1-x0,y1-y0
    A=(255,239,190) if night else (238,226,190);B=(238,206,140) if night else (214,198,156);Rd=(198,54,40) if night else (172,48,40);Rd2=(148,34,34) if night else (128,34,34)
    d.rectangle([x0,y0,x1,y1],fill=K);d.rectangle([x0+1,y0+1,x1-1,y1-1],fill=A);d.rectangle([x0+1,y1-9,x1-1,y1-1],fill=Rd);d.line([x0+1,y1-1,x1-1,y1-1],fill=Rd2);d.line([x0+1,y1-10,x1-1,y1-10],fill=B)
    r=np.random.RandomState(5)
    for _ in range(13):
        X=x0+3+r.randint(w-6);L=2+r.randint(7);d.line([X,y0+1,X,y0+1+L],fill=B)
    for X,n in((x0+1,5),(x1-4,4),(x0+44,3),(x1-52,3)):
        d.rectangle([X,y0+1,X+n-2,y0+1],fill=(160,98,56));d.line([X+1,y0+2,X+1,y0+4],fill=(160,98,56))
    f=ImageFont.truetype(F+'kai.ttf',21);g=(20,92,68)
    m=Image.new('L',(w*4,h*4));md=ImageDraw.Draw(m);f4=ImageFont.truetype(F+'kai.ttf',76)
    for i,ch in enumerate('品味對決'):md.text((w*4*(.155+.23*i),(h-10)*2+4),ch,font=f4,fill=255,anchor='mm',stroke_width=2,stroke_fill=255)
    mm=np.asarray(m.resize((w,h),Image.BOX))>118;p=np.asarray(im).copy();sub=p[y0:y1,x0:x1];sub[mm]=g;im=Image.fromarray(p);d=ImageDraw.Draw(im)
    LAT={'D':['110','101','101','101','110'],'I':['1','1','1','1','1'],'P':['110','101','110','100','100'],'V':['101','101','101','101','010'],'N':['1001','1101','1011','1001','1001'],'Y':['101','101','010','010','010'],'L':['100','100','100','100','111'],' ':['000']*5}
    s='DIP VINYL';tw=sum(len(LAT[c][0])+2 for c in s)-2;X=x0+(w-tw)//2
    for c in s:
        for j,row in enumerate(LAT[c]):
            for i,v in enumerate(row):
                if v=='1':d.point((X+i,y1-7+j),fill=(255,240,200))
        X+=len(LAT[c][0])+2
    return im
def sharptext(im,box,t,fg,bg,cols,size,top,edge=(24,24,32),gap=0):   # 小牌子：底色重刷，用點陣字
    x0,y0=G(box[0],box[1],top);x1,y1=G(box[2],box[3],top);x0,y0,x1,y1=[int(round(v)) for v in(x0,y0,x1,y1)];d=ImageDraw.Draw(im);d.fontmode='1';d.rectangle([x0,y0,x1,y1],fill=edge);d.rectangle([x0+1,y0+1,x1-1,y1-1],fill=bg)
    f=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',size) if False else ImageFont.truetype(F+'hei.ttf',size)
    return im,(x0,y0,x1,y1)
def note(im,x0,y0,rows,fg,bg,edge,cw=11):
    # 每字 11 格、點陣
    f=ImageFont.truetype(CF,cw+1) if CF else None;d=ImageDraw.Draw(im);d.fontmode='1';w=max(len(r) for r in rows)*(cw+1)+4;h=len(rows)*(cw+1)+4;d.rectangle([x0,y0,x0+w,y0+h],fill=edge);d.rectangle([x0+1,y0+1,x0+w-1,y0+h-1],fill=bg)
    for j,r in enumerate(rows):
        for i,c in enumerate(r):d.text((x0+3+i*(cw+1),y0+2+j*(cw+1)),c,font=f,fill=fg)
    return im
import os
CF='fonts12.ttf' if os.path.exists('fonts12.ttf') else None
def go(name,src2,top,night):
    a=cells(src2,top);a=flat(hsv_boost(a,1.5 if not night else 1.38,1.12));C=kmeans(a[:574],NC);o=apply(a,C)
    im=Image.fromarray(np.clip(o,0,255).astype('uint8'));im=text(im,top,night)
    if CF:
        gx,gy=G(702,1441,top);im=note(im,int(gx)-4,int(gy)-6,['黑膠','二手'],(40,30,28),(240,214,146) if night else (228,204,150),(92,62,40))
        dd=ImageDraw.Draw(im)
        def R(x,y,w,h,c):dd.rectangle([x,y,x+w-1,y+h-1],fill=c)
        gx,gy=G(603.5,1401,top);x,y=int(gx)-65,int(gy)+7
        for px,pw,ph,bg in((x,15,21,'#f0c43c'),(x+27,15,22,'#1d1d22')):R(px+1,y+1,pw,ph,'#a8672a');R(px,y,pw,ph,bg)
        R(x+2,y+2,11,7,'#1d1712');R(x+4,y+3,3,5,'#e2483b');R(x+8,y+4,3,4,'#f6efe0');R(x+2,y+11,11,1,'#1d1712');R(x+2,y+13,8,1,'#1d1712');R(x+2,y+16,11,3,'#c0392b')
        q=x+27
        for j,(a0,w0) in enumerate(((5,5),(4,7),(3,9),(3,9),(3,9),(3,9),(3,9),(4,7),(5,5))):R(q+a0,y+3+j,w0,1,'#d63d33')
        R(q+6,y+6,3,3,'#1d1d22');R(q+2,y+14,11,1,'#f3eee2');R(q+2,y+16,9,1,'#bdb8ad');R(q+2,y+18,11,1,'#f0c43c')
        if night:
            gx,gy=G(610,1430,top);im=note(im,int(gx)-1,int(gy)-4,list('營業中'),(180,34,34),(255,236,176),(70,40,30))
    A=np.asarray(im).astype(int).copy();yy=np.arange(A.shape[0])[:,None]*np.ones((1,W));sk=(A[...,2]>185)&(A[...,2]-A[...,0]>70)&(yy<80)
    for k,cc in enumerate(((26,31,61),(31,38,72),(37,45,82),(44,53,92))):A[sk&(yy//18==min(k,9))&(yy<72)]=cc
    A[sk&(yy>=72)]=(44,53,92);im=Image.fromarray(A.astype('uint8'));c=im.crop((235,320,253,336));im.paste(c,(235,338));im.save('p-'+name+'.png');return im
if __name__=='__main__':
    top=177.8;go('scene',rain(extend(put_board(shut(src)))),top,True)

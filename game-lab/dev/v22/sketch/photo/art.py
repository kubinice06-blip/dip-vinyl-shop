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
from kam import SIGN
KIND=sys.argv[2] if len(sys.argv)>2 else '2'
def text(im,top,night):return SIGN[KIND](im) if KIND in SIGN else im
def note(im,x0,y0,rows,fg,bg,edge,cw=11):
    # 每字 11 格、點陣
    f=ImageFont.truetype(CF,cw+1) if CF else None;d=ImageDraw.Draw(im);d.fontmode='1';w=max(len(r) for r in rows)*(cw+1)+4;h=len(rows)*(cw+1)+4;d.rectangle([x0,y0,x0+w,y0+h],fill=edge);d.rectangle([x0+1,y0+1,x0+w-1,y0+h-1],fill=bg)
    for j,r in enumerate(rows):
        for i,c in enumerate(r):d.text((x0+3+i*(cw+1),y0+2+j*(cw+1)),c,font=f,fill=fg)
    return im
import os
CF='fonts12.ttf' if os.path.exists('fonts12.ttf') else None
def onedoor(im):   # 單開門（店主 2026-12-28「應該要是單邊開的門才對」）：一整片木框玻璃門，門軸在左、把手在右；光沿用原圖那扇的玻璃
    X,Y,w,h=140,326,37,83;gl=im.crop((145,332,154,378)).resize((27,49),0);lo=im.crop((145,385,154,402)).resize((27,18),0);d=ImageDraw.Draw(im)
    def R(x,y,a,b,c):d.rectangle([X+x,Y+y,X+x+a-1,Y+y+b-1],fill=c)
    K,WD,HI,LO=(22,13,12),(123,80,48),(158,106,62),(88,56,36);R(0,0,w,h,K);R(1,1,w-2,h-2,WD);R(1,1,1,h-2,HI);R(1,1,w-2,1,HI);R(w-2,2,1,h-3,LO);R(1,h-3,w-2,2,LO)
    R(4,4,29,51,K);im.paste(gl,(X+5,Y+5));R(4,58,29,20,K);im.paste(lo,(X+5,Y+59));R(4,55,29,1,HI)
    R(w-4,40,2,13,(232,195,90));R(w-3,40,1,13,(168,123,44));R(w-4,39,2,1,K);R(w-4,53,2,1,K);return im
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
            im=note(onedoor(im),150,334,list('營業中'),(180,34,34),(255,236,176),(70,40,30))
    A=np.asarray(im).astype(int).copy();yy=np.arange(A.shape[0])[:,None]*np.ones((1,W));sk=(A[...,2]>185)&(A[...,2]-A[...,0]>70)&(yy<80)
    for k,cc in enumerate(((26,31,61),(31,38,72),(37,45,82),(44,53,92))):A[sk&(yy//18==min(k,9))&(yy<72)]=cc
    A[sk&(yy>=72)]=(44,53,92);im=Image.fromarray(A.astype('uint8'));c=im.crop((235,320,253,336));im.paste(c,(235,338));im.save('p-'+name+'.png');return im
if __name__=='__main__':
    top=177.8;go('scene' if KIND=='2' else 'k'+KIND,rain(extend(put_board(shut(src)))),top,True)

from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
F='/tmp/claude-0/s/913273823859/scratchpad/v27/fonts/'
S=1449/1125;src=Image.open('/root/.claude/uploads/0cb9c446-f7b7-54da-aec5-391b7122398a/fb81ba5a-image.jpg').convert('RGB')
def Z(x,y):return(x/2+220,y/2+1090)          # 放大圖座標 → 1125 座標
def q(*a):return[int(round(v*S)) for v in a]
R=np.random.RandomState(7)
def font(n,s,w=900):
    f=ImageFont.truetype(F+n+'.ttf',s)
    try:f.set_variation_by_axes([w])
    except Exception:pass
    return f
def noise(w,h,cx,cy):return np.asarray(Image.fromarray((R.rand(max(2,h//cy),max(2,w//cx))*255).astype('uint8')).resize((w,h),Image.BICUBIC))/255.
def quant(a,n=10):return np.round(a/n)*n
# ---- 招牌：髒掉的白底鐵板，綠色手寫字；用和底圖一樣粗的格子畫
def board():
    w,h=328,50;im=Image.new('RGB',(w*4,h*4),(214,204,178));d=ImageDraw.Draw(im)
    d.rectangle([0,(h-11)*4,w*4,h*4],fill=(139,52,42))
    f=font('kai',37*4);cx=[62,130,198,266]
    for c,x in zip('品味對決',cx):d.text((x*4-1,19.5*4),c,font=f,fill=(32,74,60),anchor='mm',stroke_width=4,stroke_fill=(32,74,60))
    d.text((w*2,(h-5.8)*4),'D I P   V I N Y L',font=font('hei',10*4,900),fill=(232,218,184),anchor='mm')
    a=np.asarray(im.resize((w,h),Image.BOX)).astype(float)
    st=noise(w,h,5,26);a*=(1-.26*np.clip(st-.42,0,1)*1.7)[...,None]
    g=noise(w,h,22,12);a*=(.93+.12*g)[...,None]
    e=np.minimum.reduce([np.arange(w)[None,:]+0*np.arange(h)[:,None],np.arange(w)[::-1][None,:]+0*np.arange(h)[:,None],np.arange(h)[:,None]+0*np.arange(w)[None,:],np.arange(h)[::-1][:,None]+0*np.arange(w)[None,:]])
    ru=(noise(w,h,7,6)>.60+e*.045);a[ru]=a[ru]*.35+np.array([122,78,50])*.65
    for x in(14,110,214,313):
        for k in range(5,5+R.randint(8,18)):a[k,x]=a[k,x]*.55+np.array([120,74,46])*.45
        a[4:6,x-1:x+1]=(70,62,54)
    a=quant(a,9);a[0]=a[-1]=(26,26,26);a[:,0]=a[:,-1]=(26,26,26);a[1]=np.clip(a[1]*1.12,0,255);a[-2]*=.7
    return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def put_board(im):
    x0,y0,x1,y1=q(236,1128,894,1228);b=board().resize((x1-x0,y1-y0),0)
    d=np.asarray(im).astype(float).copy();d[y1:y1+16,x0+6:x1]*=.62;d[y0+8:y1+10,x1:x1+7]*=.7;im=Image.fromarray(d.astype('uint8'));im.paste(b,(x0,y0));return im
# ---- 關門、霧玻璃：完全看不到店裡，只透燈
def shut(im):
    a=np.asarray(im).copy();im=Image.fromarray(a)
    keep=[(262,693,382,857),(488,796,584,927),(228,850,302,949),(964,706,1084,870)]
    ks=[(q(*Z(k[0],k[1]))+q(*Z(k[2],k[3])),) for k in keep];ks=[k[0] for k in ks];cut=[im.crop(k) for k in ks]
    def frost(x0,y0,x1,y1,hot=.5,curt=False):
        X0,Y0=q(*Z(x0,y0));X1,Y1=q(*Z(x1,y1));w,h=(X1-X0)//3+1,(Y1-Y0)//3+1
        y,x=np.mgrid[0:h,0:w];g=np.exp(-(((x/w-hot)/.75)**2+((y/h-.28)/.7)**2))
        c=np.array([118,92,60])[None,None]*(1-g[...,None])+np.array([214,178,116])[None,None]*g[...,None]
        c*=(.93+.13*noise(w,h,9,9))[...,None]
        if curt:
            f=np.sin(x*.62+np.sin(y*.05)*1.2);c*=(.90+.11*f)[...,None];c[(np.abs(f+1)<.12)]*=.84
        else:
            for k in(.32,.36,.72):
                m=np.abs((x-y*.55)/w-k+.2)<.03;c[m]*=1.07
        c*=(1-.25*np.clip(y/h-.7,0,1))[...,None];c=quant(c,9);c[0:2]*=.72;c[:,0:1]*=.72
        im.paste(Image.fromarray(np.clip(c,0,255).astype('uint8')).resize((X1-X0,Y1-Y0),0),(X0,Y0))
    for r in[(212,477,395,568,.9),(414,477,600,568,.6),(655,477,908,568,.5),(959,477,1172,568,.1)]:frost(*r)
    frost(212,622,395,983,.8,True);frost(415,622,600,983,.3,True);frost(948,620,1172,1010,.3,True)
    # 右窗下緣原本的唱片箱要留著
    # 門：兩片鋁門
    X0,Y0=q(*Z(638,606));X1,Y1=q(*Z(925,1244));w,h=(X1-X0)//3+1,(Y1-Y0)//3+1
    al=np.array([134,129,118.]);p=np.zeros((h,w,3))+al;p*=(.93+.12*noise(w,h,3,30))[...,None];p=quant(p,8);dr=Image.fromarray(np.clip(p,0,255).astype('uint8'));d=ImageDraw.Draw(dr);K=(24,24,24)
    d.rectangle([0,0,w-1,h-1],outline=K);m=w//2;d.line([m,0,m,h],fill=K);d.line([m+1,0,m+1,h],fill=(164,158,144))
    gl=[]
    for a0,a1 in((0,m),(m,w-1)):
        for b0,b1 in((7,int(h*.66)),(int(h*.70),h-9)):d.rectangle([a0+6,b0,a1-6,b1],outline=K);gl.append((a0+7,b0+1,a1-6,b1))
    pa=np.asarray(dr).astype(float).copy()
    for(a0,b0,a1,b1) in gl:
        y,x=np.mgrid[b0:b1,a0:a1];g=np.exp(-(((x/w-.5)/.7)**2+((y/h-.2)/.42)**2))[...,None];c=np.array([120,95,64])*(1-g)+np.array([224,188,124])*g;c=c*(.94+.12*noise(a1-a0,b1-b0,6,6))[...,None];c[np.abs((x-a0)-(y-b0)*.5-6)%37<3]*=1.06;c=quant(c,9);c[:1]*=.7;c[:,:1]*=.7;pa[b0:b1,a0:a1]=c
    dr=Image.fromarray(np.clip(pa,0,255).astype('uint8'));d=ImageDraw.Draw(dr)
    for x in(m-4,m+4):d.rectangle([x-1,int(h*.42),x+1,int(h*.56)],fill=(196,188,168),outline=K)
    # 營業中木牌
    cw,ch=30,46;c=Image.new('RGB',(cw*4,ch*4),(224,206,160));cd=ImageDraw.Draw(c);f=font('hei',13*4,900)
    for i,t in enumerate('營業中'):cd.text((cw*2,(8.6+i*14.3)*4),t,font=f,fill=(146,44,36),anchor='mm',stroke_width=0)
    c=c.resize((cw,ch),Image.BOX);ImageDraw.Draw(c).rectangle([0,0,cw-1,ch-1],outline=K);px=m+(w-m)//2-cw//2;d.line([px+cw//2,int(h*.16),px+3,int(h*.2)],fill=K);d.line([px+cw//2,int(h*.16),px+cw-4,int(h*.2)],fill=K);dr.paste(c,(px,int(h*.2)))
    im.paste(dr.resize((X1-X0,Y1-Y0),0),(X0,Y0))
    for k,c in zip(ks,cut):im.paste(c,(k[0],k[1]))
    return im
def extend(im,n=760):
    a=np.asarray(im);r=a[2480:2570];b=np.concatenate([r[::-1],r]*9)[:n].astype(float);b*=(1-np.linspace(0,.25,n))[:,None,None];return Image.fromarray(np.concatenate([a[:2572],b.astype('uint8')]))
# ---- 下雨的傍晚
def rain(im):
    a=np.asarray(im).astype(float)/255;h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w].astype('float32')
    L=a.mean(2,keepdims=True);b=L*.25+a*.75;amb=np.array([.40,.47,.62]);lt=np.zeros((h,w,3))+amb
    def lamp(cx,cy,rx,ry,c,p):
        cx,cy=cx*S,cy*S;u=((x-cx)/(rx*S))**2+((y-cy)/(ry*S))**2;f=np.clip(1-u,0,1)**2;lt[...]+=f[...,None]*np.array(c)*p
    warm=(1.,.74,.42);lamp(565,1500,330,330,warm,.95);lamp(565,1250,400,120,warm,.55);lamp(565,1830,430,190,warm,.75);lamp(565,1150,520,170,(1,.86,.62),.5);lamp(60,1500,200,300,(.5,.7,1),.12)
    out=b*lt
    def emit(x0,y0,x1,y1,k,c=(1,.86,.6)):
        X0,Y0,X1,Y1=q(x0,y0,x1,y1);out[Y0:Y1,X0:X1]=a[Y0:Y1,X0:X1]*np.array(c)*k
    for r in[(212,477,395,568),(414,477,600,568),(655,477,908,568),(959,477,1172,568),(212,622,395,983),(415,622,600,983),(948,620,1172,1010)]:emit(*Z(r[0],r[1]),*Z(r[2],r[3]),1.22,(1.05,.92,.68))
    X0,Y0=q(*Z(638,606));X1,Y1=q(*Z(925,1244));D=a[Y0:Y1,X0:X1];sat=(D.max(2)-D.min(2))/(D.max(2)+1e-3);gm=(sat>.27)[...,None];H2=Y1-Y0;bb=int((X1-X0)*.5);sg=np.zeros(gm.shape,bool);sg[int(H2*.18):int(H2*.60),bb+6:-10]=True
    out[Y0:Y1,X0:X1]=np.where(gm&~sg,D*np.array([1.05,.92,.68])*1.22,D*np.array([1,.84,.62])*np.where(sg,.92,.74))
    emit(236,1128,894,1228,1.12,(1,.95,.82));emit(480,1235,651,1247,1.9,(1,.95,.8))
    # 濕路面：直直往下的倒影
    Y=int(1838*S);base=out.copy();hh=h-Y;sy=np.clip((Y-(np.arange(hh)*1.55)).astype(int),0,h-1);ref=base[sy];rf=np.asarray(Image.fromarray((np.clip(ref,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(9))).astype(float)/255
    sh=(np.sin(np.arange(hh)*.16)*5+np.sin(np.arange(hh)*.05)*6).astype(int);rf=np.stack([np.roll(rf[i],sh[i],0) for i in range(hh)])
    k=np.where((np.arange(hh)//4)%4==3,.5,.85)[:,None,None]*np.clip(np.arange(hh)/40,0.25,1)[:,None,None]
    fg=np.zeros((hh,w,1));lum=out[Y:].mean(2)
    # 機車、腳踏車、垃圾桶不蓋倒影
    from_=lambda *r:fg.__setitem__((slice(max(0,int(r[1]*S)-Y),max(0,int(r[3]*S)-Y)),slice(int(r[0]*S),int(r[2]*S))),1)
    from_(95,1700,440,1940);from_(790,1690,1108,1900)
    f2=np.asarray(Image.fromarray((fg[...,0]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float)[...,None]/255
    out[Y:]=out[Y:]*(1-.25*k*(1-f2))+rf*.62*k*(1-f2)
    c=np.clip(out,0,1);b8=Image.fromarray((np.clip(c-.62,0,1)*255/.38).astype('uint8')).resize((w//4,h//4)).filter(ImageFilter.GaussianBlur(16)).resize((w,h),Image.BICUBIC);c=np.clip(c+np.asarray(b8)/255*.20,0,1)
    c=np.round(c*40)/40
    return Image.fromarray((c*255).astype('uint8'))
day=extend(put_board(src));day.save('day.png')
sd=extend(put_board(shut(src)));sd.save('dayshut.png')
rain(sd).save('rain.png')

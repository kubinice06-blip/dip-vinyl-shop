# 招牌貼圖：老招牌的字體、壓克力色、灰塵與水痕、背後燈管一段亮一段暗
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,random,os
F='/tmp/claude-0/s/913273823859/scratchpad/v27/fonts/';OUT='/tmp/claude-0/s/913273823859/scratchpad/v27/tx/';os.makedirs(OUT,exist_ok=True)
def font(n,s,w=900):
    f=ImageFont.truetype(F+n+'.ttf',s)
    if n in('song','hei'):
        try:f.set_variation_by_axes([w])
        except Exception:pass
    return f
def hx(c):return tuple(int(c[i:i+2],16) for i in(0,2,4))
def finish(im,name,seed,tubes='v',grime=.35):
    r=np.random.RandomState(seed);a=np.asarray(im.convert('RGB')).astype(float)/255;h,w=a.shape[:2]
    y,x=np.mgrid[0:h,0:w];n=max(2,round((w if tubes=='v' else h)/170));p=(x/w if tubes=='v' else y/h)*n
    lit=.80+.20*np.abs(np.sin(np.pi*p))**.6;edge=np.minimum.reduce([x,y,w-1-x,h-1-y])/18.;lit*=.62+.38*np.clip(edge,0,1)
    g=np.asarray(Image.fromarray((r.rand(max(2,h//40),max(2,w//10))*255).astype('uint8')).resize((w,h),Image.BICUBIC))/255.
    lit*=1-grime*np.clip(g-.45,0,1)
    a=a*lit[...,None];Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(OUT+name+'.png')
def vert(name,t,bg,fg,fn='kai',w=240,sub=None,subbg=None,subfg='ffffff',head=None,seed=1,frame=None,gap=1.0,sw=0):
    n=len(t);cs=int(w*.80);top=int(w*.12)+(int(w*.5) if head else 0);h=top+int(n*cs*gap)+int(w*.14)+(int(w*.62) if sub else 0)
    im=Image.new('RGB',(w,h),hx(bg));d=ImageDraw.Draw(im);f=font(fn,cs)
    if head:
        d.ellipse([w*.24,w*.1,w*.76,w*.62],fill=hx(fg));d.text((w/2,w*.36),head,font=font('hei',int(w*.34)),fill=hx(bg),anchor='mm')
    for i,c in enumerate(t):d.text((w/2,top+(i+.5)*cs*gap),c,font=f,fill=hx(fg),anchor='mm',stroke_width=sw,stroke_fill=hx(fg))
    if sub:
        y0=h-int(w*.62);d.rectangle([0,y0,w,h],fill=hx(subbg or fg))
        L=sub.split('|');s=int(w*.23)
        for i,l in enumerate(L):d.text((w/2,y0+w*.31+(i-(len(L)-1)/2)*s*1.1),l,font=font('hei',s),fill=hx(subfg),anchor='mm')
    if frame:d.rectangle([8,8,w-9,h-9],outline=hx(frame),width=6)
    finish(im,name,seed,'h');return w,h
def horiz(name,t,bg,fg,fn='kai',w=900,h=220,sub=None,subbg=None,subfg='ffffff',seed=1,sp=0,sw=0,k=.78,left=None):
    im=Image.new('RGB',(w,h),hx(bg));d=ImageDraw.Draw(im);sh=int(h*.24) if sub else 0;H=h-sh;cs=int(H*k);f=font(fn,cs)
    tw=len(t)*cs+(len(t)-1)*sp;x=(w-tw)/2+cs/2+(left or 0)
    for c in t:d.text((x,H/2),c,font=f,fill=hx(fg),anchor='mm',stroke_width=sw,stroke_fill=hx(fg));x+=cs+sp
    if sub:d.rectangle([0,H,w,h],fill=hx(subbg));d.text((w/2,H+sh/2),sub,font=font('hei',int(sh*.66),700),fill=hx(subfg),anchor='mm')
    return im
def dots(name='bulb',n=26):
    im=Image.new('RGB',(24,24*n),(8,8,12));d=ImageDraw.Draw(im)
    for i in range(n):d.ellipse([5,24*i+5,18,24*i+18],fill=(255,226,160))
    im.save(OUT+name+'.png')
def poster(name,bg,c1,c2,t,seed):
    im=Image.new('RGB',(300,420),hx(bg));d=ImageDraw.Draw(im);d.ellipse([40,50,260,270],fill=(18,18,24))
    for r in range(105,45,-9):d.ellipse([150-r,160-r,150+r,160+r],outline=(44,44,54))
    d.ellipse([110,120,190,200],fill=hx(c1));d.ellipse([145,155,155,165],fill=hx(bg));d.text((150,330),t,font=font('retro',74),fill=hx(c2),anchor='mm');d.rectangle([60,385,240,392],fill=hx(c2));finish(im,name,seed,'v',.6)
S={}
def go():
    W,H=1400,470;im=horiz('t','品味對決','f7ecd0','14513e','kai',W,H,' ','a3241f','fff1cc',sp=14,sw=6,k=.84);d=ImageDraw.Draw(im);cy=int(H*.38)
    finish(im,'title',3,'v',.22)
    V=lambda n,*a,**k:S.__setitem__(n,vert(n,*a,**k))
    V('v_vinyl','黑膠唱片','f2bd2e','a3201c','song',frame='a3201c',seed=4);V('v_clock','鐘錶眼鏡','f4efe0','123f86','kai',seed=5)
    V('v_ice','冰果室','f6f2e6','17705a','round',sw=4,seed=6);V('v_suit','西服','15573f','f6ecc8','song',seed=7)
    V('v_book','書局','1d53a3','ffffff','hei',seed=8);V('v_photo','照相器材','b8231d','fff6e0','hei',frame='ffd766',seed=9)
    V('v_med','中藥行','f7f3e4','b0221c','kai',head='藥',seed=10);V('v_hotel','大旅社','b8231d','ffe9b0','song',seed=11)
    V('v_cram','補習班','2a63b8','ffffff','hei',seed=12);V('v_print','印刷','f0b429','26262c','retro',seed=13)
    V('v_music','樂器行','0f6d74','fdf6dc','hei',seed=14);V('v_hair','理髮廳','f4f1ea','c22b6a','round',sw=3,seed=15);V('v_dent','牙科','ffffff','128a5a','hei',seed=16)
    for n,t,bg,fg,fn,se in[('h_cloth','布莊','a8211c','ffeebd','kai',1),('h_tea','茶行','125a41','f6ecc8','song',2),('h_station','文具','1d53a3','ffffff','hei',3),('h_eye','眼鏡','f4efe0','b3261f','round',4),('h_noodle','牛肉麵','c9281f','ffe27a','kai',5),('h_key','刻印配鎖','f2c230','1b2c5a','hei',6),('h_shoe','皮鞋','f4efe0','2a2a30','song',7),('h_hair','理髮廳','f4f1ea','c22b6a','round',9),('h_rice','自助餐','e2742a','fff8e4','round',8)]:finish(horiz(n,t,bg,fg,fn,820,230,sp=20,sw=2),n,se)
    im=horiz('m','滷味','b8231d','fff1cc','kai',500,170,sp=40,sw=2);finish(im,'h_stall',9);dots()
    poster('p1','c8432f','f3e3bd','f3e3bd','試聽',1);poster('p2','efe2c2','2f6fae','1d3a5c','黑膠',2);poster('p3','1f5b62','f0c14e','f0c14e','到貨',3);poster('p4','efb83c','a3201c','3c1d12','收購',4)
    return S
if __name__=='__main__':
    import json;json.dump(go(),open(OUT+'s.json','w'));
    fs=sorted(f for f in os.listdir(OUT) if f.endswith('.png'));C=Image.new('RGB',(1800,900),(40,40,50));x=y=0;m=0
    for f in fs:
        i=Image.open(OUT+f);i.thumbnail((260,290))
        if x+i.width>1800:x=0;y+=m+6;m=0
        C.paste(i,(x,y));x+=i.width+6;m=max(m,i.height)
    C.save('signs.jpg')

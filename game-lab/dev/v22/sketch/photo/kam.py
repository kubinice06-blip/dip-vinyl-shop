# 招牌：字形取自店主用自己買的柑仔蜜打的截圖（kam.png；只有這幾個字的圖片，沒有字型檔）
import numpy as np
from PIL import Image,ImageDraw,ImageFont
_a=np.asarray(Image.open('kam.png')).astype(float)/215.;_a=np.pad(_a,((0,0),(0,8)))
_a[98:115,962:996]=np.maximum(_a[98:115,962:996],_a[98:115,564:598])   # 截圖右邊把 l 的腳切掉一點：用 i 的腳補回來
BX={'品':(16,124),'味':(133,245),'對':(253,365),'決':(374,484)}
def cut(x0,x1,y0,y1,w,h,th):
    m=Image.fromarray((_a[y0:y1,x0:x1].clip(0,1)*255).astype('uint8')).resize((w*8,h*8),Image.LANCZOS).resize((w,h),Image.BOX);return np.asarray(m)>255*th
def zh(ch,w,h,th=.56):x0,x1=BX[ch];return cut(x0,x1,14,118,w,h,th)
def en(h,th=.5,a=493,b=996,k=1.0):return cut(a,b,16,139,int(round((b-a)*h/123*k)),h,th)      # dip vinyl 整串
def en2(a,b,h,th=.5):return cut(a,b,16,139,int(round((b-a)*h/123)),h,th)
def put(im,g,x,y,c):
    p=np.asarray(im).copy();h,w=g.shape;p[y:y+h,x:x+w][g]=c;return Image.fromarray(p)
T='品味對決';K=(24,20,26);IV=((243,233,208),(255,249,230),(214,198,162));RED=(186,36,34);BLU=(30,64,140);WH=(250,242,222)
X0,Y0,X1,Y1=56,238,238,285
def board(im,c,y0=Y0,rust=True):
    d=ImageDraw.Draw(im);d.rectangle([X0,y0,X1,Y1],fill=K);d.rectangle([X0+1,y0+1,X1-1,Y1-1],fill=c[0]);d.line([X0+1,y0+1,X1-1,y0+1],fill=c[1]);d.rectangle([X0+1,Y1-2,X1-1,Y1-1],fill=c[2]);r=np.random.RandomState(6)
    for _ in range(8):X=X0+4+r.randint(172);d.line([X,y0+2,X,y0+3+r.randint(4)],fill=c[2])
    return im
def big(im,x,y,w,h,p,c,th=.56):
    for i,ch in enumerate(T):im=put(im,zh(ch,w,h,th),x+i*p,y,c)
    return im
def small(im,rows,x,y,c,rp=13,cp=12):
    d=ImageDraw.Draw(im);d.fontmode='1';f=ImageFont.truetype('fonts12.ttf',12)
    for j,r in enumerate(rows):
        for i,q in enumerate(r):d.text((x+i*cp,y+j*rp),q,font=f,fill=c)
    return im
SIDE=['中古唱片','買賣交換','歡迎試聽']
def L1(im,c2=RED):   # 大字＋右邊三行小字
    im=board(im,IV);im=big(im,X0+6,Y0+5,28,26,29,RED);g=en(13);im=put(im,g,X0+6+(115-g.shape[1])//2,Y1-15,RED);return small(im,SIDE,X1-53,Y0+4,c2)
def L2(im):   # 中文上、英文下，同一個顏色、一樣寬
    im=board(im,IV);im=big(im,X0+17,Y0+3,30,27,39,RED);g=en(15,k=1.0);return put(im,g,X0+(183-g.shape[1])//2,Y1-17,RED)
def L3(im):   # 一字一格
    im=board(im,((34,70,128),(66,104,160),(24,48,94)));d=ImageDraw.Draw(im)
    for i in range(4):x=X0+15+i*41;d.rectangle([x-1,Y0+3,x+30,Y0+28],fill=WH)
    for i,ch in enumerate(T):im=put(im,zh(ch,26,22),X0+17+i*41,Y0+5,RED)
    g=en(14);return put(im,g,X0+(183-g.shape[1])//2,Y1-15,WH)
def L4(im):   # 左邊色塊英文、右邊大字
    im=board(im,IV);d=ImageDraw.Draw(im);d.rectangle([X0+1,Y0+1,X0+44,Y1-1],fill=RED);d.rectangle([X0+1,Y1-2,X0+44,Y1-1],fill=(140,26,28))
    a=en2(493,667,20);b=en2(703,996,16,.46);im=put(im,a,X0+1+(44-a.shape[1])//2,Y0+4,WH);im=put(im,b,X0+1+(44-b.shape[1])//2,Y0+26,WH);return big(im,X0+50,Y0+8,31,31,33,K)
def L5(im):   # 藍底白字，單色
    im=board(im,((34,70,128),(66,104,160),(24,48,94)));im=big(im,X0+17,Y0+3,30,27,39,WH);g=en(15);return put(im,g,X0+(183-g.shape[1])//2,Y1-17,WH)
def L6(im):   # 單色墨黑
    im=board(im,IV);im=big(im,X0+17,Y0+3,30,27,39,K);g=en(15);return put(im,g,X0+(183-g.shape[1])//2,Y1-17,K)
def F(im,mid,notch=2,side=('黑膠','唱片')):   # 四四拍的底做變化：白板黑框、黑大字置中、兩側紅小字；緞帶換成 mid
    d=ImageDraw.Draw(im);bg=(240,235,222);lo=(212,205,188);d.rectangle([X0,Y0,X1,Y1],fill=K);d.rectangle([X0+2,Y0+2,X1-2,Y1-2],fill=bg)
    a,b,c,e,n=X0+4,Y0+4,X1-4,Y1-4,notch
    for p in([a+n,b,c-n,b],[a+n,e,c-n,e],[a,b+n,a,e-n],[c,b+n,c,e-n]):d.line(p,fill=K)
    if n:                                                         # 內框四角往內凹＝老標籤的角
        for x,sx in((a,1),(c,-1)):
            for y,sy in((b,1),(e,-1)):d.line([x,y+sy*n,x+sx*n,y+sy*n],fill=K);d.line([x+sx*n,y,x+sx*n,y+sy*n],fill=K)
    r=np.random.RandomState(9)
    for _ in range(8):X=X0+10+r.randint(162);d.line([X,Y0+5,X,Y0+6+r.randint(4)],fill=lo)
    im=big(im,X0+31,Y0+6,27,22,31,K,.55)
    d=ImageDraw.Draw(im);d.fontmode='1';f=ImageFont.truetype('fonts12.ttf',12)
    for x,t in((X0+11,side[0]),(X1-22,side[1])):
        for k,q in enumerate(t):d.text((x,Y0+9+k*15),q,font=f,fill=RED)
    g=en(12,.47);w=g.shape[1];x=X0+(183-w)//2;y=Y1-17;im=put(im,g,x,y,K);mid(ImageDraw.Draw(im),x,x+w-1,y+5);return im
def disc(d,x,y,R=4):
    for yy in range(-R,R+1):
        for xx in range(-R,R+1):
            q=(xx*xx+yy*yy)**.5
            if q<=R+.3:d.point((x+xx,y+yy),fill=RED if q<1.5 else K)
    d.point((x,y),fill=(240,235,222))
def M1(d,l,r,y):   # 兩張小唱片
    disc(d,l-12,y);disc(d,r+12,y)
def M2(d,l,r,y):   # 兩道細線
    for a,b in((X0+31,l-6),(r+6,X1-31)):d.line([a,y,b,y],fill=K);d.line([a,y+2,b,y+2],fill=K)
def M3(d,l,r,y):   # 唱片＋細線
    for a,b,c in((X0+31,l-17,l-10),(r+17,X1-31,r+10)):d.line([a,y,b,y],fill=K);disc(d,c,y)
def M4(d,l,r,y):pass
SIGN={str(i+1):(lambda m:lambda im:F(im,m))(m) for i,m in enumerate((M1,M2,M3,M4))}
if __name__=='__main__':
    b=Image.open('p-kE.png').convert('RGB');R=[f(b.copy()).crop((44,224,250,300)).resize((1030,380),0) for f in list(SIGN.values())]
    c=Image.new('RGB',(2070,770),(12,12,16))
    for i,v in enumerate(R):c.paste(v,(i%2*1040,i//2*390))
    c.save('k4.png')

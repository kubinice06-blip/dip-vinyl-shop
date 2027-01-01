# 招牌改成「品味生死鬥」（店主 2027-01-01）：字形取自店主自己打的柑仔蜜截圖（kam5.png，只有這五個字的圖片），直接換 title-dip.png 上那五個字，其他一格不動
#   用法：python3 sign5.py 底圖.png 輸出.png [字寬 間距 門檻]
import sys
import numpy as np
from PIL import Image
src,out=sys.argv[1:3];w,p,th=int(sys.argv[3]) if len(sys.argv)>3 else 22,int(sys.argv[4]) if len(sys.argv)>4 else 25,float(sys.argv[5]) if len(sys.argv)>5 else .62
_a=1-np.asarray(Image.open('kam5.png').convert('L')).astype(float)/255;_a=(_a/.86).clip(0,1)
BX=[(106,214),(223,335),(345,453),(464,573),(586,691)];X0,Y0,H=56,238,22
im=Image.open(src);a=np.asarray(im).copy();pal=np.array(im.getpalette()[:768]).reshape(-1,3)[:int(a.max())+1]
idx=lambda c:int(np.abs(pal-np.array(c)).sum(1).argmin());K=int(a[Y0,X0]);BG=int(a[Y0+20,X0+26])
a[Y0+6:Y0+29,X0+28:X0+155]=BG                    # 原本四個字清掉（兩側紅字與下面 dip vinyl 不碰）
x=X0+(183-(4*p+w))//2
for i,(l,r) in enumerate(BX):
    m=Image.fromarray((_a[48:149,l:r]*255).astype('uint8')).resize((w*8,H*8),Image.LANCZOS).resize((w,H),Image.BOX);g=np.asarray(m)>255*th
    a[Y0+6:Y0+6+H,x+i*p:x+i*p+w][g]=K
o=Image.fromarray(a,'P');o.putpalette(im.getpalette());o.save(out,optimize=True)

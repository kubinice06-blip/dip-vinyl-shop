// 店內靠門口的門與窗：配合老店面（試樣，載在 shop-props21.js 後面）
;(function(){const O=DipShop.O34,C=O.C,hash=O.hash,W={c:'#7a4c26',l:'#a06a38',d:'#54321a',dd:'#2e1a0e'};
 const sky=(P,x,y,w,h,s)=>{const q=['#26314f','#2c395b','#334268','#3a4a72'];for(let j=0;j<h;j++)P.r(x,y+j,w,1,q[Math.min(3,Math.floor(j/h*4))]);for(let k=0;k<w*h/26;k++){const a=x+Math.floor(hash(k,s,2)*w),b2=y+Math.floor(hash(k,s,5)*(h-2));P.a(.5,()=>P.r(a,b2,1,2,'#a9bcd8'));}};
 O.PROPS.door.draw=(P,o)=>{const x=o.x,y=o.y,w=o.w,h=o.h;P.r(x-3,y-3,w+6,h+3,W.dd);P.r(x-2,y-2,w+4,h+2,W.c);P.r(x-2,y-2,w+4,1,W.l);P.r(x-1,y-1,w+2,h+1,W.dd);
  for(const s of[0,1]){const a=x+s*14;P.r(a,y,14,h,W.c);P.r(a,y,1,h,W.l);P.r(a,y,14,1,W.l);P.r(a+13,y,1,h,W.d);P.r(a+2,y+3,10,35,W.dd);sky(P,a+3,y+4,8,33,s+3);P.r(a+3,y+4,8,1,'#1b2338');P.a(.5,()=>P.r(a+3,y+24,8,13,'#c98a3e'));P.a(.2,()=>{for(let k=0;k<7;k++)P.r(a+4+k,y+16-k,1,2,'#fff');});P.r(a+2,y+41,10,13,W.dd);P.r(a+3,y+42,8,11,W.d);P.r(a+4,y+43,7,10,W.c);P.r(a+4,y+43,7,1,W.l);}
  P.r(x+13,y,2,h,W.dd);P.r(x+10,y+26,2,8,'#e8c35a');P.r(x+16,y+26,2,8,'#e8c35a');P.r(x+11,y+26,1,8,'#a87b2c');P.r(x+17,y+26,1,8,'#a87b2c');
  P.r(x+18,y+9,1,1,W.dd);P.r(x+16,y+10,10,14,W.dd);P.r(x+17,y+11,8,12,'#efdcae');P.r(x+17,y+22,8,1,'#cdb67f');};
 O.PROPS.window.draw=(P,o)=>{const x=o.x,y=o.y,w=o.w,h=o.h;sky(P,x,y,w,11,9);for(let k=0;k<9;k++){P.r(x+3+k*11,y+3,1,8,'#161a26');}P.r(x,y+6,w,1,'#161a26');P.line(x,y+3,x+w,y+5,'#10131c');P.r(x+30,y+4,7,6,'#f0c96d');P.r(x+78,y+4,7,6,'#e9d08a');
  for(let i=0;i<w;i++){const f=Math.sin(i*.72+Math.sin(i*.17)*1.6),c=f>.45?'#f3d596':f>-.35?'#ebc67e':f>-.85?'#ddb266':'#c4924a';P.r(x+i,y+12,1,h-12,c);}P.a(.18,()=>P.r(x,y+12,w,3,'#1b0e05'));P.a(.16,()=>P.r(x,y+h-7,w,7,'#5a2f10'));
  P.r(x-3,y-3,w+6,3,W.c);P.r(x-3,y-3,w+6,1,W.l);P.r(x-3,y,3,h,W.c);P.r(x-3,y,1,h,W.l);P.r(x+w,y,3,h,W.c);P.r(x+w+2,y,1,h,W.d);for(const m of[24,50,76]){P.r(x+m,y,3,h,W.c);P.r(x+m,y,1,h,W.l);P.r(x+m+2,y,1,h,W.d);}P.r(x,y+10,w,3,W.c);P.r(x,y+10,w,1,W.l);P.r(x,y+12,w,1,W.d);P.r(x-4,y+h,w+8,3,W.l);P.r(x-4,y+h+2,w+8,1,W.d);};
})();

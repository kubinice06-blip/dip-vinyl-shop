// 店面：用店裡同一批道具和色票（shop-props.js）畫一樓
function front(g,im,CF){const O=DipShop.O34,C=O.C,hash=O.hash,shade=O.shade;let al=1;
 const P={C,shade,mix:O.mix,hash,k:1,ctx:g,r(x,y,w,h,c){if(w>0&&h>0){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(x+w)-Math.round(x),Math.round(y+h)-Math.round(y));}},p(x,y,c){P.r(x,y,1,1,c);},a(v,f){const q=g.globalAlpha;g.globalAlpha=q*v;f();g.globalAlpha=q;},
  ell(cx,cy,rx,ry,c){for(let yy=Math.floor(cy-ry);yy<=Math.ceil(cy+ry);yy++){const dy=(yy+.5-cy)/ry;if(Math.abs(dy)>1)continue;const h=rx*Math.sqrt(1-dy*dy),a=Math.round(cx-h),b=Math.round(cx+h);if(b>a)P.r(a,yy,b-a,1,c);}},
  line(x0,y0,x1,y1,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++)P.p(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),c);},
  ptext(s,x,y,c){let cx=x;for(const ch of s.toUpperCase()){const R=O.glyph(ch);R.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='1')P.p(cx+i,y+j,c);}));cx+=R[0].length+1;}},
  pwidth(s){let w=-1;for(const ch of s.toUpperCase())w+=O.glyph(ch)[0].length+1;return w;},text(){},cover(id,x,y,w,h,o){const c=im[id];g.save();if(o&&o.clipY!=null){g.beginPath();g.rect(0,0,999,o.clipY);g.clip();}if(c)g.drawImage(c,x,y,w,h);else P.r(x,y,w,h,'#efe8d6');g.restore();}};
 const S={state:{},card(){return null;},L:{size:[292,499]},rt:0},prop=(t,o)=>{const p=O.PROPS[t];p.draw(P,o,S);if(p.glow)p.glow(P,o,S);};
 const X0=77,X1=216,Y0=212,FL=337,keep=g.getImageData(201,325,15,12);
 // 磚地：舊長凳的腳補掉
 g.drawImage(g.canvas,118,344,82,7,118,336,82,7);g.drawImage(g.canvas,118,344,40,7,78,336,40,7);
 // 牆
 P.r(X0,Y0,X1-X0,FL-Y0,C.wall);for(let y=Y0;y<FL;y++)for(let x=X0;x<X1;x++){const r=hash(x,y,5);if(r<.035)P.p(x,y,C.wallD);else if(r>.975)P.p(x,y,C.wallL);}
 P.r(X0,Y0,1,FL-Y0,C.cap);P.r(X1-1,Y0,1,FL-Y0,C.cap);P.r(X0+1,Y0,2,FL-Y0,C.wallD);P.r(X1-3,Y0,2,FL-Y0,C.wallD);
 P.r(X0+1,FL-5,X1-X0-2,5,C.walnut);P.r(X0+1,FL-5,X1-X0-2,1,C.walnutL);
 // 門楣：胡桃木板
 P.r(X0+1,Y0,X1-X0-2,17,C.walnut);P.r(X0+1,Y0+16,X1-X0-2,1,'#2e1e12');for(let k=0;k<46;k++){const x=X0+3+Math.floor(hash(k,1,8)*130),y=Y0+2+Math.floor(hash(k,2,8)*13);P.r(x,y,3+Math.floor(hash(k,3,8)*9),1,shade(C.walnut,hash(k,4,8)<.5?-.14:.12));}
 P.a(.35,()=>P.r(X0+1,Y0,X1-X0-2,4,'#1b0e05'));P.a(.25,()=>P.r(X0+1,Y0+17,X1-X0-2,2,'#1b0e05'));
 // 窗：跟店裡同一種黑框、白窗台；捲簾放下來，看不到裡面
 const wx=84,wy=236,ww=62,wh=58,F='#24252b',FLt='#3c3e46';
 for(let y=0;y<wh;y++)for(let x=0;x<ww;x++){const d=Math.hypot((x-ww/2)/40,(y-16)/46);const c=d<.36?'#ffe6a6':d<.66?'#fbd384':d<.95?'#eeb95f':'#d99b45';P.p(wx+x,wy+y,c);}
 for(let y=6;y<wh;y+=7)P.a(.16,()=>P.r(wx,wy+y,ww,1,'#8a4f1c'));P.r(wx,wy+wh-5,ww,1,'#b8792f');P.r(wx,wy+wh-4,ww,4,'#a8672a');P.r(wx+ww/2-1,wy+wh-9,2,4,'#7a4a20');
 const poster=(px,py,pw,ph,bg,fn)=>{P.a(.3,()=>P.r(px+1,py+1,pw,ph,'#1b0e05'));P.r(px,py,pw,ph,bg);fn(px,py);P.p(px,py,'#f5f1e6');P.p(px+pw-1,py,'#f5f1e6');};
 poster(wx+3,wy+18,15,21,'#f0c43c',(px,py)=>{P.r(px+2,py+2,11,7,'#1d1712');P.r(px+4,py+3,3,5,'#e2483b');P.r(px+8,py+4,3,4,'#f6efe0');P.r(px+2,py+11,11,1,'#1d1712');P.r(px+2,py+13,8,1,'#1d1712');P.r(px+2,py+16,11,3,'#c0392b');});
 poster(wx+44,wy+17,15,22,'#1d1d22',(px,py)=>{P.ell(px+7.5,py+7,4.5,4.5,'#d63d33');P.ell(px+7.5,py+7,1.5,1.5,'#1d1d22');P.r(px+2,py+14,11,1,'#f3eee2');P.r(px+2,py+16,9,1,'#bdb8ad');P.r(px+2,py+18,11,1,'#f0c43c');});
 poster(wx+25,wy+20,10,13,'#ebe6da',(px,py)=>{P.r(px+1,py+1,8,6,'#3f6fa6');P.r(px+1,py+8,8,1,'#3a3a3a');P.r(px+1,py+10,5,1,'#3a3a3a');});
 P.r(wx-2,wy-2,ww+4,2,F);P.r(wx-2,wy,2,wh,F);P.r(wx+ww,wy,2,wh,F);for(const m of[20,40]){P.r(wx+m,wy,2,wh,F);P.r(wx+m,wy,1,wh,FLt);}P.r(wx,wy+10,ww,2,F);P.r(wx,wy+10,ww,1,FLt);P.r(wx-4,wy+wh,ww+8,3,'#efe9dc');P.r(wx-4,wy+wh,ww+8,1,'#ffffff');P.a(.25,()=>P.r(wx-3,wy+wh+3,ww+6,1,'#1b0e05'));
 // 門：店裡那一扇青綠色門（白門框、告示、OPEN）
 const x=155,y=262,w=30,h=FL-y;P.r(x-3,y-19,w+6,h+19,'#f4f0e6');P.r(x-3,y-19,w+6,1,'#ffffff');P.r(x+w+2,y-19,1,h+19,'#cdc6b6');P.r(x-1,y-17,w+2,13,F);for(let j=0;j<11;j++)P.r(x,y-16+j,w,1,j<3?'#ffe6a6':j<7?'#fbd384':'#eeb95f');P.r(x+w/2-1,y-16,2,11,F);P.r(x-1,y-1,w+2,h+1,'#bdb5a2');
 P.r(x,y,w,h,C.teal);P.r(x,y,1,h,C.tealL);P.r(x,y,w,1,C.tealL);P.r(x+w-1,y,1,h,C.tealD);for(let yy=y+2;yy<y+h-4;yy+=3)for(let xx=x+2;xx<x+w-2;xx+=4)if(hash(xx,yy,41)<.12)P.p(xx,yy,shade(C.teal,.08));
 P.r(x+6,y+8,18,20,'#a99b7c');P.r(x+7,y+9,16,18,'#d8c9a5');P.r(x+9,y+12,11,1,'#9a8b6c');P.r(x+9,y+14,8,1,'#9a8b6c');P.r(x+9,y+17,11,1,'#9a8b6c');P.r(x+9,y+24,12,1,'#b8a984');
 P.r(x+7,y+33,17,9,'#1d1712');P.ptext('OPEN',x+8,y+35,'#f2c540');P.r(x+w-6,y+45,3,4,C.chromeD);P.r(x+w-6,y+45,2,3,C.chrome);P.r(x+1,y+h-7,w-2,7,C.tealD);P.r(x+1,y+h-7,w-2,1,shade(C.teal,.1));
 // 右邊牆：小告示
 P.r(193,250,15,19,'#5a3b1e');P.r(194,251,13,17,'#f3ecd9');P.r(196,253,9,6,'#c0392b');P.r(196,261,9,1,'#5a4a38');P.r(196,263,6,1,'#5a4a38');
 // 燈串（跟窗邊那條同一種）
 prop('stringLights',{x0:X0+3,x1:X1-4,y:Y0+15});
 // 唱片箱、龜背芋
 prop('binTable',{id:'f-new',x:82,y:343,cols:2,d:12,h:19,rec:8,label:'NEW',front:['a','b'],sections:1});prop('binTable',{id:'f-sale',x:114,y:343,cols:2,d:12,h:19,rec:8,label:'SALE',front:['c','d'],sections:1});
 g.putImageData(keep,201,325);prop('plant',{x:195,y:345,size:'big'});
 // 夜裡的光：四邊壓暗一點
 P.a(.18,()=>{P.r(X0,Y0,7,FL-Y0,'#1a1840');P.r(X1-7,Y0,7,FL-Y0,'#1a1840');});P.a(.12,()=>{P.r(X0+7,Y0,6,FL-Y0,'#1a1840');P.r(X1-13,Y0,6,FL-Y0,'#1a1840');});
 // 招牌：店裡標籤那種（木框、米白、深咖啡字）＋櫃檯那顆 dip 圓牌
 const sx=60,sy=176,sw=173,sh=36;P.a(.4,()=>P.r(sx+2,sy+sh,sw,3,'#0a0814'));P.r(sx,sy,sw,sh,'#2e1e12');P.r(sx+1,sy+1,sw-2,sh-2,C.pine);P.r(sx+1,sy+1,sw-2,1,C.pineL);P.r(sx+1,sy+sh-2,sw-2,1,C.pineD);for(let k=0;k<30;k++){const a=sx+3+Math.floor(hash(k,5,2)*(sw-12)),b=hash(k,6,2)<.5?sy+2:sy+sh-3;P.r(a,b,4,1,C.pineD);}
 P.r(sx+4,sy+4,sw-8,sh-8,'#5a3b1e');P.r(sx+5,sy+5,sw-10,sh-10,'#fbf3dc');P.r(sx+5,sy+sh-6,sw-10,1,'#d6ccb4');
 g.drawImage(im.emb,sx+11,sy+9);
 const t=document.createElement('canvas');t.width=60;t.height=14;const q=t.getContext('2d');q.font='12px C11';q.textBaseline='top';q.fillStyle='#000';[...'品味對決'].forEach((c,i)=>q.fillText(c,i*15,0));const d=q.getImageData(0,0,60,14).data;let y0=99,y1=0;for(let j=0;j<14;j++)for(let i=0;i<60;i++)if(d[(j*60+i)*4+3]>120){y0=Math.min(y0,j);y1=Math.max(y1,j);}
 for(let j=y0;j<=y1;j++)for(let i=0;i<60;i++)if(d[(j*60+i)*4+3]>120)P.r(sx+38+i*2,sy+18-Math.round(y1-y0+1)+(j-y0)*2,2,2,'#2a1a10');}

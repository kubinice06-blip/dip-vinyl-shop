// A 紅磚拱廊：衡陽路、重慶南路口那一帶的樣子（紅磚＋白色石帶、底層拱廊），招牌是嵌在石樑上的立體字、下面打燈
function sceneA(){init();H=498;G=350;amb=(x,y)=>y>G?1.2:2.15+(G-y)/500;
 sky(['0e1128','12163200'.slice(0,6),'181d40','20264f','2b2f5e','3b386a','4d4272'],150);
 for(let k=0;k<30;k++)Ecol(noise(k,3)*W,noise(7,k)*82,k%4?'4d568a':'aeb6dc');
 // 遠處的樓、總統府塔樓那種高塔的影子（只有輪廓）
 [[0,96,26],[26,82,18],[250,88,20],[268,74,24]].forEach(z=>{ER(z[0],z[1],z[2],90,'1a1c3a');});
 // 左右鄰房
 const nb=(x,w,l)=>{R(x,118,w,G-118,'dark',(i,j)=>(j%6===5?-.4:0)+.3);band(x,114,w,5,'dark',1.4);for(let y=132;y<G-110;y+=44){pane(x+4,y,w-8,24,0,y);R(x+3,y+24,w-6,2,'dark',2);}R(x,G-92,w,92,'dark',-.4);};nb(-4,22);nb(275,24);
 const X=16,WW=260,T=G-262,cx=X+WW/2; 
 // 二樓磚牆
 brick(X,T+34,WW,130);
 // 牆角與中央的壁柱（石塊一塊一塊）
 const quoin=(x,w)=>{for(let y=T+34,k=0;y<G-140;y+=9,k++){R(x,y,w,9,'stone',(i,j)=>(j===0?.7:j===8?-1.1:0)+(i===0?.45:i===w-1?-.7:0)+(noise(k,x)-.5)*.5);}};
 quoin(X,13);quoin(X+WW-13,13);quoin(cx-47,9);quoin(cx+38,9);
 // 白色橫帶（磚牆上三條）
 [T+58,T+86,T+114].forEach(y=>{for(let x=X+13;x<X+WW-13;x++)if(!((x>cx-47&&x<cx-38)||(x>=cx+38&&x<cx+47)))for(let j=0;j<4;j++)P(x,y+j,'stone',j===0?.7:j===3?-1:0);});
 // 窗：圓拱石框、木格、霧面玻璃
 const arch=(x,y,w,h,lit,s)=>{const r=w/2,ox=x+r;for(let j=-r-6;j<h+5;j++)for(let i=-6;i<w+6;i++){const dx=i-r+.5,inn=j>=0?(i>=0&&i<w&&j<h):(dx*dx+j*j<r*r),o2=j>=0?(i>=-5&&i<w+5&&j<h):(dx*dx+j*j<(r+5)*(r+5));if(inn)continue;if(o2){const an=Math.floor((Math.atan2(-j,dx)/Math.PI)*9);P(x+i,y+j,'stone',(j<0?((an%2)?.35:-.15):(Math.floor((y+j)/7)%2?.3:-.1))+(i<0&&j>=0&&i===-5?.5:0)+(i===w+4?-.8:0));}}
  for(let j=Math.ceil(-r);j<h;j++)for(let i=0;i<w;i++){const dx=i-r+.5;if(j<0&&dx*dx+j*j>=r*r)continue;P(x+i,y+j,'green',-.8);const edge=j<0?dx*dx+j*j>=(r-2.4)*(r-2.4):(i<2||i>=w-2||j>=h-2);const mid=Math.abs(dx)<1.2,bar=j===0||j===1||(j>4&&(j%14===0))||(j<0&&Math.abs(Math.abs(dx)+j*.9)<1);if(edge||mid||bar)P(x+i,y+j,'green',edge?.9:.4);else{const q=Math.abs(dx)/r,t=1-q*.8-Math.abs((j+4)/h-.35)*.9+(B4[((y+j)&3)*4+((x+i)&3)]/16-.5)*.4;Ecol(x+i,y+j,lit?(t>.6?'ffe6a6':t>.25?'f7c876':t>-.1?'e3a052':'bd7440'):((i+j+s)%19<2&&j>0?'35436a':j<6?'1f2747':'181d38'));}}
  // 窗簾的皺摺（亮的那幾扇）
  if(lit)for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){const c=i<w*.26||i>w*.74;if(c&&(i%3===0)&&j%14>1)Ecol(x+i,y+j,'d49350');}
  band(x-8,y+h,w+16,5);shade(x-7,y+h+5,w+14,3,-1.1);R(x+r-4,y-r-9,8,10,'stone',(i,j)=>1+(i===7?-1:0));};
 arch(X+26,T+80,34,44,1,1);arch(cx-28,T+80,24,44,0,7);arch(cx+4,T+80,24,44,1,2);arch(X+WW-60,T+80,34,44,0,3);
 // 屋頂：出簷、女兒牆、中央山牆（圓窗裡是一張唱片）
 band(X-5,T+28,WW+10,7,'stone',.5);for(let x=X;x<X+WW;x+=8)R(x,T+35,4,4,'stone',(i,j)=>.1-j*.35);shade(X,T+39,WW,5,-1);
 band(X-2,T+22,WW+4,6,'stone',.1);
 for(let x=X+4;x<X+WW-6;x+=9){if(Math.abs(x+3-cx)<50)continue;R(x,T+10,5,12,'stone',(i,j)=>(i===0?.6:i===4?-1:0)+(j%11<2?.5:0));}
 band(X-1,T+6,cx-50-X+1,5,'stone',.4);band(cx+50,T+6,X+WW+1-cx-50,5,'stone',.4);[X-1,X+WW-11].forEach(x=>{R(x,T-2,12,24,'stone',(i,j)=>(j<2?.9:0)+(i===11?-.9:0));R(x+3,T-9,6,7,'stone',.8);});
 for(let i=-50;i<50;i++){const h=Math.abs(i)<26?Math.sqrt(1-(i/26)**2)*16+26:26-Math.max(0,(Math.abs(i)-26))*.55;for(let j=0;j<h;j++)P(cx+i,T+21-j,j>h-4?'stone':'brick',j>h-2?1.2:j>h-4?.4:((T+21-j)%4===3||(cx+i+(((T+21-j)>>2)%2)*4)%8<1?-.8:0));}
 for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){const q=i*i+j*j;if(q>=229)continue;const x=cx+i,y=T+2+j;if(q>=160)P(x,y,'stone',(i+j<0?1:-.3));else if(q<18)Ecol(x,y,q<2?'20140f':'f3b84a');else P(x,y,'dark',(Math.floor(Math.sqrt(q))%3===0?1.1:-.4)+(Math.abs(i-j)<4&&q>30?1.6:0));}
 // 石樑：招牌立體字，下緣打燈
 const sy=G-142,sh=44;R(X-3,sy,WW+6,sh,'stone',(i,j)=>(j<2?1:j>sh-3?-1.3:0)+((j%15===14)?-.55:0)+(((i+(Math.floor(j/15)%2)*20)%40===39)?-.5:0)+(noise(i,j)<.04?-.5:0));band(X-6,sy-5,WW+12,6,'stone',.7);band(X-6,sy+sh,WW+12,6,'stone',.2);shade(X-3,sy+1,WW+6,2,-.6);
 ['品','味','對','決'].forEach((c,i)=>{const x=cx-90+i*49,y=sy+6;glyph(c,x+2,y+3,3,(a,b)=>P(a,b,'stone',-3));glyph(c,x+1,y+1,3,(a,b)=>P(a,b,'gold',-2.4));glyph(c,x,y,3,(a,b,j)=>Ecol(a,b,j%3===0?'fff6d0':j<18?'fbdc84':'f3bd52'));});
 // 底層拱廊：石塊牆、三個拱；裡面是騎樓（夜裡的牆、門、海報，看不到店裡）
 const y1=sy+sh+6;R(X-3,y1,WW+6,G-y1,'stone',(i,j)=>(j%11===10?-1.1:j%11===0?.35:0)+(((i+(Math.floor(j/11)%2)*13)%26===25)?-.8:0)+(noise(i>>3,j/11|0)-.5)*.5);
 const hole=(ox,w,top)=>{const r=w/2;for(let y=top-9;y<G;y++)for(let i=-r-8;i<r+8;i++){const j=y-(top+r),q=i*i+j*j,inn=j>=0?Math.abs(i+.5)<r:q<r*r,o2=j>=0?Math.abs(i+.5)<r+3:q<(r+8)*(r+8);if(inn)P(ox+i,y,'cream',-1.6+(j>=0&&i<-r+7?-1.1:0)+(j<0?-.5:0)+(y>G-22?-.6:0)+((y===G-22)?.8:0));else if(o2){const an=Math.floor(Math.atan2(-j,i)/Math.PI*13);P(ox+i,y,'stone',j<0?((an%2)?.8:.15)+(q<(r+1.4)*(r+1.4)?-1:0):.55);}}
  R(ox-5,top-12,10,15,'stone',(i,j)=>1+(i===9?-1.2:0)+(j===14?-1:0));};
 const L=X+46,Rr=X+WW-46;hole(L,56,y1+12);hole(Rr,56,y1+12);hole(cx,78,y1+4);
 // 中間：深綠木門（關著，霧面玻璃透一點光），兩級石階
 const dw=50,dh=66,dx=cx-dw/2,dy=G-dh-4;R(dx-5,dy-14,dw+10,dh+14,'wood',(i,j)=>(i<1||j<1?.8:i>dw+8?-.9:0)-.3);pane(dx,dy-10,dw,8,1);for(let i=0;i<dw;i+=10)R(dx+i,dy-10,1,8,'wood',0);
 for(const s of[0,1]){const x=dx+s*25;R(x,dy,25,dh,'green',(i,j)=>(i===0?.8:i===24?-1.3:0)+(j===0?.7:0));pane(x+5,dy+6,15,30,1,s*5);R(x+12,dy+6,1,30,'green',.2);R(x+5,dy+20,15,1,'green',.2);R(x+5,dy+42,15,17,'green',(i,j)=>(j===0||i===0?-1:j===16||i===14?.9:.2));R(s?x+2:x+20,dy+38,2,8,'gold',1);}
 band(dx-10,G-4,dw+20,4,'stone',.6);
 // 左拱：海報欄（唱片封面）＋信箱；右拱：木捲門關著、牆上門牌
 R(L-19,G-62,38,36,'wood',(i,j)=>(j===0||i===0?1:j===35||i===37?-1:-.4));[['c1433a','f3e3bd'],['2f6fae','f0c14e'],['e9dcc0','c25700']].forEach((c,k)=>{const x=L-16+k*11,y=G-57;ER(x,y,10,10,c[0]);ER(x+3,y+3,4,4,c[1]);ER(x,y+14,10,10,k===1?'3a2a50':'1f5b62');ER(x+2,y+16,6,3,k?'f3e3bd':'e0913f');});
 for(let y=G-66;y<G;y++)R(Rr-22,y,44,1,'wash',(y%4===0?-1:y%4===1?.4:-.4)-.6);R(Rr-24,G-69,48,4,'iron',1.2);R(Rr-10,G-14,20,2,'iron',.8);
 // 壁燈兩盞、樑下投光
 [cx-50,cx+49].forEach(x=>{R(x-1,G-74,3,4,'iron',1);ER(x-3,G-70,7,9,(i,j)=>i===0||i===6||j===0?'5a3a1c':'fff0b8');R(x-3,G-61,7,2,'iron',1);lamp(x,G-64,74,3.3,82);});
 lamp(cx,sy+sh+10,150,2.2,60);lamp(cx,sy+22,118,1.5,34);lamp(L,G-70,42,2.4,60);lamp(Rr,G-70,42,1.7,60);lamp(cx,G-40,62,2.6,70);lamp(cx,T+30,90,1.1,60);
 // 直式小招（右邊凸出來）
 R(X+WW-12,T+66,22,74,'iron',(i,j)=>(i===0||j===0?1.4:i===21||j===73?-.6:-.2));ER(X+WW-9,T+69,16,68,(i,j)=>'e9dcc0');['V','I','N','Y','L'].forEach((c,i)=>txt(c,X+WW-4,T+73+i*12,2,(a,b)=>Ecol(a,b,'9c2f2a')));lamp(X+WW-1,T+100,46,1.6);
 // 盆栽
 const pot=(x,s)=>{R(x,G-9,15,11,'brick',(i,j)=>(i<2?.8:i>12?-.8:.2));R(x-1,G-11,17,3,'brick',1);for(let k=0;k<46;k++){const a=noise(k,s)*6.28,r=noise(s,k)*13;const px=x+7+Math.cos(a)*r,py=G-26+Math.sin(a)*r*1.15;R(px,py,3,2,'leaf',(1-(py-(G-40))/28)*2.2-.6);}};pot(cx-62,3);pot(cx+48,9);
 // 人行道、路
 R(0,G,W,14,'road',(i,j)=>(j===0?1.8:1.1)+((i%26===0)?-.9:0)+(j===7?-.7:0));R(0,G+14,W,4,'road',(i,j)=>j===0?1.9:-.9);R(0,G+18,W,H-G-18,'road',(i,j)=>-.1+(noise(i,j)<.05?.6:0)-j/130);
 return d=>wet(d,G+14,92,.5);}

// C 巷口老店：洗石子門楣直接做立體字（台灣老店常見的做法，不是照城中區某一棟畫的），旁邊巷子裡一層一層直式招牌；雨夜
function sceneC(){init();H=498;G=350;amb=(x,y)=>y>G?1.1:1.9;
 const X=0,WW=206,cx=96;
 sky(['0d1024','121631','181d3e','20264c','2a305a'],260);
 // ---- 右邊的巷子：一層一層往裡縮的房子與招牌
 const lay=(x,top,w,mt,o,win)=>{R(x,top,w,G-top,mt,(i,j)=>o+(j%6===5?-.5:0)+(i<2?.7:0));band(x-2,top-4,w+4,5,mt,o+1);for(let y=top+14;y<G-86;y+=38)for(let i=6;i<w-12;i+=22){pane(x+i,y,14,20,win&&noise(x+i,y)>.55,y);R(x+i-1,y+20,16,2,mt,o+1.2);}};
 ER(206,170,86,G-170,'1b2040');lay(232,150,34,'dark',1.2,1);lay(262,112,34,'tile',-.6,1);
 // 巷底：越遠越亮的一小段街，地面往裡收
 ER(206,206,28,G-206,(i,j)=>{const t=j/(G-206)+(B4[(j&3)*4+(i&3)]/16-.5)*.25;return t<.25?'20264c':t<.45?'33305a':t<.62?'5a4260':t<.8?'8d5c58':'c98a55';});
 R(208,232,9,G-232,'dark',1.6);R(217,250,8,G-250,'dark',2.3);for(let k=0;k<5;k++){pane(210,240+k*20,5,8,k%2,k);pane(219,258+k*17,4,6,(k+1)%2,k);}
 for(let y=G-12;y<G;y++)for(let x=206;x<240;x++)P(x,y,'road',3.2);lamp(226,G-30,60,2.4,70);
 const sgn=(x,y,t,bg,fg)=>{const w=16,h=t.length*13+6;R(x-2,y-2,w+4,h+4,'iron',(i,j)=>(i===0||j===0?1.8:-.2));ER(x,y,w,h,(i,j)=>j<1||i<1?'fff6d8':bg);word(t,x+2,y+3,fg);lamp(x+w/2,y+h/2,h*1.1,1.6);};
 sgn(211,206,'冰果室','e9dcc0','9c2f2a');sgn(232,150,'照相材料','c1433a','ffeecb');sgn(251,216,'鐘錶','f0c14e','4a2412');sgn(272,118,'音響唱頭','2b737c','f4f7e6');
 // ---- 本店：二樓溝面磚（國防色）＋鐵花窗
 const y2=0,yb=G-176;R(X,y2,WW,yb,'tile',(i,j)=>.7+((j%5===4)?-.9:(i%2)?.18:-.18)+(((i+(Math.floor(j/5)%2)*9)%18===17)?-.7:0)+(noise(i/18+Math.floor(j/5)%2*.5|0,j/5|0)-.5)*.7);R(WW-7,0,7,G,'tile',(i,j)=>i===6?-1.8:-.8+(j%5===4?-.6:0));
 const w2=(x,w,lit)=>{const y=yb-104,h=76;band(x-6,y-9,w+12,6,'stone',.8);R(x-4,y-3,w+8,h+6,'wash',.6);R(x,y,w,h,'wood',.2);const n=w>60?4:2;for(let k=0;k<n;k++){const pw=(w-3)/n;pane(x+2+k*pw,y+2,pw-2,18,lit,k*5);pane(x+2+k*pw,y+23,pw-2,h-26,lit,k*7);R(x+2+k*pw,y+48,pw-2,2,'wood',.6);if(lit)for(let j=0;j<h-26;j++)if(j%7===0)ER(x+3+k*pw,y+23+j,pw-4,1,'dc9d52');}
  // 鐵花窗：海棠花紋
  for(let j=0;j<40;j++)for(let i=0;i<w+6;i++){const a=(i%16)-7.5,b=(j%16)-7.5,q=Math.abs(a)+Math.abs(b),e=Math.sqrt(a*a+b*b);if(j<2||j>37||i<2||i>w+3||Math.abs(q-8)<.7||(e>3&&e<4.2))P(x-3+i,y+h-34+j,'iron',2.4+(j<1?1:0));}
  band(x-8,y+h+8,w+16,5,'stone',.6);shade(x-6,y+h+13,w+12,3,-1.2);};
 w2(16,74,1);w2(112,70,0);
 for(const[x,s]of[[24,4],[44,9],[124,2]]){R(x,yb-28,11,8,'brick',(i)=>i<2?1.4:.4);for(let k=0;k<30;k++)R(x+5+(noise(k,s)-.5)*22,yb-33-noise(s,k)*15+(noise(k,k)>.7?14:0),3,2,'leaf',1.6+noise(k,9)*2-.8);}
 // 門楣：整片洗石子、立體大字；右邊拱形的店徽（唱片）
 const Ly=yb,Lh=74;wash(X,Ly,WW,Lh,'stone',(i,j)=>.3+(j<2?1.2:j>Lh-3?-1.6:0)+(i>WW-3?-1.2:0));band(X,Ly-6,WW+5,7,'stone',1);band(X,Ly+Lh,WW+5,7,'stone',.5);shade(X,Ly+1,WW,3,-.8);
 for(let k=0;k<14;k++){const x=noise(k,4)*WW,l=10+noise(4,k)*24;for(let j=0;j<l;j++)P(x+(noise(k,j>>3)>.6?1:0),Ly+2+j,'stone',-.7);}
 ['品','味','對','決'].forEach((c,i)=>{const x=10+i*37,y=Ly+13;glyph(c,x+2,y+3,3,(a,b)=>P(a,b,'stone',-2.4));glyph(c,x+1,y+1,3,(a,b)=>P(a,b,'gold',-1.6));glyph(c,x,y,3,(a,b,j)=>Ecol(a,b,j%3===0?'fff6d0':j<18?'fbdc84':'f0b54a'));});
 txt('DIP VINYL',12,Ly+56,2,(a,b)=>P(a,b,'red',.2));R(90,Ly+60,64,2,'red',.2);
 const ax=180;for(let j=-20;j<44;j++)for(let i=-19;i<20;i++){const q=i*i+j*j,inn=j>=0||q<361;if(!inn)continue;const e=j>=0?Math.abs(i)>16||j>41:q>256;P(ax+i,Ly+25+j,'wash',e?(i<0||j<-8?1.6:-.6):1);}
 for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){const q=i*i+j*j;if(q<176)q<16?Ecol(ax+i,Ly+28+j,q<2?'20140f':'e0563f'):P(ax+i,Ly+28+j,'dark',(Math.floor(Math.sqrt(q))%3===0?1.6:0)+(Math.abs(i-j)<4&&q>26?2:0));}
 ER(ax-9,Ly+48,18,2,'9c2f2a');ER(ax-6,Ly+53,12,2,'9c2f2a');
 // ---- 一樓：左邊鐵捲門（貼海報）、中間木門、右邊柱子
 const y1=Ly+Lh+7;R(X,y1,WW,G-y1,'wash',(i,j)=>-.1+(noise(i,j)<.1?-.5:0)+(j<5?-1.1:0));
 R(6,y1+8,62,G-y1-8,'wash',(i,j)=>(j%5===0?-1.3:j%5===1?.7:-.1)+.1);R(3,y1+4,68,5,'iron',1.4);R(3,y1+8,3,G-y1-8,'iron',1);R(68,y1+8,3,G-y1-8,'iron',.8);
 [[12,y1+20,'c1433a','f3e3bd','111111'],[38,y1+17,'e9dcc0','2f6fae','c1433a'],[14,y1+46,'1f5b62','f0c14e','111111'],[41,y1+45,'2a2040','e0913f','f3e3bd']].forEach(p=>{ER(p[0],p[1],22,24,p[2]);for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++)if(i*i+j*j<50)Ecol(p[0]+11+i,p[1]+10+j,i*i+j*j<7?p[4]:p[3]);ER(p[0]+3,p[1]+20,14,2,p[3]);});
 const dx=80,dw=72,dy=y1+8;R(dx-4,dy-4,dw+8,G-dy+4,'wood',(i,j)=>(i<1||j<1?1:i>dw+6?-1.2:0));for(let k=0;k<3;k++)pane(dx+k*24+1,dy,22,12,1,k);
 for(const s of[0,1]){const x=dx+s*36,h=G-dy-16;R(x,dy+15,36,h,'red',(i,j)=>.5+(i===0?.9:i===35?-1.4:0)+(j===0?.8:0)+(i%7===6?-.35:0));for(let r=0;r<2;r++)for(let q=0;q<2;q++)pane(x+6+q*12,dy+20+r*17,11,16,1,r*3+q);R(x+6,dy+57,24,h-48,'red',(i,j)=>(i===0||j===0?-.8:i===23||j===h-49?1.4:.6));R(s?x+3:x+31,dy+42,2,11,'gold',1.6);}
 band(dx-8,G-4,dw+16,4,'stone',1);
 // 門牌、電箱、信箱
 R(164,y1+14,20,9,'iron',2);ER(165,y1+15,18,7,'2f6fae');ER(168,y1+17,3,3,'ffffff');ER(174,y1+17,6,3,'ffffff');R(166,y1+32,17,22,'iron',(i,j)=>1.4+(i===0||j===0?1:0));ER(170,y1+36,8,6,'9fb0b8');R(166,y1+62,17,14,'red',(i,j)=>1.4+(j<2?1:0));ER(169,y1+66,11,2,'2a0f10');
 // 燈：門楣上三支鵝頸燈
 [34,96,158].forEach(x=>{R(x-1,Ly-14,2,8,'iron',1.6);for(let i=0;i<8;i++)R(x-1,Ly-14-Math.sin(i/8*3.1)*3,2,1,'iron',2);R(x-6,Ly-8,12,3,'iron',2.4);ER(x-4,Ly-5,8,2,'fff6cf');lamp(x,Ly+2,64,2.6,78);});
 lamp(dx+dw/2,G-34,74,2.4,64);lamp(52,yb-66,70,1.1,60);
 // 電線
 for(let x=0;x<W;x++){const q=x/W;Ecol(x,60+26*Math.sin(q*3.1),'0b0c1a');Ecol(x,72+34*Math.sin(q*3.1)*(.6+q*.6),'0b0c1a');if(x>200){Ecol(x,150-(x-200)*.5,'0b0c1a');}}
 // 門口：盆栽、板凳、腳踏車留給動的那層
 const pot=(x,s,b)=>{R(x,G-8,16,12,b,(i)=>.6+(i<2?1:i>13?-1:0));for(let k=0;k<52;k++){const a=noise(k,s)*6.28,r=noise(s,k)*14;R(x+8+Math.cos(a)*r,G-24+Math.sin(a)*r*1.2,3,2,'leaf',(1-(Math.sin(a)*r+14)/28)*2.4-.3);}};pot(188,5,'brick');pot(162,11,'teal');
 // 地：騎樓外的磨石子、柏油、水溝蓋
 R(0,G,W,15,'road',(i,j)=>(j===0?2:1.2)+(i%30===0?-.8:0)+(noise(i,j)<.1?.6:0));R(0,G+15,W,3,'road',-.6);R(0,G+18,W,H-G-18,'road',(i,j)=>.1+(noise(i,j)<.05?.6:0)-j/110);
 window.SPOT=[dx+dw/2,G+14];
 window.after=g=>{g.fillStyle='rgba(180,200,240,.34)';for(let k=0;k<70;k++){const x=noise(k,1)*W,y=noise(1,k)*H;for(let j=0;j<8;j++)g.fillRect(Math.round(x-j*.25),Math.round(y+j),1,1);}};
 return d=>wet(d,G+18,96,.5,1.2);}

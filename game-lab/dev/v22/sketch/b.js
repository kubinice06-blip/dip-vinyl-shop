// B 洗石子圓角樓：街角的現代樣式老樓（台灣老街常見，不是照城中區某一棟畫的）；直式霓虹招牌；傍晚剛下過雨
function sceneB(){init();H=498;G=350;const cx=150,R0=78,eye=40,hy=G-eye;
 amb=(x,y)=>y>G?1.4:2.9;
 sky(['1b1f4a','262758','3a2f69','573a78','7d4880','a85b80','d0767b','e99a7c','f6c08c','fbd9a0'],G);
 // 雲
 for(let k=0;k<9;k++){const x=noise(k,1)*W,y=30+noise(2,k)*150,w=30+noise(k,5)*60;for(let i=-w;i<w;i++){const h=Math.max(0,(1-(i/w)**2)*3.2+noise(Math.floor(i/5)+k*9,3)*2-1);for(let j=0;j<h;j++)if(((i+j)&1)||j>0)Ecol(x+i,y+j,y<80?'4b3a78':y<130?'9a5a86':'f0ae88');}}
 // 遠處：兩條街的盡頭
 const far=(x0,x1,s)=>{for(let x=x0;x<x1;x++){const b=Math.floor(x/9),h=60+noise(b,s)*70;for(let y=G-20-h;y<G;y++)Ecol(x,y,(noise(x>>1,y>>2)>.93&&y<G-40)?'f3bf6a':b%2?'4a3a6e':'43356a');}};far(0,46,3);far(252,W,8);
 const F=[['1f1d38',0]];
 // 每一直排：在牆上的位置 u、遠近 s、受光 l
 const col=x=>{const d=x-cx;if(Math.abs(d)<=R0){const a=Math.asin(d/R0*.93);return{u:a*R0*1.02,s:1-(1-Math.cos(a))*.1,l:Math.cos(a+.55)*1.35-.75,z:'c'};}const e=Math.abs(d)-R0,k=1-e*.0044;const s0=1-(1-Math.cos(Math.asin(.93)))*.1;return{u:Math.sign(d)*(98+e*2.1+e*e*.008),s:s0*k,l:d<0?.55:-1.15,z:d<0?'l':'r'};};
 const LV=[[0,'g'],[104,'b1'],[128,'w2'],[186,'b2'],[200,'w3'],[256,'b3'],[268,'p']],TOP=292;
 const x0=16,x1=282;
 for(let x=x0;x<x1;x++){const c=col(x),y0=hy+(eye-TOP)*c.s,yg=hy+eye*c.s;for(let y=Math.floor(y0);y<yg;y++){const v=eye-(y-hy)/c.s,u=c.u;let m='wash',o=c.l+(()=>{const n=noise(Math.floor(u),Math.floor(v));return n<.12?-.45:n>.9?.4:0;})();
   if(v>TOP-4)o+=1.1;else if(v>TOP-7)o-=.9;else if(v>268){o+=((v|0)===280||(v|0)===276)?-.8:.15;}
   else if(v>256){o+=v>265?1.2:v<258?-1.3:.5;}                                  // 出挑的腰帶：上緣亮、下緣暗
   else if(v>200||(v>128&&v<=186)){const lo=v>200?200:128,hi=v>200?256:186,p=30,k=((u+15+p*20)%p),q=v-lo;
     if(q>8&&v<hi-5&&k>4&&k<26){const e=k<6||k>24||q<10.5||v>hi-7,mu=Math.abs(k-15)<.8||Math.abs(q-(hi-lo)*.62)<.9||(q<(hi-lo)*.62&&Math.abs(q-(hi-lo)*.36)<.6);const id=Math.floor((u+15+p*20)/p),lit=noise(id,lo)>.58;
       if(e||mu){m='red';o=c.l+(e?1.4:.9);}else{const t=1-Math.abs(k-15)/15-Math.abs(q/(hi-lo)-.55)+(B4[(y&3)*4+(x&3)]/16-.5)*.4;Ecol(x,y,lit?(t>.6?'ffe8ab':t>.25?'fbce7c':'e9a354'):((Math.floor(k+q*.8)%16<2)?'8a6a94':q>(hi-lo)*.7?'5b4a80':t>.4?'403a68':'332f58'));continue;}}
     else if(q<=8&&q>5&&k>2&&k<28)o+=1.1;else if(q<=5&&k>2&&k<28)o-=.8;else o+=(k<4||k>26)?.35:0;}
   else if(v>186){o+=v>197?1.2:v<188?-1.3:.45;}
   else if(v>104){o+=v>125?1.3:v<106?-1.4:.4;}
   else{ // 底層：騎樓柱子、暗的走廊；圓角中間是門
     const ad=Math.abs(u);if(ad<60){if(ad>46){m='wash';o+=.5+(ad<47.5?-1.2:0)+(Math.floor(v)%12===0?-.7:0);}else{const top=v>84;if(top){m='wash';o+=-1+(v>100?-.7:0);}else{m='tile';o=.2+(Math.floor(u/6+40)%1===0?0:0)+((Math.floor(v)%7===0)||(Math.floor(u+80)%13===0)?-.9:.1);}}}
     else{const p=46,k=(ad-60)%p;if(k<11&&ad>70||k<8){o+=.3+(k<1.5?.5:k>8.5?-.8:0)+(v<14?-1:0);}else{m='dark';o=.3+(v>92?-.6:0)+(v<30?.5:0)+((Math.floor(v)%5===0&&k>14)?.9:0);}}}
   P(x,y,m,o);}}
 for(let x=0;x<W;x++){const c=col(Math.max(x0,Math.min(x1-1,x))),yg=Math.floor(hy+eye*c.s);for(let y=(x<x0||x>=x1)?G-20:yg;y<G+1;y++)P(x,y,'road',2.1+((x+((y/6)|0)*9)%28===0?-.8:0));}
 // 女兒牆上的旗杆與水塔剪影
 const yt=hy+(eye-TOP);R(cx+34,yt-24,20,20,'iron',(i,j)=>(i<3?2.2:i>16?.2:1.2));R(cx+36,yt-4,2,6,'iron',1);R(cx+50,yt-4,2,6,'iron',1);R(cx+32,yt-27,24,3,'iron',2.4);
 // 圓角正面的腰帶：不鏽鋼字的大招牌（兩樓之間）
 // 門：紅木雙開門、霧面玻璃、圓窗
 const dx=cx-30,dh=78,dy=G-dh-3;R(dx-4,dy-4,68,dh+4,'wood',(i,j)=>(i<1||j<1?1:i>66?-1:0));for(const s of[0,1]){const x=dx+s*30;R(x,dy,30,dh,'red',(i,j)=>(i===0?.8:i===29?-1.3:0)+(j===0?.8:0)+.6);
  R(x+5,dy+6,20,33,'red',-.6);for(let a=0;a<2;a++)for(let q=0;q<3;q++)pane(x+6+a*9+(a?1:0),dy+7+q*11,8,10,1,a+q);
  R(x+6,dy+44,18,24,'red',(i,j)=>(i===0||j===0?-.6:i===17||j===23?1.4:.6));R(s?x+3:x+25,dy+40,2,12,'gold',1.4);}
 for(let i=0;i<3;i++)band(cx-40-i*4,G-3+i*3,80+i*8,3,'stone',1);
 // 門上的燈箱：DIP VINYL
 R(cx-46,dy-24,92,17,'iron',1.5);ER(cx-44,dy-22,88,13,(i,j)=>j<2?'fff8dc':'f8e6b4');txt('DIP VINYL',cx-35,dy-20,2,(a,b)=>Ecol(a,b,'9c2f2a'));lamp(cx,dy-12,96,2,74);
 // 直式霓虹招牌：四個字，掛在圓角左邊
 const nx=40,ny=G-262,nw=48,nh=172;[ny+18,ny+nh-22].forEach(y=>{R(nx+nw,y,16,3,'iron',2.4);});R(nx,ny,nw,nh,'iron',(i,j)=>(i===0||j===0?2:i===nw-1||j===nh-1?-.6:.1));ER(nx+3,ny+3,nw-6,nh-6,(i,j)=>i===0||j===0||i===nw-7||j===nh-7?'ff7a5c':'1a1230');
 ['品','味','對','決'].forEach((c,i)=>{const x=nx+8,y=ny+9+i*40;glyph(c,x-1,y,3,(a,b)=>Ecol(a,b,'8a3a3a'));glyph(c,x+1,y+1,3,(a,b)=>Ecol(a,b,'8a3a3a'));glyph(c,x,y,3,(a,b,j)=>Ecol(a,b,j%3===1?'fffbe2':'ffd98a'));});
 lamp(nx+nw/2,ny+nh/2,96,1.9,130);lamp(cx,G-30,80,1.6,60);
 // 電線、路燈
 for(let x=0;x<W;x++){const q=(x-60)/230;[[70,26],[78,30]].forEach(z=>Ecol(x,z[0]+z[1]*(q*q)-6,'1c1838'));}
 const lx=274;R(lx,G-196,3,206,'iron',(i)=>i===0?2.6:1);R(lx-1,G-6,5,14,'iron',1.6);for(let i=0;i<26;i++)R(lx-i,G-196-Math.sin(i/26*1.57)*10,2,3,'iron',2.4);R(lx-38,G-209,16,4,'iron',2);ER(lx-36,G-205,12,3,'fff3c4');lamp(lx-30,G-198,92,1.7,150);
 // 地面
 R(0,G,W,H-G,'road',(i,j)=>.7+(noise(i,j)<.05?.6:0)-j/90);
 // 圓角外的人行道（弧形）
 for(let x=0;x<W;x++){const d=(x-cx)/170,y=G+20-d*d*34;for(let q=G-34;q<y;q++){const i=Math.round(q)*W+x;if(q<H&&(q>=G||em[i]<0&&false))P(x,q,'road',1.9+((x+((q/6)|0)*9)%28===0?-.8:0)+(q>y-2?1:0));}for(let q=0;q<4;q++)P(x,y+q,'road',q===0?2.6:.2);}
 for(let k=0;k<5;k++)for(let j=0;j<44;j++)for(let i=0;i<13;i++){P(188+k*24+i-j*.35,G+40+j,'cream',2.1-j/26+(noise(i,j)<.12?-1.2:0));}
 window.SPOT=[cx,G+14];
 return d=>wet(d,G+26,96,.42,1.3);}

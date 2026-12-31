// C 街角：白天，整棟連隔壁一起看，像從停車場那頭望過去
function sceneC(){DI=.08;LF=-1.1;SK={g1:'2c4149',g2:'46646c',g3:'9cc0c0',c1:'8fa3a4',c2:'b9c8c4',c3:'dde4d8',f1:'5f8d8f',f2:'8fbdba'};init();H=498;G=350;amb=(x,y)=>y>G?4.6:5.0-(y/G)*.5;
 sky(['6fa6cf','83b4d6','9cc4dc','b8d5e0','d3e2df'],G);
 const cloud=(cx,cy,s,q)=>{for(let k=0;k<26;k++){const a=cx+(noise(k,q)-.5)*s*3,b=cy+(noise(q,k)-.5)*s*.7,r=s*(.2+noise(k,k+q)*.35);for(let j=-r;j<r;j++)for(let i=-r*1.6;i<r*1.6;i++)if((i/1.6)**2+j*j<r*r&&b+j>0)Ecol(a+i,b+j,j>r*.35?'c9d9e0':'f3f5ee');}};cloud(40,38,26,3);cloud(190,14,20,5);cloud(20,110,18,9);
 // 遠處整排老公寓往裡縮
 for(const[x,w,top,m,o]of[[0,20,176,'wt',-.2],[18,18,206,'gl',.2],[34,16,226,'conc',.4]]){cc(x,top,w,G-top,o,m);for(let y=top+10;y<G-30;y+=26){R(x+3,y,w-6,12,'iron',2.4);R(x+4,y+1,w-8,5,'alu',1);R(x,y+17,w,3,m,o-1);}}
 ER(48,150,30,G-150,(i,j)=>(i%7<4&&j%9>4)?'86a8bc':'a4c0cd');
 // 側牆（水泥）往左收
 const X=92,sx0=64,T=46,F=52,XR=236;for(let x=sx0;x<X;x++){const t=(X-x)/(X-sx0),yt=T+t*34,yb=G;for(let y=Math.round(yt);y<yb;y++)P(x,y,'conc',-.9+Math.sin(x*.4+y*.03)*.12+(noise(x>>1,y>>4)<.1?-.35:0)+(y<yt+2?1.4:0));for(let k=1;k<5;k++){const y=T+k*F-4,q=Math.round(y+t*34*(G-24-y)/(G-24-T));P(x,q-1,'conc',.4);P(x,q,'conc',.1);P(x,q+1,'conc',-.2);P(x,q+2,'conc',-2);}}
 for(let k=0;k<4;k++){const y=Math.round(T+20+k*F+12*(1-k/4));R(72,y,12,18,'alu',.2);gls(73,y+1,10,16,k%2?'cur':'dark',k);cage(70,y-1,16,21,'bar','iron',2.4);}
 // 隔壁紅磁磚樓
 tl(XR,T-14,W-XR,G-T+14,'rt',-.1);for(let k=0;k<5;k++){const y=T-2+k*F;win(XR+8,y+4,14,20,2,['dark','cur'],'alu',0,0);R(XR+6,y,18,3,'conc',.6);win(XR+29,y+2,30,26,3,['cur','dark','cur'],'alu',.4);if(k%2)cage(XR+27,y,34,30,'bar','wt',.4);slab(XR+26,y+34,34,5,.3);if(k%2===0)ac(XR+36,y+40);drip(XR+2,y+30,20,20,.8,k);}
 R(XR-1,T-14,3,G-T,'wt',(i)=>i<2?.6:-1.4);
 // 主棟
 const TW=XR-X-1;cc(X,T,TW,G-T,.1);
 for(let j=0;j<9;j++)R(X-6+j*.2,T-28+j,96,1,'tin',(i)=>(i%5<2?.8:-.1)+(j===0?1:j===8?-2:0)-.6);R(X,T-19,86,20,'dark',2);win(X+6,T-17,60,17,4,['dark','cur','dark','cur'],'alu',-.2,0);for(const x of[X-1,X+42,X+84])R(x,T-19,2,20,'alu',-.4);tank(X+112,T-24,22,18);
 const cw=96,s0=X+cw,sw=TW-cw;
 [['bal',{pl:80,g:['cur','dark'],n:3}],['win',{k:5,g:['frost','cur','frost','dark','frost'],n:3,ac:[]}],['win',{k:5,g:['cur','dark','cur','cur','dark'],fr:'gold',fo:.2,n:3,ac:[[52,3],[72,2,2]]}],['cage',{k:5,g:['dark','cur','dark','cur','dark'],st:'arc',cm:'wt',co:0,n:3,ac:[[72,3]]}]].forEach((q,k)=>flr(X,T+k*F,cw,F,q[0],q[1]));
 stair(s0,T-6,sw,T+4*F,F,'gt',-.3,['dark','cur','dark','dark']);R(s0-1,T-10,sw+3,5,'conc',1);
 // 街角切角：左邊一條壓暗
 shade(X,T,15,4*F,-.75);for(let j=0;j<4*F;j++)off[clampI(X+15,T+j)]-=.9;
 // 一樓
 const gy=T+4*F;R(X,gy,TW,G-gy,'dark',1);R(X,gy+36,TW,G-gy-36,'wt',(i,j)=>-1.6+(j<8?-1+j*.1:0));
 const dx=X+38,dw=58,dy=gy+40;R(dx-18,dy,dw+36,G-dy,'wood',-.6);for(const x of[dx-16,dx+dw+2]){gls(x,dy+3,14,30,'warm2',1);R(x,dy+17,14,1,'wood',.6);tl(x-1,dy+34,16,G-dy-34,'gt',-.8);}
 R(dx,dy,dw,G-dy,'wood',.2);for(const x of[dx+2,dx+30]){gls(x+2,dy+4,22,32,'warm',x);R(x+12,dy+4,1,32,'wood',.6);R(x+2,dy+19,22,1,'wood',.6);R(x+2,dy+40,22,G-dy-44,'wood',(i,j)=>i===0||j===0?1:-.6);}R(dx+dw/2-1,dy,2,G-dy,'wood',-1.4);R(dx+25,dy+33,2,8,'gold',4);R(dx+31,dy+33,2,8,'gold',4);
 shut(X+TW-30,gy+38,24,G-gy-40,-1);for(const x of[X-1,X+TW-38,X+TW-7]){tl(x,gy+26,10,G-gy-26,'gl',.1);R(x+8,gy+26,2,G-gy-26,'gl',-1.4);}
 shut(XR+6,gy+30,24,G-gy-32,-1,'tin');shut(XR+32,gy+30,26,G-gy-32,-1);cc(XR,gy+18,W-XR,10,-.4);
 // 招牌：黃底紅字
 const bx=X-2,sW=TW+2,sy=gy-6,sh=44;R(bx-2,sy-2,sW+4,sh+4,'iron',(i,j)=>j===0||i===0?3:1);ER(bx,sy,sW,sh,(i,j)=>j<2?'ffe58c':j>sh-3?'cf9a2c':'f5c443');ER(bx+3,sy+sh-11,sW-6,8,'b8322c');{const t=hw('品味對決',2,9);hword('品味對決',bx+((sW-t)>>1),sy+3,'b8322c',2,9,1,[1,1,'dba437']);}{const u='DIP VINYL';txt(u,bx+((sW-u.length*4)>>1),sy+sh-9,1,(p,q)=>Ecol(p,q,'fff1cc'));}shade(bx,sy+sh+2,sW,6,-1);
 vsign(s0+10,T+70,'黑膠唱片','f6f0dc','1f5c4a',1,0,0);vsign(XR+36,T+92,'五金','f6f0dc','1f4f8a',1,0,0);
 // 地面
 R(0,G-2,W,12,'conc',(i,j)=>(j===0?.8:.2)+((i%16===0)?-.6:0));R(0,G+10,W,4,'red',(i,j)=>3+(j===0?.7:j===3?-1:0));R(0,G+14,W,H-G-14,'road',(i,j)=>.2+(noise(i>>1,j)<.08?.4:0));
 for(let j=0;j<36;j++)for(let i=0;i<W;i++){const u=i-(j*.5);if(j>6&&((u%30)+30)%30<14)P(i,G+20+j,'wt',1.6);}
 moto(X+TW+4,G-22,1,'teal',2);moto(6,G-20,1,'red',1.4);pots(X+4,G+2,26,8,1);
 // 前景：榕樹枝葉、電線桿
 for(let k=0;k<13;k++)bush(4+noise(k,7)*56-14,6+noise(7,k)*44,13+noise(k,k)*8,k+30);R(52,120,6,G-112,'conc',(i,j)=>i===0?1.2:i>3?-1.4:-.2);for(let j=0;j<30;j++)R(52,G-34+j,6,1,'gold',(i)=>((i+j)%10<5)?3.4:-3.6);R(42,132,26,3,'iron',2);R(44,128,3,4,'wt',1);R(62,128,3,4,'wt',1);
 window.SPOT=[X+67,G+20];
 window.after=g=>{for(const[a,b,s]of[[130,160,10],[133,168,13],[140,196,8]])wire(g,56,a,292,b,s,'#2b3440',[[195,219],[268,292]]);wire(g,0,122,56,130,3,'#2b3440');};
 return null;}

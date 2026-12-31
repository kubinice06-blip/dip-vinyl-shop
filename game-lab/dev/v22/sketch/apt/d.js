// D 街底：兩排樓夾著街，招牌層層伸出來，正對面就是綠磁磚五層樓
function wallTex(m,mo,sd,floors){return tex(110,15*32,()=>{const F=92;cc(0,0,110,480,.2);for(let k=0;k<6;k++){const q=floors[k%floors.length];flr(0,480-34-(k+1)*F,110,F,q[0],Object.assign({m,mo,ph:30,n:2},q[1]));}});}
function street(T0){// T0：時段
 const N=T0==='night',Dk=T0==='dusk';
 SK=T0==='day'?{g1:'2c4149',g2:'46646c',g3:'9cc0c0',c1:'8fa3a4',c2:'b9c8c4',c3:'dde4d8',f1:'5f8d8f',f2:'8fbdba'}:Dk?{g1:'1f2f40',g2:'2c4256',g3:'55758a',c1:'66788a',c2:'8c9caa',c3:'b0bcc4',f1:'4b6572',f2:'6c8894'}:{g1:'141d2c',g2:'1d2b3e',g3:'3a5670',c1:'39485c',c2:'4d5e72',c3:'647688',f1:'2e4354',f2:'3e586a'};
 DI=.1;LF=T0==='day'?-.9:Dk?.3:.8;const A=T0==='day'?4.9:Dk?3.7:2.5;
 const wm=T0==='day'?'cur':'warm',wm2=T0==='day'?'dark':'warm2';
 // 兩側牆面的貼圖
 const L1=wallTex('rt',-.2,-1,[['cage',{k:3,g:[wm,'cur'],st:'bar'}],['win',{k:3,g:['cur','dark','cur'],ac:[[60,6,5]]}],['bal',{pl:80,g:['cur','dark']}]]),L2=wallTex('gl',-.4,-1,[['win',{k:3,g:['dark',wm,'cur'],ac:[[20,6,5]]}],['cage',{k:3,g:['cur','dark'],st:'grid'}],['win',{k:3,g:['cur','cur','dark']}]]);
 const R1=wallTex('wt',.2,1,[['win',{k:3,g:['cur','dark',wm],fr:'gold',fo:-.6,ac:[[30,6,5]]}],['cage',{k:3,g:[wm,'cur'],st:'arc',cm:'wt',co:.4}],['win',{k:3,g:['frost','cur','frost']}]]),R2=wallTex('gt',0,1,[['cage',{k:3,g:['dark','cur'],st:'bar'}],['bal',{pl:60,g:['cur',wm],cl:1}],['win',{k:3,g:['cur','dark','cur'],ac:[[60,6,5]]}]]);
 const band2=(cs)=>tex(150,34,()=>{let x=0;cs.forEach(c=>{ER(x,0,c[3],34,(i,j)=>j<2||i<2?'fffbe8':j>31||i>c[3]-3?'5a5046':c[1]);hword(c[0],x+Math.round((c[3]-hw(c[0],2,1))/2),4,c[2],2,1,0);x+=c[3];});});
 const Lb=band2([['文具','2f6fae','fff6dc',74],['眼鏡','f6f0dc','b8322c',76]]),Rb=band2([['布莊','b8322c','fff1cc',76],['茶行','1f6350','fbf0cf',74]]);
 const shop=(a,b)=>tex(150,100,()=>{R(0,0,150,100,'wt',-.6);shut(6,22,60,76,-.3,a);R(74,18,68,80,'wood',.2);for(let k=0;k<3;k++){gls(78+k*21,22,18,16,wm,k);gls(78+k*21,42,18,52,b,k);}ER(20,8,40,3,'f4fbf4');ER(90,8,40,3,'f4fbf4');lamp(75,14,120,2);},T0==='day'?3.6:3);
 const Ls=shop('alu','frost'),Rs=shop('tin','warm2'),col=tex(20,100,()=>{tl(0,0,20,100,'gl',0);cc(0,88,20,12,.2);R(0,0,1,100,'gl',1);},A),cap=tex(40,20,()=>cc(0,0,40,20,.4),A);
 const acT=tex(30,24,()=>ac(0,0,10),A+.3),cageT=tex(60,50,()=>{win(0,0,60,50,3,['cur','dark'],'alu',0);cage(0,0,60,50,'bar','wt',.4);},A);
 // ---- 主畫面
 GLOW.length=0;SM=new Uint8Array(292*498);init();H=498;W=292;G=318;amb=(x,y)=>y>G?A*.62:A+.2-(y/G)*.4;
 if(T0==='day')sky(['7fb0d2','93bfd9','aacde0','c4dbe4','dbe5e0'],120);else if(Dk)sky(['3b4a68','4c6080','6c7f98','99a0ac','c9b0a4'],120);else sky(['0e1428','141c36','1c2746','28345a'],120);
 // 正對面：綠磁磚五層樓（兩戶夾樓梯間）
 const X=27,TW=238,F=48,TT=G-84-4*F,s0=X+102,sw=34;cc(0,TT+30,W,G-TT-30,-1.2);cc(X,TT,TW,G-TT,-.2);
 const tr=TT-1;R(X+10,tr-18,88,20,'dark',1.6);win(X+16,tr-15,54,13,4,['dark',wm,'cur','dark'],'alu',-.4,0);for(let j=0;j<7;j++)R(X+4,tr-24+j,100,1,'tin',i=>(i%5<2?1:.1)+(j===0?1.2:j===6?-1.6:0));tank(X+108,tr-25,22,19);tank(X+176,tr-21,20,15);R(X+158,tr-34,1,34,'iron',2);for(let k=0;k<4;k++)R(X+152+k,tr-32+k*4,13-k*2,1,'iron',2.2);
 const a=[X,102],b=[s0+sw,TW-102-sw];
 [['win',{k:4,g:['cur','dark','cur','cur']}],['win',{k:4,g:[wm,wm,'dark','cur'],fr:'gold',fo:-.7,ac:[[56,1],[76,0,2]]}],['cage',{k:4,g:['dark','cur','dark',wm2],st:'arc',cm:'wt',co:.6,ac:[[74,1]]}],['win',{k:4,g:['frost','cur',wm,'frost'],aw:1}]].forEach((q,k)=>flr(a[0],TT+k*F,a[1],F,q[0],Object.assign({ph:15},q[1])));
 [['bal',{pl:90,g:['cur','dark']}],['bal',{pl:50,g:[wm,wm],cl:1}],['win',{k:4,g:['cur','cur','dark',wm],ac:[[14,1],[34,1]]}],['cage',{k:4,g:[wm2,'cur','dark','cur'],st:'bar',aw:1}]].forEach((q,k)=>flr(b[0],TT+k*F,b[1],F,q[0],Object.assign({ph:15},q[1])));
 stair(s0,TT-3,sw,G-80,F,'gt',-.15,['dark',wm2,'dark','cur']);R(s0-2,TT-7,sw+4,5,'conc',1.4);
 // 一樓：騎樓、木門（霧面玻璃）、大招牌
 const gy=G-84,mid=146;R(X,gy,TW,84,'dark',.8);R(X,gy+36,TW,48,'wt',(i,j)=>-1.1+(j<8?-1.2+j*.15:0));
 shut(X+20,gy+40,44,43,-.5);shut(X+TW-64,gy+40,44,43,-.7,'tin');[[X+27,gy+52,'c1433a','f3e3bd'],[X+45,gy+50,'e9dcc0','2f6fae'],[X+TW-52,gy+52,'f0c14e','4a2412']].forEach(p=>{ER(p[0],p[1],14,18,p[2]);for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(i*i+j*j<22&&i*i+j*j>2)Ecol(p[0]+7+i,p[1]+7+j,p[3]);ER(p[0]+2,p[1]+15,10,1,p[3]);});
 const dw=50,dx=mid-25,dy=gy+37;R(dx-18,dy,dw+36,G-dy,'wood',-.4);for(const x of[dx-16,dx+dw+2]){gls(x,dy+3,14,24,'warm',2);R(x+6,dy+3,1,24,'wood',.6);R(x,dy+14,14,1,'wood',.6);tl(x-1,dy+28,16,G-dy-28,'gt',0);}R(dx,dy,dw,G-dy,'wood',.8);for(const x of[dx+2,dx+26]){gls(x+2,dy+3,18,25,'warm',x);R(x+10,dy+3,1,25,'wood',1);R(x+2,dy+15,18,1,'wood',1);R(x+2,dy+31,18,G-dy-34,'wood',(i,j)=>i===0||j===0?1.4:-.2);}R(dx+dw/2-1,dy,2,G-dy,'wood',-.8);R(dx+21,dy+26,2,7,'gold',4);R(dx+27,dy+26,2,7,'gold',4);lamp(mid,dy+18,80,N?3:2.4,54);
 for(const x of[X+66,X+TW-78]){tl(x,gy+28,12,56,'gl',-.4);R(x,gy+28,1,56,'gl',1);R(x+10,gy+28,2,56,'gl',-1.6);}
 const bx=mid-73,sW=146,sy=gy-6,sh=42;R(bx-2,sy-2,sW+4,sh+4,'iron',(i,j)=>j===0||i===0?2.8:.8);for(let i=0;i<sW+4;i++)for(const j of[-2,sh+1])if((i>>1)%2)Ecol(bx-2+i,sy+j,'ffe9a8');ER(bx,sy,sW,sh,(i,j)=>j<2?'fffdf0':'fbf0cf');ER(bx,sy+sh-10,sW,10,(i,j)=>j===0?'d8584a':'a62c28');hword('品味對決',bx+15,sy+2,'1f5c4a',2,5,1,[1,1,'d9c48e']);{const u='DIP VINYL';txt(u,bx+Math.round((sW-u.length*4)/2),sy+sh-7,1,(p,q)=>Ecol(p,q,'fff1cc'));}sm(bx,sy,sW,sh);lamp(mid,sy+18,120,N?2:1.3,50);GLOW.push([mid,sy+20,118,52,0xffe2a8],[mid,dy+26,64,48,0xffc060]);
 vsPlain(s0+9,TT+66,'黑膠唱片','f3c545','b8322c');GLOW.push([s0+17,TT+98,34,52,0xffc850]);
 // ---- 地面：柏油、斑馬線、紅線、兩側騎樓地磚
 const wn=[];for(let y=G;y<H;y++){const z=CAM.f*CAM.cy/(y-CAM.hz);for(let x=0;x<W;x++){const wx=(x-146)*z/CAM.f,q=Math.abs(wx);let m='road',o=.4+(noise(Math.floor(wx*7),Math.floor(z*5))<.08?.35:0);if(z>14.2){m='conc';o=y===G?1.2:.2;}else if(z>14.05){m='red';o=1.8;}else if(z<10.6&&q>3.35&&q<3.5){m='red';o=2;}else if(z<10.6&&q>=3.5){m='conc';o=(Math.floor(z*2.2)+Math.floor(wx*2.2))%2?.5:.1;}else if(z>9.9&&z<11.6&&q<3.3&&((wx+20)%.95)<.5){m='wt';o=T0==='day'?.4:1.2;}else if(z<9&&q<.07&&z%2<1.2){m='gold';o=1.4;}P(x,y,m,o);}}
 // ---- 兩側的樓（透視）
 const Q=[],zc=10.7,zm=8.7,z0=4;for(const[s,w1,w2,bn,sp]of[[-1,L1,L2,Lb,Ls],[1,R1,R2,Rb,Rs]]){const c=s*4;const fl=s>0;
  Q.push({ax:'x',c,u0:zm,u1:zc,v0:3.3,v1:18,t:w2,sh:.92,fl});Q.push({ax:'x',c,u0:zm-2.6,u1:zm,v0:3.3,v1:18,t:w1,sh:1,fl});
  box(Q,s<0?c:c-.35,s<0?c+.35:c,3.3,4.5,6.1,zc-.2,bn,{fs:.7,fl:0});
  Q.push({ax:'x',c:s*6.2,u0:z0,u1:zc,v0:0,v1:3.3,t:sp,sh:.85,fl});Q.push({ax:'y',c:3.3,u0:Math.min(c,s*6.2),u1:Math.max(c,s*6.2),v0:z0,v1:zc,t:[54,54,66],sh:1});
  for(const z of[6.2,8.5,10.2])box(Q,s<0?c-.5:c,s<0?c:c+.5,0,3.3,z,z+.5,col,{fs:.72});
  // 凸出來的鐵窗、冷氣
  for(const[z,y,w,h,t]of s<0?[[9,6.4,1.4,1.7,cageT],[9.2,12,1.3,1.6,cageT],[7.2,9.2,1.2,1.6,cageT],[7,5.6,.8,.65,acT],[8.9,9.6,.8,.65,acT]]:[[9,9.2,1.4,1.7,cageT],[7.1,6.2,1.3,1.7,cageT],[9.2,5.6,.8,.65,acT],[7.4,8.9,.8,.65,acT],[9.6,12.4,.8,.65,acT]])box(Q,s<0?c:c-.5,s<0?c+.5:c,y,y+h,z,z+w,t,{fs:.75,b:[38,40,48]});}
 cast(Q);
 // ---- 招牌：遠的先畫
 const S=(...q)=>vs(...q),li=T0==='day'?0:N?1.4:1;
 S(10.4,-1,12.6,'補習班','2f6fae','fff6dc',{k:1,w:18,lit:li});S(10.5,1,13.6,'樂器','f6f0dc','1f4f8a',{k:1,w:18,lit:li});S(10.3,1,10.4,'照相器材','c1332c','fff6dc',{k:1,w:18,lit:li,fr:'f3c545'});
 S(9.6,-1,8.6,'中藥','f6f0dc','b8322c',{k:1,w:20,g:3,lit:li});
 S(9.2,-1,15.4,'旅社','c1332c','fff1cc',{k:2,lit:li,fr:'f3c545'});S(9.9,1,6.3,'印刷','f3c545','b8322c',{k:1,w:18,g:3,lit:li});S(8.9,1,8.1,'西服','1f6350','fbf0cf',{k:2,w:30,lit:li});
 S(8.2,-1,11.4,'鐘錶','f3c545','1d2440',{k:2,w:32,lit:li});S(8,1,10.6,'書局','2f6fae','fff6dc',{k:2,w:32,lit:li,ex:12,ft:'f6f0dc'});
 S(7.5,-1,8.1,'冰果室','f6f0dc','1f6350',{k:2,w:32,g:0,lit:li});
 // ---- 街上：計程車、機車、攤子
 GLOW.push([225,334,44,40,0xffcf80]);taxi(24,336);mr(2,346,'2b737c');for(const[x,c]of[[246,'b8322c'],[260,'2b737c'],[274,'d9b24a']])mr(x,352,c);stall(196,296);
 if(T0!=='day')lamp(146,G+40,150,1.2,60);
 window.SPOT=[146,372];
 window.after=g=>{const c=T0==='day'?'#2b3440':'#151a28';for(const[p,q,s]of[[46,54,7],[60,40,10],[90,78,8]])wire(g,64,p,226,q,s,c);
  const C2=DipLabChars;for(const[sd,x,y,f]of(window.PED||[[122,92,350,1],[116,184,346,-1]])){const m=C2.toCanvas(C2.random(sd),'idle',0,{dir:'side'});g.fillStyle='rgba(6,6,16,.4)';g.fillRect(x-11,y-2,22,3);g.save();if(f<0){g.translate(x*2,0);g.scale(-1,1);}g.drawImage(m,x-m.ax,y-m.ay);g.restore();}
  if(Dk){g.fillStyle='rgba(205,222,240,.26)';for(let k=0;k<110;k++){const x=noise(k,1)*W,y=noise(1,k)*H,l=5+noise(k,k)*6;for(let q=0;q<l;q++)g.fillRect(Math.round(x-q*.25),Math.round(y+q),1,1);}}};
 const mask=new Uint8Array(W*H);for(let y=G;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(em[i]<0)mask[i]=1;}
 return T0==='day'?null:d=>{const o=d.slice();wet(d,G+4,150,N?.55:.42,1);for(let i=0;i<mask.length;i++)if(!mask[i]&&i>=G*W){for(let q=0;q<3;q++)d[i*4+q]=o[i*4+q];}bloom(d,N?.5:.3);};}
// 招牌的光暈：分三圈，一圈一圈淡出去
function bloom(d,a){for(const[x,y,rx,ry,c]of GLOW)for(let j=-ry|0;j<ry;j++)for(let i=-rx|0;i<rx;i++){const X=Math.round(x+i),Y=Math.round(y+j);if(X<0||Y<0||X>=W||Y>=H)continue;const q=Math.sqrt((i/rx)**2+(j/ry)**2);if(q>=1)continue;const t=Math.floor((1-q)*5+B4[(Y&3)*4+(X&3)]/16*.8)/5*a,k=(Y*W+X)*4;const b=[c>>16,c>>8&255,c&255];for(let p=0;p<3;p++){const v=d[k+p];if(v>215||SM[Y*W+X])continue;d[k+p]=Math.min(255,v+(255-v)*b[p]/255*t*.55);}}}
function vsPlain(x,y,t,bg,fg){const w=20,h=[...t].length*14+8;for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++)if(i<0||j<0||i>=w||j>=h)Ecol(x-2+i,y+j,((i+j)>>1)%2?'fff4c8':'14131c');ER(x-2,y,w,h,(i,j)=>i===0||j===0?'fffbe8':bg);[...t].forEach((c,i)=>FP(c).forEach(p=>Ecol(x+2+p[0],y+4+i*14+p[1],fg)));sm(x-2,y,w,h);lamp(x+8,y+h/2,54,1.2);}
window.sceneD=()=>street('dusk');window.sceneE=()=>street('day');window.sceneF=()=>street('night');

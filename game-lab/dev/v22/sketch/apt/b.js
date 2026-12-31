// B 騎樓口：站近一點，只看到二、三樓，晚上招牌都亮著
function sceneB(){DI=.12;LF=.7;SK={g1:'141d2c',g2:'1d2b3e',g3:'3a5670',c1:'39485c',c2:'4d5e72',c3:'647688',f1:'2e4354',f2:'3e586a'};init();H=498;G=350;amb=(x,y)=>y>G?1.5:2.8;
 const gy=214,F=84;cc(0,0,W,gy,0);
 // 三樓、二樓（左大戶、花格磚樓梯間、右戶）
 flr(0,-40,150,F,'win',{k:5,g:['cur','dark','cur','cur','dark'],ph:26,ac:[[92,5,4],[118,5,4]]});flr(0,44,150,F,'cage',{k:4,g:['warm','warm2','warm','warm2'],st:'arc',cm:'wt',co:.6,ph:26});
 const bx=150,bw=50;tl(bx,0,bw,gy,'gl',-.2);block(bx+8,0,bw-16,gy-60,9);R(bx+7,0,1,gy-60,'gl',1);R(bx,0,1,gy,'gl',1.2);R(bx+bw-1,0,1,gy,'gl',-1.6);drip(bx+8,gy-60,34,30,1,2);
 flr(200,-40,92,F,'bal',{pl:60,g:['cur','dark'],ph:26});flr(200,44,92,F,'win',{k:3,g:['frost','warm','warm'],fr:'gold',fo:-.7,ph:26,ac:[[62,5,4]]});
 // 二樓底：帆布雨遮
 cc(0,128,W,gy-128,-.5);R(0,128,W,10,'dark',(i,j)=>.6+j*.1);
 // 大招牌
 const sx=8,sW=214,sy=136,sh=72;R(sx-4,sy-4,sW+8,sh+8,'iron',(i,j)=>j===0||i===0?3:.9);ER(sx,sy,sW,sh,(i,j)=>{const c=Math.abs(j-26)/50+(((i+22)%44)<3?.12:0);return j<2?'fffef4':c<.25?'fff8dc':c<.5?'fbeec8':'f1deae';});ER(sx,sy+sh-15,sW,15,(i,j)=>j===0?'d8584a':'a62c28');
 hword('品味對決',sx+15,sy+4,'1f5c4a',4,-1,1,[2,2,'d9c48e']);
 {const u='DIP VINYL';txt(u,sx+12,sy+sh-12,2,(p,q)=>Ecol(p,q,'fff1cc'));}[...'黑膠唱片'].forEach((c,i)=>FP(c).forEach(p=>Ecol(sx+142+i*16+p[0],sy+sh-14+p[1],'fff1cc')));
 lamp(sx+sW/2,sy+30,190,2.6,110);
 vsign(236,60,'唱片行','c1332c','fff1cc',2,0,2.2);
 // 騎樓裡：天花板日光燈、店面
 R(0,gy,W,G-gy,'wt',-.6);R(0,gy,W,12,'dark',(i,j)=>1.2+(j===0?1:0));for(const x of[40,150,228]){ER(x,gy+13,44,2,'f4fbf4');R(x-2,gy+11,48,2,'iron',2.4);lamp(x+22,gy+16,86,2.2,90);}
 tl(0,gy+15,W,G-gy-15,'gl',-1.2);
 shut(16,gy+26,60,G-gy-28,-.4);[[22,gy+42,'c1433a','f3e3bd'],[46,gy+40,'e9dcc0','2f6fae'],[24,gy+76,'1f5b62','f0c14e'],[48,gy+74,'f0c14e','b8322c']].forEach(p=>{ER(p[0],p[1],21,28,p[2]);for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const q=i*i+j*j;if(q<50&&q>3)Ecol(p[0]+10+i,p[1]+11+j,p[3]);}ER(p[0]+3,p[1]+23,15,2,p[3]);});
 const dx=92,dw=96,dy=gy+24;R(dx,dy,dw,G-dy,'wood',(i,j)=>.3+(i===0||j===0?1:i===dw-1?-1:0));for(let k=0;k<4;k++)gls(dx+3+k*23.3,dy+3,20,13,'warm2',k);
 for(const s of[0,1]){const x=dx+3+s*46;R(x,dy+19,44,G-dy-19,'wood',(i,j)=>1+(i===0||j===0?.9:i===43?-1.4:0));gls(x+6,dy+24,32,48,'warm',s*3);R(x+21,dy+24,2,48,'wood',1.2);R(x+6,dy+40,32,2,'wood',1.2);R(x+6,dy+56,32,2,'wood',1.2);R(x+6,dy+78,32,G-dy-84,'wood',(i,j)=>i===0||j===0?-.6:i===31||j===G-dy-85?1.6:.4);R(s?x+3:x+39,dy+64,2,14,'gold',4);}
 lamp(dx+dw/2,dy+40,100,1.6,80);
 shut(204,gy+26,74,G-gy-28,-.6,'tin');ER(222,gy+56,36,24,(i,j)=>i<1||j<1?'fffbe8':'f6e6bf');hword('刻印',227,gy+59,'b8322c',1,2,0);
 for(const x of[-6,78,190,280]){tl(x,gy+12,16,G-gy-12,'gt',.5);R(x,gy+12,1,G-gy-12,'gt',2);R(x+13,gy+12,3,G-gy-12,'gt',-1);cc(x-1,G-12,18,12,-.2);}
 R(0,G,W,12,'conc',(i,j)=>(j===0?1.2:0)+(((i+j*2)%22)<1?-.9:0));R(0,G+12,W,5,'red',(i,j)=>2+(j===0?.8:j===4?-1:0));R(0,G+17,W,H-G-17,'road',(i,j)=>.6+(noise(i>>1,j)<.08?.4:0));
 moto(18,G-22,1,'cream',2);moto(210,G-22,-1,'teal',2.2);moto(248,G-20,-1,'red',2);pots(98,G+2,0,3);bush(86,G-14,9,4);R(81,G-7,11,9,'brick',(i,j)=>j<2?2.2:1);bush(197,G-16,11,6,1);R(191,G-7,12,9,'brick',(i,j)=>j<2?2.2:1);
 window.SPOT=[140,G+20];
 window.after=g=>{wire(g,0,120,292,112,7,'#0e131d',[[233,271]]);wire(g,0,124,292,119,9,'#0e131d',[[233,271]]);};
 return d=>wet(d,G+17,130,.6);}

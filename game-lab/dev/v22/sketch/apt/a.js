// A 整棟正面：對街看過去，下雨的傍晚
function sceneA(){DI=.12;LF=.4;SK={g1:'1f2f40',g2:'2c4256',g3:'55758a',c1:'66788a',c2:'8c9caa',c3:'b0bcc4',f1:'4b6572',f2:'6c8894'};init();H=498;G=350;amb=(x,y)=>y>G?2.4:4.0-(y/G)*.7;
 sky(['3b4a68','46587a','566a8a','6c7f98','8c96a6','b0a7a8','cbb0a2'],230);
 // 遠處的大樓
 for(const[x,y,w,s]of[[0,70,30,1],[258,46,40,2],[196,20,44,3]]){ER(x,y,w,300,(i,j)=>(i%9<4&&j%11>5&&noise(x+i/9|0,j/11|0)>.72)?'e8c078':(i%9<4&&j%11>5)?'4c5c7c':'566888');}
 // 左右鄰房
 const L=(x,w,top,m,o)=>{cc(x,top,w,G-top,o,m);};
 L(0,30,96,'wt',-.9);for(let k=0;k<4;k++){const y=108+k*50;win(3,y,22,24,2,k%2?['warm','cur']:['dark','cur'],'alu',-.4);if(k===1)cage(1,y-2,26,28,'bar');slab(0,y+30,30,5,-.4);ac(5,y+36);drip(0,y+42,29,14,.8,k);}
 tl(264,64,28,G-64,'rt',-.5);for(let k=0;k<4;k++){const y=80+k*54;win(269,y,23,24,2,k%2?['dark','cur']:['warm','dark'],'alu',-.4);if(k%2===0)cage(267,y-3,30,30,'grid');slab(263,y+34,30,5,-.4);}
 // 主角：五層樓，兩戶夾一條樓梯間
 const X=30,TW=234,F=52,T=44,s0=X+98,sw=34;cc(X,T,TW,G-T,-.2);
 // 頂樓加蓋、水塔
 const tr=T-2;R(X+4,tr-22,92,24,'dark',1.6);win(X+10,tr-18,54,16,4,['dark','warm','cur','dark'],'alu',-.4,0);for(let j=0;j<8;j++)R(X-2+j*.3,tr-29+j,102,1,'tin',(i)=>(i%5<2?1:.1)+(j===0?1.2:j===7?-1.6:0));
 tank(X+104,tr-24,22,18);tank(X+182,tr-20,20,14);R(X+160,tr-34,1,34,'iron',2);for(let k=0;k<4;k++)R(X+154+k,tr-32+k*4,13-k*2,1,'iron',2.2);
 bush(X+214,tr-2,9,3,1);bush(X+150,tr-1,7,5);
 // 四層
 const a=[X,98],b=[s0+sw,TW-98-sw];
 [['win',{k:4,g:['cur','dark','cur','cur'],ac:[]}],['win',{k:4,g:['warm','warm','dark','cur'],fr:'gold',fo:-.7,ac:[[56,3],[75,2,2]]}],['cage',{k:4,g:['dark','cur','dark','warm2'],st:'arc',cm:'wt',co:.6,ac:[[72,3]]}],['win',{k:4,g:['frost','cur','dark','frost'],ac:[[6,3]],aw:1}]].forEach((q,k)=>flr(a[0],T+k*F,a[1],F,q[0],q[1]));
 [['bal',{pl:92,g:['cur','dark']}],['bal',{pl:60,g:['warm','warm'],cl:1}],['win',{k:4,g:['cur','cur','dark','warm'],ac:[[14,3],[34,3]]}],['cage',{k:4,g:['tv','tv','dark','cur'],st:'bar',ac:[[78,3]],aw:1,am:'tin'}]].forEach((q,k)=>flr(b[0],T+k*F,b[1],F,q[0],q[1]));
 stair(s0,T-4,sw,G-88,F,'gt',-.25);R(s0-2,T-8,sw+4,5,'conc',1.4);
 R(X+TW-4,T,3,G-T-90,'wt',(i)=>i?-.4:1);R(X+95,T+6,2,G-T-96,'wt',(i)=>i?-.8:.6);
 // 一樓騎樓
 const gy=T+4*F;R(X,gy,TW,G-gy,'dark',.6);
 R(X,gy+40,TW,G-gy-40,'wt',(i,j)=>-1.2+(j<10?-1.2+j*.12:0));
 const lx=X+58,lw=118;
 shut(X+8,gy+44,44,G-gy-46,-.7);shut(X+TW-54,gy+44,46,G-gy-46,-.9,'tin');
 [[X+13,gy+58,'c1433a','f3e3bd'],[X+31,gy+54,'e9dcc0','2f6fae'],[X+TW-46,gy+58,'f0c14e','4a2412']].forEach(p=>{ER(p[0],p[1],15,20,p[2]);for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)if(i*i+j*j<26&&i*i+j*j>2)Ecol(p[0]+7+i,p[1]+8+j,p[3]);ER(p[0]+2,p[1]+16,11,1,p[3]);});
 // 店門：木框、霧面玻璃（只透燈光）
 const dx=X+TW/2-31,dw=62,dy=gy+42;R(dx-22,dy,dw+44,G-dy,'wood',-.4);for(const x of[dx-20,dx+dw+2]){gls(x,dy+3,18,30,'warm',2);R(x+8,dy+3,1,30,'wood',.6);R(x,dy+18,18,1,'wood',.6);R(x-1,dy+34,20,G-dy-34,'gt',(i,j)=>.4+(j%3===2?-.6:0));}
 R(dx,dy,dw,G-dy,'wood',.7);for(const x of[dx+3,dx+32]){gls(x+2,dy+4,23,34,'warm',x);R(x+13,dy+4,1,34,'wood',1);R(x+2,dy+20,23,1,'wood',1);R(x+2,dy+42,23,G-dy-46,'wood',(i,j)=>i===0||j===0?1.4:-.2);}R(dx+dw/2-1,dy,2,G-dy,'wood',-.8);R(dx+27,dy+34,2,9,'gold',4);R(dx+33,dy+34,2,9,'gold',4);
 lamp(X+TW/2,dy+22,84,2.6,62);
 // 柱子：小口磚
 for(const x of[X-1,X+54,X+TW-68,X+TW-9]){tl(x,gy+30,12,G-gy-30,'gl',-.6);R(x,gy+30,1,G-gy-30,'gl',.8);R(x+10,gy+30,2,G-gy-30,'gl',-1.8);R(x-1,G-9,14,9,'conc',-.6);}
 // 橫的大招牌
 const sx=X+20,sW=TW-40,sy=gy-2,sh=42;R(sx-3,sy-3,sW+6,sh+6,'iron',(i,j)=>j===0||i===0?2.6:.8);ER(sx,sy,sW,sh,(i,j)=>j<2?'fffdf0':j>sh-3?'e3cf9e':'fbf0cf');ER(sx,sy+sh-9,sW,9,(i,j)=>j===0?'2a7a62':'1f6350');
 disc(sx+18,sy+16,14);const t=hw('品味對決',2,8);hword('品味對決',sx+38+((sW-42-t)>>1),sy+2,'b8322c',2,8,1,[1,1,'e8b9a0']);
 {const u='DIP VINYL';txt(u,sx+((sW-u.length*4)>>1),sy+sh-7,1,(p,q)=>Ecol(p,q,'fbf0cf'));}
 for(const x of[sx+30,sx+sW-30])for(let k=0;k<9;k++)P(x+k%2,sy-12+k,'iron',2);lamp(X+TW/2,sy+20,150,1.5,56);
 vsign(s0+9,T+76,'黑膠唱片','f3c545','b8322c',1,0,.9);vsign(X+TW-24,T+118,'裁縫','2f6fae','fff1cc',1,0,.6);
 // 地面：騎樓地磚、紅線、柏油
 R(0,G,W,9,'conc',(i,j)=>(j===0?1:-.2)+((i+j)%14===0?-.7:0));R(0,G+9,W,4,'red',(i,j)=>1.7+(j===0?.8:j===3?-1:0)+(noise(i>>2,j)<.12?-1:0));R(0,G+13,W,H-G-13,'road',(i,j)=>.8+(noise(i>>1,j)<.08?.4:0));
 moto(X+6,G-24,1,'teal',2);moto(X+TW-56,G-24,-1,'red',1.8);pots(X+58,G+2,26,8);pots(X+TW-92,G+2,22,9,1);
 lamp(X+TW/2,G+16,120,1.8,36);
 window.SPOT=[X+TW/2,G+19];
 window.after=g=>{wire(g,0,150,292,128,9,'#1b2230',[[134,159]]);wire(g,0,156,292,140,12,'#1b2230',[[134,159]]);g.fillStyle='rgba(205,222,240,.30)';for(let k=0;k<120;k++){const x=noise(k,1)*W,y=noise(1,k)*H,l=5+noise(k,k)*6;for(let q=0;q<l;q++)g.fillRect(Math.round(x-q*.25),Math.round(y+q),1,1);}};
 return d=>wet(d,G+13,130,.42);}

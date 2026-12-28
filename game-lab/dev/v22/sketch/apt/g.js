// G 老市街：街道正面看過去。麵店、我們的店、暗巷、理髮廳；光只從招牌和店裡來
window.need=()=>loadTX(['title','v_vinyl','v_clock','v_ice','v_suit','v_book','v_photo','v_med','v_hotel','v_cram','v_print','v_music','v_hair','v_dent','h_cloth','h_noodle','h_key','h_rice','h_shoe','h_stall','h_hair','p1','p2','p3','p4']);
function sceneG(){W=292;H=498;G=340;L2();LF=.1;AMB=[.30,.33,.46];
 SK={g1:'0d1220',g2:'141b2e',g3:'2d3f5c',c1:'1e2534',c2:'2a3344',c3:'384355',f1:'1c2838',f2:'2a3a4c'};
 const px4=(n,x,y,w,h,l=1)=>sgn(n,x,y,w,h,1,l);
 // ===== 樓上：左鄰（咖啡色磁磚）、本店（綠磁磚）、右鄰（洗石子）
 const up=(x,w,y0,y1,m,o)=>tl(x,y0,w,y1-y0,m,o);
 up(0,72,0,212,'rt',-.6);cc(214,0,46,340,-2.6);
 const F=68,flo=[['win',{k:4,g:['cur','dark','cur','cur'],ac:[[78,3,3]]}],['cage',{k:4,g:['warm2','warm','dark','cur'],st:'grid',ac:[[12,3,2]]}],['cage',{k:4,g:['cur','dark','cur','dark'],st:'arc',ac:[[84,3,3],[60,3,2]]}]];
 cc(72,0,142,212,-.3);flo.forEach((q,k)=>flr(72,-6+k*F,112,F,q[0],Object.assign({ph:22,n:2,mo:.1},q[1])));
 tl(184,0,30,212,'gt',-.2);R(184,0,1,212,'gt',1);for(const y of[14,82,150]){win(191,y,16,22,2,y===82?['warm2','warm']:['dark','cur'],'alu',-.4,0);R(188,y-5,22,4,'conc',.6);R(190,y+22,18,2,'conc',.3);drip(190,y+24,18,26,1.4,y);}
 for(let k=0;k<3;k++){const y=2+k*70;win(8,y+4,40,34,3,k===1?['cur','warm2','cur']:['dark','cur','dark'],'alu',-.6);cage(5,y+1,46,42,k%2?'flw':'bar','iron',2.2);slab(0,y+48,72,5,-.6);if(k)ac(48,y+34,2);drip(2,y+54,66,26,1.4,k+4);}
 for(const x of[76,180,211])R(x,0,3,206,'wt',i=>i===0?.2:i===2?-2:-.8);drip(74,4,138,120,1.2,9);
 // 雨遮鐵皮
 for(const[x,y,w]of[[78,60,60],[2,140,52]])for(let j=0;j<7;j++)R(x-j*.4,y+j,w+j*.8,1,'tin',i=>(i%5<2?.2:-.8)+(j===6?-1.4:0));
 // ===== 暗巷（右）
 ER(214,0,46,340,(i,j)=>{const t=j/340;return t<.35?'0e1328':t<.6?'151a34':'1d1c38';});for(let j=0;j<340;j++)for(let i=0;i<46;i++)em[j*W+214+i]=em[j*W+214+i];
 cc(214,0,12,340,-1.9);cc(248,0,12,340,-1.5);for(let k=0;k<9;k++){R(216,12+k*34,7,14,'iron',-.2);if(k%3!==1)gls(217,13+k*34,5,12,k%4===0?'warm2':'dark',k);R(251,26+k*34,6,13,'iron',-.2);gls(252,27+k*34,4,11,k%3===0?'warm':'dark',k);}
 ER(226,150,22,190,(i,j)=>{const t=j/190;return t<.3?'1a1f3c':t<.6?'2c2547':t<.8?'4a3046':'6b4038';});R(231,190,5,150,'dark',1);R(240,210,8,130,'dark',.6);for(let k=0;k<5;k++){gls(232,200+k*24,3,8,k%2?'warm':'dark',k);gls(242,216+k*22,4,7,k%2?'dark':'warm2',k);}
 for(let k=0;k<40;k++){R(214+k%4*2+Math.floor(noise(k,3)*8),40+k*7,1,6,'iron',1);}
 // ===== 左邊麵店：裡面亮、看得到人在吃（別人家的店）
 const gy=248;R(0,gy,72,92,'wt',(i,j)=>.1+(j%9===8||(i+(j/9|0)%2*6)%12===11?-.5:0));R(0,gy,72,10,'wt',-1.4);ER(8,gy+11,44,2,'f2fff4');lite(30,gy+14,90,84,'f4ffe8',.62,[0,gy,72,340]);
 for(let k=0;k<6;k++){ER(3+k*9,gy+18,7,17,'f3ead0');EL.fill(1,0,0);for(let j=0;j<4;j++)ER(5+k*9,gy+20+j*4,3,2,k%3===1?'2a5fa0':'b8281f');}
 R(58,gy+16,12,34,'wood',.2);ER(60,gy+20,8,10,'c9463a');man(125,27,328,'front',1);
 // 不鏽鋼煮麵台＋蒸氣
 R(0,306,54,34,'alu',(i,j)=>(j<2?1.6:.2)+(i%18===0?-1.2:0)+(j>30?-2:0));px4('h_noodle',5,314,42,13,1.1);for(const[x,w]of[[4,16],[24,14],[41,11]]){R(x,297,w,10,'alu',(i,j)=>(i<3?1.6:i>w-4?-1.8:.3)+(j===0?1.4:0));R(x-1,296,w+2,2,'alu',1.8);}
 man(116,62,338,'side',1,1);R(56,328,12,3,'red',1);
 // 麵店雨棚（帆布、波浪邊）
 for(let j=0;j<14;j++)for(let i=0;i<74;i++){if(j>9&&((i%12)-5.5)**2>(14-j)*8)continue;P(i,gy-4+j,Math.floor(i/12)%2?'red':'wt',(Math.floor(i/12)%2?.2:-.2)-j*.09);}
 // ===== 本店：騎樓
 const L=72,Rr=214;R(L,gy,Rr-L,92,'dark',.4);
 // 天花板、地板往裡收
 for(let j=0;j<14;j++)R(L+8+j,gy+j,Rr-L-16-j*2,1,'wt',-1.5+j*.05);for(let j=0;j<14;j++)R(L+22-j,326+j,Rr-L-44+j*2,1,'conc',(i)=>.5+((Math.floor((i-(Rr-L-44+j*2)/2)/(8+j*.35))+(j>>2))%2?-.5:.1));
 const ix=L+22,iw=Rr-L-44,iy=gy+14,ih=64;for(let j=0;j<78;j++){for(let i=0;i<14;i++){const t=i/14;if(j>=t*14&&j<92-t*14-0){P(L+8+i,gy+j,'gl',-1.1+(j%4===3?-.5:0));P(Rr-9-i,gy+j,'gl',-1.6+(j%4===3?-.5:0));}}}
 tl(ix,iy,iw,ih,'gl',-.4);
 ER(118,gy+9,50,2,'fff3cf');R(116,gy+7,54,2,'wt',1);lite(143,gy+16,96,92,'ffcf92',.72,[L,gy,Rr,346]);
 // 店門：木框對開、霧玻璃，只透燈
 const dx=118,dw=50,dy=gy+17;R(dx-3,dy-3,dw+6,326-dy+3,'wood',(i,j)=>.2+(i<1||j<1?1:0));for(const s of[0,1]){const x=dx+s*25;R(x,dy,25,326-dy,'wood',(i,j)=>-.2+(i===0?.9:i===24?-1.6:0));gls(x+4,dy+4,17,32,'warm',s*3);for(let j=0;j<32;j+=1)ER(x+4,dy+4+j,17,1,(i)=>{const c=Math.hypot((i-8)/11,(j-13)/20);return c<.45?'ffe9b4':c<.8?'fbd083':c<1.05?'eab05c':'c98540';});R(x+12,dy+4,1,32,'wood',.4);R(x+4,dy+14,17,1,'wood',.4);R(x+4,dy+25,17,1,'wood',.4);R(x+4,dy+40,17,326-dy-44,'wood',(i,j)=>i===0||j===0?-1.2:.1);}
 R(dx+21,dy+28,1,9,'gold',2);R(dx+28,dy+28,1,9,'gold',2);ER(dx+32,dy+18,13,8,'e9dcc0');ER(dx+34,dy+20,9,1,'a3201c');ER(dx+34,dy+23,9,1,'a3201c');
 for(const[x,w]of[[ix+2,19],[ix+iw-22,19]]){R(x-1,iy+4,w+2,38,'wood',-.2);ER(x,iy+5,w,36,(i,j)=>{const t=1-Math.abs(i/w-.5)*1.2-Math.abs(j/36-.4)*.8+(B4[(j&3)*4+(i&3)]/16-.5)*.15;return t>.6?'f3c578':t>.35?'d99c52':t>.1?'b0713a':'875029';});R(x+(w>>1),iy+5,1,36,'wood',0);}
 px4('p1',ix+4,iy+15,13,18);px4('p4',ix+iw-19,iy+13,14,19);
 // 門口的東西：唱片箱、盆栽、板凳、信箱、電錶
 R(ix+1,316,20,12,'wood',(i,j)=>j===0?1:i%7===0?-1:.1);for(let k=0;k<9;k++)R(ix+2+k*2,311+(k%3===1?-1:0),2,6,['red','teal','cream','gold','dark'][k%5],k%5===4?2:.6);
 bush(ix+iw-10,314,9,5);R(ix+iw-15,318,11,9,'brick',(i,j)=>j<2?1.2:0);R(ix+iw-4,iy+2,1,60,'iron',1);R(ix+iw-8,iy+46,8,10,'wt',-.4);
 // 柱子：綠色小磁磚，貼著小廣告
 for(const x of[L,Rr-12]){tl(x,gy,12,92,'gt',.3);R(x,gy,1,92,'gt',1.4);R(x+10,gy,2,92,'gt',-1.6);cc(x-1,330,14,10,-.4);drip(x,gy,12,40,1,x);}
 px4('p2',L+1,276,9,13);px4('h_key',L,293,11,5);px4('p3',Rr-11,280,9,13);ER(Rr-10,264,8,5,'1f5b8a');
 // ===== 右鄰：理髮廳（半截）
 cc(260,0,32,340,-1);tl(260,0,32,206,'wt',-1.1);for(let k=0;k<3;k++){win(266,8+k*68,26,30,2,k===2?['tv','cur']:['dark','cur'],'alu',-.7);cage(263,5+k*68,32,38,'bar','iron',1.8);slab(258,48+k*68,36,5,-.8);}
 R(260,gy,32,92,'wt',-.8);gls(266,gy+14,26,62,'frost',1);ER(266,gy+14,26,62,(i,j)=>{const t=1-Math.abs(j/62-.35)*1.3+(B4[(j&3)*4+(i&3)]/16-.5)*.15;return t>.7?'bfe6e4':t>.4?'8fc4c8':t>.1?'5c919e':'3d6678';});R(278,gy+14,2,78,'alu',0);R(260,gy+34,6,40,'alu',0);
 for(let j=0;j<30;j++)ER(261,gy+22+j,6,1,(i)=>['f4f4ee','c8322c','f4f4ee','2a5fb0'][Math.floor((i+j*1)/3)%4]);lite(264,gy+36,34,44,'cfe4ff',.8);lite(280,gy+40,60,80,'a8e0e8',.7,[214,gy,292,360]);
 // ===== 招牌
 // 橫招牌
 const bar=(n,x,y,w,h,c,p=1)=>{R(x-2,y-2,w+4,h+4,'iron',(i,j)=>j===0?1.6:-.6);for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<W&&Y<H)EL[Y*W+X]=0;}sgn(n,x,y,w,h,p);lite(x+w/2,y+h/2,w*.75+18,h*1.5+34,c,.95*p);};
 bar('h_noodle',-8,212,76,30,'ff6a48',.95);bar('title',75,197,136,48,'ffe2b0',.94);txt('DIP VINYL',109,234,2,(p,q)=>{Ecol(p,q,'fff1cc');});bar('h_hair',256,212,74,28,'ffc0dc',.8);
 lite(145,262,120,50,'ffd9a0',.45);
 // 直招牌
 vsg('v_vinyl',50,84,26,{side:1,col:'ffbe48',p:1});vsg('v_hotel',16,70,20,{side:1,col:'ff7a58',p:.72});vsg('v_clock',26,-34,22,{side:1,col:'d8e4ff',p:.8});
 vsg('v_dent',228,196,13,{col:'c8ffe0',p:.6});vsg('v_med',236,140,14,{side:-1,col:'ffe8c0',p:.75});vsg('v_ice',219,96,17,{side:1,col:'e8fff0',p:.9});vsg('v_photo',240,48,16,{side:-1,col:'ff6a5a',p:.85});vsg('v_music',257,96,19,{side:-1,col:'7ad8dc',p:.95});vsg('v_book',224,2,20,{side:1,col:'7ab0ff',p:.8});
 vsg('v_suit',192,34,17,{side:-1,col:'8fe0b0',p:.62});
 // ===== 人行道：紅白斜紋磚，招牌的光映在上面
 cc(0,340,W,3,1);for(let y=343;y<366;y++)for(let x=0;x<W;x++){const u=x-(y-343)*.9,s=((Math.floor(u/13)%2)+2)%2;P(x,y,s?'brick':'conc',(s?-.4:-.2)+((y-343)%6===5?-.6:0)+((Math.floor(u/6.5)*6.5-u>-.9)?-.3:0)+(noise(x>>2,y>>1)<.1?-.5:0));}
 cc(0,366,W,4,.9);for(let y=370;y<H;y++)for(let x=0;x<W;x++)P(x,y,y<374?'red':'road',(y<374?.4+(noise(x>>2,y)<.15?-1.4:0):-.1+(noise(x>>1,y)<.1?.6:noise(x>>3,y>>2)<.15?-.5:0)));
 lite(145,360,110,44,'ffd59a',.85);lite(34,356,70,34,'ffb090',.55);lite(270,358,50,34,'b8e8f0',.45);lite(66,352,40,30,'ffc860',.35);
 // 郵筒一紅一綠
 for(const[x,m]of[[224,'red'],[241,'green']]){R(x,308,14,22,m,(i,j)=>(i<2?1.1:i>11?-1.3:.3)+(j<3?.7:0));R(x-1,306,16,3,m,1);R(x+3,313,8,2,'dark',-1);R(x+4,318,6,5,'wt',1);R(x+4,330,6,16,m,-1);R(x+1,345,12,3,m,-1.2);}
 // 電線桿
 for(let y=0;y<352;y++)for(let i=0;i<8;i++)P(281+i,y,'conc',i<2?-.4:i>5?-2.8:-1.4);for(let j=0;j<34;j++)R(281,314+j,8,1,'gold',i=>((i+j)%12<6)?.6:-4);R(272,60,26,3,'iron',1);R(276,76,16,22,'iron',(i)=>i<3?1.6:i>12?-1:.4);
 // 前排機車
 moto2(2,326,'#2f3542','#7b869c');moto2(-22,332,'#8e2f2a','#dd7a60');moto2(204,330,'#1f6e72','#7ccfc8',1);moto2(238,334,'#3a3c48','#8d93a6',1);
 const cl2=man;cl2(122,92,350,'side',1.5);
 window.SPOT=[143,378];
 const mask=new Uint8Array(W*H);for(let y=341;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(em[i]<0)mask[i]=1;}
 window.after=g=>{const c='#07080e',w2=(...a)=>wire(g,...a);
  for(const q of[[0,184,284,176,6],[0,187,284,180,3],[0,60,284,64,12],[0,64,284,70,17],[60,0,284,62,18]])w2(...q,c);
  for(let k=0;k<4;k++)wire(g,274,64+k*4,292,40+k*9,5,c);
  // 蒸氣
  g.fillStyle='rgba(235,240,235,.13)';for(let k=0;k<26;k++){const x=6+noise(k,1)*44,y=250+noise(1,k)*46,r=3+noise(k,k)*6;g.fillRect(Math.round(x),Math.round(y),Math.round(r*1.6),Math.round(r*.7));}
  g.fillStyle='rgba(190,205,235,.20)';for(let k=0;k<90;k++){const x=noise(k,1)*W,y=noise(1,k)*H,l=5+noise(k,k)*6;for(let q=0;q<l;q++)g.fillRect(Math.round(x-q*.25),Math.round(y+q),1,1);}};
 return d=>{const o=d.slice();// 濕地反光：直直往下拖
  for(let y=341;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!mask[i])continue;const dd=y-341,sx=cl(x+Math.round(Math.sin(y*.45)*1.4),0,W-1);let r=0,gg=0,b=0,n=0;for(let q=-3;q<=3;q++){const sy=cl(Math.round(338-dd*1.5+q*3),0,338),k=(sy*W+sx)*4;r+=o[k];gg+=o[k+1];b+=o[k+2];n++;}const a=(y<366?.16:.34)*(((y>>1)%5===4)?.7:1),k=i*4;d[k]=o[k]*(1-a*.5)+r/n*a;d[k+1]=o[k+1]*(1-a*.5)+gg/n*a;d[k+2]=o[k+2]*(1-a*.5)+b/n*a;}
  // 暈光
  const b=new Float32Array(W*H*3);for(let i=0;i<W*H;i++)for(let q=0;q<3;q++)b[i*3+q]=Math.max(0,d[i*4+q]-150);const bl=(dx,dy,r)=>{const t=new Float32Array(b.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let q=0;q<3;q++){let s=0,n=0;for(let k=-r;k<=r;k+=2){const X=x+k*dx,Y=y+k*dy;if(X<0||Y<0||X>=W||Y>=H)continue;const w=1-Math.abs(k)/(r+1);s+=b[(Y*W+X)*3+q]*w;n+=w;}t[(y*W+x)*3+q]=s/n;}b.set(t);};bl(1,0,14);bl(0,1,14);for(let i=0;i<W*H;i++)for(let q=0;q<3;q++)d[i*4+q]=Math.min(255,d[i*4+q]+b[i*3+q]*.5);};}
window.sceneG=sceneG;

// 台北老公寓零件：水泥框夾綠色小磁磚、鋁窗、外掛鐵窗、陽台、花格磚、室外機、招牌、機車（照真實街景的做法拆出來的）
let LF=.2;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// 小口磚：一塊 6×3 格（含縫），每塊深淺略有不同
function tl(x,y,w,h,m='gt',o=0){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Y=y+j,r=Math.floor(Y/3),c=Math.floor((X+(r%2)*3)/6),n=noise(c+7,r+3);P(X,Y,m,o+(Y%3===2?-.45:0)+((X+(r%2)*3)%6===5?-.35:0)+(n<.07?-.5:n>.94?.45:(n-.5)*.2));}}
// 水泥：大塊的水漬深淺，不撒點
function cc(x,y,w,h,o=0,m='conc'){R(x,y,w,h,m,(i,j)=>o+Math.sin((x+i)*.13+Math.sin((y+j)*.05)*2)*.12+Math.sin((x+i)*.41+(y+j)*.03)*.1+(noise((x+i)>>1,(y+j)>>4)<.08?-.35:0));}
// 樓板線：上緣亮、底下一道影子
function slab(x,y,w,h=5,o=0){cc(x,y,w,h,o);for(let i=0;i<w;i++){off[clampI(x+i,y)]+=1.1;off[clampI(x+i,y+h-1)]-=1;}shade(x,y+h,w,3,j=>0);shade(x+1,y+h,w-2,3,(i,j)=>-1.2+j*.35);}
const clampI=(x,y)=>cl(y,0,H-1)*W+cl(x,0,W-1);
// 雨水沿著牆往下流的黑漬
function drip(x,y,w,len,s=.7,seed=1){for(let i=0;i<w;i++){const n=noise((x+i)>>1,seed);if(n<.5)continue;const L=len*(n-.5)*2*(0.6+noise(x+i,seed+9)*.8);for(let j=0;j<L;j++){const k=(x+i),q=(y+j);if(k>=0&&k<W&&q>=0&&q<H)off[q*W+k]-=s*(1-j/L);}}}
// 一片玻璃：全部看不進去（拉窗簾、霧面、反光）
function gls(x,y,w,h,k,seed=0){ER(x,y,w,h,(i,j)=>{const d=B4[((y+j)&3)*4+((x+i)&3)]/16-.5;
 if(k==='warm'){const f=(i+seed)%5;return j<2?'c98246':f===0?'e2a558':f===3?'ffe2a0':'f8cd7e';}
 if(k==='warm2'){const f=(i+seed)%4;return j<2?'a9603c':f===0?'c9793f':'e39a52';}
 if(k==='tv'){const f=(i+seed)%6;return j<2?'3f5f7c':f===0?'5c8aa6':'86b9c8';}
 if(k==='cur'){const f=(i+seed)%5;return j<2?SK.g1:f===0?SK.c1:f===3?SK.c3:SK.c2;}
 if(k==='frost'){return j<h*.45+d*3?SK.f2:SK.f1;}
 const t=(i-j*.6+seed+40)%19;return t<3?SK.g3:j<h*.35+d*2?SK.g2:SK.g1;});}
let SK={g1:'1b2a38',g2:'25394a',g3:'47647a',c1:'5f7080',c2:'8595a0',c3:'a7b3b8',f1:'49626b',f2:'668089'};
// 鋁窗：上面一排小氣窗、下面推窗；kinds 一片一種
function win(x,y,w,h,n,kinds,fr='alu',o=.4,tr=7){R(x,y,w,h,fr,(i,j)=>o+(j===0||i===0?.9:0)+(j===h-1||i===w-1?-1:0));const pw=(w-1)/n;for(let k=0;k<n;k++){const a=Math.round(x+1+k*pw),b=Math.round(x+1+(k+1)*pw)-1,kd=kinds[k%kinds.length];if(tr){gls(a,y+1,b-a,tr-2,kd==='cur'?'frost':kd==='warm'?'warm2':kd,k*3);gls(a,y+tr+1,b-a,h-tr-2,kd,k*5);}else gls(a,y+1,b-a,h-2,kd,k*5);}}
// 外掛鐵窗：凸出來的籠子；st 'bar' 直條、'arc' 上緣拱形、'flw' 花紋
function cage(x,y,w,h,st='bar',m='iron',o=2.6){const p=(a,b,q=0)=>P(a,b,m,o+q);
 for(let i=0;i<w;i++){p(x+i,y,1);p(x+i,y+h-1,.2);if(h>18)p(x+i,y+Math.round(h*.62),.6);}for(let j=0;j<h;j++){p(x,y+j,1);p(x+w-1,y+j,-.4);}
 if(st==='bar')for(let i=4;i<w-1;i+=4)for(let j=1;j<h-1;j++)p(x+i,y+j);
 if(st==='grid')for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(i%5===0||j%5===0)p(x+i,y+j,j%5===0?.4:0);
 if(st==='flw')for(let i=0;i<w;i++)for(let j=1;j<h;j++){const a=(i%12)-5.5,b=(j%12)-5.5,q=Math.abs(a)+Math.abs(b);if(Math.abs(q-6)<.6||q<1.6)p(x+i,y+j,.2);}
 if(st==='arc'){const n=Math.max(2,Math.round(w/19)),s=w/n;for(let k=0;k<n;k++){const c=x+s*(k+.5);for(let a=0;a<=40;a++){const t=Math.PI*a/40;p(c+Math.cos(t)*(s/2),y+9-Math.sin(t)*7,.3);}for(let j=8;j<h;j++)p(x+Math.round(s*k),y+j,.4);}for(let i=3;i<w-1;i+=3)for(let j=Math.round(h*.62);j<h-1;j++)p(x+i,y+j,.1);}
 shade(x+2,y+h,w-2,3,-1);}
// 冷氣室外機
function ac(x,y,s=0){const w=17+s,h=13+s;R(x,y,w,h,'wt',(i,j)=>.2+(j===0?.9:0)+(i===w-1||j===h-1?-1.5:0));const cx=x+7+s/2,cy=y+6.5+s/2,r=5+s/2;for(let j=-7;j<8;j++)for(let i=-7;i<8;i++){const q=Math.sqrt(i*i+j*j);if(q<r)P(cx+i,cy+j,'iron',q<1.5?3.5:(Math.floor(q)%2?.6:2.2));}R(x+w-3,y+3,1,6,'wt',-1.6);R(x+1,y+h,2,3,'iron',1.5);R(x+w-3,y+h,2,3,'iron',1.5);shade(x+2,y+h,w,3,-.9);}
// 盆栽一排
function pots(x,y,w,seed=1,fl=0){for(let k=0;k*9<w-6;k++){const a=x+k*9+Math.floor(noise(k,seed)*3);R(a,y-5,7,5,'brick',(i,j)=>(j===0?2:1)+(i>4?-1:0));bush(a+3,y-6,5+noise(seed,k)*4,seed+k,fl);}}
function bush(cx,cy,r,seed=1,fl=0){const n=Math.round(r*r*1.1);for(let k=0;k<n;k++){const a=noise(k,seed)*6.3,q=Math.sqrt(noise(seed,k+5))*r,x=cx+Math.cos(a)*q,y=cy+Math.sin(a)*q*.8-r*.35;const f=fl&&noise(k+3,seed+2)<.2;R(x-1,y,3,2,f?'red':'leaf',f?LF+1.9:(-(y-cy)/r)*1.3+LF+noise(k,k)*.9);}}
// 花格磚
function block(x,y,w,h,s=9,m='conc',o=.4){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=i%s,b=j%s,c=(s-1)/2,dx=Math.abs(a-c),dy=Math.abs(b-c);const solid=a===0||b===0||(dx<1&&dy>1)||(dy<1&&dx>1)||(dx===2&&dy<=2)||(dy===2&&dx<=2);if(solid)P(x+i,y+j,m,o+(b===0||a===0?.6:0)+(noise(i/s|0,j/s|0)-.5)*.6);else P(x+i,y+j,'dark',-.2);}}
// 一層樓：上半窗、下半綠磁磚女兒牆（水泥框分格）、樓板線。t 種類
function flr(x,y,w,h,t,c={}){const ph=c.ph||17,sl=5,zh=h-ph-sl,m=c.m||'gt',mo=c.mo||0;
 cc(x,y,w,zh,-.1);shade(x,y,w,4,(i,j)=>-1.1+j*.25);const py=y+zh;
 // 女兒牆
 const wall=(q=0)=>{cc(x,py,w,ph,.5+q);const n=c.n||(w>70?2:1),s=(w-6)/n;for(let k=0;k<n;k++){const a=Math.round(x+4+k*s),b=Math.round(x+2+(k+1)*s);tl(a,py+3,b-a,ph-5,m,mo+.2+q);R(a,py+3,b-a,1,m,mo-.8);}for(let i=0;i<w;i++)off[clampI(x+i,py)]+=.9;drip(x+2,py+1,w-4,ph+4,.8,y);};
 if(t==='win'){win(x+5,y+4,w-10,zh-4,c.k||4,c.g||['cur','dark'],c.fr||'alu',c.fo==null?.4:c.fo);wall();}
 if(t==='cage'){win(x+9,y+6,w-18,zh-7,c.k||4,c.g||['dark','cur'],c.fr||'alu',-.4);wall();cage(x+3,y+2,w-6,zh+4,c.st||'arc',c.cm||'iron',c.co||2.6);}
 if(t==='bal'){cc(x+3,y,w-6,zh,-.9,'wt');shade(x+3,y,w-6,zh,(i,j)=>-1.3+j/zh*.9);win(x+9,y+7,Math.round((w-26)*.5),zh-9,2,c.g||['cur','dark'],'alu',-.5,0);R(x+w-23,y+7,14,zh-7,'wood',(i,j)=>.2+(i%5===4?-.6:0));wall();if(c.rail)for(let i=0;i<w-4;i++){P(x+2+i,py-6,'alu',.8);if(i%5===0)R(x+2+i,py-5,1,5,'alu',0);}if(c.pl)pots(x+6,py+1,c.pl,y,1);
  if(c.cl){for(let i=0;i<w-12;i++)P(x+6+i,y+6,'alu',.4);[['c1433a',7],['e9dcc0',9],['2f6fae',6],['e9dcc0',7]].forEach((q,k)=>{const a=x+w-54+k*12;ER(a,y+7,q[1],zh-15,(i,j)=>i===q[1]-1?'3a3a48':q[0]);});}}
 slab(x-1,py+ph,w+2,sl,.6);if(c.ac)c.ac.forEach(a=>ac(x+a[0],py+a[1],a[2]||0));if(c.aw){const n=w-6;for(let j=0;j<7;j++)for(let i=0;i<n+j;i++)P(x+3+i-j/2,y+j,c.am||'tin',(i%6<3?1.4:.5)-(j===6?1:0)+(c.ao||0));shade(x+2,y+7,w-2,5,-1);}}
// 樓梯間直條：綠磁磚＋一格一格的小窗
function stair(x,y0,w,y1,fh,m='gt',o=-.5,g=['dark','warm2','dark','cur']){tl(x,y0,w,y1-y0,m,o);R(x,y0,1,y1-y0,m,o+1);R(x+w-1,y0,1,y1-y0,m,o-1.2);let k=0;for(let y=y0+12;y<y1-24;y+=fh,k++){const ww=Math.min(16,w-10),a=x+((w-ww)>>1);R(a-3,y-5,ww+6,4,'conc',(i,j)=>.8+(j===0?.6:j===3?-1:0));win(a,y,ww,20,2,[g[k%g.length],k%2?'dark':g[k%g.length]],'alu',-.2,0);R(a-1,y+20,ww+2,2,'conc',.5);drip(a-1,y+22,ww+2,16,1,k+3);}}
// 直排燈箱招牌（凸出來那種）
function vsign(x,y,t,bg,fg,k=1,ex=0,lit=1){const w=14*k+4,h=t.length*13*k+6+ex;R(x-2,y-2,w+4,h+4,'iron',(i,j)=>i===0||j===0?2.4:.6);R(x+w+2,y,3,h,'iron',1);ER(x,y,w,h,(i,j)=>j===0||i===0?'fffbe8':bg);word(t,x+Math.round((w-12*k)/2),y+3,fg,k);if(lit)lamp(x+w/2,y+h/2,h*.7+14,lit,h*.8);R(x-6,y+6,4,2,'iron',2);R(x-6,y+h-8,4,2,'iron',2);}
// 橫排文字（加粗一格）
function hword(t,x,y,col,k,gap=1,b=1,sh){[...t].forEach((ch,i)=>{const px=FP(ch),X=x+i*(12*k+gap);const dr=(dx,dy,c)=>px.forEach(p=>{for(let a=0;a<k+b;a++)for(let q=0;q<k+b;q++)Ecol(X+p[0]*k+a+dx,y+p[1]*k+q+dy,c);});if(sh)dr(sh[0],sh[1],sh[2]);dr(0,0,col);});}
const hw=(t,k,gap=1)=>[...t].length*(12*k+gap)-gap;
// 鐵捲門
function shut(x,y,w,h,o=0,m='alu'){R(x,y,w,h,m,(i,j)=>o-.3+(j%4===0?.9:j%4===3?-1:0)+(j<4?-1:0));R(x,y,1,h,'iron',1);R(x+w-1,y,1,h,'iron',.6);R(x,y+h-3,w,2,'iron',2);}
// 機車（側面，約 48×32）；f 朝左 -1 右 1
function moto(x,y,f=1,c='red',o=1.6){const p=(a,b,w,h,m,q)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(f>0?x+a+i:x+47-a-i,y+b+j,m,typeof q==='function'?q(i,j):q);};
 shade(x-2,y+30,52,4,-1.4);for(const cx of[8,39])for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const q=i*i+j*j;if(q<50)P(f>0?x+cx+i:x+47-cx-i,y+25+j,q<6?'alu':q<18?'iron':'dark',q<6?1.6:q<18?1.8:.4);}
 p(2,12,17,6,c,(i,j)=>o+(j===0?1.2:j===5?-1:0));p(4,17,14,5,c,o-1);p(0,11,5,3,'red',2.6);p(8,9,20,4,'dark',(i,j)=>j===0?2.6:.8);p(10,18,18,6,'iron',1);p(17,22,16,3,'iron',2);p(28,20,8,4,c,o-.6);p(33,8,6,15,c,(i,j)=>o+(i===5?.9:0));p(36,3,5,8,c,(i,j)=>o+.6);p(41,6,3,4,'gold',4);p(32,1,11,2,'iron',2.6);p(39,-3,1,4,'iron',3);p(37,-6,5,4,'alu',.6);p(33,-1,4,2,'iron',2.2);p(34,14,13,5,c,(i,j)=>i+j<3?-9:o+.2);p(2,18,6,5,'wt',2);}
// 電線：垂下來的弧線
function wire(g,x0,y0,x1,y1,s,c,sk=[]){for(let i=0;i<=600;i++){const t=i/600,xx=x0+(x1-x0)*t;if(sk.some(q=>xx>=q[0]&&xx<=q[1]))continue;g.fillStyle=c;g.fillRect(Math.round(x0+(x1-x0)*t),Math.round(y0+(y1-y0)*t+s*4*t*(1-t)),1,1);}}
// 圓盤：唱片
function disc(cx,cy,r,lab='c1433a'){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const q=Math.sqrt(i*i+j*j);if(q<=r)Ecol(cx+i,cy+j,q<1?'fff1cc':q<r*.34?lab:(Math.abs(i-j)<r*.22&&q>r*.4)?'4a4a60':Math.floor(q)%3===0?'2a2a3a':'14141e');}}
// 不鏽鋼水塔
function tank(x,y,w=22,h=20){R(x,y,w,h,'alu',(i,j)=>1.6-Math.abs(i/w-.32)*4.4+(j%5===4?-.7:0));for(let k=0;k<4;k++)R(x+k*2.6,y-1-k,w-k*5.2,1,'alu',1.6-k*.2);for(const a of[2,w-4])R(x+a,y+h,2,7,'iron',1.4);R(x+2,y+h+3,w-4,1,'iron',1.4);}

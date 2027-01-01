const GLOW=[];let SM=null;function sm(x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(x+i>=0&&x+i<W&&y+j>=0&&y+j<H)SM[(y+j)*W+x+i]=1;}
// 街道縱深：把牆面貼圖照透視投到兩側（4 倍取樣再縮回一格一格），招牌、車、人另外用像素畫
function tex(w,h,fn,a=4){const s=[W,H,G,amb];W=w;H=h;G=h;init();amb=()=>a;fn();let o;render({createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),putImageData:i=>{o=i.data;}});const t={w,h,d:o};W=s[0];H=s[1];G=s[2];return t;}
const CAM={f:270,cx:0,cy:4.5,hz:237,sx:146};
const px=(x,z)=>CAM.sx+(x-CAM.cx)*CAM.f/z,py=(y,z)=>CAM.hz-(y-CAM.cy)*CAM.f/z,ps=z=>CAM.f/z;
function cast(Q,S=4){const w=W*S,h=H*S,zb=new Float32Array(w*h).fill(1e9),cb=new Uint8Array(w*h*3),{f,cx,cy,hz,sx}=CAM;
 for(const q of Q){const zs=q.ax==='z'?[q.c]:q.ax==='x'?[Math.max(.8,q.u0),q.u1]:[Math.max(.8,q.v0),q.v1],xs=q.ax==='x'?[q.c]:[q.u0,q.u1],ys=q.ax==='y'?[q.c]:[q.v0,q.v1];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const z of zs){for(const x of xs){const p=px(x,z);a=Math.min(a,p);b=Math.max(b,p);}for(const y of ys){const p=py(y,z);c=Math.min(c,p);d=Math.max(d,p);}}
  const x0=Math.max(0,Math.floor(a*S)),x1=Math.min(w,Math.ceil(b*S)),y0=Math.max(0,Math.floor(c*S)),y1=Math.min(h,Math.ceil(d*S)),T=q.t,k=q.sh==null?1:q.sh;
  for(let Y=y0;Y<y1;Y++)for(let X=x0;X<x1;X++){const dx=(X+.5)/S-sx,dy=hz-(Y+.5)/S;let z,u,v;if(q.ax==='x'){z=(q.c-cx)*f/dx;if(!(z>0))continue;u=z;v=cy+dy*z/f;}else if(q.ax==='z'){z=q.c;u=cx+dx*z/f;v=cy+dy*z/f;}else{z=(q.c-cy)*f/dy;if(!(z>0))continue;u=cx+dx*z/f;v=z;}
   if(u<q.u0||u>=q.u1||v<q.v0||v>=q.v1)continue;const i=Y*w+X;if(z>=zb[i])continue;let r;if(T.w){let tu=(u-q.u0)/(q.u1-q.u0);if(q.fl)tu=1-tu;const ti=((Math.min(T.h-1,Math.floor((q.v1-v)/(q.v1-q.v0)*T.h)))*T.w+Math.min(T.w-1,Math.floor(tu*T.w)))*4;if(q.key&&T.d[ti]+T.d[ti+1]+T.d[ti+2]<8)continue;r=[T.d[ti],T.d[ti+1],T.d[ti+2]];}else r=T;zb[i]=z;const kk=typeof k==='function'?k(u,v,z):k;cb[i*3]=Math.min(255,r[0]*kk);cb[i*3+1]=Math.min(255,r[1]*kk);cb[i*3+2]=Math.min(255,r[2]*kk);}}
 // 縮回去，顏色收斂到固定的階數，邊緣才乾淨
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let n=0,r=0,g=0,b=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=(y*S+j)*w+x*S+i;if(zb[k]<1e9){n++;r+=cb[k*3];g+=cb[k*3+1];b+=cb[k*3+2];}}if(n<S*S/2)continue;const qz=v=>cl(Math.round(v/n/11)*11,0,255);Ecol(x,y,qz(r)<<16|qz(g)<<8|qz(b));}}
function box(Q,x0,x1,y0,y1,z0,z1,t,o={}){const L=x1<=0;Q.push({ax:'x',c:L?x1:x0,u0:z0,u1:z1,v0:y0,v1:y1,t,sh:o.s==null?1:o.s,key:o.key,fl:o.fl});Q.push({ax:'z',c:z0,u0:x0,u1:x1,v0:y0,v1:y1,t:o.f||t,sh:o.fs==null?.8:o.fs,key:o.key});if(y0>CAM.cy)Q.push({ax:'y',c:y0,u0:x0,u1:x1,v0:z0,v1:z1,t:o.b||[30,30,38],sh:1});if(y1<CAM.cy)Q.push({ax:'y',c:y1,u0:x0,u1:x1,v0:z0,v1:z1,t:o.tp||[120,118,112],sh:1});}
// 直招牌：正面＋朝街心那一側的厚度（黑底、一格一格的燈泡）
function vs(z,side,yTop,t,bg,fg,o={}){const s=ps(z),k=o.k||2,w=o.w||12*k+8,wallx=px(side*(o.wx||4),z),gap=Math.round(.18*s),th=o.th||Math.max(3,Math.round(s*.13)),y=Math.round(py(yTop,z)),h=[...t].length*(12*k+(o.g==null?2:o.g))+10+(o.ex||0),x=side<0?Math.round(wallx+gap):Math.round(wallx-gap-w);
 const lit=o.lit==null?1:o.lit;for(const q of[.14,.82]){const Y=Math.round(y+h*q);R(side<0?x-gap-1:x+w,Y,gap+1,4,'alu',1.2);}
 const sx=side<0?x+w:x-th;for(let j=0;j<h;j++)for(let i=0;i<th;i++)Ecol(sx+i,y+j,(j%4<2&&i>0&&i<th-1)?(lit?'fff4c8':'d9d8cf'):'14131c');
 ER(x,y,w,h,(i,j)=>j===0||i===0?'ffffff':i===w-1||j===h-1?o.dk||'8a7a5c':(o.fr&&(i===2||j===2||i===w-3||j===h-3))?o.fr:bg);
 [...t].forEach((c,i)=>FP(c).forEach(p=>{for(let a=0;a<k+(o.b||0);a++)for(let b=0;b<k+(o.b||0);b++)Ecol(x+Math.round((w-12*k)/2)+p[0]*k+a,y+6+i*(12*k+(o.g==null?2:o.g))+p[1]*k+b,fg);}));
 if(o.ft)ER(x+3,y+h-(o.ex||0)-1,w-6,(o.ex||0)-3,o.ft);sm(x,y,w,h);if(lit){lamp(x+w/2,y+h/2,w+40,.9*lit,h*.8);GLOW.push([x+w/2,y+h/2,w*.5+22,h*.5+20,parseInt(bg,16)]);}}
// 計程車（車尾）
function taxi(x,y,c=['f7c63a','d9982a','ffe07a','9c6420']){const r=(a,b,w,h,q)=>ER(x+a,y+b,w,h,q);shade(x-2,y+34,54,5,-1.4);r(8,0,34,2,c[1]);r(6,2,38,11,c[0]);r(9,3,32,10,'24303f');r(11,4,8,8,'4a5f74');r(9,3,32,1,'5f788c');r(2,13,46,3,c[2]);r(1,16,48,13,c[0]);r(1,27,48,3,c[1]);r(3,17,8,6,'c8362c');r(39,17,8,6,'c8362c');r(4,18,3,2,'ff9a7c');r(40,18,3,2,'ff9a7c');r(17,18,16,6,'f1efe4');r(19,20,12,2,'3c5a4a');r(0,30,50,4,'3b3b46');r(0,30,50,1,'7b7d86');r(4,34,9,5,'14131c');r(37,34,9,5,'14131c');r(18,-6,14,6,'fff3c4');r(18,-1,14,1,'c98a2e');r(21,-4,8,2,'b8322c');}
// 機車（車尾，停一排）
function mr(x,y,c='b8322c'){ER(x+2,y,1,5,'9aa0a8');ER(x+11,y,1,5,'9aa0a8');ER(x,y-1,4,3,'565d68');ER(x+10,y-1,4,3,'565d68');ER(x+1,y+5,12,2,'2a2d38');ER(x+3,y+7,8,3,'1d1c27');ER(x+3,y+10,8,7,c);ER(x+3,y+10,8,1,'f0d9b8');ER(x+5,y+12,4,2,'ff8a68');ER(x+4,y+17,6,4,'e8e6da');ER(x+5,y+18,4,1,'4a5a52');ER(x+5,y+21,4,8,'16151e');shade(x,y+27,16,3,-1.2);}
// 路邊攤：陽傘＋推車＋燈泡
function stall(x,y,a='c1433a',b='f6ead0'){const w=58;for(let j=0;j<15;j++){const q=Math.round((j+1)/15*w/2);for(let i=-q;i<q;i++){const s=Math.floor((i/q+1)*3.5);Ecol(x+w/2+i,y+j,s%2?(j>11?'d9c8a4':b):(j>11?'8e2c28':a));}}for(let i=0;i<w;i++)if(i%6<4)ER(x+i,y+15,1,3,Math.floor(i/w*7)%2?b:a);ER(x+w/2-1,y+15,2,30,'5a4636');
 ER(x+6,y+42,46,3,'d8dcd8');ER(x+6,y+45,46,16,(i,j)=>j===0?'7e8a90':(i%12===0?'8b989d':'b4bec0'));ER(x+9,y+47,40,9,'b8322c');hword('滷味',x+16,y+45,'fff1cc',1,3,0);ER(x+9,y+27,40,15,(i,j)=>i===0||i===39||j===0?'c9d4d4':(j>9?['a8643a','7a3f28','c98a4a','8f4f30'][(i>>2)%4]:'ffe6a8'));for(const q of[11,43]){ER(x+q,y+60,7,7,'23222c');ER(x+q+2,y+62,3,3,'8b8f98');}
 for(const q of[14,42]){ER(x+q,y+18,1,3,'3a3230');ER(x+q-1,y+21,3,3,'fffbe0');}lamp(x+w/2,y+28,60,2.6);}

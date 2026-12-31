// 平面像素＋有顏色的光：材質本身的顏色 × 環境光＋每一盞燈的顏色；最後收成 GBA 那種每色 32 階
let LT=[],AMB=[.2,.2,.32],TX={};
async function loadTX(ns){for(const n of ns){const i=new Image();i.src='tx/'+n+'.png';await i.decode();TX[n]=i;}}
function lite(x,y,rx,ry,c,p,clip){const n=parseInt(c,16);LT.push([x,y,rx,ry,(n>>16)/255*p,(n>>8&255)/255*p,(n&255)/255*p,clip]);}
function render2(g,post){const im=g.createImageData(W,H),d=im.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,k=i*4;let r=AMB[0],gg=AMB[1],b=AMB[2];const e=em[i]>=0;
  for(const l of LT){const c=l[7];if(c&&(x<c[0]||x>=c[2]||y<c[1]||y>=c[3]))continue;const u=(x-l[0])/l[2],v=(y-l[1])/l[3],q=u*u+v*v;if(q<1){const f=(1-q)*(1-q);r+=l[4]*f;gg+=l[5]*f;b+=l[6]*f;}}
  let R0,G0,B0;if(e){const n=em[i],s=EL[i];R0=(n>>16)*(s?r*s:1);G0=(n>>8&255)*(s?gg*s:1);B0=(n&255)*(s?b*s:1);}else{const L=cl(4.6+off[i],0,6.99),a=Math.floor(L),t=L-a,p=C[mat[i]][a],q=C[mat[i]][a+1];R0=(p[0]+(q[0]-p[0])*t)*r;G0=(p[1]+(q[1]-p[1])*t)*gg;B0=(p[2]+(q[2]-p[2])*t)*b;}
  d[k]=Math.min(255,R0);d[k+1]=Math.min(255,G0);d[k+2]=Math.min(255,B0);d[k+3]=255;}
 if(post)post(d);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,t=(B4[(y&3)*4+(x&3)]/16-.47)*5;for(let q=0;q<3;q++)d[k+q]=cl(Math.round((d[k+q]+t)/8.226)*8.226,0,255);}
 g.putImageData(im,0,0);}
let EL=null;// >0：這一格是「有顏色、但要吃光」的貼圖（人、機車、海報）；0：自己發光
function L2(){init();EL=new Float32Array(W*H);LT=[];}
function sampler(w,h,draw,S=6){const c=document.createElement('canvas');c.width=w*S;c.height=h*S;const g=c.getContext('2d',{willReadFrequently:true});g.scale(S,S);g.lineCap='round';g.lineJoin='round';draw(g);const d=g.getImageData(0,0,w*S,h*S).data,o=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,gg=0,b=0,a=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=((y*S+j)*w*S+x*S+i)*4,q=d[k+3];r+=d[k]*q;gg+=d[k+1]*q;b+=d[k+2]*q;a+=q;}if(a/(S*S*255)>=.5)o.push([x,y,Math.round(r/a)<<16|Math.round(gg/a)<<8|Math.round(b/a)]);}return o;}
function stamp(o,x,y,lit=1,f=0,w=0){x=Math.round(x);y=Math.round(y);for(const p of o){const X=f?x+w-1-p[0]:x+p[0],Y=y+p[1];if(X<0||Y<0||X>=W||Y>=H)continue;em[Y*W+X]=p[2];EL[Y*W+X]=lit;}}
// 招牌貼圖縮到指定大小；p 亮度、lit>0＝沒開燈
function sgn(n,x,y,w,h,p=1,lit=0){const im=TX[n],o=sampler(w,h,g=>{g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);},3);for(const q of o){const c=[q[2]>>16,q[2]>>8&255,q[2]&255].map(v=>cl(Math.round((v-128)*1.18+128)*p,0,255));q[2]=c[0]<<16|c[1]<<8|c[2];}stamp(o,x,y,lit);}
function vsg(n,x,y,w,o={}){const im=TX[n],h=Math.round(w*im.height/im.width);const c=o.col||'ffd9a0',p=o.p==null?1:o.p;R(x-2,y-2,w+4,h+4,'iron',(i,j)=>i===0||j===0?1:-1);for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<W&&Y<H)EL[Y*W+X]=0;}
 if(o.side){const s=o.side>0?x+w+2:x-7;for(let j=-2;j<h+2;j++)for(let i=0;i<5;i++){Ecol(s+i,y+j,(j%5<2&&i>0&&i<4)?(p>.6?'ffe2a0':'6a6250'):'0d0d14');const X=s+i,Y=y+j;if(X>=0&&Y>=0&&X<W&&Y<H)EL[Y*W+X]=0;}}
 sgn(n,x,y,w,h,p,o.off||0);if(!o.off)lite(x+w/2,y+h/2,w*1.7+20,h*.62+24,c,.75*p);return h;}
// 人（遊戲裡同一套小人），k 顏色倍率
function man(seed,x,y,dir='front',lit=1,f=0){const C2=DipLabChars,m=C2.toCanvas(typeof seed==='number'?C2.random(seed):seed,'idle',0,{dir}),d=m.getContext('2d').getImageData(0,0,m.width,m.height).data,o=[];for(let j=0;j<m.height;j++)for(let i=0;i<m.width;i++){const k=(j*m.width+i)*4;if(d[k+3]>127)o.push([i,j,d[k]<<16|d[k+1]<<8|d[k+2]]);}stamp(o,f?x-(m.width-m.ax):x-m.ax,y-m.ay,lit,f,m.width);}
// 機車：用曲線畫再縮成像素
const SCO={};function sco(c,c2){return SCO[c]||(SCO[c]=sampler(58,46,g=>{const P2=(s,f,l)=>{const p=new Path2D(s);if(f){g.fillStyle=f;g.fill(p);}if(l){g.strokeStyle=l[0];g.lineWidth=l[1];g.stroke(p);}};
 g.fillStyle='rgba(0,0,0,1)';for(const x of[12,46]){g.fillStyle='#101016';g.beginPath();g.arc(x,37,8,0,7);g.fill();g.fillStyle='#2c2d38';g.beginPath();g.arc(x,37,5.6,0,7);g.fill();g.fillStyle='#9aa0ae';g.beginPath();g.arc(x,37,3,0,7);g.fill();g.fillStyle='#50525e';g.beginPath();g.arc(x,37,1.4,0,7);g.fill();}
 P2('M10 34 L24 35 L30 33',0,['#6c707c',3]);P2('M6 38 L20 39',0,['#a4a8b2',2.4]);P2('M18 30 L42 31 L40 35 L20 36 Z','#23242e');
 P2('M4 26 Q5 19 11 18 L29 18 Q32 24 30 31 L18 32 Q9 32 4 26 Z',c);P2('M5 25 Q7 20 12 19.6 L28 19.6',0,[c2,1.4]);P2('M5 27 Q12 31 20 31',0,['rgba(0,0,0,.4)',1.6]);
 P2('M27 30 L42 30 L41 33 L27 33 Z',c);P2('M38 32 Q38 20 41 10 Q44 6 47 9 Q48 20 44 32 Z',c);P2('M44.5 10 Q46 18 43 30',0,[c2,1.4]);P2('M37 33 Q42 24 54 31 L54 34 Q46 29 39 36 Z',c);P2('M46 14 L49 30',0,['#8a8e9a',2]);
 P2('M8 17 Q8 13 14 13 Q24 11 31 14 Q33 17 29 18 L10 18.6 Z','#17171f');P2('M10 14.6 Q20 12.4 29 14.6',0,['#4a4b5a',1]);P2('M2 20 L8 18 L8 20 L3 23 Z','#7c808c');P2('M3 23 L7 22 L7 26 L4 26 Z','#e0402f');P2('M1 27 L4 27 L4 32 L1 32 Z','#e6e3d4');
 P2('M43 9 L36 6',0,['#15151c',2.6]);P2('M44 6 Q50 6 50 11 L45 12 Z',c);P2('M47.6 7.6 Q51 8 50 11 L47.6 11 Z','#fff2c4');P2('M42 7 L40 1',0,['#8a8e9a',1.2]);P2('M37 0 L43 0 L42.4 3 L37.4 3 Z','#2a2b36');P2('M38 .6 L42 .6',0,['#8fa0b8',1]);}));}
function moto2(x,y,c='#8e2f2a',c2='#d0705a',f=0){for(let j=0;j<4;j++)for(let i=0;i<54;i++){const X=x+2+i,Y=y+43+j;if(X>=0&&X<W&&Y<H)off[Y*W+X]-=1.6;}stamp(sco(c,c2),x,y,1,f,58);}

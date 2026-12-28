// 草圖用的像素上色器：每一格記「材質＋明暗微調」，最後照燈光換成那個材質的色階（暗的偏冷、亮的偏暖）
const W=292; let H=498,G=352;
const RAMP={gt:'0d1a1c 182c2e 26413e 385a50 507560 6f9274 95b18d c0d0ae',gl:'10201f 1c3734 2e524b 487567 689a85 8fbda2 b6d8bd dff0d8',conc:'14151f 25272f 3b3d42 55565a 727270 908d86 b0aa9d d6cfbd',alu:'161a26 2a303e 48505e 6b7480 8f98a0 b3babd d4d7d3 f2f0e6',rt:'190d14 32161c 4f2122 6f2f29 8e4233 ab5c43 c98262 e6b08c',tin:'111a24 1d2e3c 2c4656 3f6172 577f8e 779fa9 a0c0c2 d0e0d8',wt:'1a1c26 30333d 4d5055 6f706f 918f88 b3aea0 d5cfbc f5efdc',brick:'1d1426 34192c 54222f 7a3033 9c443a bd6046 d98a5c f0b57c',stone:'1d1c33 302d49 4b4560 6e6474 968879 bda98c dfcba0 fbefc9',wash:'171b2e 272d44 3c455b 586273 7a828b 9da19f c4c1b1 eae2ca',red:'160d18 2a1220 451a24 64242a 863531 a84e3b c8734d e6a068',green:'0d1722 12262e 1a3b3e 25554f 376f60 558b74 82aa8c b7cdaa',road:'11121f 191b2d 23273b 31364b 454b61 5e6378 807f8c aca69e',tile:'151a1e 23292a 353d36 4c5544 687154 87906a a9ae88 cfcdab',leaf:'0d1a1c 14302a 1f4a33 32663b 4f8745 78a855 a6c56c d6e096',iron:'0b0c16 141624 1f2233 2e3246 444a5e 646a7c 8f929c c2bfb8',gold:'241318 45221c 6f3a1e 9c5a24 c8832f e8ae48 f9d67a fff3c0',dark:'0a0912 0e0d19 131222 1a182c 221f38 2c2844 383251 484062',wood:'170f16 2c1a1d 472a24 67402e 8a5b3b ad7c4e cda26d ecc994',teal:'0c1626 10253a 153a50 1c5566 2b737c 4a9594 7cb8ac b5dac6',cream:'2a2438 473c4c 6d5c5f 978070 bda384 dcc59b f0dfb8 fff6da'};
const K=Object.keys(RAMP),C=K.map(k=>RAMP[k].split(' ').map(h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)])),MI=Object.fromEntries(K.map((k,i)=>[k,i]));
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let mat,off,em,lamps,amb,DI=.42;
function init(){mat=new Uint8Array(W*H);off=new Float32Array(W*H);em=new Int32Array(W*H).fill(-1);lamps=[];amb=()=>1.6;}
const hx=c=>typeof c==='string'?parseInt(c.replace('#',''),16):c;
function P(x,y,m,o){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x;mat[i]=MI[m];off[i]=o||0;em[i]=-1;}
function R(x,y,w,h,m,o){for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,m,typeof o==='function'?o(i,j):o);}
function Ecol(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return;em[y*W+x]=hx(c);}
function ER(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)Ecol(x+i,y+j,typeof c==='function'?c(i,j):c);}
function shade(x,y,w,h,d){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=Math.round(x+i),Y=Math.round(y+j);if(X>=0&&Y>=0&&X<W&&Y<H)off[Y*W+X]+=typeof d==='function'?d(i,j):d;}}
function lamp(x,y,r,p,ry){lamps.push([x,y,r,p,ry||r]);}
const noise=(x,y)=>{let n=(x*374761393+y*668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
// 磚：順磚丁磚交錯，偶爾一塊深淺不同
function brick(x,y,w,h,m='brick',o=0){for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=x+i,Y=y+j,r=Math.floor(Y/4),bx=Math.floor((X+(r%2)*4)/8),e=(Y%4===3)||((X+(r%2)*4)%8===7),n=noise(bx,r);P(X,Y,m,o+(e?-.85:(n<.14?-.55:n>.88?.5:0)+(Y%4===0?.22:0)));}}
// 洗石子：細碎的小石點
function wash(x,y,w,h,m='wash',o=0){R(x,y,w,h,m,(i,j)=>{const n=noise(x+i,y+j);return (typeof o==='function'?o(i,j):o)+(n<.12?-.55:n>.9?.5:0);});}
function band(x,y,w,h,m='stone',o=0){R(x,y,w,h,m,(i,j)=>o+(j===0?1.1:j===h-1?-1.2:j===1&&h>4?.4:0)+(noise(x+i,y+j)<.05?-.4:0));}
const GL={'品':['..#######..','..#.....#..','..#.....#..','..#.....#..','..#######..','...........','#####.#####','#...#.#...#','#...#.#...#','#...#.#...#','#####.#####'],'味':['.......#...','###....#...','#.#.######.','#.#....#...','#.#....#...','#.#########','#.#....#...','#.#...###..','###..#.#.#.','...##..#..#','.......#...'],'對':['#.#.#.#..#.','.##.##...#.','..#.#..####','#######..#.','..#.#....#.','######.#.#.','...#....##.','.#####...#.','...#.....#.','...###...#.','###.....##.'],'決':['.#....#....','..#...#....','....######.','#.....#..#.','.#....#..#.','......#..#.','...########','.#....#....','.#...#.#...','#...#...#..','#.##.....##']};
function glyph(ch,x,y,k,f){GL[ch].forEach((r,j)=>{for(let i=0;i<11;i++)if(r[i]==='#')for(let b=0;b<k;b++)for(let a=0;a<k;a++)f(x+i*k+a,y+j*k+b,j*k+b);});}
const F35={A:'010101111101101',C:'011100100100011',D:'110101101101110',E:'111100110100111',I:'111010010010111',L:'100100100100111',N:'110101101101101',O:'111101101101111',P:'110101110100100',R:'110101110101101',S:'011100010001110',V:'101101101101010',Y:'101101010010010',' ':'000000000000000','1':'010110010010111','9':'111101111001111','5':'111100110001110'};
function txt(t,x,y,k,f){for(const ch of t){const b=F35[ch]||F35[' '];for(let j=0;j<15;j++)if(b[j]==='1')for(let q=0;q<k;q++)for(let p=0;p<k;p++)f(x+(j%3)*k+p,y+(j/3|0)*k+q);x+=4*k;}}
// 上色
function render(g,post){const im=g.createImageData(W,H),d=im.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let c;if(em[i]>=0)c=[em[i]>>16,em[i]>>8&255,em[i]&255];else{let l=amb(x,y)+off[i];for(const q of lamps){const dx=(x-q[0])/q[2],dy=(y-q[1])/q[4],r=dx*dx+dy*dy;if(r<1){const f=1-Math.sqrt(r);l+=q[3]*f*(.45+.55*f);}}const t=l+(B4[(y&3)*4+(x&3)]/16-.47)*DI;c=C[mat[i]][Math.max(0,Math.min(7,Math.floor(t)))];}d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255;}
 if(post)post(d);g.putImageData(im,0,0);}
// 濕地：把上半部倒過來疊在路面，一列一列錯開
function wet(d,g0,len,a,sq=1.15){for(let i=0;i<len;i++){const Y=g0+i;if(Y>=H)break;const sy=Math.max(0,Math.round(g0-1-i*sq)),dx=Math.round(Math.sin(i*.9)*1.4+Math.sin(i*.27)*2.2),k=a*(1-i/len)*((Math.floor(i/2)%5===4)?.45:1);for(let x=0;x<W;x++){const s=(sy*W+Math.max(0,Math.min(W-1,x+dx)))*4,t=(Y*W+x)*4;for(let q=0;q<3;q++)d[t+q]=Math.round(d[t+q]*(1-k)+d[s+q]*k);}}}
function sky(cols,h){for(let y=0;y<h;y++)for(let x=0;x<W;x++){const t=y/h*(cols.length-1)+(B4[(y&3)*4+(x&3)]/16-.5)*.7;Ecol(x,y,cols[Math.max(0,Math.min(cols.length-1,Math.round(t)))]);}}
// 霧面玻璃窗：看得到燈亮、看不到裡面。lit 0 暗、1 亮
function pane(x,y,w,h,lit,seed=0){ER(x,y,w,h,(i,j)=>{if(!lit){const t=(i+j*.7+seed)%17;return t<2?'33405f':j<h*.35?'1c2340':'171c34';}const cx=Math.abs(i/w-.5)*1.5,cy=Math.abs(j/h-.42)*1.2,t=1-cx-cy+(B4[((y+j)&3)*4+((x+i)&3)]/16-.5)*.35;return t>.62?'ffe9ad':t>.3?'fbcf7c':t>0?'eeab55':t>-.3?'d58742':'b26a3a';});}

let FP=null;async function loadFP(){const f=new FontFace('FP','url(fp.woff2)');await f.load();document.fonts.add(f);const cv=document.createElement('canvas');cv.width=cv.height=16;const g=cv.getContext('2d',{willReadFrequently:true});FP=ch=>{g.clearRect(0,0,16,16);g.font='12px FP';g.textBaseline='alphabetic';g.fillStyle='#000';g.fillText(ch,1,12);const d=g.getImageData(0,0,16,16).data,o=[];for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(d[(y*16+x)*4+3]>127)o.push([x-1,y-1]);return o;};}
function word(t,x,y,col,k=1){[...t].forEach((ch,i)=>FP(ch).forEach(p=>{for(let a=0;a<k;a++)for(let b=0;b<k;b++)Ecol(x+p[0]*k+a,y+i*13*k+p[1]*k+b,col);}));}

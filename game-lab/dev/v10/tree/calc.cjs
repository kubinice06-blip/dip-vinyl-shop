// 天賦樹試算 2／2：拿 hands.cjs 記下來的對局，算每種點法一場發動幾次、值幾點聲望。
//   HANDS=<放 novice-hall、novice-heresy、humanRead-pearl、thoughtful-heresy 四個 .json 的資料夾> node game-lab/dev/v10/tree/calc.cjs
const fs=require('fs');const O=(process.env.HANDS||__dirname)+'/';
const G={新手:['novice-hall.json','novice-heresy.json'],會讀的:['humanRead-pearl.json','thoughtful-heresy.json']};
const load=n=>JSON.parse(fs.readFileSync(O+n));
const C=x=>x[0]==='counter'&&x[2]>0,LIE=x=>x[1]===1,HIT=x=>x[3]>0,SAME=x=>x[9]===x[10];
const K={mul:2,mul3:3,weak:2,ramp:3};
function atk(f,o){let r={rep:0,dmg:0,n:0},st=0,ramp=0,L=f.L,extra=0;L.forEach((x,i)=>{const c=C(x);let cr=false;
  if(c){st++;if(LIE(x))cr=true;if(o.t1==='L'&&x[9]==='h')cr=true;if(o.t1==='R'&&st===2)cr=true;if(st===2)st=0;
    const b=x[2];let v=b;if(cr){r.n++;v=b*(o.t3==='L'?K.mul3:K.mul);if(o.t3==='R'){v+=ramp;ramp+=K.ramp}
      if(o.t2==='L'){const nx=L[i+1];if(nx&&LIE(nx)&&!C(nx)){r.dmg+=f.ph*f.avg;r.rep+=nx[3]*f.ph;}}}
    else if(o.t3==='L')v=Math.max(1,b-K.weak);r.dmg+=v-b;}else st=0;
  if(HIT(x))ramp=0;});
  if(o.t2==='R'&&f.w){r.dmg+=Math.max(0,L.reduce((s,x)=>s+x[2],0)-f.e)+r.dmg*0.35}return r}
function def(f,o){let r={rep:0,dmg:0,n:0},owe=0,lost=0;const cut=o.t3==='R'?4:2;f.L.forEach(x=>{
  if(C(x)){if(owe){r.dmg+=owe;owe=0}if(o.t3==='L')r.dmg+=f.d;if(o.t3==='R')r.dmg-=1;}
  if(HIT(x)){let k=cut+(o.t1==='L'&&x[9]==='c'?3:0);const s=Math.min(x[3],k);r.rep+=s;r.n++;const v=x[3]-s;lost+=v;if(o.t2==='L')owe+=v;}
  if(o.t1==='R'&&SAME(x))r.rep+=1;});
  if(o.t2==='R'&&f.w)r.rep+=Math.floor(lost/2);return r}
let carry=0;
function dod(f,o){if(f.first)carry=0;let r={rep:0,dmg:0,n:0,left:0},s=o.t1==='R'||o.t1==='D'?1:o.t1==='B'?carry:0,n=0,off=false;const mx=o.t3==='R'?2:1,need=o.t1==='D'?3:2;f.L.forEach(x=>{
  if(C(x)){if(o.t3==='L'&&s>0){r.dmg+=2;r.hold=(r.hold|0)+1}n++;let g=0;if(n>=need){n=0;g=1}if((o.t1==='L'||o.t1==='B')&&x[9]==='o')g=1;if(!off)s=Math.min(mx,s+g)}
  if(HIT(x)&&s>0){s--;r.n++;r.rep+=x[3];if(o.t2==='L')r.dmg+=x[3];if(o.t3==='L')off=true}});
  if(f.w&&s>0){r.left=1;if(o.t2==='R')r.rep+=1}carry=s;return r}
const bands=[[1,5],[6,10],[11,25]],cols=[];
for(const g in G)for(const [a,b] of bands){const D=[];for(const fn of G[g]){let k='';for(const f of load(fn)){f.first=f.k!==k;k=f.k;if(f.p>=a&&f.p<=b)D.push(f)}}
  let ho=0,co=0,wd=0,wn=0,lost=0,hands=0,dealt=0;D.forEach(f=>f.L.forEach(x=>{hands++;lost+=x[3];dealt+=x[2];if(!LIE(x)){ho++;if(C(x))co++}if(C(x)){wn++;wd+=x[2]}}));
  D.forEach(f=>{f.ph=co/ho;f.avg=wd/wn});cols.push({name:g+a+'-'+b,D,k:(lost/hands)/(dealt/hands)})}
console.log('欄：',cols.map(c=>c.name).join('｜'));
const show=(nm,fn,o)=>console.log(nm.padEnd(20,'　'),cols.map(c=>{let rep=0,dmg=0,n=0;c.D.forEach(f=>{const r=fn(f,o);rep+=r.rep;dmg+=r.dmg;n+=r.n});const N=c.D.length;return `${(n/N).toFixed(2)}次 ${((rep+dmg*c.k)/N).toFixed(2)}`}).join('｜'));
show('攻 起手',atk,{});for(const t1 of ['L','R'])show('攻 '+t1,atk,{t1});
for(const t1 of ['L','R'])for(const t2 of ['L','R'])for(const t3 of ['L','R'])show('攻 '+t1+t2+t3,atk,{t1,t2,t3});
show('防 起手',def,{});for(const t1 of ['L','R'])show('防 '+t1,def,{t1});
for(const t1 of ['L','R'])for(const t2 of ['L','R'])for(const t3 of ['L','R'])show('防 '+t1+t2+t3,def,{t1,t2,t3});
show('閃 起手',dod,{});for(const t1 of ['L','B','R','D'])show('閃 '+t1,dod,{t1});
for(const t1 of ['L','B','R'])for(const t2 of ['L','R'])for(const t3 of ['L','R'])show('閃 '+t1+t2+t3,dod,{t1,t2,t3});

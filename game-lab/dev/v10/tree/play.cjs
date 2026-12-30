// 天賦樹試算 3／4：同一批開打局面，沒有天賦打一次、有天賦打一次，比打完多留幾點聲望（輸＝0）。
//   GL=<引擎複本> REC=<局面資料夾> node play.cjs <派 h|c|o> <打法> <點法,點法…> ['<數字 JSON，蓋掉 TRK>']
//   打法：nov＝照他說的挑剋他的、hum＝會讀的、tru＝信他也看預覽數字、own＝不管他說什麼一直只出自己那一派（抓無腦打法）
//   點法＝三個字母，每層挑左 L 或右 R，- ＝還沒開。例：LLL,RRR,L--
const E=require(process.env.GL+'/engine.js'),C=require(process.env.GL+'/content.js'),fs=require('fs');
const [,,F,WHO,LIST,KJ]=process.argv,k=KJ?JSON.parse(KJ):{};
const ACE={c:'hall',o:'pearl',h:'heresy'}[F],pol={nov:'novice',hum:'humanRead',tru:'信他也看數字',own:'一直出本派'}[WHO],REC=WHO==='hum'?'hum':'nov';
// 信他也看數字：相信他說的那一種，對每一步看預覽，扣他減被扣最多的那一步；會存東西的多算 bonus 點。一直出本派：不管他說什麼都出自己那一派最大星
const W=+(process.env.W||2);
function trust(d,_,mem){const base=E.policies.novice(d,null,mem,C);if(!base||base.use||base.ace||!d.plan||(d.plan.hint.kind||'one')!=='one')return base;const X=d.plan.hint.attr;let b=null,bv=-1e9;const t=d.p.tr;
 const est=E.estStarsX(d);d.p.hand.forEach((c,i)=>{if(!c)return;for(const a of ['c','o','h']){const act={i,attr:a};if(!E.isLegal(d,act))continue;const r=E.preview(d,act,{attr:X,star:est[X]});if(!r)continue;
  let v=Math.min(r.toE,d.e.hp)-r.toP*1.5+(r.toE>=d.e.hp?6:0);if(t&&a===t.f&&((t.f==='o'&&r.kind==='counter'&&t.s<(t.c==='R'?2:1)&&!t.dead)||(t.f==='c'&&!t.up)))v+=W;if(v>bv+1e-9){bv=v;b=act}}});return b||base}
function ownOnly(d,_,mem){const base=E.policies.novice(d,null,mem,C);if(base&&base.use)return base;let b=null,s=-1;d.p.hand.forEach((c,i)=>{if(!c)return;const act={i,attr:F};if(E.isLegal(d,act)&&E.starOf(c,F)>s){s=E.starOf(c,F);b=act}});return b||base}
const fn=WHO==='tru'?trust:WHO==='own'?ownOnly:E.policies[pol];
const src=(process.env.ALLACE?['hall','pearl','heresy']:[ACE]).flatMap(a=>JSON.parse(fs.readFileSync(process.env.REC+'/'+REC+'-'+a+'.json')).map(x=>Object.assign(x,{k:a+x.k})));
const LIM=+(process.env.LIM||1e9);const recs=src.slice(0,LIM);
function play(json,carry){const d=JSON.parse(json);if(globalThis.TRCFG)E.trInit(d,carry);const mem={};let g=0;
 while(!d.over){if(++g>400)throw new Error('太長');let a=fn(d,null,mem,C);for(let u=0;a&&a.use&&u<2;u++){E.activateApex(d);a=fn(d,null,mem,C)}
  if(d.p.t17&&E.pocketPolicy&&E.pocketPolicy(d,a))a=fn(d,null,mem,C);E.resolveTurn(d,a)}return d}
const B=[[1,5],[6,10],[11,25]],out={};
function run(cfg){globalThis.TRCFG=cfg;const R=B.map(()=>({n:0,hp:0,w:0,h:0,on:0,use:0,save:0,deal:0,own:0,full:0}));let prev='',c=null;
 for(const r of recs){if(r.k!==prev)c=null;prev=r.k;const d=play(r.d,c),b=B.findIndex(([x,y])=>r.p>=x&&r.p<=y);c=cfg?E.trCarry(d):null;if(b<0)continue;const T=R[b];T.n++;T.w+=d.over.win?1:0;T.hp+=d.over.win?Math.min(d.p.max||99,Math.max(0,d.p.hp)+(cfg?E.trWinHeal(d):0)):0;T.h+=d.log.length;
  if(d.p.tr){const q=d.p.tr.cnt;T.on+=q.on;T.use+=q.use;T.save+=q.save;T.deal+=q.deal;T.own+=q.own}else T.own+=d.log.filter(l=>l.pAttr===F).length}return R}
const base=run(null);
console.log(`【${{c:'經典',o:'冷門',h:'硬蕊'}[F]}流・${pol}】沒有天賦：`+base.map((T,i)=>`第${B[i].join('-')}位 ${T.n}場 贏${(T.w/T.n*100).toFixed(0)}% 剩${(T.hp/T.n).toFixed(1)} ${(T.h/T.n).toFixed(1)}手 出本派${(T.own/T.n).toFixed(2)}`).join('｜'));
for(const s of LIST.split(',')){const [a,b,c]=s.split('').map(x=>x==='-'?'':x);const R=run({f:F,a,b,c,k});
 console.log(s.padEnd(4)+R.map((T,i)=>`多留${((T.hp/T.n)-(base[i].hp/base[i].n)).toFixed(2).padStart(5)} 贏${((T.w/T.n-base[i].w/base[i].n)*100).toFixed(0).padStart(3)}點 發動${(T.on/T.n).toFixed(2)} 用到${(T.use/T.n).toFixed(2)} 擋${(T.save/T.n).toFixed(1)} 多扣${(T.deal/T.n).toFixed(1)} 出本派${(T.own/T.n).toFixed(2)}`).join('｜'))}

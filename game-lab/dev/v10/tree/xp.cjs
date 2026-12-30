// 各自修煉試算 1／2：一趟裡每一派的唱片出了幾次、剋中幾次。
//   GL=<引擎複本> XP_OUT=<資料夾>/h-base.json TREE='{"f":"h","a":"","b":"","c":""}' node --require ./xp.cjs <複本>/sim.mjs --n 32 --mode runs --flows smart --policies novice --ace heresy --cap 30 --patch '{"trial":{"guestHpSteps":[[1,5]]}}'
//   六個檔：h、c、o 各 -base（只有一直有）與 -full（硬蕊 LRL、經典 LRR、冷門 LLR；n 20）
const E=require(process.env.GL+'/engine.js'),fs=require('fs'),R={},s0=E.finishFight;
E.finishFight=function(run,C,d){const D=d||run.duel;if(D&&D.over&&run.prologue!=='pending'&&!D.__c){try{Object.defineProperty(D,'__c',{value:1,enumerable:false})}catch(e){}
 const k=run.seedKey+'#'+run.runNo,r=R[k]||(R[k]={k,f:0,w:0,p:{c:0,o:0,h:0},x:{c:0,o:0,h:0},t:{c:0,o:0,h:0}});r.f++;r.w+=D.over.win?1:0;r.pos=run.pos;
 for(const l of D.log||[]){if(!r.p.hasOwnProperty(l.pAttr))continue;r.p[l.pAttr]++;if(l.kind==='counter')r.x[l.pAttr]++;if(l.kind==='tie'||l.kind==='clash')r.t[l.pAttr]++}}
 return s0(run,C,d)};
process.on('exit',()=>fs.writeFileSync(process.env.XP_OUT,JSON.stringify(Object.values(R))));

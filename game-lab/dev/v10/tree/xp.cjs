// 技能點試算 1／2：一趟裡每一派的唱片出了幾次、剋中幾次。
//   GL=<引擎複本> XP_OUT=<資料夾>/h-base.json TREE='h:0000-00-' node --require ./xp.cjs <複本>/sim.mjs --n 24 --mode runs --flows smart --policies novice --ace heresy --cap 30 --patch '{"trial":{"guestHpSteps":[[1,5]]}}'
//   九個檔：h、c、o 各 -base（什麼都沒點，n 24）、-mid（點了 5 點，n 12）客人加 5，-full（整棵點滿，n 12）客人加 8
const E=require(process.env.GL+'/engine.js'),fs=require('fs'),R={},s0=E.finishFight;
E.finishFight=function(run,C,d){const D=d||run.duel;if(D&&D.over&&run.prologue!=='pending'&&!D.__c){try{Object.defineProperty(D,'__c',{value:1,enumerable:false})}catch(e){}
 const k=run.seedKey+'#'+run.runNo,r=R[k]||(R[k]={k,f:0,w:0,p:{c:0,o:0,h:0},x:{c:0,o:0,h:0},t:{c:0,o:0,h:0}});r.f++;r.w+=D.over.win?1:0;r.pos=run.pos;
 for(const l of D.log||[]){if(!r.p.hasOwnProperty(l.pAttr))continue;r.p[l.pAttr]++;if(l.kind==='counter')r.x[l.pAttr]++;if(l.kind==='tie'||l.kind==='clash')r.t[l.pAttr]++}}
 return s0(run,C,d)};
process.on('exit',()=>fs.writeFileSync(process.env.XP_OUT,JSON.stringify(Object.values(R))));

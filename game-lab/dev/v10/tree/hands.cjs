// 天賦樹試算 1／2：把 sim 真的打的每一場、每一手記成 JSON（說明見 ../TREE.md「怎麼算的」）。只讀，不改遊戲。
//   HOOK_OUT=<輸出.json> node -r ./game-lab/dev/v10/tree/hands.cjs game-lab/sim.mjs --n 13 --mode runs --flows smart --policies novice --ace hall --cap 25
const E=require(require('path').join(__dirname,'../../../engine.js'));
const fs=require('fs');const F=[];let cur=null;
const s0=E.startFight;E.startFight=function(run,C,o){const f=s0(run,C,o);if(f&&f.duel)cur={d:f.duel,run,pos:run.pos,hp0:f.duel.p.hp,mx:f.duel.p.max,eh0:f.duel.e.hp,atk:f.duel.p.atk|0,def:f.duel.p.def|0};return f};
const f0=E.finishFight;E.finishFight=function(run,C){
 try{ if(cur&&cur.run===run&&cur.d.over){const st=cur.d;
  F.push({p:cur.pos,h:cur.hp0,m:cur.mx,e:cur.eh0,a:cur.atk,d:cur.def,w:st.p.hp>0?1:0,k:run.seedKey+'#'+run.runNo,L:(st.log||[]).map(x=>{const k=x.hk||'one';const lie=k==='one'?x.eAttr!==x.hint:k==='half'?x.eAttr===x.not:false;return [x.kind,lie?1:0,x.toE,x.toP,x.pStar,x.eStar,x.pHp,x.eHp,x.blocked?(x.by||""):"",x.pAttr,x.eAttr]})});cur=null} }catch(e){if(!global._e){global._e=1;console.error('hook',e.message)}}
 return f0(run,C)};
process.on('exit',()=>{fs.writeFileSync(process.env.HOOK_OUT,JSON.stringify(F))});

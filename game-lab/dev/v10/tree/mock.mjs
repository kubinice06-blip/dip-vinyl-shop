// 天賦樹草圖：在遊戲的樂歷頁上換成新樣子，拍四張（硬蕊流、經典流、冷門流、共用）。OUT=<資料夾> LAB_BASE=http://localhost:8910 node game-lab/dev/v10/tree/mock.mjs
import { launch, newPage, openTitle, sleep, Q } from '../../../tests/e2e-lib.mjs';
const O=(process.env.OUT||'.')+'/';
const T={
 h:{nm:'硬蕊流',col:'#c11628',root:['出硬蕊剋中就爆音','那一手扣兩倍'],ic:'loud',tiers:[
  [['破音','你的硬蕊多 1 星'],['連播','剋中之後，下一手出硬蕊多 2 星']],
  [['嚇住','爆音之後，他下一手不敢唬你'],['餘音','扣過頭的，下一位先扣']],
  [['全開','爆音改扣三倍','出別的，剋中少扣 2'],['漸強','每爆音一次，下一次爆音再多扣 3','被他扣到就重來']]],pick:[1,1,0]},
 c:{nm:'經典流',col:'#1f5fae',root:['出過一次經典','這場每次被扣，少扣 3'],ic:'wall',tiers:[
  [['耐聽','出經典剋中，下一手被扣再少 3'],['和聲','每場第一次出經典平手，補 3 聲望']],
  [['回授','被扣多少，下一次出經典剋中就多扣他多少'],['再版','最後一手出經典打贏，這場被扣的補回一半']],
  [['重低音','出經典剋中，多扣你底氣的兩倍','每次被扣，只少扣 2'],['長銷','每次被扣，改成少扣 5','出別的，剋中少扣 1']]],pick:[1,0,1]},
 o:{nm:'冷門流',col:'#6a3fa0',root:['出冷門剋中，存一次','下次他扣你，不算'],ic:'what',tiers:[
  [['沒聽過','沒用掉的，留到下一位'],['前奏','每場第一次出冷門，他扣你不算']],
  [['撲空','不算的那一下，換他扣'],['全身而退','打贏還沒用掉，補 2 聲望']],
  [['壓箱寶','還沒用掉時，冷門多 2 星','用掉之後，這場不再存'],['留兩張','一次存兩次','出別的，剋中少扣 1']]],pick:[0,0,1]},
};
// 三個小圖（跟遊戲道具同一種畫法：一格一塊）：喇叭開很大聲、裱框的唱片、問號封套
const IC={
 loud:['...........x..','.....x..x...x.','....xx...x...x','.xxxxx.x..x..x','.xxxxx..x.x..x','.xxxxx..x.x..x','.xxxxx..x.x..x','.xxxxx.x..x..x','....xx...x...x','.....x..x...x.','...........x..'],
 wall:['xxxxxxxxxxxxxx','x............x','x....xxxx....x','x...xxxxxx...x','x..xxx..xxx..x','x..xx.xx.xx..x','x..xxx..xxx..x','x...xxxxxx...x','x....xxxx....x','x............x','xxxxxxxxxxxxxx'],
 what:['.xxxxxxxxxxxx.','.x..........x.','.x...xxxx...x.','.x..x....x..x.','.x.......x..x.','.x.....xx...x.','.x....x.....x.','.x..........x.','.x....x.....x.','.x..........x.','.xxxxxxxxxxxx.']};
const icon=(k,c,u)=>{const g=IC[k];let r='';g.forEach((l,y)=>[...l].forEach((q,x)=>{if(q==='x')r+=`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`}));return `<svg class="tr-ic" width="${14*u}" height="${11*u}" viewBox="0 0 14 11" shape-rendering="crispEdges" fill="${c}">${r}</svg>`};
const LV=[2,5,8];
const CSS=`
.lb-page.career .cx-tabs button{min-height:40px}
.tr{font-family:var(--zh);padding:10px 12px 14px;letter-spacing:.02em}
.tr-sw{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--ink)}
.tr-sw div{display:flex;align-items:center;justify-content:center;padding:9px 0;border-left:1px solid var(--ink)}
.tr-sw div:first-child{border-left:0}
.tr-sw b{font-size:17px;line-height:1.3}
.tr-sw .on b{color:#fff}
.tr-root{margin:16px 3px 0;padding:10px 12px 11px;color:#fff;box-shadow:0 0 0 1px #fff,0 0 0 3px currentColor;display:flex;align-items:center;gap:13px}
.tr-root .tr-ic{flex:none}
.tr-root p{margin:0;font-size:15px;line-height:1.45;color:#fff}.tr-root p:first-child{font-size:17px;font-weight:700}
.tr-lk{position:relative;height:30px}
.tr-lk i{position:absolute;background:var(--ink)}
.tr-lk .a{left:calc(50% - 1px);top:0;width:2px;height:16px}
.tr-lk .b{left:25%;top:15px;height:2px;width:50%}
.tr-lk .c{left:calc(25% - 1px);top:15px;width:2px;height:15px}.tr-lk .d{left:calc(75% - 1px);top:15px;width:2px;height:15px}
.tr-lk .off{background:#bbb}
.tr-lk em{position:absolute;left:50%;top:7px;transform:translateX(-50%);font-style:normal;font-size:12px;font-weight:700;background:#fff;padding:0 6px;line-height:18px;color:#555;white-space:nowrap}
.tr-t{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:stretch}
.tr-n{border:2px solid var(--ink);padding:7px 9px 8px;background:#fff;min-height:70px;position:relative;text-align:left}
.tr-n b{display:block;font-size:16px;line-height:1.25}
.tr-n p{margin:2px 0 0;font-size:13px;line-height:1.4;color:#333}
.tr-n p.pay{color:#c25700;font-weight:700}
.tr-n.on{background:var(--k);border-color:var(--k);color:#fff}.tr-n.on p{color:#fff}.tr-n.on p.pay{color:#ffd9a8}
.tr-n.cap{outline:1px solid var(--ink);outline-offset:2px}.tr-n.on.cap{outline-color:var(--k)}
.tr-j{position:relative;height:14px}.tr-j i{position:absolute;background:var(--ink)}
.tr-j .c{left:calc(25% - 1px);top:0;width:2px;height:13px}.tr-j .d{left:calc(75% - 1px);top:0;width:2px;height:13px}.tr-j .b{left:25%;top:12px;height:2px;width:50%}
.tr-foot{margin:14px 0 0;font-size:12px;color:#555;text-align:center}
.sh-r{margin-top:14px}.sh-h{display:flex;align-items:baseline;gap:8px;margin-bottom:5px}.sh-h b{font-size:16px}.sh-h small{font-size:12px;color:#666}
.sh-c{display:grid;gap:8px}.sh-c.n3{grid-template-columns:repeat(3,1fr)}.sh-c.n2{grid-template-columns:repeat(2,1fr)}
.sh-c .tr-n{min-height:62px}.sh-c .tr-n p{font-size:12.5px}
.sh-c.lock .tr-n{border:2px dashed #aaa;color:#888}.sh-c.lock .tr-n p{color:#888}
.sh-fav{border:2px solid var(--ink);padding:8px 10px}.sh-fav .r{display:flex;align-items:baseline;gap:8px}.sh-fav b{font-size:20px;flex:1}.sh-fav small{font-size:12px;color:#666}
`;
const sw=k=>'<div class="tr-sw">'+['h','c','o'].map(x=>`<div class="${x===k?'on':''}" style="${x===k?'background:'+T[x].col:''}"><b style="${x===k?'':'color:'+T[x].col}">${T[x].nm}</b></div>`).join('')+`<div class="${k==='shop'?'on':''}" style="${k==='shop'?'background:#111':''}"><b>共用</b></div></div>`;
const tree=k=>{const X=T[k];return `<div class="tr" style="--k:${X.col}">${sw(k)}<div class="tr-root" style="background:${X.col};color:${X.col}">${icon(X.ic,'#fff',3)}<div>${X.root.map(p=>`<p>${p}</p>`).join('')}</div></div>`+
 X.tiers.map((t,i)=>`<div class="${i?'tr-j':''}">${i?'<i class="c"></i><i class="d"></i><i class="b"></i>':''}</div><div class="tr-lk"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><em>第${'一二三'[i]}層・樂歷 Lv ${LV[i]}</em></div><div class="tr-t">${t.map((n,j)=>`<div class="tr-n${X.pick[i]===j?' on':''}${i===2?' cap':''}"><b>${n[0]}</b><p>${n[1]}</p>${n[2]?`<p class="pay">${n[2]}</p>`:''}</div>`).join('')}</div>`).join('')+'<p class="tr-foot">點一格就換，下一趟開局才算</p></div>'};
const cell=(n,p,on)=>`<div class="tr-n${on?' on':''}"><b>${n}</b><p>${p}</p></div>`;
const shop=()=>`<div class="tr" style="--k:#111">${sw('shop')}
<div class="sh-r"><div class="sh-h"><b>本命</b><small>挑一箱愛聽的・樂歷 Lv 3</small></div><div class="sh-fav"><div class="r"><b>爵士</b><small>擁有 6 張</small><span style="font-weight:700;font-size:14px">換 ›</span></div><span class="tl-mix"><i class="c" style="flex:701"></i><i class="o" style="flex:239"></i><i class="h" style="flex:46"></i></span></div></div>
<div class="sh-r"><div class="sh-h"><b>怎麼找</b><small>挑一個・樂歷 Lv 3</small></div><div class="sh-c n3">${cell('老闆幫你留','櫃檯多 2 張本命')}${cell('多看一張','打贏多 1 張可以挑',1)}${cell('盲選有底','一包一定是本命')}</div></div>
<div class="sh-r"><div class="sh-h"><b>隨身</b><small>挑一個・樂歷 Lv 4</small></div><div class="sh-c n2">${cell('預支','開局多帶 $1,500',1)}${cell('換一批','配件每輪可以整排換一次')}</div></div>
<div class="sh-r"><div class="sh-h"><b>安全網</b><small>樂歷 Lv 20</small></div><div class="sh-c lock">${cell('備用說情','輸了可以多回店裡準備一次')}</div></div><p class="tr-foot">點一格就換，下一趟開局才算</p></div>`;
const b=await launch();
const {page}=await newPage(b,393,671,{v9:'1',v16:'1',v17:'1',hints:'0',dpr:3});
await openTitle(page,Q('&fast=1'));
await page.evaluate(()=>{const E=window.DipLabEngine,Cn=window.DipLabContent,lv=9;const career={key:'x',xp:E.careerXpAt(Cn,lv)+300,spent:{},off:false,prof:{hall:0,pearl:0,heresy:0},tree:{hall:{},pearl:{},heresy:{}},drawn:[2,3,4,5,6,7,8,9],banked:true,lastGain:null};
 const s={v:8,seen:{night:true,apexPick:true,unlockHint:true,aceSwap:true,talMoved:true},learned:{},settings:{fastAnim:false,sound:false,autoNext:true},player:null,run:null,runs:[{seedKey:'20261101',runNo:1,ace:'heresy',result:'dead',reached:12,bestStreak:2,taken:1,wins:11,level:4,checkpoints:[]}],best:{far:12,checkpoints:[],bestStreak:5},shelf:{},relics:[],tutorialDone:true,prologueDone:true,lastAce:'heresy',lastBargain:null,career};
 for(const t of ['heresy','pearl','hall']) s.shelf[Cn.aces[t]]={at:'e2e#1',seen:true,own:true,src:'start'};localStorage.setItem('dipGameLab_v1',JSON.stringify(s));});
await page.reload(); await sleep(2000);
await page.evaluate(()=>{const e=[...document.querySelectorAll('button,[data-a]')].filter(e=>/樂歷/.test(e.textContent)).pop();e&&e.click()});
await page.waitForSelector('.lb-page .cx-page');
await page.addStyleTag({content:CSS});
for(const [k,html] of [['h',tree('h')],['c',tree('c')],['o',tree('o')],['shop',shop()]]){
  const r=await page.evaluate(([html])=>{const p=document.querySelector('.lb-page');const tb=p.querySelector('.cx-tabs');tb.innerHTML='<button type="button" class="key on">天賦</button><button type="button" class="key">每一級開什麼</button>';p.querySelector('.lb-top .tt').textContent='樂歷 Lv 9';const s=p.querySelector('.lb-scroll');s.innerHTML=html;s.scrollTop=0;
    let small=99;s.querySelectorAll('*').forEach(e=>{if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))small=Math.min(small,parseFloat(getComputedStyle(e).fontSize))});return [s.scrollHeight,s.clientHeight,small]},[html]);
  console.log(k,r); await sleep(150); await page.screenshot({path:O+'tree-'+k+'.png'});
}
await b.close();

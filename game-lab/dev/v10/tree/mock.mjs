// 天賦樹草圖：在遊戲的樂歷頁上換成新樣子，拍四張（攻、防、閃、店）。OUT=<資料夾> LAB_BASE=http://localhost:8910 node game-lab/dev/v10/tree/mock.mjs
import { launch, newPage, openTitle, sleep, Q } from '../../../tests/e2e-lib.mjs';
const O=(process.env.OUT||'.')+'/';
const T={
 atk:{ch:'攻',nm:'硬蕊流',col:'#c11628',root:['看穿他就爆擊','那一手扣兩倍'],tiers:[
  [['破音','出硬蕊剋中，也算爆擊'],['連播','連剋兩手，第二手也爆擊']],
  [['嚇住','爆擊之後，他下一手不敢唬你'],['餘音','扣過頭的份，下一位開場就先扣']],
  [['全開','爆擊改扣三倍','沒爆擊的剋中少扣 2'],['漸強','每爆擊一次，下一次爆擊再多扣 3','被他扣到就重來']]],pick:[0,1,0]},
 def:{ch:'防',nm:'經典流',col:'#1f5fae',root:['開局聲望多 3','每次被扣，少扣 2'],tiers:[
  [['耐聽','出經典那一手被扣，再少扣 3'],['和聲','平手那一手，補 1 聲望']],
  [['回授','被扣多少，下一次剋中就多扣他多少'],['再版','打贏時，這場被扣的補回一半']],
  [['重低音','剋中時，底氣也加進去','開局不多那 3 聲望'],['長銷','每次被扣，改成少扣 4','你剋中也少扣 1']]],pick:[1,1,1]},
 dod:{ch:'閃',nm:'冷門流',col:'#6a3fa0',root:['剋中他兩次，存一次閃避','下次他扣你，整下閃掉'],tiers:[
  [['沒聽過','出冷門剋中直接存一次，沒用掉留到下一位'],['前奏','每場一開始就有一次']],
  [['撲空','閃掉那一下，換他自己扣'],['全身而退','打贏時閃避還留著，補 1 聲望']],
  [['壓箱寶','閃避還留著，剋中多扣 2','閃掉之後，這場不再存'],['留兩張','最多存兩次','開局聲望少 2']]],pick:[1,1,0]},
};
const LV=[2,5,8];
const CSS=`
.lb-page.career .cx-tabs button{min-height:40px}
.tr{font-family:var(--zh);padding:10px 12px 14px;letter-spacing:.02em}
.tr-sw{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--ink)}
.tr-sw div{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:4px 0 5px;border-left:1px solid var(--ink)}
.tr-sw div:first-child{border-left:0}
.tr-sw b{font-size:21px;line-height:1.2}.tr-sw small{font-size:12px;line-height:1.3;color:#555}
.tr-sw .on{color:#fff}.tr-sw .on small{color:#fff}
.tr-root{margin:14px auto 0;width:78%;padding:8px 10px 9px;color:#fff;text-align:center;box-shadow:0 0 0 1px #fff,0 0 0 3px currentColor}
.tr-root p{margin:0;font-size:16px;line-height:1.4;font-weight:700;color:#fff}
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
const sw=k=>'<div class="tr-sw">'+['atk','def','dod'].map(x=>`<div class="${x===k?'on':''}" style="${x===k?'background:'+T[x].col:''}"><b style="${x===k?'':'color:'+T[x].col}">${T[x].ch}</b><small>${T[x].nm}</small></div>`).join('')+`<div class="${k==='shop'?'on':''}" style="${k==='shop'?'background:#111':''}"><b>店</b><small>共用</small></div></div>`;
const tree=k=>{const X=T[k];return `<div class="tr" style="--k:${X.col}">${sw(k)}<div class="tr-root" style="background:${X.col};color:${X.col}">${X.root.map(p=>`<p>${p}</p>`).join('')}</div>`+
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
for(const [k,html] of [['atk',tree('atk')],['def',tree('def')],['dod',tree('dod')],['shop',shop()]]){
  const r=await page.evaluate(([html])=>{const p=document.querySelector('.lb-page');const tb=p.querySelector('.cx-tabs');tb.innerHTML='<button type="button" class="key on">天賦</button><button type="button" class="key">每一級開什麼</button>';p.querySelector('.lb-top .tt').textContent='樂歷 Lv 9';const s=p.querySelector('.lb-scroll');s.innerHTML=html;s.scrollTop=0;
    let small=99;s.querySelectorAll('*').forEach(e=>{if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))small=Math.min(small,parseFloat(getComputedStyle(e).fontSize))});return [s.scrollHeight,s.clientHeight,small]},[html]);
  console.log(k,r); await sleep(150); await page.screenshot({path:O+'tree-'+k+'.png'});
}
await b.close();

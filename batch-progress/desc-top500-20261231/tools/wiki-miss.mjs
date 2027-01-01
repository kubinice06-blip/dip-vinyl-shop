// 補抓：標題對不上的用搜尋找（英文；中日專輯找中文、日文維基）。node wiki-miss.mjs
import fs from 'node:fs';
const D='batch-progress/desc-top500-20261231/',F=D+'work/wiki.json',src=fs.readFileSync(D+'tools/prep.mjs','utf8');
const pick=n=>src.match(new RegExp(`const ${n}=.*`))[0];const {strip,body,nz}=new Function(pick('strip')+pick('nz').replace(/,z=.*/,';')+pick('body')+';return{strip,body,nz}')();
const C=JSON.parse(fs.readFileSync(D+'cards.json')).filter(x=>x.n>50),z=ms=>new Promise(r=>setTimeout(r,ms));
for(const x of C){const W=JSON.parse(fs.readFileSync(F));if(W[x.n])continue;const cjk=/[぀-ヿ㐀-鿿]/.test(x.a+x.b)||x.n>470;
 for(const L of cjk?(/[぀-ヿ]|聖子|明菜|桃子|稲垣|Wink|OK ROCK|Casiopea/.test(x.a+x.b)?['ja','en']:['zh','ja','en']):['en']){
  let j;for(let k=0;k<5;k++){const r=await fetch(`https://${L}.wikipedia.org/w/api.php?`+new URLSearchParams({action:'query',format:'json',formatversion:'2',maxlag:'5',generator:'search',gsrsearch:`${x.a.replace(/[^\p{L}\p{N} ]/gu,' ')} ${x.b.replace(/[^\p{L}\p{N} ]/gu,' ')}${L==='en'?' album':''}`,gsrlimit:'5',prop:'revisions',rvprop:'content',rvslots:'main'}),{headers:{'User-Agent':'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)'}}).catch(()=>null);if(r?.status===200){j=await r.json();if(!j.error)break;j=null}await z(6000*(k+1))}
  const P=(j?.query?.pages||[]).filter(p=>p.revisions).sort((a,b)=>a.index-b.index).map(p=>({t:p.title,r:p.revisions[0].slots.main.content}));
  const tb=nz(x.b),hit=P.find(p=>{const t=nz(p.t.replace(/[（(].*$/,''));return /infobox[ _](?:album|專輯)|專輯資訊|Infobox Album/i.test(p.r.slice(0,4000))&&(t===tb||t.includes(tb)||tb.includes(t))&&nz(x.a).split(' ').some(w=>w.length>(/[㐀-鿿]/.test(w)?1:2)&&nz(p.r.slice(0,4000)).includes(w)||x.a.length<7)});
  if(hit){W[x.n]={t:`${L}:${hit.t}`,x:body(strip(hit.r))};fs.writeFileSync(F,JSON.stringify(W));console.log('✓',x.n,x.a,x.b,'=>',L,hit.t,W[x.n].x.length);break}else console.log('·',x.n,x.a,x.b,L,P.map(p=>p.t).join(' / '));await z(900)}
 await z(900)}
console.log('完')

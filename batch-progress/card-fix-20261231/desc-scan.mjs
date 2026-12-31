// 改年份的卡：簡介裡還寫著舊年份或「隔年」之類的句子
import fs from 'node:fs';
const D='batch-progress/card-fix-20261231/',Y=JSON.parse(fs.readFileSync(D+'years.json'));
const key=x=>`${x.artist}|${x.album}`.toLowerCase(),ks=Y.flatMap(x=>['desc2:'+key(x),'desc4:'+key(x)]),V={};
for(let i=0;i<ks.length;i+=90){const j=await(await fetch('https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:ks.slice(i,i+90)})})).json();Object.assign(V,j.result.values)}
const o={};for(const x of Y){const t=V['desc2:'+key(x)]||V['desc4:'+key(x)];const d=t?JSON.parse(t).desc:'';o[key(x)]=d;const S=d.split(/(?<=。)/).filter(s=>s.includes(String(x.from))||/隔年|前一年|兩年後|同年|那年/.test(s)||(/(19|20)\d\d/.test(s)&&!s.includes(String(x.to))&&/發行|推出|出版|專輯/.test(s)));if(S.length)console.log(`${x.artist}《${x.album}》${x.from}→${x.to}｜${S.join('／')}`);if(!d)console.log('沒簡介',key(x))}
fs.writeFileSync(D+'desc-now.json',JSON.stringify(o));

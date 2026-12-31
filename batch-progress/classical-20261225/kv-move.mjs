// 舊名底下的 KV：備份 → 搬到新名（改掛名只搬 mapgenre；同人合併全搬）。--write 才寫；--delete-old 合併上線後才跑
import fs from 'node:fs';
const D='batch-progress/classical-20261225/work/',A='3a23f905e8f31d91c85050f2ed304321',N='5f65e74b17d644b68a3f542b08a5c105';
const B=`https://api.cloudflare.com/client/v4/accounts/${A}/storage/kv/namespaces/${N}/bulk/`,H={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
const P=['desc','desc1','desc2','desc3','desc4','rating','rating2','rating3','rating4','mapgenre','mapgenre1','mapgenre2','mapgenre3','cover','cover2','cover3','cover4','cover5','cover6','bc1','bc2'];
const k=(a,b)=>`${a.toLowerCase()}|${b.toLowerCase()}`;
const map=JSON.parse(fs.readFileSync(D+'catalog-map.json')),drop=JSON.parse(fs.readFileSync(D.replace('work/','')+'removed-seed-rows.json'));
const cards=new Set(JSON.parse(fs.readFileSync(D.replace('work/','')+'cards.json')).map(c=>k(c.artist,c.album)));
const old=[...map.map(m=>k(m.oldArtist,m.oldAlbum||m.album)),...drop.map(d=>k(d.row[0],d.row[1]))];
export async function read(keys){const o={};for(let i=0;i<keys.length;i+=100){const j=await(await fetch(B+'get',{method:'POST',headers:H,body:JSON.stringify({keys:keys.slice(i,i+100)})})).json();if(!j.success)throw new Error(JSON.stringify(j.errors));for(const[a,b]of Object.entries(j.result.values))if(b!=null)o[a]=typeof b==='string'?b:JSON.stringify(b)}return o}
const put=async rows=>{const j=await(await fetch(B.replace('/bulk/','/bulk'),{method:'PUT',headers:H,body:JSON.stringify(rows)})).json();console.log('寫入',rows.length,j.success,JSON.stringify(j.errors))};
const f=D+'kv-backup.json';
if(process.argv.includes('--delete-old')){const b=JSON.parse(fs.readFileSync(f)),live=new Set(JSON.parse(fs.readFileSync('seed_cards.json')).map(r=>k(r[0],r[1])));
 const del=Object.keys(b).filter(x=>!live.has(x.slice(x.indexOf(':')+1)));console.log('刪',del.length,'保留',Object.keys(b).length-del.length);
 if(process.argv.includes('--write')){const j=await(await fetch(B+'delete',{method:'POST',headers:H,body:JSON.stringify(del)})).json();console.log(j.success,JSON.stringify(j.errors))}process.exit()}
const got=await read([...new Set(old)].flatMap(x=>P.map(p=>p+':'+x)));
if(!fs.existsSync(f))fs.writeFileSync(f,JSON.stringify(got,null,1)+'\n');
const n={};for(const x in got){const p=x.split(':')[0];n[p]=(n[p]||0)+1}console.log('舊鍵',Object.keys(got).length,n);
const rows=[];for(const m of map){const o=k(m.oldArtist,m.oldAlbum||m.album),w=k(m.newArtist,m.newAlbum||m.album);if(o===w)continue;for(const p of cards.has(w)?['mapgenre3']:P)if(got[p+':'+o])rows.push({key:p+':'+w,value:got[p+':'+o]})}
const cur=await read(rows.map(r=>r.key));const todo=rows.filter(r=>cur[r.key]!==r.value&&!cur[r.key]);console.log('要搬',rows.length,'新鍵已有',Object.keys(cur).length,'實寫',todo.length);
if(process.argv.includes('--write')&&todo.length)await put(todo);

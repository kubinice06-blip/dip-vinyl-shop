import fs from 'node:fs';import{execSync}from'node:child_process';
const tk=JSON.parse(execSync('curl -s -X POST -d grant_type=client_credentials https://accounts.spotify.com/api/token',{encoding:'utf8'})).access_token;
const F='links.json',out=JSON.parse(fs.readFileSync(F));
for(const l of fs.readFileSync('renames.tsv','utf8').trim().split('\n')){const[o,n,,y,q]=l.split('\t');if(out[o]?.sp?.length)continue;
 const r=await fetch('https://api.spotify.com/v1/search?type=album&limit=5&market=TW&q='+encodeURIComponent(q),{headers:{Authorization:'Bearer '+tk}});if(!r.ok){console.log(r.status,r.headers.get('retry-after'));break}
 out[o].sp=((await r.json()).albums?.items||[]).filter(Boolean).map(x=>({id:x.id,name:x.name,artists:x.artists.map(z=>z.name).join(', '),date:x.release_date,n:x.total_tracks,img:x.images[0]?.url}));
 console.log('■',n,y);for(const x of out[o].sp)console.log('  ',x.id,x.date,x.n,x.name.slice(0,70),'|',x.artists.slice(0,80));fs.writeFileSync(F,JSON.stringify(out,null,1));await new Promise(s=>setTimeout(s,300))}

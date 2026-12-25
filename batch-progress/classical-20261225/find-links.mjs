import fs from 'node:fs';
const UA='dip-vinyl-shop/1.0 ( https://github.com/kubinice06-blip/dip-vinyl-shop )',sl=ms=>new Promise(r=>setTimeout(r,ms));
const tk=(await(await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:'Basic '+btoa('dummy:dummy')},body:'grant_type=client_credentials'})).json()).access_token;
const out={};const only=process.argv[2];
for(const l of fs.readFileSync('renames.tsv','utf8').trim().split('\n')){const[o,n,,y,q]=l.split('\t');if(only&&!o.includes(only))continue;
 const s=await(await fetch('https://api.spotify.com/v1/search?type=album&limit=4&market=TW&q='+encodeURIComponent(q),{headers:{Authorization:'Bearer '+tk}})).json();
 const a=await fetch('https://itunes.apple.com/search?entity=album&limit=4&country=US&term='+encodeURIComponent(q.normalize('NFD').replace(/[\u0300-\u036f]/g,'')),{headers:{'User-Agent':UA}}).then(r=>r.json()).catch(()=>({results:[]}));
 out[o]={sp:(s.albums?.items||[]).map(x=>({id:x.id,name:x.name,artists:x.artists.map(z=>z.name).join(', '),date:x.release_date,n:x.total_tracks,img:x.images[0]?.url})),ap:a.results.map(x=>({id:x.collectionId,name:x.collectionName,artist:x.artistName,date:x.releaseDate?.slice(0,10),n:x.trackCount,img:x.artworkUrl100,c:x.copyright}))};
 console.log('■',n,y);for(const x of out[o].sp)console.log('  SP',x.id,x.date,x.n,x.name.slice(0,80),'|',x.artists.slice(0,90));for(const x of out[o].ap)console.log('  AP',x.id,x.date,x.n,x.name.slice(0,80),'|',x.artist.slice(0,70),'|',(x.c||'').slice(0,50));
 await sl(1200)}
if(!only)fs.writeFileSync('links.json',JSON.stringify(out,null,1));

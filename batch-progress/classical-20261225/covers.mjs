import fs from 'node:fs';import{execSync}from'node:child_process';
const c=JSON.parse(fs.readFileSync('cards.json')),pr=JSON.parse(fs.readFileSync('composer-cards-probe.json')),D=process.argv[2];
const tk=JSON.parse(execSync('curl -s -X POST -d grant_type=client_credentials https://accounts.spotify.com/api/token',{encoding:'utf8'})).access_token;
const im={};for(const x of c.filter(x=>x.spotify)){const j=JSON.parse(execSync(`curl -s -H "Authorization: Bearer ${tk}" https://api.spotify.com/v1/albums/${x.spotify}?market=TW`,{encoding:'utf8',maxBuffer:3e7}));im[x.spotify]=j;x.spotifyImg=j.images?.[0]?.url;x.spotifyDate=j.release_date;x.spotifyLabel=j.label;x.copyright=(j.copyrights||[]).map(z=>z.text).join(' / ').slice(0,120)}
for(const x of c){const p=pr.find(o=>o.row[0]===x.oldArtist&&o.row[1]===x.oldAlbum);x.catalogCover=p?.cat.coverUrl||'https://coverartarchive.org/release-group/ddc005e6-3a15-443c-a218-04245e0abe3b/front-500'}
fs.writeFileSync('cards.json',JSON.stringify(c,null,1));
let u='';for(const x of c){if(x.spotifyImg)u+=`url=${x.spotifyImg}\noutput=${D}/${x.i}s.jpg\n`;u+=`url=${x.catalogCover.replace('is1-ssl.','is1-ssl.')}\noutput=${D}/${x.i}c.jpg\n`}
fs.writeFileSync(D+'/list.txt',u);

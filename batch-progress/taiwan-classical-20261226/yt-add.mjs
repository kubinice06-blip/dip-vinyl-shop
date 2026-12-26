// 兩張 Apple 沒有的卡：主線核對過的 YouTube Music 官方整張專輯，手動加進試聽索引的來源檔
import fs from 'node:fs';
const Y='batch-progress/media-gaps-20261223/',inv=JSON.parse(fs.readFileSync(Y+'inventory.json')),F=Y+'yt-resolve.jsonl',V=Y+'yt-verdicts.json',v=JSON.parse(fs.readFileSync(V)),at=new Date().toISOString();
for(const x of [{album:'蕭泰然作品精選集',list:'OLAK5uy_mhWXyM5gf2PT0fcfnpD3Z5cLHZEuGIrmE',id:'C7bVO6t7nLQ',t:'1947 序曲',d:1222},{album:'台灣情泰然心',list:'OLAK5uy_mN6BWATN5UDBMlKcXUcUboXkOV1hba5c4',id:'aF8uN04s044',t:'望春風',d:165}]){
 const c=inv.find(c=>c.album===x.album),url='https://music.youtube.com/playlist?list='+x.list;if(fs.readFileSync(F,'utf8').includes(x.list))continue;
 fs.appendFileSync(F,JSON.stringify({kvKey:c.kvKey,mapKey:c.mapKey,artist:c.artist,album:c.album,year:c.year,reason:'status',attempt:1,at,by:'主線（12-26 店主指定，只有 Spotify 沒有 Apple Music）',found:{src:'manual-ytm-album',list:x.list,video:x.id,url,title:x.album,artistText:'蕭泰然',year:0,type:'Album',tl:'same',al:'composer',hlInSp:null,tracks:[],highlight:{videoId:x.id,title:x.t,duration:x.d,views:0,author:'Tyzen Hsiao - Topic',from:'playlist'}},cls:'review',why:['artist-composer']})+'\n');
 v[c.kvKey]={verdict:'accept',reason:'主線核對：YouTube Music 官方整張專輯，曲目與 Spotify 同一版；平台掛作曲家名，卡片掛演奏者。',u:url}}
fs.writeFileSync(V,JSON.stringify(v,null,1)+'\n');

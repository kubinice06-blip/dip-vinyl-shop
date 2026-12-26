import {descSignals} from '/home/user/dip-vinyl-shop/scripts/popular-preview.mjs';
import fs from 'node:fs';
export const D='/tmp/claude-0/s/856414664573/scratchpad/pp/';const L=f=>fs.existsSync(D+f)?fs.readFileSync(D+f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean):[];
export const map=JSON.parse(fs.readFileSync('/home/user/dip-vinyl-shop/data/apple-audio-map-v1.json')).entries;
export const apple=new Map(L('apple.jsonl').map(r=>[r.key,r])),dz=new Map(L('deezer.jsonl').map(r=>[r.key,r])),sp=new Map(L('sptop.jsonl').map(r=>[r.id,r])),amp=new Map(L('amp.jsonl').map(r=>[r.key,r]));
const J=f=>fs.existsSync(D+f)?JSON.parse(fs.readFileSync(D+f)):{};const aid={...J('artist-ids2.json'),...J('artist-ids.json')};export const desc=J('desc.json');
export const itop=new Map(L('itop.jsonl').map(r=>[r.id,r]));const aa=J('artist-apple.json');export const itOf=e=>{const st=(e.storefront||'US').toUpperCase();return itop.get(st+aa[st+e.collectionId])};
export const extra=key=>{const e=map[key];return {pick:e.previewPick||'',itunes:(itOf(e)?.r||[]).map(x=>x[0]),album:e.album,collectionName:e.collectionName||'',...descSignals(desc[key]),sp:(aid[e.artist]||[]).flatMap(i=>sp.get(i)?.top||[])}};
export const ready=()=>[...apple.keys()].filter(k=>dz.has(k)&&map[k]&&apple.get(k).tracks?.length);

// 這位藝人的 Spotify 熱門榜已經抓過（或確定沒有編號）才算定案
export const settled=k=>{const i=aid[map[k].artist];return i?i.every(x=>sp.has(x)):process.argv.includes('--final')};

// 產生 pick 用的 extras.json
import fs from 'node:fs';import {D,ready,extra} from './load.mjs';const o={};for(const k of ready()){const x=extra(k);o[k]={sp:x.sp,descSongs:x.descSongs,descTitle:x.descTitle,itunes:x.itunes}}
fs.writeFileSync(D+'extras.json',JSON.stringify(o));console.log(Object.keys(o).length);

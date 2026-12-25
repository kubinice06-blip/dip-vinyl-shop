// 第 1 步：補齊、改正、統一卡池第 8 欄（作曲家）。只動這一欄
import fs from 'node:fs';import {loadPool,savePool} from '../../scripts/pool.mjs';import {readComposers} from '../../scripts/build-composers.mjs';
const R='/home/user/dip-vinyl-shop/';const {rows}=loadPool(R);const L=readComposers(),A=new Map();for(const c of L)for(const n of [c.name,c.full,...c.alias])A.set(n,c.name);
const p=JSON.parse(fs.readFileSync(R+'batch-progress/classical-20261225/proposed.json'));const k=(a,b)=>a+'|'+b;const set=new Map(p.miss.map(x=>[k(x[0],x[1]),x[2]]));
const H={'Kathleen Ferrier|Bach & Handel Arias':'J.S. Bach / Handel','Rosa Ponselle|Bellini: Norma / Verdi Arias':'Bellini / Verdi','Conchita Supervía|Rossini / Carmen':'Rossini / Bizet','Arturo Benedetti Michelangeli|Beethoven / Galuppi / Scarlatti Recital':'Beethoven / Galuppi / D. Scarlatti','Todd Seelye|Sheer Pluck: Berio / Mamlok / Dillon / Babbitt / Wuorinen / Carter / Morris':'Berio / Mamlok / Dillon / Babbitt / Wuorinen / Carter / Robert Morris',
'Meiko Miyazawa 宮沢明子|Kuhlau / Clementi / Dussek: Sonatinen Album I':'Kuhlau / Clementi / Dussek','Nai-Yuan Hu 胡乃元|Romantic Violin Concertos: Goldmark & Bruch':'Goldmark / Bruch',
'Vladimir Horowitz|The Historic Return: Carnegie Hall 1965':null,'Ólafur Arnalds|re:member':null,'Emahoy Tsegué-Maryam Guèbrou|Ethiopiques 21: Piano Solo':null,'Astor Piazzolla|Tango: Zero Hour':null,'Isata Kanneh-Mason|Romance: The Piano Music of Clara Schumann':'Clara Schumann','Alarm Will Sound|Acoustica: Aphex Twin':'Aphex Twin',
'Jean-Guihen Queyras|Ligeti: Concertos':'Ligeti','Elisabeth Schumann|Schubert: Der Hirt auf dem Felsen & 48 Lieder':'Schubert','Franco Corelli|Puccini: Turandot':'Puccini','Yuji Takahashi|Xenakis: Evryali / Herma / Messiaen: Quatre études de rythme':'Xenakis / Messiaen','Quatuor Parisii|Boulez: Livre pour quatuor / Webern: Trio, op. 20 / Mouvement pour trio à cordes':'Boulez / Webern','Arditti Quartet|Kurtág / Lutosławski / Gubaidulina: Works for String Quartet':'Kurtág / Lutosławski / Gubaidulina',
"Elisabeth Chojnacka|Clavecin 2000":'Ligeti / Berio / Donatoni / Aldo Clementi / Constant / Graciane Finzi / Miroglio / Tisné',"Elisabeth Chojnacka|Clavecin d'aujourd'hui":'Boucourechliev / Meyer / Aldo Clementi / Jolas / Luc Ferrari'};
for(const[a,b]of Object.entries(H))set.set(a,b);
const hit=new Set(),log=[],unk=[];
for(const r of rows){if(r[5]?.[0]!=='classical'&&!r[7])continue;const id=k(r[0],r[1]);let v=r[7]||null;if(set.has(id)){v=set.get(id);hit.add(id)}
 if(v){v=v.split(/ \/ /).map(x=>{const t=x.trim();if(!A.has(t)){unk.push(id+' '+t);return t}return A.get(t)}).join(' / ');
  const only=L.find(c=>c.name===v);if(only&&(r[0]===only.full||r[0]===only.name))v=null}      // 掛名本人就是作曲家：藝人名本身就點得到，不重複寫
 if((r[7]||null)!==v){log.push([id,r[7]||null,v]);if(r.length<8)while(r.length<8)r.push(null);r[7]=v}}
for(const a of Object.keys(H))if(!hit.has(a))console.log('✗ 沒對到',a);
console.log('改',log.length,'補',log.filter(x=>!x[1]).length,'清空',log.filter(x=>!x[2]).map(x=>x[0]+'('+x[1]+')').join('、'));if(unk.length)console.log('不在表上',unk);
fs.writeFileSync(R+'batch-progress/classical-20261225/composer-column-log.json',JSON.stringify(log,null,1));if(process.argv.includes('--write'))savePool(R,rows);

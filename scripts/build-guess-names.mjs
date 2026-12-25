// 猜你喜歡（星圖版，dip-sky-play.js）認得的藝人：每一類最多 300 位，越前面越常被發到。
//   來源：scripts/guess-names-picks.json＝人挑的，每一類 { top: [排最前面的], drop: [[不要的, 為什麼]], same: [[留這個寫法, 同一個人的另一種寫法]], like: { 分類標錯的人: [改照這幾位去找像的] }, line: { 藝人: 名字底下那行小字 } }；
//         挑的排前面，其餘照公式補（卡多一點、最有名的那張越經典越前面，冷門的扣分；這一類不是主業的不算）。
//   輸出：data/guess-names.json＝{ names: { jazz: ["Miles Davis", …] }, top: { jazz: 99 }, same: { jazz: { 另一種寫法: 留的寫法 } }, drop: { jazz: […] }, like: { jazz: {…} }, line: { jazz: { "Miles Davis": "…" } }, at: { jp: […], zh: […], kr: […], sea: […] }, role: { "Martha Argerich": "鋼琴" } }，
//         名字跟 seed_cards.json 一字不差；top＝前面幾位是人挑的；沒有寫 line 的，頁面自己照卡池算；古典的先看 role（從藝人介紹第一句讀出來：鋼琴、指揮、弦樂四重奏…），不然只寫得出「浪漫時期」。
//         at＝哪裡的人（日本、華語、韓國、東南亞，唱台語歌的另外算一種＝tai），從藝人介紹（data/artist-intros）讀出來的；只寫頁面光看名字會猜錯的那些，其他人頁面自己看。
//   第一輪四位只發人挑的那幾位；之後每輪四位，兩位是這份名單上的、兩位是星圖上旁邊比較少人知道的。drop 的在這一類哪一輪都不發，same 的兩種寫法歌算在一起。
// 要換人：改 picks 那份、跑一次這支，兩個檔一起提交。
//   node scripts/build-guess-names.mjs            檢查並重寫 data/guess-names.json
//   node scripts/build-guess-names.mjs dist       部署時由 pages-build.sh 呼叫：照當天的卡池重做，下架的、一首都不能聽的先拿掉
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] ? path.resolve(process.argv[2]) : ROOT, MOST = 300;
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const codeOf = (a, b) => fnv(`${a || ''}|${b || ''}`.toLowerCase().replace(/\//g, '-').trim());
// 部署時已經切好的小表：[封面, 試聽網址, …]；本機沒有就當作每張都能聽
const T = new Map(), dir = path.join(OUT, 'tune/t');
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^\d+\.json$/.test(f)) for (const [h, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) T.set(h, v);

const file = fs.existsSync(path.join(ROOT, 'scripts/guess-names-picks.json')) ? read('scripts/guess-names-picks.json') : {}, picks = file.genres || {}, by = new Map();
for (const [a, b, cl, ob, , g, , tier] of read('seed_cards.json')) { if (!by.has(a)) by.set(a, []); by.get(a).push({ b, g: (g || [])[0], fame: cl - .8 * ob + (tier === 'hall' ? .6 : 0), on: !T.size || !!T.get(codeOf(a, b))?.[1] }); }
const say = new Map(), INTRO = path.join(ROOT, 'data/artist-intros');      // 藝人介紹
if (fs.existsSync(INTRO)) for (const f of fs.readdirSync(INTRO)) if (/^\d+\.json$/.test(f)) for (const v of Object.values(JSON.parse(fs.readFileSync(path.join(INTRO, f), 'utf8')).entries || {})) if (v?.name) say.set(v.name, String(v.intro || '').trim());
// 古典：這位是做什麼的（鋼琴、指揮、弦樂四重奏…）。只看介紹的第一句，後面常在講老師、家人；兩個人以上合掛的看不出來，不寫
const LANDS = '美國|英國|英格蘭|蘇格蘭|威爾斯|愛爾蘭|加拿大|澳洲|紐西蘭|法國|德國|義大利|西班牙|葡萄牙|荷蘭|比利時|瑞士|奧地利|瑞典|挪威|丹麥|芬蘭|冰島|波蘭|捷克|匈牙利|羅馬尼亞|保加利亞|烏克蘭|愛沙尼亞|拉脫維亞|立陶宛|喬治亞|亞美尼亞|希臘|土耳其|俄羅斯|俄國|蘇聯|以色列|伊朗|印度|日本|韓國|中國|台灣|香港|越南|古巴|墨西哥|巴西|阿根廷|智利|委內瑞拉|南非';
const TEAM = [['弦樂四重奏'], ['鋼琴三重奏'], ['弦樂三重奏'], ['打擊樂(?:四重奏|團|合奏團)', '打擊樂團'], ['古樂(?:合唱|重唱|聲樂)團', '古樂合唱團'], ['古樂(?:合奏|樂)?團', '古樂團'], ['(?:人聲|聲樂|重唱)(?:重唱|合奏)?團', '重唱團'], ['合唱團'], ['室內(?:管弦)?樂團|室內合奏團', '室內樂團'], ['(?:管弦|交響|愛樂|國)樂團', '管弦樂團']];
const ONE = ['大提琴', '中提琴', '小提琴', '低音提琴', '大鍵琴', '管風琴', '手風琴', '鋼琴', '長笛', '單簧管', '雙簧管', '法國號', '小號', '薩克斯風', '豎琴', '魯特琴', '古典吉他', '吉他', '打擊樂'].map(x => [x + '(?:演奏)?[家手師]', x]).concat([['次女高音|女中音', '次女高音'], ['女高音'], ['假聲男高音|高男高音', '假聲男高音'], ['男高音'], ['低男中音'], ['男中音'], ['男低音'], ['女低音'], ['指揮'], ['(?:電玩|遊戲)(?:作曲|配樂|音樂)', '遊戲配樂'], ['動畫(?:作曲|配樂|音樂)', '動畫配樂'], ['電影(?:作曲|配樂|音樂)|配樂(?:作曲)?家', '電影配樂'], ['作曲']]);
function roleOf(a) {
  const t = (say.get(a) || '').slice(0, 60).split(/[，。；：（]/)[0]; if (!t || /[&,/+]| and | with | featuring /.test(a)) return '';
  const first = L => { let b = null; for (const [p, z = p] of L) { const m = t.match(new RegExp(p)); if (m && (!b || m.index < b[0] || (m.index === b[0] && m[0].length > b[2]))) b = [m.index, z, m[0].length]; } return b?.[1] || ''; };
  const z = first(TEAM) || (/創立|組成|成立|團員/.test(t) ? '' : first(ONE)), land = (t.match(new RegExp(`^(?:生於.{2,8}的)?(${LANDS})`)) || [])[1]; return land && /作曲|配樂/.test(z) ? land + '・' + z : z;
}
// 哪裡的人：看介紹裡先提到哪裡、提到幾次。羅馬字的名字要一開頭就說、或說得比歐美多才算（很多歐美樂手只是提到去日本巡演）
function placesOf(all) {
  const out = { jp: [], zh: [], kr: [], sea: [] };
  const W = { zh: '台灣|臺灣|台北|新北|基隆|桃園|新竹|苗栗|台中|彰化|南投|雲林|嘉義|台南|高雄|屏東|宜蘭|花蓮|台東(?!區)|澎湖|香港|中國|北京|上海|廣州|廣東|成都|南京|武漢|西安', kr: '韓國|南韓|首爾|釜山', sea: '泰國|曼谷|越南|西貢|河內|胡志明|印尼|雅加達|柬埔寨|高棉|菲律賓|馬尼拉|馬來西亞|新加坡|緬甸|寮國', jp: '日本|東京|大阪|京都|沖繩|琉球|北海道|札幌|神戶|福岡|名古屋|橫濱|關西|澀谷|熱海|慶應|早稻田|[\\u4e00-\\u9fff]{2}縣',
    west: '美國|英國|英格蘭|蘇格蘭|愛爾蘭|加拿大|澳洲|紐西蘭|法國|德國|西德|義大利|西班牙|葡萄牙|荷蘭|比利時|瑞士|奧地利|瑞典|挪威|丹麥|芬蘭|冰島|波蘭|捷克|匈牙利|羅馬尼亞|保加利亞|塞爾維亞|克羅埃西亞|斯洛維尼亞|南斯拉夫|烏克蘭|愛沙尼亞|拉脫維亞|立陶宛|喬治亞|希臘|土耳其|俄羅斯|蘇聯|以色列|伊朗|埃及|奈及利亞|馬利|南非|巴西|阿根廷|智利|古巴|墨西哥|牙買加|印度(?!尼)|紐約|倫敦|洛杉磯|芝加哥|底特律|柏林|巴黎|布里斯托|曼徹斯特|利物浦|費城|波士頓|舊金山|西雅圖|德州|加州|好萊塢|歐洲|歐美' };
  const any = new RegExp(Object.entries(W).map(([k, v]) => `(?<${k}>(?:${v})(?!裔|籍|血統|移民))`).join('|'), 'g'), head = new RegExp(`^(?:(?:(?:19|20)\\d\\d 年(?:代)?(?:初|末|中期)?)?(?:成軍於|組成於|成立於|來自|出身|活躍於)?)(?:${['zh', 'kr', 'sea', 'jp'].map(k => `(?<${k}>${W[k]})`).join('|')})`), key = m => Object.keys(m.groups).find(k => m.groups[k]);
  for (const a of all) {
    if (/[\u3040-\u30fa\uac00-\ud7af]/.test(a)) continue; const t = say.get(a), kana = /[\u3400-\u9fff]/.test(a) && by.get(a).some(x => /[\u3040-\u30fa]/.test(x.b)); if (!t) { if (kana) out.jp.push(a); continue; }      // 還沒有介紹的：唱片名有假名就是日本人
    const n = { jp: 0, zh: 0, kr: 0, sea: 0, west: 0 }; let first = '', where = 0; for (const m of t.matchAll(any)) { const k = key(m); n[k]++; if (!first && k !== 'west') { first = k; where = m.index; } }
    if (/[\u3400-\u9fff]/.test(a)) {      // 漢字的名字，頁面預設當華語：先提到日本、而且不比華語少，才算日本人；什麼都沒提、但用了日本才有的字、或唱片名有假名，也算
      const k = first === 'jp' && (n.jp > n.zh || (n.jp === n.zh && where < 30)) ? 'jp' : first === 'kr' && where <= 60 ? 'kr' : !first && (kana || /[沢浜瀬囃広辺蔵恵黒竜桜滝団芸楽斎渋栄実会]/.test(a)) ? 'jp' : ''; if (k) out[k].push(a); continue;
    }
    const h = t.match(head); if (h) out[key(h)].push(a); else if (first && where <= 60 && n[first] > 1 && n[first] > n.west) out[first].push(a);
  }
  return out;
}
const names = {}, line = {}, lead = {}, same = {}, drop = {}, like = {}, gone = [], twins = [], flat = a => a.normalize('NFKD').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]/gu, '');
for (const { id: g } of read('genre-tree.json').genres) {
  const P = picks[g] || {}, no = new Set((P.drop || []).map(x => x[0])), alias = new Map((P.same || []).map(([keep, other]) => [other, keep])), mine = new Map(), rest = [];
  for (const [a, C] of by) { const k = alias.get(a) || a; mine.set(k, [...(mine.get(k) || []), ...C]); }
  const seen = new Map(); for (const [a, C] of mine) if (C.some(c => c.g === g)) { const k = flat(a); if (k && seen.has(k)) twins.push(`${g}：${seen.get(k)}／${a}`); else seen.set(k, a); }
  const plays = a => (mine.get(a) || []).some(c => c.g === g && c.on), top = [...new Set(P.top || [])].filter(a => plays(a) || !gone.push(`${g}：${a}`));
  for (const [a, C] of mine) {
    if (no.has(a) || /^(various artists|v\.?a\.?|original .*cast)\b/i.test(a)) continue; const G = C.filter(c => c.g === g); if (!G.some(c => c.on) || !(G.length / C.length >= .5 || (G.length >= 4 && G.length / C.length >= .34))) continue;
    rest.push([a, Math.log2(1 + G.length) * 1.1 + Math.max(...G.map(c => c.fame)), G.length]);
  }
  rest.sort((x, y) => y[1] - x[1] || y[2] - x[2] || (x[0] < y[0] ? -1 : 1)); names[g] = [...new Set([...top, ...rest.map(x => x[0])])].slice(0, MOST);
  lead[g] = top.length; if (alias.size) same[g] = Object.fromEntries(alias); if (no.size) drop[g] = [...no];
  const near = Object.entries(P.like || {}).map(([a, L]) => [a, [...new Set(L.map(x => alias.get(x) || x))].filter(x => mine.has(x) && mine.get(x).some(c => c.g === g))]).filter(x => x[1].length); if (near.length) like[g] = Object.fromEntries(near);
  const words = Object.entries(P.line || {}).filter(([a]) => by.get(a)?.some(c => c.g === g)); if (words.length) line[g] = Object.fromEntries(words);      // 不在名單上、但後面幾輪發得到的也要
}
const at = placesOf([...by.keys()]); for (const [k, L] of Object.entries(file.at || {})) { for (const z of Object.keys(at)) at[z] = at[z].filter(a => !L.includes(a)); at[k] = [...(at[k] || []), ...L.filter(a => by.has(a) || gone.push(a) < 0)]; }      // 人寫的優先
const role = {}; for (const [a, C] of by) if (C.some(c => c.g === 'classical') && !line.classical?.[a]) { const r = roleOf(a); if (r) role[a] = r; }
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'data/guess-names.json'), JSON.stringify({ v: 2, names, top: lead, same, drop, like, line, at, role }) + '\n');
console.log('✓ 猜你喜歡的名單：' + Object.entries(names).map(([g, L]) => `${g} ${L.length}`).join('、') + `；人挑的 ${Object.values(lead).reduce((n, x) => n + x, 0)} 位`);
console.log(`  古典從介紹讀出是做什麼的：${Object.keys(role).length} 位`); console.log('  看介紹才知道哪裡人的：' + Object.entries(at).map(([k, L]) => `${k} ${L.length}`).join('、'));
if (twins.length && OUT === ROOT) console.log(`  看起來是同一個人的兩種寫法，要合起來就寫進 same：${twins.join('、')}`);
if (gone.length) console.log(`  挑過、但卡池裡沒有或沒有試聽，先拿掉：${gone.length}　${gone.slice(0, OUT === ROOT ? 99 : 6).join('、')}`);

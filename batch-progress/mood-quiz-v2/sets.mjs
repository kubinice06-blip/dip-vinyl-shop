// 一組三題、64 種答法、每種三份，各配一張不同的專輯（各組之間也不重複）。這裡把題目、解答、封面併成一份，順便檢查有沒有缺、有沒有唸到他選的
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { data } from './data.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8');
// 「接下來」那段的他要先交代是誰（那個人、那位朋友），不然會以為在講前一段的歌手
const SETS = [['sleep', 'unsent', 'delay'], ['lie', 'praise', 'closet'], ['leave', 'reread', 'bday'], ['search', 'bestie', 'hear'], ['cry', 'news', 'askme'], ['sulk', 'bump', 'after'], ['win', 'vent', 'notice']];      // 第一組到第七組
// 原本 20 題，七組各三題要 21 題，這題是補的（pieces.txt 五類要一樣多題，所以放這裡）
const MORE = [{ id: 'win', q: '統一發票中了一千萬，你第一件事會做什麼？', o: ['隔天就遞辭呈', '幫家裡把房貸還掉', '誰都不講', '買一張單程機票'] }];
export const NO = { sleep: ['說錯|講錯', '會議|開會|明天早上', '最開心', '網購|包裹|下單'], unsent: ['沒聯絡|老朋友', '剛認識', '同事|群組', '暗戀|喜歡的人'], delay: ['日文|日本|報名|初級', '小說|作家|構思', '打掃|房間|整理', '跑步|慢跑'],
  lie: ['生氣|沒有氣', '快到了|在路上', '改天|下次約|再約|有空再', '沒看到|沒看見|訊息|不回'], praise: ['兇|主管|老闆|上司', '爸|父親|沉默|話很少', '暗戀|喜歡的人|喜歡的對象', '早餐|阿姨'], closet: ['前任|外套', '國中|牛仔|褲', '限量|聯名|排隊|去日本', '吊牌|特價|打折'],
  leave: ['上班|請假', '醫生|醫院|看病|生病', '面試|別間公司|換工作|跳槽|找工作', '演唱會|門票|搶票'], reread: ['「喔|只回|冷淡', '主管|老闆說|明天', '未讀|已讀|訊息|傳出去', '都知道了'], bday: ['生日', '免費|壽星|打折|生日', '慶祝|約晚上|生日', '明天|生日'],
  search: ['全名|搜尋', '香港腳|皮膚|藥', '全名|ID|搜尋|帳號', '歌單|羞恥|丟臉的歌'], bestie: ['愛心|按讚', '生日|一年一次', '聽說|聽來|消息|別人那裡', '上禮拜|吃飯'], hear: ['先去睡|我來弄|交給', '錢|匯', '停班|停課|颱風', '對不起|道歉|我的錯'],
  cry: ['辛苦', '老家|電話|打來', '分手時|那首歌', '電影|感動'], news: ['摯友|好消息|傳給', '群組|好消息|傳給', '前任|好消息|傳給', '誰都不|任何人|好消息|傳給'], askme: ['還好嗎|過得怎麼樣', '上班|公司|工作', '後來怎麼|你們後來', '安麗|直銷|推銷'],
  sulk: ['同事', '臉色|家裡人(?!沒有人)', '犯錯|犯的錯|自己的錯|做錯', '蛋糕|冰箱|排隊'], bump: ['曖昧', '主管|老闆(?!娘)|上司', '國中|同學', '欠你錢|欠錢|還錢|借錢|還你錢'], after: ['講太多|說太多|話太多|多話|說錯', '不用笑|陪笑|假笑|終於可以', '早回家|回家的路|不想回家', '好久沒笑|笑成|很久沒有笑'],
  win: ['辭呈|辭職|離職', '房貸|貸款|還債', '誰都不|誰也不|任何人|不告訴', '機票|飛去|飛到|出國'], vent: ['想講|我也有', '還好不是', '難過|真心', '吃什麼|肚子餓|等一下'], notice: ['累(?!積)', '頭髮|剪', '扛|責任', '限動|動態|發文|貼文|限時'] };
const q = [...data.q.map(({ id, q, o }) => ({ id, q, o })), ...MORE], bad = [], read = {};
SETS.forEach((IDS, s) => { const Q = IDS.map(id => q.find(x => x.id === id)), fx = JSON.parse(T(`set${s + 1}-albums.json`)), g = s ? String(s + 1) : ''; let k;      // 答法編號：第一組 000，第二組 2000、第三組 3000，照這樣排下去（前面多一個組號）
for (const l of T(`set${s + 1}.txt`).split('\n')) { if (!l.trim()) continue; if (l[0] === '@') { const [key, o] = l.slice(1).split('|'); k = key; read[g + k] = []; if ([...k].map((c, i) => Q[i].o[c]).join('／') !== o) bad.push('選項對不上 ' + l); continue; }      // @三題各選第幾個（從 0 開始）|選項
  const [i, say, now, al, next] = l.split('|'), f = fx[i], t = say + now + al + next; if (!next || !f) bad.push('少一塊 ' + l.slice(0, 30)); else read[g + k].push({ i: +i, say, now, al, next, a: f.a, b: f.b, y: f.y, cover: f.cover });
  [...k].forEach((c, n) => { const m = t.match(NO[IDS[n]][c]); if (m) bad.push('唸到他選的 ' + g + k + ' ' + say + ' ' + m[0]); }); const h = next.search(/(?<!其)他|她/); if (h >= 0 && !/人|朋友|同學|老闆|長輩|另一半|死黨|大人/.test(next.slice(0, h))) bad.push('接下來那段的他是誰 ' + say); } });
const all = Object.values(read).flat(); if (Object.keys(read).length !== 64 * SETS.length || Object.values(read).some(L => L.length !== 3)) bad.push('不是 64 種各三份'); if (new Set(all.map(x => (x.a + x.b).toLowerCase())).size !== all.length) bad.push('專輯重複'); if (new Set(all.map(x => x.say)).size !== all.length) bad.push('斷語重複');
if (bad.length) throw new Error(bad.join('\n')); export const sets = { sets: SETS, q, read };

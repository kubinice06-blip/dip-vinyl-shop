// 五題 → 心情 → 抽牌 → 照他選的解讀。頁面跟檢查腳本共用這一份。
export const makeEngine = D => {
  const M = D.moods, nM = M.length, S4 = 1.2;
  const P = D.q.map(q => M.map((_, m) => { const s = q.p.reduce((t, r) => t + r[m], 0); return q.p.map(r => (r[m] + S4) / (s + 4 * S4)); }));
  const avg = P.map(T => [0, 1, 2, 3].map(o => T.reduce((t, r) => t + r[o], 0) / nM));
  const lift = (q, o, m) => Math.log(P[q][m][o] / avg[q][o]);      // 這個答案有多像「這種心情的人才會選的」
  const post = A => { const s = M.map((_, m) => A.reduce((t, [q, o]) => t + Math.log(P[q][m][o]), 0)), mx = Math.max(...s), e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b); return e.map(x => x / z); };
  const H = p => -p.reduce((t, x) => t + (x > 1e-9 ? x * Math.log(x) : 0), 0);
  const top = (q, o) => { const c = M.map((_, m) => P[q][m][o]); return c.indexOf(Math.max(...c)); };
  const next = (A, asked = [], not = -1, rnd = Math.random) => {      // 問完最能縮小範圍的八題裡抽一題；最近問過的、同一個梗的先不問；第一題一定是憑直覺的
    const used = [...A.map(a => a[0]), not], twin = new Set(D.twin.filter(g => g.some(i => used.includes(i))).flat()), old = new Set(asked), p = post(A);
    let L = D.q.map((_, i) => i).filter(i => !used.includes(i) && !twin.has(i)); const F = L.filter(i => !old.has(i)); if (F.length > 8) L = F;
    if (!A.length) { const T = L.filter(i => D.q[i].id[0] === 'p'); if (T.length) L = T; }
    const R = L.map(i => { let e = 0; for (let o = 0; o < 4; o++) { const r = p.map((x, m) => x * P[i][m][o]), z = r.reduce((a, b) => a + b); e += z * H(r.map(x => x / z)); } return [i, e]; }).sort((a, b) => a[1] - b[1]).slice(0, A.length ? 8 : 20);
    return R[Math.floor(rnd() * R.length)][0];
  };
  const TAG = [/手機|訊息|群組|回「|電話|分頁|留言|評論|傳/, /吃|餐|鍋|薯條|飲料|便當|泡麵|菜單|超商|牛奶/, /也是，/, /睡|醒|躺|早起/, /問你/, /你說/, /大家|朋友|人到齊/, /影片|電影|追劇|鬼片/, /門/, /已經/, /洗澡|浴室|廁所/, /都可以/, /清單/, /走/, /唱|歌/, /忘/, /坐/, /燈/, /取消|改天|約/, /推|好吃吧|聽了沒/, /講到|沒講|都能聊|都能講/, /店員|阿姨|店裡|老闆/, /生日/, /整理|收好|亂/, /照片|合照|頭貼/, /講錯|語氣/, /醫生|打針|看牙|剪頭髮/, /電梯/, /衣服|衣櫃|鞋/, /公車|捷運|月台|計程車|車上/, /排隊|插隊/, /燈泡|開燈|關燈/];
  const tags = t => new Set(TAG.map((r, i) => r.test(t) ? i : -1).filter(i => i >= 0));
  const clash = (a, b) => { const x = tags(a), y = tags(b); let n = 0; for (const k of x) if (y.has(k)) n += k === 2 || k === 11 || k > 16 ? 2 : 1; return n; };
  /* 一題想找人、一題在躲人，中間才加「可是」（哪些選項算，寫在 data.mjs 的 SIDE） */
  const side = ([q, o]) => (D.q[q].s || [])[o] || 0, turn = (a, b) => side(a) * side(b) < 0;
  /* 第二種心情：第一種心情講不通的那幾題，誰最講得通。五題都講得通就是很純的一種 */
  const second = (A, m) => { const g = M.map((_, j) => (j === m ? 0 : A.reduce((t, [q, o]) => t + Math.max(0, lift(q, o, j) - Math.max(0, lift(q, o, m))), 0))); return M.map((_, j) => j).filter(j => j !== m && g[j] > D.gap).sort((x, y) => g[y] - g[x]); };
  const read = (A, recent = []) => {      // 先點破一句，再拿他選的兩題當證據：一題最像第一種心情，一題像第二種
    const p = post(A), m = p.indexOf(Math.max(...p)), flat = p[m] < D.flat, seg = ([q, o]) => D.q[q].r[o];
    const own = ([q, o]) => Math.max(...M.map((_, i) => lift(q, o, i))), of = (a, i) => lift(a[0], a[1], i), max = (L, f) => L.reduce((x, y) => (f(y) > f(x) ? y : x)), key = (i, j) => M[i].id + '+' + M[j].id;
    let k = 'balance', two = m;
    if (!flat) { k = M[m].id; const C = [...second(A, m).slice(0, 2), m]; two = C.find(j => !recent.includes(key(m, j))) ?? C[0]; }      // 最近幾次抽過同一句就換一句
    const i = flat ? D.say.balance.findIndex((_, x) => !recent.includes('balance+' + x)) : two, at = i < 0 ? 0 : i, say = D.say[k][at], claim = D.claim[k][at], c0 = a => .22 * clash(say + claim, seg(a).join(''));      // 同一段裡不要一直出現同樣的東西
    const one = max(A, a => (flat ? own(a) : of(a, m)) - c0(a)), rest = A.filter(a => a !== one), n = a => .3 * clash(seg(one)[1], seg(a)[1]) + c0(a);
    const other = max(rest, flat ? a => own(a) - n(a) : a => .65 * of(a, two) + .35 * of(a, m) - n(a));
    return { p, flat, m: flat ? -1 : m, two: flat ? -1 : two, id: flat ? 'balance+' + at : key(m, two), say, claim, seg: [one, other].map((a, x) => ({ a: seg(a)[0], b: seg(a)[1], ...(x && turn(one, other) ? { but: '可是' } : {}) })), rest: rest.filter(a => a !== other).map(a => ({ q: D.q[a[0]].q, a: seg(a)[0], b: seg(a)[1] })) };
  };
  return { P, post, second, next, top, lift, read };
};

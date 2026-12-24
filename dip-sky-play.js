// ══ 猜你喜歡、心情選歌的星圖版（2026-12-24）═══════════════════════════════════════
// 點法（點一下先聽、再點一下才選）、聲音、飛、落地、一步一步退都在 dip-sky.js，跟類型挑片同一套；
// 這支只寫這兩個玩法自己的規則：題目寫什麼、有哪幾格、輪到時放哪張、亮哪一片、最後怎麼抽。每一項的意思見 dip-sky.js 的 PLAY。
// 這支沒載到也不會壞：這兩個玩法自己走原本那一版（index.html 的 startGuess、openQuiz）。
(function (global) {
  'use strict';
  const D = global.DipSky; if (!D?.kit) return;
  const K = D.kit, { S, E, NODE, BASE, PLAY, scan, rnd, clamp, plain, played, late } = K;
  const segs = id => (id ? id.split('/').length : 0), last = id => id.slice(id.lastIndexOf('/') + 1), under = (k, id) => !id || k.startsWith(id + '/');
  const shuffle = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fame = k => k.classic - .8 * k.obscurity + (k.tier === 'hall' ? .6 : 0);      // 名氣：經典、又不冷門的在前面
  const roll = L => { let r = Math.random() * L.reduce((s, x) => s + x[0], 0); for (const x of L) { r -= x[0]; if (r <= 0) return x[1]; } return L.length ? L[L.length - 1][1] : null; };      // [[份量, 東西]…] 照份量抽一個
  // 輪到這一格放哪張：先放沒放過的（排前面的機會大），都放過了從最久沒放的那張重來
  const nextOf = (L, pow) => {
    const F = L.filter(c => !played.has(c.h)); if (F.length) return F[Math.floor(Math.pow(Math.random(), pow) * F.length)];
    const by = new Map(L.map(c => [c.h, c])); for (const h of played) if (by.has(h)) return by.get(h); return L[0] || null;
  };

  // ── 一、猜你喜歡：選一類，再從四位裡選一位、選三輪，照這三位去找 ───────────────────────
  const names = { p: null, m: {}, t: {}, s: {}, d: {}, k: {}, l: {}, r: {}, a: new Map() };      // 認得的人（scripts/build-guess-names.mjs 產生，排前面的越多人認得）：m 名單、t 前面幾位是人挑的、s 同一個人的另一種寫法、d 不放進這一類的、k 分類標錯的人改照誰去找、l 小字、r 古典是做什麼的（鋼琴、指揮…）、a 哪裡的人
  const loadNames = () => names.p || (names.p = fetch(BASE + 'data/guess-names.json').then(r => (r.ok ? r.json() : Promise.reject(new Error('guess-names')))).then(j => { names.m = j.names; names.t = j.top || {}; names.s = j.same || {}; names.d = j.drop || {}; names.k = j.like || {}; names.l = j.line || {}; names.r = j.role || {}; names.a = new Map(Object.entries(j.at || {}).flatMap(([k, L]) => L.map(a => [a, k]))); }).catch(e => { names.p = null; throw e; }));
  // 藝人在 id 裡用編號（名字裡會有「/」）：jazz/~12/~40
  const WHO = [], NO = new Map(), num = a => { if (!NO.has(a)) { NO.set(a, WHO.length); WHO.push(a); } return '~' + NO.get(a); }, who = seg => WHO[+seg.slice(1)], gotOf = id => id.split('/').slice(1).map(who), kind = id => id.split('/')[0];
  const A = { four: new Map(), past: new Map(), pick: new Map(), why: new Map(), more: new Map(), turn: rnd(3) };      // four：每一步發的那四位；past：換掉的；pick：選的那一刻在哪一張上；why：這張是照誰挑的；more：店裡在售、IG 介紹過的

  // 「像不像」＝子類型重疊多少（越少見的類別越算數）× 在星圖上近不近 × 同一個地方的 × 年代差不多的。
  // 前兩樣是評估時試算過的；後兩樣是因為有些人的類別標得太寬（選齊秦跑出英文民謠、選西城男孩跑出六〇年代的）
  const VA = /^various artists$/i, SETS = new Map(), nameOf = c => names.s[K.main(c)]?.[c.card.artist] || c.card.artist;      // 兩種寫法的歌算同一位的
  function setOf(g) {
    let B = SETS.get(g); if (B) return B; const L = K.C.filter(c => K.main(c) === g), df = new Map(), by = new Map();
    const nodes = L.map(c => { const s = new Set(); for (const p of c.paths || []) if (p.startsWith(g + '/')) { const a = p.split('/'); s.add(a[0] + '/' + a[1]); if (a.length > 2) s.add(p); } for (const n of s) df.set(n, (df.get(n) || 0) + 1); return s; });
    const vec = nodes.map(s => { const m = new Map(); let q = 0; for (const n of s) { const v = Math.log(L.length / df.get(n)); m.set(n, v); q += v * v; } q = Math.sqrt(q) || 1; for (const [k, v] of m) m.set(k, v / q); return m; });
    L.forEach((c, i) => { const a = nameOf(c); if (!by.has(a)) by.set(a, []); by.get(a).push(i); }); B = { g, L, nodes, vec, by, near: new Map(), song: new Map(), mask: new Map() }; SETS.set(g, B); return B;
  }
  // 哪裡的人：名單檔寫了的照寫（從藝人介紹讀出來的）；沒有就看名字用什麼字寫、掛在哪些類別（日本、台灣…）；都看不出來就當歐美
  const AT = [[/\/(jp|japan|jp-[a-z]+|city-pop)(\/|$)/, 'jp'], [/\/(tw|cn|hk|tw-cn|t-pop|c-pop|cantopop|mandopop)(\/|$)/, 'zh'], [/\/(kr|k-pop)(\/|$)/, 'kr'], [/\/(th|vn|id|my|kh|in|sea-pop)(\/|$)/, 'sea']];
  const nodeAt = new Map(), spot = x => { let r = nodeAt.get(x); if (r === undefined) nodeAt.set(x, r = (AT.find(([re]) => re.test(x)) || [])[1] || ''); return r; };
  function placeOf(B, a) {
    const P = B.at ||= new Map(); let r = P.get(a); if (r) return r; r = names.a.get(a) || (/[\u3040-\u30fa]/.test(a) ? 'jp' : /[\uac00-\ud7af]/.test(a) ? 'kr' : '');
    if (!r) { const n = {}, L = B.by.get(a) || []; for (const i of L) for (const p of new Set([...B.nodes[i]].map(spot))) if (p) n[p] = (n[p] || 0) + 1; const [p, k] = Object.entries(n).sort((x, y) => y[1] - x[1])[0] || ['west', 1]; r = /[\u3400-\u9fff]/.test(a) ? (n.jp ? 'jp' : 'zh') : k * 2 >= L.length ? p : 'west'; }
    P.set(a, r); return r;
  }
  const near2 = (p, q) => (p === q ? 1 : p === 'west' || q === 'west' ? .3 : p === 'tai' || q === 'tai' ? .25 : .5);      // tai：唱台語歌的，跟國語流行分開（不然選周杰倫會一直抽到江蕙）
  // 哪個年代的人：最有名那三張的中間那年；古典寫的是錄音年份，不看
  const yearsOf = (B, a) => best(B, a).slice(0, 3).map(i => B.L[i].card.year).filter(y => y > 1000), midOf = Y => Y.sort((x, y) => x - y)[Y.length >> 1] || 0;
  // 古典：彈琴的、拉琴的、唱的、指揮的分開（看名字底下那行小字）。分類只寫時期，不分的話選三位鋼琴家，六成抽到交響曲、歌劇
  const PLAYS = [[/鋼琴$|大鍵琴|管風琴/, 'key'], [/提琴|重奏$/, 'str'], [/[男女][高中低]音|合唱|重唱/, 'sing'], [/指揮|樂團$/, 'orch'], [/配樂|音樂劇/, 'film'], [/吉他|魯特|豎琴/, 'pluck'], [/長笛|單簧管|小號|法國號/, 'wind'], [/作曲/, 'comp']];
  const playOf = (B, a) => { const P = B.play ||= new Map(); let r = P.get(a); if (r === undefined) { const t = lineOf(B, a); P.set(a, r = (PLAYS.find(([re]) => re.test(t)) || [])[1] || ''); } return r; };
  function around(B, a) {      // 這位藝人的附近：每張一個 0～1 的分數
    let w = B.near.get(a); if (w) return w; w = new Float64Array(B.L.length); B.near.set(a, w); const src = (names.k[B.g]?.[a] || [a]).filter(x => B.by.has(x)), ids = src.flatMap(x => B.by.get(x)); if (!ids.length) return w; const here = [...new Set(src.map(x => placeOf(B, x)))], cl = B.g === 'classical', mid = cl ? 0 : midOf(src.flatMap(x => yearsOf(B, x))), play = new Set(cl ? src.map(x => playOf(B, x)).filter(Boolean) : []), same = m => { if (!play.size) return 1; const r = playOf(B, nameOf(m)); return play.has(r) ? 1 : r ? .1 : .3; };
    const q = new Map(); let s = 0; for (const i of ids) for (const [n, v] of B.vec[i]) q.set(n, (q.get(n) || 0) + v / ids.length); for (const v of q.values()) s += v * v; s = Math.sqrt(s) || 1;
    for (let i = 0; i < w.length; i++) { let c = 0; for (const [n, v] of B.vec[i]) { const x = q.get(n); if (x) c += x / s * v; } if (!c) continue; let d = 1e9; const m = B.L[i]; for (const k of ids) { const o = B.L[k], e = (m.x - o.x) ** 2 + (m.y - o.y) ** 2 + (m.z - o.z) ** 2; if (e < d) d = e; } const p = placeOf(B, nameOf(m)), y = m.card.year; w[i] = c * c * Math.exp(-d / .72) * Math.max(...here.map(q => near2(p, q))) * (mid && y > 1000 ? Math.exp(-Math.abs(y - mid) / 16) : .5) * same(m); }
    if (names.k[B.g]?.[a]) { let hi = 0; for (const v of w) if (v > hi) hi = v; for (const i of ids) w[i] = Math.max(w[i], hi * .7); }      // 人寫了「跟誰像」的，那幾位自己的唱片一定要夠前面
    return w;
  }
  function blend(B, L) { const w = new Float64Array(B.L.length); for (const a of L) { const v = around(B, a); let s = 0; for (const q of v) s += q; if (s) for (let i = 0; i < v.length; i++) w[i] += v[i] / s; } return w; }
  function maskOf(g, L) {      // 這幾位的附近：最像的一成（60～420 張），加上他們自己的
    const B = setOf(g), key = L.join('\n'); if (B.mask.has(key)) return B.mask.get(key); const w = blend(B, L), o = [...w.keys()].filter(i => w[i] > 0).sort((a, b) => w[b] - w[a]).slice(0, clamp(Math.round(w.length * .1), 60, 420)), m = new Uint8Array(K.C.length); for (const i of o) m[B.L[i].i] = 1;
    for (const a of L) for (const i of B.by.get(a) || []) m[B.L[i].i] = 1; let n = 0; for (const x of m) n += x; const M = { m, n }; B.mask.set(key, M); return M;
  }
  const songs = (B, a) => { let L = B.song.get(a); if (!L) { L = (B.by.get(a) || []).map(i => B.L[i]).sort((x, y) => fame(y.card) - fame(x.card)); B.song.set(a, L); } return L.filter(c => !E.mute(c)); };
  const unheard = x => songs(setOf(kind(x.id)), x.who).some(c => !played.has(c.h) && !K.soft.has(c.i));      // 太小聲、輪播不放的那幾首不算，不然這一格永遠「還有沒放過的」，一直重放同一張
  // 這位最常掛在哪一格：越有名的唱片越算數（只看張數的話，後來那幾張會蓋過大家認得的那幾張）
  const best = (B, a) => { let L = B.top?.get(a); if (!L) { L = (B.by.get(a) || []).sort((x, y) => fame(B.L[y].card) - fame(B.L[x].card)); (B.top ||= new Map()).set(a, L); } return L; };
  const most = (B, a, deep) => { const m = new Map(); best(B, a).forEach((i, k) => { for (const n of B.nodes[i]) if (n.split('/').length > 2 === deep) m.set(n, (m.get(n) || 0) + 1 / (k + 2)); }); return [...m].sort((x, y) => y[1] - x[1])[0] || ['', 0]; };
  const sub = (B, a) => most(B, a, false)[0], wide = s => [...s].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e7f ? 2 : 1), 0), zh = id => (NODE.get(id)?.zh || '').split(' / ')[0];
  // 同一個人的另一種寫法、別的團。中日韓的名字短，拆開來有一段一樣（張懸／張懸 Deserts Chang）、三個漢字以上包在裡面（石川晶／石川晶とカウント・バッファローズ）就算
  const KEY = new Map(), keyOf = a => { let k = KEY.get(a); if (!k) KEY.set(a, k = [plain(a), String(a || '').split(/[\s&,、/+＋]+/).map(plain).filter(s => /^[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]{2,}$/.test(s))]); return k; };
  const long = s => s.length > 4 || /^[\u3400-\u9fff]{3,}$/.test(s), kin = (a, L) => { const [p, b] = keyOf(a); return L.some(x => { const [q, d] = keyOf(x); return p === q || (long(q) && p.includes(q)) || (long(p) && q.includes(p)) || d.some(s => b.includes(s)); }); };
  // 名字底下那行小字：年代・類別。人核對過的照那一份（data/guess-names.json 的 line）；沒有的才照卡池算：
  // 類別要代表得了這位才寫（最細的那格過半，不然寫上一層，再不行就寫最有名的那張）；年代要有一個十年過半才寫，古典（寫的是錄音年份）不寫。
  // 整行最多 16 個半形字，放不下就不寫年代
  const LAND = /^(日本|台灣|中國|香港|韓國|泰國|越南|新加坡|蒙古|印尼|菲律賓|馬來西亞|巴基斯坦|印度|柬埔寨|孟加拉|尼泊爾)$/, OFA = { rock: '搖滾', hiphop: '嘻哈', folk: '民謠' };
  // 類別在選單裡的名字單獨看不懂的，換成單獨看得懂的短名；冒號後面空白＝不寫這一格、寫上一層；前面有「jazz.」這種的只在那一類換
  const NICK = new Map(`硬蕊:硬蕊龐克,車庫與原型龐克:車庫龐克,工業:工業搖滾,另類搖滾與油漬:另類搖滾,藝術與實驗:實驗搖滾,民謠與創作歌手:創作歌手,另類與新金屬:另類金屬,厄運與粗厚:厄運金屬,鞭擊:鞭擊金屬,前衛與技術:前衛金屬,根源與藍調搖滾:藍調搖滾,根源其他:根源搖滾,鋼琴:鋼琴爵士,薩克斯風:Hard Bop,Blue Note 廠牌:Hard Bop,前衛與 New Thing:自由爵士,靈性與 Modal:靈性爵士,世界與靈性:靈性爵士,jazz.Smooth:Smooth Jazz,jazz.Acid:Acid Jazz,拉丁與非洲:拉丁爵士,拉丁與巴莎:拉丁爵士,Nu:Nu Jazz,人聲:人聲爵士,人聲與標準曲:人聲爵士,Groove:Soul Jazz,Bossa:Bossa Nova,自由與前衛:自由爵士,當代與 Nu Jazz:當代爵士,電影與配樂:電影配樂,Minimal:Minimal Techno,electronic.Detroit:Detroit Techno,Hard:Hard Techno,electronic.Acid:Acid Techno,Warp:IDM,Breakbeat:Big Beat,具象音樂與拼貼:聲音拼貼,Chicago:Chicago House,French:French House,老派工業:Industrial,Psy:Psytrance,soul.Smooth:Quiet Storm,Southern:Southern Soul,Philly:Philly Soul,hiphop.Instrumental:器樂嘻哈,Instrumental Hip-hop:器樂嘻哈,抽象與實驗:實驗嘻哈,hiphop.Industrial:工業嘻哈,Cloud:Cloud Rap,Hardcore:硬派饒舌,抽象與地下:地下嘻哈,地下與抽象:地下嘻哈,日韓華 R&B:亞洲 R&B,Memphis:Memphis Rap,Alternative Hip-hop:另類嘻哈,Conscious:Conscious Rap,東岸:東岸嘻哈,南方:南方嘻哈,Dirty South:南方嘻哈,西岸:西岸嘻哈,台灣與華語:華語嘻哈,Gangsta:Gangsta Rap,英國與歐陸:歐洲嘻哈,前衛與現代:現代音樂,當代與極簡:當代音樂,歌劇與聲樂:歌劇,獨立與室內:獨立民謠,獨立與室內民謠:獨立民謠,迷幻:迷幻民謠,迷幻與前衛:迷幻民謠,迷幻與怪奇民謠:迷幻民謠,拉丁美洲:拉丁民謠,拉丁美洲新歌謠:拉丁新歌謠,英倫:英倫民謠,英倫迷幻:迷幻民謠,folk.Chamber:Chamber Folk,英格蘭傳統:英格蘭民謠,經典與 Outlaw:鄉村,經典鄉村:鄉村,經典 R&B:R&B,當代與流行鄉村:當代鄉村,各地傳統民謠:傳統民謠,偶像:偶像歌手,動畫與遊戲:動畫歌曲,80s Synthpop:Synthpop,日韓:,抒情與獨立:,Baroque:Baroque Pop,Dream:Dream Pop,當代 Alt-pop:Alt-pop,Bedroom:Bedroom Pop,Jangle:Jangle Pop,pop.Chamber:Chamber Pop,西非 Afrobeat:Afrobeat,馬利:馬利音樂,印度與寶萊塢:寶萊塢,拉丁流行與西語:拉丁流行,阿拉伯:阿拉伯音樂,非洲:非洲音樂,Delta:鄉村藍調,芝加哥:電氣藍調,鋼琴與 Boogie:鋼琴藍調`.split(',').map(x => x.split(':'))), nick = (g, t) => NICK.get(g + '.' + t) ?? NICK.get(t) ?? t;
  function lineOf(B, a) {
    const own = names.l[B.g]?.[a]; if (own) return own; const L = best(B, a), sum = L.reduce((s, _, k) => s + 1 / (k + 2), 0), D = new Map(); L.forEach((i, k) => { const y = B.L[i].card.year; if (y > 1000) { const d = Math.floor(y / 10) * 10; D.set(d, (D.get(d) || 0) + 1 / (k + 2)); } });
    const [ten, much] = [...D].sort((x, y) => y[1] - x[1])[0] || [0, 0], when = B.g !== 'classical' && much / sum > .5 ? ten + 's・' : '', [up, m] = most(B, a, false), [low, n] = most(B, a, true);
    const low1 = up && low.startsWith(up + '/') && n / sum >= .5 ? zh(low) : '', t = !/^(偏|\d\d 年代)/.test(low1) ? nick(B.g, low1) : '';
    const kind = LAND.test(t) ? t + (OFA[B.g] || '') : t || (m / sum < .5 ? '' : nick(B.g, zh(up))), role = B.g === 'classical' && names.r[a]; if (role) return /^(電影配樂|音樂劇)$/.test(kind) ? kind : /作曲$/.test(role) && /^(極簡主義|新古典)$/.test(kind) ? '作曲・' + kind : role; return !kind ? B.L[L[0]]?.card.album || '' : wide(when + kind) <= 16 ? when + kind : kind;
  }
  // 離這位最近的藝人，近的在前面（合輯、不放進這一類的不算）
  const nearOf = (B, a, low = 0) => { const w = around(B, a), m = new Map(), no = new Set(names.d[B.g] || []); B.L.forEach((c, i) => { const x = nameOf(c); if (w[i] > (m.get(x) || 0)) m.set(x, w[i]); }); const L = [...m].sort((x, y) => y[1] - x[1]).filter(([x]) => x !== a && !no.has(x) && !VA.test(x)), top = L.slice(0, 5).reduce((s, x) => s + x[1] / 5, 0); const own = (names.k[B.g]?.[a] || []).filter(x => x !== a && B.by.has(x) && !no.has(x)); const out = [...new Set([...own, ...L.filter(x => x[1] >= low * top).map(x => x[0])])]; out.w = m; return out; };      // w：各有多像；low：至少要有最像那五位平均的幾成；人寫了「跟誰像」的，那幾位排最前面
  // 發四位。第一輪只發人挑過的那幾位（每類八十到一百多位），四個不同的細分類，細分類太少的（世界、藍調）同一種最多兩位，不然冷門那格的兩三個人會一直出現；
  // 只有一張能放的最多兩位。之後從剛選的那位旁邊長出來，兩位認得、兩位比較少人知道，越像的機會越大（mix）
  function fourOf(id, keep) {
    if (A.four.has(id)) return A.four.get(id); const g = kind(id), B = setOf(g), got = gotOf(id), up = new Set(), off = new Set(), past = A.past.get(id) || new Set(); for (let p = id; p.includes('/');) { p = p.slice(0, p.lastIndexOf('/')); for (const a of A.four.get(p) || []) up.add(a); for (const a of A.past.get(p) || []) off.add(a); }      // up：前面幾輪發過的；off：前面換掉的
    const top = (names.m[g] || []).filter(a => B.by.has(a)), lead = (names.m[g] || []).slice(0, names.t[g] || 80).filter(a => B.by.has(a)), out = [], free = a => !up.has(a) && !off.has(a) && !past.has(a) && !out.includes(a) && !kin(a, got) && !kin(a, out), many = a => songs(B, a).length, take = (L, n, ok = () => true) => { for (const least of [2, 1]) for (const a of L) { if (n <= 0) return; if (free(a) && many(a) >= least && ok(a)) { out.push(a); n--; } } };
    if (!got.length) {
      const k = keep && nameOf(keep); if (k && top.slice(0, 120).includes(k) && free(k) && many(k)) out.push(k);      // 從上一步帶下來、正在唱的那位：認得的就放進來，歌不用斷
      const order = lead.map((a, i) => [a, Math.pow(Math.random(), 1 + i / 30)]).sort((x, y) => y[1] - x[1]).map(x => x[0]), few = B.few ??= (() => { const n = new Map(); for (const a of lead) n.set(sub(B, a), (n.get(sub(B, a)) || 0) + 1); return [...n.values()].filter(v => v > 3).length < 6; })();
      for (const [same, solo] of [[few ? 2 : 1, 2], [2, 2], [4, 4]]) for (const a of order) if (out.length < 4 && free(a) && many(a) && out.filter(o => sub(B, o) === sub(B, a)).length < same && (many(a) > 1 || out.filter(o => many(o) < 2).length < solo)) out.push(a);
    } else {
      const T = new Set(top.slice(0, Math.max(names.t[g] || 80, Math.round(B.by.size * .4)))), me = got[got.length - 1],      // 藝人本來就少的類（藍調 195 位），名單幾乎收了整類，只有前四成算認得的
         from = placeOf(B, me), ok = a => free(a) && many(a), R = nearOf(B, me).filter(ok), N = nearOf(B, me, .25).filter(ok), W = nearOf(B, me).w,
         mix = (L, n) => { for (; n > 0; n--) { const P = L.filter(free), two = P.filter(a => many(a) > 1), one = out.filter(o => many(o) < 2).length, Q = one < 2 || !two.length || (two.length < 3 && one < 3) ? P : two; if (!Q.length) break; out.push(roll(Q.map(a => [(W.get(a) || .01) * (many(a) > 1 ? 1 : .7), a]))); } };      // 只有一張能放的也發得到，四位裡最多兩位；放得出兩張以上的不到三位時放寬，不然永遠是那一兩位
      const U = N.filter(a => !T.has(a) && (from === 'west' || placeOf(B, a) === from)).slice(0, 12), n = U.length < 8 ? +(Math.random() * 8 < U.length) : 2;      // 少人知道的不到八位：人越少，發得越少次，不然每次都是那幾個人
      mix(R.filter(a => T.has(a)).slice(0, n < 2 ? 14 : 8), 4 - n); mix(U, 4 - out.length); take(shuffle(N.filter(a => free(a) && T.has(a)).slice(0, 8)), 4 - out.length); take(R, 4 - out.length);      // 少人知道的：不是歐美的人，要同一個地方的才發（選齊秦不會冒出加彭的歌手）；太不像也不硬塞，多發認得的
    }
    take(top, 4 - out.length); if (out.length < 4 && off.size) { off.clear(); if (got.length) take(nearOf(B, got[got.length - 1]), 4 - out.length); take(top, 4 - out.length); }
    if (out.length < 4 && past.size) { A.past.delete(id); return fourOf(id, keep); }      // 換到沒有人了：從頭來
    const L = shuffle(out); A.four.set(id, L); return L;
  }
  // 抽：三位輪流當主角，在主角附近、年代接近的裡面挑，不抽你選的那三位自己的；比較少人知道的機會多一點
  function draw(range) {
    const got = range ? gotOf(range) : []; if (!got.length) return PLAY.genre.draw(range); const g = kind(range), B = setOf(g), W = blend(B, got), at = new Map(B.L.map((c, i) => [c.i, W[i]]));
    const no = new Set(names.d[g] || []), fine = c => c && c !== S.at && !VA.test(c.card.artist) && !no.has(nameOf(c)) && !kin(nameOf(c), got) && !K.isSeen(c), just = late(), shown = new Set(), off = new Set();
    for (let p = range; p.includes('/');) { p = p.slice(0, p.lastIndexOf('/')); for (const a of A.four.get(p) || []) shown.add(a); for (const a of A.past.get(p) || []) off.add(a); }      // 剛剛發過、沒選的（shown）跟按「換一批」換掉的（off）先不抽，不然選了像沒選
    const extra = special(g, B, at, fine, range, c => !shown.has(nameOf(c)) && !off.has(nameOf(c))); if (extra) return extra;
    for (const lax of [0, 1, 2]) for (let t = 0; t < got.length; t++) {
      const a = got[A.turn++ % got.length], w = around(B, a);      // 年代、地方已經算在「像不像」裡
      const L = B.L.map((c, i) => [w[i] > 0 && !c.card.tier && (lax > 1 || (!just.has(c.h) && !shown.has(nameOf(c)) && (lax || !off.has(nameOf(c))))) && fine(c) ? w[i] : 0, c]).filter(x => x[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 40);
      if (L.length < (lax > 1 ? 1 : 8)) continue; const c = roll(L.map(([v, c]) => [v * (c.card.obscurity >= 3 ? 1.6 : 1), c])); A.why.set(c.i, [range, `依你所選 ${a} 挑出的`]); return c;
    }
    const near = B.L.filter((c, i) => W[i] > 0 && !c.card.tier && !VA.test(c.card.artist) && !no.has(nameOf(c)) && !kin(nameOf(c), got)); if (!near.length) return PLAY.genre.draw(g); K.unsee(near); return near.filter(c => c !== S.at)[rnd(near.length - 1)] || near[0];      // 附近的都看過了：清掉重來
  }
  // 原本那版的機會照舊：店裡在售 10%、IG 介紹過 10%、殿堂／流亡／異端各 3%、流行 5%。只挑星圖上有的，跟你選的越像機會越大；
  // 店裡在售、IG 介紹過的：先挑跟選的三位有關的；都沒有關係也照樣給（那一類店裡常常只有一兩張，只給有關的話搖滾會從一成掉到 1.3%），
  // 但話要照實說：落在亮起來的那一片（跟三位最像的那些）才說「也對上你選的」。主類型是這一類的一張都沒有（藍調、古典），才給副類型沾到的。給過一次這一趟就不再出現
  function special(g, B, at, fine, range, free) {
    const r = Math.random(), X = A.more.get(g) || {}, pull = (L, why, any) => { const own = L.some(c => K.main(c) === g), P = L.filter(c => (own ? K.main(c) === g : c.card.genres.includes(g)) && fine(c)), N = P.filter(c => at.get(c.i) > 0), c = N.length ? roll(N.map(c => [at.get(c.i), c])) : P[rnd(P.length)] || null;
      if (c) A.why.set(c.i, [range, any ? why : why + (maskOf(g, gotOf(range)).m[c.i] ? '，也對上你選的' : own ? '，跟你選的同一類' : `，也帶一點${g === 'world' ? '世界音樂' : NODE.get(g).zh}`)]); return c; };
    if (r < .1) return pull(X.shop || [], '店裡剛好有這張'); if (r < .2) return pull([...(X.reel || new Map()).keys()].map(i => K.C[i]), 'IG 介紹過');
    for (const [t, zh] of [['hall', '殿堂'], ['pearl', '流亡'], ['heresy', '異端']]) if (Math.random() < .03) return pull(B.L.filter(c => c.card.tier === t), `難得出現的「${zh}」`);
    return Math.random() < .05 ? pull(B.L.filter(c => !c.card.tier && c.card.classic >= 4 && c.card.accessibility <= 2 && c.card.obscurity <= 2 && at.get(c.i) > 0 && free(c)), `依你所選的${gotOf(range).length > 2 ? '三位' : ' ' + gotOf(range).join('、')}，挑一張大家都愛的`, true) : null;
  }
  const whyOf = c => { const r = A.why.get(c.i); return r && r[0] === S.range ? r[1] : ''; };      // 重選三位以後，上一組的說明不算數
  function more(g) {      // 店裡在售的、IG 介紹過的：背後先查好，抽的時候才來得及
    if (A.more.has(g)) return; const X = { shop: [], reel: new Map() }, find = k => K.byH?.get(K.code(k.artist, k.album)); A.more.set(g, X);
    void Promise.resolve(K.cfg.extras?.(g)).then(r => { if (!r) return; X.shop = (r.shop || []).map(find).filter(Boolean); for (const k of r.reel || []) { const c = find(k); if (c) X.reel.set(c.i, k.id); } }).catch(() => A.more.delete(g));
  }
  PLAY.artist = {
    type: 'artist', why0: '分類載不到', slide: false, show: 1000, first: '你想探索哪個領域？',
    get out() { return S.node ? '重選三位' : '回去選'; },
    start() { for (const k of ['four', 'past', 'pick', 'why']) A[k].clear(); void loadNames().catch(() => {}); },
    here: () => NODE.size > 0, load: () => K.loadTree(),
    open: id => !id || (K.ready && K.subs && !!names.m[kind(id)]), ok: id => !id || !id.includes('/') || (K.subs && !!names.m[kind(id)]), need: () => Promise.all([loadNames(), K.loadSubs()]),
    title: id => (id ? '這四位藝人中，誰最接近你的品味？' : '你想探索哪個領域？'), back: id => (id.includes('/') ? '上一位' : '換一類'), home: id => (id ? kind(id) : ''), step: id => (id ? `${NODE.get(kind(id)).zh}　${segs(id)} / 3` : ''),
    path: id => (id ? [NODE.get(kind(id)).zh, ...(id.includes('/') ? [gotOf(id).join('、')] : [])] : ['全部類型']),
    cells(id, keep) {
      if (!id) return NODE.get('').kids.map(k => ({ id: k.id, zh: k.zh, kids: 1, go: '進去' })); more(kind(id));
      const B = setOf(kind(id)), left = segs(id) < 3 ? 1 : 0; return fourOf(id, keep).map(a => ({ id: id + '/' + num(a), who: a, zh: a, art: lineOf(B, a) || ' ', kids: left, go: '選這位' }));
    },
    foot: id => (id ? { id, swap: true, zh: '這四位都不熟？換一批' } : null),
    hint: on => (S.node ? (scan.pin ? '再點一下選這位，點別的就換一位' : `點一下先${on ? '聽' : '看'}，再點一下選這位`) : scan.pin ? '再點一下進去，點別的就換一種' : `點一下先${on ? '聽' : '看'}，再點一下進去`),
    cols: ({ side }) => (S.node ? (side ? [2, 1] : [2]) : null),
    mask: id => (id.includes('/') && K.ready && K.subs ? maskOf(kind(id), gotOf(id)) : K.maskOf(kind(id))), glow: x => (x.who ? maskOf(kind(x.id), [x.who]) : K.maskOf(x.id)),      // 輪到誰，就亮他附近那一片
    rep: (x, not) => (x.who ? nextOf(songs(setOf(kind(x.id)), x.who).filter(c => !not?.has(c.i)), 2.4) || nextOf(songs(setOf(kind(x.id)), x.who), 2.4) || null : K.repOf(x.id, not)),
    // 這位能放的都放過了、別位還有沒放過的：先跳過，同一格每次播出來都要是新的一張（停在這位的時候照放）
    rest: x => !!x.who && scan.pin !== x && !!x.last && !x.redo && !unheard(x) && scan.L.some(y => y !== x && y.who && unheard(y)),
    at: c => scan.L.findIndex(x => (x.who ? x.who === nameOf(c) : false)), pick: (x, c) => { if (x.who) A.pick.set(x.id, c); },
    marks: id => id.split('/').map((_, i, a) => A.pick.get(a.slice(0, i + 1).join('/'))).filter(Boolean),
    // 換一批、重選三位：換掉的先記著，不要馬上又發到
    renew(id) { const was = A.four.get(id); if (was) { const p = A.past.get(id) || new Set(); was.forEach(a => p.add(a)); A.past.set(id, p); } A.four.delete(id); for (const M of [A.four, A.past, A.pick]) for (const k of [...M.keys()]) if (under(k, id)) M.delete(k); },
    draw, ban: () => (S.range.includes('/') ? gotOf(S.range) : []), why: c => whyOf(c), where: c => whyOf(c) || (S.range.includes('/') ? '你選的：' + gotOf(S.range).join('、') : NODE.get(kind(S.range) || K.main(c))?.zh || ''),
    reel: c => [...A.more.values()].map(X => X.reel.get(c.i)).find(Boolean) || '',
    _range: (g, L) => [g, ...L.map(num)].join('/'), _line: (g, a) => lineOf(setOf(g), a), _sub: (g, a) => sub(setOf(g), a), _dist: (g, a) => { const B = setOf(g), w = around(B, a), T = new Set(names.m[g]), m = new Map(); B.L.forEach((c, i) => { const x = nameOf(c); if (w[i] > (m.get(x) || 0)) m.set(x, w[i]); }); return nearOf(B, a).slice(0, 60).map(x => [x, +m.get(x).toFixed(3), T.has(x), placeOf(B, x)]); }, _near(g, a) { const B = setOf(g), T = new Set(names.m[g]), R = nearOf(B, a).filter(x => !kin(x, [a]) && songs(B, x).length); return [R.slice(0, 160).filter(x => T.has(x)).slice(0, 8), R.filter(x => !T.has(x)).slice(0, 8)]; },
  };

  // ── 二、心情選歌：五題，每個答案都配一首「選了它會往那邊走」的歌 ───────────────────────────
  // 出題、判定、抽卡都用站上現成那一套（index.html 的 DipMood）；心情叫什麼名字不寫出來，只讓人聽到、看到往哪邊去
  const M = { hit: new Set(), q: new Map(), lead: new Map(), pick: new Map(), mood: new Map(), of: new Map(), say: new Map(), mask: new Map(), list: new Map(), by: null, key: null, off: false, recent: [] };
  const ASKED = 'dipSkyAsked'; try { M.recent = JSON.parse(global.localStorage.getItem(ASKED) || '[]').filter(x => typeof x === 'string').slice(-24); } catch (_) {}      // 問過的題目記在瀏覽器裡：隔天再來，不會又先問同一題
  const mo = () => K.cfg.mood, ids = id => (id ? id.split('/') : []), AX = ['E', 'M', 'X', 'O', 'S'], len = o => Math.hypot(...AX.map(k => o[k] || 0)), unit = o => { const m = len(o) || 1; return Object.fromEntries(AX.map(k => [k, (o[k] || 0) / m])); };
  async function bank() {      // 每張有寫好的話的唱片，對到星圖上的那一顆
    await mo().api.load(); if (M.by || !K.ready) return; const by = new Map(), B = mo().bank; for (const k of Object.keys(B.passages)) { const v = B.cards[k], c = v && K.byH.get(K.code(v.a, v.b)); if (c) by.set(k, c); } M.key = new Map([...by].map(([k, c]) => [c.i, k])); M.by = by;
  }
  function asked(id) {      // 這一步問哪一題（退回來還是同一題）；最近問過的先不問：開頭兩題避開 24 題，後面三題避開 10 題（再多，判定就不準了）
    if (!M.q.has(id)) { const got = ids(id), used = got.map(x => x.slice(0, x.lastIndexOf('-'))), f = mo().api.nextQuestion, past = M.recent.filter(x => !used.includes(x)), q = f(got, [...used, ...(got.length < 2 ? past : past.slice(-10))]) || f(got, used); M.q.set(id, q); M.recent = [...M.recent.filter(x => x !== q.id), q.id].slice(-24); try { global.localStorage.setItem(ASKED, JSON.stringify(M.recent)); } catch (_) {} } return M.q.get(id);
  }
  function rank(L) {      // 答到這裡最像哪幾種心情：剛選的那個答案算兩份
    const api = mo().api, all = unit(api.vectorOf(L)), one = unit(api.vectorOf(L.slice(-1))), v = Object.fromEntries(AX.map(k => [k, all[k] + 2 * one[k]])), m = len(v), T = mo().quiz.targets, R = Object.entries(T).filter(([k]) => k[0] !== '_' && k !== 'balance').map(([k, t]) => [k, m < .2 ? 9 : Math.hypot(...AX.map(a => v[a] * 2.4 / m - (t[a] || 0)))]).sort((a, b) => a[1] - b[1]); return m < .2 ? [['balance', 0], ...shuffle(R)] : R;
  }
  function leads(id) {      // 四個答案各往哪種心情走：盡量四種都不一樣，聽起來才有得選
    if (M.lead.has(id)) return M.lead.get(id); const q = asked(id), R = q.o.map((_, i) => rank([...ids(id), `${q.id}-${i}`])), out = [], used = new Set(); for (const i of [...R.keys()].sort((a, b) => R[a][0][1] - R[b][0][1])) { const x = R[i].find(([m, d]) => !used.has(m) && d < R[i][0][1] + .9) || R[i][0]; used.add(x[0]); out[i] = x[0]; } M.lead.set(id, out); return out;
  }
  const listOf = m => { if (!M.list.has(m)) M.list.set(m, [...M.by].filter(([k]) => mo().bank.passages[k][m]).map(x => x[1]).sort((a, b) => fame(b.card) - fame(a.card))); return M.list.get(m); };
  function moodMask(L) { if (!M.by) return { m: null, n: K.C.length }; const key = L.join(); if (!M.mask.has(key)) { const m = new Uint8Array(K.C.length); let n = 0; for (const [k, c] of M.by) if (!L.length || L.some(x => mo().bank.passages[k][x])) { m[c.i] = 1; n++; } M.mask.set(key, { m, n }); } return M.mask.get(key); }
  // 答越多，亮的範圍越小：全部有話的 → 最近的六種、四種、三種、兩種心情 → 抽到的那一種
  const moodsAt = id => (M.mood.has(id) ? [M.mood.get(id)] : segs(id) ? rank(ids(id)).slice(0, [6, 4, 3, 2, 1][segs(id) - 1]).map(x => x[0]) : []);
  const scenes = L => new Set(L.map(x => mo().quiz.scenes?.[x]).filter(Boolean));
  function said(c) {      // 這張配哪一段話：抽到的照抽卡那一套挑，旁邊的挑同一種心情那段；同一趟裡看過的就不再換，退回去還是原來那段
    const k = c && M.key?.get(c.i), r = S.range, at = r + '|' + c?.i; if (!k) return null; if (M.say.has(at)) return M.say.get(at); const P = mo().bank.passages[k], m = [M.mood.get(r), M.of.get(c.i), ...moodsAt(r)].find(x => x && P[x]); if (!m) return null; const L = ids(r), t = mo().api.passageOf(k, m, L.length ? mo().api.vectorOf(L) : null, scenes(L)) || null; M.say.set(at, t); return t;
  }
  const plays = c => !E.mute(c) && c.card.accessibility < 5;      // 選單上會放的：有試聽、不是純噪音那種
  // 先照常抽，抽到聽過的才換：先換沒聽過的，再換不是剛剛才聽的，都要是選單會放的那種。只說「先抽沒聽過的」的話，玩個六、七輪以後會一直抽到選單從來不放的那幾張
  function moodDraw(range) {
    const api = mo().api, L = ids(range), md = api.classify(L), v = api.vectorOf(L), just = late(); let swap = false;
    for (let i = 0; i < 80; i++) {
      const r = api.pickCard(md, mo().seen(), v, scenes(L)), c = r && M.by.get(r.key); if (!c || (c === S.at && i < 79)) continue;
      if (!swap && played.has(c.h)) { swap = true; continue; } if (swap && i < 70 && (!plays(c) || (i < 40 ? played : just).has(c.h))) continue;
      const at = range + '|' + c.i; M.mood.set(range, r.mood); if (!M.say.has(at)) M.say.set(at, r.passage); M.hit.add(at); return c;
    }
    return null;
  }
  const fresh = () => { for (const k of ['q', 'lead', 'pick', 'mood', 'of', 'say']) M[k].clear(); M.hit.clear(); };
  PLAY.quiz = {
    type: 'quiz', why0: '題目載不到', slide: false, show: 1000, talk: true, late: true, first: '心情選歌', out: '重新作答', start: fresh, how: '旁邊每一張，也都有一段話',
    here: () => M.off && !!mo()?.api.ready, load: async () => { if (!mo()) throw new Error('mood'); const [on] = await Promise.all([mo().online(), mo().api.loadQuiz()]); if (on) throw Object.assign(new Error('online'), { sky: '後台切成線上版' }); M.off = true; void bank().catch(() => {}); },
    open: () => true, ok: () => !!M.by, need: bank,
    title: id => asked(id).q, back: () => '上一題', home: () => '', step: id => `${segs(id) + 1} / 5`, path: (id, c) => (c && M.hit.has(id + '|' + c.i) && segs(id) > 4 ? ['五個答案，落在這一張'] : []), where: () => '',
    cells(id) { const q = asked(id), to = leads(id); return q.o.map((t, i) => ({ id: (id ? id + '/' : '') + q.id + '-' + i, zh: t, say: `「${t}」配的歌`, mood: to[i], cls: 'say', kids: segs(id) < 4 ? 1 : 0, go: '選這個' })); },
    hint: on => (scan.pin ? '再點一下選這個，點別的就換一首' : `點一下先${on ? '聽' : '看'}，再點一下選這個`), cols: ({ side }) => (side ? [1, 2] : [1]),
    mask: id => moodMask(moodsAt(id)), glow: x => moodMask([x.mood]),
    // 輪播不放硬蕊度 5 的（純噪音那種，第一題就轟一段會嚇跑人）；最後抽得到，旁邊也逛得到
    rep(x, not) { if (!M.by) return null; const L = listOf(x.mood).filter(plays), P = L.filter(c => !not?.has(c.i)), c = nextOf(P.length ? P : L, 1.4); if (c) M.of.set(c.i, x.mood); return c; },
    pick: (x, c) => { M.pick.set(x.id, c); }, marks: id => ids(id).map((_, i, a) => M.pick.get(a.slice(0, i + 1).join('/'))).filter(Boolean),
    renew: id => { if (!id) fresh(); }, draw: moodDraw, words: said,
  };
})(window);

// 混著抽：從寫好的解答裡，挑三份最合這三個答案的（題目可以來自不同組）。網頁跟測試共用 match()
export const MAP = {      // 每個選項在講哪些事
  sleep: ['regret shy', 'work worry', 'joy', 'want joy'], unsent: ['friend miss', 'love worry', 'work shy', 'love hide'], delay: ['dream', 'dream hide', 'tired', 'tired dream'],
  lie: ['hide', 'tired', 'shy', 'shy'], praise: ['work proof', 'family proof', 'love', 'joy'], closet: ['ex miss', 'miss', 'want joy', 'joy'],
  leave: ['tired work', 'family tired', 'work dream', 'joy want'], reread: ['love worry', 'work worry', 'worry love', 'hide regret love'], bday: ['ex love lonely', 'joy', 'friend joy', 'lonely shy'],
  search: ['ex miss', 'hide', 'proof', 'miss joy'], bestie: ['friend miss', 'friend miss', 'friend regret', 'friend joy'], hear: ['tired care', 'work proof', 'tired', 'hurt hide'],
  cry: ['tired care', 'family miss', 'ex miss', 'care hide'], news: ['friend', 'family', 'ex miss', 'hide lonely'], askme: ['hide tired', 'work proof', 'ex', 'shy'],
  sulk: ['work hurt', 'family hurt', 'regret', 'joy hurt'], bump: ['love ex shy', 'work', 'miss proof shy', 'friend hurt'], after: ['regret worry shy', 'tired hide', 'lonely', 'joy friend'],
  win: ['tired work', 'family care', 'hide worry', 'want tired'], vent: ['hide hurt', 'joy hide', 'care friend', 'tired joy'], notice: ['tired hide', 'want shy', 'tired proof care', 'love hide'] };
const W = { ex: 3, love: 3, family: 3, friend: 2.5, work: 2.5, dream: 2.5, tired: 2, proof: 2, shy: 2, regret: 2, miss: 1.5, hide: 1.5, lonely: 1.5, worry: 1.5, care: 1.5, hurt: 1.5, joy: 1.5, want: 1 };
const SAY = [['ex', /那段感情|上一段|走了以後|結束|分開|分手|散了/, 4], ['ex love', /那個人|那段感情|分開|戀愛|喜歡過/, 5], ['love', /另一半|對象|喜歡的人|喜歡上/, 5], ['family', /家裡|爸|媽|長輩|老家|家人|親戚/, 5], ['work', /公司|上班|工作|主管|同事|開會|客戶/, 2.5], ['friend', /朋友|死黨/, 1]];      // 解答提到這種事，玩家卻沒選到，就是講錯人：扣幾分
export function match(all, picks, NO, n = 3) {      // picks = [[題目, 第幾個], …]
  const NOT = picks.map(([q, o]) => new RegExp(NO[q][o]));
  const P = picks.map(([q, o]) => MAP[q][o].split(' ')), T = new Set(P.flat()), key = picks.map(p => p.join(''));
  const out = []; for (const x of all) {
    if (x.no) continue; const body = x.say + x.now, full = body + x.al + x.next; if (NOT.some(r => r.test(full))) continue;
    const own = x.src.map(p => p.join('')), tags = x.src.map(([q, o]) => MAP[q][o].split(' ')); let s = 0, hit = 0;
    P.forEach((ts, i) => { if (own.includes(key[i])) { s += 5; hit++; return; } const b = Math.max(0, ...tags.map(u => u.reduce((a, t) => a + (ts.includes(t) ? W[t] : 0), 0))); if (b) hit++; s += Math.min(b, 4); });
    let off = 0; for (const [ts, re, bad] of SAY) { const on = ts.split(' ').some(t => T.has(t)); if (!re.test(body)) continue; if (on) s += 1; else off += bad; }
    out.push({ x, s: s - off, hit, off, own: own.filter(k => key.includes(k)).length });
  }
  out.sort((a, b) => b.s - a.s || (a.x.id < b.x.id ? -1 : 1)); return out.slice(0, n);
}

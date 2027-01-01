// game-lab/plant-core.js — v9 盆栽養成的純函式（SPEC v9 §4；設計 dev/v9/design/P1.md §5、兩份評審的補正）。
//   UMD：瀏覽器掛 window.DipLabPlant；node 用 require。沒有 DOM、沒有 Math.random、沒有 Date；同輸入＝同輸出。
//   只管存檔裡 save.plant 那一小塊：檢查、澆水、打完一位記帳、畫面要畫什麼。這一趟的錢、聲望、包包、對決一個數字都不碰。
//
// 存檔那一塊（save.plant；開關 C.v9.plant.on 關著就不會有這個鍵）：
//   v     這一小塊自己的格式編號（1）
//   st    階段 0–5：小芽、小苗、長葉、茂盛、花苞、開花了
//   g     這一階已經長了幾格（0 到「這一階要幾格」−1；第 5 階固定 0）
//   w     水還夠幾位（0＝乾的）
//   buds  花苞的顏色，一位一顆、最多五顆：['o','c',…]（第 3 階長一格多一顆；第 4 階前 g 顆開成花；第 5 階五朵全開）
//   ear   這一盆聽過的：經典、冷門、硬蕊各幾手（不管土濕不濕都記）；heard＝從第一盆到現在總共幾手
//   col   開花時定下來的花色（五朵裡最多的；一樣多取比較晚冒出來的）；還沒開＝null
//   at    最後記過帳的那一位：'<這一趟的標籤>#<第幾位>'（同一位說情再打、重新整理都不會重複算）
//   pend  還沒演的長大：{ st, g }＝長之前的樣子（回到來客畫面才演；演完清掉）
//   wn    總共澆過幾次；said＝第一次澆水之後老闆那一句講過了沒；seen＝出水滴之後、還沒澆之前送走幾位；hint＝老闆提醒過了沒（第二段用）
//   n／got／last／win／kind：分株幾次、三種花色各開過幾次（小卡「開過的花」那三格）、上一次搬去窗邊那一盆算什麼顏色、窗邊那盆的五朵（照原來每一朵的顏色；還沒分株過＝[]）、品種
//
// 介面：
//   cfgOf(cfg)             → 補齊數字的設定（need、water、start、unlockPos）
//   def(cfg)               → 一份預設的存檔塊
//   fix(p, cfg)            → 檢查過的存檔塊（壞的欄位換預設；整塊壞掉整塊換）；回的是新物件
//   needOf(st, cfg)        → 這一階要幾格才升階（第 5 階＝0）
//   canWater(p)            → 土乾、還沒開完花＝可以澆
//   water(p, cfg)          → 澆水（改 p）；澆了回 true
//   mainAttr(log)          → 這一場你出最多的屬性（一樣多照經典、冷門、硬蕊取前面的）；沒有＝null
//   tick(p, cfg, ev)       → 打完一位記帳（改 p）。ev＝{ at, log, open }；回 null（這一位算過了）或 { grew, up, from:{st,g}, st, g, bud, bloom }
//   canSplit(p)            → 五朵全開＝可以分株
//   split(p)               → 分株（改 p）：開花的那一盆搬去窗邊（win＝那五朵的顏色）、小盆換小芽（第 0 階、乾的）、「開過的花」那一色加一；回 { col, win, from:{st,g,buds} }｜null
//   hintDue(p, cfg)        → 老闆該不該提醒澆水（出水滴之後送走 hintAfter 位還沒澆；講過就不再提）
//   left(p, cfg)           → 這一階還差幾位
//   lead(buds)             → 五顆裡最多的顏色（一樣多取比較晚的）
//   look(p)                → 畫面要的樣子 { st, g, wet, buds:'coh…', win:'coh…'（窗邊那盆的五朵；沒有＝''） }
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DipLabPlant = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ATTRS = ['c', 'o', 'h'];
  var TOP = 5;                                             // 最後一階：開花了
  var BUD_ST = 3, FLOWER_ST = 4, BUD_MAX = 5;              // 第 3 階一位一顆花苞、第 4 階一位開一朵
  var DEF = { need: [1, 1, 2, 5, 5], water: 3, start: 1, unlockPos: 2, hintAfter: 1 };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function nat(x, max) { var n = Number(x); if (!isFinite(n) || n < 0) return 0; n = Math.floor(n); return max != null && n > max ? max : n; }
  function attr(x) { return ATTRS.indexOf(x) >= 0 ? x : null; }
  function cfgOf(cfg) {
    cfg = isObj(cfg) ? cfg : {};
    var need = Array.isArray(cfg.need) && cfg.need.length === TOP && cfg.need.every(function (n) { return Number.isInteger(n) && n > 0; }) ? cfg.need.slice() : DEF.need.slice();
    need[BUD_ST] = BUD_MAX; need[FLOWER_ST] = BUD_MAX;      // 花苞、花一位一顆共五顆：這兩階固定 5 格（畫法只有五個位置）
    return {
      need: need,
      water: Number.isInteger(cfg.water) && cfg.water > 0 ? Math.min(5, cfg.water) : DEF.water,
      start: Number.isInteger(cfg.start) && cfg.start >= 0 && cfg.start < TOP ? cfg.start : DEF.start,
      unlockPos: Number.isInteger(cfg.unlockPos) && cfg.unlockPos >= 1 ? cfg.unlockPos : DEF.unlockPos,
      hintAfter: Number.isInteger(cfg.hintAfter) && cfg.hintAfter >= 1 ? cfg.hintAfter : DEF.hintAfter
    };
  }
  function needOf(st, cfg) { var K = cfgOf(cfg); return st >= 0 && st < TOP ? K.need[st] : 0; }
  function tri(x) { x = isObj(x) ? x : {}; return { c: nat(x.c), o: nat(x.o), h: nat(x.h) }; }
  function def(cfg) {
    var K = cfgOf(cfg);
    return { v: 1, st: K.start, g: 0, w: 0, buds: [], ear: { c: 0, o: 0, h: 0 }, heard: 0, col: null, at: '', pend: null,
      n: 0, got: { c: 0, o: 0, h: 0 }, last: null, win: [], wn: 0, seen: 0, hint: false, said: false, kind: 0 };
  }
  // 這一階、長了 g 格的時候，buds 應該有幾顆
  function budCount(st, g) { return st < BUD_ST ? 0 : st === BUD_ST ? g : BUD_MAX; }
  function fix(p, cfg) {
    var K = cfgOf(cfg), d = def(K);
    if (!isObj(p)) return d;
    var st = Number(p.st);
    if (!Number.isInteger(st) || st < 0 || st > TOP) return d;        // 階段壞掉＝整塊壞掉
    var need = st < TOP ? K.need[st] : 0;
    var o = d;
    o.st = st;
    o.g = st >= TOP ? 0 : nat(p.g, Math.max(0, need - 1));
    o.w = nat(p.w, 5);
    var buds = (Array.isArray(p.buds) ? p.buds : []).filter(function (a) { return !!attr(a); }).slice(0, BUD_MAX);
    var want = budCount(o.st, o.g);
    while (buds.length < want) buds.push('c');                        // 少了（舊資料、手改過）：補經典的藍，畫面不會缺一顆
    o.buds = buds.slice(0, want);
    o.ear = tri(p.ear); o.heard = nat(p.heard);
    o.col = o.st >= TOP ? (attr(p.col) || lead(o.buds)) : null;
    o.at = atKey(p.at);
    o.pend = fixPend(p.pend, o, K);
    o.n = nat(p.n); o.got = tri(p.got); o.last = attr(p.last);
    var win = (Array.isArray(p.win) ? p.win : []).filter(function (a) { return !!attr(a); }).slice(0, BUD_MAX);
    o.win = win.length === BUD_MAX ? win : [];                         // 窗邊那盆：五朵都在才算（缺的、壞的＝當成還沒搬過）
    o.wn = nat(p.wn); o.seen = nat(p.seen); o.hint = p.hint === true; o.said = p.said === true; o.kind = 0;
    return o;
  }
  // at 的長度上限（fix 與 tick 用同一支，存進去的跟拿來比的永遠一樣；超過 80 字留後面 80 字＝留住「#第幾趟#第幾位」那一段，前面的種子切掉）
  function atKey(x) { return typeof x !== 'string' ? '' : x.length > 80 ? x.slice(-80) : x; }
  // 還沒演的長大：長之前的樣子要比現在小（或同階少幾格）；不合理就丟掉（直接看到現在的樣子）
  function fixPend(q, o, K) {
    if (!isObj(q)) return null;
    var st = Number(q.st), g = Number(q.g);
    if (!Number.isInteger(st) || st < 0 || st > TOP || !Number.isInteger(g) || g < 0) return null;
    if (st < TOP && g >= K.need[st]) return null;
    if (st > o.st || (st === o.st && g >= o.g)) return null;
    return { st: st, g: g };
  }
  function canWater(p) { return !!p && p.st < TOP && !(p.w > 0); }
  function water(p, cfg) {
    if (!canWater(p)) return false;
    p.w = cfgOf(cfg).water; p.wn = nat(p.wn) + 1; p.seen = 0;
    return true;
  }
  // 這一場你每一手出的屬性，最多的那個（duel.log 每一筆的 pAttr）
  function tally(log) {
    var n = { c: 0, o: 0, h: 0 };
    (Array.isArray(log) ? log : []).forEach(function (l) { var a = l && attr(l.pAttr); if (a) n[a]++; });
    return n;
  }
  function mainAttr(log) {
    var n = tally(log), best = null;
    ATTRS.forEach(function (a) { if (n[a] > 0 && (best == null || n[a] > n[best])) best = a; });   // 一樣多：照經典、冷門、硬蕊取前面的
    return best;
  }
  // 五顆裡最多的顏色；一樣多取比較晚冒出來的
  function lead(buds) {
    var n = { c: 0, o: 0, h: 0 }, lastAt = { c: -1, o: -1, h: -1 }, best = null;
    (Array.isArray(buds) ? buds : []).forEach(function (a, i) { if (attr(a)) { n[a]++; lastAt[a] = i; } });
    ATTRS.forEach(function (a) { if (n[a] > 0 && (best == null || n[a] > n[best] || (n[a] === n[best] && lastAt[a] > lastAt[best]))) best = a; });
    return best;
  }
  // 打完一位：ev＝{ at:'<這一趟>#<第幾位>', log: duel.log, open: 可以澆了沒（新帳號第 1 位之前＝false） }
  function tick(p, cfg, ev) {
    ev = ev || {};
    var K = cfgOf(cfg), at = atKey(ev.at);
    if (at && p.at === at) return null;                                // 一位只算一次（說情再打、重新整理）
    if (at) p.at = at;
    var n = tally(ev.log), hands = n.c + n.o + n.h, main = mainAttr(ev.log);
    p.ear.c += n.c; p.ear.o += n.o; p.ear.h += n.h; p.heard = nat(p.heard) + hands;   // 聽過的：不管土濕不濕都記
    var out = { grew: false, up: false, from: { st: p.st, g: p.g }, st: p.st, g: p.g, bud: null, bloom: false };
    if (p.st >= TOP) return out;                                       // 開完花：不再長、不耗水
    if (!(p.w > 0)) { if (ev.open !== false && !p.hint) p.seen = nat(p.seen) + 1; return out; }   // 土乾的：不長
    p.w -= 1; p.g += 1; out.grew = true;
    if (p.st === BUD_ST) { out.bud = main || 'c'; p.buds.push(out.bud); if (p.buds.length > BUD_MAX) p.buds = p.buds.slice(0, BUD_MAX); }
    if (p.g >= K.need[p.st]) {
      p.st += 1; p.g = 0; out.up = true;
      if (p.st >= TOP) { p.col = lead(p.buds) || 'c'; p.w = 0; out.bloom = true; }   // 五朵全開：定花色；開花期間不用澆
    }
    out.st = p.st; out.g = p.g;
    if (!p.pend) p.pend = { st: out.from.st, g: out.from.g };          // 還沒演的留最早那一個樣子（連著幾位沒回來客畫面也只演一次）
    return out;
  }
  // 分株（P11 簡化版）：五朵全開才行。開花的那一盆搬去窗邊（五朵照原來的顏色）、小盆換一株小芽從頭長、「開過的花」那一色亮一格。不給回禮、不換大壺
  function canSplit(p) { return !!p && p.st >= TOP; }
  function split(p) {
    if (!canSplit(p)) return null;
    var buds = (Array.isArray(p.buds) ? p.buds : []).filter(function (a) { return !!attr(a); }).slice(0, BUD_MAX);
    var col = attr(p.col) || lead(buds) || 'c';
    while (buds.length < BUD_MAX) buds.push(col);
    var out = { col: col, win: buds.slice(), from: { st: p.st, g: p.g, buds: buds.join('') } };
    p.n = nat(p.n) + 1; p.got = tri(p.got); p.got[col] += 1; p.last = col; p.win = buds.slice();
    p.st = 0; p.g = 0; p.w = 0; p.buds = []; p.ear = { c: 0, o: 0, h: 0 }; p.col = null; p.pend = null; p.seen = 0;   // heard（一輩子聽過幾手）、wn、said、hint 留著
    return out;
  }
  // 老闆提醒澆水（P6）：出水滴之後送走 hintAfter 位還沒澆；一輩子一次（hint）
  function hintDue(p, cfg) { return !!p && !p.hint && canWater(p) && nat(p.seen) >= cfgOf(cfg).hintAfter; }
  function left(p, cfg) { var K = cfgOf(cfg); return p.st >= TOP ? 0 : Math.max(0, K.need[p.st] - p.g); }
  // 畫面要的樣子（shop-props 盆栽那一段吃這個）；old＝{st,g}（還沒演的長大：長之前的樣子）
  function look(p, old) {
    var st = old ? old.st : p.st, g = old ? old.g : p.g;
    return { st: st, g: g, wet: old ? true : p.w > 0, buds: (p.buds || []).slice(0, budCount(st, g)).join(''), win: (Array.isArray(p.win) && p.win.length === BUD_MAX ? p.win : []).join('') };
  }

  return { VERSION: 'plant-core-2', ATTRS: ATTRS, TOP: TOP, BUD_ST: BUD_ST, FLOWER_ST: FLOWER_ST, BUD_MAX: BUD_MAX, DEF: DEF,
    cfgOf: cfgOf, atKey: atKey, def: def, fix: fix, needOf: needOf, budCount: budCount, canWater: canWater, water: water,
    tally: tally, mainAttr: mainAttr, lead: lead, tick: tick, canSplit: canSplit, split: split, hintDue: hintDue, left: left, look: look };
});

// game-lab/fx.js：品味對決・試做版：聲光（Agent C）。SPEC §5.1、§5.2、§5.3、§7.3。
// window.DipLabFx：WebAudio 合成音效（不載任何音檔）、試聽播放（fetch → decodeAudioData → BufferSource）、
// 震屏／打擊停頓／閃白／飄字／蓋章、encounterFx 移植、傳說藏家蓋章出場。
// 規則：
//  - 音效與音樂共用 fx.js **自己的** AudioContext（v2 B13：不再借 DipPlayer.audioContext()：DipPlayer 切背景時會把它 close 掉）。
//    DipPlayer 只借全站的聲音偏好 autoplayPreference。**絕不 DipPlayer.mount**。
//  - 切背景（visibilitychange hidden）：記下正在放的那張、真的停掉、suspend()；回來後下一次觸碰 resume() 並從頭放（B13）。
//    playing() 同時檢查 ctx.state === 'running'，「播放中」永遠是真的（B05／B13）。
//  - 「有聲音」的手勢（unlockFromGesture(true)、setSound(true)）：navigator.audioSession.type='playback'，舊 iOS 用循環靜音 <audio> 後備（B05）。
//  - 第 I 波 §4.2-7：背景音樂（play 的 session:'ambient'）換首時把 session 切成 'ambient'（跟著 iPhone 靜音鍵；舊 iOS 收掉循環靜音 <audio>）；
//    其他（玩家點的試聽、勝利曲、劇本）換首時切回 'playback'。只在換首那一下切，正在放的那首不切（避免系統打斷）。
//    v6-6（店主 11-28 聽不到輪播）：BGM_MUTE_SWITCH 關＝背景音樂也用 'playback'、不跟靜音鍵（session:'ambient' 只剩「這首是背景音樂」的記號）；
//    背景音樂淡入 1.2 秒、淡出約 0.8 秒（換曲、停、⏸ 關聲音、尾巴）全走 GainNode（iOS 的 audio.volume 唯讀，不用它）；context 卡住＝不算在響（audible／soundState）。
//    離開背景音樂的畫面時 ui 叫 sessionPlayback() 切回 'playback'（對決音效不跟著靜音鍵）。切背景時 play() 不出聲、只記下那張（回前景點一下從頭放）。
//  - 這次造訪呼叫過 unlockFromGesture(true)（或在 🔊 開關上打開）且偏好為 'on' 才出聲。
//  - 動畫永遠不等音樂；抓檔 2.5 s 內沒好就放棄這次換歌。
//  - 所有浮層 pointer-events:none。prefers-reduced-motion：不震、不閃白，改 150 ms 淡入。
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  // LRU_MAX：存「抓下來的原始檔」（每首約 1 MB）；DEC_MAX：解碼後的 PCM（每首約 10 MB）只留目前＋下一首
  //   第 I 波 §4.2-9：原始檔快取跟著背景音樂的佇列長度（music.cacheFor(n)＝max(6, min(12, n))；包包 ≤12 張第二輪起 0 下載）；DEC_MAX 不動
  const MASTER = 0.35, MUSIC_VOL = 0.5, GIVE_UP_MS = 2500, LRU_MAX = 6, LRU_TOP = 12, DEC_MAX = 2, IDLE_MS = 1500;
  // v6 試玩回饋 6（店主 11-28「店內自由活動時沒有播出背包內的唱片；收音機那邊正在播放但沒有背景音樂；確保背景音樂可以淡入淡出」）：
  //   BGM_MUTE_SWITCH：背景音樂換首時要不要把 audioSession 切成 'ambient'（跟著 iPhone 靜音鍵）。第 I 波是 true；iPhone 側邊靜音（多數人常態開著）時
  //     ambient 整個被系統靜音、試聽機／勝利曲／對決音效（'playback'）照響，畫面卻照寫「正在播放」＝店主聽不到輪播的根因 → 關掉，背景音樂跟其他音樂一樣用 'playback'。
  //     （music.play 的 session:'ambient' 照舊是「這首是背景音樂」的記號：ui 認輪播那首、⏸ 關背景音樂、閒置停都看它）
  //   BGM_OUT_MS：背景音樂那首淡出（換曲、停、⏸ 關聲音、離開輪播畫面；約 0.8 秒）；STUCK_MS：有一首在放、AudioContext 卻一直沒跑（iOS 被別的音訊打斷成 'interrupted'、
  //     resume 不在手勢裡被擋）超過這麼久＝當成沒在響（playing／audible 為 false、soundState 回 'locked'＝收音機旁「點我放歌」，點一下 resume）
  const BGM_MUTE_SWITCH = false, BGM_OUT_MS = 800, STUCK_MS = 1500;
  const nowMs = () => { try { return performance.now(); } catch (_) { return Date.now(); } };
  const S = {
    ctx: null, own: null, master: null, noise: null, pink: null,
    unlocked: false, localPref: 'off',
    rain: null, speed: 1,
    soundCbs: new Set(), toggles: new Set(), resumeCard: null,
  };
  const DP = () => (window.DipPlayer && typeof window.DipPlayer.audioContext === 'function') ? window.DipPlayer : null;

  // ---------------------------------------------------------------- CSS（只放 fx 自己的浮層；遇敵 CSS 逐字搬自 roguelike.html L187–203）
  const CSS = `
  .rpg-excl{position:absolute;left:11px;top:-24px;font-size:15px;font-weight:900;line-height:18px;color:#c11628;background:#fff;border:2px solid #111;padding:0 5px;animation:rpgExcl .18s steps(2,end);z-index:40;pointer-events:none;}
  @keyframes rpgExcl{0%{transform:translateY(6px);opacity:0;}100%{transform:none;opacity:1;}}
  .enc-ov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;pointer-events:none;}
  .enc-ov .enc-flash{position:absolute;top:0;right:0;bottom:0;left:0;background:#fff;opacity:0;}
  .enc-ov.flash .enc-flash{animation:encFlash .22s steps(1,end) 3;}
  @keyframes encFlash{0%{opacity:1;}50%{opacity:0;}100%{opacity:0;}}
  .enc-ov .enc-bars{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;flex-direction:column;}
  .enc-ov .enc-bars i{flex:1;background:#000;transform:translateX(-101%);}
  .enc-ov .enc-bars i:nth-child(even){transform:translateX(101%);}
  .enc-ov.bars .enc-bars i{animation:encBar .5s steps(6,end) forwards;}
  .enc-ov.bars .enc-bars i:nth-child(2),.enc-ov.bars .enc-bars i:nth-child(7){animation-delay:.04s;}
  .enc-ov.bars .enc-bars i:nth-child(3),.enc-ov.bars .enc-bars i:nth-child(6){animation-delay:.08s;}
  .enc-ov.bars .enc-bars i:nth-child(4),.enc-ov.bars .enc-bars i:nth-child(5){animation-delay:.12s;}
  @keyframes encBar{to{transform:translateX(0);}}
  .enc-ov.black{background:#000;} .enc-ov.black .enc-bars{display:none;}
  .enc-ov.out{transition:opacity .35s;opacity:0;pointer-events:none;}
  .enc-ov.soft{background:#000;opacity:0;transition:opacity .15s;} .enc-ov.soft.on{opacity:1;}
  /* 傳說藏家開場（roguelike.html L521–535 逐字搬；位置改 fixed＋不吃點擊） */
  @keyframes bossMaskIn{0%{opacity:0;}100%{opacity:1;}}
  @keyframes bossStamp{0%{transform:scale(3);opacity:0;}55%{transform:scale(.92);opacity:1;}75%{transform:scale(1.06);}100%{transform:scale(1);}}
  @keyframes bossLine{0%{transform:scaleX(0);}100%{transform:scaleX(1);}}
  @keyframes bossShake{0%,100%{transform:translate(0,0);}20%{transform:translate(-6px,2px);}40%{transform:translate(5px,-3px);}60%{transform:translate(-4px,-2px);}80%{transform:translate(3px,2px);}}
  @keyframes bossGlow{0%,100%{text-shadow:0 0 0 rgba(184,134,11,0);}50%{text-shadow:0 0 26px rgba(184,134,11,.75);}}
  .bossmask{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481000;background:rgba(255,255,255,.97);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;animation:bossMaskIn .25s;pointer-events:auto;touch-action:manipulation;cursor:pointer;font-family:'Space Mono','Noto Sans TC',monospace;}
  .bossmask.out{opacity:0;transition:opacity .45s;}
  .bossmask .bline{width:min(320px,70vw);height:2px;background:#b8860b;transform-origin:left;animation:bossLine .5s .15s both;}
  .bossmask .bline.r{transform-origin:right;}
  .bossmask .bemoji{font-size:64px;line-height:1;animation:bossStamp .6s .1s both cubic-bezier(.2,1.4,.4,1);}
  .bossmask .btitle{font-size:32px;font-weight:700;letter-spacing:.35em;text-indent:.35em;color:#111;animation:bossStamp .55s .35s both cubic-bezier(.2,1.4,.4,1),bossGlow 1.2s .9s infinite;}
  @keyframes bossSub{0%{transform:scale(1.6);opacity:0;}100%{transform:none;opacity:1;}}
  .bossmask .bsub{font-size:13px;color:#b8860b;letter-spacing:.14em;font-weight:700;animation:bossSub .4s .62s both ease-out;max-width:90vw;white-space:nowrap;}
  body.boss-shake #app>#stage,body.boss-shake #app>#panel{animation:bossShake .5s .55s;}   /* 頂欄不震（不會被推出右緣） */
  /* 飄字／蓋章／閃白 */
  .dlfx-layer{position:fixed;top:0;right:0;bottom:0;left:0;pointer-events:none;z-index:2147480000;overflow:hidden;}
  .dlfx-float{position:fixed;transform:translate(-50%,-100%);text-align:center;pointer-events:none;white-space:nowrap;
    font-family:'Space Mono','Noto Sans TC',monospace;font-weight:700;line-height:1;color:#c11628;
    text-shadow:0 2px 0 #fff,2px 0 0 #fff,-2px 0 0 #fff,0 -2px 0 #fff,0 3px 6px rgba(0,0,0,.35);}
  .dlfx-float .n{font-size:32px;letter-spacing:-.02em;}
  .dlfx-float.big .n{font-size:40px;}
  .dlfx-float .s{display:block;font-size:12px;margin-top:3px;color:#111;font-weight:700;letter-spacing:0;}
  .dlfx-float.toE{color:#b8860b;} .dlfx-float.toP{color:#c11628;}
  .dlfx-float.small .n{font-size:13px;} .dlfx-float.small{color:#2e7d52;}
  .dlfx-float.small.qi{color:#b8860b;} .dlfx-float.small.neg{color:#888;}
  .dlfx-stamp{position:fixed;transform:translate(-50%,-50%) rotate(-6deg);pointer-events:none;white-space:nowrap;
    font-family:'Space Mono','Noto Sans TC',monospace;font-weight:900;font-size:26px;letter-spacing:.06em;line-height:1.1;
    padding:4px 12px;border:3px solid currentColor;background:rgba(255,255,255,.92);color:#b8860b;text-align:center;}
  .dlfx-stamp small{display:block;font-size:13px;font-weight:700;letter-spacing:.1em;margin-top:2px;}
  .dlfx-stamp.gold{color:#b8860b;} .dlfx-stamp.red{color:#c11628;} .dlfx-stamp.grey{color:#666;} .dlfx-stamp.blue{color:#1f5fae;}
  .dlfx-stamp.green{color:#2e7d52;} .dlfx-stamp.ink{color:#111;}
  .dlfx-stamp small.c{color:#1f5fae;} .dlfx-stamp small.o{color:#6a3fa0;} .dlfx-stamp small.h{color:#c11628;}
  .dlfx-spark{position:fixed;width:6px;height:6px;background:#f0c75e;pointer-events:none;box-shadow:0 0 6px #f0c75e;}
  .dlfx-flash{position:fixed;top:0;right:0;bottom:0;left:0;pointer-events:none;z-index:2147480500;opacity:0;}   /* 平常就是透明的：動畫沒跑＝看不到，不會留下一片白（v159） */
  `;
  function injectCss() {
    if (document.getElementById('dlfx-css')) return;
    const st = document.createElement('style'); st.id = 'dlfx-css'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectCss); else injectCss();

  // ---------------------------------------------------------------- audio context
  function ctx() {
    if (!S.own || S.own.state === 'closed') {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) { try { S.own = new C(); } catch (_) { S.own = null; } }
    }
    const c = S.own;
    if (c && c !== S.ctx) {
      S.ctx = c; S.master = null; S.noise = null; S.pink = null;
      // v6-6：context 被系統停住（iOS 'interrupted'、被擋下的 resume）＝ui 收音機旁改「點我放歌」（npTick 300 ms 會重看 soundState）；又跑起來＝通知換狀態（泡泡、♪ 跟著回來）
      try { c.onstatechange = () => { if (c !== S.own) return; const run = c.state === 'running'; if (!run && M.cur && !S.hidden) S.ctxDown = true; if (run && S.ctxDown) { S.ctxDown = false; emitMusic(); } emitSound(); }; } catch (_) {}
      try { S.master = c.createGain(); S.master.gain.value = MASTER; S.master.connect(c.destination); } catch (_) { S.master = null; }
      // 換了 context（被系統關掉重建）：舊的音樂節點已經失效
      if (M.cur && M.cur.ctx !== c) { M.cur = null; }
      if (S.rain) { S.rain = null; }
    }
    return c;
  }
  function pref() {
    const dp = DP();
    if (dp && typeof dp.autoplayPreference === 'function') { try { return dp.autoplayPreference(); } catch (_) {} }
    return S.localPref;
  }
  function soundOn() { return !!S.unlocked && pref() === 'on'; }
  // 'on'＝出聲；'locked'＝偏好開著但這次造訪還沒有手勢解鎖（背景音樂只換唱盤上那張、收音機旁「點我放歌」）；'off'＝玩家自己關了
  //   v6-6：有一首在放、context 卻卡住超過 STUCK_MS（iOS 被打斷、resume 被擋）＝也算 'locked'：收音機旁「點我放歌」（點了在手勢裡 resume），不寫「正在播放」
  function soundState() { return pref() !== 'on' ? 'off' : !S.unlocked || ctxStuck() ? 'locked' : 'on'; }
  function ctxStuck() { const cur = M.cur; return !!(cur && cur.ctx && !S.hidden && cur.ctx.state !== 'running' && nowMs() - (cur.at || 0) >= STUCK_MS); }
  // B05：iOS 靜音切換。Web Audio 預設是「環境音」，靜音模式下整個沒聲音；在有聲音的手勢裡把 session 拉成 playback。
  function audioSessionPlayback() {
    S.ambientOn = false;
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (_) {}
    // 舊 iOS 後備：同一個手勢裡放一個循環、playsinline 的極短靜音 WAV
    try {
      if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent || '') || !('ontouchend' in document)) return;
      if (!S.silentEl) {
        const n = 2000, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
        const w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
        w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
        const a = document.createElement('audio');
        a.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
        a.loop = true; a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', ''); a.preload = 'auto'; a.volume = 0;
        S.silentEl = a;
      }
      const p = S.silentEl.play(); if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }
  // 第 I 波 §4.2-7：背景音樂換首時用 'ambient'（跟著靜音鍵）；舊 iOS 沒有 audioSession：收掉循環靜音 <audio>（靜音模式就不放）
  //   S.ambientOn：上一次切的是 'ambient'（離開背景音樂的畫面時 sessionPlayback() 才知道要切回來）
  function audioSessionAmbient() {
    S.ambientOn = true;
    try { if (navigator.audioSession) { if (navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; return; } } catch (_) {}
    try { if (S.silentEl && !S.silentEl.paused) S.silentEl.pause(); } catch (_) {}
  }
  // 玩家點的換首那一下：有 audioSession 就切回 'playback'（舊 iOS 的循環靜音 <audio> 要在手勢裡開，play() 呼叫當下做）
  function sessionPlaybackType() {
    S.ambientOn = false;
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (_) {}
  }
  // 第 I 波修正（審查 M4）：離開背景音樂的畫面（對決、標題…）＝切回開店那一下設的 'playback'（對決的落針、命中音效不跟著靜音鍵；B05）。
  //   背景音樂那首還在響（'ambient'）＝先不切（正在放的那首不切）；舊 iOS：循環靜音 <audio> 再開（要在手勢裡：ui 在點畫面的捕獲階段也叫一次）。回 true＝切了
  function sessionPlayback() {
    if (!S.ambientOn || (M.cur && M.cur.ambient) || !soundOn()) return false;
    S.ambientOn = false;
    try { if (navigator.audioSession) { if (navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; return true; } } catch (_) {}
    try { if (S.silentEl && S.silentEl.paused) { const p = S.silentEl.play(); if (p && p.catch) p.catch(() => { if (!(M.cur && M.cur.ambient)) S.ambientOn = true; }); } } catch (_) {}   // 不在手勢裡被擋＝下一次點畫面再試
    return true;
  }
  function resumeNow() {
    const c = ctx(); if (!c) return null;
    try { if (c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
    try { const b = c.createBuffer(1, 1, 22050); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (_) {}
    return c;
  }
  // 每一顆 🔊（對決頂欄、⏸ 選單、地圖…）都跟著同步；已經不在畫面上的順手收掉
  function syncToggles() {
    S.toggles.forEach(t => {
      if (!t || !t.el || !t.el.isConnected) { try { if (t && t.destroy) t.destroy(); } catch (_) {} S.toggles.delete(t); }
      else { try { t.sync(); } catch (_) {} }
    });
  }
  function emitSound() { const on = soundOn(); S.soundCbs.forEach(cb => { try { cb(on); } catch (e) { console.error(e); } }); syncToggles(); }

  function init() { injectCss(); return api; }
  // 只能在 click handler 內呼叫
  function unlockFromGesture(withSound) {
    const dp = DP();
    if (dp && typeof dp.setAutoplayPreference === 'function') { try { dp.setAutoplayPreference(!!withSound); } catch (_) {} }
    else S.localPref = withSound ? 'on' : 'off';
    S.unlocked = true;
    if (withSound) { audioSessionPlayback(); resumeNow(); resumeMusic(); }
    else { music.stop({ fadeMs: 0 }); rainStop(); }
    emitSound();
    return soundOn();
  }
  // ⏸ 選單的「聲音 開／關」（文字開關，不用 🔊 emoji）：只能在 click handler 內呼叫
  function setSound(on) {
    const dp = DP();
    if (dp && typeof dp.setAutoplayPreference === 'function') { try { dp.setAutoplayPreference(!!on); } catch (_) {} }
    S.localPref = on ? 'on' : 'off';
    S.unlocked = true;
    if (on) { audioSessionPlayback(); resumeNow(); resumeMusic(); }
    else { music.mute(); rainStop(); }
    emitSound(); syncToggles();
    return soundOn();
  }
  function mountToggle(el) {
    if (!el) return null;
    const onToggle = enable => {
      // 關：聲音停，但「唱盤上那張」留著（迷你唱盤照轉、圈標不消失）；開：接著放剛剛那張
      if (enable) { S.unlocked = true; if (!DP()) S.localPref = 'on'; audioSessionPlayback(); resumeNow(); resumeMusic(); }
      else { if (!DP()) S.localPref = 'off'; music.mute(); rainStop(); }
      emitSound();
      return false;
    };
    const dp = DP();
    if (dp && typeof dp.createToggle === 'function') {
      try { const t = dp.createToggle(el, { armOnEnable: false, onToggle }); if (t) S.toggles.add(t); return t; } catch (e) { console.error(e); }
    }
    // 沒有 DipPlayer：自己做一顆
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dip-autoplay-toggle dlfx-toggle';
    const sync = () => { const on = pref() === 'on' && S.unlocked; b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? '關閉聲音' : '開啟聲音'); };
    b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); const en = !(pref() === 'on' && S.unlocked); S.localPref = en ? 'on' : 'off'; onToggle(en); sync(); });
    el.appendChild(b); sync();
    const h = { el: b, sync, destroy() { S.toggles.delete(h); b.remove(); } };
    S.toggles.add(h);
    return h;
  }
  // 接回唱盤上那張（🔊 打開、點我放歌、回前景點一下）：照原本的 session、原本的抓檔等待時間（背景音樂 12 秒；第 I 波 post 審查 K），
  //   並通知 music.onResume（ui 背景音樂接管這一次：抓不到照樣跳下一首、離開輪播畫面作廢）
  function resumeMusic() {
    const c = S.resumeCard; S.resumeCard = null;
    if (!c || M.cur || !soundOn()) return;
    const why = {}, sess = S.resumeSess === 'ambient' ? 'ambient' : undefined;
    const p = music.play(c, { fadeMs: sess ? 1200 : 800, session: sess, giveUpMs: S.resumeGiveUp || undefined, why });   // 背景音樂那首接回＝照輪播的 1.2 秒淡入（v6-6）
    p.catch(() => {});
    const info = { card: c, session: sess ? 'ambient' : 'playback', tok: why.tok || 0, p, why };
    M.resumeCbs.forEach(cb => { try { cb(info); } catch (e) { console.error(e); } });
  }
  function onSound(cb) { S.soundCbs.add(cb); return () => S.soundCbs.delete(cb); }

  // ---------------------------------------------------------------- synth helpers
  function out() { return S.master || (S.ctx && S.ctx.destination); }
  function noiseBuf(c) {
    if (S.noise && S.noise.sampleRate === c.sampleRate) return S.noise;
    const len = Math.floor(c.sampleRate * 1.0), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return (S.noise = b);
  }
  function pinkBuf(c) {
    if (S.pink && S.pink.sampleRate === c.sampleRate) return S.pink;
    const len = Math.floor(c.sampleRate * 1.0), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    return (S.pink = b);
  }
  // tone: o = { type, f, f2 (end freq), t (start offset s), d (dur s), g (peak gain), a (attack s), lin (linear decay), dest }
  function tone(c, o) {
    const t0 = c.currentTime + (o.t || 0), d = o.d || 0.1, a = o.a == null ? 0.004 : o.a, g = o.g == null ? 0.3 : o.g;
    const osc = c.createOscillator(), gn = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.f), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t0 + d);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(g, t0 + a);
    if (o.lin) gn.gain.linearRampToValueAtTime(0.0001, t0 + d); else gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    osc.connect(gn);
    if (o.filter) { const fl = c.createBiquadFilter(); fl.type = o.filter.type; fl.frequency.setValueAtTime(o.filter.f, t0); if (o.filter.f2) fl.frequency.exponentialRampToValueAtTime(o.filter.f2, t0 + d); gn.connect(fl); fl.connect(o.dest || out()); }
    else gn.connect(o.dest || out());
    osc.start(t0); osc.stop(t0 + d + 0.03);
    return osc;
  }
  // noise: o = { t, d, g, a, filter:{type,f,f2,q}, pink, curve:'exp'|'lin'|'rev' }
  function noise(c, o) {
    const t0 = c.currentTime + (o.t || 0), d = o.d || 0.05, g = o.g == null ? 0.3 : o.g, a = o.a == null ? 0.002 : o.a;
    const src = c.createBufferSource(); src.buffer = o.pink ? pinkBuf(c) : noiseBuf(c);
    src.loop = d > 0.9;
    const gn = c.createGain();
    if (o.curve === 'rev') { gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(g, t0 + d); gn.gain.setValueAtTime(0, t0 + d + 0.002); }
    else {
      gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(g, t0 + a);
      if (o.curve === 'lin') gn.gain.linearRampToValueAtTime(0.0001, t0 + d); else gn.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    }
    let node = src;
    if (o.filter) {
      const fl = c.createBiquadFilter(); fl.type = o.filter.type; fl.Q.value = o.filter.q == null ? 0.9 : o.filter.q;
      fl.frequency.setValueAtTime(o.filter.f, t0); if (o.filter.f2) fl.frequency.exponentialRampToValueAtTime(o.filter.f2, t0 + d);
      node.connect(fl); node = fl;
    }
    node.connect(gn); gn.connect(o.dest || out());
    src.start(t0, Math.random() * 0.5); src.stop(t0 + d + 0.05);
    return src;
  }
  const volOf = o => (o && o.q > 0 ? Math.min(1, o.q) : 1);   // 音量倍率（沒給＝1）
  const NOTE = { C4: 261.63, E4: 329.63, G4: 392.0, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51 };

  const SFX = {
    bell(c) { [1320, 1760].forEach(f => tone(c, { f, d: 0.9, g: 0.22, a: 0.002 })); [1320, 1760].forEach(f => tone(c, { f, t: 0.14, d: 0.9, g: 0.22 * 0.7, a: 0.002 })); },
    // 推門：木門使力推開的一聲悶響＋門軸的吱呀（起始畫面、2026-12-28）
    door(c) { noise(c, { d: 0.09, g: 0.3, filter: { type: 'bandpass', f: 420, q: 0.8 } }); tone(c, { type: 'triangle', f: 300, f2: 210, d: 0.1, g: 0.2, a: 0.003 }); tone(c, { type: 'sawtooth', f: 360, f2: 520, t: 0.1, d: 0.3, g: 0.035, a: 0.06, lin: true, filter: { type: 'bandpass', f: 900, q: 3 } }); },
    tick(c) { tone(c, { type: 'square', f: 880, d: 0.025, g: 0.12, a: 0.001 }); },
    select(c) { tone(c, { type: 'triangle', f: 440, f2: 660, d: 0.07, g: 0.3, a: 0.003 }); },
    // 低頻本體照 SPEC；另外疊一點 250 Hz 以上的泛音／噪音，手機喇叭才聽得到（手機喇叭 250 Hz 以下幾乎不出聲）
    // o.q＝音量倍率（0–1；v12 D-9 對決裡兩張撞上：扣越多越大聲；沒給＝原本的音量）
    slam(c, o) { const q = volOf(o); tone(c, { f: 60, f2: 40, d: 0.12, g: 0.65 * q, a: 0.002 }); noise(c, { d: 0.03, g: 0.35 * q, filter: { type: 'highpass', f: 2000 } }); noise(c, { d: 0.05, g: 0.45 * q, filter: { type: 'bandpass', f: 500, q: 0.8 } }); tone(c, { type: 'square', f: 240, f2: 160, d: 0.09, g: 0.4 * q, filter: { type: 'lowpass', f: 1600 } }); },
    // 落針：90 Hz 的「咚」手機喇叭放不出來，疊一個 250 Hz 以上的短「叩」（三角波＋中頻噪音）
    needle(c) { noise(c, { d: 0.04, g: 0.35, filter: { type: 'bandpass', f: 3000, q: 1.2 } }); tone(c, { f: 90, d: 0.06, g: 0.5, a: 0.002 }); tone(c, { type: 'triangle', f: 340, f2: 210, d: 0.06, g: 0.34, a: 0.002 }); noise(c, { d: 0.035, g: 0.3, filter: { type: 'bandpass', f: 900, q: 1 } }); },
    readHit(c, o) { const k = (o && o.oct) || 1; [NOTE.C5, NOTE.E5, NOTE.G5].forEach((f, i) => tone(c, { type: 'triangle', f: f * k, t: i * 0.04, d: 0.14, g: 0.32 })); },
    feintHit(c) { tone(c, { type: 'sawtooth', f: 400, f2: 90, d: 0.22, g: 0.25, a: 0.003, filter: { type: 'lowpass', f: 2400 } }); noise(c, { d: 0.2, g: 0.18, filter: { type: 'bandpass', f: 1800, f2: 500, q: 0.8 } }); },
    scratch(c) { tone(c, { type: 'sawtooth', f: 300, f2: 120, d: 0.14, g: 0.16, a: 0.003, filter: { type: 'lowpass', f: 2000 } }); noise(c, { d: 0.12, g: 0.12, filter: { type: 'bandpass', f: 1500, f2: 600, q: 0.8 } }); },
    hurt(c, o) { const q = volOf(o); tone(c, { f: 110, d: 0.18, g: 0.5 * q }); tone(c, { type: 'square', f: 55, d: 0.08, g: 0.25 * q }); tone(c, { type: 'square', f: 220, f2: 110, d: 0.14, g: 0.38 * q, filter: { type: 'lowpass', f: 1800 } }); noise(c, { d: 0.06, g: 0.3 * q, filter: { type: 'bandpass', f: 800, q: 0.9 } }); },
    // 跳針（片況 2026-12-24；播壞了那張小卡）：同一小段音樂卡住重播——「喀」一聲接 60 ms 的兩個音，每 0.18 秒原樣再來，一共四次。四次一模一樣才聽得出是跳針，不是在演奏；主體都在 250 Hz 以上（手機喇叭）
    skip(c) { [0, 1, 2, 3].forEach(i => { const t = i * 0.18; noise(c, { t, d: 0.018, g: 0.34, a: 0.001, filter: { type: 'highpass', f: 2600 } }); [392, 587.33].forEach(f => tone(c, { type: 'sawtooth', f, t: t + 0.014, d: 0.06, g: 0.15, a: 0.003, lin: true, filter: { type: 'lowpass', f: 2200 } })); }); },
    mirror(c) { tone(c, { f: 720, d: 0.06, g: 0.5, a: 0.001 }); },
    // 天賦樹（2026-12-30）：爆音＝音箱開到破掉的一下強力和弦；不算＝從旁邊掃過去、沒打到
    boom(c) { [110, 164.81, 220, 329.63].forEach((f, i) => tone(c, { type: 'sawtooth', f, f2: f * 0.97, d: 0.3, g: 0.17 - i * 0.02, a: 0.002, filter: { type: 'lowpass', f: 2600, f2: 700 } })); noise(c, { d: 0.09, g: 0.3, a: 0.001, filter: { type: 'bandpass', f: 1500, q: 0.6 } }); },
    whiff(c) { noise(c, { d: 0.2, g: 0.3, a: 0.04, filter: { type: 'bandpass', f: 700, f2: 3200, q: 1.4 } }); tone(c, { type: 'triangle', f: 520, f2: 980, t: 0.04, d: 0.12, g: 0.16, a: 0.01 }); },
    faceChange(c) { SFX.feintHit(c); tone(c, { type: 'square', f: 220, t: 0.06, d: 0.07, g: 0.15 }); tone(c, { type: 'square', f: 220, t: 0.2, d: 0.07, g: 0.15 }); },
    ko(c) { tone(c, { f: 300, f2: 80, d: 0.5, g: 0.6, a: 0.005, lin: true }); },
    win(c) { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => tone(c, { type: 'square', f, t: i * 0.09, d: 0.09, g: 0.14, a: 0.002 })); },
    lose(c) {
      [392.0, 329.63].forEach((f, i) => tone(c, { type: 'square', f, t: i * 0.15, d: 0.15, g: 0.14, a: 0.002 }));
      tone(c, { type: 'square', f: 261.63, t: 0.3, d: 0.3, g: 0.14, a: 0.002, filter: { type: 'lowpass', f: 3000, f2: 200 } });
    },
    flip(c) { noise(c, { d: 0.025, g: 0.3, filter: { type: 'highpass', f: 4000 } }); noise(c, { t: 0.09, d: 0.025, g: 0.3, filter: { type: 'highpass', f: 4000 } }); },
    // 錢幣聲（第 A 波 4：錢跳數字入帳）：方波兩下短音 B5→E6（像撿到金幣）；o.k＝第幾下（0–4），每下升兩個半音
    coin(c, o) { const k = Math.pow(2, (2 * ((o && o.k) | 0)) / 12); tone(c, { type: 'square', f: NOTE.B5 * k, d: 0.05, g: 0.12, a: 0.001 }); tone(c, { type: 'square', f: NOTE.E6 * k, t: 0.05, d: 0.11, g: 0.12, a: 0.001 }); },
    // 第 C 波（SPEC-C §4.5；戰利品列、寶箱，loot.js）：主體都在 400 Hz 以上（手機喇叭）
    //   啵：地上跳出一樣東西（o.k＝第幾樣，一次比一次高兩個半音）；入袋：收一張進包包；木箱：寶箱落地／掀蓋；叮：金邊盤翻開
    pop(c, o) { const k = Math.pow(2, (2 * ((o && o.k) | 0)) / 12), q = o && o.q > 0 ? Math.min(1, o.q) : 1; tone(c, { type: 'triangle', f: 520 * k, f2: 980 * k, d: 0.06, g: 0.3 * q, a: 0.002 }); noise(c, { d: 0.02, g: 0.12 * q, filter: { type: 'highpass', f: 3000 } }); },   // o.q＝音量倍率（0–1；v9 盆栽土濕時點它那一聲小的；沒給＝原本的音量）
    // v9 盆栽：澆水＝三個往下滑的短音（三滴水；音量比按鈕聲小）。o.n＝幾滴、o.q＝音量倍率（v15 一次洗好幾張：後面每張只有一滴、輕一點；沒給＝原本的三滴）
    water(c, o) { [0, 1, 2].slice(0, (o && o.n) || 3).forEach(i => tone(c, { f: 1480 - i * 140, f2: 640 - i * 60, t: i * 0.13, d: 0.09, g: 0.1 * volOf(o), a: 0.003 })); },
    pocket(c) { noise(c, { d: 0.07, g: 0.22, filter: { type: 'bandpass', f: 1600, f2: 700, q: 0.9 } }); tone(c, { type: 'triangle', f: 660, f2: 440, t: 0.04, d: 0.09, g: 0.26, a: 0.003 }); },
    crate(c) { noise(c, { d: 0.09, g: 0.4, filter: { type: 'bandpass', f: 700, q: 0.8 } }); tone(c, { type: 'square', f: 420, f2: 260, d: 0.08, g: 0.22, filter: { type: 'lowpass', f: 1800 } }); noise(c, { t: 0.1, d: 0.05, g: 0.25, filter: { type: 'bandpass', f: 1100, q: 1 } }); },
    ding(c) { [NOTE.E6, NOTE.B5 * 2].forEach((f, i) => tone(c, { f, t: i * 0.07, d: 0.5, g: 0.16, a: 0.002 })); },
    // 收音機轉台（v5 第六項第二期）：照主站頻率光譜 sfxTurn 的做法——帶通雜訊往上掃（沙沙轉過電台）＋一條很輕的嘯聲，最後兩下短「卡」對上頻率
    tune(c) {
      noise(c, { d: 0.42, g: 0.16, a: 0.03, curve: 'lin', filter: { type: 'bandpass', f: 600, f2: 2400, q: 1.4 } });
      tone(c, { type: 'sine', f: 420, f2: 1250, d: 0.36, g: 0.035, a: 0.02, lin: true });
      tone(c, { type: 'square', f: 1320, t: 0.4, d: 0.025, g: 0.08, a: 0.001 }); tone(c, { type: 'square', f: 990, t: 0.46, d: 0.03, g: 0.08, a: 0.001 });
    },
    // 每手落針後的屬性短音（SPEC-v4 §2.3.9，0.25 s 內）：經典＝大三和弦上行 C5-E5-G5；冷門＝小三和弦下行 A4-F4-D4（三角波）；
    // 硬蕊＝短方波兩下低音＋噪音；attr null（平手）＝空轉的唱針聲：0.3 s 低通白噪音沙沙＋兩下很輕的低頻「咚」，不帶音高
    chime(c, o) {
      const a = o && o.attr;
      if (a === 'c') [NOTE.C5, NOTE.E5, NOTE.G5].forEach((f, i) => tone(c, { type: 'triangle', f, t: i * 0.055, d: 0.12, g: 0.26, a: 0.003 }));
      else if (a === 'o') [440, 349.23, 293.66].forEach((f, i) => tone(c, { type: 'triangle', f, t: i * 0.06, d: 0.12, g: 0.3, a: 0.003 }));
      else if (a === 'h') {
        [0, 0.1].forEach(t => { tone(c, { type: 'square', f: 98, f2: 82, t, d: 0.08, g: 0.2, a: 0.002, filter: { type: 'lowpass', f: 1400 } }); tone(c, { type: 'square', f: 196, t, d: 0.06, g: 0.1, a: 0.002 }); });
        noise(c, { d: 0.18, g: 0.16, filter: { type: 'bandpass', f: 1200, q: 0.7 } });
      } else {
        noise(c, { d: 0.3, g: 0.12, a: 0.02, filter: { type: 'lowpass', f: 900, q: 0.5 } });
        [0.05, 0.2].forEach(t => { tone(c, { f: 70, t, d: 0.07, g: 0.22, a: 0.004 }); tone(c, { type: 'triangle', f: 260, f2: 180, t, d: 0.04, g: 0.06, a: 0.002 }); });
      }
    },
  };

  function sfx(name, opts) {
    if (!soundOn()) return;
    const f = SFX[name]; if (!f) return;
    const c = ctx(); if (!c || !out()) return;
    try { if (c.state !== 'running' && !S.hidden) { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
    try { f(c, opts || {}); } catch (e) { /* 音效失敗不影響遊戲 */ }
  }
  // 打字機嗶聲（每 2 字呼叫一次；說話者音高 §4.1）。jitter：跳針王 ±20 Hz
  function blip(freq, wave, jitter) {
    if (!soundOn() || !freq) return;
    const c = ctx(); if (!c || !out()) return;
    const f = freq + (jitter ? (Math.random() * 2 - 1) * jitter : 0);
    try { tone(c, { type: wave || 'square', f, d: 0.012, g: 0.06 / MASTER * 0.35, a: 0.001 }); } catch (_) {}
  }
  // 雨聲：白噪音 → bandpass 1.2 kHz Q 0.7 → gain 0.05；每 80–200 ms 一顆 3 ms 高通「滴」
  function rainStart() {
    if (!soundOn()) return;
    const c = ctx(); if (!c) return;
    if (S.rain && S.rain.ctx === c) return;
    try {
      const src = c.createBufferSource(); src.buffer = noiseBuf(c); src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.7;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(0.05, c.currentTime + 0.6);
      src.connect(bp); bp.connect(g); g.connect(c.destination); src.start();
      const R = S.rain = { ctx: c, src, g, timer: 0 };
      const drip = () => {
        if (S.rain !== R) return;
        if (soundOn()) { try { noise(c, { d: 0.003, g: 0.05 + Math.random() * 0.05, a: 0.0005, dest: c.destination, filter: { type: 'highpass', f: 3500 + Math.random() * 3000 } }); } catch (_) {} }
        R.timer = setTimeout(drip, 80 + Math.random() * 120);
      };
      drip();
    } catch (_) { S.rain = null; }
  }
  function rainStop() {
    const R = S.rain; S.rain = null; if (!R) return;
    clearTimeout(R.timer);
    try { const t = R.ctx.currentTime; R.g.gain.cancelScheduledValues(t); R.g.gain.setValueAtTime(R.g.gain.value, t); R.g.gain.linearRampToValueAtTime(0.0001, t + 0.4); R.src.stop(t + 0.45); } catch (_) {}
  }

  // ---------------------------------------------------------------- music（試聽）
  // cache：url → 抓下來的原始檔（ArrayBuffer，約 1 MB／首，留 lruMax 首：預設 6、背景音樂佇列長就跟著到 12）；dec：url → 解碼後的 AudioBuffer（約 10 MB／首，只留 2 首）
  //   vol：音樂音量（⏸「音樂音量 小／中／大」0.3／0.5／0.7；setVolume）；idleCbs：放完（自然放完或 maxMs 淡出）1.5 秒沒有新歌（onIdle）
  //   pend：tok → 還在抓的那幾次 play（{card, ambient, giveUpMs, kill}）；token 一換（換歌、stop、mute、cancel）被蓋過的那幾次馬上收場（回 false 'stale'），
  //     loading() 只看最新那一次（第 I 波 post 審查 A：被取消的那次不能一直算「在抓」，輪播會整條停住）；cardAmb：唱盤上那張是不是背景音樂放的（mute 記接回哪一種）
  const M = { cache: new Map(), dec: new Map(), cur: null, card: null, cardAmb: false, token: 0, cbs: new Set(), endCbs: new Set(), idleCbs: new Set(), resumeCbs: new Set(), idleT: 0, vol: MUSIC_VOL, lruMax: LRU_MAX, loading: 0, pend: new Map() };
  // 換 token：之前還在抓的那幾次（不是最新的了）馬上收場（'stale'）
  function newTok() { const t = ++M.token; M.pend.forEach((p, k) => { if (k !== t) p.kill('stale'); }); return t; }
  // e2e 替身（tests/e2e-bgm.mjs 才設 window.__dipFakeAudio；正式頁面沒有這個全域）：照真的抓檔（算次數、可設定抓不到）、不解碼、假 source（music._end()＝自然放完）
  const FAKE = () => window.__dipFakeAudio || null;
  function lru(map, key, entry, max) { map.delete(key); map.set(key, entry); while (map.size > max) { const k = map.keys().next().value; map.delete(k); } }
  function fetchBytes(url) {
    const hit = M.cache.get(url);
    if (hit) { lru(M.cache, url, hit, M.lruMax); return hit.p; }
    const entry = { p: null, ok: false };
    entry.p = (async () => {
      const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!r.ok) throw new Error('http ' + r.status);
      return r.arrayBuffer();
    })();
    entry.p.then(() => { entry.ok = true; }, () => { if (M.cache.get(url) === entry) M.cache.delete(url); });
    lru(M.cache, url, entry, M.lruMax);
    return entry.p;
  }
  // 放完（自然放完、maxMs 淡出完）之後 1.5 秒還沒有新歌＝通知 onIdle（背景音樂接回輪播；第 I 波 §4.2-4）。stop／mute／換歌（token 變了）不算
  function armIdle(delay) {
    const tok = M.token; clearTimeout(M.idleT);
    M.idleT = setTimeout(() => { if (M.cur || M.token !== tok) return; const card = M.card; M.idleCbs.forEach(cb => { try { cb(card); } catch (e) { console.error(e); } }); }, Math.max(0, delay || 0) + IDLE_MS);
  }
  function load(url) {
    const hit = M.dec.get(url);
    if (hit) { lru(M.dec, url, hit, DEC_MAX); return hit.p; }
    const entry = { p: null };
    entry.p = (async () => {
      const c = ctx(); if (!c) throw new Error('no audio');
      const bytes = await fetchBytes(url);
      if (FAKE()) return { fake: true };
      // decodeAudioData 會把傳進去的 ArrayBuffer 拿走：給它一份複本，原始檔留在快取
      const ab = bytes.slice(0);
      return new Promise((res, rej) => { try { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } });
    })();
    entry.p.catch(() => { if (M.dec.get(url) === entry) M.dec.delete(url); });
    lru(M.dec, url, entry, DEC_MAX);
    return entry.p;
  }
  function emitMusic() { const card = M.card; M.cbs.forEach(cb => { try { cb(card); } catch (e) { console.error(e); } }); }
  function fakeSrc() { return { fake: true, onended: null, buffer: null, connect() {}, start() {}, stop() {} }; }
  // 背景音樂那首放到尾巴：最後 0.8 秒淡出（v6-6「換曲淡出」；試聽檔有的是硬切）。setVolume 會清掉排好的漸變，再排一次
  function tailFade(me) {
    if (!me || !me.ambient || !me.endAt) return;
    try { const s = Math.max(me.ctx.currentTime + 0.35, me.inEnd || 0, me.endAt - BGM_OUT_MS / 1000); if (me.endAt - s < 0.05) return;
      me.g.gain.setValueAtTime(Math.max(0.0001, M.vol), s); me.g.gain.linearRampToValueAtTime(0.0001, me.endAt); } catch (_) {}
  }
  function fadeOutCur(fadeMs) {
    const cur = M.cur; M.cur = null; if (!cur) return;
    M.out = { g: cur.g, at: nowMs(), ms: fadeMs, ambient: cur.ambient, id: cur.card ? cur.card.id : null };   // e2e：剛淡出的那一首（看音量是慢慢降的）
    clearTimeout(cur.maxT);
    if (cur.yt) { ytOut(cur, fadeMs); return; }
    try { const t = cur.ctx.currentTime, d = Math.max(0.02, fadeMs / 1000); cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(cur.g.gain.value, t); cur.g.gain.linearRampToValueAtTime(0.0001, t + d); cur.src.stop(t + d + 0.05); } catch (_) {}
  }
  // ---- 對決音樂（2026-12-24；店主「對戰時的音樂怎辦…我怕太硬蕊的音樂嚇跑人」；2026-12-26 起預設開；規則寫在 duel.js「對決音樂」）
  //   on＝在對決裡：之後放的每一首多接兩節：低通濾波（隔著一道門）＋音量（每一首自動調成差不多大聲）；level＝不在對決裡也調音量（門全開）；兩個都關＝原本那條線，什麼都不接
  //   三種聽感 [低通 Hz, 音量倍數]：far 想牌的時候（悶、小聲）｜near 贏的那一刻（全開）｜soft 硬蕊的那一刻（高音收一點、小聲一點）
  const ROOM = { on: false, level: false, tone: 'near', F: { near: [20000, 1], soft: [4800, 0.75], far: [1100, 0.6] }, target: -15, up: 6 };
  // 這一首有多大聲（LUFS；EBU R128 的 K 權重＋兩道門檻，整首平均抽 100 小段，每首幾毫秒；跟 ffmpeg 量的差中位 0.1 dB）；pk＝抽到的最大振幅
  const LOUD = typeof WeakMap === 'function' ? new WeakMap() : null;
  function loudOf(buf) {
    const hit = LOUD && LOUD.get(buf); if (hit) return hit;
    const len = buf.length, B = 2048, W = 512, n = Math.min(100, Math.max(1, Math.floor(len / 3072))), chs = [], P = []; let pk = 0;
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chs.push(buf.getChannelData(c));
    for (let k = 0; k < n; k++) {
      const s = Math.min(len - B - W, Math.floor((len - B - W) * (k + 0.5) / n)); if (s < 0) break; let e = 0;
      for (const x of chs) {
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0, sum = 0;
        for (let i = 0; i < B + W; i++) {
          const v = x[s + i], y = 1.53512485958697 * v - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2, z = y - 2 * y1 + y2 + 1.99004745483398 * z1 - 0.99007225036621 * z2;
          x2 = x1; x1 = v; y2 = y1; y1 = y; z2 = z1; z1 = z; if (i >= W) sum += z * z; if (v > pk) pk = v; else if (-v > pk) pk = -v;
        }
        e += sum / B;
      }
      P.push(chs.length === 1 ? e * 2 : e);
    }
    const lk = p => -0.691 + 10 * Math.log10(p || 1e-12), mean = a => a.reduce((q, x) => q + x, 0) / (a.length || 1), A = P.filter(p => lk(p) > -70);
    const g = A.length ? lk(mean(A)) - 10 : 0, o = { i: A.length ? lk(mean(A.filter(p => lk(p) > g))) : ROOM.target, pk };
    if (LOUD) LOUD.set(buf, o); return o;
  }
  // 調幾倍：大聲的壓下來；小聲的最多拉 6 dB，不拉到破音
  function loudK(L) { let k = Math.pow(10, Math.min(ROOM.up, ROOM.target - L.i) / 20); if (k > 1 && L.pk > 0) k = Math.max(1, Math.min(k, 1.25 / L.pk)); return k; }
  function roomChain(c, src, buf, tone) {
    let k = 1; try { k = loudK(loudOf(buf)); } catch (_) {}
    const F = ROOM.F[tone] || ROOM.F.near, lp = c.createBiquadFilter(), lg = c.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = Math.min(F[0], c.sampleRate / 2 - 100); lg.gain.value = k * F[1]; src.connect(lp); lp.connect(lg); return { lp, lg, k, out: lg };
  }
  function roomTone(k, ms) {
    const F = ROOM.F[k]; if (!F) return; ROOM.tone = k;
    if (M.cur && M.cur.yt) { M.cur.k = F[1]; ytFade(M.cur, ytVol(M.cur), ms == null ? 600 : ms); return; }   // 嵌入的影片接不了濾波：只調大小聲
    const cur = M.cur, q = cur && cur.rm; if (!q) return;
    try {
      const t = cur.ctx.currentTime, d = Math.max(0.03, (ms == null ? 600 : ms) / 1000), hold = p => { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); };
      hold(q.lp.frequency); q.lp.frequency.exponentialRampToValueAtTime(Math.min(F[0], cur.ctx.sampleRate / 2 - 100), t + d); hold(q.lg.gain); q.lg.gain.linearRampToValueAtTime(q.k * F[1], t + d);
    } catch (_) {}
  }
  // ---- YouTube（店主 2027-01-01「沒有找到試聽片段的 去yt找」）：Apple 沒有的那幾首，card.yt＝{ id: 影片, at: 從第幾秒開始 }，放 30 秒
  //   只用 YouTube 自己的嵌入播放器（跟主站 dip-player.js 同一種做法）；第一次要用才載入；載不到、被擋＝安靜收場（回 false），不擋遊戲
  //   正在放的時候 M.cur＝{ yt: true, … }：換歌、停止、靜音、切背景、音量都走原本那幾支，裡面分出來
  //   iPhone：第一次要在手指點下去的當下叫它播才有聲音，所以挑名盤、打開名盤的時候先備好（warm）；程式也改不了影片音量，淡出縮到很短
  const YT = { api: null, pl: null, ready: null, ok: false, gen: 0, busy: null, LEN: 30000, WAIT: 7000 };
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ytOf = card => card && card.yt && card.yt.id && !FAKE() ? card.yt : null;
  const later = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
  function ytApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (YT.api) return YT.api;
    return YT.api = new Promise(res => {
      const prev = window.onYouTubeIframeAPIReady, s = document.createElement('script');
      window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') try { prev(); } catch (_) {} res(window.YT || null); };
      s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = () => { s.remove(); YT.api = null; res(null); }; document.head.appendChild(s);
    });
  }
  // 備好播放器（重複叫沒關係）；失敗下次再試
  function ytWarm(id) {
    if (YT.ok) return Promise.resolve(YT.pl);
    if (YT.ready) return YT.ready;
    const p = YT.ready = later(ytApi(), 8000).then(api => {
      if (!api || !api.Player) return null;
      // 播放器要有真的 200×200 的面：外面那層 1px 裁掉，不進版面、點不到
      const box = document.createElement('div'), el = document.createElement('div'); box.className = 'lb-yt'; box.setAttribute('aria-hidden', 'true'); box.setAttribute('inert', '');
      box.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;z-index:-1';
      box.appendChild(el); document.body.appendChild(box);
      return later(new Promise(res => {
        try { YT.pl = new api.Player(el, { width: 200, height: 200, videoId: id, playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, origin: location.origin }, events: { onReady: () => { YT.ok = true; res(YT.pl); }, onStateChange: e => ytState(e && e.data), onError: () => ytState('err') } }); } catch (_) { res(null); }
      }), 8000).then(pl => { if (!pl) { box.remove(); YT.pl = null; YT.ok = false; } return pl; });
    });
    p.then(pl => { if (!pl && YT.ready === p) YT.ready = null; });
    return p;
  }
  // 先載好停著（對決裡點開名盤那一頁）：靜音播到有畫面就停；按下去接著播，歌跟動畫一起出來，動畫也不會被載入卡住
  function ytCue(y) {
    const k = y.id + '@' + (y.at || 0); if (!YT.ok || YT.busy || YT.cued === k || YT.cueing === k || (M.cur && M.cur.yt) || S.hidden) return;
    YT.gen++; clearInterval(YT.fade); YT.cued = null; YT.cueing = k;
    try { YT.pl.mute(); YT.pl.loadVideoById({ videoId: y.id, startSeconds: y.at || 0 }); YT.pl.playVideo(); } catch (_) { YT.cueing = null; }
  }
  function ytState(s) {
    if (YT.cueing && (s === 1 || s === 'err')) { if (s === 1) { YT.cued = YT.cueing; try { YT.pl.pauseVideo(); } catch (_) {} } YT.cueing = null; return; }
    if (YT.busy && (s === 1 || s === 'err')) { const f = YT.busy; YT.busy = null; f(s === 1); return; }
    // 放到一半自己停了（影片結束、被別的 App 搶走）：當成放完。換影片的空檔也會報一次停，等一下再看
    const me = M.cur; if (!me || !me.yt || (s !== 0 && s !== 2 && s !== 'err')) return;
    setTimeout(() => { let n = -1; try { n = YT.pl.getPlayerState(); } catch (_) {} if (M.cur === me && n !== 1 && n !== 3) ytEnd(me, 0); }, 300);
  }
  const ytVol = me => Math.round(100 * M.vol * (ROOM.on ? me.k : 1));
  function ytFade(me, to, ms, done) {
    clearInterval(YT.fade); const from = me.v, t0 = nowMs(), set = v => { me.v = v; try { YT.pl.setVolume(Math.round(v)); } catch (_) {} };
    if (!(ms > 60)) { set(to); if (done) done(); return; }
    YT.fade = setInterval(() => { const q = Math.min(1, (nowMs() - t0) / ms); set(from + (to - from) * q); if (q >= 1) { clearInterval(YT.fade); if (done) done(); } }, 80);
  }
  // 淡出後停（接著又放別支影片＝號碼換了，不去停它）
  function ytOut(me, ms) { clearTimeout(me.endT); const g = YT.gen; ytFade(me, 0, IOS ? Math.min(ms, 200) : ms, () => { if (g === YT.gen) try { YT.pl.pauseVideo(); } catch (_) {} }); }
  function ytEnd(me, ms) {
    if (M.cur !== me) return; clearTimeout(me.maxT); M.cur = null; ytOut(me, ms); armIdle(ms);
    M.endCbs.forEach(cb => { try { cb(me.card); } catch (e) { console.error(e); } });
  }
  // 叫它播（要在手指點下去的那一刻直接呼叫到這裡：播放器已經備好時中間不能有等待）→ Promise<有沒有開始>
  function ytStart(y) {
    const g = ++YT.gen; clearInterval(YT.fade); if (YT.busy) { const f = YT.busy; YT.busy = null; f(false); }
    const p = new Promise(res => { YT.busy = res; setTimeout(() => { if (YT.busy === res) { YT.busy = null; res(false); } }, YT.WAIT); });
    const k = y.id + '@' + (y.at || 0), hot = YT.cued === k; YT.cued = YT.cueing = null;
    try { YT.pl.unMute(); YT.pl.setVolume(0); if (!hot) YT.pl.loadVideoById({ videoId: y.id, startSeconds: y.at || 0 }); YT.pl.playVideo(); } catch (_) { const f = YT.busy; YT.busy = null; if (f) f(false); }
    return p.then(ok => { if (!ok ? g === YT.gen : g !== YT.gen && !YT.busy && !(M.cur && M.cur.yt)) try { YT.pl.pauseVideo(); } catch (_) {} return ok; });   // 沒播成；或途中被取消、晚到的那一聲＝停掉
  }
  function ytPlay(card, y, opts, tok, ambient, why) {
    const fadeMs = opts.fadeMs != null ? opts.fadeMs : 1500;
    M.loading++;
    return new Promise(resolve => {
      let done = false;
      const fin = (ok, r) => { if (done) return; done = true; M.loading = Math.max(0, M.loading - 1); M.pend.delete(tok); if (!ok) why.r = r; resolve(ok); };
      M.pend.set(tok, { card, ambient, giveUpMs: opts.giveUpMs || 0, kill: r => { if (YT.owner === tok && !(M.cur && M.cur.yt)) try { YT.gen++; if (YT.ok) YT.pl.pauseVideo(); } catch (_) {} fin(false, r); } });
      const go = () => {
        if (done) return;
        // 上一支影片還在放：同一個播放器，直接換掉
        if (M.cur && M.cur.yt) { clearTimeout(M.cur.maxT); clearTimeout(M.cur.endT); M.cur = null; }
        YT.owner = tok;
        ytStart(y).then(ok => {
          if (done) return;
          if (!ok || tok !== M.token || !soundOn() || S.hidden) { if (ok) try { YT.pl.pauseVideo(); } catch (_) {} fin(false, tok !== M.token ? 'stale' : S.hidden ? 'hidden' : ok ? 'silent' : 'fetch'); emitMusic(); return; }
          fadeOutCur(IOS ? Math.min(fadeMs, 400) : fadeMs);
          const tn = typeof opts.tone === 'function' ? opts.tone() : opts.tone; if (ROOM.on && tn) ROOM.tone = tn;
          const me = { yt: true, ctx: { state: 'running' }, card, v: 0, k: (ROOM.F[ROOM.tone] || ROOM.F.near)[1], ambient, giveUpMs: opts.giveUpMs || 0, at: nowMs(), maxT: 0 };
          me.endT = setTimeout(() => ytEnd(me, 1200), YT.LEN - 1200);
          if (opts.maxMs) me.maxT = setTimeout(() => { if (M.cur === me) { fadeOutCur(1200); armIdle(1200); } }, Math.max(0, opts.maxMs - 1200));
          M.cur = me; M.card = card; M.cardAmb = ambient; ytFade(me, ytVol(me), fadeMs);
          sfx('scratch'); emitMusic(); fin(true);
        });
      };
      if (YT.ok) go(); else ytWarm(y.id).then(pl => { if (pl) go(); else fin(false, tok !== M.token ? 'stale' : 'fetch'); });
    });
  }
  const music = {
    // 對決音樂：room(true/false) 進出對決；roomOn()；tone(聽感, 毫秒) 換現在這首與之後的；level(true)＝不在對決裡也每首調成差不多大聲
    room(on) { ROOM.on = !!on; if (!on) ROOM.tone = 'near'; },
    roomOn() { return ROOM.on; },
    level(on) { ROOM.level = !!on; return ROOM.level; },
    tone(k, ms) { if (ROOM.on) roomTone(k, ms); },
    _room() { const q = M.cur && M.cur.rm; return { on: ROOM.on, tone: ROOM.tone, id: M.cur && M.cur.card ? M.cur.card.id : null, hz: q ? Math.round(q.lp.frequency.value) : null, gain: q ? +q.lg.gain.value.toFixed(3) : null, k: q ? +q.k.toFixed(3) : null }; },   // 測試用
    _loud(buf) { const L = loudOf(buf); return { i: L.i, pk: L.pk, k: loudK(L) }; },   // 測試用
    // play(card,{fadeMs, maxMs, exclusive, session, why}) → Promise<boolean>：真的出聲才 true。靜音時只換「唱盤上那張」（視覺），不出聲。
    //   maxMs：放這麼久就淡出（試聽機 15 秒）；exclusive：一呼叫就先把正在放的那首收掉（抓檔慢時，不會讓上一首墊在底下被當成題目）
    //   session（第 I 波 §4.2-7）：'ambient'＝背景音樂（換首時跟著靜音鍵）；沒給＝玩家點的、勝利曲、劇本（換首時切回 'playback'）
    //   why（選填物件）：回 false 時寫 why.r＝'silent'（沒出聲、只換唱盤上那張）｜'nosrc'（沒有試聽）｜'stale'（被下一首換掉／cancel）｜'fetch'（抓不到／逾時）｜'hidden'（切到背景了：記下這張，回前景點一下從頭放；B13）｜'error'；
    //     why.tok＝這一次的號碼（music.cancel(tok) 只取消自己這一次：背景音樂離開輪播畫面、關掉時用）
    //   giveUpMs（選填）：抓檔等多久就放棄（預設 2.5 秒＝動畫不等音樂；背景音樂沒有動畫要對拍，給長一點，慢網路不會每首都逾時）
    play(card, opts) {
      opts = opts || {};
      const fadeMs = opts.fadeMs != null ? opts.fadeMs : 1500, why = opts.why && typeof opts.why === 'object' ? opts.why : {};
      const ambient = opts.session === 'ambient';
      const tok = newTok(); why.tok = tok;
      const F = FAKE(); if (F && Array.isArray(F.calls)) F.calls.push({ id: card ? card.id : null, t: Date.now(), fadeMs, maxMs: opts.maxMs || 0, exclusive: !!opts.exclusive, session: ambient ? 'ambient' : 'playback', sound: soundOn() });
      if (!card) { why.r = 'nosrc'; return Promise.resolve(false); }
      const y = ytOf(card);
      if (!soundOn() || !(card.previewUrl || y) || S.hidden) {
        if (!(card.previewUrl || y)) { why.r = 'nosrc'; return Promise.resolve(false); }
        M.card = card; M.cardAmb = ambient; S.resumeCard = card; S.resumeSess = ambient ? 'ambient' : null; S.resumeGiveUp = opts.giveUpMs || 0; why.r = S.hidden && soundOn() ? 'hidden' : 'silent'; emitMusic(); return Promise.resolve(false);
      }
      if (M.card && M.card.id === card.id && M.cur && !opts.maxMs) return Promise.resolve(true);
      // 舊 iOS 的循環靜音 <audio> 只能在手勢裡開：玩家點的那一下（play 呼叫當下）就開
      if (!ambient) { try { if (!navigator.audioSession && S.silentEl && S.silentEl.paused) { const p = S.silentEl.play(); if (p && p.catch) p.catch(() => {}); } } catch (_) {} }
      if (opts.exclusive) fadeOutCur(Math.min(fadeMs, M.cur && M.cur.ambient ? BGM_OUT_MS : 400));
      if (y) return ytPlay(card, y, opts, tok, ambient, why);
      M.loading++;
      return new Promise(resolve => {
        let done = false;
        const fin = (ok, r) => { M.loading = Math.max(0, M.loading - 1); M.pend.delete(tok); if (!ok) why.r = r; resolve(ok); };
        const giveUp = setTimeout(() => { if (!done) { done = true; fin(false, tok !== M.token ? 'stale' : 'fetch'); } }, opts.giveUpMs > 0 ? opts.giveUpMs : GIVE_UP_MS);
        M.pend.set(tok, { card, ambient, giveUpMs: opts.giveUpMs || 0, kill: r => { if (!done) { done = true; clearTimeout(giveUp); fin(false, r); } } });
        load(card.previewUrl).then(buf => {
          if (done || tok !== M.token || !soundOn()) { if (!done) { done = true; clearTimeout(giveUp); fin(false, tok !== M.token ? 'stale' : 'silent'); } return; }
          // 抓檔途中切到背景（第 I 波修正，審查 H1）：不在背景出聲、不把 suspend 掉的 context 拉回來；記下這張，回前景點一下從頭放（B13）
          if (S.hidden) { done = true; clearTimeout(giveUp); M.card = card; M.cardAmb = ambient; S.resumeCard = card; S.resumeSess = ambient ? 'ambient' : null; S.resumeGiveUp = opts.giveUpMs || 0; emitMusic(); fin(false, 'hidden'); return; }
          done = true; clearTimeout(giveUp);
          const c = ctx(); if (!c) { fin(false, 'error'); return; }
          try {
            if (c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}); }
            fadeOutCur(M.cur && M.cur.ambient ? Math.min(fadeMs, BGM_OUT_MS) : fadeMs);   // 被換掉的是背景音樂那首＝約 0.8 秒淡出（v6-6）
            // 換首這一下才切 session（正在放的那首不切）；v6-6：背景音樂也用 'playback'（BGM_MUTE_SWITCH）
            if (ambient && BGM_MUTE_SWITCH) audioSessionAmbient(); else sessionPlaybackType();
            const src = buf && buf.fake ? fakeSrc() : c.createBufferSource(); if (!src.fake) src.buffer = buf;
            if (!src.fake && opts.loop) src.loop = true; if (!src.fake && opts.rate > 0) { try { src.playbackRate.value = opts.rate; } catch (_) {} }   // v17 調轉速：循環播、一開始就是跑掉的轉速
            const g = c.createGain(); const t = c.currentTime, d = Math.max(0.02, fadeMs / 1000);
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0001, M.vol), t + d);
            const tn = typeof opts.tone === 'function' ? opts.tone() : opts.tone;   // 函式＝真的開始放的這一刻才決定（慢網路晚到的那首，門可能已經關了）
            if (ROOM.on && tn) ROOM.tone = tn;
            const rm = (ROOM.on || ROOM.level) && !src.fake ? roomChain(c, src, buf, !ROOM.on ? 'near' : tn || (ambient ? ROOM.tone : 'near')) : null;   // 玩家自己點的試聽＝全開
            (rm ? rm.out : src).connect(g); g.connect(c.destination); src.start(t);
            const me = { ctx: c, src, g, card, rm, maxT: 0, ambient, giveUpMs: opts.giveUpMs || 0, at: nowMs(), endAt: (!src.fake && !opts.loop && buf && buf.duration > 0) ? t + buf.duration : 0, inEnd: t + d };
            tailFade(me);
            // 自然放完（不是被換掉、不是被 maxMs 收掉）才通知：讓對決畫面接著放下一張，不留 20 秒的空白
            src.onended = () => { if (M.cur === me) { M.cur = null; armIdle(0); M.endCbs.forEach(cb => { try { cb(card); } catch (e) { console.error(e); } }); } };
            if (opts.maxMs) me.maxT = setTimeout(() => { if (M.cur === me) { fadeOutCur(1200); armIdle(1200); } }, Math.max(0, opts.maxMs - 1200));
            M.cur = me; M.card = card; M.cardAmb = ambient;
            sfx('scratch');
            emitMusic(); fin(true);
          } catch (e) { fin(false, 'error'); }
        }).catch(() => { if (!done) { done = true; clearTimeout(giveUp); fin(false, tok !== M.token ? 'stale' : 'fetch'); } });
      });
    },
    stop(opts) { newTok(); fadeOutCur((opts && opts.fadeMs != null) ? opts.fadeMs : 1500); S.resumeCard = null; if (M.card) { M.card = null; emitMusic(); } },
    // 🔇：聲音收掉，但唱盤上那張（圈標）留著；🔊 打開時從這張接著放
    //   接回哪一張（第 I 波 post 審查 C）：還在抓的那首（換歌空檔裡關掉＝打開時放它，照它的 session）＞正在響的那首＞玩家點的那首放完了（唱盤上那張照舊）；
    //   背景音樂那首放完、下一首還沒開始抓＝不記（打開聲音時 ui 接輪播的下一首；不會把剛放完那首用 'playback' 從頭再放）
    mute() {
      const want = M.pend.get(M.token);
      if (want) { S.resumeCard = want.card; S.resumeSess = want.ambient ? 'ambient' : null; S.resumeGiveUp = want.giveUpMs; }
      else if (M.cur) { S.resumeCard = M.card; S.resumeSess = M.cur.ambient ? 'ambient' : null; S.resumeGiveUp = M.cur.giveUpMs || 0; }
      else if (M.card && !M.cardAmb) { S.resumeCard = M.card; S.resumeSess = null; S.resumeGiveUp = 0; }
      else if (M.card) S.resumeCard = null;
      newTok(); fadeOutCur(BGM_OUT_MS);   // v6-6：⏸ 關聲音也淡出（約 0.8 秒），不是一刀切
    },
    // 預抓（最多 3 首；只在有聲時抓，避免靜音玩家白下載）：只抓原始檔，換歌時再解碼（約 0.1 s）
    preload(cards, o) {
      if (!soundOn()) return;
      const y1 = (cards || []).map(ytOf).find(Boolean); if (y1) ytWarm(y1.id).then(pl => { if (pl && o && o.cue) ytCue(y1); });   // cue＝馬上就要放的那一首，先載好
      (cards || []).filter(c => c && c.previewUrl).slice(0, 3).forEach(c => { fetchBytes(c.previewUrl).catch(() => {}); });
    },
    current() { return M.card; },
    // 真的在出聲才 true：有來源、context 在跑、頁面在前景（B05／B13）
    playing() { return !!(M.cur && M.cur.ctx && M.cur.ctx.state === 'running' && !S.hidden); },
    // v6-6：收音機旁「正在播放」看這個：在響，或剛開始放、context 還在 resume（STUCK_MS 內）；卡住更久＝false（不寫正在播放）
    audible() { const cur = M.cur; return !!(cur && cur.ctx && !S.hidden && (cur.ctx.state === 'running' || nowMs() - (cur.at || 0) < STUCK_MS)); },
    onChange(cb) { M.cbs.add(cb); return () => M.cbs.delete(cb); },
    onEnded(cb) { M.endCbs.add(cb); return () => M.endCbs.delete(cb); },
    // ---- 第 I 波 §4（背景音樂）
    // 放完（自然放完或 maxMs 淡出）1.5 秒內沒有新歌＝cb(card)；stop／換歌不算
    onIdle(cb) { M.idleCbs.add(cb); return () => M.idleCbs.delete(cb); },
    // 音樂音量（0–1；正在放的那首 300 ms 漸變）
    setVolume(v) {
      v = Math.max(0, Math.min(1, +v)); if (!isFinite(v)) return M.vol;
      M.vol = v;
      const cur = M.cur;
      if (cur && cur.yt) ytFade(cur, ytVol(cur), 300);
      if (cur && cur.g && cur.ctx) { try { const t = cur.ctx.currentTime; cur.g.gain.cancelScheduledValues(t); cur.g.gain.setValueAtTime(Math.max(0.0001, cur.g.gain.value), t); cur.g.gain.linearRampToValueAtTime(Math.max(0.0001, v), t + 0.3); } catch (_) {} tailFade(cur); }
      return v;
    },
    volume() { return M.vol; },
    // v17 調轉速：正在放的那首換轉速（1＝原本；音高跟著變）。替身、沒在放＝不做事
    rate(r) { const cur = M.cur; if (!cur || !cur.src || cur.src.fake || !cur.src.playbackRate || !(r > 0)) return false; try { cur.src.playbackRate.value = r; return true; } catch (_) { return false; } },
    // 正在放的那首是哪一種 session：'ambient'（背景音樂）｜'playback'（玩家點的、勝利曲、劇本）｜null（沒在放）。唱片資訊關掉時接回原本那首要照原本的 session（第 I 波 §4.2-7）
    session() { return M.cur ? (M.cur.ambient ? 'ambient' : 'playback') : null; },
    // 原始檔快取留幾首：max(6, min(12, n))（n＝背景音樂佇列長度）
    cacheFor(n) { M.lruMax = Math.max(LRU_MAX, Math.min(LRU_TOP, n | 0)); while (M.cache.size > M.lruMax) M.cache.delete(M.cache.keys().next().value); return M.lruMax; },
    // 這個網址的原始檔已經在快取（抓完了）：佇列排序、行動網路只放快取的
    cached(url) { const e = url ? M.cache.get(url) : null; return !!(e && e.ok); },
    // 有一首正在抓／解碼（還沒開始響）
    loading() { return M.pend.has(M.token); },
    // 取消還在抓的那一次 play（tok＝play 時 why.tok；已經被別的換掉＝不做事）：那次 play 回 false（'stale'），正在放的那首不動（第 I 波修正，審查 H2／M3）
    //   被取消的那次馬上收場（回 false 'stale'、不再算 loading；第 I 波 post 審查 A）
    cancel(tok) { if (!tok || tok !== M.token) return false; const p = M.pend.get(tok); newTok(); if (p) p.kill('stale'); return true; },
    // 接回唱盤上那張的那一次 play（🔊 打開、點我放歌、回前景點一下）：cb({card, session, tok, p, why})（ui 背景音樂接管；第 I 波 post 審查 K）
    onResume(cb) { M.resumeCbs.add(cb); return () => M.resumeCbs.delete(cb); },
    // 這個網址在快取裡（抓完了或正在抓）＝再要一次不會多一次下載（背景音樂「一次造訪新抓上限」照下載開始算；審查 M6）
    inCache(url) { return !!(url && M.cache.get(url)); },
    // 切背景、🔇、還沒點過畫面時記下的那張（回前景點一下／聲音打開會從頭放）：{ card, session }｜null（ui ⏸ 關背景音樂時把輪播記下的那張也清掉）
    pending() { return S.resumeCard ? { card: S.resumeCard, session: S.resumeSess === 'ambient' ? 'ambient' : 'playback' } : null; },
    // e2e 替身：這首「自然放完」（window.__dipFakeAudio 才有作用）；快取狀態
    _end() { if (!FAKE()) return false; const cur = M.cur; if (!cur || !cur.src || typeof cur.src.onended !== 'function') return false; cur.src.onended(); return true; },
    _lru() { return { max: M.lruMax, size: M.cache.size, keys: Array.from(M.cache.keys()) }; },
    // e2e（v6-6 淡入淡出）：正在放那首的音量（GainNode 當下的值）、剛淡出那首的音量與淡出毫秒、context 狀態
    _gain() { const c = M.cur, o = M.out; return { cur: c ? c.yt ? c.v / 100 : c.g.gain.value : null, curId: c && c.card ? c.card.id : null, out: o && o.g ? o.g.gain.value : null, outMs: o ? o.ms : null, outId: o ? o.id : null, outAgo: o ? nowMs() - o.at : null, ctx: S.own ? S.own.state : null }; },
  };

  // ---------------------------------------------------------------- 切背景／回前景（B13）
  // hidden：記下正在放的那張、真的停掉、suspend；visible：下一次觸碰 resume＋從頭放（iOS 要手勢才能 resume）
  function onVisibility() {
    if (document.hidden) {
      S.hidden = true;
      if (M.cur) { S.resumeCard = M.card; S.resumeSess = M.cur.ambient ? 'ambient' : null; S.resumeGiveUp = M.cur.giveUpMs || 0; newTok(); fadeOutCur(0); }
      rainStop();
      const c = S.own; if (c && c.state === 'running') { try { const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
      emitMusic(); emitSound();
      return;
    }
    S.hidden = false;
    emitMusic(); emitSound();
    if (S.armed) return;
    S.armed = true;
    const once = () => {
      S.armed = false;
      document.removeEventListener('pointerdown', once, true); document.removeEventListener('keydown', once, true);
      if (!soundOn()) return;
      resumeNow();
      resumeMusic();
    };
    document.addEventListener('pointerdown', once, true); document.addEventListener('keydown', once, true);
  }
  document.addEventListener('visibilitychange', onVisibility);
  // v6-6：context 沒在跑（iOS 被打斷成 'interrupted'、切回前景那一下的 resume 被擋）＝之後每一下點畫面都在手勢裡再 resume 一次
  //   （觸控的 pointerdown 不算使用者手勢；pointerup／touchend／click 才算）。沒開聲音、還沒解鎖、切背景中＝不碰
  function kickCtx() { const c = S.own; if (!c || c.state === 'running' || c.state === 'closed' || S.hidden || !soundOn()) return; try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, kickCtx, true));

  // ---------------------------------------------------------------- visual fx
  // 動畫保險（v159；店主 2026-12-27「玩到一半白畫面」）：手機的動畫時鐘有時會停住（切出去再回來、省電、系統忙），畫面就凍在第一格：封面翻到一半、名字透明、閃白留著不走。
  //   每一支有長度的動畫，時間到了去看一眼：時鐘沒往前走＝直接跳到結尾；還在走（被停格、放慢過）＝再等剩下的；被遊戲自己暫停的（⏸、老闆講解）＝不碰，半秒後再看
  (function () {
    const P = typeof Element === 'function' && Element.prototype, raw = P && P.animate; if (!raw || raw._guard) return;
    const look = (a, end, last) => {
      let st, t; try { st = a.playState; t = a.currentTime; } catch (_) { return; }
      if (st === 'finished' || st === 'idle') return;
      if (st === 'paused') { setTimeout(look, 500, a, end, null); return; }
      const rate = Math.abs(a.playbackRate) || 1, now = +t || 0;
      if (last !== null && now - last < 5) { try { a.finish(); G.n++; } catch (_) {} return; }
      setTimeout(look, last === null ? 250 : Math.max(200, (end - now) / rate + 200), a, end, now);
    };
    const G = { n: 0 };
    P.animate = function () {
      const a = raw.apply(this, arguments);
      try { const end = +a.effect.getComputedTiming().endTime; if (isFinite(end) && end > 0) setTimeout(() => look(a, end, 0), end / (Math.abs(a.playbackRate) || 1) + 300); } catch (_) {}
      return a;
    };
    P.animate._guard = G;
  })();
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } }
  const sp = () => S.speed || 1;
  function setSpeed(n) { S.speed = Math.max(0.25, +n || 1); }
  function layer() {
    let l = document.getElementById('dlfx-layer');
    if (!l) { l = document.createElement('div'); l.id = 'dlfx-layer'; l.className = 'dlfx-layer'; document.body.appendChild(l); }
    return l;
  }
  function anim(el, kf, o) {
    try { const a = el.animate(kf, Object.assign({}, o, { duration: (o.duration || 100) / sp() })); return a; } catch (_) { return null; }
  }
  function fin(a, ms) { return new Promise(r => { if (a && a.finished) a.finished.then(r, r); setTimeout(r, (ms || 0) / sp() + (a && a.finished ? 1000 : 0)); }); }   // 動畫不回報播完＝多等一秒自己收（v159）

  function shake(el, px, ms) {
    if (!el || reducedMotion()) return Promise.resolve();
    px = px || 4; ms = ms || 120;
    const n = Math.max(3, Math.round(ms / 40)), kf = [];
    for (let i = 0; i <= n; i++) { const k = i === n ? 0 : (1 - i / n); const dx = (i % 2 ? -1 : 1) * px * k, dy = ((i * 7) % 3 - 1) * px * 0.4 * k; kf.push({ transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)` }); }
    return fin(anim(el, kf, { duration: ms, easing: 'linear' }), ms);
  }
  // 打擊停頓：整個畫面的動畫凍住 ms（WAAPI＋CSS 動畫都暫停）
  function hitStop(ms, once) {
    ms = ms || 90;
    let list = [];
    try { list = document.getAnimations().filter(a => a.playState === 'running'); list.forEach(a => a.pause()); } catch (_) {}
    return new Promise(r => setTimeout(() => { list.forEach(a => { try { if (!once || a.playState === 'paused') a.play(); } catch (_) {} }); r(); }, ms / sp()));   // once（新牌桌 v12 D-9）：停頓中被直接做完的（點一下跳過）不再放一次；沒給＝照舊
  }
  //   v159（店主：玩到一半白畫面）：手機的動畫時鐘停住時，這一層會整片白留在畫面上。所以：平常透明、時間到用計時器拿掉（不等動畫回報）、蓋整個畫面的最多七成白。
  //   el＝只閃那一塊（「他唬你！」只閃他那張封面）
  function flash(color, ms, el) {
    ms = ms || 120;
    if (reducedMotion()) return Promise.resolve();
    const f = document.createElement('div'); f.className = 'dlfx-flash'; f.style.background = color || '#fff';
    document.body.appendChild(f);
    if (el && el.getBoundingClientRect) { const r = el.getBoundingClientRect(); Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto' }); }
    anim(f, [{ opacity: el ? 0.9 : 0.7 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
    return new Promise(r => setTimeout(() => { f.remove(); r(); }, ms / sp() + 40));
  }
  function anchorPt(el) {
    if (!el || !el.getBoundingClientRect) return { x: window.innerWidth / 2, y: window.innerHeight / 2, w: 0, h: 0 };
    const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top, w: r.width, h: r.height, cy: r.top + r.height / 2 };
  }
  // 飄字：大數字＋一行 12px 拆解；cls：'toE'|'toP'|'big'|'small'|'qi'|'neg'
  // 同時飄的字不疊在一起，也不壓在 opt.avoid 給的重要標籤（聲望條、品味輾壓鈕、橫幅…）上：
  // 先試原位，再往上／下一格一格挪（opt.prefer 'down' 先往下），都不行就挑壓得最少的位置。整條上飄的路徑都算佔位。
  const liveFloats = new Set();
  function boxOf(e) {
    if (!e) return null;
    if (Array.isArray(e)) return e;
    if (!e.getBoundingClientRect || !e.isConnected) return null;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.1) return null;   // 收起來的泡泡不算
    const r = e.getBoundingClientRect();
    return r.width && r.height ? [r.left, r.top, r.right, r.bottom] : null;
  }
  function overlap(a, b) {
    const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function floatText(anchorEl, text, sub, cls, opt) {
    opt = opt || {};
    const p = anchorPt(anchorEl);
    const d = document.createElement('div');
    d.className = 'dlfx-float ' + (cls || '');
    d.innerHTML = `<span class="n"></span>${sub ? '<span class="s"></span>' : ''}`;
    d.querySelector('.n').textContent = text;
    if (sub) d.querySelector('.s').textContent = sub;
    d.style.left = '0px'; d.style.top = '0px';
    layer().appendChild(d);
    const dur = opt.ms || 600, rise = opt.rise || 34;
    const vw = window.innerWidth || 390, vh = window.innerHeight || 700;
    const fw = (d.offsetWidth || 120) * 1.2, fh = (d.offsetHeight || 20) * 1.2;   // 彈出時放大 1.15：多留一點
    const half = Math.ceil(fw / 2) + 4;
    const clampX = x => Math.max(half, Math.min(vw - half, x));
    const clampY = y => Math.max(fh + rise + 2, Math.min(vh - 2, y));
    const x0 = clampX(p.x + (opt.dx || 0)), y0 = clampY(p.y + (opt.dy || 0) + 6);
    const foot = (x, y) => [x - fw / 2, y - fh - rise, x + fw / 2, y];
    const now = performance.now();
    const others = [];
    liveFloats.forEach(f => { if (f.until > now && f.el.isConnected) others.push(f.box); else liveFloats.delete(f); });
    const avoid = (opt.avoid || []).map(boxOf).filter(Boolean).map(b => [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4]);   // 留 4px：畫面震的時候也不擦到
    const score = b => others.reduce((t, o) => t + overlap(b, o) * 4, 0) + avoid.reduce((t, o) => t + overlap(b, o), 0);
    // 候選位置：上下各 3 格 × 左右 0／半個字寬／一個字寬；離原位越近越先試（opt.prefer 'down' 時往下的先試）
    // 挪動也有代價（pen＝每一單位挪動抵多少重疊面積）：寧可輕微壓到標籤，也不要飄離它描述的東西太遠；
    // 字壓字的權重是 4 倍，所以兩個飄字撞在一起時還是會挪開。
    const step = fh + 4, down = opt.prefer === 'down' ? 1 : -1, cands = [];
    const pen = 0.06 * fw * fh;
    for (let k = -3; k <= 3; k++) for (const j of [0, -0.5, 0.5, -1, 1]) {
      const x = clampX(x0 + j * fw), y = clampY(y0 + k * step);
      cands.push({ x, y, cost: Math.abs(k) * 2 + Math.abs(j) * 3 + (k && Math.sign(k) !== down ? 1 : 0) });
    }
    cands.sort((p, q) => p.cost - q.cost);
    let best = null;
    for (const c of cands) {
      const sc = score(foot(c.x, c.y)), tot = sc + c.cost * pen;
      if (!best || tot < best.tot) best = { x: c.x, y: c.y, sc, tot };
      if (sc === 0) break;   // 依挪動成本排序：第一個完全不壓的位置就是最佳
    }
    d.style.left = Math.round(best.x) + 'px'; d.style.top = Math.round(best.y) + 'px';
    const rec = { el: d, box: foot(best.x, best.y), until: now + (dur + 300) / sp() };
    liveFloats.add(rec);
    let a;
    if (reducedMotion()) a = anim(d, [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: dur + 300, fill: 'forwards' });
    else a = anim(d, [
      { transform: 'translate(-50%,-100%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-110%) scale(1.15)', opacity: 1, offset: 0.15 },
      { transform: `translate(-50%,calc(-100% - ${rise * 0.6}px)) scale(1)`, opacity: 1, offset: 0.7 },
      { transform: `translate(-50%,calc(-100% - ${rise}px)) scale(1)`, opacity: 0 },
    ], { duration: dur + 300, easing: 'ease-out', fill: 'forwards' });
    return fin(a, dur + 300).then(() => { liveFloats.delete(rec); d.remove(); });
  }
  // 蓋章開頭那一下的數字（2.4 倍 → .92 → 1 倍，300 ms，七成的地方到 .92）：stamp() 與 stampIn() 共用這一份
  const STAMP_IN = { ms: 300, from: 2.4, dip: 0.92, at: 0.7 };
  // stampIn(el, base)：把「蓋下去那一下」演在現成的元素上（base＝元素自己平常的 transform，例 'rotate(-2deg)'）；演完停在元素自己的樣子、不淡出、不移除。減少動態＝不演
  function stampIn(el, base) {
    if (!el || reducedMotion()) return Promise.resolve();
    const b = base ? base + ' ' : '';
    const a = anim(el, [
      { transform: `${b}scale(${STAMP_IN.from})`, opacity: 0 },
      { transform: `${b}scale(${STAMP_IN.dip})`, opacity: 1, offset: STAMP_IN.at },
      { transform: `${b}scale(1)`, opacity: 1 },
    ], { duration: STAMP_IN.ms, easing: 'ease-out' });
    return fin(a, STAMP_IN.ms);
  }
  // 蓋章：300 ms 彈出，停 ms（預設 900）後淡出。sub＝章下屬性色小字（技能名），subCls 'c'|'o'|'h'
  function stamp(anchorEl, text, cls, ms, sub, subCls) {
    const p = anchorPt(anchorEl);
    const d = document.createElement('div');
    d.className = 'dlfx-stamp ' + (cls || 'gold');
    d.textContent = text;
    if (sub) { const s = document.createElement('small'); s.textContent = sub; if (subCls) s.className = subCls; d.appendChild(s); }
    d.style.left = p.x + 'px'; d.style.top = (p.cy != null ? p.cy : p.y) + 'px';
    layer().appendChild(d);
    const hold = ms == null ? 900 : ms;
    let a;
    if (reducedMotion()) a = anim(d, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 300 + hold + 200, fill: 'forwards' });
    else a = anim(d, [
      { transform: `translate(-50%,-50%) rotate(-6deg) scale(${STAMP_IN.from})`, opacity: 0 },
      { transform: `translate(-50%,-50%) rotate(-6deg) scale(${STAMP_IN.dip})`, opacity: 1, offset: STAMP_IN.ms / (500 + hold) * STAMP_IN.at },
      { transform: 'translate(-50%,-50%) rotate(-6deg) scale(1)', opacity: 1, offset: STAMP_IN.ms / (500 + hold) },
      { transform: 'translate(-50%,-50%) rotate(-6deg) scale(1)', opacity: 1, offset: (300 + hold) / (500 + hold) },
      { transform: 'translate(-50%,-50%) rotate(-6deg) scale(.5)', opacity: 0 },
    ], { duration: 500 + hold, easing: 'ease-out', fill: 'forwards' });
    return fin(a, 500 + hold).then(() => d.remove());
  }
  // 碎光（看穿）
  function sparks(anchorEl, n) {
    if (reducedMotion()) return;
    const p = anchorPt(anchorEl);
    for (let i = 0; i < (n || 10); i++) {
      const s = document.createElement('i'); s.className = 'dlfx-spark';
      s.style.left = p.x + 'px'; s.style.top = (p.cy != null ? p.cy : p.y) + 'px';
      layer().appendChild(s);
      const ang = Math.random() * Math.PI * 2, r = 40 + Math.random() * 50;
      const a = anim(s, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * r}px,${Math.sin(ang) * r}px) scale(.3)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      fin(a, 520).then(() => s.remove());
    }
  }

  // 遇敵：roguelike.html L2344–2361 encounterFx 逐字搬（mark 改接受目標元素）。resolve＝原版 done()（≈2,021 ms）
  function encounterFx(done, opts) {
    opts = opts || {};
    const foe = opts.target || null;
    if (foe && opts.mark !== false) { const ex = document.createElement('div'); ex.className = 'rpg-excl'; ex.textContent = '！'; if (getComputedStyle(foe).position === 'static') foe.style.position = 'relative'; foe.appendChild(ex); }
    const ov = document.createElement('div'); ov.className = 'enc-ov';
    ov.innerHTML = '<div class="enc-flash"></div><div class="enc-bars">' + '<i></i>'.repeat(8) + '</div>';
    document.body.appendChild(ov);
    const t = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      await t(opts.mark === false ? 0 : 520);
      ov.classList.add('flash'); await t(3 * 220);
      ov.classList.remove('flash'); ov.classList.add('bars'); await t(640);
      ov.classList.add('black'); await t(200);
      try { if (done) done(); } catch (e) { console.error(e); }
      await t(160);
      ov.classList.add('out'); await t(380); ov.remove();
    })();
  }
  function encounter(targetEl, opts) {
    injectCss();
    return new Promise(resolve => {
      if (reducedMotion()) {
        // 不閃白：150 ms 淡入黑幕 → 換畫面 → 淡出
        const ov = document.createElement('div'); ov.className = 'enc-ov soft';
        document.body.appendChild(ov);
        requestAnimationFrame(() => ov.classList.add('on'));
        setTimeout(() => { resolve(); setTimeout(() => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 200); }, 60); }, 200);
        return;
      }
      sfx('bell');
      encounterFx(resolve, Object.assign({ target: targetEl || null }, opts || {}));
    });
  }
  // v2 進對決（SPEC-v2 §3.7＋主線裁定 #6）：保留店主拍板的「！＋閃白＋黑條」，整段 ≤2 s，鏡頭推近在黑條「之下／之後」同時跑：
  //   0 ms 他頭上「！」＋門鈴 → 200 ms 閃白一次 → 320 ms onPush()：呼叫端開始推鏡頭（約 760 ms）＋盤面從下方淡入，同時黑條一條條掃進來（steps(6)）
  //   → 約 960 ms 蓋滿：onCovered() →「！」收掉 → 1000 ms 黑條往兩邊退開（鏡頭還在收最後一段）→ 約 1420 ms 收掉、resolve。
  //   掃進來的時候縫隙裡看得到店內畫面往上收，退開時已經是兩個對決者的橫條＋盤面 → 讀起來是同一個動作。
  //   減少動態：不閃、不掃，「！」300 ms 後 onPush（鏡頭由舞台改 150 ms 淡入淡出），600 ms resolve。
  //   v12 D-9：opts.onShut＝黑條合起來那一刻（ui.js 配一聲 slam、舞台晃一下）；opts.card＝[一行, 一行]（達人登場）：全黑時一行一行打上白字、
  //     每一行叫一次 opts.onCard(i)，停 cardMs（預設 560）才推鏡頭。沒給就跟原本一模一樣
  const ENC2_CSS = `
  .enc2{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;pointer-events:none;overflow:hidden;}
  .enc2.inhost{position:absolute;z-index:60;}
  .enc2 .f{position:absolute;top:0;right:0;bottom:0;left:0;background:#fff;opacity:0;}
  .enc2.flash .f{animation:enc2Flash .18s ease-out 1;}
  @keyframes enc2Flash{0%{opacity:.85;}100%{opacity:0;}}
  .enc2 .b{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;flex-direction:column;}
  .enc2 .b i{flex:1;background:#000;transform:translateX(-101%);}
  .enc2 .b i:nth-child(even){transform:translateX(101%);}
  .enc2.in .b i{animation:encBar .32s steps(3,end) forwards;}
  .enc2.in .b i:nth-child(2),.enc2.in .b i:nth-child(7){animation-delay:.04s;}
  .enc2.in .b i:nth-child(3),.enc2.in .b i:nth-child(6){animation-delay:.08s;}
  .enc2.in .b i:nth-child(4),.enc2.in .b i:nth-child(5){animation-delay:.12s;}
  .enc2.out .b i{transform:translateX(0);animation:enc2OutR .36s steps(4,end) forwards;}
  .enc2.out .b i:nth-child(even){animation-name:enc2OutL;}
  @keyframes enc2OutR{to{transform:translateX(101%);}}
  @keyframes enc2OutL{to{transform:translateX(-101%);}}
  .enc2.soft{background:#000;opacity:0;transition:opacity .15s;} .enc2.soft.on{opacity:.85;}
  .enc2 .cd{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#fff;font-family:'Noto Sans TC','PingFang TC','Heiti TC',sans-serif;font-weight:900;white-space:nowrap;}
  .enc2 .cd b{display:block;opacity:0;font-size:26px;line-height:34px;letter-spacing:.3em;text-indent:.3em;}
  .enc2 .cd b+b{font-size:44px;line-height:58px;letter-spacing:.08em;text-indent:.08em;}
  .enc2 .cd b.on{opacity:1;animation:enc2Cd .16s steps(4,end) 1;}
  @keyframes enc2Cd{0%{opacity:0;transform:scale(2.2);}60%{opacity:1;transform:scale(.94);}100%{opacity:1;transform:scale(1);}}
  `;
  function encounter2(targetEl, opts) {
    opts = opts || {};
    injectCss();
    if (!document.getElementById('dlfx-css2')) { const st = document.createElement('style'); st.id = 'dlfx-css2'; st.textContent = ENC2_CSS; (document.head || document.documentElement).appendChild(st); }
    const t = ms => new Promise(r => setTimeout(r, ms));
    const call = fn => { try { if (fn) fn(); } catch (e) { console.error(e); } };
    let ex = null;
    if (targetEl && opts.mark !== false) {
      ex = document.createElement('div'); ex.className = 'rpg-excl'; ex.textContent = '！';
      try { if (getComputedStyle(targetEl).position === 'static') targetEl.style.position = 'relative'; } catch (_) {}
      targetEl.appendChild(ex);
    }
    api.sfx('bell');
    if (reducedMotion()) {
      return (async () => {
        await t(300); call(opts.onShut); call(opts.onPush); await t(300); if (ex) ex.remove(); call(opts.onCovered);
      })();
    }
    // v3（O2／ART-03）：opts.host（#stage）有給，黑條就只蓋在舞台裡、跟著舞台一起收；盤面從下方滑入全程看得到。
    //   0「！」→ 150 閃白 → 180 黑條掃進（3 格）→ 540 onPush（鏡頭推近＋盤面滑入）→ 580 黑條往兩邊退開 → 約 960 收掉
    const host = opts.host && opts.host.isConnected ? opts.host : null;
    const ov = document.createElement('div');
    ov.className = 'enc2' + (host ? ' inhost' : '');
    ov.innerHTML = '<div class="f"></div><div class="b">' + '<i></i>'.repeat(8) + '</div>';
    (host || document.body).appendChild(ov);
    return (async () => {
      await t(150); ov.classList.add('flash');
      await t(30); ov.classList.add('in');
      await t(360); call(opts.onShut);
      const card = Array.isArray(opts.card) ? opts.card.filter(Boolean) : [];
      if (card.length) {
        const cd = document.createElement('div'); cd.className = 'cd';
        card.forEach(x => { const b = document.createElement('b'); b.textContent = x; cd.appendChild(b); });
        ov.appendChild(cd);
        const ms = opts.cardMs || 560, gap = Math.min(220, ms / (card.length + 0.5));
        for (let i = 0; i < card.length; i++) { if (!i) await t(60); cd.children[i].classList.add('on'); if (typeof opts.onCard === 'function') call(() => opts.onCard(i)); await t(gap); }
        await t(Math.max(0, ms - 60 - gap * card.length));
        cd.remove();
      }
      call(opts.onPush);
      await t(40); if (ex) ex.remove(); call(opts.onCovered);
      ov.classList.remove('flash', 'in'); ov.classList.add('out');
      await t(380); ov.remove();
    })();
  }
  // 傳說藏家蓋章出場（roguelike.html bossIntro 移植；文字由呼叫端給）：resolve 於 2.35 s 移除時
  function bossIntro(o) {
    injectCss();
    o = o || {};
    const old = document.getElementById('dlfxBossMask'); if (old) old.remove();
    const m = document.createElement('div'); m.className = 'bossmask'; m.id = 'dlfxBossMask';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', o.title || '傳說藏家');
    m.innerHTML = `<div class="bline"></div><div class="bemoji"></div><div class="btitle"></div><div class="bsub"></div><div class="bline r"></div>`;
    if (o.spriteHtml) m.querySelector('.bemoji').innerHTML = o.spriteHtml; else m.querySelector('.bemoji').textContent = '';
    m.querySelector('.btitle').textContent = o.title || '傳說藏家';
    m.querySelector('.bsub').textContent = o.sub || '';
    document.body.appendChild(m);
    if (!reducedMotion()) document.body.classList.add('boss-shake');
    sfx('slam');
    // B-boss-intro-passthrough：登場卡吃掉所有點擊（不會點到底下的盤面）；點一下（0.6 s 後）就提早收掉
    return new Promise(r => {
      let done = false, t1 = 0, t2 = 0;
      const t0 = Date.now();
      const fin = () => { if (done) return; done = true; clearTimeout(t1); clearTimeout(t2); m.remove(); document.body.classList.remove('boss-shake'); r(); };
      const out = () => { if (done || (o.once && t2)) return; m.classList.add('out'); clearTimeout(t2); t2 = setTimeout(fin, 450); };   // o.once（新牌桌）＝只算第一下：連點的人原本每一下都重新等，下半頁一直空白
      const swallow = e => { e.stopPropagation(); e.preventDefault(); if (o.tapToClose !== false && Date.now() - t0 > 600) out(); };
      ['click', 'pointerdown', 'touchstart'].forEach(k => m.addEventListener(k, swallow, { passive: false }));
      t1 = setTimeout(out, 1850);
    });
  }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (_) {} }

  const api = {
    init, unlockFromGesture, soundOn, soundState, sessionPlayback, mountToggle, onSound, sfx, sfxNames: () => Object.keys(SFX), blip, rainStart, rainStop, music,
    // 自己的 AudioContext（v5 第六項第三期：聆聽室的控制台載主站 dip-tune.js，它的轉台音效借這個，不另開一個）
    audioContext() { try { return ctx(); } catch (_) { return null; } },
    shake, hitStop, flash, floatText, stamp, stampIn, sparks, encounter, encounter2, bossIntro, reducedMotion, setSpeed, vibrate, setSound,
    get speed() { return S.speed; },
    _state: S,
  };
  window.DipLabFx = api;
})();

(() => {
  const WORKER_URL = 'https://dip-vinyl-worker.kubinice06.workers.dev';
  const SPOTIFY_API = 'https://open.spotify.com/embed/iframe-api/v1';
  const YOUTUBE_API = 'https://www.youtube.com/iframe_api';
  // 試聽索引每天跟著上架更新：載入用 cache:'no-cache'（每次帶 ETag 回伺服器確認，沒變只回 304）。
  // 2026-10-25 以前是 force-cache＋手動換 ?v，忘了換版號，玩家手機就一直拿舊索引——
  // 宇多田ヒカル《First Love》改掛名後店主手機查不到新鍵、試聽失效即為此。
  // 2026-12-23：整份索引傳輸 1.4 MB（解開 4.4 MB），一次卻只查一張，4G 下第一首要多等近 3 秒。
  // 部署時切成 64 片（scripts/build-audio-shards.mjs），這裡算出要查的卡在哪一片、只抓那一片（約 22 KB）；
  // 沒有切片的環境（本機直接開 repo）會自動退回整份。片數與雜湊算法兩邊要一致。
  const APPLE_AUDIO_MAP_URL = '/data/apple-audio-runtime-v1.json?v=5';
  const APPLE_AUDIO_SHARDS = 64;
  // 2026-12-23 店主：「確保所有專輯都能試聽 可以掛上yt音樂連結（照之前的方式 避免掛到live版之類的）」。
  // Apple 索引沒有的卡改播這份覆核過的 YouTube Music 索引（官方專輯播放清單＋觀看數最高那首），
  // 鍵與 Apple 索引相同（appleAudioKey）。同樣用 no-cache＋ETag，不靠手動換版號。
  const YOUTUBE_PREVIEW_MAP_URL = '/data/youtube-preview-runtime-v1.json';
  const SPOTIFY_PLACEHOLDER = 'spotify:album:4aawyAB9vmqN3uQ7FjRGTy';
  const YOUTUBE_PLACEHOLDER = 'M7lc1UVf-VE';
  const IOS_DEVICE = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const MOBILE_DEVICE = IOS_DEVICE || /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
  const linkCache = new Map();
  const previewBufferCache = new Map();
  const listeners = new Set();
  let root = null, spotifyHost = null, youtubeHost = null, youtubeFrameHost = null;
  let hiddenMode = false, requestId = 0;
  let spotifyApi = null, spotifyApiPromise = null, spotifyController = null, controllerPromise = null;
  // 只有真的透過這兩個 iframe 播放過，才准對它們送暫停。Spotify 嵌入連著使用者的
  // 帳號，對一台我們從未播放過的嵌入送 pause，停掉的是店主自己正在聽的歌。
  let spotifyEngaged = false, youtubeEngaged = false;
  let youtubeApiPromise = null, youtubePlayer = null, youtubePlayerPromise = null, youtubeReady = false, youtubePrimed = false, youtubeGeneration = 0;
  let previewAudio = null, previewBufferSource = null, previewTimer = null, lastPreviewTrackId = '', previewPrimed = false, silentPreviewUrl = '';
  let keepAliveTimer = null;
  let previewArmedAt = 0, previewArmPromise = null;
  // 使用者最近一次「親手」要出聲的時間（按播放鍵、按音樂開關、點播放列表）。
  // 幾秒內若被系統中斷，視為音訊 session 交接的來回，不當成「使用者去聽串流」（見 revokeAutoplayByInterruption）。
  let lastManualPlayAt = 0;
  const MANUAL_PLAY_GRACE_MS = 4000;
  // 真實試聽正由 <audio> 元素直接播放（Web Audio 起不來時的後備，見 playPreviewElement）
  let previewElementActive = false;
  let currentPreviewData = null, lastFailCode = '';
  const appleAudioEntries = Object.create(null), appleAudioLoads = new Map(), appleAudioReady = new Set();
  let appleAudioWhole = null;
  let youtubePreviewMap = null, youtubePreviewMapPromise = null, youtubePreviewMapFailedAt = 0;
  // YouTube 試聽的 30 秒收尾（綁 youtubeGeneration，不綁 requestId：之後的請求若在起播前就失敗，也要準時停）；
  // youtubeUnavailable＝iframe API／播放器建不起來（iOS 才不會一直回 Y2「再點一次」）。2026-12-23 程式碼審查
  let youtubeEndTimer = null, youtubeEndFadeTimer = null, youtubeUnavailable = false;
  // 店主要求：整體音量固定 50%，開頭 1.5 秒淡入、結尾 1.5 秒淡出。
  // iOS 忽略 audio.volume，iTunes 路徑須經 Web Audio GainNode 才能真正控音量。
  const BASE_GAIN = 0.5, YT_BASE_VOLUME = 50, FADE_MS = 1500, PREVIEW_BUFFER_CACHE_LIMIT = 3;
  let audioCtx = null, previewGain = null, previewVolumeTimer = null, previewFadeTimer = null, youtubeFadeTimer = null;
  // 自己記住音量狀態：gain.value 要等下一個 render quantum 才會反映剛排下去的
  // setValueAtTime，緊接著讀會拿到舊值。previewRampEnd 是最後一段 ramp 的結束時間。
  let previewLevel = 0, previewRampEnd = 0;
  // ───────── 自動播放的授權模型（2026-08-10 改版）─────────
  // 網頁沒有任何 API 能得知使用者此刻是否正在用別的 App 聽音樂——iOS 原生的
  // isOtherAudioPlaying 沒開放給網頁，Android 完全沒有對應介面，而
  // navigator.audioSession（宣告自己是可混音的背景音）只有 Safari 實作，
  // 且 ambient 的效果是「跟對方疊著播」而不是「不播」。
  //
  // 舊版做法是「每次造訪都要先按一次播放」（存 sessionStorage）。店主要求改成：
  // 沒在聽串流的人應該一進來就有聲音，聽串流的人則要能被偵測並自動閉嘴。
  // 因此改成「這次造訪的記憶 + 碰撞偵測」（2026-10-23 店主改成預設開啟）：
  //   1. 每次造訪預設開（'on'），直接自動播放。
  //   2. 使用者按掉開關 → 這次造訪都是關。
  //   3. 偵測到聲音被別的 App 搶走 → 視為「使用者選擇串流」，這次造訪改成 'off'。
  // 「出聲前先問系統有沒有人在播」做不到，所以保證是「每次造訪最多撞一次，撞過就學乖」。
  const AUTOPLAY_MEMORY_KEY = 'dip:autoplay';
  // 舊的每次造訪授權保留在程式裡，改由旗標斷路（要退回舊行為就把兩個旗標打開）。
  const AUTOPLAY_CONSENT_KEY = 'dip:autoplay-consent';
  const PERSIST_SESSION_CONSENT = false;
  // 全站第一次點擊就武裝音訊 = 一進站就搶走 Spotify 的音訊焦點，這是原始災情的根。
  // 武裝改為只在播放鍵／音樂開關這種「明確要出聲」的手勢內進行。
  const GLOBAL_GESTURE_ARM = false;
  // YouTube 解鎖會真的以 1% 音量播一小段（同樣搶焦點）。預設仍關；2026-12-23 起改成：
  // 播放器已因 YouTube 來源建好時，「明確要出聲」的手勢（unlock grant）會順手解鎖（見 unlock）。
  const UNLOCK_YOUTUBE_DEFAULT = false;
  // 載入頁面就預先建好 Spotify／YouTube 兩個 iframe 播放器。詳見 mount() 內的說明：
  // Spotify 嵌入是一台連著使用者帳號的播放器，會讓我們無意間停掉店主正在聽的串流。
  const EAGER_IFRAME_PLAYERS = false;

  // 2026-10-23 店主：「預設開啟」＝每次來都是開的。開關（手動按掉、偵測到串流搶焦點）只記在
  // 這次造訪（sessionStorage：同一個分頁／App 沒關掉前都有效），關掉分頁或 App 再來就回到開。
  // 舊版記在 localStorage 的 'off' 會讓裝置永遠靜音（店主手機就是這樣），讀到就清掉。
  try { localStorage.removeItem(AUTOPLAY_MEMORY_KEY); } catch (_) {}
  function readAutoplayMemory() {
    try {
      const value = sessionStorage.getItem(AUTOPLAY_MEMORY_KEY);
      return value === 'on' || value === 'off' ? value : '';
    } catch (_) { return ''; }
  }
  function writeAutoplayMemory(value) {
    try { sessionStorage.setItem(AUTOPLAY_MEMORY_KEY, value); } catch (_) {}
  }

  let autoplayConsent = false;
  try { if (PERSIST_SESSION_CONSENT) autoplayConsent = sessionStorage.getItem(AUTOPLAY_CONSENT_KEY) === '1'; } catch (_) {}
  // 裝置記憶蓋過 session 授權：'on' 直接放行自動播放，'off' 一律安靜。
  // 2026-10-23 店主：預設開啟——沒表態過的裝置當成 'on'，按過關閉（或偵測到串流搶焦點）才記成 'off'。
  const initialMemory = readAutoplayMemory() || 'on';
  autoplayConsent = initialMemory === 'on';

  // 開關關著（🔇）時玩家親手按播放：只放行「這一首」，不打開自動試聽（2026-11-03 店主回報：
  // 「已經把網頁的聲音關閉，串流卻還是會停止」）。舊版手動播放直接把 autoplayConsent 設成 true，
  // 喇叭卻還顯示 🔇——之後每次抽卡的 gpEnsurePlayer／warmAlbum 都照常武裝 keep-alive、resume
  // AudioContext，串流每抽一張就被停一次。這張播完（stopped／error）通行證就收回，音訊圖一併關掉。
  let manualPass = false;
  function audioAllowed() { return autoplayConsent || manualPass; }

  let state = { status: 'idle', provider: null, artist: '', album: '', cover: '', consent: autoplayConsent };
  let mediaSessionActive = false;
  const revokeListeners = new Set();

  // 借這個出聲通道的人（2026-12-23）：類型挑片的星圖版在選類型時，會把每一類的歌各唱幾秒。那些片段自己接在
  // 同一個 AudioContext 上，不走 playAlbum，播放器原本不知道有人在唱——被串流搶走、切去別的 App、關開關時就管不到。
  // 登記 { playing()：現在有沒有聲音, holding()：還會接著唱（中間的空檔也算）, stop(reason)：閉嘴 }，一次只有一個；沒人借＝null，一切照舊。
  let guest = null;
  function setGuest(g) {
    const had = guest; guest = g || null;
    if (had && !guest) armKeepAliveRelease(1500);      // 借的人走了、也沒有別的歌在放：墊場的靜音別再佔著（客人可能正要接回自己的音樂）
  }
  const guestOn = () => { try { return !!guest?.playing?.(); } catch (_) { return false; } };
  const guestStays = () => { try { return guestOn() || !!guest?.holding?.(); } catch (_) { return false; } };
  const hushGuest = reason => { try { guest?.stop?.(reason); } catch (_) {} };

  function hasAutoplayConsent() { return autoplayConsent; }
  // 'on' | 'off'——頁面用它決定顯示開關圖示。沒表態過的裝置預設 'on'（2026-10-23 店主）。
  function autoplayPreference() { return readAutoplayMemory() || 'on'; }

  // 刻意不發事件：授權是在手勢當下、緊接著要起播時給的。走 emit() 會順手跑一次
  // syncMediaSession，而此刻 status 還停在 stopped，會把剛武裝好的 keep-alive src
  // 拆掉（iOS 第一次播放就會沒聲音）；就算避開 media session，訂閱者收到的也是
  // 上一張的 artist/album，反而會把播放鈕圖示打回停止。呼叫端自己同步介面即可。
  // 只給「這次造訪」的授權，不寫裝置記憶：唱片櫃點某張唱片是針對那一張的動作，
  // 不該順手把對戰／試煉的自動播放也打開（否則下次邊聽串流邊開對戰又會被搶）。
  // 要寫進裝置記憶的是音樂開關，走 setAutoplayPreference(true)。
  function grantAutoplayConsent() {
    if (readAutoplayMemory() === 'off') { manualPass = true; return false; }
    if (autoplayConsent) return false;
    autoplayConsent = true;
    state = { ...state, consent: true };
    try { if (PERSIST_SESSION_CONSENT) sessionStorage.setItem(AUTOPLAY_CONSENT_KEY, '1'); } catch (_) {}
    return true;
  }

  // 店主自己按下靜音，或偵測到串流把焦點搶回去。兩者都要記進裝置，下次不再自動出聲。
  function setAutoplayPreference(enabled) {
    if (enabled) { writeAutoplayMemory('on'); return grantAutoplayConsent(); }
    writeAutoplayMemory('off');
    autoplayConsent = false;
    manualPass = false;
    state = { ...state, consent: false };
    try { if (PERSIST_SESSION_CONSENT) sessionStorage.removeItem(AUTOPLAY_CONSENT_KEY); } catch (_) {}
    releaseAudio();
    return true;
  }

  function onAutoplayRevoked(callback) {
    if (typeof callback !== 'function') return () => {};
    revokeListeners.add(callback);
    return () => revokeListeners.delete(callback);
  }

  // 偵測到別的 App 把音訊焦點拿回去。系統只通知「輸的一方」，所以我們偵測得到
  // 自己被中斷（iOS：AudioContext 轉 interrupted；Android：播放中被系統 suspend），
  // 但偵測不到「我們蓋過別人」——後者只能靠每場開聲時的提示涵蓋。
  function revokeAutoplayByInterruption(reason) {
    if (!autoplayConsent) {
      // 開關本來就關、只是手動放行這一首：被串流搶走就停，偏好不用動。
      if (manualPass) {
        // stop() 只停試聽，context 還在（iOS 是 'interrupted'），切回分頁時 WebKit 會自動恢復它、再把串流停掉。
        releaseAudio();
        if (Date.now() - lastManualPlayAt < MANUAL_PLAY_GRACE_MS) revokeListeners.forEach(listener => { try { listener({ reason, kept: true }); } catch (_) {} });
      }
      return false;
    }
    // 使用者幾秒前才親手按下播放／開關，這時被中斷多半是系統交接 audio session 的來回：
    // 我們剛把對方的串流打斷、session 一鬆手對方收到「可續播」就自動接回、再把我們中斷。
    // 這不是使用者改變心意。若照舊把裝置記憶寫成 off 並跳「偵測到你在聽其他音樂」，
    // 使用者看到的就是「按了播放沒反應、開關還自己關掉」（2026-10-18 店主回報）。
    // 寬限內只停這一次、偏好不動，提示改成請他再按一次播放。
    if (Date.now() - lastManualPlayAt < MANUAL_PLAY_GRACE_MS) {
      // 同上：寬限內也要連 context 一起關（2026-11-05 店主：「按串流連結去聽歌，換回網頁時串流就停了」）
      releaseAudio();
      revokeListeners.forEach(listener => { try { listener({ reason, kept: true }); } catch (_) {} });
      return false;
    }
    setAutoplayPreference(false);
    revokeListeners.forEach(listener => { try { listener({ reason }); } catch (_) {} });
    return true;
  }

  // 徹底把音訊交還給系統：停試聽、停靜音 keep-alive、拆掉媒體卡片、suspend AudioContext。
  // 少了任何一項，Spotify 那邊按播放後仍可能被我們這頁再搶一次。
  function releaseAudio() {
    clearTimeout(keepAliveTimer);
    hushGuest('release');
    try { stop(); } catch (_) {}
    try {
      if (previewAudio) {
        previewAudio.loop = false;
        if (!previewAudio.paused) previewAudio.pause();
        previewAudio.removeAttribute('src');
        previewAudio.load?.();
      }
    } catch (_) {}
    clearMediaSession();
    closeAudioGraph();
  }

  // 關掉 AudioContext（不是 suspend）。2026-11-03：原本只在 state === 'running' 時 suspend，
  // 但被串流搶走的 context 在 iOS 是 'interrupted'，於是根本沒被停；之後玩家切回這個分頁或解鎖手機，
  // WebKit 結束中斷時會自動把它恢復運轉，重新要走音訊焦點——喇叭明明是 🔇，串流卻又被停。
  // close 之後就沒有東西可以被「恢復」。下次要出聲時 ensurePreviewGraph 會在手勢內重建；
  // 已解碼的 AudioBuffer 不綁 context，快取照用。
  function closeAudioGraph() {
    const ctx = audioCtx;
    if (!ctx) return;
    hushGuest('close');
    audioCtx = null;
    previewGain = null;
    previewLevel = 0;
    previewRampEnd = 0;
    try { const r = ctx.close?.(); if (r?.catch) r.catch(() => {}); } catch (_) {}
  }

  // 手動放行的那一首結束：收回通行證。開關仍是關的話，連靜音 keep-alive 與音訊圖都交還給系統。
  function endManualPass() {
    manualPass = false;
    if (autoplayConsent) return;
    clearTimeout(keepAliveTimer);
    try {
      if (previewAudio && !previewElementActive) {
        previewAudio.loop = false;
        if (!previewAudio.paused) previewAudio.pause();
        previewAudio.removeAttribute('src');
        previewAudio.load?.();
      }
    } catch (_) {}
    closeAudioGraph();
  }

  function emit(next) {
    state = { ...state, ...next };
    syncMediaSession(state);
    if (manualPass && (state.status === 'stopped' || state.status === 'error')) endManualPass();
    listeners.forEach(listener => { try { listener({ ...state }); } catch (_) {} });
  }

  // 鎖定畫面／通知列的媒體卡片。不主動設定時，Android Chrome 會自己抓頁面標題與
  // 網站圖示充當 metadata，於是把瀏覽器收起來後鎖屏會留一則掛著 dip logo 的播放器；
  // 更糟的是試聽結束後那則通知不會自己消失，按下它的播放鍵只會喚醒靜音 keep-alive
  // （顯示在播、實際沒聲音）。這裡在真的出聲時填入專輯資訊，播完或停止就銷毀 session。
  function syncMediaSession(current) {
    if (current.status === 'playing') setMediaSession(current);
    else if (current.status === 'stopped' || current.status === 'error' || current.status === 'idle') clearMediaSession();
  }

  const MEDIA_ACTIONS = ['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto'];

  function setMediaSession({ artist = '', album = '', trackName = '', cover = '' } = {}) {
    const session = navigator.mediaSession;
    if (!session) return;
    try {
      if (typeof window.MediaMetadata === 'function') {
        session.metadata = new window.MediaMetadata({
          title: trackName || album || 'dip vinyl 試聽',
          artist, album,
          artwork: /^https?:\/\//i.test(String(cover)) ? [{ src: cover, sizes: '512x512' }] : []
        });
      }
      session.playbackState = 'playing';
    } catch (_) {}
    // 只掛停止類動作。30 秒試聽是一次性的 AudioBufferSource，沒有可回復的「繼續播放」，
    // 因此刻意不註冊 play——沒有 play handler，鎖屏就不會給出按了不會出聲的播放鍵。
    const stopFromLockScreen = () => { try { stop({ fade: true }); } catch (_) {} };
    MEDIA_ACTIONS.forEach(action => {
      const handler = action === 'pause' || action === 'stop' ? stopFromLockScreen : null;
      try { session.setActionHandler(action, handler); } catch (_) {}
    });
    mediaSessionActive = true;
  }

  function clearMediaSession() {
    const session = navigator.mediaSession;
    const hadSession = mediaSessionActive;
    mediaSessionActive = false;
    if (session) {
      MEDIA_ACTIONS.forEach(action => { try { session.setActionHandler(action, null); } catch (_) {} });
      try { session.playbackState = 'none'; } catch (_) {}
      try { session.metadata = null; } catch (_) {}
    }
    // playbackState='none' 只是把卡片標成非播放中，Chrome 仍會把它留在鎖定畫面上。
    // 要讓它真的收掉，必須拆掉還掛著音源的 <audio>。keep-alive 這時已經暫停，拆 src
    // 不影響下一次播放：primePreviewFromGesture 每次都會重新指定 src 再 play。
    if (previewAudio && (hadSession || previewAudio.getAttribute('src'))) {
      try {
        previewAudio.loop = false;
        if (!previewAudio.paused) previewAudio.pause();
        previewAudio.removeAttribute('src');
        previewAudio.load?.();
      } catch (_) {}
    }
  }

  function addStyle() {
    if (document.getElementById('dipPlayerStyle')) return;
    const style = document.createElement('style');
    style.id = 'dipPlayerStyle';
    style.textContent = `
      .dip-player{width:100%;min-width:0}.dip-player-provider{width:100%;min-height:80px}
      .dip-player iframe{display:block;width:100%;border:0;border-radius:8px;background:#111}
      .dip-player-provider.is-inactive{position:fixed!important;width:1px!important;height:1px!important;min-height:1px!important;left:-9999px!important;top:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important}
      .dip-player-hidden{position:fixed!important;width:1px!important;height:1px!important;left:-9999px!important;top:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important;z-index:-1!important}
      .dip-player-hidden .dip-player-provider,.dip-player-hidden iframe{width:1px!important;height:1px!important;min-height:1px!important;border:0!important}
      /* YouTube IFrame API requires a real player surface. Keep it 200px inside the
         clipped 1px root so hidden playback never participates in page layout. */
      .dip-player-hidden .dip-player-youtube,.dip-player-hidden .dip-player-youtube iframe{width:200px!important;height:200px!important;min-height:200px!important}
      /* 自動播放提示：position:fixed 而非 absolute——不必要求呼叫頁的容器是定位元素，
         也保證完全不參與版面計算（對戰頁是「一屏不滾動」的版面，不能被推擠）。 */
      .dip-autoplay-hint{position:fixed;z-index:9999;max-width:calc(100vw - 24px);background:#fff;color:#111;border:1px solid #111;padding:5px 9px;font-family:'Space Mono','PingFang TC','Noto Sans TC','Microsoft JhengHei',monospace;font-size:9px;line-height:1.5;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:2px 2px 0 #111;pointer-events:none;opacity:0;transform:translateY(-4px);transition:opacity .35s ease,transform .35s ease}
      .dip-autoplay-hint::before{content:'';position:absolute;top:-4px;right:var(--dip-hint-arrow,16px);width:6px;height:6px;background:#fff;border-left:1px solid #111;border-top:1px solid #111;transform:rotate(45deg)}
      .dip-autoplay-hint.is-shown{opacity:1;transform:translateY(0)}
      .dip-autoplay-toggle{font-family:'Space Mono','PingFang TC','Noto Sans TC','Microsoft JhengHei',monospace;font-size:12px;line-height:1;background:none;border:1px solid currentColor;padding:5px 7px;cursor:pointer;color:inherit;transition:opacity .15s}
      .dip-autoplay-toggle.is-muted{opacity:.45}
      /* is-plain：放在頂欄登入區旁邊的低調版，不要框、不要搶視覺。 */
      .dip-autoplay-toggle.is-plain{border:none;padding:0;font-size:15px;line-height:1;opacity:.5}
      .dip-autoplay-toggle.is-plain:hover{opacity:.9}
      .dip-autoplay-toggle.is-plain.is-muted{opacity:.32}
    `;
    document.head.appendChild(style);
  }

  let hintShowTimer = null, hintFadeTimer = null, hintNode = null;

  // 錨在音樂開關下方浮 4 秒的小提示。三種用途：裝置首次造訪告知有這功能、
  // 每場第一首自動試聽出聲時告知怎麼關、偵測到串流搶回焦點後告知已自動停用。
  function showHint(anchor, text, { duration = 4000 } = {}) {
    if (!anchor?.getBoundingClientRect || !text) return false;
    addStyle();
    clearTimeout(hintShowTimer);
    clearTimeout(hintFadeTimer);
    if (!hintNode) {
      hintNode = document.createElement('div');
      hintNode.className = 'dip-autoplay-hint';
      hintNode.setAttribute('role', 'status');
      document.body.appendChild(hintNode);
    }
    hintNode.classList.remove('is-shown');
    hintNode.textContent = text;
    const rect = anchor.getBoundingClientRect();
    if (!rect.width && !rect.height) return false;
    hintNode.style.top = `${Math.round(rect.bottom + 6)}px`;
    hintNode.style.right = `${Math.max(6, Math.round(window.innerWidth - rect.right))}px`;
    // 箭頭對準錨點中心：泡泡右緣與開關右緣切齊，中心即距右緣半個開關寬。
    hintNode.style.setProperty('--dip-hint-arrow', `${Math.max(6, Math.round(rect.width / 2 - 3))}px`);
    hintShowTimer = setTimeout(() => hintNode?.classList.add('is-shown'), 60);
    hintFadeTimer = setTimeout(() => hintNode?.classList.remove('is-shown'), 60 + duration);
    return true;
  }

  // ───────── 共用的自動播放開關 ─────────
  // 每個有內建試聽的介面都需要同一組行為：開關圖示、三種提示、狀態同步、碰撞偵測後
  // 自動回到靜音。過去這些在 battle 與 roguelike 各手刻一份，而**手刻的版本就是漏掉
  // 授權檢查的來源**（碰一下卡片就停掉店主的串流）。改成這裡出一份，新增試聽介面
  // 只要 createToggle() 就有完整且一致的行為。
  const HINT_SEEN_KEY = 'dip:autoplay-hint-seen';
  let autoHintShownThisVisit = false;
  const DEFAULT_TOGGLE_HINTS = {
    first: '♪ 點這裡開啟自動試聽',
    auto: '♪ 自動試聽中 · 點這裡可關閉',
    revoked: '偵測到你在聽其他音樂 · 已暫停自動試聽',
    // 開啟開關但當下沒有東西可播（armOnEnable:false 的頁面）
    enabled: '♪ 自動試聽已開啟 · 抽到卡就會播放',
    // 手動播放剛起就被別的音訊中斷（寬限內不寫 off，見 revokeAutoplayByInterruption）
    interrupted: '♪ 試聽被其他音訊打斷 · 再按一次播放鍵'
  };

  function createToggle(container, options = {}) {
    if (!container?.appendChild) return null;
    addStyle();
    const hints = { ...DEFAULT_TOGGLE_HINTS, ...(options.hints || {}) };
    const button = document.createElement('button');
    button.type = 'button';
    button.className = ['dip-autoplay-toggle', options.className || ''].filter(Boolean).join(' ');
    const sync = () => {
      const on = autoplayPreference() === 'on';
      button.textContent = on ? '🔊' : '🔇';
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', on ? '關閉自動試聽' : '開啟自動試聽');
      button.classList.toggle('is-muted', !on);
    };
    button.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const enable = autoplayPreference() !== 'on';
      setAutoplayPreference(enable);
      sync();
      // 開啟時預設順手武裝音訊（這一下是授權手勢，iOS 只認同步手勢）。但「武裝」＝靜音
      // keep-alive 開始播＝向系統要走音訊焦點＝停掉玩家正在聽的串流——而此刻根本沒有東西要出聲。
      // 知道自己有沒有可播內容的頁面（抽卡結果頁）傳 armOnEnable:false，並在 onToggle 裡
      // 直接起播（回傳 true）：真的要出聲才搶焦點，只是切開關不搶。
      // 2026-10-18 店主回報：聽串流時切開開關，串流被停、按播放鍵又沒反應，病灶就在這裡。
      if (enable && options.armOnEnable !== false) unlock();
      if (enable) lastManualPlayAt = Date.now();
      let started = false;
      try { started = options.onToggle?.(enable) === true; } catch (_) {}
      if (enable) {
        autoHintShownThisVisit = true;
        showHint(button, (started || options.armOnEnable !== false) ? hints.auto : hints.enabled);
      }
    });
    container.appendChild(button);
    sync();
    // 每次造訪第一次真的出聲時提示一次關閉方法。偵測不到「我們蓋過別人的串流」
    // （系統只通知被搶的一方），所以用「每次造訪開聲必提示」把那個情境涵蓋進來。
    const offState = onStateChange(state => {
      sync();
      if (!autoHintShownThisVisit && state.status === 'playing') {
        autoHintShownThisVisit = true;
        showHint(button, hints.auto);
      }
    });
    const offRevoke = onAutoplayRevoked((info) => { sync(); showHint(button, info?.kept ? hints.interrupted : hints.revoked); });
    // 裝置從未表態：靜音，但要讓玩家知道有這個功能。整台裝置只提示一次。
    if (autoplayPreference() === 'unset') {
      let seen = false;
      try { seen = localStorage.getItem(HINT_SEEN_KEY) === '1'; } catch (_) {}
      if (!seen) {
        try { localStorage.setItem(HINT_SEEN_KEY, '1'); } catch (_) {}
        setTimeout(() => showHint(button, hints.first), 900);
      }
    }
    return {
      el: button,
      sync,
      destroy() { offState(); offRevoke(); button.remove(); }
    };
  }

  function setProvider(provider) {
    spotifyHost?.classList.toggle('is-inactive', provider !== 'spotify');
    youtubeHost?.classList.toggle('is-inactive', provider !== 'youtube');
  }

  function mount(container, options = {}) {
    if (!container?.appendChild) return false;
    addStyle();
    hiddenMode = options.hidden === true;
    if (!root) {
      root = document.createElement('div');
      root.className = 'dip-player';
      spotifyHost = document.createElement('div');
      spotifyHost.className = 'dip-player-provider dip-player-spotify is-inactive';
      youtubeHost = document.createElement('div');
      youtubeHost.className = 'dip-player-provider dip-player-youtube is-inactive';
      youtubeFrameHost = document.createElement('div');
      youtubeHost.appendChild(youtubeFrameHost);
      root.append(spotifyHost, youtubeHost);
    }
    root.classList.toggle('dip-player-hidden', hiddenMode);
    if (root.parentNode !== container) container.appendChild(root);
    installAudioUnlock();
    void loadYoutubePreviewMap();
    // 2026-08-10 斷路：原本每次載入就先建好 Spotify 與 YouTube 兩個 iframe 播放器來預熱。
    // 但 2026-07-23 起 order 只剩 iTunes、固定 YouTube 的卡也刻意靜音，這兩個播放器
    // 全站都不會用到——留著只有壞處：
    //   Spotify 嵌入本身就是一台連著使用者帳號的播放器。stop() 裡的
    //   spotifyController?.pause?.() 會對它送出暫停，於是「點卡片開／關資訊」這種
    //   完全不出聲的操作，也會把店主正在聽的 Spotify 停掉——而且因為我們從未取得
    //   音訊焦點，鎖定畫面的媒體卡片仍顯示 Spotify，看起來完全不像我們幹的。
    // playSpotify／playYoutube 仍會在需要時自己 lazy 建立，恢復 order 不必改這裡。
    // 2026-12-23 起 YouTube 索引的卡會用到 YouTube 播放器：遇到這類卡（warmYoutubeFor／mappedYoutubePreview）才建，
    // 仍不在載入時預建。
    if (EAGER_IFRAME_PLAYERS) {
      void ensureController(SPOTIFY_PLACEHOLDER);
      void ensureYoutubePlayer();
    }
    return root;
  }

  function withTimeout(promise, ms) {
    return new Promise(resolve => {
      const timer = setTimeout(() => resolve(null), ms);
      promise.then(value => { clearTimeout(timer); resolve(value); }, () => { clearTimeout(timer); resolve(null); });
    });
  }

  function loadSpotifyApi() {
    if (spotifyApi) return Promise.resolve(spotifyApi);
    if (spotifyApiPromise) return spotifyApiPromise;
    spotifyApiPromise = new Promise(resolve => {
      const previous = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = api => {
        spotifyApi = api;
        resolve(api);
        if (typeof previous === 'function') { try { previous(api); } catch (_) {} }
      };
      let script = document.getElementById('spotifyIframeApi');
      if (!script) {
        script = document.createElement('script');
        script.id = 'spotifyIframeApi';
        script.src = SPOTIFY_API;
        script.async = true;
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      }
    });
    return withTimeout(spotifyApiPromise, 10000);
  }

  function loadYoutubeApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (youtubeApiPromise) return withTimeout(youtubeApiPromise, 10000); // 每個呼叫端都有逾時（不只第一個）
    youtubeApiPromise = new Promise(resolve => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        youtubeUnavailable = false;
        resolve(window.YT || null);
        if (typeof previous === 'function') { try { previous(); } catch (_) {} }
      };
      let script = document.getElementById('youtubeIframeApi');
      if (!script) {
        script = document.createElement('script');
        script.id = 'youtubeIframeApi';
        script.src = YOUTUBE_API;
        script.async = true;
        script.onerror = () => { youtubeUnavailable = true; resolve(null); };
        document.head.appendChild(script);
      }
    });
    return withTimeout(youtubeApiPromise, 10000);
  }

  async function ensureController(uri = SPOTIFY_PLACEHOLDER) {
    if (spotifyController) return spotifyController;
    if (controllerPromise) return withTimeout(controllerPromise, 8000);
    const api = await loadSpotifyApi();
    if (!api?.createController || !spotifyHost) return null;
    controllerPromise = new Promise(resolve => {
      try {
        api.createController(spotifyHost, { uri, width: '100%', height: 152 }, controller => {
          spotifyController = controller;
          resolve(controller);
        });
      } catch (_) { resolve(null); }
    });
    return withTimeout(controllerPromise, 8000);
  }

  async function ensureYoutubePlayer() {
    if (youtubePlayer && youtubeReady) return youtubePlayer;
    const settle = player => { if (!player && !youtubeReady) youtubeUnavailable = true; return player; };
    if (youtubePlayerPromise) return withTimeout(youtubePlayerPromise, 8000).then(settle);
    const api = await loadYoutubeApi();
    if (!api?.Player || !youtubeFrameHost) return settle(null);
    youtubePlayerPromise = new Promise(resolve => {
      try {
        youtubePlayer = new api.Player(youtubeFrameHost, {
          width: '100%', height: '152', videoId: YOUTUBE_PLACEHOLDER,
          playerVars: { playsinline: 1, controls: 1, rel: 0, origin: location.origin },
          events: {
            onReady: () => { youtubeReady = true; youtubeUnavailable = false; resolve(youtubePlayer); },
            onStateChange: event => onYoutubeStateChange(event?.data),
            onError: () => {}
          }
        });
      } catch (_) { resolve(null); }
    });
    return withTimeout(youtubePlayerPromise, 8000).then(settle);
  }

  // iframe 自己停了（別的 App 拿走音訊焦點、使用者按了 iframe 的暫停、播到 endSeconds）而狀態還是「播放中」：
  // 收成 stopped。頁面在背景時被停＝被系統中斷，比照 Apple 試聽撤回自動播放（2026-11-05 店主：「換回網頁時串流就停了」）。
  // 自己送的暫停都會先改狀態或遞增 youtubeGeneration，這裡延遲 400 ms 再看，避免把自己的換曲當成中斷。
  function onYoutubeStateChange(code) {
    if (code !== 0 && code !== 2) return;
    const generation = youtubeGeneration, token = requestId;
    setTimeout(() => {
      if (generation !== youtubeGeneration || token !== requestId) return;
      if (state.provider !== 'youtube' || state.status !== 'playing') return;
      let now = -1;
      try { now = youtubePlayer?.getPlayerState?.(); } catch (_) {}
      if (now === 1 || now === 3) return;
      clearTimeout(youtubeEndTimer);
      clearTimeout(youtubeEndFadeTimer);
      clearInterval(youtubeFadeTimer);
      setProvider(null);
      emit({ status:'stopped', provider:null, tracks:[], trackId:'' });
      if (code === 2 && document.visibilityState === 'hidden') revokeAutoplayByInterruption('youtube-interrupted');
    }, 400);
  }

  function primeYoutubeFromGesture() {
    // 2026-12-23：只在真的手勢裡解鎖（index 的抽卡流程會在 await 之後、手勢外呼叫 unlock；那時起播既解不了 iOS 的鎖，
    // 又會在桌機搶走音訊焦點）。
    if (youtubePrimed || !youtubeReady || !youtubePlayer || !inUserGesture()) return false;
    try {
      // 已經在播（桌機／Android 不必解鎖就能播）：別去動它，否則 160 ms 後的暫停會把正在播的試聽停掉
      const playing = youtubePlayer.getPlayerState?.();
      if (playing === 1 || playing === 3) { youtubePrimed = true; return true; }
      // iOS 只把手勢處理器直接觸發的有聲播放視為授權；mute→play 不會解鎖後續有聲切歌。
      // 同一個常駐 iframe 以 1% 音量短播後暫停，回合結算時只需換這個 player 的內容。
      youtubePlayer.unMute?.();
      youtubePlayer.setVolume?.(1);
      youtubeEngaged = true;
      youtubePlayer.playVideo?.();
      youtubePrimed = true;
      const generation = youtubeGeneration;
      setTimeout(() => {
        try {
          // 若手勢後已開始載入真正要播的專輯，generation 會遞增；此時不能再讓
          // 解鎖用的延遲動作把 1.5 秒淡入直接跳回 30%。
          if (generation === youtubeGeneration) {
            // 沒真的開始播（-1 未開始／5 待播）＝這次沒解鎖成功（例：手勢已過期），下一次手勢再試
            const st = youtubePlayer.getPlayerState?.();
            if (st !== 1 && st !== 3) youtubePrimed = false;
            youtubePlayer.pauseVideo?.();
            youtubePlayer.setVolume?.(YT_BASE_VOLUME);
          }
        } catch (_) {}
      }, 160);
      return true;
    } catch (_) { return false; }
  }

  function silentPreviewSource() {
    if (silentPreviewUrl) return silentPreviewUrl;
    const samples = 2000, bytes = new Uint8Array(44 + samples), view = new DataView(bytes.buffer);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i); };
    write(0, 'RIFF'); view.setUint32(4, 36 + samples, true); write(8, 'WAVE'); write(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, 8000, true); view.setUint32(28, 8000, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
    write(36, 'data'); view.setUint32(40, samples, true); bytes.fill(128, 44);
    silentPreviewUrl = URL.createObjectURL(new Blob([bytes], { type:'audio/wav' }));
    return silentPreviewUrl;
  }

  // 真實試聽改由 AudioBufferSourceNode → GainNode → 喇叭，避免 iOS Safari
  // 的 MediaElementAudioSourceNode 偶發旁路，讓 <audio> 以 100% 直接出聲。
  // AudioContext 必須在點擊手勢內先建立／喚醒，稍後非同步解碼才能正常 start。
  function ensurePreviewGraph() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        audioCtx = new Ctx();
        previewGain = audioCtx.createGain();
        previewGain.gain.value = 0;
        previewGain.connect(audioCtx.destination);
        watchAudioInterruption(audioCtx);
      } catch (_) { audioCtx = null; previewGain = null; }
    }
    // 只在有授權時才 resume。建立一個 suspended 的 context 不會驚動系統，但
    // **resume 會向系統要走音訊焦點**、停掉玩家正在聽的串流。抽卡時的 warmAlbum
    // 預先解碼就是走到這裡，於是「還沒開試聽、只是抽了一張牌」也會把 Spotify 停掉。
    if (!audioAllowed()) return;
    if (audioCtx && audioCtx.state !== 'running') { try { audioCtx.resume?.()?.catch?.(() => {}); } catch (_) {} }
  }

  // 串流把音訊焦點搶回去時，我們這邊會被系統中斷：iOS Safari 把 AudioContext 轉成
  // 'interrupted'，Android Chrome 則是在播放中被 suspend。只在「自認正在播」時才判定，
  // 否則分頁切到背景造成的正常 suspend 會被誤判成使用者要聽串流。
  // 已知取捨：Android 只給得出 'suspended'，分不出「別的 App 搶走」與「使用者把瀏覽器
  // 切到背景」。這裡刻意兩者都視為要閉嘴——店主的第一優先是不打斷串流，誤判的代價
  // 只是下次要再點一下 🔊，漏判的代價卻是繼續被打斷。
  // 不會無限遞迴：revoke → releaseAudio → stop() 先把 previewBufferSource 清成 null，
  // 接著自己呼叫的 suspend() 再觸發 statechange 時就會在第一行被擋下。
  function watchAudioInterruption(ctx) {
    try {
      ctx.addEventListener?.('statechange', () => {
        if (ctx !== audioCtx || (!previewBufferSource && !guestOn())) return;
        if (ctx.state === 'interrupted' || ctx.state === 'suspended') revokeAutoplayByInterruption(ctx.state);
      });
    } catch (_) {}
  }

  // 靜音 keep-alive 只是為了讓 iOS 在「下載＋解碼」的空窗期不要收掉 audio session。
  // 若武裝之後遲遲沒有真的試聽起播（使用者只是點了介面、最後沒播成），它會一直
  // 循環播放並持續佔著音訊焦點，Spotify 就一直被壓著。逾時就自己放手。
  function armKeepAliveRelease(holdMs) {
    clearTimeout(keepAliveTimer);
    keepAliveTimer = setTimeout(() => {
      if (previewBufferSource || previewElementActive) return;
      if (guestStays()) { armKeepAliveRelease(holdMs); return; }   // 還有人在唱：等它唱完再放手
      try {
        if (previewAudio && !previewAudio.paused) {
          previewAudio.loop = false;
          previewAudio.pause();
          previewAudio.removeAttribute('src');
          previewAudio.load?.();
        }
      } catch (_) {}
    }, holdMs || 8000);
  }

  // 2026-11-05 店主：「玩選歌遊戲按串流連結去聽歌，換回網頁時串流就停了」。
  // 按串流按鈕＝明確要去聽串流。當下就把音訊整個交還（停試聽、靜音 keep-alive、關 AudioContext），
  // 並把這次造訪的自動試聽關掉（同「偵測到串流」）。少了前者，正在播的試聽或剛按過播放的 context
  // 會在切回分頁時被 WebKit 自動恢復；少了後者，切回來一碰轉輪、抽卡，自動試聽又搶走焦點。
  // 要再聽試聽：按 🔊 或播放鍵（手勢內重建）。
  const STREAM_LINK = 'a.streaming-btn[href], a[data-apple-artist], a[href*="open.spotify.com"], a[href*="music.apple.com"], a[href*="music.youtube.com"], a[href*="bandcamp.com"], a[href^="spotify:"], a[href^="music:"]';
  function leaveForStream() {
    const wasOn = autoplayConsent || readAutoplayMemory() !== 'off';
    setAutoplayPreference(false);   // 內含 releaseAudio()
    if (wasOn) revokeListeners.forEach(listener => { try { listener({ reason: 'stream-link' }); } catch (_) {} });
  }
  document.addEventListener('click', event => {
    const link = event.target?.closest?.(STREAM_LINK);
    if (!link || link.hasAttribute('disabled')) return;
    try { leaveForStream(); } catch (_) {}
  }, true);

  // 切到別的 App／別的分頁而我們沒在播 → 沒有理由再佔著音訊焦點。
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    hushGuest('hidden');
    // 元素模式：iOS 會讓 <audio> 在背景續播（Web Audio 路徑切到背景會自己停），
    // 試聽是前景的體驗，切出去就停（店主 2026-10-19：「跳出去音樂還在播放」）。
    if (previewElementActive) { try { stop(); } catch (_) {} return; }
    if (previewBufferSource) return;
    try {
      if (previewAudio && !previewAudio.paused) {
        previewAudio.loop = false;
        previewAudio.pause();
        previewAudio.removeAttribute('src');
        previewAudio.load?.();
      }
    } catch (_) {}
    // 沒在播就連 AudioContext 一起關（2026-11-03）。留著不管的話，玩家切去聽串流再切回來時，
    // iOS 結束「進背景」的中斷會自動恢復這個 context、重新要走音訊焦點，串流就被停掉。
    // 下一次出聲一定經過手勢（播放鍵、抽卡、碰輪子），ensurePreviewGraph 會在那裡重建。
    closeAudioGraph();
  });

  // 離開頁面（返回店內挖寶、關分頁）一律停掉元素模式的試聽，別讓它活過頁面
  window.addEventListener('pagehide', () => { if (previewElementActive) { try { stop(); } catch (_) {} } });

  function fadePreview(toValue, ms) {
    clearInterval(previewVolumeTimer);
    if (previewGain && audioCtx && !previewElementActive) {
      try {
        const now = audioCtx.currentTime;
        const gain = previewGain.gain;
        // cancelAndHoldAtTime 在「now 之後已經沒有排程事件」時不會補上保持點（淡入的
        // ramp 早在 28 秒前就結束了）。少了錨點，接著的 linearRamp 會從那個舊事件起算，
        // 音量在呼叫當下就直接塌到約 2%，聽起來是硬切而不是淡出。一律自己補
        // setValueAtTime(起點, now)，1.5 秒淡出才會真的走滿。
        // 起點：ramp 還在跑 → 取實際值（中途打斷才不會跳）；已經跑完 → 取自己記的值，
        // 因為 gain.value 這時可能還沒反映剛排下去的 setPreviewLevel。
        const from = now < previewRampEnd ? gain.value : previewLevel;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(from, now);
        gain.linearRampToValueAtTime(toValue, now + ms / 1000);
        previewLevel = toValue;
        previewRampEnd = now + ms / 1000;
        return;
      } catch (_) {}
    }
    // 無 Web Audio 的後備：漸變 element volume（桌面有效；iOS 會忽略，只是不淡）。
    if (!previewAudio) return;
    const from = previewAudio.volume ?? 1, steps = Math.max(1, Math.round(ms / 60));
    let step = 0;
    previewVolumeTimer = setInterval(() => {
      step++;
      try { previewAudio.volume = Math.min(1, Math.max(0, from + (toValue - from) * (step / steps))); } catch (_) {}
      if (step >= steps) clearInterval(previewVolumeTimer);
    }, 60);
  }

  function setPreviewLevel(value) {
    clearInterval(previewVolumeTimer);
    if (previewGain && audioCtx) {
      try {
        previewGain.gain.cancelScheduledValues(audioCtx.currentTime);
        previewGain.gain.setValueAtTime(value, audioCtx.currentTime);
        previewLevel = value;
        previewRampEnd = 0;
        return;
      } catch (_) {}
    }
    if (previewAudio) { try { previewAudio.volume = Math.min(1, Math.max(0, value)); } catch (_) {} }
  }

  function fadeYoutube(fromValue, toValue, ms) {
    clearInterval(youtubeFadeTimer);
    if (!youtubePlayer?.setVolume) return;
    const generation = youtubeGeneration, steps = Math.max(1, Math.round(ms / 60));
    let step = 0;
    try { youtubePlayer.setVolume(Math.round(fromValue)); } catch (_) {}
    youtubeFadeTimer = setInterval(() => {
      if (generation !== youtubeGeneration) { clearInterval(youtubeFadeTimer); return; }
      step++;
      try { youtubePlayer.setVolume(Math.round(fromValue + (toValue - fromValue) * (step / steps))); } catch (_) {}
      if (step >= steps) clearInterval(youtubeFadeTimer);
    }, 60);
  }

  // 最近一次真實使用者手勢。navigator.userActivation 是主要判斷（Safari 對手勢
  // 授權的認定比 Chrome 嚴格得多，它自己回報最準）；舊 iOS 沒這個 API，退回自己
  // 記的時間戳。capture 監聽只寫時間戳，永不移除。
  let lastGestureAt = 0;
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(type =>
    document.addEventListener(type, event => { if (event.isTrusted) lastGestureAt = Date.now(); }, true));
  function inUserGesture() {
    const activation = navigator.userActivation;
    if (activation && typeof activation.isActive === 'boolean') return activation.isActive;
    return Date.now() - lastGestureAt < 1000;
  }

  function primePreviewFromGesture(holdMs) {
    if (!root) return false;
    try {
      const audio = ensurePreviewAudio();
      ensurePreviewGraph();
      // 武裝就開始倒數：8 秒內沒有真的試聽起播就放掉焦點，別一直壓著別人的串流。
      // 一進頁就抽的流程（直接來一張）可傳 hold 拉長，蓋過載入卡池與封面的時間。
      armKeepAliveRelease(holdMs);
      // 送出一個全靜音 sample，確保 iOS 真正解鎖 Web Audio 輸出，不只把
      // AudioContext 狀態標成 running。gain 此時固定為 0，不會產生聲音。
      if (audioCtx?.createBuffer && audioCtx?.createBufferSource && previewGain) {
        try {
          const silentBuffer = audioCtx.createBuffer(1, 1, audioCtx.sampleRate || 44100);
          const silentSource = audioCtx.createBufferSource();
          silentSource.buffer = silentBuffer;
          silentSource.connect(previewGain);
          silentSource.start(0);
        } catch (_) {}
      }
      // 一律「完整重新武裝」：pause → 重設 src → play。不能只對自認還在播的元素
      // 補一次 play()——實機 log 證明那是 no-op，不會建立新的 audio session，
      // AudioContext 於是永遠停在 suspended（currentTime 十秒都還是 0.00），
      // 後面 loadPreviewBuffer 的 await resume() 就整條吊死（實測卡 14.7 秒），
      // 表現出來就是「第一次點開簡介沒聲音」。只有這個完整循環能讓 iOS 交出
      // audio session，接著 resume() 才會真的完成。靜音檔重播不可聞，無副作用。
      // 同一次觸碰常會連帶觸發兩次 unlock（捕獲階段的解鎖 + 播放前的解鎖）。若兩次
      // 都重新武裝，第二次的 pause 會把第一次的 play() 打成 AbortError，反而把剛
      // 建立的 session 弄丟。400ms 內只武裝一次，後續視為已完成。
      // 只在「剛武裝過而且還在播」時才略過；元素若已被 stop 停掉就一定要重新武裝。
      if (!audio.paused && Date.now() - previewArmedAt < 400) return true;
      // 手勢外絕不重新武裝還在播的 keep-alive：那個 pause 會停掉唯一在發聲的元素，
      // 接著的 play() 又會被瀏覽器拒絕（手機必中），於是往後 1〜3 秒的下載＋解碼期間
      // 完全沒有音訊輸出，iOS 收掉 audio session，source.start(0) 就悄悄沒有聲音，
      // 狀態卻照樣回報 playing——「第一次抽牌顯示在播卻沒聲音、暫停再播才有」正是這樣來的。
      // 自動播放路徑（抽到卡就播）呼叫 unlock() 時一定不在手勢內，這裡直接放行既有 session。
      if (!audio.paused && !inUserGesture()) return true;
      previewArmedAt = Date.now();
      try { audio.pause(); } catch (_) {}
      audio.loop = true;
      audio.src = silentPreviewSource();
      audio.currentTime = 0;
      const attempt = audio.play();
      previewPrimed = true;
      previewArmPromise = attempt?.then ? attempt.then(
        () => {},
        e => { previewPrimed = false; }) : null;
      if (!attempt?.then && attempt?.catch) attempt.catch(() => { previewPrimed = false; });
      // session 已由上面的 play() 建立 → 在同一個手勢內再要求一次 resume，
      // 這樣稍後非同步路徑上的 resume 才不會等不到。
      if (audioCtx && audioCtx.state !== 'running') {
        try {
          const r = audioCtx.resume?.();
          if (r?.then) r.then(() => {}, () => {});
        } catch (_) {}
      }
      return true;
    } catch (_) { previewPrimed = false; return false; }
  }

  function installAudioUnlock() {
    // 斷路：掛上這組全域監聽，等於使用者在站上點任何東西（翻卡、開選單、捲頁）
    // 都會武裝音訊並向系統要走焦點，正在聽 Spotify 的人一進站就被打斷。
    // 武裝已改為只發生在 unlock()——播放鍵與音樂開關的手勢裡。
    if (!GLOBAL_GESTURE_ARM) return;
    if (document.documentElement.dataset.dipAudioUnlock === '1') return;
    document.documentElement.dataset.dipAudioUnlock = '1';
    const prime = () => {
      // iPhone 的 Web Audio 也必須在真實手勢內建立。先解鎖靜音 Apple 路徑，
      // 長按 450ms 後才開介紹時仍能安全起播。
      const previewReady = primePreviewFromGesture();
      const youtubeReadyNow = primeYoutubeFromGesture();
      if (previewReady || youtubeReadyNow) {
        ['pointerdown', 'touchstart', 'click'].forEach(type => document.removeEventListener(type, prime, true));
      }
    };
    ['pointerdown', 'touchstart', 'click'].forEach(type => document.addEventListener(type, prime, true));
  }

  // youtube 預設關閉：primeYoutubeFromGesture 會真的以 1% 音量播一小段來解鎖，
  // 同樣會搶走音訊焦點，而目前沒有任何頁面靠 YouTube 出聲（order 只剩 itunes）。
  //
  // 2026-08-10：授權檢查移到這裡，而不是散在各頁的呼叫點。
  // 「武裝」＝讓靜音 keep-alive 開始播放＝向系統要走音訊焦點＝停掉店主正在聽的串流。
  // 過去有好幾個呼叫點根本不看音樂開關就武裝（試煉手牌的 pointerdown、兩頁的出牌
  // 流程），於是「手指碰一下卡片」就把 Spotify 停掉；又因為後續播放被開關擋下、
  // 從未進入 playing，媒體通知不會被取代，看起來完全不像網頁幹的。
  // 在這裡統一擋掉，往後新增呼叫點也不會再犯同一個錯。
  // grant=true 專給「使用者明確點了某張唱片要聽」（唱片櫃／搜尋頁）——那是本次造訪的
  // 授權，不寫裝置記憶，不會順手把對戰／試煉的自動播放也打開。
  function unlock({ youtube, grant = false, hold = 0 } = {}) {
    if (grant) grantAutoplayConsent();
    // 不帶 grant 的是自動路徑（抽卡、碰卡片），只認自動試聽開關；手動通行證只給帶 grant 的播放鍵。
    if (!(grant ? audioAllowed() : autoplayConsent)) return false;
    const previewReady = primePreviewFromGesture(hold);
    // 2026-12-23：沒指定 youtube 時，播放器若已因 YouTube 索引的卡建好，這一下准出聲的手勢就順手解鎖 YouTube——
    // iOS 只認手勢裡直接起播的那一下，之後換曲才有聲音。整次造訪只解鎖一次（youtubePrimed）。
    // 明寫 youtube:false 的頁面（對戰／Roguelike：iframe 音量控不了）一律不碰。
    const wantYoutube = youtube === undefined ? (UNLOCK_YOUTUBE_DEFAULT || youtubeReady) : !!youtube;
    const youtubeReadyNow = wantYoutube ? primeYoutubeFromGesture() : false;
    return previewReady || youtubeReadyNow;
  }

  function spotifyAlbumId(url) {
    try { return new URL(url).pathname.match(/\/album\/([a-zA-Z0-9]+)/)?.[1] || ''; } catch (_) { return ''; }
  }

  // 卡片可在受管理員寫入規則保護的 album_overrides 存固定試聽連結（previewUrl），
  // 不必每次即時查來源。不要放在任何人都能寫入的 card_catalog。
  // 兩種型態：
  //   1. 直接音檔（.m4a/.mp3/…）→ 走 Web Audio buffer 路徑，**有淡入淡出、音量可控、iOS 相容**，
  //      對戰／Roguelike 也能用（那兩頁刻意排除 YouTube 正是因為 iframe 音量控不了）。
  //   2. YouTube 連結 → 走 iframe 路徑，僅適用唱片櫃。
  function pinnedPreviewKind(url) {
    if (!/^https?:\/\//i.test(String(url || ''))) return '';
    try {
      const path = new URL(url).pathname.toLowerCase();
      if (/\.(m4a|mp3|aac|wav|ogg|oga|opus|flac)$/.test(path)) return 'file';
    } catch (_) { return ''; }
    return /youtu\.?be|youtube\.com/i.test(url) ? 'youtube' : '';
  }

  function youtubeTarget(url) {
    try {
      const parsed = new URL(url), list = parsed.searchParams.get('list'), video = parsed.searchParams.get('v') || parsed.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/)?.[1] || '';
      if (list) return { list, video: '' };
      if (video) return { list: '', video };
    } catch (_) {}
    return null;
  }

  // NFKD 會把韓文音節拆成 Jamo（U+1100 區），保留類必須含 Jamo 區段，
  // 否則純韓文卡的鍵全被剝成空字串、互相撞鍵（2026-08-28 修）。改這裡要同步改
  // build-apple-audio-map / publish-manifest / verify-* 與 worker normalizePlayback。
  function normalizePreviewText(value) {
    return String(value || '').normalize('NFKD').toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9㐀-鿿぀-ヿᄀ-ᇿ㄰-㆏가-힯\u0370-\u03ff\u1f00-\u1fff\u0400-\u052f\u0530-\u058f\u0590-\u05ff\u0600-\u06ff\u0750-\u077f\u0900-\u097f\u0980-\u09ff\u0e00-\u0e7f\u0e80-\u0eff\u1000-\u109f\u10a0-\u10ff\u1200-\u137f\u1780-\u17ff]+/g, '');
  }

  function appleAudioKey(artist, album) {
    return `${normalizePreviewText(artist)}\u0000${normalizePreviewText(album)}`;
  }

  // FNV-1a；跟 scripts/build-audio-shards.mjs 同一支
  function appleAudioShard(artist, album) {
    const key = appleAudioKey(artist, album);
    let h = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
    return (h >>> 0) % APPLE_AUDIO_SHARDS;
  }

  function fetchAppleAudio(url) {
    return fetch(url, { cache:'no-cache' })
      .then(response => response?.ok ? response.json() : null)
      .then(data => data?.version === 1 && data?.entries && typeof data.entries === 'object' ? data.entries : null)
      .catch(() => null);
  }

  // 備好這張卡所在的那一片：成功回 true（索引裡有沒有這張是另一回事），載不到回 false、下次再試
  function loadAppleAudio(artist, album) {
    const shard = appleAudioShard(artist, album);
    if (!appleAudioLoads.has(shard)) {
      appleAudioLoads.set(shard, fetchAppleAudio(`/data/apple-audio-runtime/${shard}.json`)
        .then(entries => entries || (appleAudioWhole ||= fetchAppleAudio(APPLE_AUDIO_MAP_URL)))
        .then(entries => {
          if (!entries) { appleAudioLoads.delete(shard); appleAudioWhole = null; return false; }
          Object.assign(appleAudioEntries, entries);
          appleAudioReady.add(shard);
          return true;
        }));
    }
    return appleAudioLoads.get(shard);
  }

  // 串流按鈕的 Apple Music 直連（2026-09-28）：搜尋連結 music.apple.com/search?term=…
  // 在手機上會被 Apple Music App 以 Universal Link 接走，而 App 會丟掉搜尋詞，
  // 使用者只看到 App 首頁。試聽索引裡已有人工覆核過的 storefront＋collectionId，
  // 直接組專輯頁；索引沒收的卡維持原本的搜尋連結。
  function appleAlbumUrl(artist, album) {
    const hit = appleAudioEntries[appleAudioKey(artist, album)];
    if (!Array.isArray(hit)) return '';
    // 第 4 欄是正式網址的名稱段。不能省略：/album/<id> 短網址在網頁版靠 301 補上名稱段，
    // 但 iOS Apple Music App 接手 Universal Link 時不跟轉址，只會停在首頁（2026-10-01 店主實測）。
    const [storefront, collectionId, , slug] = hit;
    if (!/^[A-Z]{2}$/.test(String(storefront || '')) || !/^\d+$/.test(String(collectionId || '')) || !/^[^/?#\s]+$/.test(String(slug || ''))) return '';
    return `https://music.apple.com/${String(storefront).toLowerCase()}/album/${slug}/${collectionId}`;
  }

  // 頁面只要在 Apple Music 按鈕帶上 data-apple-artist／data-apple-album，
  // 渲染後就會被自動換成專輯直連；不必改各處 innerHTML 的時序。
  //
  // 帶 data-apple-strict 的按鈕（卡池牌的串流列，店主 2026-10-09：「沒有的話也要顯示灰色」）
  // 一開始是灰色、沒有 href：索引查得到才啟用成專輯直連，查不到維持灰色；
  // 索引本身載不到（離線、網路錯誤）就退回 data-apple-fallback 的搜尋連結，不讓按鈕無端變灰。
  function upgradeAppleLinks(scope) {
    if (!scope?.querySelectorAll) return;
    const links = [...scope.querySelectorAll('a[data-apple-artist]')];
    if (scope.matches?.('a[data-apple-artist]')) links.push(scope);
    if (!links.length) return;
    links.forEach(link => loadAppleAudio(link.dataset.appleArtist, link.dataset.appleAlbum).then(loaded => {
      const url = appleAlbumUrl(link.dataset.appleArtist, link.dataset.appleAlbum);
      const strict = link.hasAttribute('data-apple-strict');
      if (url) {
        if (link.getAttribute('href') !== url) link.setAttribute('href', url);
        if (strict) link.removeAttribute('disabled');
      } else if (strict) {
        if (loaded) { link.removeAttribute('href'); link.setAttribute('disabled', ''); }
        else if (link.dataset.appleFallback) { link.setAttribute('href', link.dataset.appleFallback); link.removeAttribute('disabled'); }
      }
    }));
  }

  try {
    new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
      if (node.nodeType === 1) upgradeAppleLinks(node);
    }))).observe(document.documentElement, { childList:true, subtree:true });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => upgradeAppleLinks(document));
    else upgradeAppleLinks(document);
  } catch (_) {}

  // 索引還沒載完就被點到時，按鈕仍是搜尋連結；這時攔下點擊，等索引最多 2.5 秒，
  // 查得到專輯就以同分頁導向（Universal Link 照樣會叫起 App，也不會被彈窗攔截擋掉）。
  document.addEventListener('click', event => {
    const link = event.target?.closest?.('a[data-apple-artist]');
    if (!link || appleAudioReady.has(appleAudioShard(link.dataset.appleArtist, link.dataset.appleAlbum)) || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const fallback = link.href;
    withTimeout(loadAppleAudio(link.dataset.appleArtist, link.dataset.appleAlbum), 2500).then(() => {
      const url = appleAlbumUrl(link.dataset.appleArtist, link.dataset.appleAlbum);
      if (url) link.setAttribute('href', url);
      window.location.href = url || fallback;
    }, () => { window.location.href = fallback; });
  }, true);

  async function mappedItunesPreview(artist, album) {
    // 索引尚在背景載入時只等短時間；離線或首次快取失敗仍可走既有搜尋備援。
    await withTimeout(loadAppleAudio(artist, album), 2000);
    const hit = appleAudioEntries[appleAudioKey(artist, album)];
    if (!Array.isArray(hit) || hit.length < 3) return {};
    const [storefront, collectionId, previewUrl] = hit;
    if (!/^[A-Z]{2}$/.test(String(storefront || '')) || !/^\d+$/.test(String(collectionId || '')) || !/^https:\/\//.test(String(previewUrl || ''))) return {};
    return {
      source:'itunes-map',
      tracks:[{
        id:`map:${collectionId}`, trackName:'', trackNumber:1, duration:30000,
        previewUrl:String(previewUrl), storeUrl:'', collectionId:String(collectionId), storefront:String(storefront)
      }]
    };
  }

  function loadYoutubePreviewMap() {
    if (youtubePreviewMap) return Promise.resolve(youtubePreviewMap);
    if (!youtubePreviewMapPromise && Date.now() - youtubePreviewMapFailedAt < 60000) return Promise.resolve(null); // 失敗後 60 秒內不重抓
    if (!youtubePreviewMapPromise) {
      youtubePreviewMapPromise = fetch(YOUTUBE_PREVIEW_MAP_URL, { cache:'no-cache' })
        .then(response => response?.ok ? response.json() : null)
        .then(data => {
          youtubePreviewMap = data?.version === 1 && data?.entries && typeof data.entries === 'object' ? data : null;
          if (!youtubePreviewMap) { youtubePreviewMapPromise = null; youtubePreviewMapFailedAt = Date.now(); } // 載不到（離線）一分鐘後再試
          return youtubePreviewMap;
        })
        .catch(() => { youtubePreviewMapPromise = null; youtubePreviewMapFailedAt = Date.now(); return null; });
    }
    return youtubePreviewMapPromise;
  }

  // 條目：[播放清單 ID, 最紅那首的影片 ID, 秒數, 曲名]。整張專輯影片沒有清單（第 1 欄空字串），
  // 只有清單、讀不到曲目時第 2 欄空字串（從第一首播）。
  async function mappedYoutubePreview(artist, album) {
    const map = await withTimeout(loadYoutubePreviewMap(), 2500);
    const hit = map?.entries?.[appleAudioKey(artist, album)];
    if (!Array.isArray(hit)) return null;
    const [list, videoId, duration, title] = hit;
    const okList = /^[A-Za-z0-9_-]{10,64}$/.test(String(list || ''));
    const okVideo = /^[A-Za-z0-9_-]{11}$/.test(String(videoId || ''));
    if (!okList && !okVideo) return null;
    // 有 YouTube 來源就先把 iframe 播放器建好：iOS 要在下一次點擊的手勢裡解鎖它（見 unlock）。
    void ensureYoutubePlayer();
    return {
      source:'youtube-map',
      url: okList ? `https://music.youtube.com/playlist?list=${list}` : `https://music.youtube.com/watch?v=${videoId}`,
      highlight: okVideo ? { videoId:String(videoId), duration:Math.max(0, Number(duration) || 0), title:String(title || '') } : null
    };
  }

  // 頁面載入的 card-preview-status.js（window.DipPreviewStatus）：鍵＝前台 cardIdOf
  function staticPreviewStatus(artist, album) {
    try { return window.DipPreviewStatus?.[`${artist}|${album}`.toLowerCase().replace(/\//g, '-').trim()] || ''; } catch (_) { return ''; }
  }

  // 固定連結（album_overrides）是 YouTube 時：索引裡同一個清單／影片才借用它的「最紅那首」；
  // 店主日後換了固定連結、索引還沒跟上，就照固定連結從第一首播（不拿別張的曲子）。
  function sameYoutubeSource(a, b) {
    const x = youtubeTarget(a || ''), y = youtubeTarget(b || '');
    return !!(x && y && ((x.list && x.list === y.list) || (!x.list && !y.list && x.video && x.video === y.video)));
  }

  function previewArtistMatches(candidate, artist) {
    const candidateKey = normalizePreviewText(candidate), artistKey = normalizePreviewText(artist);
    return candidateKey.length > 2 && artistKey.length > 2 &&
      (candidateKey.includes(artistKey) || artistKey.includes(candidateKey));
  }

  function previewAlbumMatches(candidate, album) {
    const editions = /\b(?:remaster(?:ed)?(?:\s+version)?|deluxe(?:\s+edition)?|expanded(?:\s+edition)?|anniversary(?:\s+edition)?|mono|stereo|reissue|edition)\b/gi;
    const candidateKey = normalizePreviewText(candidate), albumKey = normalizePreviewText(album);
    // Apple 常只供應週年重製版；先整段移除含版本關鍵字的括號，避免
    // 「(25th Anniversary Remaster)」清掉文字後仍殘留 25th 而配對失敗。
    const decoratedEdition = /[\(\[\{][^\)\]\}]*(?:remaster(?:ed)?|deluxe|expanded|anniversary|reissue|edition)[^\)\]\}]*[\)\]\}]/gi;
    const albumCore = value => normalizePreviewText(String(value || '').replace(decoratedEdition, ' ').replace(editions, ' '));
    const candidateCore = albumCore(candidate);
    const requestedCore = albumCore(album);
    return albumKey.length > 1 && (candidateKey === albumKey || (requestedCore.length > 1 && candidateCore === requestedCore));
  }

  function fetchItunesJsonp(requestUrl) {
    return new Promise(resolve => {
      const callback = `dipItunesCallback${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { delete window[callback]; } catch (_) { window[callback] = undefined; }
        script.remove?.();
        resolve(value && typeof value === 'object' ? value : {});
      };
      window[callback] = value => finish(value);
      requestUrl.searchParams.set('callback', callback);
      script.src = requestUrl.toString();
      script.async = true;
      // __stage 只作診斷代碼：S1=腳本載入失敗（403 封鎖／斷網），S2=逾時或有載入但無資料。
      script.onerror = () => finish({ __stage: 'S1' });
      script.onload = () => setTimeout(() => finish({ __stage: 'S2' }), 50);
      const timer = setTimeout(() => finish({ __stage: 'S2' }), 7000);
      document.head.appendChild(script);
    });
  }

  function previewDataFromApple(json, artist, album, requireAppleHost = false) {
    const cjkArtist = /[㐀-鿿぀-ヿ가-힯]/.test(artist);
    const tracks = (json?.results || []).filter(item => {
      if (item.kind !== 'song' || !item.previewUrl || !previewAlbumMatches(item.collectionName, album)) return false;
      if (requireAppleHost) {
        try { if (!new URL(item.previewUrl).hostname.toLowerCase().endsWith('.itunes.apple.com')) return false; }
        catch (_) { return false; }
      }
      // 台灣 Apple Music 會把部分西洋藝人直接本地化（The Clash→衝擊合唱團、
      // Diana Ross→黛安娜羅絲）。搜尋詞和專輯已吻合時，接受這種「輸入為拉丁字、
      // 回傳藝人為 CJK」的在地化名稱；拉丁字翻唱／同名專輯仍會被藝人檢查擋下。
      const localizedArtist = !cjkArtist && /[㐀-鿿぀-ヿ가-힯]/.test(item.artistName || '');
      return previewArtistMatches(item.artistName, artist) || localizedArtist ||
        (cjkArtist && normalizePreviewText(item.collectionName) === normalizePreviewText(album));
    }).map(item => ({
      id:String(item.trackId || ''), trackName:item.trackName || '', trackNumber:Number(item.trackNumber || 0),
      duration:Number(item.trackTimeMillis || 0), previewUrl:item.previewUrl,
      storeUrl:item.trackViewUrl || item.collectionViewUrl || '', artistName:item.artistName || artist,
      collectionName:item.collectionName || album
    }));
    const unique = [...new Map(tracks.map(item => [item.id || item.previewUrl, item])).values()]
      .sort((a, b) => a.trackNumber - b.trackNumber);
    if (!unique.length) {
      // S3=Apple 查無任何結果，S4:n=有 n 筆結果但專輯／藝人配對全數不符。
      lastFailCode = (json?.results || []).length ? `S4:${json.results.length}` : 'S3';
      return {};
    }
    return { source:'itunes-preview', tracks:unique };
  }

  function itunesSearchParams(artist, album) {
    return new URLSearchParams({ term:`${artist} ${album}`, country:'TW', media:'music', entity:'song', limit:'50' });
  }

  async function fetchItunesDirect(artist, album) {
    try {
      const requestUrl = new URL('https://itunes.apple.com/search');
      for (const [key, value] of itunesSearchParams(artist, album)) requestUrl.searchParams.set(key, value);
      const json = await fetchItunesJsonp(requestUrl);
      if (json.__stage) { lastFailCode = json.__stage; return {}; }
      return previewDataFromApple(json, artist, album);
    } catch (_) { lastFailCode = 'S0'; return {}; }
  }

  async function fetchItunesGateway(artist, album) {
    try {
      const nestedQuery = itunesSearchParams(artist, album).toString().replace(/&/g, '%26');
      const response = await withTimeout(fetch(`https://r.jina.ai/http://itunes.apple.com/search?${nestedQuery}`), 12000);
      if (!response?.ok) { lastFailCode = `S9:${response?.status || 0}`; return {}; }
      const text = await response.text();
      const start = text.indexOf('{'), end = text.lastIndexOf('}');
      if (start < 0 || end <= start) { lastFailCode = 'S9:json'; return {}; }
      return previewDataFromApple(JSON.parse(text.slice(start, end + 1)), artist, album, true);
    } catch (_) { lastFailCode = 'S9:fetch'; return {}; }
  }

  // 2026-11-05 店主：「試聽播出時都是播在該專輯最紅的歌」。Apple 30 秒片段的起點由 Apple 決定、改不了，
  // 能決定的是播哪一首：靜態地圖已離線選好最紅那首（scripts/popular-preview.mjs，Deezer 單曲 rank
  // ＋Apple Music 熱門星號）；即時查到的曲目清單在這裡用 Deezer rank 挑最紅那首（JSONP，限時），
  // 查不到才退回第一首 ≥60 秒、不是 demo／live／remix 的正曲。原本的「隨機挑一首」已拿掉。
  const PREVIEW_VARIANT = /\b(demo|live|remix|instrumental|karaoke|a ?cappella|acapella|alternate|outtake|rough|take \d|session|rehearsal|radio edit|mono)\b/i;
  const PREVIEW_VARIANT_BRACKET = /[\(\[\{（【][^\)\]\}）】]*(?:remaster|version|mono|stereo|edit|mix|live|demo|feat|with|bonus|single|explicit|deluxe|from|19\d\d|20\d\d)[^\)\]\}）】]*[\)\]\}）】]/gi;
  function previewTitleKey(title) {
    return normalizePreviewText(String(title || '').replace(PREVIEW_VARIANT_BRACKET, ' ').replace(/\s[-–—]\s.*$/, ' '));
  }
  function previewTrackEligible(tracks) {
    const variantAlbum = tracks.filter(t => PREVIEW_VARIANT.test(t.trackName || '')).length > tracks.length / 2; // 現場專輯整張都是 live
    return t => (!Number(t.duration) || Number(t.duration) >= 60000) && (variantAlbum || !PREVIEW_VARIANT.test(t.trackName || ''));
  }
  function firstRealTrack(tracks) {
    return tracks.find(previewTrackEligible(tracks)) || tracks[0] || null;
  }

  function fetchJsonp(requestUrl, ms) {
    return new Promise(resolve => {
      const callback = `dipJsonp${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { delete window[callback]; } catch (_) { window[callback] = undefined; }
        script.remove?.();
        resolve(value && typeof value === 'object' ? value : null);
      };
      window[callback] = value => finish(value);
      requestUrl.searchParams.set('output', 'jsonp');
      requestUrl.searchParams.set('callback', callback);
      script.src = requestUrl.toString();
      script.async = true;
      script.onerror = () => finish(null);
      const timer = setTimeout(() => finish(null), ms);
      document.head.appendChild(script);
    });
  }

  async function markPopularTrack(data, artist, album) {
    const tracks = Array.isArray(data?.tracks) ? data.tracks : [];
    if (!tracks.length || data.popularRanked) return data;
    // 先放保底（第一首正曲），Deezer 逾時或查不到時直接用它
    if (!data.popularId) data.popularId = String(firstRealTrack(tracks)?.id || '');
    if (tracks.length < 2) return data;
    try {
      const search = new URL('https://api.deezer.com/search/album');
      search.searchParams.set('q', `${artist} ${album}`);
      search.searchParams.set('limit', '10');
      const found = await fetchJsonp(search, 1500);
      const hit = (found?.data || []).find(x => previewArtistMatches(x?.artist?.name, artist) && previewAlbumMatches(x?.title, album));
      if (!hit?.id) return data;
      const list = new URL(`https://api.deezer.com/album/${encodeURIComponent(hit.id)}/tracks`);
      list.searchParams.set('limit', '300');
      // 藝人熱門榜：同一首歌在精選輯／單曲版的 rank 常高於這張專輯的版本，歌的熱度取所有版本最高
      const top = hit.artist?.id ? new URL(`https://api.deezer.com/artist/${encodeURIComponent(hit.artist.id)}/top`) : null;
      top?.searchParams.set('limit', '100');
      const [albumRows, topRows] = await Promise.all([fetchJsonp(list, 1500), top ? fetchJsonp(top, 1500) : null]);
      const rank = new Map();
      for (const row of [...(albumRows?.data || []), ...(topRows?.data || [])]) {
        const key = previewTitleKey(row?.title);
        if (key) rank.set(key, Math.max(rank.get(key) || 0, Number(row?.rank || 0)));
        const bare = normalizePreviewText(String(row?.title || '').replace(/[\(\[][^\)\]]*[\)\]]/g, ' '));
        if (bare && bare !== key) rank.set(bare, Math.max(rank.get(bare) || 0, Number(row?.rank || 0)));
      }
      const rankOfTitle = title => Math.max(rank.get(previewTitleKey(title)) || 0,
        rank.get(normalizePreviewText(String(title || '').replace(/[\(\[][^\)\]]*[\)\]]/g, ' '))) || 0);
      const ok = previewTrackEligible(tracks);
      const scored = tracks.map(t => ({ t, r: rankOfTitle(t.trackName) })).filter(x => x.r > 0);
      const pool = scored.some(x => ok(x.t)) ? scored.filter(x => ok(x.t)) : scored;
      pool.sort((a, b) => b.r - a.r);
      if (pool[0]) { data.popularId = String(pool[0].t.id || pool[0].t.previewUrl); data.popularRanked = true; }
    } catch (_) {}
    return data;
  }

  async function fetchItunesPreview(artist, album, { skipMap = false } = {}) {
    if (!skipMap) {
      const mapped = await mappedItunesPreview(artist, album);
      if (mapped?.tracks?.length) return mapped;
    }
    // 手機 IP 常被 Apple 擋，因此手機先走文字閘道；桌面保留速度較快的官方
    // JSONP。兩條路取得的都是 Apple 原始 previewUrl，播放與淡入淡出完全相同。
    const fallbacks = MOBILE_DEVICE ? [fetchItunesGateway, fetchItunesDirect] : [fetchItunesDirect, fetchItunesGateway];
    for (const fallback of fallbacks) {
      const data = await fallback(artist, album);
      if (data?.tracks?.length) {
        // 總共最多多等 2.5 秒；逾時就用保底那首（markPopularTrack 一開始就設好 popularId）
        await withTimeout(markPopularTrack(data, artist, album), 2500).catch(() => {});
        return data;
      }
    }
    return {};
  }

  async function fetchSource(path, artist, album) {
    try {
      if (path === '/itunes-album-preview') return await fetchItunesPreview(artist, album);
      const response = await fetch(`${WORKER_URL}${path}?artist=${encodeURIComponent(artist)}&album=${encodeURIComponent(album)}`);
      return response.ok ? (await response.json()) : {};
    } catch (_) { return {}; }
  }

  function cacheKey(artist, album) {
    return `${String(artist).trim().toLowerCase()}\u0000${String(album).trim().toLowerCase()}`;
  }

  function linkEntry(artist, album) {
    const key = cacheKey(artist, album);
    if (!linkCache.has(key)) linkCache.set(key, {
      spotifyData: null, youtubeData: null, itunesData: null,
      spotifyPromise: null, youtubePromise: null, itunesPromise: null,
      itunesRetryAt: 0, youtubeRetryAt: 0
    });
    return linkCache.get(key);
  }

  // iTunes 與 YouTube 的空結果都只黏 15 秒：暫時性失敗（限流、YT Music 被擋）
  // 不應該讓整個瀏覽期都拿快取空資料。
  function sourceEmpty(type, data) {
    if (type === 'itunes') return !data?.tracks?.length;
    if (type === 'youtube') return !(data?.url || data?.highlight);
    return false;
  }

  function loadCachedSource(entry, type, path, artist, album) {
    const dataKey = `${type}Data`, promiseKey = `${type}Promise`, retryKey = `${type}RetryAt`;
    const retriable = type === 'itunes' || type === 'youtube';
    if (retriable && entry[dataKey] !== null && sourceEmpty(type, entry[dataKey]) && Date.now() >= (entry[retryKey] || 0)) {
      entry[dataKey] = null;
      entry[promiseKey] = null;
    }
    if (entry[dataKey] !== null) return Promise.resolve(entry[dataKey]);
    if (!entry[promiseKey]) {
      entry[promiseKey] = fetchSource(path, artist, album)
        .then(data => {
          entry[dataKey] = data && typeof data === 'object' ? data : {};
          if (retriable && sourceEmpty(type, entry[dataKey])) {
            entry[retryKey] = Date.now() + 15000;
            entry[promiseKey] = null;
          }
          return entry[dataKey];
        })
        .catch(() => {
          entry[dataKey] = {};
          if (retriable) { entry[retryKey] = Date.now() + 15000; entry[promiseKey] = null; }
          return entry[dataKey];
        });
    }
    return entry[promiseKey];
  }

  // 回傳 true＝這張是 YouTube 試聽的卡（Apple 索引沒有、YouTube 索引有）：呼叫端不必再做即時 Apple 查詢
  async function warmYoutubeFor(artist, album) {
    const apple = await mappedItunesPreview(artist, album);
    if (apple?.tracks?.length) return false;
    return !!(await mappedYoutubePreview(artist, album)); // 命中時它會建播放器
  }

  function prefetch({ artist = '', album = '', spotify = true, youtube = true, itunes = false } = {}) {
    artist = String(artist).trim();
    album = String(album).trim();
    if (!artist || !album) return Promise.resolve({ spotifyUrl: '', youtubeUrl: '', itunesData: {} });
    if (root) void warmYoutubeFor(artist, album);
    const entry = linkEntry(artist, album);
    const spotifySource = spotify ? loadCachedSource(entry, 'spotify', '/spotify-album-link', artist, album) : Promise.resolve(entry.spotifyData || {});
    const youtubeSource = youtube ? loadCachedSource(entry, 'youtube', '/yt-music-link', artist, album) : Promise.resolve(entry.youtubeData || {});
    const itunesSource = itunes ? loadCachedSource(entry, 'itunes', '/itunes-album-preview', artist, album) : Promise.resolve(entry.itunesData || {});
    return Promise.all([spotifySource, youtubeSource, itunesSource]).then(([spotifyData, youtubeData, itunesData]) => ({
      spotifyUrl: spotifyData.url || '', youtubeUrl: youtubeData.url || '', spotifyData, youtubeData, itunesData
    }));
  }

  // 預先下載＋解碼下一張要播的試聽。沒有授權就整條不跑——它會建立音訊圖並 resume，
  // 等於在玩家還沒同意出聲前就搶走音訊焦點（抽卡預熱一度是停掉店主 Spotify 的元凶之一）。
  async function warmAlbum({ artist = '', album = '', prefer = '' } = {}) {
    artist = String(artist).trim();
    album = String(album).trim();
    // YouTube 索引的卡：先把 iframe 播放器建好（不出聲、不搶焦點），iOS 下一次點播放才解鎖得到；
    // 這類卡不做即時 Apple 查詢與下載（逐張查過確定沒有）。對戰頁（itunes-only）不碰 YouTube。
    if (artist && album && root && prefer !== 'itunes-only') {
      if (staticPreviewStatus(artist, album) === 'youtube') { void warmYoutubeFor(artist, album); return null; }
      if (await warmYoutubeFor(artist, album)) return null;
    }
    if (!autoplayConsent) return null;
    if (!artist || !album || !root) return null;
    const entry = linkEntry(artist, album);
    const data = await loadCachedSource(entry, 'itunes', '/itunes-album-preview', artist, album);
    const track = Array.isArray(data?.tracks) ? data.tracks.find(item => item?.previewUrl) : null;
    return track ? loadPreviewBuffer(track.previewUrl) : null;
  }

  function waitForSpotifyPlayback(controller, token) {
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { controller.removeListener?.('playback_started', started); } catch (_) {}
        try { controller.removeListener?.('playback_update', updated); } catch (_) {}
        resolve(value && token === requestId);
      };
      const started = () => finish(true);
      const updated = event => {
        const data = event?.data || {};
        if (data.isPaused === false && data.isBuffering !== true) finish(true);
      };
      const timer = setTimeout(() => finish(false), 1500);
      try {
        controller.addListener?.('playback_started', started);
        controller.addListener?.('playback_update', updated);
      } catch (_) { finish(false); }
    });
  }

  async function playSpotify(id, token) {
    const uri = `spotify:album:${id}`, controller = await ensureController(uri);
    if (!controller || token !== requestId) return false;
    try {
      clearTimeout(previewTimer);
      stopPreviewBuffer();
      if (previewAudio) { previewAudio.loop = false; previewAudio.pause?.(); }
      if (youtubeEngaged) youtubePlayer?.pauseVideo?.();
      controller.pause?.();
      setProvider('spotify');
      const started = waitForSpotifyPlayback(controller, token);
      if (typeof controller.loadEntity === 'function') controller.loadEntity(uri);
      else controller.loadUri?.(uri);
      spotifyEngaged = true;   // 從這一刻起，對這台嵌入送 pause 停的才是我們自己的播放
      controller.play?.();
      if (await started) return true;
      controller.pause?.();
      return false;
    } catch (_) { return false; }
  }

  function waitForYoutubePlayback(player, token, target) {
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearInterval(poll);
        clearTimeout(timer);
        resolve(value && token === requestId);
      };
      const poll = setInterval(() => {
        try {
          const currentVideo = player.getVideoData?.()?.video_id || '';
          const currentList = player.getPlaylistId?.() || '';
          const correctSource = target.video ? currentVideo === target.video : target.list ? currentList === target.list : false;
          if (correctSource && player.getPlayerState?.() === 1) finish(true);
        } catch (_) {}
      }, 50);
      const timer = setTimeout(() => finish(false), 6000);
    });
  }

  function ensurePreviewAudio() {
    if (previewAudio) return previewAudio;
    previewAudio = document.createElement('audio');
    previewAudio.crossOrigin = 'anonymous';
    previewAudio.preload = 'auto';
    previewAudio.setAttribute('playsinline', '');
    previewAudio.setAttribute('aria-hidden', 'true');
    Object.assign(previewAudio.style, { position:'fixed', width:'1px', height:'1px', left:'-9999px', top:'0', opacity:'0', pointerEvents:'none' });
    root?.appendChild(previewAudio);
    return previewAudio;
  }

  function previewTrackSummary(data) {
    return (Array.isArray(data?.tracks) ? data.tracks : [])
      .filter(track => track?.previewUrl)
      .map(track => ({ id: String(track.id || track.previewUrl), trackName: track.trackName || '' }));
  }

  function disposePreviewBuffer(source) {
    if (!source) return;
    try { source.onended = null; source.stop(0); } catch (_) {}
    try { source.disconnect?.(); } catch (_) {}
  }

  function stopPreviewBuffer() {
    const source = previewBufferSource;
    previewBufferSource = null;
    disposePreviewBuffer(source);
    if (previewElementActive) {
      previewElementActive = false;
      try { if (previewAudio) { previewAudio.onended = null; previewAudio.onpause = null; previewAudio.pause(); } } catch (_) {}
    }
  }

  // Web Audio 起不來時的後備：用 <audio> 元素直接播試聽（2026-10-19）。
  // iOS Safari 從 shop.html 點「直接來一張」過來的新文件沒有頁內手勢：WebKit 把點連結那一下的
  // 授權給 HTMLMediaElement（靜音 keep-alive 播得起來），卻不給 AudioContext——resume() 永遠
  // 掛著、state 停在 suspended、currentTime 一直是 0，source.start() 悄悄無聲而狀態照樣 playing
  //（店主 2026-10-19 的 audiodebug 截圖）。這條路沒有淡入淡出（iOS 不理 volume），
  // 但有聲音；一旦之後出現真正的手勢（再一張、播放鍵），ctx 跑起來就回到 Web Audio 路徑。
  async function playPreviewElement(audio, url, token, durationSec) {
    try {
      clearTimeout(keepAliveTimer);
      audio.loop = false;
      audio.src = url;
      audio.currentTime = 0;
      try { audio.volume = BASE_GAIN; } catch (_) {}
      const attempt = audio.play();
      const ok = attempt?.then ? await withTimeout(attempt.then(() => true, () => false), 4000) : true;
      if (!ok || token !== requestId) { try { audio.pause(); } catch (_) {} return false; }
      previewElementActive = true;
      const playMs = Math.min(30500, Math.max(1000, Number(durationSec || 30) * 1000));
      const finish = () => {
        if (token !== requestId || !previewElementActive) return;
        stopPreviewBuffer();
        emit({ status:'stopped', provider:null });
      };
      audio.onended = finish;
      // 元素模式也要能被串流搶走時閉嘴（2026-10-23 店主：預設開啟後，玩家有在用串流就優先停網頁聲音）。
      // 別的 App 拿走音訊焦點時，系統會把 <audio> 暫停；我們自己停（stopPreviewBuffer）會先把
      // previewElementActive 清掉，切到背景的 visibilitychange 也是先 stop()，所以這裡只剩「被搶」這一種。
      audio.onpause = () => {
        if (token !== requestId || !previewElementActive || document.visibilityState !== 'visible') return;
        revokeAutoplayByInterruption('element-paused');
      };
      previewTimer = setTimeout(finish, playMs + 500);
      return true;
    } catch (_) { return false; }
  }

  function decodePreviewBuffer(bytes) {
    if (!audioCtx?.decodeAudioData || !bytes) return Promise.resolve(null);
    return new Promise(resolve => {
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        resolve(value || null);
      };
      try {
        const result = audioCtx.decodeAudioData(bytes, finish, () => finish(null));
        if (result?.then) result.then(finish, () => finish(null));
      } catch (_) { finish(null); }
    });
  }

  async function loadPreviewBuffer(url) {
    const cached = previewBufferCache.get(url);
    if (cached) {
      // LRU：最近使用的解碼結果留在記憶體，關窗或二次開啟都不重抓音檔。
      previewBufferCache.delete(url);
      previewBufferCache.set(url, cached);
      return cached;
    }
    const load = (async () => {
      try {
        ensurePreviewGraph();
        if (!audioCtx || !previewGain) return null;
        // 這裡完全不等 resume：下載與 decodeAudioData 在 suspended 的 context 上一樣能做，
        // 只有 source.start() 需要 running（那邊有自己的 resume）。iOS 的 resume promise
        // 在手勢外會被無限期擱置，早期版本直接 await 讓整條路徑吊死 14.7 秒；即使改成
        // 逾時保護，也還是白等 1.5 秒才開始下載。ensurePreviewGraph() 已經非阻塞地
        // 發過 resume 請求，這裡直接往下走即可。
        const response = await withTimeout(fetch(url, { mode:'cors', cache:'force-cache' }), 10000);
        if (!response?.ok || typeof response.arrayBuffer !== 'function') return null;
        const bytes = await withTimeout(response.arrayBuffer(), 10000);
        return await withTimeout(decodePreviewBuffer(bytes), 10000);
      } catch (_) { return null; }
    })();
    previewBufferCache.set(url, load);
    try {
      const decoded = await load;
      if (!decoded) {
        if (previewBufferCache.get(url) === load) previewBufferCache.delete(url);
        return null;
      }
      while (previewBufferCache.size > PREVIEW_BUFFER_CACHE_LIMIT) previewBufferCache.delete(previewBufferCache.keys().next().value);
      return decoded;
    } catch (_) {
      if (previewBufferCache.get(url) === load) previewBufferCache.delete(url);
      return null;
    }
  }

  async function playItunes(data, token, forcedTrackId = '') {
    const tracks = Array.isArray(data?.tracks) ? data.tracks.filter(track => track?.previewUrl) : [];
    if (!tracks.length || token !== requestId) return false;
    const forced = forcedTrackId ? tracks.find(track => String(track.id || track.previewUrl) === forcedTrackId) : null;
    const popular = !forced && data?.popularId ? tracks.find(track => String(track.id || track.previewUrl) === data.popularId) : null;
    const track = forced || popular || firstRealTrack(tracks) || tracks[0];
    const audio = ensurePreviewAudio();
    if (!audio || !track) return false;
    try {
      clearTimeout(previewTimer);
      clearTimeout(previewFadeTimer);
      if (spotifyEngaged) spotifyController?.pause?.();
      if (youtubeEngaged) youtubePlayer?.pauseVideo?.();
      stopPreviewBuffer();
      // 在換來源、下載、解碼之前就把唯一輸出路徑鎖在 0；真實音檔不再交給
      // HTMLMediaElement 播放，因此 iOS 無法以元素預設的 100% 音量旁路。
      ensurePreviewGraph();
      setPreviewLevel(0);
      // 這裡刻意「不」停掉靜音 keep-alive：下一行要 await 下載＋解碼（手機 1～3 秒）。
      // 那段空窗若沒有任何東西在發聲，iOS 會把 audio session 收掉，之後 source.start(0)
      // 就沒有輸出——而 AudioContext 仍回報 running，所以不會拋錯、也查不出來。這正是
      // 「第一次點開沒聲音、關掉重開才正常」的成因：第二次 buffer 已在快取，幾乎同一個
      // tick 就 start，來不及被收掉。改成等真實試聽開始輸出、由它接手 session 之後才收。
      setProvider('itunes');
      // 2026-10-19：下載解碼**之前**先確認 ctx 跑不跑得起來。沒有頁內手勢時（直接來一張第一抽）
      // resume() 在 iOS 永遠不回，原本要先下載解碼、再等 1.5 秒逾時才改走元素，試聽晚了七秒才出聲
      //（店主截圖 loading 5.8s → playing 13.0s）。手勢外只等 300ms，起不來就直接讓元素自己載自己播。
      const elementResult = () => ({
        trackName:track.trackName || '', storeUrl:track.storeUrl || '',
        attribution:data?.source === 'pinned-file' ? (data.attribution || '店內試聽') : 'Apple Music 試聽',
        trackId:String(track.id || track.previewUrl), tracks:data?.source === 'itunes-map' ? [] : previewTrackSummary(data)
      });
      if (audioCtx && audioCtx.state !== 'running') await withTimeout(Promise.resolve(audioCtx.resume?.()), inUserGesture() ? 1500 : 300);
      if (token !== requestId) return false;
      if (!audioCtx || audioCtx.state !== 'running') {
        const okEl = await playPreviewElement(audio, track.previewUrl, token, 30);
        if (!okEl) { lastFailCode = 'S12'; return false; }
        currentPreviewData = data;
        lastPreviewTrackId = track.id || track.previewUrl;
        return elementResult();
      }
      const decoded = await loadPreviewBuffer(track.previewUrl);
      if (token !== requestId) return false;
      if (!decoded || !audioCtx?.createBufferSource || !previewGain) {
        lastFailCode = 'S10';
        setPreviewLevel(0);
        return false;
      }
      const source = audioCtx.createBufferSource();
      source.buffer = decoded;
      source.connect(previewGain);
      previewBufferSource = source;
      // 解碼期間 AudioContext 可能被系統暫停；起播前再 resume，gain 仍保持 0。
      // 同樣加上限：resume 卡住時寧可照常起播，也不要整個吊死。
      if (audioCtx.state !== 'running') await withTimeout(Promise.resolve(audioCtx.resume?.()), 1500);
      if (token !== requestId) {
        if (previewBufferSource === source) previewBufferSource = null;
        disposePreviewBuffer(source);
        return false;
      }
      if (audioCtx.state !== 'running') {
        // Web Audio 沒跑起來 → 改用 <audio> 元素直接播（見 playPreviewElement 的說明）
        if (previewBufferSource === source) previewBufferSource = null;
        disposePreviewBuffer(source);
        const okEl = await playPreviewElement(audio, track.previewUrl, token, decoded.duration);
        if (!okEl) { lastFailCode = 'S12'; return false; }
        currentPreviewData = data;
        lastPreviewTrackId = track.id || track.previewUrl;
        return elementResult();
      }
      setPreviewLevel(0);
      source.start(0);
      fadePreview(BASE_GAIN, FADE_MS);
      // 2026-10-18 起**不再在起播後收掉靜音 keep-alive**，讓它陪著真實試聽播到 stop()／播完
      // （播完走 emit(stopped) → clearMediaSession 會暫停並拆 src；stop() 的 finish 也會暫停）。
      // 原本「起播即收」是在 gain 還在 0 附近淡入的那一刻把唯一的媒體元素暫停，iOS 在這個
      // 空窗會把 audio session 鬆手；剛被我們打斷的串流收到「可續播」就自動接回，反過來把
      // 我們中斷——使用者看到的是按了播放沒聲音、開關還被碰撞偵測關掉。keep-alive 本身無聲，
      // 多播 30 秒沒有代價；失敗的分支本來就不收，行為一致。
      currentPreviewData = data;
      lastPreviewTrackId = track.id || track.previewUrl;
      const playMs = Math.max(FADE_MS, Math.min(30500, Number(decoded.duration || 30) * 1000));
      previewTimer = setTimeout(() => {
        if (token !== requestId) return;
        fadePreview(0, FADE_MS);
        previewFadeTimer = setTimeout(() => {
          if (token !== requestId) return;
          stopPreviewBuffer();
          emit({ status:'stopped', provider:null });
        }, FADE_MS);
      }, Math.max(0, playMs - FADE_MS));
      return {
        trackName:track.trackName || '', storeUrl:track.storeUrl || '',
        attribution:data?.source === 'pinned-file' ? (data.attribution || '店內試聽') : 'Apple Music 試聽',
        trackId:String(track.id || track.previewUrl), tracks:data?.source === 'itunes-map' ? [] : previewTrackSummary(data)
      };
    } catch (_) {
      if (token === requestId) {
        stopPreviewBuffer();
        setPreviewLevel(0);
        lastFailCode = lastFailCode || 'S10';
      }
      return false;
    }
  }

  // 點唱盤下方播放列表的某一首：資料已在手上，沿用已解鎖的 AudioContext 解碼播放。
  async function playTrack(trackId) {
    if (!currentPreviewData || !trackId || !root) return false;
    grantAutoplayConsent();  // 點播放列表的某一首＝使用者自己要出聲
    lastManualPlayAt = Date.now();
    const token = ++requestId;
    lastFailCode = '';
    emit({ status:'loading', provider:'itunes', code:'' });
    const played = await playItunes(currentPreviewData, token, String(trackId));
    if (played && token === requestId) {
      emit({ status:'playing', provider:'itunes', ...played });
      return true;
    }
    if (token === requestId) emit({ status:'error', provider:null, code:lastFailCode || 'S8' });
    return false;
  }

  async function playYoutube(data, token) {
    const highlight = data?.highlight?.videoId ? data.highlight : null;
    const target = highlight ? { list:'', video:highlight.videoId } : youtubeTarget(data?.url || '');
    // iOS：iframe 沒在點擊手勢裡解鎖過，程式叫它播只會停在待播、6 秒後逾時。直接回報 Y2（再點一次），
    // 這時播放器已在背景建好，下一次點播放鍵 unlock 會順手解鎖它（2026-12-23）。
    if (IOS_DEVICE && !youtubePrimed) {
      // 失敗代碼只寫給仍是當前的請求（被取代的舊請求別把 Y0／Y2 寫進新請求的錯誤）
      if (youtubeUnavailable) { if (token === requestId) lastFailCode = 'Y0'; return false; } // 播放器建不起來：別一直叫人再點一次
      void ensureYoutubePlayer(); if (token === requestId) lastFailCode = 'Y2'; return false;
    }
    const player = await ensureYoutubePlayer();
    if (!target || !player || token !== requestId) { if (!player && token === requestId) lastFailCode = 'Y0'; return false; }
    try {
      clearTimeout(previewTimer);
      clearTimeout(previewFadeTimer);
      stopPreviewBuffer();
      if (previewAudio) { previewAudio.loop = false; previewAudio.pause?.(); }
      if (spotifyEngaged) spotifyController?.pause?.();
      player.pauseVideo?.();
      setProvider('youtube');
      clearTimeout(youtubeEndTimer);
      clearTimeout(youtubeEndFadeTimer);
      const generation = ++youtubeGeneration;
      // loadVideoById 本身會開始播放。先保持 mute，避免播放器在影片切換／buffering
      // 期間以先前音量出聲；確認目標影片真的在播後，才在 0 音量解除靜音並淡入。
      player.mute?.();
      try { player.setVolume?.(0); } catch (_) {}
      const started = waitForYoutubePlayback(player, token, target);
      let startSeconds = 0;
      if (highlight) {
        const duration = Number(highlight.duration || 0);
        startSeconds = duration > 70 ? Math.floor(10 + Math.random() * (duration - 50)) : 0;
        const endSeconds = duration ? Math.min(startSeconds + 30, duration) : startSeconds + 30;
        player.loadVideoById?.({ videoId:target.video, startSeconds, endSeconds });
      } else if (target.list) {
        player.setShuffle?.(false);
        player.setLoop?.(false);
        player.loadPlaylist?.({ listType: 'playlist', list: target.list, index: 0, startSeconds: 0 });
      } else player.loadVideoById?.(target.video);
      youtubeEngaged = true;
      player.playVideo?.();
      if (await started) {
        youtubePrimed = true; // 真的播得出來＝這次造訪已解鎖
        try {
          player.setVolume?.(0);
          player.unMute?.();
          player.setVolume?.(0);
        } catch (_) {}
        fadeYoutube(0, YT_BASE_VOLUME, FADE_MS);
        // YT 會在 endSeconds（約 30 秒處）自行停止，淡出要提早開始才播得完。
        // 沒有「最紅那首」的清單（從第一首播）也一樣只播 30 秒，與 Apple 試聽同長（2026-12-23）。
        // 收尾綁 youtubeGeneration：之後的請求若在起播前就失敗（S11、YT-MUTED…）不會碰 iframe，這裡仍要準時停。
        youtubeEndFadeTimer = setTimeout(() => {
          if (generation === youtubeGeneration) fadeYoutube(YT_BASE_VOLUME, 0, FADE_MS);
        }, 30500 - FADE_MS - 500);
        youtubeEndTimer = setTimeout(() => {
          if (generation !== youtubeGeneration) return;
          try { player.pauseVideo?.(); } catch (_) {}
          if (token === requestId && state.provider === 'youtube') { setProvider(null); emit({ status:'stopped', provider:null }); }
        }, 30500);
        return { trackName:highlight?.title || '', startSeconds };
      }
      // 被更新的請求取代時不要動 iframe（它可能正在播新的那首）
      if (token === requestId) { try { player.pauseVideo?.(); } catch (_) {} lastFailCode = 'Y1'; } // 6 秒內沒開始播（地區限制、影片下架、被瀏覽器擋自動播放）
      return false;
    } catch (_) { if (token === requestId) lastFailCode = 'Y1'; return false; }
  }

  // YouTube 索引（或 YT 固定連結）起播；成功就 emit playing。失敗交給呼叫端決定要不要 emit。
  async function playMappedYoutube(data, token, artist, album) {
    const played = data ? await playYoutube(data, token) : false;
    if (played && token === requestId) {
      emit({ status:'playing', provider:'youtube', artist, album, trackName:'', storeUrl:'', attribution:'', tracks:[], trackId:'', ...(played === true ? {} : played) });
      return true;
    }
    return false;
  }

  // 沒能播 YouTube 時的收尾：iOS 還沒解鎖（Y2）＝停在「可播放」等下一次點擊，不跳找不到試聽；其餘照常報錯。
  function youtubeFailed(token, artist, album) {
    if (token !== requestId) return;
    setProvider(null);
    if (lastFailCode === 'Y2') emit({ status:'stopped', provider:null, artist, album, code:'Y2', tracks:[], trackId:'' });
    else emit({ status:'error', provider:null, artist, album, code:lastFailCode || 'Y1', tracks:[], trackId:'' });
  }

  async function playAlbum({ artist = '', album = '', prefer = 'auto', previewUrl = '', attribution = '', fixedOnly = false, cover = '', auto = false } = {}) {
    artist = String(artist).trim();
    album = String(album).trim();
    if (!artist || !album || !root) return false;
    // auto=true 是系統自己決定要出聲（抽到卡、出牌）。沒有授權就安靜地不播，
    // 且回報 stopped 而非 error——介面要停在「可播放」而不是跳找不到試聽的提示。
    if (auto && !autoplayConsent) {
      emit({ status:'stopped', provider:null, artist, album, cover:String(cover || ''), trackName:'', storeUrl:'', attribution:'', code:'NO-AUTOPLAY', tracks:[], trackId:'' });
      return false;
    }
    // 使用者自己按的播放＝授權本次造訪的後續自動播放。
    if (!auto) { grantAutoplayConsent(); lastManualPlayAt = Date.now(); }
    // 狀態檔標 "youtube"＝Apple 逐張查過確定沒有、改播覆核過的 YouTube：視同固定來源，
    // YouTube 索引一時載不到也不退回即時 Apple 搜尋（只會配到別張）。2026-12-23
    if (!fixedOnly && staticPreviewStatus(artist, album) === 'youtube') fixedOnly = true;
    const token = ++requestId;
    lastFailCode = '';
    // cover 只餵給鎖定畫面的媒體卡片；沒帶就留空，Chrome 會退回無封面而不是抓網站 logo。
    emit({ status: 'loading', provider: null, artist, album, cover: String(cover || ''), trackName:'', storeUrl:'', attribution:'', code:'' });
    try {
      // 固定連結優先：命中就完全跳過來源查詢（不打 worker、不吃 API 配額，
      // 也不會發生即時比對配到別張專輯的問題——正確性在入庫前就人工覆核過了）。
      const pinnedKind = pinnedPreviewKind(previewUrl);
      if (pinnedKind === 'file') {
        const data = { source:'pinned-file', attribution, tracks:[{ previewUrl, trackName:'', id:previewUrl }] };
        const played = await playItunes(data, token);
        if (played && token === requestId) {
          emit({ status:'playing', provider:'itunes', artist, album, trackName:'', storeUrl:'', attribution:'', tracks:[], trackId:'', ...(played === true ? {} : played) });
          return true;
        }
      } else if (pinnedKind === 'youtube') {
        // 2026-07-23 店主決定：YouTube iframe 無法淡入淡出（音量控不了），
        // 固定連結是 YT 的卡暫時不播音樂——安靜停下，不退回即時搜尋。
        // 2026-12-23：這類卡若在靜態 Apple 索引裡已有覆核過的試聽，改播那條（只查靜態索引、不做即時搜尋，
        // 準確度與固定連結同級）；索引沒有才照舊安靜停下。原本 714 張 YT 固定卡因此整張沒聲音。
        const mapped = await mappedItunesPreview(artist, album);
        if (mapped?.tracks?.length && token === requestId) {
          const played = await playItunes(mapped, token);
          if (played && token === requestId) {
            emit({ status:'playing', provider:'itunes', artist, album, trackName:'', storeUrl:'', attribution:'', tracks:[], trackId:'', ...(played === true ? {} : played) });
            return true;
          }
        }
        // 2026-12-23 店主：「確保所有專輯都能試聽 可以掛上yt音樂連結」→ 索引沒有 Apple 的，播 YouTube。
        // 對戰／Roguelike（prefer:'itunes-only'）照舊不播：iOS 上 iframe 音量控不了（2026-07-21 實機）。
        // 只播 YouTube 索引收錄的卡（12-23 逐張複驗過）：複驗退掉的固定連結（例：同名不同人）照舊靜音停下。
        const mappedYt = prefer !== 'itunes-only' && token === requestId ? await mappedYoutubePreview(artist, album) : null;
        if (mappedYt && token === requestId) {
          const source = sameYoutubeSource(mappedYt.url, previewUrl) ? mappedYt
            : mappedYt.highlight && youtubeTarget(previewUrl)?.video === mappedYt.highlight.videoId ? mappedYt
            : { source:'pinned-youtube', url:previewUrl, highlight:null };
          if (await playMappedYoutube(source, token, artist, album)) return true;
          youtubeFailed(token, artist, album);
          return false;
        }
        if (token === requestId) {
          setProvider(null);
          emit({ status:'stopped', provider:null, artist, album, code:'YT-MUTED', tracks:[], trackId:'' });
        }
        return false;
      }
      // 已完成人工覆核的卡片只准用固定來源：連結失效或明確標成無來源時，
      // 直接停止，不再為同一張卡臨時呼叫 Apple／YouTube／Spotify 搜尋。
      if (fixedOnly) {
        // 人工確認 Apple 沒有的卡（unavailable／disabled）若已有覆核過的 YouTube 來源，播那條。
        if (prefer !== 'itunes-only' && token === requestId) {
          const mappedYt = await mappedYoutubePreview(artist, album);
          if (mappedYt) {
            if (await playMappedYoutube(mappedYt, token, artist, album)) return true;
            youtubeFailed(token, artist, album);
            return false;
          }
        }
        if (token === requestId) {
          setProvider(null);
          emit({ status:'error', provider:null, artist, album, code:lastFailCode || 'S11', tracks:[], trackId:'' });
        }
        return false;
      }
      // Apple 索引沒有、YouTube 索引有：直接播 YouTube，不做即時 Apple 搜尋——這些卡都逐張查過 Apple
      // 確定沒有，即時搜只會配到別張（2026-12-23）。對戰／Roguelike 不走這條，照舊只用 Apple。
      if (prefer !== 'itunes-only' && token === requestId) {
        const appleMapped = await mappedItunesPreview(artist, album);
        const mappedYt = appleMapped?.tracks?.length ? null : await mappedYoutubePreview(artist, album);
        if (mappedYt && token === requestId) {
          if (await playMappedYoutube(mappedYt, token, artist, album)) return true;
          youtubeFailed(token, artist, album);
          return false;
        }
      }
      // 固定連結失效（檔案被刪、影片下架）→ 照舊走原本的來源查詢，不要讓卡片直接沒聲音。
      const entry = linkEntry(artist, album);
      // 2026-07-23 店主決定：YouTube／Spotify 的 iframe 都無法淡入淡出，即時來源只保留 iTunes（Web Audio 路徑）。
      // 2026-12-23 起 YouTube 改走上面的覆核索引（不即時搜尋），這裡維持只有 iTunes。
      // 原本的混合退階（iTunes→YouTube→Spotify）保留在 git 歷史，恢復時把 order 換回即可。
      const order = ['itunes'];
      for (const provider of order) {
        const path = provider === 'youtube' ? '/yt-music-link' : provider === 'itunes' ? '/itunes-album-preview' : '/spotify-album-link';
        // 一律經過 loadCachedSource：它會回傳既有快取，並讓 iTunes 的空結果在
        // 重試窗過後於「點擊當下」真正重新查詢，而不是永遠回快取的空資料。
        const source = await loadCachedSource(entry, provider, path, artist, album);
        const target = provider === 'spotify' ? spotifyAlbumId(source?.url || '') : source;
        if (!target || token !== requestId) continue;
        let played = provider === 'youtube' ? await playYoutube(target, token)
          : provider === 'itunes' ? await playItunes(target, token)
          : await playSpotify(target, token);
        // 預存 URL 偶爾會被 Apple 換掉；只在它真的無法下載時才退回名稱搜尋自我修復。
        if (!played && provider === 'itunes' && source?.source === 'itunes-map' && token === requestId) {
          const refreshed = await fetchItunesPreview(artist, album, { skipMap:true });
          entry.itunesData = refreshed;
          entry.itunesPromise = null;
          if (refreshed?.tracks?.length && token === requestId) played = await playItunes(refreshed, token);
        }
        if (played && token === requestId) {
          // 先清空曲目欄位再展開本次結果，避免退到 YouTube 時殘留上一張 iTunes 的列表。
          emit({ status: 'playing', provider, artist, album, trackName:'', storeUrl:'', attribution:'', tracks:[], trackId:'', ...(played === true ? {} : played) });
          return true;
        }
      }
    } catch (_) {}
    if (token === requestId) {
      if (previewAudio && silentPreviewUrl && previewAudio.src === silentPreviewUrl) {
        previewAudio.loop = false;
        previewAudio.pause();
      }
      setProvider(null);
      // S8=沒有任何新查詢就失敗（重試窗內回快取空結果等），保證 toast 一定有代碼可回報。
      emit({ status: 'error', provider: null, artist, album, code: lastFailCode || 'S8', tracks: [], trackId: '' });
    }
    return false;
  }

  function stop({ fade = false } = {}) {
    const token = ++requestId;
    clearTimeout(previewTimer);
    clearTimeout(previewFadeTimer);
    clearTimeout(youtubeEndTimer);
    clearTimeout(youtubeEndFadeTimer);
    clearInterval(previewVolumeTimer);
    clearInterval(youtubeFadeTimer);
    const finish = () => {
      if (token !== requestId) return;
      clearInterval(previewVolumeTimer);
      clearInterval(youtubeFadeTimer);
      try { if (previewAudio) { previewAudio.loop = false; previewAudio.pause?.(); } } catch (_) {}
      stopPreviewBuffer();
      try { if (spotifyEngaged) spotifyController?.pause?.(); } catch (_) {}
      try { if (youtubeEngaged) youtubePlayer?.pauseVideo?.(); } catch (_) {}
      setProvider(null);
      emit({ status: 'stopped', provider: null, tracks: [], trackId: '' });
    };
    if (fade && state.status === 'playing') {
      if (state.provider === 'itunes' && previewBufferSource) {
        fadePreview(0, FADE_MS);
        emit({ status:'stopping' });
        previewFadeTimer = setTimeout(finish, FADE_MS);
        return true;
      }
      if (state.provider === 'youtube' && youtubePlayer) {
        let from = YT_BASE_VOLUME;
        try { from = Number(youtubePlayer.getVolume?.()) || YT_BASE_VOLUME; } catch (_) {}
        fadeYoutube(from, 0, FADE_MS);
        emit({ status:'stopping' });
        // finish() 綁請求編號；淡出期間若有新請求在起播前就失敗（S11、YT-MUTED），finish 不會跑，iframe 會一直播（iPhone 上音量也降不下來）。
        // 暫停改綁 YouTube 換曲代號：只要沒有新的 YouTube 來源接手，淡出結束就停（程式碼審查 player-7）。
        const generation = youtubeGeneration;
        youtubeEndTimer = setTimeout(() => { if (generation === youtubeGeneration) { try { youtubePlayer?.pauseVideo?.(); } catch (_) {} } }, FADE_MS);
        previewFadeTimer = setTimeout(finish, FADE_MS);
        return true;
      }
    }
    finish();
    return true;
  }

  function onStateChange(callback) {
    if (typeof callback !== 'function') return () => {};
    listeners.add(callback);
    try { callback({ ...state }); } catch (_) {}
    return () => listeners.delete(callback);
  }

  // 現場診斷用（前台 ?audiodebug=1）：狀態機說「在播」但實際沒聲音時，
  // 只有這幾個底層數值分得出「沒起播」「起播了但 context 被停住」「gain 沒拉起來」。
  function debugState() {
    return {
      ctx: audioCtx ? audioCtx.state : 'none',
      t: audioCtx ? Number(audioCtx.currentTime.toFixed(2)) : -1,
      gain: previewGain ? Number(previewGain.gain.value.toFixed(3)) : -1,
      keepAlive: previewAudio ? (previewAudio.paused ? 'paused' : 'playing') : 'none',
      primed: previewPrimed,
      playing: !!previewBufferSource || previewElementActive,
      elem: previewElementActive,
      guest: guestOn(),
      gesture: inUserGesture(),
      code: lastFailCode || '',
      status: state.status,
    };
  }

  // 全站共用的 AudioContext（2026-10-19）：抽卡音效原本自己再建一個 context。iOS 對「沒有頁內手勢、
  // 只靠點連結帶過來的授權」的 context 很吝嗇，兩個 context 搶同一份授權，直接來一張第一抽就出現
  // 「音效無聲、第二抽才有」。改成只建一個、越早建越好（進頁武裝時），音效接在同一個 context 上。
  // 沒授權時這裡只建不 resume（ensurePreviewGraph 的規則），不會搶走別人的串流。
  function audioContext() {
    if (!audioCtx) ensurePreviewGraph();
    return audioCtx;
  }

  window.DipPlayer = {
    mount, unlock, prefetch, prime: (artist, album) => { void loadAppleAudio(artist, album); }, audioContext, appleAlbumUrl, upgradeAppleLinks, warmAlbum, playAlbum, playTrack, stop, onStateChange, debugState,
    hasAutoplayConsent, grantAutoplayConsent,
    autoplayPreference, setAutoplayPreference, onAutoplayRevoked, releaseAudio, showHint, createToggle, setGuest
  };
})();

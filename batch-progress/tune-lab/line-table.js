  // ══ 放長線：小表 ══════════════════════════════════════════════════════════════
  // tune/lab-table.json 一份搞定開場要知道的事：誰沒試聽、誰是華語、誰大家都認得、前半趟的封面、頭兩口的試聽網址。
  // 接法：跟卡池一起抓；CARDS 建好、第一次叫 lineDaily／lineCast 之前叫 tableFill(小表)。抓不到就 tableFill(null)：全部當有試聽、沒有加權，照玩。
  // 卡池物件上沒有 previewUnavailable，不要拿它判斷有沒有試聽，要看 c.pv。
  const TB = { on: false, cv: {}, au: {} };
  const tSet = b => { const s = atob(b || ''), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Set(new Uint32Array(u.buffer)); };
  function tableFill(j) {
    if (j?.v !== 1) j = null; const np = tSet(j?.np), zh = tSet(j?.zh), st = tSet(j?.st); TB.on = !!j; TB.cv = j?.cv || {}; TB.au = j?.au || {};
    for (const c of CARDS) { c.pv = !np.has(c.h); c.zh = zh.has(c.h); c.star = st.has(c.h); } CARDS.apexPv = null;   // apexPv：line-core 記著「有試聽的頂點牌」，pv 換過就要重算
  }
  const tHex = s => [...atob(s.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  const tId = h => [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
  // 封面一律小張。CAA 的 /front、/front-1200、/<圖號>.jpg、/<圖號>-1200.jpg 全部換成 500 px（引擎的 holoSrc 只認 /front 結尾，其他會抓到好幾 MB 的原圖）
  const tSmall = u => { const m = /^https?:\/\/coverartarchive\.org\/(release|release-group)\/([0-9a-f-]{36})\/(front|\d+)/.exec(u || ''); return m ? `https://coverartarchive.org/${m[1]}/${m[2]}/${m[3]}-500${m[3] === 'front' ? '' : '.jpg'}` : u || ''; };
  // 小表裡有就直接回網址（不用等 Firestore）；沒有回 ''，再走 cfg.listCover(card)，拿到的網址也要過 tSmall
  function tCover(c) {
    const v = TB.cv[c.h.toString(36)]; if (!v) return tSmall(c.card.coverUrl); const b = v.slice(1), C = 'https://coverartarchive.org/release';
    if (v[0] === 'x') { const id = 'mbid-' + tId(tHex(b.slice(0, 22))); return `https://archive.org/download/${id}/${id}-${parseInt(b.slice(22), 36)}_thumb500.jpg`; }   // CAA 先轉好的直連：省掉 5～14 秒的轉址
    return v[0] === 's' ? 'https://i.scdn.co/image/ab67616d0000b273' + tHex(b) : v[0] === 'r' ? `${C}/${tId(tHex(b))}/front-500` : v[0] === 'g' ? `${C}-group/${tId(tHex(b))}/front-500` : v[0] === 'i' ? `${C}/${tId(tHex(b.slice(0, 22)))}/${parseInt(b.slice(22), 36)}-500.jpg`
      : v[0] === 'a' || v[0] === 'p' ? 'https://is1-ssl.mzstatic.com/image/thumb/' + (v[0] === 'p' ? b : b.replace(/^(\w+)\.([0-9a-f]{32})\.(.+)$/, (_, d, h, f) => `${d}/v4/${h.slice(0, 2)}/${h.slice(2, 4)}/${h.slice(4, 6)}/${tId(h)}/${f}`)) + '/600x600bb.jpg' : tSmall(v);
  }
  // 頭兩口的試聽網址：有就 playAlbum({ …, previewUrl: tAudio(c) })，不用等 1.4 MB 的對照表；沒有回 ''，照原本的查法
  function tAudio(c) {
    const v = TB.au[c.h.toString(36)] || '', m = /^([am])(\d*)\.([0-9a-f]{32})\.(\d+)$/.exec(v); if (!m) return v; const u = tId(m[3]);
    return `https://audio-ssl.itunes.apple.com/itunes-assets/${m[1] === 'a' ? 'AudioPreview' : 'Music'}${m[2]}/v4/${u.slice(0, 2)}/${u.slice(2, 4)}/${u.slice(4, 6)}/${u}/mzaf_${m[4]}.plus.aac.p.m4a`;
  }

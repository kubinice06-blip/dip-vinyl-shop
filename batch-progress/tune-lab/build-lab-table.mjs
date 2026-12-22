// 產生 tune/lab-table.json：試用版開場就要知道的事（誰沒試聽、誰是華語、誰大家都認得、前半趟會用到的封面、頭兩口的試聽網址）
// 用法：node build-lab-table.mjs <repo 根目錄> <輸出檔> [紀錄檔] [這次最多花幾分鐘去轉 CAA 網址，預設 0＝只用紀錄檔裡已有的]
// 紀錄檔（JSON）：轉好的 CAA 網址永久留著；從 Firestore 讀回來的封面留 24 小時，同一天重跑不會再讀一次
// 卡用引擎同一套雜湊（fnv(cardIdOf(artist, album))）當鍵；新上架的卡不在 np 裡＝當作有試聽，晚幾天重產也不會壞
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const [root, out, recFile = '', caaMin = '0'] = process.argv.slice(2), rd = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
// normalizePreviewText：直接從 dip-player.js 抓同一條，避免兩邊走樣
const src = fs.readFileSync(path.join(root, 'dip-player.js'), 'utf8'), m = src.match(/function normalizePreviewText\([\s\S]*?\n  \}/); if (!m) throw new Error('dip-player.js 找不到 normalizePreviewText');
const norm = vm.runInNewContext(`(${m[0]})`), seed = rd('seed_cards.json'), audio = rd('data/apple-audio-runtime-v1.json').entries, subs = rd('card-subgenres.json');
const st = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'card-preview-status.js'), 'utf8'), st); const status = st.window.DipPreviewStatus || {};
const ZH = ['pop/t-pop', 'pop/c-pop', 'rock/jrock-asia/tw', 'rock/jrock-asia/hk', 'folk/tw-folk', 'hiphop/asia-rap/tw-cn'];
// 封面一律用網站現在顯示的那張：Firestore card_catalog 的 coverUrl（規則是公開可讀，網頁自己也這樣查），一次只讀要用的那幾千張。
// 不要用 data/covers-cache.json：那是舊快取，2026-12-22 抽 60 張比對只有 22 張跟現在的封面相同，咬到的封面會跟結果頁不一樣。
// 在要走代理的機器上跑：NODE_USE_ENV_PROXY=1 node build-lab-table.mjs …（Node 24 以上）
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), KEY = /apiKey:\s*["']([\w-]+)["']/.exec(page)?.[1], PROJ = /projectId:\s*["']([\w-]+)["']/.exec(page)?.[1]; if (!KEY || !PROJ) throw new Error('index.html 找不到 Firestore 設定');
const rec = { at: 0, live: {}, caa: {}, ...(recFile && fs.existsSync(recFile) ? JSON.parse(fs.readFileSync(recFile, 'utf8')) : {}) }, keep = () => { if (recFile) fs.writeFileSync(recFile, JSON.stringify(rec)); };
async function pull(ids) {
  if (Date.now() - rec.at < 864e5 && ids.every(id => id in rec.live)) return new Map(Object.entries(rec.live));
  const base = `projects/${PROJ}/databases/(default)/documents`, got = new Map();
  for (let i = 0; i < ids.length; i += 300) {
    let res; for (let t = 0; t < 4; t++) { try { res = await fetch(`https://firestore.googleapis.com/v1/${base}:batchGet?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ documents: ids.slice(i, i + 300).map(id => `${base}/card_catalog/${id}`), mask: { fieldPaths: ['coverUrl'] } }) }); if (res.ok) break; } catch (e) { res = { status: String(e?.cause?.code || e) }; } await new Promise(r => setTimeout(r, 1500 * (t + 1))); }
    if (!res?.ok) throw new Error('讀封面失敗 ' + res?.status);
    for (const d of await res.json()) { const u = d.found?.fields?.coverUrl?.stringValue; if (u) got.set(d.found.name.slice(d.found.name.indexOf('/card_catalog/') + 14), u); }
  }
  rec.at = Date.now(); rec.live = Object.fromEntries(ids.map(id => [id, got.get(id) || ''])); keep(); return got;
}
// 封面短碼：s＝Spotify 640、a／p＝Apple（還原成 600 px）、x＝archive.org 直連、r／g＝CAA front、i＝CAA 指定圖（這四種都還原成 500 px 縮圖，原圖動輒好幾 MB）
const b64 = h => Buffer.from(h.replace(/-/g, ''), 'hex').toString('base64url');
const short = u => { let r; if ((r = /^https:\/\/i\.scdn\.co\/image\/ab67616d0000b273([0-9a-f]{24})$/.exec(u))) return 's' + b64(r[1]); if ((r = /^https?:\/\/coverartarchive\.org\/(release|release-group)\/([0-9a-f-]{36})\/(?:(front)|(\d+))/.exec(u))) return r[3] ? (r[1] === 'release' ? 'r' : 'g') + b64(r[2]) : r[1] === 'release' ? 'i' + b64(r[2]) + (+r[4]).toString(36) : u; if ((r = /^https?:\/\/is\d-ssl\.mzstatic\.com\/image\/thumb\/(.+)\/\d+x\d+[a-z]*(?:-\d+)?\.(?:jpg|png|webp)$/.exec(u))) { const q = /^([A-Za-z]+\d*)\/v4\/..\/..\/..\/([0-9a-f-]{36})\/([^/]+)$/.exec(r[1]); return q ? 'a' + q[1] + '.' + q[2].replace(/-/g, '') + '.' + q[3] : 'p' + r[1]; } return u; };
// CAA 的網址要先問它一次才會轉到 archive.org，光這一跳 2026-12-22 實測要 5～14 秒；轉完的 archive.org/download/… 是固定網址，整張只要 0.7～0.9 秒。
// 所以在這裡先轉好存進小表（短碼 x＝release uuid＋圖號）。紀錄檔可以續跑，開場池子排最前面；一次 6 條，全部約 2,000 筆
const caa = rec.caa, caaKey = u => /^https?:\/\/coverartarchive\.org\/(release(?:-group)?)\/([0-9a-f-]{36})\/front/.exec(u)?.slice(1).join('/') || '';
async function caaResolve(urls) {
  const todo = [...new Set(urls.map(caaKey).filter(k => k && !caa[k]))], end = Date.now() + 60e3 * +caaMin; let n = 0; if (!recFile || !+caaMin || !todo.length) return;
  await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length && Date.now() < end) { const k = todo.shift(); try { const r = await fetch(`https://coverartarchive.org/${k}/front-500`, { redirect: 'manual', signal: AbortSignal.timeout(20000) }), m = /\/download\/mbid-([0-9a-f-]{36})\/mbid-\1-(\d+)_thumb500\.jpg/.exec(r.headers.get('location') || ''); if (m) { caa[k] = m[1] + '/' + m[2]; if (!(++n % 20)) { keep(); console.log(`轉址 ${n}，還有 ${todo.length}`); } } } catch (_) {} } }));
  keep(); console.log(`這次轉好 ${n} 筆，還沒轉的 ${[...new Set(urls.map(caaKey).filter(k => k && !caa[k]))].length} 筆（下次再跑會接著做）`);
}
const direct = u => { const k = caaKey(u), v = caa[k] || /^https?:\/\/coverartarchive\.org\/release\/([0-9a-f-]{36}\/\d+)/.exec(u)?.[1]; if (!v) return ''; const [id, no] = v.split('/'); return 'x' + b64(id) + (+no).toString(36); };
// 試聽網址：a221.<uuid 去掉橫線>.<檔號>＝AudioPreview221、m4.…＝Music4；對不上樣式的原樣放。只收每日第一趟頭兩口的池子，免得第一首歌要等 1.4 MB 的試聽對照表
const aud = u => { const r = /^https:\/\/audio-ssl\.itunes\.apple\.com\/itunes-assets\/(AudioPreview|Music)(\d*)\/v4\/..\/..\/..\/([0-9a-f-]{36})\/mzaf_(\d+)\.plus\.aac\.p\.m4a$/.exec(u); return r ? (r[1] === 'Music' ? 'm' : 'a') + r[2] + '.' + r[3].replace(/-/g, '') + '.' + r[4] : u; };
// 大家一眼認得的專輯（人工挑，藝人與盤名照卡池寫法）：頭兩口加重用，對不到卡會印出來
const STAR = `周杰倫	Jay
周杰倫	葉惠美
周杰倫	七里香
蔡依林	舞孃
蔡依林	Ugly Beauty
S.H.E	不想長大
五月天	後青春期的詩
五月天	時光機
五月天 Mayday	人生海海
五月天 Mayday	愛情萬歲
蘇打綠 sodagreen	小宇宙
陳綺貞 Cheer Chen	華麗的冒險
張懸 Deserts Chang	神的遊戲
張懸 Deserts Chang	My Life Will...
告五人 Accusefive	運氣來得若有似無
告五人 Accusefive	我肯定在幾百年前就說過愛你
茄子蛋 EggPlantEgg	卡通人物
魏如萱 waa wei	末路狂花
王若琳 Joanna Wang	Start from Here
楊乃文 Naiwen Yang	Silence
楊乃文 Naiwen Yang	One
王菲 Faye Wong	浮躁
王菲	唱遊
羅大佑	之乎者也
羅大佑	未來的主人翁
伍佰 & China Blue	愛情的盡頭
伍佰 & China Blue	白鴿
伍佰 & China Blue	淚橋
陶喆	I'm OK
陶喆	黑色柳丁
張學友	吻別
陳奕迅	U87
王力宏	蓋世英雄
光良	童話
梁靜茹	燕尾蝶
周華健	花心
王傑	一場遊戲一場夢
陳淑樺	跟你說 聽你說
張惠妹	我可以抱你嗎？愛人
MC HotDog 熱狗	Wake Up
宋冬野	安和橋北
鄧麗君 Teresa Teng	我只在乎你
譚詠麟	愛情陷阱
BTS	LOVE YOURSELF 轉 'Tear'
宇多田ヒカル	First Love
宇多田ヒカル	DEEP RIVER
宇多田ヒカル	HEART STATION
大滝詠一	EACH TIME
松田聖子	風立ちぬ
米津玄師	BOOTLEG
星野源	POP VIRUS
藤井風	HELP EVER HURT NEVER
高中正義	虹伝説 The Rainbow Goblins
荒井由実	Misslim
小沢健二	LIFE
Mr.Children	深海
鷺巣詩郎	NEON GENESIS EVANGELION
Air	Moon Safari
Daft Punk	Homework
Daft Punk	Random Access Memories
Fatboy Slim	You've Come a Long Way, Baby
Kraftwerk	Autobahn
Madonna	Ray of Light
Massive Attack	Mezzanine
Moby	Play
The Chemical Brothers	Dig Your Own Hole
The Prodigy	The Fat of the Land
The Avalanches	Since I Left You
Charli xcx	Brat
Bob Dylan	The Freewheelin' Bob Dylan
Bon Iver	For Emma, Forever Ago
Simon & Garfunkel	Bookends
Taylor Swift	folklore
Taylor Swift	Red
Tracy Chapman	Tracy Chapman
Phoebe Bridgers	Punisher
Sufjan Stevens	Illinois
Beastie Boys	Licensed to Ill
Frank Ocean	Channel Orange
Fugees	The Score
Kanye West	The College Dropout
Kendrick Lamar	good kid, m.A.A.d city
Lil Wayne	Tha Carter III
Nujabes	Modal Soul
OutKast	Stankonia
SZA	Ctrl
TLC	CrazySexyCool
Rihanna	Anti
John Coltrane	Blue Train
Norah Jones	Come Away with Me
Sade	Diamond Life
Billie Eilish	WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?
Duran Duran	Rio
Eurythmics	Sweet Dreams (Are Made of This)
Kanye West	808s & Heartbreak
Lana Del Rey	Norman Fucking Rockwell!
Lorde	Melodrama
Madonna	Like a Prayer
Tame Impala	Currents
Tame Impala	Lonerism
Taylor Swift	1989
Tears for Fears	Songs from the Big Chair
Bruce Springsteen	Born in the U.S.A.
Coldplay	A Rush of Blood to the Head
Coldplay	Parachutes
Cyndi Lauper	She's So Unusual
David Bowie	Blackstar
David Bowie	Hunky Dory
Deftones	White Pony
Elvis Presley	Elvis Presley
Interpol	Turn On the Bright Lights
Korn	Korn
Led Zeppelin	Led Zeppelin
MGMT	Oracular Spectacular
My Chemical Romance	The Black Parade
Nirvana	In Utero
Nirvana	MTV Unplugged in New York
Oasis	Definitely Maybe
Pink Floyd	The Wall
Pink Floyd	Wish You Were Here
Radiohead	In Rainbows
Radiohead	Kid A
Radiohead	The Bends
Santana	Abraxas
Smashing Pumpkins	Mellon Collie and the Infinite Sadness
Supertramp	Breakfast in America
The Beatles	Revolver
The Beatles	Rubber Soul
The Beatles	Sgt. Pepper's Lonely Hearts Club Band
The Jimi Hendrix Experience	Electric Ladyland
The Offspring	Smash
The Rolling Stones	Sticky Fingers
The xx	xx
U2	Achtung Baby
Various Artists	Pulp Fiction: Music From the Motion Picture
Wings	Band on the Run
Mike Oldfield	Tubular Bells
Jethro Tull	Aqualung
Toto	Toto IV
Metallica	Ride the Lightning
Mitski	Be the Cowboy
LCD Soundsystem	Sound of Silver
Dua Lipa	Future Nostalgia
Michael Jackson	Off the Wall
Prince	1999
Stevie Wonder	Innervisions
Stevie Wonder	Talking Book
Whitney Houston	Whitney Houston
George Michael	Faith
Bad Bunny	Un Verano Sin Ti
Bob Marley & The Wailers	Legend
Manu Chao	Clandestino
John Williams	Jaws: Music From the Original Motion Picture Soundtrack`;
const star = new Set(STAR.split('\n').map(l => fnv(idOf(...l.split('\t'))))), hitStar = new Set();
const np = [], zh = [], sr = [], cv = {}, au = {}; let nAu = 0; const want = [];
for (const [artist, album, classic, obscurity, , , , , tier] of seed) {
  const id = idOf(artist, album), h = fnv(id), hit = audio[norm(artist) + '\u0000' + norm(album)], pv = !!(Array.isArray(hit) && hit[2]) && !['unavailable', 'disabled'].includes(status[id]);
  if (star.has(h)) hitStar.add(h);
  if (!pv) { np.push(h); continue; }
  const cn = (subs[artist + '|' + album] || []).some(p => ZH.some(z => p.startsWith(z))); if (cn) zh.push(h);
  if (star.has(h)) sr.push(h);
  if (obscurity <= 2 && (classic >= 5 || (cn && classic >= 4))) { au[h.toString(36)] = aud(hit[2]); nAu++; }
  if (tier || (classic >= 4 && obscurity <= 2)) want.push([id, h, obscurity <= 2 && (classic >= 5 || (cn && classic >= 4)) ? 0 : tier ? 1 : 2]);
}
const live = await pull(want.map(w => w[0])); want.sort((a, b) => a[2] - b[2]);
await caaResolve(want.map(w => live.get(w[0]) || ''));
let slow = 0; for (const [id, h] of want) { const u = live.get(id); if (!u) continue; cv[h.toString(36)] = direct(u) || short(u); if (caaKey(u) && !direct(u)) slow++; }
const pack = a => Buffer.from(Uint32Array.from(a.sort((x, y) => x - y)).buffer).toString('base64');
fs.writeFileSync(out, JSON.stringify({ v: 1, np: pack(np), zh: pack(zh), st: pack(sr), cv, au }));
for (const l of STAR.split('\n')) if (!hitStar.has(fnv(idOf(...l.split('\t'))))) console.log('對不到卡：' + l.replace('\t', '《') + '》');
console.log(`沒試聽 ${np.length}、華語 ${zh.length}、熟面孔 ${sr.length}、封面 ${Object.keys(cv).length}/${want.length}（還要經過 CAA 轉址的 ${slow}）、試聽網址 ${nAu}，檔案 ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);

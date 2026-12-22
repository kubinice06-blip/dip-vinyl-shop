// 為 seed_cards.json 補第 6 欄曲風標籤（音樂地圖 10 類 id 陣列）。王牌與一般卡同一份檔，一起處理。
// 來源：worker /album-genres（Spotify→Last.fm，KV 永久快取；onboarding 已預播種，幾乎全 KV-HIT）。
// 可重複執行：已有曲風欄的列直接跳過——onboarding 追加新卡後重跑一次即可補齊。
// 用法：node scripts/build-seed-genres.mjs [--force] [--fix-only]
//   --fix-only：不打 worker，只對既有曲風欄套用下方 SOUL_FIX 人工覆寫表。
import fs from 'node:fs';

// ---------- 人工覆寫：Last.fm 把「R&B」粗分成 hiphop，經典 soul 世代整批被誤標 ----------
// 這些藝人的卡一律移除 hiphop 標、保證帶 soul 標（當代 R&B 如 TLC/Usher/Mariah 維持 hiphop 標，
// 因為遊戲層 hiphop＋R&B 同一類）。每次重抓（--force 或新卡）後都會自動套用，不會被重新污染。
const SOUL_FIX = new Set([
  // 經典 soul / funk / disco / Motown / Stax
  'Al Green','Aretha Franklin','Barry White','Bill Withers','Bobby Womack','Cameo','Chic',
  'Commodores','Curtis Mayfield','Diana Ross','Donny Hathaway','Earth, Wind & Fire',
  'Gladys Knight & the Pips','Ike & Tina Turner','Isaac Hayes','James Brown','Kool & the Gang',
  'Luther Vandross','Marvin Gaye','Michael Jackson','Millie Jackson','Minnie Riperton',
  'Ohio Players','Otis Clay','Otis Redding','Parliament','Prince','Roberta Flack',
  'Roberta Flack & Donny Hathaway','Rufus & Chaka Khan','Sam & Dave','Sam Cooke','Sister Sledge',
  'Sly & The Family Stone','Sly & the Family Stone','Smokey Robinson','Solomon Burke',
  'Stevie Wonder','Swamp Dogg','Syl Johnson','Teddy Pendergrass','The Dramatics','The Gap Band',
  'The Impressions','The Isley Brothers','The O’Jays','The Spinners','The Supremes',
  'The Temptations','Wilson Pickett',
  // 復古 soul 復興
  'Sharon Jones & The Dap-Kings','Lee Fields','Charles Bradley','Durand Jones & The Indications',
  'Leon Bridges','Michael Kiwanuka','Cleo Sol','Jordan Rakei','Joss Stone','Janelle Monáe',
  // neo-soul（聲音本體是 soul；嘻哈淵源不足以歸嘻哈類）
  "D'Angelo",'Erykah Badu','Maxwell','Jill Scott','India.Arie','Musiq Soulchild','Bilal',
  'Dwele','Angie Stone','Anthony Hamilton','Raphael Saadiq',
  // 誤標離譜的流行歌手
  'Ed Sheeran','Charlie Puth','George Michael',
]);
// 專輯級覆寫：Last.fm 個別誤標（jazz/rock 雜訊）直接指定正確標籤
const ALBUM_GENRE_FIX = {
  'Vomir|Proanomie': ['electronic', 'rock'], // ax8 2026-11-04：私發噪音盤 worker 無標籤，照同藝人《Claustration》
  // 新頂點盤線 ax1／ax2（2026-11-04）：噪音／聲音詩／古典前衛卡標籤推不出曲風
  // ax6（2026-11-04）：Sete Star Sept 標籤空、Zeitkratzer 被誤標 folk
  "Sete Star Sept|Revision of Noise": ["rock","electronic"],
  "Zeitkratzer|WHITEHOUSE electronics": ["electronic","classical"],
  "Ildjarn|Strength and Anger": ["rock","electronic"],
  "Monde Bruits|Purgatory": ["electronic","rock"],
  "Vomir|Claustration": ["electronic","rock"],
  "Sissy Spacek|Sissy Spacek": ["electronic","rock"],
  "François Dufrêne|Cri-Rythmes": ["electronic"],
  "Demetrio Stratos|Metrodora": ["electronic","rock"],
  "Martine Viard|Aperghis: Récitations": ["classical"],
  "Ensemble 13|Hespos: Works": ["classical"],
  "Bernhard Kontarsky|Zimmermann: Requiem für einen jungen Dichter": ["classical"],
  'Bobby Brown|Bobby': ['hiphop','soul'],
  'Guy|Guy': ['hiphop','soul'],
  'Total|Kima, Keisha & Pam': ['hiphop','soul'],
  'MISIA|Mother Father Brother Sister': ['soul','pop'],
  'MISIA|MARVELOUS': ['soul','pop'],
  'Heavy D & The Boyz|Big Tyme': ['hiphop','soul'],
  'Heavy D & The Boyz|Peaceful Journey': ['hiphop','soul'],
  'Jagged Edge|Jagged Little Thrill': ['hiphop','pop'],
  'The Weeknd|Hurry Up Tomorrow': ['hiphop','electronic','pop'],
  'Ne-Yo|Year of the Gentleman': ['hiphop','pop'],
  'Trick Daddy|Thug Matrimony: Married to the Streets': ['hiphop'],
  'The Coup|Kill My Landlord': ['hiphop','soul'],
  'The Coup|Party Music': ['hiphop','soul'],
  'The Coup|Sorry to Bother You': ['hiphop','soul'],
  'Murs|Murs 3:16: The 9th Edition': ['hiphop'],
  'Techno Animal|Re-Entry': ['hiphop','electronic'],
  'Moor Mother|Analog Fluids of Sonic Black Holes': ['hiphop','electronic'],
  // 2026-11-04 新頂點盤線（流亡 ax3／ax4）：私壓盤 Spotify／Last.fm 無標籤，照卡單曲風
  "Richard William Turner|The Passenger": ["folk"],
  "Free Enterprize|The Eye of the Beholder": ["folk"],
  "McAllen|McAllen": ["folk"],
  "Jeremy Dormouse|The Toad Recordings": ["folk"],
  "Rin Eric|The Soundtrack to the Movie in Your Mind": ["folk"],
  "Princess Flower and the Moon Rays|Dreaming the Magic of Your Maya": ["folk"],
  "Jesper Siliya|Giant Steps": ["rock"],
  "Fanny's Group|Cium Mesra": ["rock"],
  "Marlui Miranda|Olho D'Água": ["world","folk"],
  // 同名團標籤污染（Last.fm 把別的 Circulation／Probe／Smack／Ghostdance 的標籤算進來）
  "Ghostdance|Ghostdance": ["folk","rock"],
  "Circulation|Tank Tracks": ["rock"],
  "Smack|Smack": ["rock"],
  "Probe|Direction": ["rock"],
  "Urfalı Babi|Disko Kebap": ["world","electronic"],
  "Cool Knights|Bana Mulenga": ["soul","rock"],
};
// 整批的專輯級覆寫放資料檔（2026-12-22 主類別更正 213 張）；同一張兩邊都有時以資料檔為準
Object.assign(ALBUM_GENRE_FIX, JSON.parse(fs.readFileSync(new URL('../seed-genre-overrides.json', import.meta.url), 'utf8')));
function applySoulFix(artist, genres, album) {
  if (album !== undefined && ALBUM_GENRE_FIX[artist + '|' + album]) return ALBUM_GENRE_FIX[artist + '|' + album].slice();
  if (!SOUL_FIX.has(artist) || !Array.isArray(genres)) return genres;
  const g = genres.filter(x => x !== 'hiphop');
  if (!g.includes('soul')) g.unshift('soul');
  return g;
}
const fixOnly = process.argv.includes('--fix-only');

const SEED = new URL('../seed_cards.json', import.meta.url);
const WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';
const MAP_GENRES = new Set(['jazz','rock','electronic','soul','hiphop','folk','classical','world','pop','blues']);
const CONCURRENCY = 8;
const force = process.argv.includes('--force');

const rows = JSON.parse(fs.readFileSync(SEED, 'utf8'));
const todo = fixOnly ? [] : rows.map((r, i) => ({ r, i })).filter(({ r }) => force || !Array.isArray(r[5]));
console.log(`total ${rows.length} rows, to fetch: ${todo.length}`);

let done = 0, hits = 0, empty = 0, failed = 0;
async function fetchGenres(artist, album) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${WORKER}/album-genres?artist=${encodeURIComponent(artist)}&album=${encodeURIComponent(album)}`);
      if (!res.ok) throw new Error(`http ${res.status}`);
      const kvHit = res.headers.get('X-Cache') === 'KV-HIT';
      const genres = [...new Set(((await res.json()).genres || []).filter(g => MAP_GENRES.has(g)))];
      return { genres, kvHit };
    } catch (e) {
      if (attempt === 2) { console.warn('FAIL', artist, '—', album, String(e)); return null; }
      await new Promise(s => setTimeout(s, 1500 * (attempt + 1)));
    }
  }
}

let cursor = 0;
async function worker() {
  while (cursor < todo.length) {
    const { r, i } = todo[cursor++];
    const out = await fetchGenres(r[0], r[1]);
    if (out) {
      // 只覆寫第 6 欄，其餘欄位（第 7 欄的發行年份）必須原封不動——
      // 原本這裡是重建成六元素陣列，跑 --force 會把全池年份整批洗掉（apex 那段早已修過同一個 bug）。
      rows[i][5] = out.genres;
      if (out.kvHit) hits++;
      if (!out.genres.length) empty++;
    } else failed++;
    if (++done % 250 === 0) console.log(`${done}/${todo.length} (KV-HIT ${hits}, empty ${empty}, failed ${failed})`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

// 全表套用人工覆寫（含 --fix-only 模式：只做這一步）
let fixed = 0;
for (const r of rows) {
  if (!Array.isArray(r[5])) continue;
  const g = applySoulFix(r[0], r[5], r[1]);
  if (g !== r[5] && JSON.stringify(g) !== JSON.stringify(r[5])) { r[5] = g; fixed++; }
}
console.log(`soul-fix applied to ${fixed} seed rows`);

// 保持一列一卡的檔案格式（與現有 seed_cards.json 相同）
fs.writeFileSync(SEED, '[' + rows.map(r => JSON.stringify(r)).join(',\n') + ']');
console.log(`seed done ${done}: KV-HIT ${hits}, empty-genre ${empty}, failed(kept 5-col) ${failed}`);
const tagged = rows.filter(r => Array.isArray(r[5])).length;
console.log(`seed rows with genre column: ${tagged}/${rows.length}`);

// 2026-08-30 卡池合併後，王牌就是同一份檔裡第 9 欄有 tier 的列，曲風一樣在第 6 欄，
// 上面那個主迴圈已經全部涵蓋——原本這裡有一整段「apex_pool 各分類補第 3 欄」的重複邏輯，
// 連同「只覆寫第 3 欄、別把第 4 欄年份洗掉」這種容易寫錯的注意事項，一起消失了。

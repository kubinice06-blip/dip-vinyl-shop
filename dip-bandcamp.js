// Bandcamp 按鈕要不要顯示（2026-12-25 店主：「藝人名字對不上就不顯示按鈕」）。
// 後端 /bandcamp-search 找不到藝人時只比片名，會連到翻唱、網友混音、同名的別人；它只回網址，不回頁面掛名，所以在這裡擋：
//   一、網址就是藝人本人的頁面（aldousharding.bandcamp.com ＝ Aldous Harding）→ 顯示
//   二、放在廠牌或別人的頁面上 → 要在逐頁查過的名單 data/bandcamp-ok.json 裡才顯示（scripts/build-bandcamp-ok.mjs 產生）
// 兩個都不符，網址與那張備用封面一起不用。名單抓不到時也當作不符。
//   三、藝人對了、開到的卻是另一張（2027-01-02）：網址最後一段寫著現場、混音、續集…，片名裡沒有那個字（John Prine → john-prine-live）→ 一樣不用，見 other
(function (root) {
  const flat = s => String(s || '').toLowerCase().replace(/&/g, 'and').normalize('NFD').replace(/[^a-z0-9]+/g, '');
  const host = u => { try { const h = new URL(u); return h.protocol === 'https:' || h.protocol === 'http:' ? h.hostname.replace(/\.bandcamp\.com$/, '') : ''; } catch (e) { return ''; } };
  const key = (artist, album) => `${artist || ''}|${album || ''}`.toLowerCase().trim();
  function own(artist, url) {
    const h = flat(host(url)); if (!h) return false;
    return [flat(artist), flat(String(artist || '').replace(/^the /i, ''))].some(a => a.length > 1 && ['', 'music', 'official', 'band', 'theband', 'bandcamp'].some(t => h === a + t) || a.length > 1 && h === 'the' + a);
  }
  // 下面兩份名單都是 2027-01-02 逐頁打開看過的，寫法是「頁面/網址最後一段」。
  // FINE：碰到規則的字，但確實是這一張
  const FINE = new Set(`sorryyouth/brothers-shouldnt-live-without-dreams`.split(/\s+/));
  // NOT：看網址看不出來的另一張（別的錄音、選輯、單曲、套裝、重錄），和已經打不開的頁面。= 開頭的連片名都一模一樣，還是另一張
  const NOT = new Set(`180proofrecords/maulawi-orotunds adrianyounge/adrian-younge-presents-the-delfonics alexandervonschlippenbach/globe-unity-50-years alfamatrix/ancienne-belgique-89-front-by-front archivereleases/the-real-electrifying-eddie-harris
    barneywilen/barney-wilen-quartet-feat-tete-montoliu-grenoble-88 bluecenturyrecords/ma-rainey-s-black-bottom-the-original-recordings-of-the-mother-of-the-blues-and-her-musical-world boris/boris-performing-flood
    bruitcollage/mandorla-2 bsbd/noir-violet bukkawhitemississippi/aberdeen-mississippi-blues chetbaker/chet-baker-sings-it-could-happen-to-you cinematicorchestramusic/the-cinematic-orchestra-presents-in-motion-1
    cleopatrarecords/james-brown-presents-a-soulful-christmas concordtheatricalsrecordings/into-the-woods-2022-broadway-cast-recording convergecult/you-fail-me-redux cynic-alliance/refocus
    deepcutsvinyl/before-the-empire-1979-1985-5lp-vinyl-bundle-includes-three-imaginary-boys-seventeen-seconds-faith-pornography-the-head-on-the-door
    deepcutsvinyl/imperial-years-1987-1992-8lp-vinyl-bundle-includes-kiss-me-kiss-me-kiss-me-disintegration-mixed-up-wish destination-out/looking-berlin-version-solo
    digital.susumuhirasawa.com/ash-crow-ash-crow-susumu-hirasawa-soundtracks-for-berserk dropdeadhc/dropdead-2020 dynamitecuts/mystic-voyage-45s-collection
    dynamitecuts/roy-ayers-ubiquity-a-tear-to-a-smile-b-w-time-space-no-digital-no-download dynomike/remaster-bat-out-of-hell expansion12singles/dexter-wansel-life-on-mars-theme-from-the-planets fsol/black-isdn-hoodie
    hardcoredetonation/hdx020-19-tetsu-arrey-iv-cs helenmerrill/the-artistry-of-helen-merrill illconsidered/an-ill-considered-christmas irmathomas/the-soul-queen-of-new-orleans-50th-anniversary-celebration
    joannanewsom/joanna-newsom-the-ys-street-band johncarpentermusic/halloween-original-motion-picture-soundtrack johncoltrane/another-side-of-john-coltrane josejames/no-beginning-no-end-2
    legendarypinkdots1/the-curse-of-marie-antoinette leormeofficial/trilogy-1971-1973-felona-e-sorona louthcontemporarymusicsociety/terry-riley-in-c-irish metroarea/metro-area-7
    mikewestbrooklive72/mike-westbrook-orchestra-the-cort-ge-live-at-the-bbc-1980 mississippirecords/dark-was-the-night-cold-was-the-ground mroizo/rubber-ep mulatuastatke/new-york-addis-london-the-story-of-ethio-jazz-1965-1975-2
    nervio-vago/since-i-left-you-zomba-promo networkrecords/innovator-soundtrack-for-the-tenth-planet phewjapan/phew06-2 philipglass/philip-glass-glassworks philipglass/philip-glass-mishima-bobs-burgers-arrangement
    philipglass/philip-glass-satyagraha pragadigitals/dmitri-shostakovich-symphony-no-8-alexander-scriabin-le-po-me-de-l-extase
    pragadigitals/manuel-de-falla-el-amor-brujo-concierto-para-clave-y-5-instrumentos-canciones-populares-espa-olas-piezas-espa-olas-fantas-a-b-tica rustblade/profondo-rosso-deep-red-soundtrack sbtrkt/sbtrktmas
    scanner/mass-observation-expanded soundonpapereditions/i-am-sitting-in-a-room-archival-recordings-1969-2019 soundpressing/supergrass-rocket-science-split-aa-side-7 tajblues/the-essential-taj-mahal thewailingsouls/the-wailing-souls
    tresorberlin/dream-sequence-x trsrecords/ini-kamoze-hail-mi-idrin-2 vannier/jean-claude-vannier-et-son-orchestre-de-mandolines vprecordsphysical/under-mi-sleng-teng wewantsounds/brigitte-fontaine-est-folle-special-edition
    workshopdelyon/th-tre-de-la-ville-27-octobre-1983-george-lewis
    =sosuremusic/your-love =matsulimusic/witchdoctors-son =othermindsrecords/studies-for-player-piano =fleamarketlabel/the-wall =glitterboxrecordings/hallelujah-anyway
    =neverenoughrecords/yazoo-upstairs-at-erics =neverenoughrecords/japan-tin-drum =neverenoughrecords/tears-for-fears-songs-from-the-big-chair =neverenoughrecords/heaven-17-the-luxury-gap
    =neverenoughrecords/talking-heads-remain-in-light =neverenoughrecords/orchestral-manoeuvres-in-the-dark-architecture-morality =betweenthesand/s-rgio-godinho-os-sobreviventes =captbeefheart/trout-mask-replica`.split(/\s+/));
  const WORD = /(?:^|-)(live|ao-vivo|remix|remixes|remixed|re-mixed|reworks|remakes|dub|instrumentals?|companion|outtakes|mnesia|sheet-music|orkestral|revisited|sequel|best-of|demos|karaoke)(?=-|$)/g;
  const PART = /(?:^|-)(?:(?:pt|part|vol|volume)-(\d+|[ivx]+)(?=-|$)|(ii|iii|iv)$)/g, NUM = [[], ['1', 'i', 'one'], ['2', 'ii', 'two'], ['3', 'iii', 'three'], ['4', 'iv', 'four'], ['5', 'v', 'five'], ['6', 'vi', 'six'], ['7', 'vii', 'seven'], ['8', 'viii', 'eight'], ['9', 'ix', 'nine'], ['10', 'x', 'ten']];
  const HAN = { live: /現場|演唱會|音樂會|實況|ライ[ブヴ]/, remix: /混音|リミックス/, instrumental: /伴奏|演奏版/ };      // 中文、日文片名的同一個字
  const dash = s => '-' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, '-') + '-';
  // 這個網址是不是另一張
  function other(album, url) {
    let path = ''; try { path = (/\/(?:album|track)\/([^/]+)/.exec(new URL(url).pathname) || [])[1] || ''; } catch (e) { return false; }
    const at = host(url) + '/' + path, name = dash(album), words = name.split('-'); if (FINE.has(at)) return false;
    if (NOT.has('=' + at) || NOT.has(at) && flat(album) !== flat(path)) return true;
    for (const m of path.matchAll(WORD)) { const w = m[1].replace('re-mix', 'remix').replace(/^(remix|instrumental|rework|remake|demo).*/, '$1'); if (!name.replace('-re-mix', '-remix').includes('-' + w) && !(HAN[w === 'ao-vivo' ? 'live' : w] || /$^/).test(album)) return true; }
    for (const m of path.matchAll(PART)) { const n = NUM.find(a => a.includes(m[1] || m[2])); if (n && n[0] !== '1' && !n.some(x => words.includes(x))) return true; }      // 第一集不用管，常常就是原本那張
    return false;
  }
  let list = null;
  const load = () => list || (list = fetch('/data/bandcamp-ok.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => d.ok).catch(() => { list = null; return {}; }));
  async function check(artist, album, r) {
    if (!r || !r.bandcampUrl) return r || {};
    if (other(album, r.bandcampUrl)) return {};
    if (own(artist, r.bandcampUrl)) return r;
    const ok = (await load())[host(r.bandcampUrl)];
    return ok && ok.includes(key(artist, album)) ? r : {};
  }
  root.DipBandcamp = { check, own, other, host, key };
})(typeof window === 'undefined' ? globalThis : window);

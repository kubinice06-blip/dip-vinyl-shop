# 新增專輯固定上架公式

本文件是 dip vinyl **所有新卡片專輯的唯一完成定義**。任何新增、匯入、補卡池、擴充廠牌或把商品同步成卡片的工作，都必須走完整流程；只完成封面或 `seed_cards.json` 不算上架。

## 完成標準

每張專輯必須同時具備：

1. 正確且實際可讀的封面。
2. `classic`、`obscurity`、`accessibility` 三軸 1–5 整數與依公式算出的 `rarity`。
3. 一次頂點卡資格評估；不得因三軸高分自動升頂點。
4. 經資料查證的繁體中文固定簡介，預生成進 Worker KV，不把現場 AI 生成當完成品。
5. 經人工核對的固定試聽網址，或明確的 `unavailable`／`disabled` 狀態。
6. Spotify 連結查過、有結論（接好／查過沒有；額度用完可先上架、事後補，見 §5.8）。
7. `card_catalog`、簡介 KV、`album_overrides` 與 `seed_cards.json`／`apex_pool.json` 寫入完成並回讀一致。

任一項缺失就留在待處理批次，不得先上架。

## 單一批次 manifest

每批建立一份 scratch manifest，不提交研究中間檔。格式由 `scripts/verify-album-onboarding.mjs` 驗證：

```json
{
  "schemaVersion": 1,
  "batch": "2026-07-22-example",
  "albums": [{
    "artist": "Artist",
    "album": "Album",
    "identity": {
      "releaseType": "Album",
      "rgMbid": "00000000-0000-0000-0000-000000000000",
      "upc": "0000000000000",
      "aliasesChecked": true,
      "aliasReview": "已比對原文、羅馬拼音、譯名與不同 artist-credit"
    },
    "cover": {
      "url": "https://...",
      "source": "caa",
      "httpStatus": 200,
      "checkedAt": "2026-07-22T12:00:00Z"
    },
    "ratings": {
      "classic": 4,
      "obscurity": 5,
      "accessibility": 3,
      "listeners": 120,
      "source": "worker:/album-rating",
      "checkedAt": "2026-07-22T12:00:00Z"
    },
    "rarity": "epic",
    "apexAssessment": {
      "eligible": false,
      "tier": null,
      "reason": "尚未達到三種頂點卡的嚴格定義",
      "evidenceUrls": []
    },
    "description": {
      "text": "樂手以緊密的節奏組推動演奏，旋律線在克制與爆發之間展開。編曲保留充足空間，讓各聲部的音色與互動清楚浮現。作品重點落在動態控制、段落銜接與長時間累積出的張力。",
      "sourceUrls": ["https://...", "https://..."]
    },
    "spotify": {
      "status": "linked",
      "url": "https://open.spotify.com/album/0000000000000000000000",
      "via": "upc",
      "reviewed": true,
      "note": "演出者、年份、版權與卡片一致",
      "checkedAt": "2026-12-28T12:00:00Z"
    },
    "preview": {
      "status": "ready",
      "url": "https://...",
      "source": "youtube",
      "httpStatus": 200,
      "checkedAt": "2026-07-22T12:00:00Z"
    },
    "published": {
      "cardCatalog": true,
      "descriptionKv": true,
      "albumOverride": true,
      "seedCards": true,
      "apexPool": false
    }
  }]
}
```

`listeners` 查無時填 `null`。manifest 只保存完成判定與證據網址，不抄錄大段來源文字。

## 固定流程

### 0. 交接與範圍鎖定

- 先完成工作區 `AGENTS.md`／`CLAUDE.md` 的 fetch、status、memory 檢查。
- 明確列出本批目標、預計張數、曲風／廠牌範圍與精選或全收模式。
- 建立 manifest；後面所有步驟都更新同一份，不另外維護互相矛盾的清單。

### 0.5 藝人命名規則（2026-07-23 店主核定）

- **日籍藝人一律用日文漢字／假名本名**（山本剛トリオ、坂本龍一、細野晴臣、竹内まりや），不用羅馬拼音——但**官方藝名本身就是拉丁字者保留**（Ryoji Ikeda、Ken Ishii、rei harakami、Susumu Yokota、TOWA TEI、Mariah、Inoyama Land、Yellow Magic Orchestra）。判準：看該藝人的正式發行品掛名，不是看國籍。
- 韓籍藝人命名規則待店主定案（한글 vs 漢字），定案前維持現狀。
- **用非拉丁名上架時必須做兩件事**，否則卡片會從曲風流派抽牌池掉出去、簡介也查不到：
  1. 曲風標籤先用「串流平台認得的拼法」查好，寫進 KV `mapgenre3:<漢字名小寫>|<專輯名小寫>`；
  2. 簡介 KV 用 `desc4:` 前綴（CJK 鍵）。
- 三軸評分（Last.fm listeners）也要用串流拼法查，manifest 記錄實際查詢用名。

### 0.6 古典特例：一張唱片三個主角（2026-08-14 店主指定，2026-12-25 補齊）

作曲家、演奏家、這張錄音各有自己的欄位，故事也各放各的地方，不要混寫：

| 主角 | 放哪裡 | 故事寫在 |
| --- | --- | --- |
| 演奏者／指揮／樂團 | `artist` 欄 | 藝人介紹（§11） |
| 作曲家 | seed **第 8 欄**，盤名開頭也寫（`Beethoven: Symphony no. 9`） | 作曲家介紹（同一條藝人介紹產線；卡片上「作曲：」那行點進去看） |
| 這次錄音 | `album` 欄 | 專輯簡介（這次錄音怎麼來、跟別的版本差在哪；曲子背景最多一句） |

- 前台（2026-12-26 起）：古典卡的專輯頁、抽卡結果、專輯介紹小視窗都有「演出：」「作曲：」兩行，點開的小視窗標題寫
  「演出者介紹」或「作曲家介紹」。第 8 欄沒填就只剩一行沒標示的藝人名；作曲家本人掛名的標「作曲：」（`index.html` 的 `creditHtml`）。
- **`artist` 欄不放作曲家**，除非是本人演奏或指揮（Chávez、Philip Glass、坂本龍一）。本人掛名的不填第 8 欄。
  查不到是誰演的卡不上架。
- **第 8 欄必填**，用 `data/composers.txt` 的短名（`J.S. Bach`、`Shostakovich`）；兩位以上用 ` / ` 隔開，全部列出。
  真的列不完的合輯（一張十幾位）才留空。
- 新作曲家先在 `data/composers.txt` 加一行（短名｜全名｜中文名｜時期｜別名｜旗標），時期就是曲風樹第二層；
  沒有介紹的跟新藝人一起補（§11）。
- 改完跑 `node scripts/build-composers.mjs --write`（查漏填、寫法不一、作曲家誤掛藝人欄）和
  `node scripts/build-classical-works.mjs --write`（同一首曲子的不同版本會在卡片上互相連結，認盤名）。
- 同一個人用兩種名字（坂本龍一／Ryuichi Sakamoto）只留一種，照 §0.5。

### 0.7 古典三軸與 pearl 特例（2026-08-14 店主核定）

古典的一張卡＝**作品 × 演奏者 × 錄音版本**，而 Last.fm 聆聽紀錄幾乎全掛在作曲家名下，
`/album-rating` 對古典兩軸塌成常數（c-01 實測：冷門軸 23/27 回 5、經典軸 21/27 回 5）。
因此古典卡**不用 API 評分，一律錨點制人工評分**，三軸定義在**錄音層**：

- **經典＝這份錄音的樂史地位**（不是作品的）。5 分需可查證依據：Gramophone 名人堂、
  企鵝三星帶花、《唱片藝術》名曲名盤，或大廠傳奇再版系列（Great Recordings of the Century、
  DG The Originals、Decca Legends、Living Stereo／Living Presence）收錄。
  4＝該曲目公認主要版本之一或演奏者代表作；3＝有明確地位或特色；2＝合格非首選。
  **「發燒天碟正典」是與詮釋正典並列的有效依據**（2026-08-15 補，源於 Gibson 浮士德芭蕾漏收檢討）：
  TAS 榜、香港 CD 聖經、Analogue Productions／Classic Records 復刻目錄、首版黑膠市場行情。
  本店是黑膠行，錄音工藝與版位行情是顧客真實在乎的軸線——只靠詮釋正典選片，
  會系統性漏掉「演奏不進名單、聲音成為傳奇」的整類唱片。策展與缺漏稽核兩邊都要用這條反查。
- **冷門＝玩家撞見這份錄音的機率**（作品熱門度 × 演奏者知名度 × 版本流通度合成）。
  1＝入門合輯常客；2＝大眾曲目 × 大牌演奏者；3＝主流曲目的專門版本；
  4＝愛樂者領域（古樂專門廠牌、歷史錄音）；5＝收藏家／學術領域。
- **硬蕊＝入耳難度**，曲目為主、錄音狀態修正：1＝旋律直白；2＝主流曲目正常規模；
  3＝大部頭／宗教曲／全集、單一音色長時間；4＝晚期浪漫大編制、20 世紀不協和；
  5＝前衛／噪音／概念。修正：1950 前歷史錄音音質 +1（上限 5）、單張超過兩小時 +1。
- manifest 的 `ratings.source` 記 `manual:classical-rubric`；機器值仍可記錄於 manifest 供對照，
  但不得作為分數來源。
- **機器抽查（報警不評分）**：作曲家掛名的 `_listeners` 當合理性檢查——
  策展冷門 ≤2 但作品 listeners <1,000、或冷門 ≥4 但作品 listeners >50,000 且演奏者一線，
  拉清單人工複核。
- **pearl 特例**：古典不適用「listeners <300」門檻（演奏者掛名數字被系統性壓低一到三個數量級，
  c-01 有 21/27 張會誤中）。古典 pearl 與 hall／heresy 同款：**人工判定＋至少兩個證據網址**，
  證明錄音在專門圈以外近乎無人知曉且品質值得遺珠級。稀有度公式不變。

### 0.8 深掘線與非英語圈的冷門軸：錨點制（2026-09-02 店主核可校準）

`/album-rating` 的冷門軸是 **Last.fm listeners 的絕對分級**（由 525 對歷史配對反推，
邊界乾淨：<3,000＝5、<20,000＝4、<100,000＝3、<500,000＝2、其餘 1）。
這套分級對英語圈正典運作正常，但在兩種情況下會系統性失真，機制都是**「聽眾數量的是
流通，不是冷門」**：

1. **考古廠牌的再發會製造聽眾。** Numero／Light in the Attic 把一張私壓盤放上串流，
   它就有了幾萬個 listeners、掉到 2–3 分——而那次再發正是證明它值得收的證據。
   實例：池中 Otis G. Johnson、Junei、Starcrost、Calvin Keys、Rudolph Johnson、
   The Awakening 全部 `obscurity=2`，與正規大廠盤同分；soul 2,279 張只有 3 張 5 分。
2. **Last.fm 的聽眾分佈偏英語圈。** 鳳飛飛《掌聲響起》553 listeners、江蕙《酒後的心聲》303，
   絕對分級都是 5——那是台灣家家戶戶會唱的歌。西里爾、希臘文、阿拉伯文的批次同理。

因此 **`lineType=深掘` 的卡，以及掛名為非拉丁文字的廣度批，冷門軸一律錨點制人工評分**，
與 §0.7 古典同一個做法。定義沿用 §0.7：**冷門＝玩家撞見這份錄音的機率**，
但把「原盤流通」與「再發後流通」兩層分開看：

| 分 | 錨點 |
|---|---|
| **5** | 原盤私壓或極小廠、壓量或通路有據極小（約千張以下、或無商業通路），**且**沒有進入串流的授權再發（黑膠限量復刻不算進入串流） |
| **4** | 原盤如上，但已有一次以上授權考古再發進入串流——「被挖出來了，但仍是收藏家領域」 |
| **3** | 原盤有正規廠牌但當年商業失敗或發行有限；或該語言圈的一線作品在該圈以外幾乎無人知 |
| **2** | 正規廠牌正常流通、有國際發行或該語言圈的主流流通 |
| **1** | 入門名單常客 |

- 非英語圈的卡以**該語言圈**為尺度：鳳飛飛在華語圈是 1，不是 5。
- manifest 的 `ratings.source` 記 `manual:depth-rubric`（非拉丁文字廣度批記 `manual:regional-rubric`）；
  機器值仍記錄於 manifest 供對照，但不得作為分數來源。
- **機器抽查（報警不評分）**：人工 5 但 `_listeners` >20,000、或人工 ≤2 但 `_listeners` <3,000，
  拉清單複核。前者常是再發後的串流流量，後者常是 worker 查到別的實體。
- **pearl 門檻不變**：仍須 `obscurity=5` **且** listeners <300。錨點制可以把一張已有串流再發的
  私壓盤評成 4、把一張沒再發的評成 5，但 pearl 判的是「近乎無人聽過」這個絕對事實，
  再發進串流的碟不會是 pearl——這是設計，不是漏洞。
  （2026-11-04 店主修正：有串流再發不自動否決流亡，見 §3 流亡段的楊祖珺案。）
- 稀有度公式不變。
- **已在池中的深掘型卡**（上述六張與同類）可依此重評；工具 `batch-progress/recalibrate-obscurity.mjs`
  會從本機的 KV 快取列出候選與兩套分級的對照，**不自動寫回**，逐張人工定案。

#### 0.8.1 人工評分批的三軸錨點（2026-11-01 店主指正後補）

**店主（2026-11-01）**：「Yancy Körössy 那張怎麼可能都只有三顆星？你的判斷標準是不是已經失準了」
「後來補上的頻率缺口全部都要檢查」。

**成因**（三軸重評線 `batch-progress/rerate-20261101/` 查證）：情緒薄格 2,345 張經典度 3 佔 86%、
Spotify 補卡 81%、鐵幕爵士 88%（全池 42%）；情緒薄格冷門度 5 佔 43%。
1. 本節原本只替**冷門度**定錨點，**經典度沒有錨點**——工作階段遇到非英語圈或深掘盤就整批填 3
   （「該國爵士史代表盤，無國際正典地位 → 3」）。
2. **冷門度直接沿用 worker `/album-rating` 的 Last.fm 絕對分級**，沒有照本節校正（2,025 張是 worker 值）。
3. **硬蕊度方向搞反**（eb1）：當成「易聽度」打，自由爵士給 2、人聲與排簫給 4。

已重評 2,957 張並套用（經典度分布 1/2/3/4/5＝1/77/1608/1204/67），標準全文在
`batch-progress/rerate-20261101/RUBRIC.md`。**往後所有人工評分批（`manual:*-rubric`、主線人工修正）一律照下面三條**：

**經典度 classic＝這張錄音在它所屬場景（國家、語言圈、類型、廠牌）裡的地位，不是全球正典。**
非英語圈的里程碑可以拿 5，條件是有可查的依據。

| 分 | 錨點 | 依據例 |
|---|---|---|
| **5** | 該場景公認的里程碑／必聽盤：場景史一定會講到；有權威榜單、正典書目，或大廠／考古廠的正式再版系列 | 1001 Albums、Penguin Guide 皇冠或四星、AllMusic 5 星或 AMG Pick、RYM 該類型前段；該國權威榜（如匈牙利 Szabados《Az esküvő》）；Jazzman／Numero／LITA／MPS 再版系列 |
| **4** | 藝人公認的代表作，或場景裡的重要作品：評論共識是強作、常被推薦；重要獎項得獎或入圍 | 藝人生涯最受肯定的一兩張；場景回顧文章會列出的盤 |
| **3** | 有明確地位或特色，但不是代表作，或場景內評價中等 | 藝人中期佳作；場景二線的穩定作品 |
| **2** | 合格、非首選；評價平淡或混雜 | — |
| **1** | 評價差，或只有歷史意義 | — |

- **藝人自己的代表作至少 4**，除非評論共識明確認為那張平庸。
- **不得以「沒有國際正典地位」為由給 3。** 因「是某藝人／某場景代表作」而入選的批，分布應偏 3–4、少數 5，
  整批擠在 3 就是失準，要回頭查。
- 5 分要寫得出依據；寫不出就給 4（R2 主線把 Lil Peep《HELLBOY》、Bohren《Sunset Mission》5→4 即此理）。

**冷門度 obscurity：worker 值一律依本節（§0.8）錨點校正，不得直接沿用。**
Last.fm listeners 只當報警。補充三條口徑（重評線定案）：
- 國營唱片廠（Electrecord、Hungaroton、Supraphon、Muza、Melodiya、Amiga 等）在本國是主流通路，通常給 3；
  MPS／ECM／Blue Note 這類國際廠正規發行通常 2–3。
- 當代場景主力廠（Cryo Chamber、Cyclic Law、Miasmah、Touch、Room40、Kranky、Mego 等）首發即上串流＝3；
  極小廠／私壓、首刷限量但已上串流＝4；有正式串流再發的考古盤最多 4。

**冷門度下限（硬規則，2026-11-02 店主指正「但 Identification 很冷門吧？」後補）**：上面的「看原盤通路」
會反過頭給低（國營廠盤當成本國主流＝3、MPS 當成正規發行＝2–3）。冷門度的尺度是**我們的玩家撞見這份錄音的機率**，
不是它在原產國的流通量。錨點判完後，再用 Last.fm listeners 機械檢查一次，**只往上抬、不往下壓**：

| 條件 | 冷門度 |
|---|---|
| listeners < 1,000，且 manifest `preview.status`＝`ready`（有串流） | **至少 4** |
| listeners < 1,000，且 `preview.status` 不是 `ready`（串流上找不到） | **5** |
| listeners 1,000–4,999 | 至少 3 |
| listeners 缺值 | 照錨點判，不套下限 |

- **但書（數位版）**：試聽不是 `ready`，但確知該盤有 Spotify／Bandcamp 等正式數位版，在 `why`／`note` 寫明，給 4 不給 5。
- **例外（聽眾數疑似錯配）**：知名盤聽眾數極低，只因 Last.fm 上的盤名寫法不同、掛名拆散、同系列知名卷次
  （例：Horace Silver《Doin' the Thing》、Freddie Hubbard《Night of the Cookers》Vol.1／2、
  Ornette Coleman《Golden Circle》Vol.2、蕭亞軒《蕭亞軒》、陳奕迅《？》）、listeners＝0 是查詢漏抓（Azra、Riblja Čorba）
  ——**不套下限，照錨點判**（知名國際盤通常 3、該語言圈主流 2）。判準：已依錨點判為 ≤2 的正規／主流盤，
  下限卻要一口氣抬到 4–5，先當成錯配查。例外與理由寫進 `note`。
- 套用實例與名單：`batch-progress/rerate-20261102/`（`RUBRIC-ADDENDUM.md`、`apply.mjs` 的 `MISMATCH`、`REPORT.md`）。
  《Identification》L=113、試聽 ready → 冷門度 3→4。

**硬蕊度 accessibility＝入耳難度，5＝晦澀前衛，1＝旋律親切。不是好聽度。**

| 分 | 錨點 |
|---|---|
| **1** | 旋律直白、流行歌結構、柔和（Sade、Norah Jones） |
| **2** | 主流易聽，有一點門檻 |
| **3** | 需要投入：長篇、器樂即興、單一音色長時間 |
| **4** | 不協和、自由即興、噪音成分、無調（Albert Ayler） |
| **5** | 前衛、噪音、概念、極端（Cecil Taylor） |

- dark ambient／drone 通常 3–4；dub、soul、R&B 慢歌通常 1–2；自由爵士 4–5；主流 bop 2–3。
- **音量與躁度下限（2026-11-04 店主定案）**：硬蕊度＝入耳難度，**音量、失真、速度、嘶吼都算門檻**，不只看旋律。
  起因：blink-182 原本 1，店主「聽了很躁、很吵，應該要更高」，改 3。下限只在**整張大部分如此**時套；
  整張偏不插電、抒情或柔和的照舊評。只往上調到下限，已高於下限的不動。
  - 失真吉他為主的龐克、流行龐克、車庫搖滾、傳統／另類金屬、音牆型 shoegaze、噪音搖滾 → **至少 3**（blink-182 是 3 的錨點）。
  - hardcore、thrash、crust／d-beat、death、black、grind、powerviolence、sludge 這類極速／嘶吼／極重 → **至少 4**。
  - noise、harsh noise、極端反結構 → 5（照舊）。
  - **套下限前先確認兩件事（2027-01-01，店主點閃靈《失竊千年》）**：這張是不是不插電、民謠、清唱版（重的團也會出輕的專輯）；標籤是不是同名樂團掛錯的（Airbridge 是前衛搖滾，卻掛著重金屬）。下限看的是這張專輯的聲音，不是標籤。
  - 全池套用見 `batch-progress/rerate-20261104-loud/`。

**交件前自檢**：整批三軸分布印出來看——經典度 3 超過七成、冷門度 5 超過三成（非私壓專題）、
自由爵士／噪音的硬蕊度 ≤2 或 soul／dub ≥4，任一出現就是失準，回頭重評再上架。

### 1. 身分確認與去重先行

- 只收 MusicBrainz `primary-type=Album`；Single、EP 不進一般卡池。**例外一**：白名單曲風可依「曲風 release type 例外」章節收 EP／Single／DJ-mix。**例外二（2026-08-21 店主核定）**：**重要合輯／精選集全曲風開放**，依「重要合輯／精選集」章節走精選制舉證，不需逐張請店主裁定。
- 在打封面、評分與試聽 API 前，先對現有卡池與批次內做去重，節省流量。
- 除了 artist+album 完全相同，必須人工檢查：不同 artist-credit、團名尾綴、`Vol.`／`Volume`、重音符號、特殊符號、譯名，以及片假名／漢字／羅馬拼音等跨文字系統版本。
- 自我同名或極短名稱屬高風險；**release 身分必須嚴格核對**（`identity.selfTitledVerified=true`）。
  **2026-09-04 店主裁定放寬證據形式**：原規則要求「身分＋固定試聽都核對過」，等於把 Apple 有沒有
  這張碟當成收錄條件；沖繩マルフク的嘉手苅林昌《嘉手苅林昌》(1965) 資料完整、CAA 有封面，
  只因 Apple 三個 storefront 全空就被擋掉——**這種狀況就是要收錄**。
  改為：`selfTitledVerified=true` 必填，身分證據則 **ready 試聽 ／ `identity.rgMbid` ／ §1 人工身分舉證
  三者任一**即可。理由是這條規則要證明的是「配到的是哪一張碟」，release-group MBID 與 §1 的
  舉證負擔都已經把碟釘死，試聽只是其中一種證據、且對非英美發行系統性失效。

#### 外部識別：MBID 必填、UPC 盡力（2026-07-24 起新開批次適用）

卡片身分過去只有 `artist|album` 字串當主鍵、試聽單點依賴 Apple `collectionId`，字串誤配與同名不同碟（如 Aretha Franklin 有 1961／1986 兩張《Aretha》）風險高。新規則：

- **`identity.rgMbid` 必填（驗證器 error）**：MusicBrainz **release-group** MBID，是「當初指的是哪張碟」的穩定主鍵，對自我同名卡尤其關鍵。MusicBrainz 免認證，且封面解析鏈本來就會查 MB，順手記下最便宜。`1b-artist-discography.mjs` 已自動帶出；其他路徑用 `release-group/?query=artist:"…" AND releasegroup:"…"` 取最高分且 `primary-type=Album` 者。
- **`identity.upc` 盡力而為（驗證器 warning）**：release barcode（8–14 位數字）。UPC 是 **release** 層級，同一張專輯每個壓片版本各有條碼、老黑膠與地區盤常查無，故**不當硬門檻**；查得到就記、查不到留空即可，不因缺 UPC 擋上架。
- 生效日之前的批次不回溯檢查（驗證器依 `batch` 名稱開頭的日期判定）。
- 寫入時 MBID／UPC 一併進 Firestore `card_catalog`（`rgMbid`／`upc` 欄），不寫進 `apple-audio-*` runtime 地圖（那是前端執行時資料，塞識別碼只會增肥）。既有卡池的回補屬低優先背景工作，不阻擋新批次。

### 2. 精選與三軸

- 候選很多時先跑 `/album-rating` 排序，只替短名單解封面與試聽。
- 三軸一律使用同一套 `/album-rating` 基準；人工修正必須在 manifest 留下理由。
- `accessibility` 是硬蕊／入耳難度，5 最晦澀，不是好聽度。
- 稀有度公式：`classic + accessibility + (obscurity >= 5 ? 1 : 0)`；9 以上 legendary、8 epic、7 uncommon、6 rare、5 以下 common（2026-11-02 店主定案方案 A：原門檻 10/8/6/4 讓傳奇比頂點卡還少、低分卡太少，改成金字塔分布）。

### 3. 頂點卡資格評估

每張都要判斷，但預設是一般卡；**三軸 5 分或 legendary 都不等於頂點卡**。

**頂點＝該軸 7 星**（2026-11-02 店主：「不是五分就可以進 是要七分」）。頂點卡在前台和對戰裡那一軸是 7 星（王牌單軸 7），判定時要問「這一軸配不配得上 7 星」，也就是比 5 星錨點再高兩級。拿不準就判一般卡。各 tier 的 7 星錨點見 `batch-progress/audit-20261102/DISPATCH.md`。

- `hall` 殿堂：`classic=5` 只是最低門檻。要到 7 星：跨類型的史上正典，幾乎所有綜合歷代榜都收，非該類型樂迷也知道（OK Computer、Kind of Blue 級）；只是「該國或該類型第一名盤」通常是 5。
- `pearl` 流亡：必須 `obscurity=5`，且 Last.fm 累積 listeners 有效數值並低於目前門檻 300；「查無資料」不能當成 0。要到 7 星：壓量有據極小、從未正式再發或極小量重發，在收藏圈以聖杯著稱。
  - **有串流再發不自動否決流亡**（2026-11-04 店主，楊祖珺案）：listeners 遠低於門檻、且原版流通受限（禁售、回收、絕版多年）者可收。
- `heresy` 異端：必須 `accessibility=5`，且有可信資料支持其極端前衛、噪音或結構性難入耳，不以個人喜好判定。要到 7 星：被公認為史上最難入耳的錄音之一（harsh noise wall、Metal Machine Music、Merzbow 級）；一般的前衛自由爵士或噪音搖滾是 5。
  - **2026-11-04 店主放寬（「稍微放寬」）**：要有可信來源**描述出具體、持續整張的高強度聽感**就收，例如全程無調、沒有固定節拍、集體即興密度極高、回授／失真音牆、尖叫式吹奏、超長篇不間斷、極端音量；**不再要求樂評下「極端／刺耳」的結論，描述到位即可**。證據仍要 ≥2 個不同網域、至少 1 個可信樂評／專書／有引註維基／廠牌說明（Discogs 風格標籤、RYM、純零售文案不算描述）。
  - 仍不收：有清楚結構、聽得下去的前衛作品；spiritual／modal 爵士；一般碾核、技術死亡金屬；只有局部段落激烈的盤。
  - 同一級一位藝人只收一張（跨級可以）；同一藝人在卡池有不同寫法的（例：`Les Rallizes Dénudés` 與 `裸のラリーズ`）算同一位。
- 三種 tier 互斥。符合候選資格時，manifest 至少放兩個證據網址；實際寫入 `apex_pool.json` 前仍需本批任務明確採用頂點卡，否則可先作一般卡上架。

### 4. 封面

- 依 Bandcamp → Spotify → Cover Art Archive／release-group 再版補救 → **Discogs** 解析。
- 封面必須核對藝人、專輯與版本，並實際 GET 得到 HTTP 2xx／3xx。
- iTunes 模糊搜尋不可作封面來源；抓不到可靠封面就停止該筆。
- **例外：人工身分卡的 `coverSourceHint: "apple-verified-collection"`**（2026-09-02，c-64 增列）。
  §1 的人工身分卡沒有 release-group MBID，**CAA 這條路在定義上就走不通**（CAA 以 RG MBID 為鍵），
  Bandcamp 與 Spotify 對 1960–70 年代的東南亞錄音帶也幾乎全空。
  這種卡可用**人工核對過的 Apple 專輯頁**當封面來源，但要件有二，缺一不可：
  1. **記下確切的 `collectionId`**（不是搜尋字串）——這樣本機可以直接 lookup 覆核；
  2. `manualEvidenceUrls` 裡要有**那一頁的 HTTPS 網址**。
  **這與被禁的「iTunes 模糊搜尋」是兩件事**：禁的是拿搜尋結果的第一筆當封面
  （c-52 實測 12 個命中有 5 個可證明是錯的），允許的是人工開過、確認過藝人／盤名／版本的
  那一個具體條目。**沒有 collectionId 就退回「抓不到可靠封面」，停止該筆。**
  **2026-09-10 店主核定放寬適用範圍**：這條例外原本只給 §1 人工身分卡，現在**釘住 MBID 的卡
  也適用**。理由是 CAA 沒有那張碟與「這張卡有沒有 MBID」是兩件獨立的事——c-104 有 14 張、
  c-108 有 6 張都釘得住 release-group 卻 CAA 全空，卡在一條與它們無關的限制上。
  要件不變（確切 `collectionId` ＋ 那一頁的 HTTPS 網址），因為要件擋的是模糊搜尋，不是身分路線。

- **來源四：`discogs`（2026-09-10 店主核定增列）。**
  CAA 對私壓、小廠與非英美發行的覆蓋率低（c-79 只有 48%、c-82 47%、c-114 40 張裡 39 張要掃圖），
  Discogs 則是**版本級**資料庫，卡上既有的 MBID、目錄號、年份、廠牌可以直接拿來釘同一張壓片。
  **這與被禁的「iTunes 模糊搜尋」不同的地方也在這裡**：禁的是拿標題相似度當證據，
  Discogs 走的是版本欄位比對。要件三項，缺一不可：
  1. **記下確切的 `cover.discogsReleaseId`**（release 層級的數字 id，不是 master、不是搜尋字串）；
  2. **目錄號／年份／廠牌至少對上兩項**，只有藝人與盤名相符不算數；
  3. **逐張登錄 `data/discogs-cover-registry.json`**——驗證器會檢查，沒登錄的 id 直接 error。
     名單是店主核可這條來源時的附帶條件（「要註記、建立名單、日後能做管理」），
     每筆記藝人、盤名、批次、release id 與網址、比對到的欄位、抓取日期、人工核對狀態。
     `node scripts/render-discogs-registry.mjs` 產出可讀版 `data/DISCOGS-COVERS.md`。
  **圖片沿用 Discogs 圖床網址**（與 CAA／Apple／Spotify 現行做法一致），但那些網址帶簽名、
  可能失效，且 Discogs 條款對圖片另有限制；名單留下 release id 就是為了日後能整批重抓或改自存。
  非 CAA 來源照舊**逐張看圖核對**——歷史上封面誤配全部出自模糊比對層。

### 5. 固定簡介

- **頂點卡（hall／heresy／pearl）改照 `desc-tools/prompts/apex-desc-base.md`（2026-11-04 店主定案）**：第一句講地位或「這是什麼」、具體寫怎麼做出來與聽起來怎樣、平實不修辭、評價詞要有具名出處（出處只記在研究稿，不寫進簡介）、200–280 字；研究層必須找樂評、訪談或專文。下面各條與該檔衝突時，頂點卡以該檔為準。
- **一般卡（沒有 tier）改照 `desc-tools/prompts/general-desc-base.md`（2026-11-17 店主定案）**：開頭照舊用鉤子，但鉤子材料限故事／概念／聲音／地位，不准拿軌序、曲長、盤號這類冷知識；研究要查到「這是什麼／故事或概念／聽起來怎樣」三塊，MusicBrainz／Discogs 只用來確認身分，不當內容主體；軌序、曲長、盤號、封套印刷一律不寫；180–240 字。下面各條與該檔衝突時，一般卡以該檔為準。
- 每張先查資料再寫，至少兩個可追溯網址；優先廠牌／藝人官網、liner notes、MusicBrainz／Discogs，並以可靠樂評或資料庫交叉確認。
- 繁體中文、80–280 字（2026-07-24 店主核定，經十張試寫實測）；交代藝人／背景、聲音做法與真正值得注意的曲目、合作者或地位。**280 是上限不是目標**：名盤查證充足自然寫得豐富，資料稀薄的卡寧可簡短也不要寫未查證的字句。
- **敘事重心依專輯性質選擇（2026-08-22 店主核定）**：不必每張都以故事／軼事為主軸。若這張專輯的重點是**音樂性本身**（聲響設計、編曲、演奏、製作手法、曲式），就以音樂描述作為簡介主體，不必硬找背景故事湊敘事；反之故事性強的專輯照舊以脈絡為主。兩種寫法的查證與來源要求相同。超過 280 字仍允許，但必須經人工審核確認每句都有實質資訊、無冗贅字詞，並在 manifest 的 `description.lengthReviewed` 標記 `true`；未標記者驗證器照上限擋下。
- 曲風用語房規（依既有 5810 張簡介語料統計）：**大類曲風用中文**（放克、靈魂樂、爵士、嘻哈、電子），**次類型用英文**（hard-bop、modal jazz、neo soul、boogie、P-Funk、techno）。
- 不確定的事實不寫；資料不足就暫停該筆，不用流暢文字掩蓋空白。
- 禁止「融合多種元素」「層次豐富」「獨樹一格」「具有代表性」「傑作」「必聽」「里程碑」等空泛或過度宣稱用語；不要以「這張專輯」開頭。
- Codex 與 Claude 都以同一份規格、來源證據和驗證器為品質基準。模型名稱不是驗收標準。
- 產出先通過本文件的 prepare gate 與人工事實抽驗，再以 `dip-vinyl-worker/scripts/desc-gen/from_onboarding_manifest.mjs` 轉成 `desc2:`／`desc4:` KV bulk；線上 `/album-desc` 必須回相同文字且 `X-Cache` 為 `KV-HIT` 或 `CURATED`。既有大批次的 `validate.mjs` 可作額外格式複驗。

### 5.5 曲風 release type 例外（白名單制）

某些曲風的核心經典不是正規專輯（電子樂的 12 吋單曲、EP 與 DJ mix 文化）。對這些曲風開放非 Album 收錄，但採**白名單＋精選制**，不是通則：

- **白名單目前有三項**：
  - `electronic`（2026-07-22 店主核定）——12 吋單曲、EP 與 DJ mix 文化。
  - `hardcore-7inch`（2026-09-08 店主核定）——1980–90 年代 hardcore／punk 的
    **7 吋 EP、split 與 demo 卡帶**：這條線的核心實體有一半不是長篇，
    Revelation、Blackout!、Wreck-Age、Victory、Bridge Nine 這些廠牌的目錄
    大量以 7 吋為單位發行，樂團往往到解散都沒出過 LP。
    **c-120 實測：不開這個白名單會讓 99 個 release-group、33 支團收不進來，
    其中 9 支團一張都收不到**（Chain of Strength、Inside Out、Raw Deal、Krakdown、
    Outburst、The Icemen、Life's Blood、Straight Ahead、Side by Side）。
    這與 `electronic` 是同一個形狀：**MB 的建檔慣例與該樂種的發行實況不符**。
  - `asia-mini-album`（2026-08-23 增列）——日本的**ミニアルバム**與韓國的**正規 EP**：
    MusicBrainz 依曲數把它們標成 `EP`，但在母國市場它們是該藝人被當成專輯發行、
    宣傳與評論的作品（例：YOASOBI《THE BOOK》、カヒミ・カリィ《MY FIRST KARIE》、
    NewJeans《Get Up》、DEAN《130 mood : TRBL》）。這是 MB 的建檔慣例與市場實況不符，
    不是收錄次要作品，因此開放；`releaseType` 照 MB 實填 `EP`。
- 名單以外的曲風偵測到同類文化時，須經店主指定才可把該曲風 id 加入
  `scripts/verify-album-onboarding.mjs` 的 `EXCEPTION_GENRES`，不得自行擴大。
- 開放的 release type：`EP`、`Single`（12 吋文化）、`DJ-mix`（限 DJ-Kicks、fabric、Global Underground 等公認系列的里程碑輯）。Compilation 不走本節白名單，改依 §5.6 全曲風開放。
- manifest 的 `identity` 需多填三個欄位，驗證器會強制檢查：

  ```json
  "identity": {
    "releaseType": "Single",
    "genreException": "electronic",   // 或 "hardcore-7inch"、"asia-mini-album"
    "exceptionReason": "Detroit techno 起源核心 12 吋，無正規專輯版本",
    "exceptionEvidenceUrls": ["https://...", "https://..."],
    "aliasesChecked": true,
    "aliasReview": "..."
  }
  ```

- **精選制門檻**：`exceptionEvidenceUrls` 至少兩個可追溯網址，證明歷史地位（樂評、資料庫條目、廠牌沿革）。例外卡不做廠牌全收，逐張判定。
- 其餘流程（封面、三軸、頂點評估、固定簡介、固定試聽、published gate）與正規專輯完全相同，不因例外身分放寬。

### 5.6 重要合輯／精選集（2026-08-21 店主核定，全曲風開放）

背景：許多曲風的核心正典本來就是合輯形態——戰前藍調與早期錄音只以合輯流通
（Robert Johnson《King of the Delta Blues Singers》、Chess 時期單曲藝人的精選）、
Éthiopiques 這類廠牌考古系列、各地傳統音樂的田野錄音選。過去 Compilation 一律退回
請店主裁定，2026-08-21 店主核定改為**通則開放，不需逐張裁定**，但採精選制：

- 收錄標準是「**重要**」：該合輯本身是公認的正典入口或該藝人／該樂種的代表性文獻
  （樂評史地位、名廠系列、唯一可得的錄音形態）。單純的廠牌促銷拼盤、氾濫的
  greatest-hits 重複包裝不收；同一藝人同一批錄音的多種合輯只挑最權威的一種。
- manifest 寫法：`identity.releaseType: "Compilation"`，**不需** `genreException`（全曲風適用），
  但必須帶 `exceptionReason`（≥12 字，說明歷史重要性）與 `exceptionEvidenceUrls`
  （≥2 個 HTTPS 證據網址）。驗證器已於同日更新強制檢查。
- MB `primary-type` 為 Album 但 secondary-type 含 Compilation 者，照一般 Album 寫法即可；
  本節針對 `primary-type=Compilation`（或 MB 判為合輯而先前被擋）的條目。
- 其餘流程（封面、三軸、頂點評估、固定簡介、固定試聽、published gate）與正規專輯完全相同。

### 5.8 Spotify 連結（2026-12-28 店主指示：「要 加進新增專輯的固定流程」）

起因：這一步原本沒有，12-26 上架約 550 張，464 張的 Spotify 按鈕是灰的。

manifest 寫好、**選試聽曲之前**跑（§6 選最紅那首要靠 Spotify 連結）。`spotify` 欄由腳本填，不要手寫：

```bash
node scripts/spotify-link.mjs <manifest.json>                    # 找；一次最多 8 分鐘，沒查完就重跑
node scripts/spotify-link.mjs <manifest.json> --show             # 看待審的：版權、演出者、曲目、卡片簡介
node scripts/spotify-link.mjs <manifest.json> --decide=裁定.json  # [{"n":3,"id":"專輯 id"｜"none"｜"retry","why":"理由"}]
node scripts/spotify-link.mjs <manifest.json> --write            # 寫 KV；在 §8 第 2 步，寫 seed 之前
```

- **自動收的條件**：盤名與歌手完全相同，而且沒有疑點（合輯、單曲、年份不對、同名短名等）。其他都進人工審。
- **古典一律人工審**：要是卡片那一次錄音。看版權的 ℗ 年份與廠牌、每軌演出者、曲目。同曲重錄、只有第一集、現場盤、混音盤都不收；
  盒裝或二合一有完整收進那張、錄音也相同的可以收。
- 候選都不對：確定沒有就 `none`，想再找別的就 `retry`（退掉的不會再出現）。自己找到的 id 也可以直接填。
- `preview.appleCollectionName` 要填：Spotify 用的是唱片公司的正式盤名，古典還常把作曲家掛成歌手，用卡片盤名多半搜不到。
- **查過沒有的也會寫 KV**，後端才不會在有人看卡時自己再搜一次、配錯。
- **額度**：跟正式站共用，一天約 1,000 次；上架加補缺口合計一天別超過 600 次。一張約 1～3 次，`--budget` 預設 300。
  用完的卡標 `deferred`，不擋上架，隔天用同一個指令補查，再 `--write`。
- 結論存在 `batch-progress/spotify-links/<批>.json`，**要跟著提交**。每次開新批次前先跑 `node scripts/spotify-link.mjs --pending`，把前面沒收尾的補完。
- 走 `onboard-wave.sh` 的：先 `PREP_ONLY=1` 建 manifest，跑完上面的找與審，再正式跑；寫回結論和寫 KV 它會自己做。
- 少套件時，腳本會印出安裝指令。

### 6. 固定試聽

- 優先 Apple 可直接播放的預覽音檔；其次 YouTube Music 官方 Album playlist；再其次經人工核對的完整專輯影片。
- **試聽一律播該盤的主打／最紅那首（2026-11-05、12-25 店主：「最好都是播放專輯主打歌以及最紅的播放次數最高的那首」）**：不取第一軌。
  manifest 的 Apple ready 條目寫好（`storefront`＋`appleCollectionId`）後、`--write-preview` 之前，跑
  `node scripts/popular-preview.mjs manifest <manifest.json>`，它會在同一 collectionId、同一商店內換歌，
  並寫 `preview.trackName`／`preview.popularity`（來源）。順序：Spotify 藝人目前熱門前 5 首裡屬於這張、播放次數最高的
  （manifest 要有 `open.spotify.com/album/…` 連結才查得到）→ Deezer rank＋Apple 星號＋標題曲＋介紹提到的歌合併評分 → 星號 → 標題曲。
  訪談、解說不播；現場／demo／附贈曲只在整張都是那種錄音時才播。Apple 30 秒片段的起點由 Apple 決定，前台改不了。
  規則與準確度見 `batch-progress/preview-lead-20261225/rulings.md`。
- 必須同時核對藝人、專輯、版本，並實際確認網址 HTTP 2xx／3xx。
- **版本核對必須包含 Apple 的 `collectionExplicitness`（2026-08-23 增列）**：同一張碟在 Apple
  常有**同名、同曲數、曲序也一致**的雙胞胎條目，一筆 `explicit`、一筆 `cleaned`（消音淨化版），
  只看專輯名、曲名與曲數**分不出來**。淨化版屬不同版本，一律優先取 `explicit`；
  若整份目錄確實只有淨化版，可收但要在備註寫明。`notExplicit` 是「本來就無不雅內容」，不是問題。
  嘻哈與部分 R&B 受影響最深（線上嘻哈卡實測 1,062 張中 273 張配到淨化版，
  搖滾批 217 張則為 0），見 `audits/cleaned-previews-hiphop.md`。
- **兩條等價寫入路徑，擇一即可**（2026-07-22 店主確認靜態路徑為預設，不需後台人工操作）：
  1. **靜態路徑（預設）**：ready → 寫進 `data/apple-audio-map-v1.json` 並重建 `data/apple-audio-runtime-v1.json`（鍵＝`appleAudioKey` 正規化，值＝`[storefront, collectionId, previewUrl]`，僅限 Apple .m4a 直連）；unavailable／disabled → 追加進 `card-preview-status.js`。git push 即生效。
  2. **後台路徑**：經 admin.html 批次工具寫 `album_overrides.previewUrl`／`previewStatus`。
  3. **YouTube 靜態索引（2026-12-23 起；店主：「確保所有專輯都能試聽 可以掛上yt音樂連結（照之前的方式 避免掛到live版之類的）」）**：
     Apple 確定沒有的卡，寫進 `data/youtube-preview-runtime-v1.json`（鍵同 `appleAudioKey`，值＝`[OLAK 專輯清單 ID, 最紅那首影片 ID, 秒數, 曲名]`；
     整張專輯影片第 1 欄留空），並把 `card-preview-status.js` 那張卡標 `"youtube"`。
     來源＝正式站 Worker `/yt-music-link`（官方 Album playlist 優先、≥20 分鐘 Full Album 影片其次；最紅那首＝YouTube Data API 依觀看數），
     再經 `batch-progress/media-gaps-20261223/yt-classify.mjs` 本機複驗（自我同名、精選／現場／重錄字樣、二合一、類型、年份、
     最紅那首是否在 Spotify 那張的曲目裡）分成直接收／直接退／送審，送審走 judge＋反方兩審。古典卡、固定連結標題對不上的、三盲鼠一律送審；
     審核結論綁定當時審的那個 YouTube 來源，來源換了就重審。建置：`yt-build.mjs`（也會同步狀態檔；轉成 `"youtube"` 前的原狀態記在
     `yt-status-prev.json`，退回時照原樣還原）。**YouTube 索引不收 Apple 有的卡**（播放器的 Apple 索引若一時沒載完，才不會先播到 YouTube）。
     播放器：Apple 索引優先；沒有才播這份索引的「最紅那首 30 秒」（iframe；桌機有淡入淡出，**iPhone 上 iframe 音量控不了、沒有淡入淡出**，
     且每次造訪第一次要點一下解鎖，代碼 Y2）。對戰／Roguelike（`itunes-only`）照舊不播 YouTube，`"youtube"` 狀態的卡在那兩頁跳過。
     Apple 之後配上的卡，`pv-apply` 會自動把它從 YouTube 索引拿掉、`"youtube"` 狀態行也拿掉（Apple 優先）。
     改藝人名時 YouTube 索引的鍵也要跟著改：`inventory.mjs` → `yt-resolve.mjs --only=<新名>` → `yt-build.mjs`（索引鍵出自解析列，只重跑 yt-build 改不了名）。
     三盲鼠等店主 `disabled` 的卡轉成 `"youtube"` 後，原值留在 `yt-status-prev.json`，Apple 管線（gapset、pv-apply）照它把這些卡仍當 disabled。
- **主站試聽改過（Apple 或 YouTube 索引）就跑一次 `node game-lab/tools/bake-cards.mjs --previews-only`**，有換到就把 `game-lab/index.html` 的 `?v=` 加一：遊戲的試聽是另外烘好的，不會自己跟上（2027-01-01《Fan-Tas-Tic, Volume 1》）。
- 驗證器兩條都認：`album_overrides` 有文件就比對文件，否則回讀靜態地圖／狀態檔（`"youtube"` 視同已處理 unavailable／disabled）。
- 查過但無可靠來源：`previewStatus=unavailable`，不留 URL。
- 明確不提供試聽：`previewStatus=disabled`，不留 URL。
- 不可為了提高命中率接受疑似配對。以上三種狀態都代表前端 `fixedOnly`，不得再即時搜尋 provider
  （`"youtube"` 也一樣：播放器只讀 YouTube 靜態索引，不即時搜尋 Apple／YouTube）。

### 7. Prepare gate

在任何正式寫入前執行：

```bash
node scripts/verify-album-onboarding.mjs <manifest.json>
```

必須 0 error。警告項需人工看過並在 `identity.aliasReview` 留下結論。

### 8. 寫入與上架順序

跨 Firestore、KV 與 Git 無法做單一 transaction，因此依下列順序把曝光風險降到最低：

1. `card_catalog`：封面、三軸、rarity，使用 update mask，保留其他欄位。
2. Worker KV：固定簡介。先轉檔，再用既有 namespace bulk import：

   ```bash
   node ../dip-vinyl-worker/scripts/desc-gen/from_onboarding_manifest.mjs <manifest.json> <kv-bulk.json>
   npx -y wrangler@4 kv bulk put <kv-bulk.json> --namespace-id 5f65e74b17d644b68a3f542b08a5c105 --remote
   ```

   接著寫 Spotify 連結：`node scripts/spotify-link.mjs <manifest.json> --write`（§5.8）。KV 已有不同連結時它會停下來，看過確定才加 `--overwrite`。

3. `album_overrides`：固定試聽／負面狀態，以及經明確採用的頂點 tier。
4. 回讀上述三處，確認內容與 manifest 一致。
5. **最後**才追加 `seed_cards.json`；若本次明確採用頂點卡則改寫 `apex_pool.json`。這一步是上架開關。
6. 追加後執行 `node scripts/build-seed-genres.mjs` 補曲風欄：`seed_cards.json` 每列第 6 欄、`apex_pool.json` 每列第 3 欄為音樂地圖曲風 id 陣列（首頁「類型挑片」直接抽本地卡池，靠這欄過濾；缺欄的卡抽不到）。腳本只補缺欄的列，可重複執行。

不要先推 seed 再補其他資料。

### 9. Published gate

將 `published` 狀態補齊後執行：

```bash
node scripts/verify-album-onboarding.mjs <manifest.json> --published
```

此模式會驗 seed／apex membership、Firestore `card_catalog`、`album_overrides`、固定簡介快取、KV 的 Spotify 連結（寫完隔 90 秒再驗），以及封面／試聽網址的實際 HTTP 狀態。全部通過才可 commit／push。

### 10. 收尾

- 更新 `PROJECT_MEMORY.md` 最上方紀錄批次數量、頂點判定、固定試聽分布與驗證結果。
- 提交前再 fetch；只暫存本次檔案，直接 push `main`。
- 回報「候選／排除／一般卡／頂點候選／ready／unavailable／disabled／Spotify 接好・沒有・待補」數量，不用模糊的「大約完成」。

### 10.5 頻率光譜的小表（2026-12-23 起）

頻率光譜（`dip-tune-fly.js`）的封面縮圖、那句介紹、歌名來自 `batch-progress/tune-lab/fly-record.json`／`fly-songs.json`，
部署時切成小檔；**試聽網址與三軸座標不用管**，部署時直接讀正式資料。新卡不在紀錄檔裡不會壞（星圖會自己去查封面、那句留白），
但**改過封面或介紹的卡**，星圖上的縮圖與那句會停在舊的。上架或改完一批後照 `batch-progress/tune-lab/fly-record.mjs` 開頭的步驟重跑
（只讀 Firestore／KV，不寫），小批可以攢著一起跑。

### 10.6 唱片櫃的串流直連與書背顏色（2027-01-02 起）

上架或補完串流連結之後，跑 `node scripts/export-stream-links.mjs`，再跑 `node scripts/build-cover-tones.mjs`（都只讀 KV，合計約一分鐘），
把 `data/spotify-ids.json`、`data/bandcamp-links.json`、`data/cover-tones.json` 跟這一批一起提交，唱片櫃的「去聽」才會直接開到那張專輯、書背才有自己的顏色。
沒跑也不會壞：那幾張的「去聽」會變成搜尋，書背用原本的土黃；小批可以攢著一起跑。

Apple 一律連台灣商店：試聽索引（`data/apple-audio-runtime-v1.json`）更新之後，跑 `node scripts/build-apple-tw.mjs`，問台灣有沒有這幾張，把 `data/apple-tw.json` 一起提交。
不用金鑰，只查沒查過的編號，平常一分鐘內；沒跑的話，從外國商店對到的那幾張先變成搜尋。

Bandcamp 開到現場版、混音版、續集的不收（`dip-bandcamp.js` 的 `other`，探索頁跟唱片櫃同一條規則）。新上架的若被誤擋或漏擋，在那支檔案開頭的兩份名單各加一行。

把卡移出卡池時，`data/pool-removed.json` 與 `data/pool-removed-rows.json`（原本在 `seed_cards.json` 的那一列，整列搬過去）兩個檔都要加：收過那張的人，唱片櫃裡的年份、曲風、去聽都從這裡來。少一邊，`scripts/shelf-data.test.mjs` 會不過。

### 11. 藝人介紹（2026-10-13 店主指示：新增專輯要同時新增藝人介紹）

1. 列出本批卡的藝人鍵（卡池藝人欄 NFC → trim → 小寫），扣掉 `data/artist-intros/*.json` 已有的、
   `desc-tools/batches/artist/progress.json` 未上架批次已排隊的，以及 `aliases.json` 的別名鍵。
2. 剩下的補進 `batch-progress/artist-intro/roster-*.json`（`tier` D、`mainGenre`、`script`、`cards`、
   `sampleAlbums`、`addedBy: <批名>`），在 progress.json 追加一批 `ar-d-xxx`（`state: cut`，40 位一批，
   `note` 寫明來自哪批專輯）。
3. 照 `.claude/skills/dip-artist-intro/SKILL.md` 跑：萃取 → 維基預抓 → 補洞 4 組 → 寫作 2 組 → `qa-artist.mjs` →
   主線逐位審 → alias → issues → `scripts/build-artist-intros.mjs`。
4. 素材不足 thin 門檻的照該線規則 `skipped`，不硬寫。藝人介紹線不改卡池與專輯簡介。
5. 古典批次另外檢查 `data/composers.txt` 新加的作曲家（用全名查），沒有介紹的一起排進同一批。

7. 接著執行 `node scripts/build-genre-tree.mjs --write` 更新曲風樹與卡片歸屬；搖滾批次先跑 `node scripts/build-asia-country-map.mjs`，
   把「待裁定」的亞洲藝人國別手寫進 `rock-asia-country-map.json`（日亞搖滾第三層靠它），再 `--write`；樹寫完再跑 `node scripts/build-draw-covers.mjs --pull --write` 更新抽卡動畫的分類封面池（`draw-covers/`）
   （`genre-tree.json`／`card-subgenres.json`，類型挑片 v2 的第二／三層靠它）。
   子類型由 Last.fm 標籤推導、不必人工填欄位；新卡若標籤還沒進 KV，
   會先靠「同藝人傳播」落位，之後重跑即可補上。
   ⚠ 兩份人工資料要一起維護：標籤推不出來的藝人寫進 `genre-artist-map.json`
   （`{大類:{藝人:節點}}`，只在標籤落空時生效）；**新上架的台灣流行卡要把藝人加進
   `tw-pop-artists.json`**，否則會留在「華語流行」而不是「台灣流行」——
   c-pop 這個標籤分不出台港中星馬，只能靠出產地名單切。

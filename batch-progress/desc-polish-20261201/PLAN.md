# 一般卡簡介輕修（desc-polish-20261201，批名 pl-NNN）

> **2026-12-24 重查**：店主看不懂《Quique》的簡介，整條線重讀，3,530 張只有 32 張合格。1,950 張已白話改寫，1,548 張要上網補資料。見 `batch-progress/desc-plain-20261224/`。

> ## ✅ 全線收尾（2026-12-01，p10 寫）
> - **71 批全部上線：3530／3530 張**（retriage polish 級全數），s1～s3、p4～p10 共十個工作階段。
> - **KV**：每批只寫有改動的卡，desc2 一律寫、原有 desc4 或 CJK 卡同步 desc4；每批逐字回讀一致、`front-check` 前台全數吻合。
> - **主線審稿共改 426 處**（各批明細見下方分批表與 `rulings.md`）；高峰在 pl-032（補盤名 29 處）→ pl-034 起派工詞加「第二句必有《》」後歸零。
> - **CURATED 覆蓋 0**：沒有任何一張被前台 CURATED_DESCS 蓋住。
> - **待店主處理**：無。留給本機判斷（不動 seed）：疑似重複卡 Anna Thorvaldsdottir／Anna Þorvaldsdóttir《Aerial》（pl-005）、OMD／Orchestral Manoeuvres in the Dark《Architecture & Morality》《Dazzle Ships》（pl-029）；Snapline《Party Is Over, Pornostar》（pl-034）建議改判 rewrite 走研究重寫。

11-18 重判（`batch-progress/desc-retriage-20261118/`）把 rewrite 級 13711 張分成 severe 51／rewrite 9874／**polish 3530**／keep 256。
polish＝這是什麼、故事或概念、聲音**都有**，只有形式問題（做作修辭、設問加「不只…而是…」、超過 240 字、可刪雜項如發行日到日／錄音室名／銷量榜位、第二句沒講是什麼唱片、主體偏到廠牌）。
本線**不上網、不做研究**，只刪改現行句子。規則以 `desc-tools/prompts/general-desc-base.md` 為準（開頭鉤子、以專輯為主）；語氣與審稿四問照 `apex-desc-base.md`；鉤子形式照 `hook-base.md`「對每張」第 2 點。

## 範圍

`retriage.json` grade=polish 的 3530 張（建線時全部仍在 seed、皆無 tier）。切 **71 批 × 50 張**（pl-071 30 張），順序：
CJK 且經典度≥4（110）→ 經典度≥4（1983）→ CJK 且經典度≤3（95）→ 其餘（1342）；層內依藝人、年份排，同藝人同批。
分批 key 在 `batches.json`（`tools/pl.mjs cut` 產生，**不要重切**）。

## 每一批（50 張）

工具 `tools/pl.mjs`（repo 根執行），審稿套用 `tools/apply-review.mjs`，前台比對 `tools/front-check.mjs`。

1. **卡單**：`node batch-progress/desc-polish-20261201/tools/pl.mjs cards pl-XXX` → `desc-tools/batches/cards/pl-XXX-cards.json`
   （現行簡介直接從 KV bulk get，desc2 ?? desc4；附 retriage 的 codes 與 why）。需 `node scripts/kv-token-check.mjs` exit 0。
2. **寫作層**：2 支 Opus 子代理各 25 張（第 1–25、26–50 張），派工詞 `prompt-writer.md`（`---` 以下整段，代入 `{BATCH}`／`{FROM}`／`{TO}`／`{N}`／`{EXTRA}`）。
   輸出 `desc-tools/batches/output/pl-XXX-out-{1,2}.json`；每 5 張落檔、已有內容接續。**同時最多兩批在飛**（4 支）。
3. **機器 QA**：`pl.mjs qa pl-XXX`——字數（180–240；原稿就短的可維持）、簡體、半形標點、曲長／軌序／盤號、發行日到日、「不只…而是」、正文設問、
   鉤子（加權 ≤50、禁詞、雜項字眼）、**同批前四字互異**、**新詞／數字不在舊稿**（擋新增事實）；括號內是軟提示，主線判斷。最後跑 fix-spacing。
4. **主線逐張審**（不派子代理）：`pl.mjs diff pl-XXX` 對照舊新稿，查鉤子材料（故事／概念／聲音／地位）、第二句是什麼、前四字互異、無雜項、以專輯為主、
   **沒有新增事實**、刪改後意思沒走樣。改動寫成 `review-pl-XXX.json`（`[{key, old, new, why}]`），`apply-review.mjs pl-XXX review-pl-XXX.json` 套用後重跑 qa；
   摘要逐條寫進 `rulings.md` 該批段落。寫作層標 `flag` 的卡主線決定改或維持舊稿（維持就把 desc 改回 currentDesc 或刪列）。
5. **上線**：`pl.mjs before` → `pl.mjs bulk` → `npx -y wrangler@4 kv bulk put publish-stage/kv-pl-XXX-20261201.json --namespace-id 5f65e74b17d644b68a3f542b08a5c105 --remote`
   → `pl.mjs verify`（逐字回讀；KV 要 60–90 秒才讀得到新值，不一致先等再驗）→ `node …/tools/front-check.mjs pl-XXX`（CURATED_DESCS 蓋住的列進本檔「待店主處理」）→ `pl.mjs manifest pl-XXX --write`。
   `bulk` 只放**有改動**的卡；`before` 時若現行稿已被別線改過會警告、`bulk` 會跳過那張。desc2 一律寫，原有 desc4 或 CJK 卡同步寫 desc4。
6. 分批表標結果（上線張數、未改、審稿改幾處、CURATED）。

## 工作階段分配

- 一個工作階段做 **4 批（200 張）**：先派兩批（4 支），交件後審、上線，再派下兩批。不上網，所以不受 WebSearch 額度限制。
- 收工：本檔分批表標結果；`PROJECT_MEMORY.md` 最上方追加一筆；逐一 `git add`；merge origin/main（衝突兩邊都留）；開 PR、自己合併。不訂閱 PR、不排 check-in。
- 接手派工詞範例（協調端）：「接 desc-polish 線，做 pl-005～pl-008。先讀 `batch-progress/desc-polish-20261201/PLAN.md` 與 `rulings.md`，照『每一批』做完上線。」

> **s1（2026-12-01）**：建線＋pl-001～004 上線 200 張（前台 200/200、CURATED 0）。下一個工作階段從 **pl-005** 接。
> **s2（2026-12-01）**：pl-005～012 上線 400 張（前台 400/400、CURATED 0）。pl-013～028 另兩個工作階段在做；之後從 **pl-029** 接。
> **s3（2026-12-01）**：pl-013～020 上線 400 張（前台 400/400、CURATED 0）。
> **p5（2026-12-01）**：pl-029～036 上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），審稿改 65 處（多數是補盤名）。pl-034 起派工詞加「第二句一定要出現盤名《》」。
> **p6（2026-12-01）**：pl-037～044 上線 400 張（前台 400/400、CURATED 0），審稿共改 44 處；新裁定：單一來源評價不得升格成「常被視為」。
> **p7（2026-12-01）**：pl-045～052 上線 400 張（前台 400/400、CURATED 0）。下一個從 **pl-053** 接。
> **p8（2026-12-01）**：pl-053～060 上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），審稿共改 75 處。
> **p9（2026-12-01）**：pl-061～068 上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），審稿改 26 處。
> **p10（2026-12-01）**：pl-069～071 上線 130 張（KV 130 鍵、回讀 130/130、前台 130/130、CURATED 0），審稿改 19 處。

## 待店主處理

（無）

## 分批表

| 批 | 範圍 | 張數 | 工作階段 | 狀態 |
|---|---|---:|---|---|
| pl-001 | CJK＋經典≥4（Benjamin Britten … 小坂忠） | 50 | s1 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-002 | CJK＋經典≥4（小坂明子 … 角松敏生） | 50 | s1 | ✅ 上線 50（前台 50；審稿改 13 處；CURATED 0） |
| pl-003 | CJK＋經典≥4＋經典≥4（越智義朗 … Albert Collins） | 50 | s1 | ✅ 上線 50（前台 50；審稿改 1 處；CURATED 0） |
| pl-004 | 經典≥4（Albert King … Andy Kirk） | 50 | s1 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-005 | 經典≥4（Andy Stott … Art Zoyd） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-006 | 經典≥4（Arthur Verocai … Bebel Gilberto） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-007 | 經典≥4（Bebo Valdés Trio con Cachao y Patato … Bill Evans & Jim Hall） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 10 處；CURATED 0） |
| pl-008 | 經典≥4（Bill Withers … Bonnie "Prince" Billy） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-009 | 經典≥4（Bonnie Raitt … Carlos Surinach） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-010 | 經典≥4（Casiopea … Comatose Vigil） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-011 | 經典≥4（Connan Mockasin … David Moss） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 9 處；CURATED 0） |
| pl-012 | 經典≥4（David Murray Trio … Dock Boggs） | 50 | s2 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-013 | 經典≥4（Doldrey … Eddie Chacon） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-014 | 經典≥4（Eddie Gale … EPMD） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 0 處；CURATED 0） |
| pl-015 | 經典≥4（Era … Fred Astaire） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-016 | 經典≥4（Fred Wesley & The J.B.'s … God Bless） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-017 | 經典≥4（Gombloh … Herbert von Karajan） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 0 處；CURATED 0） |
| pl-018 | 經典≥4（Herbie Hancock … Immolation） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-019 | 經典≥4（Immortal … James Ferraro） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-020 | 經典≥4（James MacMillan … Joe Morris） | 50 | s3 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-021 | 經典≥4（Joe Pass … Josef K） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 11 處；CURATED 0） |
| pl-022 | 經典≥4（Josefus … Katarina II） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 7 處；CURATED 0） |
| pl-023 | 經典≥4（Kate Bush … Klaus Lenz Modern Soul Big Band） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-024 | 經典≥4（Klaus Schulze … Larry Young） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-025 | 經典≥4（LaSalle Quartet … Lycia） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-026 | 經典≥4（M83 … Michel Legrand） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-027 | 經典≥4（Michel Legrand … Nadja） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-028 | 經典≥4（Naftule Brandwein … O.V. Wright） | 50 | p4 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-029 | 經典≥4（Objekt … Parliament） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-030 | 經典≥4（Pat Metheny … Ralph Kirkpatrick） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-031 | 經典≥4（Ramsey Lewis … Rockers Hi-Fi） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 11 處；CURATED 0） |
| pl-032 | 經典≥4（Roger Désormière … Sarah Vaughan） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 29 處；CURATED 0） |
| pl-033 | 經典≥4（Sarathy Korwar … Skaldowie） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 9 處；CURATED 0） |
| pl-034 | 經典≥4（Skinny Puppy … Stevie Wonder） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-035 | 經典≥4（Stone Sour … The Allman Brothers Band） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-036 | 經典≥4（The Allman Brothers Band … The John Carter Octet） | 50 | p5 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-037 | 經典≥4（The June Brides … The Shaggs） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-038 | 經典≥4（The Shins … Toby Fox） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-039 | 經典≥4（Todd Rundgren … Univers Zero） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-040 | 經典≥4（Unknown Mortal Orchestra … Wayne Jarrett） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 2 處；CURATED 0） |
| pl-041 | 經典≥4（Wayne Krantz … Young Jeezy） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 7 處；CURATED 0） |
| pl-042 | 經典≥4＋CJK（Youth Lagoon … ジョージ大塚クインテット） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-043 | CJK（ちあきなおみ … 林強） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-044 | CJK＋其餘（桑原あい … Abdullah Ibrahim Trio） | 50 | p6 | ✅ 上線 50（前台 50；審稿改 9 處；CURATED 0） |
| pl-045 | 其餘（Acetone … Andrew Cyrille Quintet） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-046 | 其餘（Andrew Hill … Augustus Pablo） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-047 | 其餘（Autechre … Bill Laswell） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-048 | 其餘（Bill Laswell … Boris） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 4 處；CURATED 0） |
| pl-049 | 其餘（Boston … CIRCULAR） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 13 處；CURATED 0） |
| pl-050 | 其餘（Claire Chase … Deepchord） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-051 | 其餘（Deftones … Early Day Miners） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-052 | 其餘（Earth … Evan Parker & Barry Guy） | 50 | p7 | ✅ 上線 50（前台 50；審稿改 11 處；CURATED 0） |
| pl-053 | 其餘（Evan Parker & Paul Lytton … Giora Feidman） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 6 處；CURATED 0） |
| pl-054 | 其餘（girl in red … Ho99o9） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-055 | 其餘（Hoàng Oanh … Jacky Terrasson） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-056 | 其餘（Jacky Terrasson … John Coltrane） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 17 處；CURATED 0） |
| pl-057 | 其餘（John Coltrane … Kenny Drew） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 8 處；CURATED 0） |
| pl-058 | 其餘（Kenny Drew Trio … Lau Nau） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 14 處；CURATED 0） |
| pl-059 | 其餘（Laura Branigan … Mahalia Jackson） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 9 處；CURATED 0） |
| pl-060 | 其餘（Main … moby） | 50 | p8 | ✅ 上線 50（前台 50；審稿改 11 處；CURATED 0） |
| pl-061 | 其餘（Moby … Norah Jones） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-062 | 其餘（Norah Jones … Ornette Coleman） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 1 處；CURATED 0） |
| pl-063 | 其餘（Orphy Robinson … Red Hot Chili Peppers） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-064 | 其餘（Renee Rosnes and the Danish Radio Big Band … Sam Cooke） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-065 | 其餘（Sam Jones … Simple Minds） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-066 | 其餘（Sinepearl … Steve Beresford / Han Bennink） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-067 | 其餘（Steve Roach … The Gerogerigegege） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 3 處；CURATED 0） |
| pl-068 | 其餘（The Glitch Mob … The Winans） | 50 | p9 | ✅ 上線 50（前台 50；審稿改 5 處；CURATED 0） |
| pl-069 | 其餘（The xx … Tribes of Neurot） | 50 | p10 | ✅ 上線 50（前台 50；審稿改 9 處；CURATED 0） |
| pl-070 | 其餘（Trio Focan feat. Mika Mylläri & Mikko Helevä … William Bell） | 50 | p10 | ✅ 上線 50（前台 50；審稿改 7 處；CURATED 0） |
| pl-071 | 其餘（William Parker … Эдуард Артемьев） | 30 | p10 | ✅ 上線 30（前台 30；審稿改 3 處；CURATED 0） |

# 撞名樂團掛到別人的金屬標籤（2027-01-01）

**原因**：線上標籤（KV `mapgenre3`）是照「藝人名」向 Spotify／Last.fm 拿的，同名樂團的標籤會混在一起；
搖滾的子類別又是「金屬」最先判，混到一個 black metal／NWOBHM 就整張掉進金屬。

店主核准改 4 張（「可以 改吧」）：

| 卡 | 原本 | 改後 | 依據 |
|---|---|---|---|
| Heron《Heron》1970 | 金屬／黑金屬 | 民謠 › 民謠搖滾、迷幻民謠（英倫） | 簡介與維基：英格蘭民謠搖滾，在農舍田裡錄音；唱片行多標 acid folk |
| Tsunami《Deep End》1993 | 金屬／傳統重金屬 | 獨立另類 › 獨立搖滾 | 簡介（Discogs 出處）：美國獨立搖滾，Simple Machines |
| SOFT《Passing Tone》2024 | 金屬／另類與新金屬 | 迷幻前衛 › 迷幻搖滾、Krautrock（日本照掛） | 簡介：京都迷幻樂團，長時間即興、dub、德國實驗搖滾的影子 |
| Airbridge《Paradise Moves》1982 | 金屬／傳統重金屬 | 迷幻前衛 › 前衛搖滾 | 簡介：英國諾里奇前衛搖滾，與 Marillion、Pallas 同台 |

- Heron 的主類別順序改成民謠在前（同團另一張本來就是民謠；代表作名單也早把它放在「英倫迷幻」民謠）。
- KV 舊值在 `kv-before.json`，新值在 `tags.json`，工具 `kv.mjs`（不加 `--write` 只讀）。
- 子類別用**剛從 KV 拉的**標籤重建：全部 23,280 張只有這 4 張變。
  本機的 `data/rawgenres-cache.json` 不進版控、會過期，沒先拉就重建會把別人改好的卡弄回去（這次差點弄回 3 張、漏掉 5 張）。

## 還沒改、等店主決定
掃「掛金屬、但簡介沒提金屬」的卡，確定是撞名或標籤混錯的：

Char《Char》、Aphrodite《Aphrodite》、Servant《Shallow Water》、Solstice《Silent Dance》、Radar《Trofee》《Baltic Coast》、
Polaris《Music》、Drakkar《Drakkar 74》、Lorelei《Everyone Must Touch the Stove》、Numbers《Numbers Life》、Abaddon《Wet za wet》、
Instinct《อินเนอร์》、Zaratustra《Su Música... Su Filosofía...》、Rhoma Irama《Begadang》（標籤混進 NWOBHM）。

另外 Do Make Say Think 兩張（後搖）是 `rock-subgenre-map.json` 把整個團標成 metal，不是 KV 的問題。

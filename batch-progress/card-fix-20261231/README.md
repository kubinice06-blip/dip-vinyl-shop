# 卡片資料修正（2026-12-31，已套用）

店主 2026-12-31：「你提到的問題解決」。清的是簡介重寫線（`desc-plain-20261224`、`desc-plain2-20261228`）一路記下來的疑點。

## 結果

| 項目 | 張數 | 清單 |
|---|---|---|
| 年份 | 237 | `years.txt`（含依據） |
| 曲風標籤 | 78 | `genres.txt` |
| 重複卡，各刪一張 | 3 | `removed-seed-rows.json` |
| 名字掛錯 | 4 | `renames.json` |
| 簡介裡跟著錯的年份 | 16 | `desc-fix.txt` |
| 封面放錯 | 1 | 宮間利之《New Herd》，原本放的是《仁王と鳩》 |

## 規則

- **年份＝最早的發行年**（店主 2026-11-14）。錄音年、再版年、首演年都改掉；後來才編的選輯和套裝，用那一套自己的發行年。
- 改的條件：研究稿寫明「卡上是錄音年／再版年」並有發行年，或 MusicBrainz 跟研究稿一致，或兩個以上來源一致。
- **兩種說法打平的不改**（約 330 張），沒有證據說卡片是錯的。
- 曲風：音樂劇照慣例掛古典，鄉村掛民謠，雷鬼掛世界，福音掛靈魂樂，這幾類不算錯，沒動。

## 重複卡

| 刪 | 留 | 理由 |
|---|---|---|
| Isaac Hayes《Shaft》 | 《Shaft: Music From the Soundtrack》 | 正式全名，簡介有寫聽起來怎樣，開店遊戲用的也是這張 |
| Otis Redding《The Dictionary of Soul》 | 《Complete & Unbelievable: The Otis Redding Dictionary of Soul》 | 正式全名 |
| 王菲 Faye Wong《浮躁》 | 王菲《浮躁》 | 她其他卡都掛「王菲」 |

已經抽到的卡照常顯示。

## 還沒動

- **OMD《Architecture & Morality》《Dazzle Ships》**各有兩張（另一張掛全名 Orchestral Manoeuvres in the Dark），店主沒點過頭，沒刪。
- **查不到對應哪張唱片的古典卡**：Yudina《Mozart: Fantasias & Sonatas》、Melchior《Wagner: Arias》、Melba《The Melba Recordings》、Bolet《Liszt: Piano Works》、Kirkpatrick《60 Sonatas》、Rosenthal《Chopin: Piano Works》、傅聰《Chopin: Mazurkas》。
- 也查不到：Don Byas《Tenderly》、青山《青山之歌》、許常惠《鄉愁三調》、黃秉冀《침향무》、Mohanik、Siavash Ghomayshi《Farangis》、陳明章《幻之光》、靜婷典 42。
- 名字有兩種寫法、維持不動：清水末敏／末寿、菊他／菊池コージ、蕭福德《希望轉去你身邊》／《華西街的一蕊花》。

## 檔案

`apply.mjs`（卡池、移出名單、年份覆寫、曲風代表作）→ `local-more.py`（試聽對照、情緒座標、心情選片、遊戲卡）→ `manifest-sync.py` → `live.mjs`（KV 與 card_catalog 改名，只寫不刪舊鍵）→ `subtags.mjs`（5 張補子類標籤）。
代理查證：`check-a/b.json` → `result-a/b.json`。

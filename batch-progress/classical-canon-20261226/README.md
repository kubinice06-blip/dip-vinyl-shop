# 古典擴充名單（2026-12-26 整理，548 張同日全部上架，後來移除 1 張）

店主：「古典擴充再多一點 每個名家 名曲 都列出來」→「全補上」。14 批都上架了（PR #713～#733），裁定在 `rulings.md`。
演出者介紹 ar-d-945～957 也都上線。**還沒做完的只剩作曲家介紹**：缺的 309 位（ar-d-958～965）補洞研究跑完、內文還沒寫；
`composer-restyle.txt` 的 117 位是舊寫法，要重寫。店主說「比照音樂家介紹的方式，可以先寫幾個給我看」，五篇試寫稿在 `composer-samples.md`，**等店主回覆才量產**。

- 名單頁（只有店主看得到）：https://claude.ai/artifact/UgJ4rthvvUtfBtVrAoQLaf
- 名單頁已改成「全部上架」版：專輯名連到站上的卡，右邊按鈕連 Apple Music；「不要」勾選功能拿掉了（店主沒有勾過任何一張）。

## 數字

- 名曲 816 首：原本就有 453、這次補上 363。
- 名家 726 位：原本就有 394（374 位掛名，20 位沒掛名但在別張卡裡演出）、這次補上 332。
- 選片 548 張，分 14 批；David Daniels《Handel: Operatic Arias》（468）店主指示移除，站上剩 547 張、這次補上的名家 331 位，名單頁照這個數字。第 14 批 19 張的曲子和名家原本都有，是加收的名版。

## 檔案

| 檔案 | 內容 |
|---|---|
| `data/verified.json` | 選片，一行一張：演出者、盤名、補哪些名曲與名家、Apple 專輯 id、℗、封面、試聽軌數。**要換片就改這裡** |
| `batch-assign.txt`、`batches.txt` | 每張在第幾批；編號順序（`batches.txt` 是產生的） |
| `works-a/b/c.txt`、`works-have2.txt` | 名曲表：編號、作曲家、曲名、比對用的關鍵字；人工補認的池裡卡 |
| `people.txt`、`people-roles.txt` | 名家表；沒掛名但在別張卡裡演出的 |
| `composers-new.txt` | `data/composers.txt` 還沒有的作曲家 |
| `page/` | 名單頁 |
| `tools/amweb.py` | 台灣 Apple Music 網頁：`search(詞)`、`album(專輯 id)` |

## 重算名單、重做頁面

```bash
cd batch-progress/classical-canon-20261226
python3 check-pool.py && python3 stats.py && python3 tools/batches.py data
python3 tools/lkall.py && python3 tools/composers.py            # 抓每軌曲名、演出者、作曲家
python3 tools/check-tracks.py data; python3 tools/check-composer.py data   # 名曲、名家、作曲家對不對
mkdir -p data/page && python3 tools/covers.py data data/page/covers && python3 tools/wall.py data data/page/covers/wall.webp
python3 tools/page-data.py data data/page && cp -r page/index.html page/fonts data/page/
```

上架後的版本再跑一次 `python3 batch-progress/classical-canon-20261226/tools/page-done.py <舊的頁面資料夾> <輸出資料夾>`（repo 根目錄）：
盤名、演出者、年份改用上架時的定稿，加上站上卡片代碼，重拼封面。`page/index.html` 是配這一版的，欄位比 `page-data.py` 產的多一欄。

頁首四個大數字和開頭那句的張數寫死在 `page/index.html`，數字變了要改。加新選片時 `verified.json` 和 `batch-assign.txt` 的 key 要一樣。

## 選片守的規則

- 每張都要有封面，也要能在台灣 Apple Music 試聽（只有兩張各缺一兩軌：Benedetti《The Silver Violin》、Cameron Carpenter《If You Could Read My Mind》）。
- 同一位演奏家盡量不超過 3 張，核心曲目略放寬；不再堆 Karajan；貝多芬、巴哈全集不加；無調性與前衛不加。
- 店主移出過的卡（`data/pool-removed.json`）不加回來，撞到的都換了別張。Maurice André 和 King's Singers 各選了一張，跟移出的不是同一張唱片。
- 《阿瑪迪斯》電影原聲帶台灣 Apple Music 沒有，沒選。

## 這次學到的

- **條碼、盤名對上，不代表內容對。** 逐軌核對曲名、作曲家、演出者以後，又抓到二十幾張：盤名寫了卻沒收那首、指揮不是那一位、同名的另一張。以後選片都要跑 `check-tracks.py` 和 `check-composer.py`。
- 兩支核對工具會列出一些「沒對到」，多半是 Apple 的譯名或標示不同，看一眼就好；這次列出來的都看過，沒有錯的。
- 用姓氏比對名家會認錯人（同姓的作曲家、指揮），正則要寫全名。

# 古典擴充名單（2026-12-26 整理，還沒上架）

店主：「古典擴充再多一點 每個名家 名曲 都列出來」。這裡是那份名單和查證工具。**只是名單，店主還沒說要開工。**

- 名單頁（只有店主看得到）：https://claude.ai/artifact/UgJ4rthvvUtfBtVrAoQLaf
- 店主按「不要」的專輯存在頁面的資料庫：`db_list`，slug `e02344bb-a137-4a07-89e3-461c2f20a5a4`、collection `skip`，每筆 id 是 `a<Apple 專輯 id>`，內容有編號、演出者、盤名。**開工前一定先讀，讀到的從選片裡拿掉。**

## 數字

- 名曲 816 首：卡池已有 453、要補 363。
- 名家 726 位：已有 394（374 位掛名，20 位沒掛名但在別張卡裡演出）、要補 332。
- 選片 548 張，分 14 批。第 14 批 19 張的曲子和名家都已經有，是加收的名版，可以整批不要。
- 要補的名曲裡有 89 位作曲家還不在 `data/composers.txt`。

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

頁首四個大數字和開頭那句的張數寫死在 `page/index.html`，數字變了要改。加新選片時 `verified.json` 和 `batch-assign.txt` 的 key 要一樣。

## 開工時

1. 先讀 `skip`，再重算。
2. 每個工作階段做 2 批。身分、封面、台灣試聽都查過了；還要做的是年份（`y` 是 Apple 標的 ℗ 年，再版會比原始錄音晚）、三軸、簡介、作曲家與作品欄、情緒座標、新作曲家和新名家的介紹，照 `ALBUM_ONBOARDING.md`。
3. 腳本可以沿用 `batch-progress/taiwan-classical-20261226/`。

## 選片守的規則

- 每張都要有封面，也要能在台灣 Apple Music 試聽（只有兩張各缺一兩軌：Benedetti《The Silver Violin》、Cameron Carpenter《If You Could Read My Mind》）。
- 同一位演奏家盡量不超過 3 張，核心曲目略放寬；不再堆 Karajan；貝多芬、巴哈全集不加；無調性與前衛不加。
- 店主移出過的卡（`data/pool-removed.json`）不加回來，撞到的都換了別張。Maurice André 和 King's Singers 各選了一張，跟移出的不是同一張唱片。
- 《阿瑪迪斯》電影原聲帶台灣 Apple Music 沒有，沒選。

## 這次學到的

- **條碼、盤名對上，不代表內容對。** 逐軌核對曲名、作曲家、演出者以後，又抓到二十幾張：盤名寫了卻沒收那首、指揮不是那一位、同名的另一張。以後選片都要跑 `check-tracks.py` 和 `check-composer.py`。
- 兩支核對工具會列出一些「沒對到」，多半是 Apple 的譯名或標示不同，看一眼就好；這次列出來的都看過，沒有錯的。
- 用姓氏比對名家會認錯人（同姓的作曲家、指揮），正則要寫全名。

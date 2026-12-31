# 網路搜尋找 Spotify 專輯頁：代理任務說明

輸入 `ws-NNN.tsv`，每行「編號<TAB>查詢字」。輸出 `ws-NNN.out`，每行「編號<TAB>ID ID …」（空格分開；沒有就只寫「編號<TAB>」）。

1. 先載入 WebSearch（ToolSearch 查 `select:WebSearch`）。每一行查一次：query 用那行的查詢字原文，mode `standard`，allowed_domains `["open.spotify.com"]`。同一則訊息平行送 6 個查詢。
2. 從結果的 Links 清單抄 ID（22 碼）：
   - `open.spotify.com/album/<ID>`（含 `/intl-xx/album/`）：盤名與查詢的專輯相同或明顯是同一張（含重製版、增曲版、合併盤、別的語言或羅馬拼音寫法）就記；標題是「Unsupported browser」或看不出盤名的記在後面。明顯是別張專輯的不記。最多 5 個。
   - `open.spotify.com/track/<ID>`：看起來是這位藝人的歌就記，前面加 `t:`（例 `t:1thYKPS8CeY1czFabrEjLa`）；優先記搜尋摘要說屬於這張專輯、或曲名等於查詢曲名的。最多 4 個。
3. 只抄 Links 裡真的出現的 ID，絕對不要自己編或憑記憶寫。不改寫重查，每行只查一次。
4. 每做完 12 筆就用 Bash `cat >>` 附加進輸出檔；寫檔前核對編號與專輯對得上，不要錯位。輸出檔已有部分內容就接續補完，不要從頭重寫。

限制：只用 WebSearch、Read、Bash（只寫自己的輸出檔）。不用 WebFetch、curl 或任何方式連 Spotify，不改其他檔案，不用 git。WebSearch 回報額度用完或被限制，就停下來回報做到哪個編號，不要換別的方法。

最後只回報三個數字：做了幾筆、有 ID 的幾筆、有沒有異常。不要逐筆說明。

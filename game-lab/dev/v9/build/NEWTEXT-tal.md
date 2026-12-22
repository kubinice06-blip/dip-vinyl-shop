# v9 天賦線：新字登記（第一段・甲）

一行一句：鍵｜字｜出現在哪。鍵都在 `content.js` 的 `C.v9.tal.ui` 底下（tag＝`C.v9TalTag`「新」；`tools/lint-copy.mjs` 有掃，見 `LINES-REVIEW.md`「v9・天賦」那一節）。
`{n}`、`{bin}`、`{row}`、`{line}` 是畫面代入的位置（數字照 `C.v9.tal.nodes` 的設定、箱名照 `C.bins[箱].zh`）。這一段只有引擎與字；字實際擺上畫面是下一段（畫面那一段）。
共 66 句（第一段 63＋第二段 3）。

C.v9.tal.ui.tab｜天賦｜樂歷頁上面的分頁（天賦那一頁）
C.v9.tal.ui.tabLadder｜階梯與熟練度｜樂歷頁上面的分頁（階梯與熟練度那一頁）
C.v9.tal.ui.row.fav｜本命｜天賦頁每一排左邊的小標
C.v9.tal.ui.row.find｜怎麼找｜天賦頁每一排左邊的小標
C.v9.tal.ui.row.kit｜隨身｜天賦頁每一排左邊的小標
C.v9.tal.ui.rowFav｜一趟一個｜天賦頁本命那一排小標旁邊
C.v9.tal.ui.rowPick｜{n} 個開一個｜天賦頁每一排小標旁邊（{n}＝這一排幾格）
C.v9.tal.ui.node.keep｜老闆幫你留｜天賦頁那一格的名字；下一趟摘要、局內「這一趟我帶了什麼」也用
C.v9.tal.ui.node.peek｜多看一張｜天賦頁那一格的名字；下一趟摘要、局內「這一趟我帶了什麼」也用
C.v9.tal.ui.node.blind｜盲選有底｜天賦頁那一格的名字；下一趟摘要、局內「這一趟我帶了什麼」也用
C.v9.tal.ui.node.cash｜預支｜天賦頁那一格的名字；下一趟摘要、局內「這一趟我帶了什麼」也用
C.v9.tal.ui.node.swap｜換一批｜天賦頁那一格的名字；下一趟摘要、局內「這一趟我帶了什麼」也用
C.v9.tal.ui.short.keep｜櫃檯多擺 {n} 張｜天賦頁那一格名字底下的一行（{n} 照設定代入）
C.v9.tal.ui.short.peek｜戰利品多 {n} 張｜天賦頁那一格名字底下的一行（{n} 照設定代入）
C.v9.tal.ui.short.blind｜一包一定是本命｜天賦頁那一格名字底下的一行（{n} 照設定代入）
C.v9.tal.ui.short.cash｜開局多帶 ${n}｜天賦頁那一格名字底下的一行（{n} 照設定代入）
C.v9.tal.ui.short.swap｜配件換一批｜天賦頁那一格名字底下的一行（{n} 照設定代入）
C.v9.tal.ui.fx.fav｜挑一箱當你的本命。那一箱的唱片，封面上多一個「本」字。｜挑本命的說明卡；長按本命那一排
C.v9.tal.ui.fx.keep｜櫃檯上你的本命箱，每位客人多擺 {n} 張。｜天賦頁長按那一格彈出的說明卡（{n} 照設定代入）
C.v9.tal.ui.fx.peek｜打贏之後挑唱片，多 {n} 張本命唱片可以挑。｜天賦頁長按那一格彈出的說明卡（{n} 照設定代入）
C.v9.tal.ui.fx.blind｜兩包盲選，一定有一包是你的本命。｜天賦頁長按那一格彈出的說明卡（{n} 照設定代入）
C.v9.tal.ui.fx.cash｜開局多帶 ${n}。｜天賦頁長按那一格彈出的說明卡（{n} 照設定代入）
C.v9.tal.ui.fx.swap｜每輪一次，櫃檯的配件整排換一批，不花錢。｜天賦頁長按那一格彈出的說明卡（{n} 照設定代入）
C.v9.tal.ui.favNone｜還沒挑本命｜天賦頁本命那一排（還沒挑的時候）
C.v9.tal.ui.favPick｜挑一箱 ›｜天賦頁本命那一排的鈕（還沒挑）
C.v9.tal.ui.favChange｜換 ›｜天賦頁本命那一排的鈕（已經挑了）
C.v9.tal.ui.favTitle｜挑本命｜挑本命那張清單的標題
C.v9.tal.ui.favHint｜唱片櫃擁有過的箱才能挑。｜挑本命那張清單標題底下的一行
C.v9.tal.ui.favOwn｜擁有 {n} 張｜挑本命清單每一箱旁邊（{n}＝唱片櫃那一箱擁有幾張）
C.v9.tal.ui.favNo｜還沒有｜挑本命清單：那一箱一張都沒擁有（不能挑）
C.v9.tal.ui.favGo｜就挑{bin}｜挑本命清單底下的確認鈕（{bin}＝箱名）
C.v9.tal.ui.favClear｜先不挑本命｜挑本命清單底下的次要鈕
C.v9.tal.ui.needFav｜先挑本命｜天賦頁「怎麼找」那一排：還沒挑本命時每一格的狀態字
C.v9.tal.ui.buy｜買（{n} 點）｜天賦頁說明卡上的鈕（{n}＝幾點）
C.v9.tal.ui.use｜改用這個｜天賦頁說明卡上的鈕（買過、現在沒在用）
C.v9.tal.ui.using｜在用｜天賦頁那一格的狀態字（在用）
C.v9.tal.ui.bought｜買了｜天賦頁那一格的狀態字（買了、沒在用）
C.v9.tal.ui.nextTitle｜下一趟｜天賦頁底下「下一趟」摘要的標題
C.v9.tal.ui.sumFav｜本命＝{bin}｜下一趟摘要第一行（{bin}＝箱名）；局內「這一趟我帶了什麼」也用
C.v9.tal.ui.sumFavNone｜本命：還沒挑｜下一趟摘要第一行（還沒挑本命）
C.v9.tal.ui.sumRow.find｜一直有：{line}｜下一趟摘要那一排的一行（{line}＝那一格的摘要句）；局內「這一趟我帶了什麼」也用
C.v9.tal.ui.sumRow.kit｜隨身：{line}｜下一趟摘要那一排的一行（{line}＝那一格的摘要句）；局內「這一趟我帶了什麼」也用
C.v9.tal.ui.sumOff｜{row}：沒開｜下一趟摘要：那一排沒開（{row}＝排的小標）
C.v9.tal.ui.sumNeedFav｜{row}：先挑本命｜下一趟摘要：那一排要先挑本命
C.v9.tal.ui.sum.keep｜櫃檯{bin}箱多擺 {n} 張｜下一趟摘要裡那一格的句子（{n}、{bin} 代入）
C.v9.tal.ui.sum.peek｜戰利品多 {n} 張{bin}唱片｜下一趟摘要裡那一格的句子（{n}、{bin} 代入）
C.v9.tal.ui.sum.blind｜盲選一定有一包{bin}｜下一趟摘要裡那一格的句子（{n}、{bin} 代入）
C.v9.tal.ui.sum.cash｜開局多帶 ${n}｜下一趟摘要裡那一格的句子（{n}、{bin} 代入）
C.v9.tal.ui.sum.swap｜每輪一次，櫃檯配件換一批｜下一趟摘要裡那一格的句子（{n}、{bin} 代入）
C.v9.tal.ui.bestTitle｜本命履歷｜天賦頁本命履歷的標題
C.v9.tal.ui.best｜{bin}：最遠走到第 {n} 位｜本命履歷每一行（{bin}＝箱名、{n}＝第幾位）
C.v9.tal.ui.bestNone｜挑了本命打一趟，這裡就記一行。｜本命履歷還沒有紀錄的時候
C.v9.tal.ui.moved｜天賦換新的了，之前點的點數都退回來了。｜舊天賦退點之後第一次打開樂歷頁，只出一次
C.v9.tal.ui.runTitle｜這一趟我帶了什麼｜局內「這一趟我帶了什麼」的標題
C.v9.tal.ui.runNone｜這一趟沒帶天賦。｜局內「這一趟我帶了什麼」：這一趟沒帶
C.v9.tal.ui.mark｜本｜本命唱片封面角落的小字
C.v9.tal.ui.markAria｜本命唱片｜「本」字給讀屏的說明
C.v9.tal.ui.lootFav｜多看的一張｜打贏挑唱片：多看的那一張底下的小字
C.v9.tal.ui.swapBtn｜換一批｜櫃檯配件那一排旁邊的鈕（帶了「換一批」才有）
C.v9.tal.ui.swapLeft｜這一輪還能換 {n} 次｜換一批鈕旁邊（{n}＝還能換幾次）
C.v9.tal.ui.swapUsed｜這一輪換過了｜換一批鈕：這一輪用掉了
C.v9.tal.ui.swapDone｜配件換了一批。｜按了換一批之後的提示
C.v9.tal.ui.swapEmpty｜沒有別的配件可以換。｜按了換一批、但沒有別的配件

## 第二段（畫面）加的

C.v9.tal.ui.cost｜{n} 點｜天賦頁每一格還沒買的時候，名字底下最後一行（橘；{n}＝幾點）
C.v9.tal.ui.lack｜還差 {n} 點｜天賦頁說明卡：點數不夠、買不下去時鈕上面那一行（橘；{n}＝還差幾點）
C.v9.tal.ui.rowLock｜Lv {n} 開放｜天賦頁等級還沒到的那一排：小標旁邊只寫這一行，不畫格子（{n}＝那一排開的樂歷等級）

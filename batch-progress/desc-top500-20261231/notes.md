# 待補聽感 500 張：主線紀錄

- 店主 2026-12-31：問 Kings of Leon《Only by the Night》「體育館尺度是什麼意思」，接著說「改」。先做前 50 張給店主看，**點頭才上線**。
- 做法：抓英文維基全文（`tools/prep.mjs`）→ 兩位代理各重寫 25 張（`prompt.md`，感覺類要兩位以上樂評，逐句列在 `out/` 的 `+` 行）→ `tools/w.mjs check` → 主線逐張讀。
- 對照頁：`page/index.html`。

## g01、g02（50 張）
- 主線改 8 張：
  - #1 Kings of Leon 整張重寫（原稿拿貝斯效果器當第一句，也沒講〈Sex on Fire〉），上網讀 Hot Press、RTÉ、SPIN 原頁。
  - #2、#15、#23、#33、#44 補歌曲或唱法的描述（維基單曲條目、SPIN、Irish Times、The Skinny、Loud and Quiet、Scene Point Blank）。
  - #29 「最大膽」改「大膽」；#49 拿掉只有一位樂評說的三處感覺。
- 年份待核：#23 The Strokes 卡 2005（德國 2005-12-30，英美 2006-01）。
- 標籤待核：#15 Imagine Dragons 有 electronic、#29 Ariana Grande《Positions》缺 pop、#34 Green Day 有 classical。

## 第二版 h01、h02（店主退第一版以後）
- 店主：「寫的沒重點，像 Linkin Park 那張的重點上一篇有講到，就是脫離 nu Metal。之前的規則是第一句話是 hook」。g01、g02 作廢。
- 50 張由主線自己重寫：每張先定一個重點，第一句講出來，後面圍著它寫。規則寫進 `prompt.md`「先定重點，再動筆」。
- 單曲怎麼唱、怎麼彈，另外查了約 50 首歌的維基條目（Fix You、Fein、Dark Horse、Kristy、Good Riddance 等），專輯條目沒寫的才補得出來。
- #23 The Strokes 的「少了以前的好玩，多了大錄音室做出來的硬搖滾」依據 SPIN 原頁，另有兩則樂評摘要說更有火氣。

## 第三版 i01、i02（第一句製造懸念）
- 店主挑出舊稿的「暗黑 R&B 的招牌嗓音，被 Max Martin 送上了排行榜冠軍。」說比較好，接著點出原因：「第一句直接講團名或歌手名，沒有製造懸念」。
- 50 張第一句全部不出現團名、歌手名、專輯名，第二句揭曉。舊稿第一句夠好的留用或只小改：#4、#6、#18、#26、#35、#42。`tools/hook3.py` 是替換清單。
- 規則寫進 `prompt.md` 與 `desc-tools/prompts/general-desc-base.md`（第零節第 4 點、第三節第 1 點）。

## 第四版 j01、j02（留原稿微調）
- 店主看第三版：「AI 感又回來了」；看三篇試寫：「越來越爛了，以前我是怎麼指示通過的？」。查紀錄：12-27 那批「改吧」通過的是留原稿、只換有問題的句子，不是整篇重寫。
- 店主：「Max Martin 是誰？這樣第一眼看覺得這哪位」→「寫 名製作人 Max Martin 就好了」。同樣處理 Jeff Koons、Damien Hirst、Bob Rock、Pharrell Williams。
- 第一句換掉的：#8（生日加長版）、#11（原稿沒有鉤子）、#17（星期一上架）、#25（典禮缺席）、#29（投票日上架）、#47（認證加碼）。其餘照原稿或只改幾個字。
- h、i 版（整篇重寫）作廢，留檔備查。

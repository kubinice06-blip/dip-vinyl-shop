# 台灣音樂家古典批・研究派工

先讀 `/home/user/dip-vinyl-shop/desc-tools/prompts/general-desc-base.md` 第二節與「古典卡：主角是這次錄音」，專輯照它查；人物照 `/home/user/dip-vinyl-shop/desc-tools/prompts/artist-gap-base.md`。只研究，不寫簡介，不動 git，不再派子代理。

## 專輯（輸出 `batch-progress/taiwan-classical-20261226/research/cards-<組>.json`，陣列）
`{"i":編號,"facts":[{"text","src","block":"what|story|sound|after"}],"performers":"誰演奏/指揮/演唱、哪一場、哪一年（查到的原文）","year":"這份錄音或首次發行的年份與出處","coverage":{"what","story","sound"},"notes":"查不到或互相矛盾的地方"}`
年份、演出者一定要有出處。串流平台標的年份可能是上架年，不一定是首發年。

A 組
1. 菁英藝術家三重奏 Elite Artists Trio《心繫 福爾摩沙 蕭泰然室內樂作品》（平台標 2022）：三重奏成員是誰、為什麼做「福爾摩沙」系列、《福爾摩沙》三重奏是什麼曲子
2. Tim Lane & Szu-Ling Wu《Compositions for Flute or Violin & Piano by Tyzen Hsiao》（Paper Route Press，平台標 2024；可能更早）
3. 菁英藝術家三重奏《雋永 福爾摩沙 Formosa Timelessness》（平台標 2026-02，Apple 單曲標 2020）
4. 蕭泰然《蕭泰然作品精選集 Tyzen Hsiao》2006，望春風文化發行。收《1947序曲》、C 小調鋼琴協奏曲、交響曲《福爾摩沙》、大提琴與小提琴協奏曲。**最重要的是查出每首是誰演奏、指揮、在哪錄的**（有資料說 2000-04-05 卓丹尼亞 Vakhtang Jordania 指揮俄羅斯聯邦交響樂團在莫斯科演出；AllMusic 也有一張同曲目 CD）。連帶查《1947序曲》的來歷、政治背景
5. 蕭泰然《台灣情泰然心》1999，蕭泰然文教基金會。是不是蕭泰然本人彈鋼琴、錄音經過、〈嘸通嫌台灣〉〈出外人〉
6. 《樂典05：蕭泰然》兩廳院／國家交響樂團 2011（The Voices of Taiwan 05）：小提琴協奏曲（林以信、林望傑 Jahja Ling 指揮）、鋼琴協奏曲（張巧縈、簡文彬）、大提琴協奏曲（熊士蘭、簡文彬）。哪一場音樂會的現場、每首取材
7. 鄭大猷《天頂的星》2025，鄭智仁作曲。這張是什麼、鄭大猷與鄭智仁的關係（查不到不要猜）、〈福爾摩莎頌〉〈我有一個夢〉

B 組
8. 呂紹嘉指揮國家交響樂團、楊文信大提琴《Gordon Chin: Symphony No. 3 "Taiwan" / Cello Concerto No. 1》Naxos 8.570615，2015。三個樂章各在講什麼（Naxos 說明書 https://www.naxos.com/SharedFiles/pdf/rear/8.570615r.pdf 、MusicWeb、theclassicalreviewer.blogspot.com、報導者專訪、Naxos podcast 部落格）
9. 林昭亮、Felix Fan、Michael Stern、堪薩斯市交響樂團《Gordon Chin: Double Concerto / Formosa Seasons》Naxos 8.570221，2007
10. 合輯《鄒之春神 高一生 音樂‧史詩‧歌》2006，參拾柒度製作／野火樂集。誰唱（小美、陳永龍、高英傑、高慧君、高菊花、高氏家族、茶山歌詠隊、陳主惠大提琴）、為什麼做、高一生寫這些歌的時候在什麼處境
11. 福爾摩沙合唱團《土地的歌：石青如合唱作品》2016。向陽的台語詩、蘇慶俊指揮、每首在寫什麼、得獎或入圍
12. 蘭陽交響樂團《石青如清唱劇：那些天，蔣渭水在牢裡》（唱片 2026-11）。英文名 Jail as My Hotel。作詞江自得、指揮游家輔、男高音邢子青？；首演、題材（1923–24 治警事件、〈入獄日記〉／〈獄中隨筆〉）

## 人物（輸出 `desc-tools/batches/artist/research/ar-d-944-g1.json`〔A 組〕／`-g2.json`〔B 組〕，格式照 `desc-tools/batches/artist/research/ar-d-943-g1.json`，key 用下面括號裡的字）
A 組：菁英藝術家三重奏（`elite artists trio 菁英藝術家三重奏`）、Tim Lane & Szu Ling Wu（`tim lane & szu ling wu`）、作曲家徐頌仁（`sung-jen hsu`）、作曲家陳泗治（`su-ti chen`）、鄭智仁（`鄭智仁`）、鄭大猷（`鄭大猷`）
B 組：金希文（`gordon shi-wen chin`）、石青如（`ching-ju shih`）、錢南章（`nan-chang chien`）、高一生（`高一生`）、福爾摩沙合唱團（`formosa singers 福爾摩沙合唱團`）、蘭陽交響樂團（`lanyang symphony orchestra 蘭陽交響樂團`）
這批沒有事實庫，全部要查；三格都查不到就標 none，不湊。

## 特別注意
- **政治立場不可推測**。店主想要「左翼、獨派」的脈絡，但只收查得到的事實（被列黑名單、因哪首歌、替什麼事件寫曲、本人公開說過什麼、入獄或受難），附出處。沒有就寫沒有。
- 繁體中文、台灣用語。WebSearch 每組最多 35 次；先開已知網頁。UA 用 `dip-vinyl-shop/1.0`，不帶 email。
- 每做完 3 筆就寫進輸出檔；若輸出檔已有部分內容就接續補完，不要從頭重寫。
- 專輯查完先交出，再查人物。最後回報限 8 行：哪些 thin、哪些矛盾。

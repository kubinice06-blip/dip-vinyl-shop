# 古典整理（2026-12-25）裁定

店主：「我現在資料庫中的古典音樂類型 有點混亂 因為古典樂有再分作曲家跟演奏家 也有不同的故事」→ 分析後「一次做完」。

## 結構
- 古典不拆成兩個類型。一張唱片三個主角：演奏者（藝人欄）、作曲家（seed 第 8 欄）、這次錄音（專輯簡介）。規則寫在 `ALBUM_ONBOARDING.md` §0.6。
- 作曲家自己演奏或指揮的（Chávez、坂本龍一、Philip Glass）留在藝人欄，不填作曲家。
- 配樂、音樂劇、印度波斯古典留在古典底下，不加大類。
- 曲風樹的時期只看 `data/composers.txt`；歌劇與聲樂看盤名。演奏家不再靠 Last.fm 標籤猜時期。
- 同一首曲子互連看盤名對 `data/classical-works.txt`；整張選集、只收其中一小段的不算。

## 改名 66 張（59 張改掛演奏者＋7 張同人合併）
查法：原卡封面、MusicBrainz、Spotify、Deezer 對到實際唱片，再改成演奏者。封面、試聽、簡介都換成同一張錄音。

| 原本 | 改成 |
| --- | --- |
| Erik Satie《Vexations》 | Stéphane Ginsburgh《Satie: 42 Vexations (1893)》 |
| Johann Sebastian Bach《The Goldberg Variations》 | Ekaterina Dershavina《Bach: Goldberg Variations》 |
| Ludwig van Beethoven《Kreutzer Sonata》 | Vadim Repin《Beethoven: Violin Concerto / Kreutzer Sonata》 |
| Wolfgang Amadeus Mozart《Requiem Mass in D minor, K. 626》 | Roy Goodman《Mozart: Requiem (Hanover Band)》 |
| Claude Debussy《The Sea》 | Charles Munch《Debussy: La Mer / Ibert: Escales》 |
| Maurice Ravel《Daphnis et Chloé- Complete Ballet》 | John Wilson《Ravel: Daphnis et Chloé (Complete Ballet)》 |
| Johann Sebastian Bach《Concerti》 | András Schiff《Bach: Concerti BWV 1052-58》 |
| Thomas Tallis《The Lamentations of Jeremiah》 | The Hilliard Ensemble《Tallis: The Lamentations of Jeremiah》 |
| Béla Bartók《44 Duos for Two Violins》 | András Keller & János Pilz《Bartók: 44 Duos for Two Violins》 |
| Johann Sebastian Bach《Das wohltemperierte Klavier, Buch I》 | Till Fellner《Bach: Das wohltemperierte Klavier, Buch I》 |
| Johann Sebastian Bach《The Sonatas and Partitas for Violin Solo》 | Gidon Kremer《Bach: The Sonatas and Partitas for Violin Solo》 |
| Ludwig van Beethoven《Complete Music for Piano and Violoncello》 | András Schiff & Miklós Perényi《Beethoven: Complete Music for Piano and Violoncello》 |
| Johann Sebastian Bach《Motetten》 | Philippe Herreweghe《Bach: Motetten BWV 225-230》 |
| Franz Schubert & Valery Afanassiev《Sonate B-Dur, D. 960》 | Valery Afanassiev《Schubert: Sonate B-Dur, D. 960》 |
| Johann Sebastian Bach《Das Wohltemperierte Klavier》 | Friedrich Gulda《Bach: Das wohltemperierte Klavier》 |
| Ivan Wyschnegradsky《Quarter-Tone Piano Works》 | Steffen Schleiermacher & Josef Christof《Ives / Wyschnegradsky: Quarter-Tone Pieces》 |
| Alois Hába《Quarter-Tone String Quartets》 | Hába-Quartett《Hába: Complete String Quartets》 |
| Francesca Caccini《La liberazione di Ruggiero》 | Huelgas Ensemble《F. Caccini: La liberazione di Ruggiero dall'isola d'Alcina》 |
| Elisabeth Jacquet de La Guerre《Sonatas & Cantatas》 | Lina Tur Bonet《Jacquet de La Guerre: Violin Sonatas (Paris 1707)》 |
| Louise Farrenc《Symphony no. 3》 | Johannes Goritzki《Farrenc: Symphonies 1 & 3》 |
| Fanny Mendelssohn《Das Jahr》 | Els Biesemans《Fanny Mendelssohn: Das Jahr》 |
| Clara Schumann《Piano Concerto / Piano Trio》 | Francesco Nicolosi《Clara Schumann: Piano Concerto / Piano Trio》 |
| Emilie Mayer《Symphonies》 | Leo McFall《Emilie Mayer: Symphonies 1 & 2》 |
| Amy Beach《Gaelic Symphony》 | Kenneth Schermerhorn《Beach: Gaelic Symphony / Piano Concerto》 |
| Ethel Smyth《The Wreckers》 | Sakari Oramo《Smyth: Mass in D / Overture to The Wreckers》 |
| Lili Boulanger《Faust et Hélène》 | Yan Pascal Tortelier《Lili Boulanger: Faust et Hélène》 |
| Rebecca Clarke《Viola Sonata》 | Martin Roscoe & Endellion Quartet《Beach: Piano Quintet / Clarke: Piano Trio / Viola Sonata》 |
| Grażyna Bacewicz《String Quartets》 | Silesian Quartet《Bacewicz: Complete String Quartets》 |
| Alma Mahler《Lieder》 | Karen Cargill & Simon Lepper《Alma & Gustav Mahler: Lieder》 |
| Viktor Ullmann《Der Kaiser von Atlantis》 | Lothar Zagrosek《Ullmann: Der Kaiser von Atlantis》 |
| Hans Krása《Brundibár》 | Joža Karas《Krása: Brundibár / Domažlický: Czech Songs》 |
| Erwin Schulhoff《Concertos alla Jazz》 | Andreas Delfs《Schulhoff: Concertos alla Jazz》 |
| Pavel Haas《String Quartets》 | Hawthorne String Quartet《Haas / Krása: String Quartets》 |
| Franz Schreker《Die Gezeichneten》 | Lothar Zagrosek《Schreker: Die Gezeichneten》 |
| Alexander Zemlinsky《Lyric Symphony》 | Lorin Maazel《Zemlinsky: Lyric Symphony》 |
| Erich Wolfgang Korngold《Die tote Stadt》 | Erich Leinsdorf《Korngold: Die tote Stadt》 |
| Mieczysław Weinberg《The Passenger》 | Mirga Gražinytė-Tyla《Weinberg: The Passenger》 |
| Nikolai Roslavets《Chamber Works》 | Ilan Volkov《Roslavets: Chamber Symphony / In the Hours of the New Moon》 |
| Karol Szymanowski《Symphony no. 3 Song of the Night》 | Antoni Wit《Szymanowski: Symphonies 2 & 3》 |
| Bohuslav Martinů《Symphony no. 6》 | Karel Ančerl《Martinů: Symphonies 5 & 6 / Memorial to Lidice》 |
| Carl Nielsen《Symphony no. 4 The Inextinguishable》 | Herbert von Karajan《Nielsen: Symphony no. 4 The Inextinguishable》 |
| Franz Berwald《Sinfonie singulière》 | Ulf Björlin《Berwald: Sinfonie singulière / Sinfonie sérieuse》 |
| Anton Reicha《36 Fugues》 | Tiny Wirtz《Reicha: 36 Fugues》 |
| Muzio Clementi《Gradus ad Parnassum》 | Alessandro Marangoni《Clementi: Gradus ad Parnassum, Vol. 1》 |
| Antonio Salieri《Opera Overtures》 | Michael Dittrich《Salieri: Overtures》 |
| Joseph Martin Kraus《Symphonies》 | Petter Sundkvist《Kraus: Complete Symphonies》 |
| Wilhelm Friedemann Bach《Keyboard Works》 | Julia Brown《W.F. Bach: Keyboard Works 3》 |
| Federico Mompou《Música callada》 | Herbert Henck《Mompou: Música callada》 |
| George Antheil《Ballet mécanique》 | Gil Rose《Antheil: Ballet mécanique》 |
| Scott Joplin《Treemonisha》 | Rick Benjamin《Joplin: Treemonisha》 |
| Joseph Bologne, Chevalier de Saint-Georges《Violin Concertos》 | Fumika Mohri《Saint-Georges: Violin Concertos》 |
| Samuel Coleridge-Taylor《Hiawatha's Wedding Feast》 | Malcolm Sargent《Coleridge-Taylor: Hiawatha's Wedding Feast》 |
| José Maurício Nunes Garcia《Requiem》 | Paul Freeman《Nunes Garcia: Requiem Mass》 |
| George Enescu《Romanian Rhapsodies》 | Neeme Järvi《Bartók: Concerto for Orchestra / Enescu: Romanian Rhapsodies》 |
| Hugo Alfvén《Swedish Rhapsodies》 | Petri Sakari《Alfvén: Swedish Rhapsodies 1-3》 |
| Carlos Chávez《Sinfonía India》 | Carlos Chávez《Sinfonía India / Sinfonía de Antígona / Sinfonía romántica》 |
| Maddalena Laura Sirmen《String Quartets》 | Erato Quartett《Sirmen / Fanny Mendelssohn / Emilie Mayer: String Quartets》 |
| Ruth Crawford Seeger《Portrait》 | Oliver Knussen《Crawford Seeger: Portrait》 |
| Ernő Dohnányi《Variations on a Nursery Song》 | Julius Katchen《Rachmaninoff: Paganini Rhapsody / Dohnányi: Variations on a Nursery Song》 |
| Ryuichi Sakamoto 坂本龍一《BTTB》 | 坂本龍一《BTTB》 |
| Ryuichi Sakamoto 坂本龍一《12》 | 坂本龍一《12》 |
| Joe Hisaishi 久石讓《Piano Stories》 | 久石譲《Piano Stories》 |
| Akira Ifukube 伊福部昭《Symphonic Fantasia》 | 伊福部昭《Symphonic Fantasia》 |
| Jiang Wenye 江文也《台灣舞曲 Formosan Dance》 | Wen-Yeh Chiang 江文也《台灣舞曲 Formosan Dance》 |
| Ma Shui-Long 馬水龍《梆笛協奏曲》 | Shui-Long Ma 馬水龍《梆笛協奏曲》 |
| Mikis Theodorakis《Axion Esti》 | Μίκης Θεοδωράκης《Axion Esti》 |

拿捏過的：Zemlinsky 選 Maazel 1982、Korngold 選 Leinsdorf 1975（原卡封面或 release-group 指到這張）；Kraus 用 2016 合輯版；Enescu 用 Järvi 1991；Nunes Garcia 用 Paul Freeman 1975；Clementi 用 Marangoni 第一集 2010；Daphnis 用 John Wilson 2023。
封面原本配錯、換成同版 Spotify 圖的：i=1、2、3、8、13、15、35、36、40、44、46、59。

## 下架 7 張（可復原：`removed-seed-rows.json`、`data/pool-removed.json`）
| 卡 | 原因 |
| --- | --- |
| Beethoven《Piano Concerto no. 3 in C minor》 | 封面是 Gould 1960，卡池已有那張 |
| Beethoven《Fidelio》 | 封面是 Klemperer，卡池已有那張 |
| Beethoven《Symphony no. 7》 | 查不到是哪份錄音 |
| Ravel《Bolero》 | 2025 數位合輯，查不到演奏者 |
| Debussy《Franck: Sonata in A major / Debussy: Sonata no. 3》 | Francescatti 那張已有 |
| Pérotin《Perotin》 | 查不到是哪份錄音 |
| Anna Þorvaldsdóttir《AERIAL》 | 多位演奏者的作品選輯，沒有單一掛名 |

## 線上資料
- card_catalog 66 筆搬到新名、59 筆換成新錄音的封面／評分／身分，舊的 `desc` 與 `upc` 清掉。
- KV：固定簡介、cover6 改成新錄音；舊掛名的 Bandcamp 連結只留 Ginsburgh 那張（確實是同一張）。備份 `work/kv-backup.json`、`work/firestore-backup.json`。
- 情緒座標、心情選歌、曲風代表作、星圖紀錄照新名搬，座標沿用原本的（`mood-rename.py`）。`data/mood/overrides.json` 裡已下架卡的店主改判留著。
- 試聽照「最紅那首」規則挑；Kraus 改放《C 小調交響曲》、Antheil 改放《機械芭蕾》，因為自動挑到的是別首。

## 主線審稿
- 簡介 59 張：改 i=4、5、12、19（兩處）、26（兩處）、27、30、35、40；其餘照稿。每張逐句對研究稿。
- 作曲家介紹 58 位（ar-d-942）：改 Berlioz、R. Strauss、Bellini 三處。
- 演奏家介紹 43 位（ar-d-943）：Hába-Quartett 原寫「17 首、後 12 首題獻」，跟簡介的十六首對不上（全集收錄首數兩邊算法不同），改成「後期的弦樂四重奏都題獻給這個樂團」；Ančerl 的地名跟簡介統一成奧斯威辛。

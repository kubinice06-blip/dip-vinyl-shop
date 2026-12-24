#!/bin/bash
# 容器重啟後一鍵續跑（各腳本都會跳過已完成的列）。Spotify 搜尋吃配額，不在這裡自動續，手動帶 --budget 跑。
cd "$(dirname "$0")"
run() { local name=$1; shift; if pgrep -f "^$*" >/dev/null; then echo "running $name"; else nohup "$@" >> "$name.log" 2>&1 & echo "started $name"; fi; }
ITGAP=330 run identify-preview node identify.mjs --only=preview --conc=10 --dzgap=300
grep -q "identify finished" identify-spotify.log 2>/dev/null || run identify-spotify node identify.mjs --only=spotify --conc=6 --dzgap=220
grep -q "sp-crawl done" sp-crawl4.log 2>/dev/null || run sp-crawl4 node sp-crawl.mjs   # 第四輪：加上本輪已寫入連結的藝人 ID
grep -q "sp-crawl done" sp-crawl6.log 2>/dev/null || run sp-crawl6 node sp-crawl.mjs   # 12-23 10:35 UTC：沒找到的卡用變大的候選池重比（只驗新 ID）
grep -q "sp-lb done" sp-lb3.log 2>/dev/null || run sp-lb3 node sp-lb.mjs   # 第三輪：加上辨識 review 級的曲名（辨識跑完後再用 sp-lb4.log 跑一輪）（identify-spotify 跑完後補曲名來源）
grep -q "sp-wd-artists done" sp-wd-artists.log 2>/dev/null || run sp-wd-artists node sp-wd-artists.mjs
# 12-23 09:00：sp-mbtracks 暫停（2,150/2,477），讓 sp-mb 獨用 MusicBrainz 的每秒 1 次
# 12-23 10:48 UTC 反過來：sp-mb 實測 500 張只中 12（2.4%，抽樣時 6/30），全跑完要 27 小時 → 先讓 sp-mbtracks 跑完（剩 277 張）、sp-lb 用新曲名再跑一輪，sp-mb 再續
grep -q "sp-mbtracks done" sp-mbtracks.log 2>/dev/null || run sp-mbtracks node sp-mbtracks.mjs   # MusicBrainz 曲名（沒有任何曲名來源的缺口卡）→ 之後 sp-lb 再跑一輪
grep -q "trackcheck done" pv-trackcheck.log 2>/dev/null || run pv-trackcheck node pv-trackcheck.mjs   # 試聽曲是不是原盤的歌（擴充版加收曲）
grep -q "identify-artist finished" identify-artist.log 2>/dev/null || run identify-artist node identify-artist.mjs   # 試聽第三條路：Apple 藝人目錄比對盤名（12-23）
# 12-23 10:31 UTC：缺口卡改用 gapset.mjs 判定（地圖 unavailable 沒狀態行的 246 張＋第一輪沒分組的藝人）後重跑第一輪
grep -q "identify-artist finished" identify-artist-wide.log 2>/dev/null || ITGAP=1200 run identify-artist-wide node identify-artist.mjs
# v2（12-23 08:20）接在舊版的 finished 後面寫，所以看最後一行
tail -1 identify-artist2.log 2>/dev/null | grep -q "identify-artist2 finished" || run identify-artist2 node identify-artist2.mjs
# 12-23 10:43 UTC：第二輪再跑一次（gapset 判定＋候選被否決的重找＋第一輪重跑新增的分組）——等目前這輪與第一輪重跑都跑完才開
tail -1 identify-artist2.log 2>/dev/null | grep -q "identify-artist2 finished" && grep -q "identify-artist finished" identify-artist-wide.log 2>/dev/null && { tail -1 identify-artist2-r2.log 2>/dev/null | grep -q "identify-artist2 finished" || run identify-artist2-r2 node identify-artist2.mjs; }
grep -q "sp-mbtracks done" sp-mbtracks.log 2>/dev/null && { grep -q "sp-lb done" sp-lb6.log 2>/dev/null || run sp-lb6 node sp-lb.mjs; }
# 12-23 10:53 UTC：沒有 Spotify 藝人 ID 的 3,479 位藝人 → MusicBrainz url-rels（與 sp-mbtracks 搶 MusicBrainz 的每秒 1 次，所以排在它之後）→ 跑完再 sp-crawl 第七輪
# 12-24 停用（改用 MusicBrainz 傾印離線比對）
# grep -q "sp-mbtracks done" sp-mbtracks.log 2>/dev/null && { grep -q "sp-mb-artists done" sp-mb-artists.log 2>/dev/null || run sp-mb-artists node sp-mb-artists.mjs; }
# 12-24 停用（改用 MusicBrainz 傾印離線比對）
# grep -q "sp-mb-artists done" sp-mb-artists.log 2>/dev/null && { grep -q "sp-crawl done" sp-crawl7.log 2>/dev/null || run sp-crawl7 node sp-crawl.mjs; }
# 12-24 停用（改用 MusicBrainz 傾印離線比對）
# grep -q "sp-lb done" sp-lb6.log 2>/dev/null && grep -q "sp-mb-artists done" sp-mb-artists.log 2>/dev/null && { grep -q "sp-mb done" sp-mb.log 2>/dev/null || run sp-mb node sp-mb.mjs; }   # MusicBrainz 發行版上的 Spotify 連結（12-23 抽樣 6/30 命中）→ sp-apply 照常驗證
grep -q "identify-romaji finished" identify-romaji.log 2>/dev/null || run identify-romaji node identify-romaji.mjs   # 試聽第五條路：漢字／韓文盤名的羅馬拼音橋接（12-23）
grep -q "identify-amsearch finished" identify-amsearch-r2.log 2>/dev/null || run identify-amsearch-r2 node identify-amsearch.mjs --scope=nonlatin   # 12-23 10:44 UTC：gapset 判定＋否決後重找＋編制字尾／異體字
grep -q "identify-romaji finished" identify-romaji-r2.log 2>/dev/null || run identify-romaji-r2 node identify-romaji.mjs   # 12-23 10:45 UTC：gapset＋否決後重找
grep -q "identify-romaji finished" identify-romaji-cands-r2.log 2>/dev/null || run identify-romaji-cands-r2 node identify-romaji.mjs --cands
grep -q "identify-wd finished" identify-wd-r2.log 2>/dev/null || run identify-wd-r2 node identify-wd.mjs
grep -q "sp-lb done (deep)" sp-lb-deep.log 2>/dev/null || run sp-lb-deep node sp-lb.mjs --deep   # 12-23 10:59 UTC：ListenBrainz 深挖（沒找到的卡改問第 3～6 首）
# 12-23 16:43 UTC：試聽近似盤名（Apple 藝人目錄 × bigram Dice）。第一輪每個藝人 ID 一個店面；跑完才開第二輪（所有店面、只跑第一輪沒命中的卡）
tail -1 identify-dice1.log 2>/dev/null | grep -q "identify-dice finished" || run identify-dice1 node identify-dice.mjs --pass=1
tail -1 identify-dice1.log 2>/dev/null | grep -q "identify-dice finished" && { tail -1 identify-dice2.log 2>/dev/null | grep -q "identify-dice finished" || run identify-dice2 node identify-dice.mjs --pass=2; }
# 12-23 17:14 UTC：沒試聽的卡改掛 YouTube Music（正式站 Worker /yt-music-link 找＋本機 oEmbed／Spotify 曲目複驗）；跑完把「找不到」的隔 15 分鐘以上再問一次
tail -1 yt-resolve.log 2>/dev/null | grep -q "yt-resolve finished" || run yt-resolve node yt-resolve.mjs --conc=2
tail -1 yt-resolve.log 2>/dev/null | grep -q "yt-resolve finished" && [ -n "$(find yt-resolve.log -mmin +15)" ] && { tail -1 yt-resolve-retry.log 2>/dev/null | grep -qE "yt-resolve finished|retry-none stopped" || run yt-resolve-retry node yt-resolve.mjs --retry-none --conc=2; }   # 12-23 19:55 UTC：重問前 418 張只找到 1 張，主線停掉（log 最後一行 retry-none stopped），直接接 alias
tail -1 yt-resolve-retry.log 2>/dev/null | grep -qE "yt-resolve finished|retry-none stopped" && { tail -1 yt-resolve-alias.log 2>/dev/null | grep -q "yt-resolve finished" || run yt-resolve-alias node yt-resolve.mjs --alias --conc=2; }   # 還是找不到、有羅馬字藝人名的再問一次
tail -1 yt-resolve.log 2>/dev/null | grep -q "yt-resolve finished" && { tail -1 yt-resolve-slash.log 2>/dev/null | grep -q "yt-resolve finished" || run yt-resolve-slash node yt-resolve.mjs --redo=yt-redo-slash.json --conc=2; }   # 12-23 18:06 UTC 前：含斜線的固定卡改用固定連結重解
tail -1 yt-resolve-alias.log 2>/dev/null | grep -q "yt-resolve finished" && { tail -1 yt-resolve-spname.log 2>/dev/null | grep -q "yt-resolve finished" || run yt-resolve-spname node yt-resolve.mjs --spname --conc=2; }   # 12-23 18:21 UTC：改用 Spotify 上的藝人名／盤名寫法再問一次
tail -1 yt-resolve-spname.log 2>/dev/null | grep -q "yt-resolve finished" && { tail -1 yt-resolve-short.log 2>/dev/null | grep -q "yt-resolve finished" || run yt-resolve-short node yt-resolve.mjs --short --conc=2; }   # 12-23 18:36 UTC：盤名去掉尾端括號／副標再問一次（比對仍用原盤名）
grep -q "sp-mbrel done" sp-mbrel.log 2>/dev/null || run sp-mbrel node sp-mbrel.mjs   # 12-24：未接 Spotify 的卡抓 MusicBrainz 原盤曲目（曲名來源錯就重查）
grep -q "sp-mbrel-chain finished" sp-lb-mbrel.log 2>/dev/null || run sp-mbrel-chain bash sp-mbrel-chain.sh   # 12-24：原盤曲目陸續交給 sp-lb --mbrel

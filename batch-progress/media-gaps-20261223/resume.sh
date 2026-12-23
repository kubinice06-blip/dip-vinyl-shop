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
# 12-23 09:00：sp-mbtracks 暫停（2,150/2,477），讓 sp-mb 獨用 MusicBrainz 的每秒 1 次；sp-mb 跑完才續
grep -q "sp-mb done" sp-mb.log 2>/dev/null && { grep -q "sp-mbtracks done" sp-mbtracks.log 2>/dev/null || run sp-mbtracks node sp-mbtracks.mjs; }   # MusicBrainz 曲名（沒有任何曲名來源的缺口卡）→ 之後 sp-lb 再跑一輪
grep -q "trackcheck done" pv-trackcheck.log 2>/dev/null || run pv-trackcheck node pv-trackcheck.mjs   # 試聽曲是不是原盤的歌（擴充版加收曲）
grep -q "identify-artist finished" identify-artist.log 2>/dev/null || run identify-artist node identify-artist.mjs   # 試聽第三條路：Apple 藝人目錄比對盤名（12-23）
# 12-23 10:31 UTC：缺口卡改用 gapset.mjs 判定（地圖 unavailable 沒狀態行的 246 張＋第一輪沒分組的藝人）後重跑第一輪
grep -q "identify-artist finished" identify-artist-wide.log 2>/dev/null || ITGAP=1200 run identify-artist-wide node identify-artist.mjs
# v2（12-23 08:20）接在舊版的 finished 後面寫，所以看最後一行
tail -1 identify-artist2.log 2>/dev/null | grep -q "identify-artist2 finished" || run identify-artist2 node identify-artist2.mjs
grep -q "sp-mb done" sp-mb.log 2>/dev/null || run sp-mb node sp-mb.mjs   # MusicBrainz 發行版上的 Spotify 連結（12-23 抽樣 6/30 命中）→ sp-apply 照常驗證
grep -q "identify-romaji finished" identify-romaji.log 2>/dev/null || run identify-romaji node identify-romaji.mjs   # 試聽第五條路：漢字／韓文盤名的羅馬拼音橋接（12-23）

#!/bin/bash
# 容器重啟後一鍵續跑（各腳本都會跳過已完成的列）。Spotify 搜尋吃配額，不在這裡自動續，手動帶 --budget 跑。
cd "$(dirname "$0")"
run() { local name=$1; shift; if pgrep -f "^$*" >/dev/null; then echo "running $name"; else nohup "$@" >> "$name.log" 2>&1 & echo "started $name"; fi; }
ITGAP=330 run identify-preview node identify.mjs --only=preview --conc=10 --dzgap=300
grep -q "identify finished" identify-spotify.log 2>/dev/null || run identify-spotify node identify.mjs --only=spotify --conc=6 --dzgap=220
grep -q "sp-crawl done" sp-crawl3.log 2>/dev/null || run sp-crawl3 node sp-crawl.mjs   # 第三輪：sp-wd-artists 全部跑完（1,146 位有 Spotify 藝人 ID）
grep -q "sp-lb done" sp-lb2.log 2>/dev/null || run sp-lb2 node sp-lb.mjs   # 第二輪（identify-spotify 跑完後補曲名來源）
grep -q "sp-wd-artists done" sp-wd-artists.log 2>/dev/null || run sp-wd-artists node sp-wd-artists.mjs

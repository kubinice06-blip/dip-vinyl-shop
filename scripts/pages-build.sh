#!/usr/bin/env bash
# Cloudflare Pages 的 build command。把「網站要的檔案」組進 dist/，產線目錄留在 repo 裡不上傳。
#
# **為什麼需要這支**：這個 repo 同時是產線倉庫與網站部署來源。Pages 有 **單檔 25 MiB 上限**，
# 2026-09-16／09-17 連續三次部署因為 batch-progress/enum 的一份 33.2 MiB OCR 全文而 build 失敗，
# c-126～c-147 的 798 張卡卡在線上更新不了。`.assetsignore` 對 Pages 的 git 專案無效
# （那道檢查發生在讀清單之前），唯一能根治的是讓產線目錄根本不進輸出目錄。
#
# **排除清單是「排除法」不是「列舉法」**：預設全收，只拿掉明確屬於產線與備份的東西。
# 這樣新增一個網站頁面不會因為忘了加進白名單而消失。
#
# **2026-12-23 起連內部文件與工具腳本也不進網站**：原本 PROJECT_MEMORY.md（2.3 MB 的工作筆記）、
# 全部規劃文件、`scripts/`（24 MB）與 `.claude/` 都能從 dipvinyl.tw 直接下載。
# 前台沒有任何一頁會讀 .md／.mjs／.py，整類拿掉；要新增給網站讀的檔請用 .js／.json。
# 遊戲的 `game-lab/dev`（草圖、測試台）、`test`、`tests`、`tools` 同理不進網站（2026-12-31；遊戲本身不讀這幾夾）。
# `data/` 底下只拿掉前台沒有任何程式會讀的產線中間檔（逐檔 grep 過），`data/shop/print/` 是印刷檔，留著。
set -euo pipefail

# 店內唱片的卡面資料照最新的卡池、門市清單與後台現在的封面重組；連不上資料庫就沿用舊封面，做不出來就用 repo 裡那份
node scripts/build-shop-cards.mjs --covers || echo "⚠ data/shop/cards.json 沒重組，沿用 repo 裡的"

OUT=dist
rm -rf "$OUT"
mkdir -p "$OUT"

# tar 兩段式複製：比 cp 好處理萬用字元排除，且 Pages 的 build image 一定有 tar。
tar -c \
  --exclude=./.git \
  --exclude=./dist \
  --exclude=./node_modules \
  --exclude=./.wrangler \
  --exclude=./batch-progress \
  --exclude=./desc-tools \
  --exclude=./publish-stage \
  --exclude=./audits \
  --exclude='./onboarding-manifest-*.json' \
  --exclude='./*.backup-*.json' \
  --exclude='./seed_cards.backup*.json' \
  --exclude='./apex_pool.backup*.json' \
  --exclude='./questions.backup*.json' \
  --exclude='./firestore-backup-*.json' \
  --exclude='./kv-backup-*.json' \
  --exclude=./scripts \
  --exclude=./functions \
  --exclude=./play-demo \
  --exclude=./game-lab/dev \
  --exclude=./game-lab/test \
  --exclude=./game-lab/tests \
  --exclude=./game-lab/tools \
  --exclude=./.claude \
  --exclude=./.gitignore \
  --exclude=./.assetsignore \
  --exclude='*.md' \
  --exclude='*.mjs' \
  --exclude='*.py' \
  --exclude='*.sh' \
  --exclude='*.rules' \
  --exclude='./GENRE_FIX_*.json' \
  --exclude='./album_overrides-*.json' \
  --exclude=./data/shop/research \
  --exclude=./data/shop/notion-snapshot.json \
  --exclude=./data/apple-audio-map-v1.json \
  --exclude=./data/discogs-cover-registry.json \
  --exclude=./data/discogs-verify-report.json \
  --exclude='./data/release-years-*.json' \
  --exclude=./data/years-pending-review.json \
  --exclude=./data/year-overrides.json \
  --exclude=./data/remaining-cards.json \
  --exclude=./data/pool-removed.json \
  --exclude=./data/pool-removed-rows.json \
  --exclude=./data/short-artist-cards.json \
  --exclude=./data/spotify-ids.json \
  --exclude=./data/apple-tw.json \
  --exclude=./data/bandcamp-links.json \
  --exclude=./data/cover-tones.json \
  . | tar -x -C "$OUT"

# 試聽索引切成 64 小片：播放器一次只查一張，不必先下載整份（整份也留著，抓不到小片時退回它）
node scripts/build-audio-shards.mjs "$OUT"

# 頻率光譜獨立網址 /tune/：拿組好的首頁複製一份（加 <base>、換標題與分享預覽），蓋掉 repo 裡的轉址頁；
# 順便把星圖的小表（封面縮圖、試聽網址、介紹第一句）切到 tune/t/（做不出來只印一行，星圖會自己去查，慢一點）
node scripts/build-tune-page.mjs "$OUT/index.html" "$OUT/tune/index.html"

# 唱片櫃 /shelf/：整個卡池壓成三個小檔（星塵、篩選、「去聽」的直連、書背顏色）。
# 從 repo 根目錄讀，不是從 dist 讀：串流連結與書背顏色那三個來源檔已經壓進去了，上面就排除掉、不另外上傳
node scripts/build-shelf-data.mjs . "$OUT/shelf/data"

# 類型挑片星圖版的代表唱片：照當天的卡池重做（下架的、沒試聽的先拿掉）；要用到上面切好的小表。做不出來就沿用 repo 裡那份
node scripts/build-genre-reps.mjs "$OUT" || echo "⚠ data/genre-reps.json 沒重做，沿用 repo 裡的"
# 猜你喜歡星圖版認得的藝人名單，同上
node scripts/build-guess-names.mjs "$OUT" || echo "⚠ data/guess-names.json 沒重做，沿用 repo 裡的"

# 首頁與店內挖寶頁 /records/ 的標題、分享預覽（要排在上面兩頁之後，理由寫在那支裡）
node scripts/build-home-meta.mjs "$OUT"

# 試玩頁 /play-lab/（類型挑片、猜你喜歡、心情選歌改過的樣子，評估用）：只有分支預覽才組，正式站（main）不會有
if [ -n "${CF_PAGES_BRANCH:-}" ] && [ "$CF_PAGES_BRANCH" != "main" ]; then node scripts/build-play-demo.mjs "$OUT"; fi

# 分支預覽：線上的後端還沒放行預覽網域，直接問會被瀏覽器擋掉（介紹、串流連結、部分封面全空）。
# 預覽版改問同網域的 /w/，由 functions/w/[[path]].js 代轉；正式站（main）不走這裡，仍直接問後端。
if [ -n "${CF_PAGES_BRANCH:-}" ] && [ "$CF_PAGES_BRANCH" != "main" ]; then
  grep -rlaF --include='*.html' --include='*.js' 'https://dip-vinyl-worker.kubinice06.workers.dev' "$OUT" \
    | while read -r f; do sed -i 's#https://dip-vinyl-worker\.kubinice06\.workers\.dev#/w#g' "$f"; done
  echo "✓ 分支預覽：後端改走 /w/ 代轉"
fi

# 守門一：Pages 的單檔上限。與其讓 wrangler 丟一行看不懂的錯，不如在這裡講清楚是哪個檔。
BIG=$(find "$OUT" -type f -size +25M -printf '%p (%s bytes)\n' || true)
if [ -n "$BIG" ]; then
  echo "✘ dist 裡有超過 Cloudflare Pages 單檔 25 MiB 上限的檔案："
  echo "$BIG"
  echo "  → 若是產線資料，加進本腳本的排除清單；若是網站要用的，壓縮或拆檔。"
  exit 1
fi

# 守門二：網站的必要檔案一個都不能少。少了任何一個就是排除清單寫錯了，當場擋下來。
MUST="index.html records/index.html tune/index.html site.css dip-pixel.css tune/cubic11/Cubic_11.woff2 tune/cubic11/dip-px.woff2 tune/cubic11/dip-px-kr.woff2 fonts/space-mono.css fonts/space-mono-400.woff2 fonts/read.css fonts/read/118.woff2 dip-nav.css dip-nav.js dip-shelf-store.js dip-cover.js dip-shop.js dip-bandcamp.js data/bandcamp-ok.json sitemap.xml robots.txt og-home-v2.png og-records.png og-pvp.png game-lab/index.html og-map.png
data/shop/cards.json data/shop/inventory.json data/shop/descs.json data/shop/pending-meta.json
 manifest-tune.json find.html battle.html pvp.html roguelike.html music-map.html admin.html
seed_cards.json card-preview-status.js dip-player.js dip-artist-intro.js dip-tune-fly.js dip-sky.js dip-sky-play.js dip-tune.js tune-lab/index.html
genre-tree.json card-subgenres.json data/genre-reps.json data/guess-names.json data/composers.json data/classical-works.json
data/apple-audio-runtime-v1.json data/apple-audio-runtime/0.json data/artist-intros/manifest.json
shelf/index.html shelf/data/pool.bin shelf/data/spotify.bin shelf/data/apple.bin"
for f in $MUST; do
  if [ ! -f "$OUT/$f" ]; then
    echo "✘ dist 缺少必要檔案：$f —— 排除清單寫得太寬了"
    exit 1
  fi
done

# 守門三：寫在頁面裡的程式，語法錯一個字整頁就打不開。壞的不部署，線上維持原本那版。
node scripts/check-page-scripts.mjs "$OUT"

echo "✓ dist 組好了：$(find "$OUT" -type f | wc -l) 個檔案、$(du -sm "$OUT" | cut -f1) MB"

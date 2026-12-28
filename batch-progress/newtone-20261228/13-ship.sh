#!/usr/bin/env bash
# 上架一批（順序不可倒，任何一步失敗就停）：bash batch-progress/newtone-20261228/13-ship.sh 1
set -euo pipefail
cd "$(dirname "$0")/../.."; export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 CLOUDFLARE_ACCOUNT_ID=3a23f905e8f31d91c85050f2ed304321
B=$(printf %02d "$1"); M=onboarding-manifest-newtone-b$B.json; D=batch-progress/newtone-20261228
git fetch -q origin main; [ -z "$(git log --oneline HEAD..origin/main)" ] || { echo "origin/main 有新提交，先合併"; exit 1; }
node scripts/kv-token-check.mjs | tail -1
node scripts/spotify-link.mjs $M --merge | tail -1   # Spotify 連結要先查過（scripts/spotify-link.mjs $M）
node scripts/popular-preview.mjs manifest $M | tail -1
node scripts/verify-album-onboarding.mjs $M 2>&1 | grep -E 'ERROR|error' | tail -5; node scripts/verify-album-onboarding.mjs $M >/dev/null 2>&1
node $D/10-publish.mjs "$1"
node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1])).albums;if(!a.every(x=>x.published.cardCatalog&&x.published.descriptionKv)){console.log("card_catalog／KV 沒有全部回讀一致，停");process.exit(1)}' $M
node scripts/spotify-link.mjs $M --write | tail -3
node scripts/publish-manifest.mjs $M --write-preview | tail -2
node scripts/fetch-apple-album-urls.mjs | tail -1 || true
node scripts/build-apple-audio-runtime-map.mjs | tail -1
node scripts/publish-manifest.mjs $M --write-pool | tail -2
node scripts/build-seed-genres.mjs | tail -1
node scripts/mark-manifest-published.mjs $M --catalog --kv --preview | tail -1
sleep 95
node scripts/verify-album-onboarding.mjs $M --published 2>&1 | grep -E 'ERROR|error' | tail -8

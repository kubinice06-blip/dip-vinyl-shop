#!/usr/bin/env bash
# 聽感對來源第二段上線：bash …/sound3-ship.sh <名稱> <份…>   （審完才跑）匯出 → KV → 回讀與前台 → 同步 onboarding manifest
set -euo pipefail; cd "$(dirname "$0")/../../.."; export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
D=batch-progress/desc-plain-20261224; n=$1; shift; f=(); for p in "$@"; do f+=("$D/s3/out/$p.txt"); done; mkdir -p $D/s3/rows
node $D/tools/sound-apply.mjs rows $D/s3/cards.json $D/s3/rows/$n.json $D/s3/rows/$n-log.json "${f[@]}"
node scripts/kv-token-check.mjs | tail -1
node $D/tools/pub.mjs put "sound3-$n" $D/s3/rows/$n.json; sleep 80
node $D/tools/pub.mjs verify "sound3-$n" $D/s3/rows/$n.json; node $D/tools/pub.mjs manifest "sound3-$n" $D/s3/rows/$n.json --write
echo "$n $*" >> $D/s3/shipped.txt

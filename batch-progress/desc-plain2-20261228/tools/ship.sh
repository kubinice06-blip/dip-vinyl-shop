#!/usr/bin/env bash
# 上線：bash …/ship.sh <名稱> pNNN …   （審完才跑）匯出 → KV → 回讀與前台 → 同步 onboarding manifest
set -euo pipefail; cd "$(dirname "$0")/../../.."; export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
D=batch-progress/desc-plain2-20261228; P=batch-progress/desc-plain-20261224/tools/pub.mjs; n=$1; shift
node $D/tools/w.mjs rows "$n" "$@"; node scripts/kv-token-check.mjs | tail -1
node $P put "$n" $D/rows/$n.json; sleep 80
node $P verify "$n" $D/rows/$n.json; node $P manifest "$n" $D/rows/$n.json --write
echo "$n $*" >> $D/shipped.txt

#!/usr/bin/env bash
# 建 manifest → 找 Spotify（額度用完會標待補）→ 上架。bash …/12-batch.sh 2 3 4
cd "$(dirname "$0")/../.."; export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
for b in "$@"; do M=onboarding-manifest-newtone-b$(printf %02d $b).json
 node batch-progress/newtone-20261228/09-manifest.mjs $b | tail -2 | cut -c1-600
 node scripts/spotify-link.mjs $M --minutes=6 2>&1 | tail -4
 echo "── 第 $b 批待審"; node scripts/spotify-link.mjs $M --show 2>&1 | grep -E '^#|疑點|版權' | cut -c1-200
done

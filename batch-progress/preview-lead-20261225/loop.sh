#!/bin/bash
# 循環：更新「還需要星號」清單 → 抓；前面幾支都跑完、最後一輪用 --final 收尾
P=/tmp/claude-0/s/856414664573/scratchpad/pp; cd /home/user/dip-vinyl-shop
while true; do
  F=""; grep -q finished $P/top2.log 2>/dev/null && grep -q finished $P/deezer.log && grep -q finished $P/apple.log && F=--final
  node $P/need.mjs $F; node scripts/popular-preview.mjs amp $P --only=$P/need-amp.json
  [ -n "$F" ] && break; sleep 60
done; echo ALLDONE

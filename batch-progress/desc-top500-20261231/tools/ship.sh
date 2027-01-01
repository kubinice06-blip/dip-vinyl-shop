#!/bin/bash
# 上線一批：ship.sh <名稱> gNN gNN；回讀另跑 verify
set -e; D=batch-progress/desc-top500-20261231; P=batch-progress/desc-plain-20261224/tools/pub.mjs; n=$1; shift
node $D/tools/w.mjs check "$@" | tee /tmp/ship.log | grep -E "✗|✓"; ! grep -q "✗" /tmp/ship.log || { echo 有硬傷，先修; exit 1; }; node $D/tools/w.mjs rows $n "$@"; node $P put top-$n $D/rows/$n.json; node $P manifest top-$n $D/rows/$n.json --write

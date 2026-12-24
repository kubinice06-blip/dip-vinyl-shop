#!/bin/bash
# 12-24：sp-mbrel 抓到原盤曲目的卡，陸續交給 sp-lb --mbrel（每兩分鐘一輪，只做新卡）；
# sp-mbrel 跑完、而且 sp-lb 再也沒有新卡可做時結束（在 sp-lb-mbrel.log 寫 finished）。
cd "$(dirname "$0")"
while true; do
  out=$(node sp-lb.mjs --mbrel 2>&1 | tee -a sp-lb-mbrel.log | tail -1)
  if grep -q "sp-mbrel done" sp-mbrel.log 2>/dev/null && echo "$out" | grep -q "sp-lb done (mbrel) 0,"; then echo "sp-mbrel-chain finished" >> sp-lb-mbrel.log; break; fi
  sleep 120
done

#!/bin/bash
# 主線審稿：印有加新字的卡（只印新文，舊文縮短）。用法：sound-review.sh b10 b11 …（repo 根執行）
D=batch-progress/desc-plain-20261224
for b in "$@"; do echo "=== $b"; node $D/tools/sound-apply.mjs show $D/s2/cards.json $D/s2/in/$b.txt $D/s2/out/$b.txt --new | awk 'BEGIN{RS="";ORS="\n"} /\n \+/||/\n !/||/ fix /||/✗/{print}' | grep -v -e "^ −" -e "^· "; done

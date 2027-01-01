#!/bin/bash
# 天賦樹試算 4／4：三種打法（照他說的出、信他也看數字、一直只出自己那一派）平行量，約一分鐘。
#   GL=<引擎複本> REC=<局面資料夾> OUT=<暫存資料夾> EHP=8 bash all.sh "<點法,點法…>" ['<數字 JSON，蓋掉 TRK>'] [派…]
D=$(cd "$(dirname "$0")" && pwd); L=$1; K="${2:-{\}}"; shift; shift; P="${@:-h c o}"; mkdir -p "$OUT"
for f in $P; do for w in nov tru own; do echo "$f $w"; done; done | D="$D" K="$K" L="$L" xargs -P 5 -I{} bash -c 'set -- {}; timeout 110 node "$D/play.cjs" $1 $2 "$L" "$K" > "$OUT/$1-$2.txt" 2>&1'
for f in $P; do for w in nov tru own; do cut -c1-170 "$OUT/$f-$w.txt"; done; done

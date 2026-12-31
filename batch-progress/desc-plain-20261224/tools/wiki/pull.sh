#!/bin/bash
# 協調端：把子工作階段分支上的研究稿取回來並驗一遍（repo 根執行）
D=batch-progress/desc-plain-20261224; git fetch -q origin
for i in 1 2 3 4 5 6 7 8 9; do B=origin/claude/desc-r-facts-$i; git rev-parse -q --verify $B >/dev/null || continue; for f in $(git ls-tree --name-only $B $D/r/facts/); do c=$(basename $f .json); n=${c#r}; [ $n -lt 46 ] && continue; [ -f $f ] && [ -f $D/r/out/$c.json ] && continue; git show $B:$f > $f; echo "$c $(node $D/tools/r.mjs facts $c | tail -1)"; done; done

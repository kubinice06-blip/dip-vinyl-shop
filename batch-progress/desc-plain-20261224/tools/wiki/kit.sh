#!/bin/bash
# 重建指定份的維基底稿：bash …/tools/wiki/kit.sh <暫存目錄> r38 r39 …（repo 根執行，約 2–4 分鐘，會自動照 Retry-After 等）
set -e; S=$1; shift; T=batch-progress/desc-plain-20261224/tools; W=$(cd $T/wiki && pwd)
node $T/r.mjs kit "$S" "$@"; node $W/wiki.mjs "$S" guess; node $W/wiki.mjs "$S" search; node $W/wiki.mjs "$S" artist; node $W/pack.mjs "$S"
node $W/native.mjs "$S" x ja zh ko de fr it es pt pl cs ru el sv fi da no nl hu ro th hr; node $T/r.mjs fill "$S" "$@"

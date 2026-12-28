#!/usr/bin/env bash
# 一批或多批上架後：情緒座標 → 子曲風表 → 分類封面池 → 刻度 → 前台情緒檔 → 藝人介紹分片
set -euo pipefail; cd "$(dirname "$0")/../.."; export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
python3 batch-progress/newtone-20261228/16-scores.py "$@"
node scripts/build-genre-tree.mjs --pull --write | tail -4 | cut -c1-300
node scripts/build-draw-covers.mjs --pull --write | tail -2 | cut -c1-300
node batch-progress/mood-axes/build-priors.mjs | tail -1 | cut -c1-200
node batch-progress/mood-axes/build-scale.mjs v0 | grep -E '"n"|anchors'
node scripts/build-card-moods.mjs | tail -3 | cut -c1-300
node scripts/build-artist-intros.mjs | tail -1

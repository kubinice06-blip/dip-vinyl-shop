#!/usr/bin/env bash
# 提交已上線的份：bash …/save.sh "訊息"   只收本線產物＋被同步的 onboarding manifest，逐檔加入，不用 git add -A
set -euo pipefail; cd "$(dirname "$0")/../../.."; D=batch-progress/desc-plain2-20261228
git fetch -q origin main; echo "落後 main $(git rev-list --count HEAD..origin/main) 筆"
git status --short -uall | awk '{print $2}' | grep -E "^($D/|batch-progress/desc-plain-20261224/(kv-before-|s3/|prompt-sound3|tools/)|\.gitignore$|onboarding-manifest-)" | while read -r f; do git add -- "$f"; done
git status --short | grep -vE '^[AMD]  ' || true
git commit -q -m "$1" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_014QkoBAS2Mi99MBSwjXkTs9"
git push -q -u origin claude/remote-runbook-album-onboarding-mszieh && git log --oneline -1

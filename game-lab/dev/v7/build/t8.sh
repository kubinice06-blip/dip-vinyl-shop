#!/usr/bin/env bash
# t8.sh — v7 量尺 T8：v7 全關時，sim 的 JSON 與 origin/main 逐位元相同（dev/v7/SPEC.md §1、§3）。
#
# 2026-12-10 起比的是「引擎與 sim 沒變」：店主試玩回饋二把老闆送的四張與序章教學課表換了（每一手出最高軸；內容改動、不是規則改動），
#   --v7 off 的 JSON 直接比一定不一樣。所以現在的 sim 多吃 --t8base：把 C.gifts 與 C.tutorial 換回基準那一份（從基準的 content.js 抽成
#   $BASE/t8base.json）再跑，輸出要跟基準逐位元相同。換回去的只有這兩塊；卡池、箱子、客人、數字都是現在的。
#   （說明另見 dev/v7/build/NOTES.md 最後一節「T8 現在在比什麼」。）
#
# 用法（在 repo 任何地方都可以跑）：
#   bash game-lab/dev/v7/build/t8.sh            # 會讀的＋新手、n=60（每一棒結束前必跑；約 20 秒）
#   T8_N=200 bash game-lab/dev/v7/build/t8.sh   # 換 n（基準沒有就當場重跑一份）
#   T8_REF=<commit> bash …/t8.sh                # 換基準的 commit（預設＝開工時的 origin/main，見下面 REF）
#   T8_DIR=<暫存資料夾> bash …/t8.sh            # 基準與輸出放哪（預設 $TMPDIR 或 /tmp 底下的 dip-v7-t8；不放 repo）
#
# 做什麼：
#   1. 基準：git archive <REF> game-lab 解到 $T8_DIR/base-<REF 前 12 碼>/，用「那一份」的 sim.mjs 跑
#        node sim.mjs --n <N> --mode runs --flows smart --policies thoughtful,novice --json base-n<N>.json
#      （已經有就不重跑；n=60／200 的 sha256 釘在下面，對不上＝基準壞了，直接失敗）。
#   2. 現在的工作區：同一行指令多加 --v7 off --v8 off --t8base $BASE/t8base.json（基準那份 content.js 的 C.gifts＋C.tutorial）。
#      （v8 起 C.v8.on 是 true：dev/v8/SPEC.md §1「--v8 off（以及 --v7 off）時 sim JSON 與基準逐位元相同」，所以也要給 --v8 off）
#   3. cmp 兩份 JSON。不一樣＝印出前幾處差異、exit 1。
#   sim 自己的門檻沒過會 exit 1（n=60 本來就有三條不過），這裡不看它的結束碼，只看 JSON 有沒有寫出來。
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAB="$(cd "$HERE/../../.." && pwd)"          # game-lab
REPO="$(cd "$LAB/.." && pwd)"
REF="${T8_REF:-6ea4269af1f4ada9528ed22e7f36da972a1145c6}"   # 開工時的 origin/main（v7 分支的起點）
N="${T8_N:-60}"
DIR="${T8_DIR:-${TMPDIR:-/tmp}/dip-v7-t8}"
ARGS=(--n "$N" --mode runs --flows smart --policies thoughtful,novice)
declare -A PIN=(
  [60]=53bc66ecedd098f459e6c00e9f4175804baf7a9395e139b1dbab0cdd4730a52c
  [200]=04ce7244318eb56a9fb9ffbe43708075b5582d3485a0ee4c8efcf2cb86520fcf
)
BASE="$DIR/base-${REF:0:12}"
mkdir -p "$BASE" "$DIR/out" || { echo "T8：開不了暫存資料夾 $DIR"; exit 2; }

if [ ! -f "$BASE/game-lab/sim.mjs" ]; then
  git -C "$REPO" cat-file -e "$REF^{commit}" 2>/dev/null || git -C "$REPO" fetch -q origin main || true
  git -C "$REPO" archive "$REF" game-lab | tar -x -C "$BASE" || { echo "T8：取不到基準 $REF 的 game-lab（git archive 失敗）"; exit 2; }
fi
BJ="$BASE/base-n$N.json"
if [ ! -s "$BJ" ]; then
  node "$BASE/game-lab/sim.mjs" "${ARGS[@]}" --json "$BJ" > "$BASE/base-n$N.txt" 2>&1
  [ -s "$BJ" ] || { echo "T8：基準 sim 沒有寫出 JSON（看 $BASE/base-n$N.txt）"; exit 2; }
fi
SUM="$(sha256sum "$BJ" | cut -d' ' -f1)"
if [ "$REF" = "6ea4269af1f4ada9528ed22e7f36da972a1145c6" ] && [ -n "${PIN[$N]:-}" ] && [ "$SUM" != "${PIN[$N]}" ]; then
  echo "T8：基準 JSON 的 sha256 跟釘住的不一樣（$SUM ≠ ${PIN[$N]}）；刪掉 $BASE 重跑"; exit 2
fi

# 基準那份的老闆四張＋教學課表（現在的 sim 用 --t8base 換回去）
TB="$BASE/t8base.json"
if [ ! -s "$TB" ]; then
  node -e 'const C = require(process.argv[1]); require("fs").writeFileSync(process.argv[2], JSON.stringify({ gifts: C.gifts, tutorial: C.tutorial }));' "$BASE/game-lab/content.js" "$TB" \
    || { echo "T8：抽不出基準的 C.gifts／C.tutorial（$BASE/game-lab/content.js）"; exit 2; }
fi

WJ="$DIR/out/off-n$N.json"
rm -f "$WJ"
node "$LAB/sim.mjs" "${ARGS[@]}" --v7 off --v8 off --t8base "$TB" --json "$WJ" > "$DIR/out/off-n$N.txt" 2>&1
[ -s "$WJ" ] || { echo "T8 沒過：現在的 sim（--v7 off）沒有寫出 JSON"; tail -5 "$DIR/out/off-n$N.txt"; exit 1; }

if cmp -s "$BJ" "$WJ"; then
  echo "T8 過：--v7 off、--v8 off、老闆四張與教學課表換回基準之後，sim JSON 與基準逐位元相同（會讀的＋新手、n=$N；基準 ${REF:0:12}；sha256 ${SUM:0:16}…）"
  exit 0
fi
echo "T8 沒過：--v7 off（老闆四張與教學課表已換回基準）的 sim JSON 與基準不同（n=$N；基準 $BJ、現在 $WJ）"
cmp "$BJ" "$WJ" | head -1
diff <(cat "$BJ") <(cat "$WJ") | head -20
exit 1

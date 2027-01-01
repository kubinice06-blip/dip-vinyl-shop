#!/usr/bin/env bash
# t8.sh — v7 量尺 T8：v7 全關時，sim 的 JSON 與 origin/main 逐位元相同（dev/v7/SPEC.md §1、§3）。
#
# 2026-12-10 起比的是「引擎與 sim 沒變」：店主試玩回饋二把老闆送的四張與序章教學課表換了（每一手出最高軸；內容改動、不是規則改動），
#   --v7 off 的 JSON 直接比一定不一樣。所以現在的 sim 多吃 --t8base：把 C.gifts 與 C.tutorial 換回基準那一份（從基準的 content.js 抽成
#   $BASE/t8base.json）再跑，輸出要跟基準逐位元相同。換回去的只有這兩塊；卡池、箱子、客人、數字都是現在的。
#   （說明另見 dev/v7/build/NOTES.md 最後一節「T8 現在在比什麼」。）
#
# 2026-12-22 起卡片檔也固定（POOL）：主站主類別更正讓遊戲卡池換了 59 張曲風、50 張箱子（b2aa808b8），是內容改動、不是規則改動。
#   現在的 game-lab 複製一份到 $OUT/now，cards.js／cards-pool.js／cards-media.json／bins.js 換回更正前那一份再跑（T8_POOL=now＝不換；T8_POOL=<commit>＝換別的一份）。
#   同一天店主「避免出現跟黑膠唱片無關的詞」改了畫面上的字：比之前先用 dev/v9/build/words-back.mjs 把純文字的那幾塊換回基準那一句，數字與其他地方照樣逐位元比。
#
# 用法（在 repo 任何地方都可以跑）：
#   bash game-lab/dev/v7/build/t8.sh            # 會讀的＋新手、n=60（每一棒結束前必跑；約 20 秒）
#   T8_N=200 bash game-lab/dev/v7/build/t8.sh   # 換 n（基準沒有就當場重跑一份）
#   T8_REF=<commit> bash …/t8.sh                # 換基準的 commit（預設＝開工時的 origin/main，見下面 REF）
#   T8_DIR=<暫存資料夾> bash …/t8.sh            # 基準與輸出放哪（預設 $TMPDIR 或 /tmp 底下的 dip-v7-t8；不放 repo）
#
# 幾個工作樹可以同時跑、共用同一個 $T8_DIR（預設那個就是全機共用的；2026-12-13 v9 三條線並行時改的，比照 dev/v9/build/t9.sh）：
#   基準（$T8_DIR/base-<REF 前 12 碼>/）大家共用、只做一次：先在自己的資料夾做完整份，再一次搬到位（rename），別人不會讀到做到一半的。
#   這一次跑的輸出放自己的資料夾 $T8_DIR/t8-out.XXXXXX/（mktemp），不跟任何人共用檔名。過了＝收掉；沒過或中途出錯＝留著，最後印出路徑（看完可以刪）。
#   留下來超過一天的 t8-out.* 開跑時順手清掉。
#
# 做什麼：
#   1. 基準：git archive <REF> game-lab 解到 $T8_DIR/base-<REF 前 12 碼>/，用「那一份」的 sim.mjs 跑
#        node sim.mjs --n <N> --mode runs --flows smart --policies thoughtful,novice --json base-n<N>.json
#      （已經有就不重跑；n=60／200 的 sha256 釘在下面，對不上＝基準壞了，直接失敗）。
#   2. 現在的工作區：同一行指令多加 --v7 off --v8 off --v9 off --t8base $BASE/t8base.json（基準那份 content.js 的 C.gifts＋C.tutorial）。
#      （v8 起 C.v8.on 是 true：dev/v8/SPEC.md §1「--v8 off（以及 --v7 off）時 sim JSON 與基準逐位元相同」，所以也要給 --v8 off）
#      （v9 對決線起 C.v9.duel 的規則開著，同理也要給 --v9 off：dev/v9/SPEC.md 總則 5；v9 的客人數字不看 v7，只關 v7 的一趟還是吃得到 v9）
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
POOL="${T8_POOL:-453ec1a021a8d654d8c1fa01a436c80572a5dab2}"   # 卡池更正前的最後一筆（見檔頭）
declare -A PIN=(
  [60]=53bc66ecedd098f459e6c00e9f4175804baf7a9395e139b1dbab0cdd4730a52c
  [200]=04ce7244318eb56a9fb9ffbe43708075b5582d3485a0ee4c8efcf2cb86520fcf
)
BASE="$DIR/base-${REF:0:12}"
mkdir -p "$BASE" || { echo "T8：開不了暫存資料夾 $DIR"; exit 2; }
# 這一次跑的輸出：每次一個自己的資料夾。$DIR 預設是全機共用的，幾個工作樹同時跑時不可以寫同一個檔名（會比到別人的 JSON：好的判沒過、壞的判過）。
#   過了＝收掉（KEEP=0）；沒過或中途出錯＝留著，結束時印出路徑。之前留下來超過一天的順手清掉。
find "$DIR" -maxdepth 1 -type d -name 't8-out.*' -mmin +1440 -exec rm -rf {} + 2>/dev/null
OUT="$(mktemp -d "$DIR/t8-out.XXXXXX")" || { echo "T8：開不了這一次的輸出資料夾（$DIR/t8-out.XXXXXX）"; exit 2; }
KEEP=1
cleanup() {
  if [ "$KEEP" = 0 ]; then rm -rf "$OUT"
  elif ! rmdir "$OUT" 2>/dev/null; then echo "T8：這一次的輸出留在 $OUT（看完可以刪）"; fi
}
trap cleanup EXIT

# 基準的 game-lab：先解到自己的資料夾，整份解完再一次搬到位（rename）。別的工作樹同時跑時不會讀到解到一半的；別人先搬好了＝用那一份（同一個 commit，內容一樣）
if [ ! -f "$BASE/game-lab/sim.mjs" ]; then
  git -C "$REPO" cat-file -e "$REF^{commit}" 2>/dev/null || git -C "$REPO" fetch -q origin main || true
  mkdir "$OUT/base" && git -C "$REPO" archive "$REF" game-lab | tar -x -C "$OUT/base" || { rm -rf "$OUT/base"; echo "T8：取不到基準 $REF 的 game-lab（git archive 失敗）"; exit 2; }
  mv -T "$OUT/base/game-lab" "$BASE/game-lab" 2>/dev/null
  rm -rf "$OUT/base"
  [ -f "$BASE/game-lab/sim.mjs" ] || { echo "T8：基準的 game-lab 放不進 $BASE（裡面有以前解到一半的；刪掉 $BASE 重跑）"; exit 2; }
fi
# 基準 JSON：先寫進 $OUT，整份寫完才搬進共用的 $BASE（rename；同時在跑的人不會讀到寫到一半的。兩邊都搬＝同一份內容蓋過去）
BJ="$BASE/base-n$N.json"
if [ ! -s "$BJ" ]; then
  node "$BASE/game-lab/sim.mjs" "${ARGS[@]}" --json "$OUT/base-n$N.json" > "$OUT/base-n$N.txt" 2>&1
  [ -s "$OUT/base-n$N.json" ] || { echo "T8：基準 sim 沒有寫出 JSON（看 $OUT/base-n$N.txt；基準的檔不齊的話刪掉 $BASE 重跑）"; exit 2; }
  mv -f "$OUT/base-n$N.txt" "$BASE/base-n$N.txt"
  mv -f "$OUT/base-n$N.json" "$BJ" || { echo "T8：基準 JSON 搬不進 $BASE"; exit 2; }
fi
SUM="$(sha256sum "$BJ" | cut -d' ' -f1)"
if [ "$REF" = "6ea4269af1f4ada9528ed22e7f36da972a1145c6" ] && [ -n "${PIN[$N]:-}" ] && [ "$SUM" != "${PIN[$N]}" ]; then
  echo "T8：基準 JSON 的 sha256 跟釘住的不一樣（$SUM ≠ ${PIN[$N]}）；刪掉 $BASE 重跑"; exit 2
fi

# 基準那份的老闆四張＋教學課表（現在的 sim 用 --t8base 換回去）
TB="$BASE/t8base.json"
if [ ! -s "$TB" ]; then
  node -e 'const C = require(process.argv[1]); require("fs").writeFileSync(process.argv[2], JSON.stringify({ gifts: C.gifts, tutorial: C.tutorial }));' "$BASE/game-lab/content.js" "$OUT/t8base.json" \
    && mv -f "$OUT/t8base.json" "$TB" \
    || { echo "T8：抽不出基準的 C.gifts／C.tutorial（$BASE/game-lab/content.js）"; exit 2; }
fi

# 現在的 game-lab＋更正前的卡片檔（見檔頭「卡片檔也固定」）
NOW="$LAB"
if [ "$POOL" != now ]; then
  NOW="$OUT/now/game-lab"
  mkdir -p "$NOW" && cp "$LAB"/*.js "$LAB"/*.mjs "$LAB"/*.json "$NOW/" || { echo "T8：複製不了現在的 game-lab 到 $NOW"; exit 2; }
  for f in cards.js cards-pool.js cards-media.json bins.js; do
    git -C "$REPO" show "$POOL:game-lab/$f" > "$NOW/$f" || { echo "T8：這個 repo 找不到 $POOL 的 $f（先 git fetch origin claude/v7-fun）"; exit 2; }
  done
fi

WJ="$OUT/off-n$N.json"
# v9 起 C.v9 有規則開著（sim 的 report 會多 v9 這個鍵）：比照 --v8 off，也要給 --v9 off（dev/v9/SPEC.md 總則 5）
node "$NOW/sim.mjs" "${ARGS[@]}" --v7 off --v8 off --v9 off --t8base "$TB" --json "$WJ" > "$OUT/off-n$N.txt" 2>&1
[ -s "$WJ" ] || { echo "T8 沒過：現在的 sim（--v7 off）沒有寫出 JSON"; tail -5 "$OUT/off-n$N.txt"; exit 1; }

if ! cmp -s "$BJ" "$WJ"; then            # 只有畫面上的字不同＝換回基準那一句再比（見檔頭）；換不了＝照原檔比
  WB="$OUT/off-n$N-words.json"
  node "$HERE/../../v9/build/words-back.mjs" "$BJ" "$WJ" "$WB" && [ -s "$WB" ] && WJ="$WB"
fi
if cmp -s "$BJ" "$WJ"; then
  KEEP=0
  echo "T8 過：--v7 off、--v8 off、--v9 off、老闆四張與教學課表換回基準之後，sim JSON 與基準逐位元相同（會讀的＋新手、n=$N；基準 ${REF:0:12}；sha256 ${SUM:0:16}…）"
  exit 0
fi
echo "T8 沒過：--v7 off（老闆四張與教學課表已換回基準）的 sim JSON 與基準不同（n=$N；基準 $BJ、現在 $WJ）"
cmp "$BJ" "$WJ" | head -1
diff <(cat "$BJ") <(cat "$WJ") | head -20
exit 1

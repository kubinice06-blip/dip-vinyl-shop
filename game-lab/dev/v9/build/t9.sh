#!/usr/bin/env bash
# t9.sh — v9 量尺 T9：--v9 off 時，sim 的 JSON 與基準逐位元相同（dev/v9/SPEC.md 總則 5、1-4；比照 dev/v7/build/t8.sh）。
#
# 用法（在 repo 任何地方都可以跑）：
#   bash game-lab/dev/v9/build/t9.sh            # 會讀的＋新手、n=60（每一棒結束前必跑；基準已經有的話約 2 分鐘，第一次約 3 分鐘）
#   T9_N=200 bash game-lab/dev/v9/build/t9.sh   # 換 n（基準沒有就當場重跑一份）
#   T9_REF=<commit> bash …/t9.sh                # 換基準的 commit（預設＝v9 開工時的 HEAD，見下面 REF）
#   T9_DIR=<暫存資料夾> bash …/t9.sh            # 基準與輸出放哪（預設 $TMPDIR 或 /tmp 底下的 dip-v9-t9；不放 repo）
#   T9_SEQ=1 bash …/t9.sh                       # 一次只跑一支 sim（預設幾支一起跑；機器很忙時用）
#
# 幾個工作樹可以同時跑、共用同一個 $T9_DIR（預設那個就是全機共用的）：
#   基準（$T9_DIR/base-<REF 前 12 碼>/）大家共用、只做一次：先在自己的資料夾做完整份，再一次搬到位（rename），別人不會讀到做到一半的。
#   這一次跑的輸出放自己的資料夾 $T9_DIR/t9-out.XXXXXX/（mktemp），不跟任何人共用檔名。全過＝收掉；沒過或中途出錯＝留著，最後印出路徑（看完可以刪）。
#   留下來超過一天的 t9-out.* 開跑時順手清掉。
#
# 做什麼：
#   1. 基準：git archive <REF> game-lab 解到 $T9_DIR/base-<REF 前 12 碼>/，用「那一份」的 sim.mjs 跑兩份（已經有就不重跑）：
#        (a) node sim.mjs --n <N> --mode runs --flows smart --policies thoughtful,novice --json base-a-n<N>.json          （預設：v7、v8 照 content 開著）
#        (b) 同一行多加 --v7 off --v8 off                                             --json base-b-n<N>.json          （v7、v8 全關）
#      n=60 的 sha256 釘在下面，對不上＝基準壞了，直接失敗。
#   2. 現在的工作區：
#        (a) 同 1(a) 多加 --v9 off                      → 要跟 base-a 逐位元相同
#        (b) 同 1(b) 多加 --v9 off                      → 要跟 base-b 逐位元相同
#        (c) 同 1(a)（不加 --v9＝照 content，v9 開著）   → 對決線的檢查：JSON 寫得出來、鐵則例外 0、跟 base-a 不一樣（見下面）
#   3. cmp。(a)(b) 任何一組不一樣＝印出前幾處差異、exit 1。
#   sim 自己的門檻沒過會 exit 1（n=60 本來就有幾條不過），這裡不看它的結束碼，只看 JSON 有沒有寫出來。
#
# (c)：底座那一步是「--v9 all 也要跟基準一樣」（那時 C.v9 一條規則都沒有）。對決線在 C.v9.duel 打開規則之後（dev/v9/build/NOTES-DUEL.md）改寫成：
#   照 content 跑同一行（v9 開著）→ sim 跑得完、JSON 寫得出來；report.v9duel（對決線的三個數）在、有舉牌的手 > 0、鐵則例外（iron）＝0；
#   而且 JSON 跟 base-a 不一樣（規則真的有生效；一樣＝規則沒接上）。content 沒開 duel.raise（之後主線關掉的話）＝這一組略過、算過。
#   (a)、(b) 永遠留著。別的線要比自己的東西＝照這個樣子再加一組，不要改 (a)(b)。
#   天賦線的黃金（規則開著、板子空的＝拿掉 report.v9 之後跟 --v9 off 逐位元相同）在 dev/v9/build/t9-tal.sh（用 --v9 tal，不受對決線影響）；
#   預覽分支合天賦時把底座的 (c)（--v9 all 要跟基準一樣）拿掉、這裡的 (c) 是對決線改寫過的那一版，合進對決線時留這一版（照 content 跑＝對決＋天賦的規則都開著、板子空的）。
#   之後如果有哪條線動了 v9 以外的內容（卡池、客人、老闆送的牌、教學課表），--v9 off 也會跟基準不一樣，那是內容改動不是規則改動：
#   照 t8.sh 的做法（sim 的 --t8base 把那幾塊換回基準那一份）另外處理，不要改這裡的比法。
#   2026-12-22 起 (a)(b) 的卡片檔固定（POOL）：主站主類別更正讓遊戲卡池換了 59 張曲風、50 張箱子（b2aa808b8），是內容改動。
#   所以 (a)(b)＝現在的 game-lab 複製一份到 $OUT/now，cards.js／cards-pool.js／cards-media.json／bins.js 換回更正前那一份再跑；(c) 用現在的卡池。
#   T9_POOL=now＝不換回去（看現在的卡池跟基準差多少，一定不一樣）；T9_POOL=<commit>＝換別的一份。
#   2026-12-22 店主「避免出現跟黑膠唱片無關的詞」改了畫面上的字（sim 的 JSON 會把那幾塊字一起寫進去）：(a)(b) 比之前先用 words-back.mjs
#   把「純文字的那幾塊」換回基準那一句，數字、鍵、陣列長度與其他字串一個都不碰，換完照樣逐位元比。
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAB="$(cd "$HERE/../../.." && pwd)"          # game-lab
REPO="$(cd "$LAB/.." && pwd)"
REF="${T9_REF:-e5798c6899d0f29a8c4992f86940fed12f278786}"   # v9 開工時的 HEAD（設計輪文件與 SPEC.md 那一筆；底座、對決、天賦、盆栽都從這裡起）
N="${T9_N:-60}"
DIR="${T9_DIR:-${TMPDIR:-/tmp}/dip-v9-t9}"
ARGS=(--n "$N" --mode runs --flows smart --policies thoughtful,novice)
OFF78=(--v7 off --v8 off)
POOL="${T9_POOL:-453ec1a021a8d654d8c1fa01a436c80572a5dab2}"   # 卡池更正前的最後一筆（見檔頭）
declare -A PIN=(
  [a60]=9de5954ad51d31918043d293d7e7cb4b0588c03a047952f0550e3b01bcb3db4c
  [b60]=fa9be76721eda57a6c2918a7e26bf31db2851dbaa26dcb21b672e316c9468a98
)
BASE="$DIR/base-${REF:0:12}"
mkdir -p "$BASE" || { echo "T9：開不了暫存資料夾 $DIR"; exit 2; }
# 這一次跑的輸出：每次一個自己的資料夾。$DIR 預設是全機共用的，幾個工作樹同時跑時不可以寫同一個檔名（會比到別人的 JSON：好的判沒過、壞的判過）。
#   全過＝收掉（KEEP=0）；沒過或中途出錯＝留著，結束時印出路徑。之前留下來超過一天的順手清掉。
find "$DIR" -maxdepth 1 -type d -name 't9-out.*' -mmin +1440 -exec rm -rf {} + 2>/dev/null
OUT="$(mktemp -d "$DIR/t9-out.XXXXXX")" || { echo "T9：開不了這一次的輸出資料夾（$DIR/t9-out.XXXXXX）"; exit 2; }
KEEP=1
cleanup() {
  if [ "$KEEP" = 0 ]; then rm -rf "$OUT"
  elif ! rmdir "$OUT" 2>/dev/null; then echo "T9：這一次的輸出留在 $OUT（看完可以刪）"; fi
}
trap cleanup EXIT

# 基準的 game-lab：先解到自己的資料夾，整份解完再一次搬到位（rename）。別的工作樹同時跑時不會讀到解到一半的；別人先搬好了＝用那一份（同一個 commit，內容一樣）
if [ ! -f "$BASE/game-lab/sim.mjs" ]; then
  git -C "$REPO" cat-file -e "$REF^{commit}" 2>/dev/null || { echo "T9：這個 repo 找不到基準 $REF（先 git fetch）"; exit 2; }
  mkdir "$OUT/base" && git -C "$REPO" archive "$REF" game-lab | tar -x -C "$OUT/base" || { rm -rf "$OUT/base"; echo "T9：取不到基準 $REF 的 game-lab（git archive 失敗）"; exit 2; }
  mv -T "$OUT/base/game-lab" "$BASE/game-lab" 2>/dev/null
  rm -rf "$OUT/base"
  [ -f "$BASE/game-lab/sim.mjs" ] || { echo "T9：基準的 game-lab 放不進 $BASE（裡面有以前解到一半的；刪掉 $BASE 重跑）"; exit 2; }
fi

# 現在的 game-lab＋更正前的卡片檔（見檔頭「卡片檔固定」）
NOW="$LAB"
if [ "$POOL" != now ]; then
  NOW="$OUT/now/game-lab"
  mkdir -p "$NOW" && cp "$LAB"/*.js "$LAB"/*.mjs "$LAB"/*.json "$NOW/" || { echo "T9：複製不了現在的 game-lab 到 $NOW"; exit 2; }
  for f in cards.js cards-pool.js cards-media.json bins.js; do
    git -C "$REPO" show "$POOL:game-lab/$f" > "$NOW/$f" || { echo "T9：這個 repo 找不到 $POOL 的 $f（先 git fetch origin claude/v7-fun）"; exit 2; }
  done
fi

# 要跑的 sim：名字｜sim.mjs｜輸出 JSON｜多加的旗標…（基準已經有 JSON 的不重跑；現在的工作區每次都重跑）。全部先寫進 $OUT；基準的那兩份跑完再搬進 $BASE
JOBS=()
[ -s "$BASE/base-a-n$N.json" ] || JOBS+=("base-a|$BASE/game-lab/sim.mjs|$OUT/base-a-n$N.json|")
[ -s "$BASE/base-b-n$N.json" ] || JOBS+=("base-b|$BASE/game-lab/sim.mjs|$OUT/base-b-n$N.json|${OFF78[*]}")
JOBS+=("now-a|$NOW/sim.mjs|$OUT/a-off-n$N.json|--v9 off")
JOBS+=("now-b|$NOW/sim.mjs|$OUT/b-off-n$N.json|${OFF78[*]} --v9 off")
JOBS+=("now-c|$LAB/sim.mjs|$OUT/c-on-n$N.json|")                   # 對決線：照 content（v9 開著；見檔頭 (c)）
run_one() {
  local name sim json extra
  IFS='|' read -r name sim json extra <<< "$1"
  # shellcheck disable=SC2086
  node "$sim" "${ARGS[@]}" $extra --json "$json" > "${json%.json}.txt" 2>&1
  return 0
}
for j in "${JOBS[@]}"; do
  if [ -n "${T9_SEQ:-}" ]; then run_one "$j"; else run_one "$j" & fi
done
wait

for k in a b; do
  BJ="$BASE/base-$k-n$N.json"; NJ="$OUT/base-$k-n$N.json"
  if [ -e "${NJ%.json}.txt" ]; then          # 這一次有重跑基準：整份寫完才搬進共用的 $BASE（rename；同時在跑的人不會讀到寫到一半的。兩邊都搬＝同一份內容蓋過去）
    [ -s "$NJ" ] || { echo "T9：基準 sim（$k）沒有寫出 JSON（看 ${NJ%.json}.txt；基準的檔不齊的話刪掉 $BASE 重跑）"; exit 2; }
    mv -f "${NJ%.json}.txt" "${BJ%.json}.txt"
    mv -f "$NJ" "$BJ" || { echo "T9：基準 JSON（$k）搬不進 $BASE"; exit 2; }
  fi
  [ -s "$BJ" ] || { echo "T9：沒有基準 JSON（$BJ）"; exit 2; }
  SUM="$(sha256sum "$BJ" | cut -d' ' -f1)"
  if [ "$REF" = "e5798c6899d0f29a8c4992f86940fed12f278786" ] && [ -n "${PIN[$k$N]:-}" ] && [ "$SUM" != "${PIN[$k$N]}" ]; then
    echo "T9：基準 JSON（$k）的 sha256 跟釘住的不一樣（$SUM ≠ ${PIN[$k$N]}）；刪掉 $BASE 重跑"; exit 2
  fi
done

FAIL=0
# check <名字> <基準 JSON> <現在的 JSON> <說明>
check() {
  local name="$1" bj="$2" wj="$3" what="$4"
  if [ ! -s "$wj" ]; then echo "T9 沒過（$name）：現在的 sim（$what）沒有寫出 JSON"; tail -5 "${wj%.json}.txt"; FAIL=1; return; fi
  if ! cmp -s "$bj" "$wj"; then            # 只有畫面上的字不同＝換回基準那一句再比（見檔頭）；換不了＝照原檔比
    local wb="${wj%.json}-words.json"
    node "$HERE/words-back.mjs" "$bj" "$wj" "$wb" && [ -s "$wb" ] && wj="$wb"
  fi
  if cmp -s "$bj" "$wj"; then
    echo "T9 過（$name）：$what 的 sim JSON 與基準逐位元相同（sha256 $(sha256sum "$bj" | cut -c1-16)…）"
  else
    echo "T9 沒過（$name）：$what 的 sim JSON 與基準不同（基準 $bj、現在 $wj）"
    cmp "$bj" "$wj" | head -1
    diff <(cat "$bj") <(cat "$wj") | head -20 | cut -c1-400
    FAIL=1
  fi
}
check a "$BASE/base-a-n$N.json" "$OUT/a-off-n$N.json" "--v9 off（v7、v8 照 content 開著）"
check b "$BASE/base-b-n$N.json" "$OUT/b-off-n$N.json" "--v7 off --v8 off --v9 off"
# ---- (c) 對決線：照 content（v9 開著）跑得完、鐵則例外 0、跟基準不一樣（見檔頭）----
check_duel() {
  local bj="$1" wj="$2" msg rc
  if [ ! -s "$wj" ]; then echo "T9 沒過（c）：照 content（v9 開著）的 sim 沒有寫出 JSON"; tail -5 "${wj%.json}.txt"; FAIL=1; return; fi
  msg="$(node -e '
    const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    if (!(r.v9 && Array.isArray(r.v9.rules) && r.v9.rules.includes("duel.raise"))) { console.log("content 沒開 duel.raise：這一組略過"); process.exit(3); }
    const d = r.v9duel;
    if (!d) { console.log("JSON 沒有 v9duel（對決線的三個數）"); process.exit(1); }
    const s = "有舉牌的手 " + d.all.raise + "、他沒照舉的出 " + d.all.swapRate + "、掛也可能 " + d.all.mayRate + "、鐵則例外 " + d.iron;
    if (!(d.all.raise > 0) || d.iron !== 0) { console.log(s); process.exit(1); }
    console.log(s);
  ' "$wj" 2>&1)"; rc=$?
  if [ "$rc" = 3 ]; then echo "T9 過（c）：$msg"; return; fi
  if [ "$rc" != 0 ]; then echo "T9 沒過（c）：照 content（v9 開著）：$msg"; FAIL=1; return; fi
  if cmp -s "$bj" "$wj"; then echo "T9 沒過（c）：照 content（v9 開著）的 sim JSON 跟基準一模一樣（對決線的規則沒有生效？）"; FAIL=1; return; fi
  echo "T9 過（c）：照 content（v9 開著）跑得完、跟基準不同；$msg"
}
check_duel "$BASE/base-a-n$N.json" "$OUT/c-on-n$N.json"

if [ "$FAIL" = 0 ]; then KEEP=0; echo "T9 全過（會讀的＋新手、n=$N；基準 ${REF:0:12}）"; exit 0; fi
exit 1

#!/usr/bin/env bash
# t9-tal.sh — v9 天賦線的黃金（dev/v9/SPEC.md 第 3 節；AUX-impl 4.6 第 2 條；施工筆記 dev/v9/build/NOTES-TAL.md）：
#   天賦的規則開著、但板子是空的（sim 沒給 --board）＝跟沒有 v9 的一趟一樣。
#   C.v9.tal 的規則一開，sim 的 report 就多 v9 這個鍵（生效的規則與快照），所以比的是「拿掉 report.v9 之後逐位元相同」（NOTES-BASE「模擬」那一節）。
#
# 用法（在 repo 任何地方都可以跑）：
#   bash game-lab/dev/v9/build/t9-tal.sh           # 會讀的＋新手、n=60，約 2 到 3 分鐘
#   T9_N=200 bash …/t9-tal.sh                      # 換 n
#   T9_DIR=<暫存資料夾> bash …/t9-tal.sh           # 輸出放哪（預設跟 t9.sh 同一個 $TMPDIR 或 /tmp 底下的 dip-v9-t9；每次一個自己的 t9tal-out.XXXXXX）
#   T9_SEQ=1 bash …/t9-tal.sh                      # 一次只跑一支 sim（沒給＝一次兩支）
#
# 做什麼（都是現在的工作區，不用基準；「--v9 off 跟基準逐位元相同」是 t9.sh 在比）：
#   (a) --v9 off                       對   --v9 tal（天賦那一整塊全開、板子空的）
#   (b) --v7 off --v8 off --v9 off     對   --v7 off --v8 off --v9 tal
#   兩邊都讀進來、右邊拿掉最上層的 v9 鍵、照原樣寫回去再 cmp。任何一組不一樣＝印出前幾處差異、exit 1。
#   用 --v9 tal 不用 --v9 all：對決線的規則開了以後 all 本來就該不一樣，這一支只管天賦那一塊。
#   sim 自己的門檻沒過會 exit 1，這裡不看它的結束碼，只看 JSON 有沒有寫出來。
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAB="$(cd "$HERE/../../.." && pwd)"          # game-lab
N="${T9_N:-60}"
DIR="${T9_DIR:-${TMPDIR:-/tmp}/dip-v9-t9}"
ARGS=(--n "$N" --mode runs --flows smart --policies thoughtful,novice)
mkdir -p "$DIR" || { echo "T9-tal：開不了暫存資料夾 $DIR"; exit 2; }
find "$DIR" -maxdepth 1 -type d -name 't9tal-out.*' -mmin +1440 -exec rm -rf {} + 2>/dev/null
OUT="$(mktemp -d "$DIR/t9tal-out.XXXXXX")" || { echo "T9-tal：開不了這一次的輸出資料夾"; exit 2; }
KEEP=1
cleanup() {
  if [ "$KEEP" = 0 ]; then rm -rf "$OUT"
  elif ! rmdir "$OUT" 2>/dev/null; then echo "T9-tal：這一次的輸出留在 $OUT（看完可以刪）"; fi
}
trap cleanup EXIT

JOBS=("a-off|--v9 off" "a-tal|--v9 tal" "b-off|--v7 off --v8 off --v9 off" "b-tal|--v7 off --v8 off --v9 tal")
run_one() {
  local name extra
  IFS='|' read -r name extra <<< "$1"
  # shellcheck disable=SC2086
  node "$LAB/sim.mjs" "${ARGS[@]}" $extra --json "$OUT/$name.json" > "$OUT/$name.txt" 2>&1
  return 0
}
# 一次最多兩支（同一組的 off 與 tal 一起跑；這台機器常常有別的工作樹也在跑模擬）；T9_SEQ=1＝一次一支
k=0
for j in "${JOBS[@]}"; do
  if [ -n "${T9_SEQ:-}" ]; then run_one "$j"; else run_one "$j" & k=$((k + 1)); [ $((k % 2)) = 0 ] && wait; fi
done
wait

# 讀進來、（右邊）拿掉最上層的 v9、寫回去：兩邊走同一條 JSON.parse → JSON.stringify，只差那個鍵
norm() { node -e 'const fs=require("fs");const r=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));const had="v9" in r;if(process.argv[3]==="strip")delete r.v9;fs.writeFileSync(process.argv[2],JSON.stringify(r));process.stdout.write(had?"1":"0")' "$1" "$2" "${3:-}"; }
FAIL=0
check() {
  local k="$1" what="$2" off="$OUT/$1-off.json" tal="$OUT/$1-tal.json" h0 h1
  for f in "$off" "$tal"; do [ -s "$f" ] || { echo "T9-tal 沒過（$k）：sim 沒有寫出 JSON（$f）"; tail -5 "${f%.json}.txt"; FAIL=1; return; }; done
  h0="$(norm "$off" "$off.n")"; h1="$(norm "$tal" "$tal.n" strip)"
  if [ "$h0" != 0 ]; then echo "T9-tal 沒過（$k）：--v9 off 的 JSON 居然有 v9 這個鍵"; FAIL=1; return; fi
  if [ "$h1" != 1 ]; then echo "T9-tal 沒過（$k）：--v9 tal 的 JSON 沒有 v9 這個鍵（天賦的規則沒有生效？先看 content 的 C.v9.tal.rules）"; FAIL=1; return; fi
  if cmp -s "$off.n" "$tal.n"; then
    echo "T9-tal 過（$k）：$what，板子是空的＝拿掉 report.v9 之後跟 --v9 off 逐位元相同（sha256 $(sha256sum "$off.n" | cut -c1-16)…）"
  else
    echo "T9-tal 沒過（$k）：$what，板子是空的那一份跟 --v9 off 不同（$off.n、$tal.n）"
    cmp "$off.n" "$tal.n" | head -1
    diff <(tr ',' '\n' < "$off.n") <(tr ',' '\n' < "$tal.n") | head -20 | cut -c1-300
    FAIL=1
  fi
}
check a "v7、v8 照 content 開著"
check b "--v7 off --v8 off"
if [ "$FAIL" = 0 ]; then KEEP=0; echo "T9-tal 全過（會讀的＋新手、n=$N）"; exit 0; fi
exit 1

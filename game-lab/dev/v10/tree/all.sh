#!/bin/bash
# 天賦樹試算 4／4：一派的八種點法 × 三種打法一次量完，印一張表（約一分鐘，六支一起跑）。
#   GL=<引擎複本> REC=<局面資料夾> OUT=<暫存資料夾> bash all.sh <派 h|c|o> ['<數字 JSON>']
D=$(cd "$(dirname "$0")" && pwd); F=$1; K="${2:-{\}}"; mkdir -p "$OUT"
for w in nov tru own; do for t in L R; do (node "$D/play.cjs" $F $w "${t}LL,${t}LR,${t}RL,${t}RR" "$K" > "$OUT/$F-$w-$t.txt" 2>&1)& done; done; wait
python3 - "$OUT" "$F" <<'P'
import sys,re
O,F=sys.argv[1:3]; R={}
for w in('nov','tru','own'):
    for t in 'LR':
        L=open(f'{O}/{F}-{w}-{t}.txt',encoding='utf-8').read().strip().split('\n')
        if any('太長' in l for l in L): raise SystemExit(f'{w} {t}：有一種點法打不完（400 手還沒分出輸贏），數字太兇')
        b=[(float(x),float(y)) for x,y in re.findall(r'贏(\d+)% 剩([\d.]+)',L[0])]; R[(w,'---')]=b
        for l in L[1:]:
            v=[(float(y),float(x)) for x,y in re.findall(r'多留\s*(-?[\d.]+) 贏\s*(-?\d+)點',l)]
            R[(w,l[:3])]=[(b[i][0]+v[i][0],b[i][1]+v[i][1]) for i in range(3)]
print(f'【{F}】贏%／剩幾點聲望（第1–5｜6–10｜11–25 位）   新手 │ 信他也看數字 │ 一直只出本派')
for c in ['---']+sorted({k[1] for k in R if k[1]!='---'}):
    s=lambda w:' '.join(f'{x:3.0f}/{y:4.1f}' for x,y in R[(w,c)])
    o,n,t=R[('own',c)],R[('nov',c)],R[('tru',c)]
    print(c,s('nov'),'│',s('tru'),'│',s('own'),'  ← 只出本派太划算' if any(o[i][1]>max(n[i][1],t[i][1])-.3 for i in range(3)) else '')
P

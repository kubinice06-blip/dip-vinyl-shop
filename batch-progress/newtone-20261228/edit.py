# 主線改稿：python3 edit.py b2-w1 <<< '[[編號,"舊","新"],[編號,"舊","新","intro"]]'（舊字要出現至少一次）
import json,sys,os
H=os.path.dirname(os.path.abspath(__file__));f=H+f'/write/{sys.argv[1]}.json';D=json.load(open(f));m={x['n']:x for x in D}
for r in json.load(sys.stdin):
    k=r[3] if len(r)>3 else 'desc';x=m[r[0]]
    if r[1]=='*': x[k]=r[2];continue
    if r[1] not in x[k]: print('找不到',r[:2]);continue
    x[k]=x[k].replace(r[1],r[2])
json.dump(D,open(f,'w'),ensure_ascii=False,indent=1)

# 主線改稿：python3 …/ed.py pNNN <<< '[["舊","新"],…]'  舊字在整份裡只能出現一次
import json,sys,os
f=os.path.dirname(os.path.abspath(__file__))+f'/../out/{sys.argv[1]}.txt';t=open(f).read()
for a,b in json.load(sys.stdin):
    if t.count(a)!=1: print('找到',t.count(a),'次',a);continue
    t=t.replace(a,b)
open(f,'w').write(t)

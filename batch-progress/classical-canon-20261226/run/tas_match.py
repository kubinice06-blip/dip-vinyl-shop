# 卡片 × TAS 2023 Super LP List（The Absolute Sound，含 HP 名單）：python3 tas_match.py <起> <迄>
import json,re,sys,unicodedata
from series_match import STOP,SW,n
C=json.load(open('cards.json')); L=[x for x in json.load(open('../data/tas2023.json'))['2023-tas-super-lp-list.html'] if x[0] in '•*'] ; a,b=int(sys.argv[1]),int(sys.argv[2])
for c in C:
    if not a<=c['n']<=b: continue
    P={w for w in re.findall(r'[a-z]{4,}',n(c['artist'])) if w not in STOP}; Q={w for x in c.get('comp') or [] for w in re.findall(r'[a-z]{4,}',n(x))}|{w for w in re.findall(r'[a-z]{4,}',n(c['album'])) if w not in SW}
    H=[x for x in L if any(re.search(r'\b'+w,n(x)) for w in P) and any(re.search(r'\b'+w,n(x)) for w in Q)]
    if H: print(c['n'],c['artist'][:34],'｜',c['album'][:60]); [print('      ',x[:140]) for x in H[:5]]

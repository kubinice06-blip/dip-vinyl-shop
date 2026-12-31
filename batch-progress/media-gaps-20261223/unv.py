# 列出網路搜尋找到、但程式沒驗過的藝人（給主線人工判定）：python3 unv.py 4 5 6
import json,sys
from collections import defaultdict
R={}
for n in sys.argv[1:]:
    for l in open(f'sp-web-artists-{n}.jsonl'):
        r=json.loads(l); R[r['artist']]=r
inv=json.load(open('inventory.json')); al=defaultdict(list)
for r in inv: al[r['artist']].append(f"{r['album']}({r['year']})")
w=json.load(open('sp-artists-web.json')); print('verified',sum(a in w for a in R),'of',len(R))
for x in json.load(open('sp-web-artists-unverified.json')):
    a=x['artist']
    if a in R and x.get('cands'):
        print('*',a,al[a][:3]); 
        for c in x['cands'][:3]: print('     ',c['id'],c['name'],'|',' ; '.join(c.get('sample',[])[:7])[:260])

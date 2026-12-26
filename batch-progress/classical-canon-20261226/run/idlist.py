# 列出某批的身分對照結果：python3 idlist.py 2
import json,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/'; C=json.load(open(H+'cards.json')); R=json.load(open(H+'../data/ident.json')); I=json.load(open(H+'../data/ident2.json')); P=json.load(open(H+'ident-pick.json'))
for c in C:
    if c['b']!=int(sys.argv[1]) or str(c['n']) in P: continue
    k=str(c['cid']); r=R.get(k,{}); x=I.get(k)
    if r.get('rg'): print(c['n'],'✓',c['artist'][:24],'|',c['album'][:44],c['tracks'],'→',str(r.get('relart'))[:40],'《',str(r.get('rgtitle'))[:56],'》',r.get('rgdate')); continue
    print(c['n'],'？',c['artist'][:26],'|',c['album'][:50],'|',str(c['lab'])[:18],str(c['c'])[:44],c['tracks'],'軌','auto' if x and x.get('auto') else '')
    for y in (x or {}).get('cand',[])[:3 if not(x and x.get('auto')) else 1]: print('     ',y.get('s'),str(y['a'])[:50],'《',str(y['t'])[:64],'》',y['d'],str(y['lab'])[:20],y.get('n'),'軌',y['rg'][:8])

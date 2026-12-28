# 研究稿的情緒座標 → batch-progress/mood-axes/score-newtone-bNN/scored-newtone-bNN.json（只收已在 seed 的卡）。python3 16-scores.py 1 2 3
import json,glob,sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/';R=os.path.abspath(H+'../..')+'/'
A=json.load(open(R+'batch-progress/mood-axes/anchors-v1.json'))['_regionRule'];T,C=A['thresholds'],A['cells']
I=lambda a,b:(a+'|'+b).lower().replace('/','-').strip()
seed={I(c[0],c[1]):c for c in json.load(open(R+'seed_cards.json'))}
for b in sys.argv[1:]:
    M=json.load(open(R+f'onboarding-manifest-newtone-b{int(b):02d}.json'))['albums'];RS={x['n']:x for f in glob.glob(H+f'research/b{b}-*.json') for x in json.load(open(f))}
    nm={(I(x['artist'],x['album'])):x for x in RS.values()};FX=json.load(open(H+'fix.json'))
    for x in RS.values():
        f=FX.get(str(x['n']),{});nm[I(f.get('artist',x['artist']),f.get('album',x['album']))]=x
    out=[];miss=[]
    for m in M:
        k=I(m['artist'],m['album']);c=seed.get(k);r=nm.get(k)
        if not c or not r: miss.append(k);continue
        x,y,z=(float(r['mood'][q]) for q in 'xyz');t=lambda v,h,p,q:p if v>=h else q
        out.append(dict(id=k,artist=c[0],album=c[1],year=c[6],genre=c[5][0],tier=c[8] if len(c)>8 else None,old=dict(classic=c[2],obscurity=c[3],accessibility=c[4]),x=x,y=y,z=z,region=C[t(x,T['x'],'躁','靜')+t(y,T['y'],'重','輕')+t(z,T['z'],'暖','冷')],why=r['mood'].get('why',''),conf='mid'))
    d=R+f'batch-progress/mood-axes/score-newtone-b{int(b):02d}/';os.makedirs(d,exist_ok=True)
    json.dump(out,open(d+f'scored-newtone-b{int(b):02d}.json','w'),ensure_ascii=False,indent=1)
    cnt={}
    for o in out: cnt[A['names'][o['region']]]=cnt.get(A['names'][o['region']],0)+1
    print(b,len(out),cnt,'對不到',miss)

"""彙整 parts/*.json ＋主線改判 → review.json（778 張）。用法：python3 build.py <dossier.json>"""
# dossier（合併底稿，約 5 MB）沒有進版控；要改判請直接改 review.json 再跑 report.py。
import json,sys,os,collections
H=os.path.dirname(os.path.abspath(__file__))
D=json.load(open(sys.argv[1]))
P={}
for n in ['HALL','P1','P2','P3','X1','X2']:
    for x in json.load(open(f'{H}/parts/{n}.json')):
        assert x['key'] not in P or n!='HALL',x['key']; P[(x['key'],n[0])]=x
R={(r['key'],r['tier'][0]):r for r in json.load(open(H+'/rulings.json'))}
VER={3:'keep',2:'keep',1:'doubt',0:'drop'};out=[];used=set()
for o in D:
    t=o['tier']; x=dict(P[(o['key'],{'hall':'H','pearl':'P','heresy':'X'}[t])])
    r=R.get((o['key'],t[0]))
    if r:
        used.add((o['key'],t[0]))
        for k,v in r.items():
            if k not in('key','tier','ruling'): x[k]=v
    x['verdict']=VER[x['strength']]
    a=o['audit'] or {}
    src=[]
    for u in [f[1] for f in o['facts'] if isinstance(f,list) and f[1]]+o['ev']:
        if isinstance(u,str) and u.startswith('http') and u not in src: src.append(u)
    out.append(dict(key=o['key'],tier=t,year=o['year'],axes=o['axes'],listeners=o['listeners'],
        verdict=x['verdict'],strength=x['strength'],joy=x['joy'],why=x['why'],reason=x.get('reason',''),
        ownerPick=x.get('ownerPick',''),inGame=o['game'],checked=x['checked'],evidence=x['evidence'],
        sources=src[:4],mainRuling=(r or {}).get('ruling',''),
        prev=dict(audit1=a.get('first'),audit1Strength=a.get('fs'),audit7=a.get('apex7'),audit7Strength=a.get('zs'))))
assert len(out)==778 and used==set(R),set(R)-used
json.dump(out,open(H+'/review.json','w'),ensure_ascii=False,indent=1)
print(collections.Counter((x['tier'],x['verdict']) for x in out))
for x in out:
    if x['verdict']!='keep' and not x['reason']: print('缺理由',x['key'])
    if x['strength']==0 and x['checked'] and len(x['evidence'])<2: print('降但出處<2',x['tier'],x['key'],len(x['evidence']))

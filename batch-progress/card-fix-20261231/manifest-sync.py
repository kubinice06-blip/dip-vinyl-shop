# 改名、年份、曲風同步回 onboarding manifest（之後重跑舊批次才不會把舊值寫回來）
import json,glob
D='batch-progress/card-fix-20261231/';J=lambda f:json.load(open(f,encoding='utf8'))
REN={tuple(r['from']):r['to'] for r in J(D+'renames.json')};Y={(x['artist'],x['album']):x for x in J(D+'years.json')};G={(x['artist'],x['album']):x for x in J(D+'genres-applied.json')}
n=dict(ren=0,y=0,g=0);skip=[]
for f in sorted(glob.glob('onboarding-manifest*.json')):
    raw=open(f,encoding='utf8',newline='').read()
    try:d=json.loads(raw)
    except Exception: continue
    ch=False
    for a in d.get('albums',[]) if isinstance(d,dict) else []:
        k=(a.get('artist'),a.get('album'))
        if k in Y:
            r=a.get('research') or {}
            if r.get('suggestedYear')==Y[k]['from']: r['suggestedYear']=Y[k]['to'];n['y']+=1;ch=True
        if k in G and isinstance(a.get('genres'),list) and a['genres']==G[k]['from']: a['genres']=G[k]['to'];n['g']+=1;ch=True
        if k in REN: a['artist'],a['album']=REN[k];n['ren']+=1;ch=True
    if not ch: continue
    for kw in ({'indent':2},{'indent':1},{'separators':(',',':')},{}):
        for nl in ('','\n'):
            for c in (False,True):
                g=lambda o:(json.dumps(o,ensure_ascii=False,**kw)+nl).replace('\n','\r\n' if c else '\n')
                if g(json.loads(raw))==raw: open(f,'w',encoding='utf8',newline='').write(g(d));break
            else: continue
            break
        else: continue
        break
    else: skip.append(f)
print(n,'排版對不上略過',skip)

# 情緒座標（data/mood）、心情選片（mood-bank）、曲風代表作：舊掛名 → 新掛名，座標照舊；下架的刪掉
import json,re
D='batch-progress/classical-20261225/'
m=json.load(open(D+'work/catalog-map.json'));L=m if isinstance(m,list) else list(m.values())
id=lambda a,b:(a+'|'+b).lower().replace('/','-').strip()
R={id(x['oldArtist'],x['oldAlbum']):(x['newArtist'],x['newAlbum']) for x in L}
seed={id(r[0],r[1]) for r in json.load(open('seed_cards.json'))}
def save(p,d,raw):
    for kw in ({'separators':(',',':')},{'indent':1},{'indent':2},{}):
        for nl in ('','\n'):
            if json.dumps(json.loads(raw),ensure_ascii=False,**kw)+nl==raw: open(p,'w',encoding='utf8').write(json.dumps(d,ensure_ascii=False,**kw)+nl);return True
    return False
def ren(d): 
    n=0;o={}
    for k,v in d.items():
        if k in R and k not in seed:
            n+=1;k2=id(*R[k])
            if k2 in d: continue
            k=k2
        o[k]=v
    return o,n
p='data/mood/card-moods-v0.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);d['cards'],n=ren(d['cards']);gone=[k for k in d['cards'] if k not in seed]
for k in gone:del d['cards'][k]
print(p,n,'刪',gone,save(p,d,raw))
p='data/mood/overrides.json';raw=open(p,encoding='utf8').read();d,n=ren(json.loads(raw));print(p,n,save(p,d,raw))  # 下架卡的店主改判留著，復原時用得到
p='mood-bank.json';raw=open(p,encoding='utf8').read();d=json.loads(raw);years={id(r[0],r[1]):r[6] for r in json.load(open('seed_cards.json'))}
for s in ('cards','passages','scenes'):
    d[s],n=ren(d[s]);print(p,s,n)
for k,c in d['cards'].items():
    for a,b in R.values():
        if id(a,b)==k: c['a'],c['b'],c['y']=a,b,years[k]
print(save(p,d,raw))
p='scripts/genre-reps-picks.json';t=open(p,encoding='utf8').read()
for x in L:
    o=json.dumps(x['oldArtist']+'|'+x['oldAlbum'],ensure_ascii=False);c=t.count(o)
    if c: print(p,o,c);t=t.replace(o,json.dumps(x['newArtist']+'|'+x['newAlbum'],ensure_ascii=False))
open(p,'w',encoding='utf8').write(t)
for f in ['anchors-v1','score500/scored-500','score3000/scored-3000','score10k/scored-10k','score-rest/scored-rest','onboard/scored-onboard']:
    p='batch-progress/mood-axes/'+f+'.json'
    try:t=open(p,encoding='utf8').read()
    except FileNotFoundError:continue
    n=0
    for k,v in R.items():
        if k in seed: continue
        a='"id": '+json.dumps(k,ensure_ascii=False)
        if a in t:n+=1;t=t.replace(a,'"id": '+json.dumps(id(*v),ensure_ascii=False))
        if f=='anchors-v1' and any(id(q['artist'],q['album'])==k for q in json.loads(t)['anchors']): print('錨點需改',k)
    open(p,'w',encoding='utf8').write(t);print(p,n)

# 用 Apple Music 每一軌的曲名與演出者（tools/lkall.py 抓的 lkall.json），核對每張選片標的名曲與名家是否真的在那張專輯裡
# 用法：python3 tools/check-tracks.py <verified.json、stats.json、lkall.json 所在資料夾>
import json,sys,re,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from lib import *
S=sys.argv[1]
J=lambda f:json.load(open(os.path.join(S,f)))
O=J('verified.json'); st=J('stats.json'); R=J('lkall.json'); det=J('det.json') if os.path.exists(os.path.join(S,'det.json')) else {}
W={w['id']:w for w in works_raw()}
tot=0;bad=[]
for n,e in enumerate(O):
    r=R[str(e['rec']['cid'])]; d=det.get(str(e['rec']['dz'])); tt=[t[0] for t in r['t']]+([t[0] for t in d['tracks']] if d else [])
    T=[norm(t) for t in tt]; T.append(norm(r['an']+' / '+' / '.join(tt)))
    for w in e['works']:
        tot+=1; rx=[re.compile(x) for x in W[w]['track']]
        if not any(x.search(t) for x in rx for t in T): bad.append((n,e['artist'],e['album'],w,W[w]['title'],' / '.join(W[w]['track']),sorted({t.split(':')[0][:40] for t in tt})[:7],len(tt)))
print('名曲對應',tot,'沒對到',len(bad))
for x in bad: print(' ',x[0],'|',x[1][:30],'~',x[2][:50],'|',x[3],x[4],'| re=',x[5][:70],'|',x[7],'軌',x[6])
pb=[]
for p in st['people']:
    for n in p['add']:
        e=O[n]; r=R[str(e['rec']['cid'])]; d=det.get(str(e['rec']['dz']))
        b=norm(' '.join([r['aa'],r['an']]+[t[1]+' '+t[0] for t in r['t']]+((d['artists']+[t[1]+' '+t[0] for t in d['tracks']]+[d['name']]) if d else [])))
        if norm(p['en']) not in b: pb.append((n,p['en'],p['zh'],e['artist'],e['album'][:50],r['aa'][:90]))
print('名家對應',sum(len(p['add']) for p in st['people']),'沒對到全名',len(pb))
for x in pb: print('  ',*x,sep=' | ')

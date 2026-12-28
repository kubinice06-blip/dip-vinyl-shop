# 506 張（恍惚 356＋頹靡 150）→ data/list.json；順便對現有卡池去重。python3 01-list.py
import json,glob,re,unicodedata,os
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../../'
n=lambda s:re.sub(r'[^\w]|_','',unicodedata.normalize('NFKC',(s or '').lower()))
C=[c for c in json.load(open(H+'/../newtone-dt-20261108/candidates.json')) if c['c'] in('恍惚','頹靡')]
P={}
for r in json.load(open(R+'seed_cards.json')): P.setdefault((n(r[0]),n(r[1])),'seed')
for f in glob.glob(R+'onboarding-manifest-*.json'):
    for a in json.load(open(f)).get('albums',[]): P.setdefault((n(a['artist']),n(a['album'])),os.path.basename(f))
T={}
for a,b in P: T.setdefault(b,[]).append(a)
O=[];dup=[];X={}
for l in open(H+'/curate.txt',encoding='utf8'):
    if l[0]!='#' and l.strip(): p=l.rstrip('\n').split('|',2);X.setdefault(int(p[0]),{})[p[1]]=p[2]
for i,c in enumerate(C,1):
    x=X.get(i,{});c['a']=x.get('a',c['a']);c['b']=x.get('b',c['b']);c['drop']=x.get('drop')
    k=(n(c['a']),n(c['b']))
    near=[a for a in T.get(k[1],[]) if len(k[1])>4 and (a in k[0] or k[0] in a)]
    if (k in P or near) and not c['drop']: dup.append((i,c['a'],c['b'],P.get(k),near)); c['dup']=True
    O.append(dict(n=i,**{q:c.get(q) for q in('id','a','b','l','t','fmt','lab','u','c','xyz','w','why2','sure','dup','drop')}))
json.dump(O,open(H+'/data/list.json','w'),ensure_ascii=False,indent=0);print(len(O),'留',sum(1 for o in O if not o['drop']),'撞池',dup)

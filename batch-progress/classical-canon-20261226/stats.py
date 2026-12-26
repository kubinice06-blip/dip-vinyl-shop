# 重算每首名曲、每位名家是「已有」還是「要補」。輸入 verified.json（選片）、works_raw.json 與卡池；輸出 stats.json
# 用法：python3 stats.py [資料夾，預設 data]
import json,re,sys,os
from lib import *
D=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'data')
O=json.load(open(os.path.join(D,'verified.json')))
P=[r for r in pool() if 'classical' in (r[5] if len(r)>5 else [])]; key=[r[0]+'~'+r[1] for r in pool()]; nk=[(r[0]+'~'+r[1],norm(r[0]+'~'+r[1])) for r in P]
works_file=os.path.join(D,'works_raw.json'); W=json.load(open(works_file))
h2={}
for l in read('works-have2.txt'):
    a,b,c=l.split('|'); k=[x for x in key if x.startswith(b)]; assert len(k)==1,(a,b,k); h2.setdefault(a,[]).append((k[0],c))
wp={}
for n,e in enumerate(O):
    for i in e['works']: wp.setdefault(i,[]).append(n)
works=[]
for w in W:
    have=list(w['have'])+[k for k,_ in h2.get(w['id'],[]) if k not in w['have']]
    works.append(dict(id=w['id'],comp=w['comp'],title=w['title'],have=have,add=wp.get(w['id'],[])))
roles={}
for l in read('people-roles.txt'):
    a,b=l.split('|',1); k=[x for x in key if x.startswith(b)]; assert k,(a,b); roles.setdefault(a,[]).append(k[0])
people=[]
for l in read('people.txt'):
    c=l.split('|',2); rest=c[2]; cn,rx=rest.split('|',1) if '|' in rest else (rest,''); rx,reg=rx.rsplit('|',1) if '|' in rx else (rx,'')
    R=re.compile(rx if rx else re.escape(norm(c[1])))
    hv=[k for k,n in nk if R.search(n)]
    ad=[n for n,e in enumerate(O) if c[1] in e['people'] or R.search(norm(e['artist']+'~'+e['album']))]
    people.append(dict(kind=c[0],en=c[1],zh=cn,reg=reg,have=hv,role=[] if hv else roles.get(c[1],[]),add=ad))
json.dump(dict(works=works,people=people),open(os.path.join(D,'stats.json'),'w'),ensure_ascii=False)
if __name__=='__main__':
    wh=[w for w in works if w['have']]; wa=[w for w in works if not w['have'] and w['add']]; wn=[w for w in works if not w['have'] and not w['add']]
    print('名曲',len(works),'已有',len(wh),'要補',len(wa),'沒著落',len(wn),[w['id'] for w in wn])
    ph=[p for p in people if p['have']]; pr=[p for p in people if not p['have'] and p['role']]; pa=[p for p in people if not p['have'] and not p['role'] and p['add']]; pn=[p for p in people if not p['have'] and not p['role'] and not p['add']]
    print('名家',len(people),'掛名已有',len(ph),'只有演出已有',len(pr),'要補',len(pa),'沒著落',len(pn),[p['en'] for p in pn])
    print('選片數',len(O),'沒有對到任何名曲也沒有名家的選片',[e['key'][:60] for n,e in enumerate(O) if not e['works'] and not any(n in p['add'] for p in people)])

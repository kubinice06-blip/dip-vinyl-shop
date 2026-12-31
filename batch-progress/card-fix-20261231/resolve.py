# years.txt → years.json（精確列名），順便列出命中不是 1 的
import json,sys
D='batch-progress/card-fix-20261231/';s=json.load(open('seed_cards.json'));out=[];bad=0;seen={}
for l in open(D+'years.txt'):
    l=l.rstrip('\n')
    if not l or l[0]=='#':continue
    a,b,o,n,w=l.split('|',4) if l.count('|')>=4 else (None,)*5
    ex=b.startswith('=');bb=b[1:] if ex else b
    h=[r for r in s if (a.lower() in r[0].lower()) and (r[1].lower()==bb.lower() if ex else bb.lower() in r[1].lower())]
    if len(h)>1:
        g=[r for r in h if r[6] in (int(o),int(n))]; h=g if len(g)==1 else h
    if len(h)!=1 or h[0][6] not in (int(o),int(n)): bad+=1;print('✗',a,b,o,'命中',[(r[0],r[1],r[6]) for r in h][:5]);continue
    k=(h[0][0],h[0][1])
    if k in seen: print('重複',k)
    seen[k]=1;out.append(dict(artist=h[0][0],album=h[0][1],**{'from':int(o),'to':int(n)},why=w))
json.dump(out,open(D+'years.json','w'),ensure_ascii=False,indent=0)
print('可套用',len(out),'要看',bad)

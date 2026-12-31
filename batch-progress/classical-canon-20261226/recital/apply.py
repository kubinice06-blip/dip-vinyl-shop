# 獨奏會卡補作曲家欄：先把新作曲家加進 data/composers.txt，再把 fill.txt 寫進 seed 第 8 欄。python3 apply.py [--dry]
import json,sys
R='/home/user/dip-vinyl-shop/'; DRY='--dry' in sys.argv
T=open(R+'data/composers.txt',encoding='utf8').read(); have={l.split('|')[0] for l in T.split('\n') if l and l[0]!='#'}
add=[l for l in open('new-composers.txt',encoding='utf8').read().split('\n') if l.strip() and l.split('|')[0] not in have]; have|={l.split('|')[0] for l in add}
F={}
for l in open('fill.txt',encoding='utf8'):
    if l[0]=='#' or not l.strip(): continue
    a,b,c=l.rstrip('\n').rsplit('|',2) if l.count('|')==2 else (_ for _ in ()).throw(SystemExit('欄位不對 '+l)); F[a+'|'+b]=c
bad=[(k,x) for k,v in F.items() for x in v.split(' / ') if x not in have]; print('不在表上',bad)
L=open(R+'seed_cards.json',encoding='utf8').read().split('\n'); n=0; hit=set()
for i,l in enumerate(L):
    s=l.strip(); pre='[' if s.startswith('[[') else ''; suf=']' if s.endswith(']]') else (',' if s.endswith(',') else '')
    s=s[len(pre):len(s)-len(suf)] if suf else s[len(pre):]
    try: r=json.loads(s)
    except Exception: continue
    k=f"{r[0]}|{r[1]}"
    if k not in F: continue
    hit.add(k)
    if len(r)>7 and r[7]: print('已有',k,r[7]); continue
    if len(r)==7: r.append(F[k])
    else: r[7]=F[k]
    L[i]=pre+json.dumps(r,ensure_ascii=False,separators=(',',':'))+suf; n+=1
print('新作曲家',len(add),'補',n,'對不到',[k for k in F if k not in hit])
if not DRY and not bad:
    open(R+'data/composers.txt','w',encoding='utf8').write(T.rstrip('\n')+'\n'+'\n'.join(add)+'\n'); open(R+'seed_cards.json','w',encoding='utf8').write('\n'.join(L)); json.load(open(R+'seed_cards.json'))

# 每張卡的作曲家統計：python3 match.py  → 對到表裡的短名、對不到的原字
import json,re,unicodedata,collections
R='/home/user/dip-vinyl-shop/'; T=[l.rstrip('\n').split('|') for l in open(R+'data/composers.txt',encoding='utf8') if l.strip() and l[0]!='#']
n=lambda s:re.sub(r'[^\w ]+','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower() or s).strip()
N={}
for p in T:
    for x in [p[1],*( [a for a in p[4].split(';') if a] if len(p)>4 else [])]: N[n(x)]=p[0]
AL={'johann sebastian bach':'J.S. Bach','peter ilyich tchaikovsky':'Tchaikovsky','pyotr ilyich tchaikovsky':'Tchaikovsky','george frideric handel':'Handel','joseph haydn':'Haydn','franz joseph haydn':'Haydn','johann strauss ii':'J. Strauss II','traditional':'','anonymous':''}
json_=json.load(open('tracks.json')); 
for l,v in json_.items():
    c=collections.Counter(); u=collections.Counter()
    for t in v['t']:
        for x in re.split(r'\s*(?:,|&|/|;| and )\s*',t[2]) if t[2] else ['（空）']:
            k=N.get(n(x)) or AL.get(n(x))
            if k: c[k]+=1
            else: u[x]+=1
    print('##',l,'｜',v['name'][:50],len(v['t']),'軌 →',' '.join(f'{a}{b}' for a,b in c.most_common()),'｜未對：',' '.join(f'{a}×{b}' for a,b in u.most_common(14)))

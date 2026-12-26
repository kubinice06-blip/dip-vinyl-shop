# verified.json＋batches.txt＋每軌作曲家 → run/cards.json（548 張，含作曲家短名）。沒對到的作曲家印出來補進 comp-alias.txt 或 data/composers.txt
import json,re,os,collections,unicodedata,sys
H=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(H,'..')+'/'; R='/home/user/dip-vinyl-shop/'
norm=lambda s:re.sub(r'\s+',' ',re.sub(r'[^a-z0-9 ]',' ',''.join(c for c in unicodedata.normalize('NFKD',(s or '').replace('ø','o').replace('ł','l').replace('ß','ss').lower()) if not unicodedata.combining(c)))).strip()
T={}   # 正規化名字 → 短名
rows=[l.rstrip('\n').split('|') for f in (R+'data/composers.txt',A+'composers-new.txt',A+'composers-new2.txt') for l in open(f,encoding='utf8') if l.strip() and l[0]!='#']
zh={}
for r in rows:
    for n in [r[0],r[1],*([x for x in (r[4] if len(r)>4 else '').split(';') if x])]:
        if norm(n): T.setdefault(norm(n),r[0])
    zh[r[2]]=r[0]
SKIP=set()
if os.path.exists(H+'/comp-alias.txt'):
    for l in open(H+'/comp-alias.txt',encoding='utf8'):
        if l.strip() and l[0]!='#':
            a,b=[x.strip() for x in l.rstrip('\n').split('|')[:2]]
            if b=='-': SKIP.add(norm(a) or a)
            else: T[norm(a) or a]=b
V={e['key']:e for e in json.load(open(A+'data/verified.json'))}; E=json.load(open(A+'data/compen.json')); Z=json.load(open(A+'data/trkcomp.json'))
FIX=json.load(open(H+'/comp-fix.json')) if os.path.exists(H+'/comp-fix.json') else {}
out=[]; miss=collections.defaultdict(list)
for l in open(A+'batches.txt',encoding='utf8'):
    if l[0]=='#' or not l.strip(): continue
    b,n,key,cid=l.rstrip('\n').split('|') if l.count('|')==3 else (lambda p:(p[0],p[1],'|'.join(p[2:-1]),p[-1]))(l.rstrip('\n').split('|'))
    e=V.get(key) or next((v for v in V.values() if str(v['rec']['cid'])==cid),None); r=e['rec']; cnt=collections.Counter(); un=collections.Counter()
    t=E.get(cid) or {}; tr=t.get('t') or [[a,w,c,''] for a,w,c in Z.get(cid,[])]
    for x in tr:
        for c in re.split(r',(?! ?[JS]r\b)| & | / |;| and ',x[2] or ''):
            c=re.sub(r'\(.*?\)','',c).strip()
            if not c: continue
            k=norm(c) or c
            if k in SKIP: continue
            if k in T: cnt[T[k]]+=1
            else: un[c]+=1
    comp=[k for k,_ in cnt.most_common()]
    total=len(comp)+len(un)
    if total>12: comp=[]   # 十幾位作曲家的選集照 ALBUM_ONBOARDING §0.6 留空
    if FIX.get(n): comp=FIX[n]
    for u,k in un.items(): miss[u].append((n,k,len(tr)))
    out.append(dict(n=int(n),b=int(b),artist=e['artist'],album=e['album'],cid=int(cid),cat=e['cat'],works=e['works'],people=e['people'],comp=comp,ncomp=total,un=dict(un),notag=sum(1 for x in tr if not x[2]),tracks=len(tr),lab=r.get('lab'),c=r.get('c'),py=r.get('y'),dz=r.get('dz'),img=re.sub(r'/\d+x\d+bb[^/]*$','/600x600bb.jpg',r['img']),url=r['url'].split('?')[0]))
json.dump(out,open(H+'/cards.json','w'),ensure_ascii=False,indent=0)
print(len(out),'張；作曲家欄人數',sorted(collections.Counter(min(12,len(o['comp'])) for o in out).items()),'；空的',[(o['n'],o['artist'],o['album'][:30]) for o in out if not o['comp']][:20])
print('沒對到的名字',len(miss))
if '-m' in sys.argv:
    for u,v in sorted(miss.items(),key=lambda x:-len(x[1])): print(u,'|',' '.join(f'{n}×{k}/{m}' for n,k,m in v[:6]))

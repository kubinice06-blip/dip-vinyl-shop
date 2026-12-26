# 作曲家核對：每首名曲在專輯裡對到的那幾軌，統計 Apple 標的作曲家，再列出「對到的軌裡沒有這位作曲家」與「沒對到軌」的（多半是譯名或標示不同，人眼看過就好）
# 用法：python3 tools/check-composer.py <verified.json、lkall.json、trkcomp.json 所在資料夾>
import json,sys,re,os,collections
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from lib import *
S=sys.argv[1]; J=lambda f:json.load(open(os.path.join(S,f)))
O=J('verified.json'); R=J('lkall.json'); C=J('trkcomp.json'); W={w['id']:w for w in works_raw()}
per=collections.defaultdict(collections.Counter); ex={}; noal=[]; nohit=[]; skip=0
for n,e in enumerate(O):
    c=str(e['rec']['cid']); r=[t[0] for t in R[c]['t']]; k=C.get(c)
    if k is None: skip+=1; continue
    for w in e['works']:
        rx=[re.compile(x) for x in W[w]['track']]; al=len(r)==len(k)
        idx=[i for i in range(len(k)) if any(x.search(norm(k[i][0]+' / '+k[i][1]+((' / '+r[i]) if al else ''))) for x in rx)]
        if not idx: nohit.append((n,e['artist'][:22],e['album'][:40],w,len(r),len(k),sorted({t[2] for t in k})[:4])); continue
        for x in {k[i][2] for i in idx}: per[W[w]['comp']][x]+=1; ex.setdefault((W[w]['comp'],x),[]).append((n,w,sum(1 for i in idx if k[i][2]==x),len(idx)))
print('還沒抓到頁面的專輯',skip)
for a,c in sorted(per.items()):
    print(a or '（傳統）','｜','、'.join(f'{x or "（空）"}×{m}' for x,m in c.most_common(9)))
hit=collections.defaultdict(set)
for (a,x),v in ex.items():
    for n,w,k,t in v: hit[(n,w)].add(x)
print('—— 對到的軌裡沒有這位作曲家')
for (n,w),xs in sorted(hit.items()):
    m=per[W[w]['comp']].most_common(1)[0][0]
    if not any(m and m in x for x in xs): print('  ',n,O[n]['artist'][:22],O[n]['album'][:40],W[w]['title'],sorted(xs)[:3],sep=' | ')
print('—— 沒對到軌',len(nohit))
for x in nohit: print('  ',*x,sep=' | ')

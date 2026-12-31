# 沒試聽的卡，改用 Apple Music 網頁在台灣、美國、日本商店重搜（iTunes 搜尋 API 會 403）。印出候選給主線看；python3 05c-apple3.py 編號…；採用：--take n=cid/cc …
import json,os,re,sys,urllib.parse
from difflib import SequenceMatcher as S
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../classical-canon-20261226/tools');import amweb
L={str(c['n']):c for c in json.load(open(H+'/data/list.json'))};P=json.load(open(H+'/apple-pick.json'));op=amweb.page
if sys.argv[1]=='--take':
    for a in sys.argv[2:]: n,v=a.split('=');cid,cc=v.split('/');P[n]=dict(cid=cid,cc=cc,name=L[n]['b'])
    json.dump(P,open(H+'/apple-pick.json','w'),ensure_ascii=False,indent=0);sys.exit()
nz=lambda s:re.sub(r'[\W_]','',s.lower())
for n in sys.argv[1:]:
    c=L[n];q=re.sub(r'\(.*?\)','',c['a']+' '+c['b']);seen=set()
    for cc in('tw','us','jp'):
        amweb.page=lambda u,cc=cc:op(u.replace('/tw/search',f'/{cc}/search'))
        for x in amweb.search(q):
            s=max(S(None,nz(x[1] or ''),nz(c['b'])).ratio(),.0)
            if x[0] not in seen and (s>.6 or S(None,nz(x[2]),nz(c['a'])).ratio()>.8 and s>.35): seen.add(x[0]);print(n,c['a'],'|',c['b'],'→',cc,x,round(s,2),flush=True)
    if not seen: print(n,c['a'],'|',c['b'],'→ 無')

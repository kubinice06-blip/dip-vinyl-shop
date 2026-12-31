# 台灣區查無的，改查日本、美國商店（字面一致才收）→ data/apple.json 加 cc
import json,os,re,time,unicodedata,urllib.request,urllib.parse
from difflib import SequenceMatcher as S
H=os.path.dirname(os.path.abspath(__file__));F=H+'/data/apple.json';D=json.load(open(F))
n=lambda s:re.sub(r'[^\w]|_','',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower().replace('&','and')) if not unicodedata.combining(c)))
bare=lambda s:re.sub(r'\s*[\(（\[].*?[\)）\]]|\s-\s(EP|Single).*$','',s or '').strip() or s
for c in json.load(open(H+'/data/list.json')):
    k=str(c['n'])
    if c['drop'] or D.get(k) or k in D and D[k] is None: continue
    ar=re.split(r'\s*/\s*| feat\.? | ft\.? | & ',c['a'],flags=re.I)[0];al=bare(c['b']);O=[]
    for cc in('jp','us'):
        for t in range(4):
            try: R=json.loads(urllib.request.urlopen('https://itunes.apple.com/search?'+urllib.parse.urlencode(dict(term=f'{ar} {al}',entity='album',country=cc,limit=8)),timeout=20).read())['results'];break
            except Exception: R=[];time.sleep(15)
        time.sleep(3)
        for x in R:
            st=S(None,n(bare(x['collectionName'])),n(al)).ratio();aa=n(x['artistName'])
            if st>.85 and (n(ar)in aa or aa in n(c['a'])): O.append([str(x['collectionId']),x['collectionName'],x['artistName'],1,cc])
        if O: break
    D[k]=O or None;json.dump(D,open(F,'w'),ensure_ascii=False);print(k,c['a'],'|',c['b'],'→',O[:2],flush=True)
print('done')

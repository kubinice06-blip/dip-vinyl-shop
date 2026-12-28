# Apple Music 找專輯（台灣網頁搜尋；字面比對，不收模糊）→ data/apple.json。可續跑
import json,os,re,sys,time,unicodedata
from difflib import SequenceMatcher as S
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H+'/../classical-canon-20261226/tools');import amweb
F=H+'/data/apple.json';D=json.load(open(F)) if os.path.exists(F) else {}
n=lambda s:re.sub(r'[^\w]|_','',''.join(c for c in unicodedata.normalize('NFKD',(s or '').lower().replace('&','and')) if not unicodedata.combining(c)))
bare=lambda s:re.sub(r'\s*[\(（\[].*?[\)）\]]|\s-\s(EP|Single).*$','',s or '').strip() or s
t=time.time()
for c in json.load(open(H+'/data/list.json')):
    k=str(c['n'])
    if k in D or c['drop']: continue
    ar=re.split(r'\s*/\s*| feat\.? | ft\.? ',c['a'],flags=re.I)[0];al=bare(c['b']);O=[]
    for x in amweb.search(f'{ar} {al}'):
        st=S(None,n(bare(x[1])),n(al)).ratio();aa=n(x[2]);sa=S(None,aa,n(c['a'])).ratio()
        if st>.85 and (n(ar)in aa or aa and aa in n(c['a']) or sa>.7): O.append([x[0],x[1],x[2],round(st+sa,2)])
        elif re.search('[^\x00-\u024f]',ar+al) and (st>.85 or n(ar)in aa): O.append([x[0],x[1],x[2],round(st+sa,2),'?'])
    O.sort(key=lambda x:-x[3]);D[k]=O[:4]
    if c['n']%8==0: json.dump(D,open(F,'w'),ensure_ascii=False);print(c['n'],f'{time.time()-t:.0f}s',flush=True)
json.dump(D,open(F,'w'),ensure_ascii=False);print('done',len(D),'空',sum(1 for v in D.values() if not v))
